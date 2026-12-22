import { Suspense, useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { ArrowLeft, BookOpen, LockOpen, Medal, Map as MapIcon, Bug, ClipboardList, GripHorizontal, ListChecks, Pause, Play, Crosshair, Flag, Square, Volume2, VolumeX, Lightbulb, Lock, Maximize2, Minimize2, RotateCcw, Eye, EyeOff, CheckCircle2, Timer, Trophy, X } from 'lucide-react';
import { DIFFICULTIES, SEVERITIES, type BugDef, type Difficulty, type Severity, type WorldApi, type WorldDef } from './types';
import { getBest, needToClear, saveBest, type LevelBest } from './progress';
import { levelHistory, rememberReports } from './history';
import { huntLabel, nextHunt, unlockedKeys } from './unlock';
import { findHunt } from './journey';
import CloudCurtain from './CloudCurtain';
import { fetchHuntReports, isHuntAdmin, saveHuntReport, sendFinding, submitResult, watchPlayer, type FindingKind, type SubmitOutcome } from '../lib/huntApi';
import { Link } from 'react-router-dom';
import { SYNC_EVENT } from './usePlayer';
import { track } from '../lib/analytics';
import { hush, narrate, setSound, SOUND_EVENT, soundOn } from './sound';

/** Real findings a player can send per run instead of taking a miss, so guessing can't dodge every penalty. */
const MAX_FINDINGS_PER_RUN = 3;

/** True while the signed-in user is the portfolio admin (checked by the database). */
function useHuntAdmin(): boolean {
  const [admin, setAdmin] = useState(false);
  useEffect(() => {
    let alive = true;
    const off = watchPlayer((p) => {
      if (!p) { setAdmin(false); return; }
      isHuntAdmin().then((ok) => alive && setAdmin(ok));
    });
    return () => { alive = false; off(); };
  }, []);
  return admin;
}

/*
 * One mission: a world at one difficulty level.
 *
 * Reporting: press Report bug (button or the B key), or hold Alt, and
 * click the place where the bug shows. A report card opens right there, with
 * the steps pre-filled from what you just did.
 */

interface Report {
  title: string;
  severity: Severity | '';
  steps: string;
  expected: string;
  actual: string;
  flag: string;
}

interface Draft {
  /** Pin position inside the scrolling content. */
  px: number;
  py: number;
  /** Card position inside the frame. */
  cx: number;
  cy: number;
  spots: string[];
  target: string;
  report: Report;
  warn?: string;
  /** Not one of the planted bugs: offer to send it as a real finding instead. */
  miss?: boolean;
  /** The click landed on a planted bug's spot (not set off yet, or already reported): no penalty option, just cancel. */
  blocked?: boolean;
  kind?: FindingKind;
  sending?: boolean;
}

interface Found {
  bug: BugDef;
  report: Report;
  base: number;
  bonus: number;
  px: number;
  py: number;
  /** Reported in an earlier run: shown as done, can't be reported again. */
  prior?: boolean;
}

interface Miss {
  key: number;
  px: number;
  py: number;
}

interface LogLine {
  key: string;
  text: string;
}

const PENALTY_FALSE = 2;
const PENALTY_HINT = 3;

function fmt(ms: number) {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** Report quality bonus, up to +5: a clear title, real steps, expected vs actual, and the right severity. */
function quality(r: Report, bug: BugDef, flagMode: boolean) {
  const parts: string[] = [];
  let n = 0;
  if (r.title.trim().length >= 8) { n += 1; parts.push('clear title'); }
  if (r.steps.split('\n').filter((l) => l.trim()).length >= 2) { n += 2; parts.push('steps'); }
  if (!flagMode && r.expected.trim() && r.actual.trim()) { n += 1; parts.push('expected vs actual'); }
  if (flagMode && r.steps.trim().length >= 20) { n += 1; parts.push('write-up'); }
  if (r.severity === bug.severity) { n += 1; parts.push('right severity'); }
  return { n, parts };
}

function fieldName(el: HTMLElement): string {
  const aria = el.getAttribute('aria-label');
  if (aria) return aria;
  const ph = el.getAttribute('placeholder');
  if (ph) return ph;
  const label = el.closest('label');
  if (label) {
    const txt = Array.from(label.childNodes).filter((n) => n.nodeType === Node.TEXT_NODE).map((n) => n.textContent).join(' ').trim();
    if (txt) return txt;
  }
  return el.getAttribute('name') || 'a field';
}

function clip(s: string, n = 60) {
  const t = s.replace(/\s+/g, ' ').trim();
  return t.length > n ? `${t.slice(0, n - 1)}…` : t;
}

function describe(el: HTMLElement): string {
  const text = clip(el.getAttribute('aria-label') || el.innerText || el.textContent || el.tagName.toLowerCase(), 40);
  return text || el.tagName.toLowerCase();
}

export default function Mission({ world, level, signedIn, onExit, onPlay }: {
  world: WorldDef;
  level: Difficulty;
  signedIn: boolean;
  onExit: () => void;
  /** Open another hunt (the next one on the journey). */
  onPlay: (world: WorldDef['id'], level: Difficulty) => void;
}) {
  const active = useMemo(() => world.bugs.filter((b) => b.level === level), [world, level]);
  const diff = DIFFICULTIES.find((d) => d.id === level)!;
  const flagMode = !!world.flagMode;

  const [round, setRound] = useState(0);
  const [url, setUrl] = useState(world.startUrl);
  const [lens, setLens] = useState(false);
  const [findingsSent, setFindingsSent] = useState(0);
  const admin = useHuntAdmin();
  // Show bugs is for the portfolio admin only (checked by the database).
  const canReveal = admin;
  const [revealOn, setRevealOn] = useState(false);
  const reveal = canReveal && revealOn;
  const [altHeld, setAltHeld] = useState(false);
  const [hover, setHover] = useState<{ x: number; y: number; w: number; h: number; label: string } | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  /** Practice run of a level whose bugs were all reported before: starts empty, nothing is saved or scored. */
  const [practice, setPractice] = useState(false);
  /** Bugs reported in earlier runs (history in this browser, the best run's ids, then the database). */
  const buildPrior = useCallback((): Found[] => {
    const hist = levelHistory(world.id, level);
    const best = getBest(world.id, level);
    const ids = new Set([...Object.keys(hist), ...(best?.ids ?? [])]);
    const guess = best && best.found ? Math.max(0, Math.min(MAX_QUALITY, Math.round(best.score / best.found) - diff.points)) : 0;
    return active.filter((b) => ids.has(b.id)).map((b) => {
      const h = hist[b.id];
      return {
        bug: b,
        report: h
          ? { title: h.title, severity: (h.severity ?? '') as Severity | '', steps: h.steps, expected: h.expected, actual: h.actual, flag: h.flag }
          : { title: '', severity: '', steps: '', expected: '', actual: '', flag: '' },
        base: diff.points,
        bonus: h ? h.bonus : guess,
        px: -1,
        py: -1,
        prior: true,
      };
    });
  }, [world.id, level, active, diff.points]);
  const [found, setFound] = useState<Found[]>(buildPrior);
  const priorCount = found.filter((f) => f.prior).length;
  const allReported = !practice && priorCount === active.length && active.length > 0;

  // Bring in reports made on other devices.
  useEffect(() => {
    let alive = true;
    if (!signedIn) return;
    fetchHuntReports(world.id, level).then((rows) => {
      if (!alive || !rows?.length) return;
      rememberReports(rows);
      const fresh = buildPrior();
      setFound((cur) => (practice ? cur : [...fresh.filter((p) => !cur.some((c) => c.bug.id === p.bug.id)), ...cur]));
    });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signedIn, world.id, level]);
  const [misses, setMisses] = useState<Miss[]>([]);
  const [falseReports, setFalseReports] = useState(0);
  const [hints, setHints] = useState<string[]>([]);
  const [toast, setToast] = useState<{ ok: boolean; title: string; text: string; key: number } | null>(null);
  const [logLines, setLogLines] = useState<LogLine[]>([]);
  const [logMark, setLogMark] = useState(0);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [phase, setPhase] = useState<'brief' | 'play'>('brief');
  const [pausedAt, setPausedAt] = useState<number | null>(null);
  const [pausedMs, setPausedMs] = useState(0);
  const [panel, setPanel] = useState<null | 'story' | 'spec' | 'progress'>(null);
  const [finishedAt, setFinishedAt] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());
  const [newBest, setNewBest] = useState(false);
  const [unlocks, setUnlocks] = useState<string[]>([]);
  const [board, setBoard] = useState<SubmitOutcome | 'pending' | null>(null);
  const triggered = useRef<Set<string>>(new Set());
  /** What was open and the best result before this round, to tell what it unlocked and whether it's a new best. */
  const baseline = useRef<{ keys: Set<string>; best: LevelBest | undefined }>({ keys: new Set(), best: undefined });
  /** Live results going to the board, one at a time (the server takes one every 2 seconds per level). */
  const queue = useRef<{ busy: boolean; last: number; next: { bugIds: string[]; score: number; seconds: number; done?: (r: SubmitOutcome) => void } | null }>({ busy: false, last: 0, next: null });
  const contentRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const [full, setFull] = useState(false);
  const [pickReq, setPickReq] = useState(false);
  const [openReq, setOpenReq] = useState<number | null>(null);
  const reqs = useMemo(() => {
    let n = 0;
    return world.spec.map((sec) => ({ area: sec.area, items: sec.items.map((text) => ({ n: ++n, text })) }));
  }, [world]);
  /** Requirements already used as the expected result of a confirmed report: left out of the Pick list. */
  const usedReqs = useMemo(() => {
    const used = found.map((f) => f.report.expected.trim()).filter(Boolean);
    return new Set(reqs.flatMap((sec) => sec.items).filter((r) => used.some((e) => e.includes(r.text))).map((r) => r.n));
  }, [found, reqs]);
  const pickable = useMemo(
    () => reqs.map((sec) => ({ ...sec, items: sec.items.filter((r) => !usedReqs.has(r.n)) })).filter((sec) => sec.items.length > 0),
    [reqs, usedReqs],
  );
  const titleRef = useRef<HTMLInputElement>(null);
  const flagRef = useRef<HTMLInputElement>(null);

  const finished = finishedAt !== null;
  const foundIds = useMemo(() => new Set(found.map((f) => f.bug.id)), [found]);
  const earned = found.reduce((s, f) => s + f.base + f.bonus, 0);
  const score = Math.max(0, earned - falseReports * PENALTY_FALSE - hints.length * PENALTY_HINT);
  const paused = pausedAt !== null;
  const playing = phase === 'play' && !paused && finishedAt === null;
  const elapsed = startedAt ? Math.max(0, (finishedAt ?? pausedAt ?? now) - startedAt - pausedMs) : 0;
  const reporting = playing && (lens || altHeld);

  const start = useCallback(() => {
    setStartedAt((s) => s ?? Date.now());
  }, []);

  useEffect(() => {
    if (!startedAt || finished || paused) return;
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [startedAt, finished, paused]);

  const beginHunt = () => {
    const t = Date.now();
    setPhase('play');
    setStartedAt(t);
    setNow(t);
    track('hunt_started', { world: world.id, level });
  };

  const togglePause = useCallback(() => {
    if (phase !== 'play' || finishedAt !== null) return;
    if (pausedAt !== null) {
      setPausedMs((m) => m + (Date.now() - pausedAt));
      setPausedAt(null);
      setNow(Date.now());
    } else {
      setPausedAt(Date.now());
      setLens(false);
      setHover(null);
    }
  }, [phase, finishedAt, pausedAt]);

  // Leaving the tab pauses the clock.
  useEffect(() => {
    const onVis = () => { if (document.hidden && playing) togglePause(); };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [playing, togglePause]);

  const togglePanel = (p: 'story' | 'spec' | 'progress') => setPanel((cur) => (cur === p ? null : p));

  // ── World API (stable, so the world never re-renders because of it) ──
  const addLog = useCallback((text: string, key = `l${Math.random()}`) => {
    setLogLines((ls) => {
      const last = ls[ls.length - 1];
      if (last && last.key === key) return [...ls.slice(0, -1), { key, text }];
      return [...ls, { key, text }].slice(-60);
    });
  }, []);

  const levelRef = useRef(level);
  levelRef.current = level;
  const api: WorldApi = useMemo(() => ({
    level,
    has: (id: string) => world.bugs.some((b) => b.id === id && b.level === levelRef.current),
    trigger: (id: string) => { triggered.current.add(id); },
    log: (text: string) => addLog(text),
    setUrl: (u: string) => setUrl(u),
  }), [level, world, addLog]);

  // ── Full screen: the real Fullscreen API where available, a fixed overlay otherwise ──
  const toggleFull = useCallback(() => {
    setFull((on) => {
      const next = !on;
      if (next) rootRef.current?.requestFullscreen?.().catch(() => { /* overlay only */ });
      else if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      return next;
    });
  }, []);

  useEffect(() => {
    const change = () => { if (!document.fullscreenElement) setFull(false); };
    document.addEventListener('fullscreenchange', change);
    return () => {
      document.removeEventListener('fullscreenchange', change);
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    };
  }, []);

  // The mission fills the screen, so the page behind it must not scroll.
  useEffect(() => {
    const html = document.documentElement;
    const prev = [document.body.style.overflow, html.style.overflow];
    document.body.style.overflow = 'hidden';
    html.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev[0];
      html.style.overflow = prev[1];
    };
  }, []);

  // ── Keyboard: B toggles the lens, F full screen, Esc closes, Alt shows the lens while held ──
  useEffect(() => {
    const typing = (t: EventTarget | null) => t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
    const down = (e: KeyboardEvent) => {
      if (e.key === 'Alt') setAltHeld(true);
      if ((e.key === 'f' || e.key === 'F') && !typing(e.target) && !e.ctrlKey && !e.metaKey && !e.altKey) toggleFull();
      if (finished) return;
      const plain = !typing(e.target) && !e.ctrlKey && !e.metaKey && !e.altKey;
      if ((e.key === 'p' || e.key === 'P') && plain) togglePause();
      if ((e.key === 'r' || e.key === 'R') && plain) setPanel((cur) => (cur === 'spec' ? null : 'spec'));
      if (!playing) return;
      if (e.key === 'Escape') {
        if (draft) setDraft(null);
        else setLens(false);
      }
      if ((e.key === 'b' || e.key === 'B') && !typing(e.target) && !e.ctrlKey && !e.metaKey) {
        setLens((l) => !l);
        start();
      }
    };
    const up = (e: KeyboardEvent) => { if (e.key === 'Alt') setAltHeld(false); };
    const blur = () => setAltHeld(false);
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', blur);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', blur);
    };
  }, [draft, finished, start, toggleFull, togglePause, playing]);

  useEffect(() => {
    if (draft) setPickReq(false);
    if (draft) window.setTimeout(() => (flagMode ? flagRef : titleRef).current?.focus(), 30);
  }, [draft?.px, draft?.py]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 4200);
    return () => window.clearTimeout(t);
  }, [toast]);

  // ── Auto action log ──
  const onContentClick = (e: ReactMouseEvent<HTMLDivElement>) => {
    start();
    const el = (e.target as HTMLElement).closest<HTMLElement>('button, a, [role="button"], [role="tab"], summary, input[type="checkbox"], input[type="radio"]');
    if (!el || !contentRef.current?.contains(el)) return;
    if (el instanceof HTMLInputElement) addLog(`${el.checked ? 'Ticked' : 'Unticked'} “${fieldName(el)}”`);
    else addLog(`Clicked “${describe(el)}”`);
  };

  const onContentInput = (e: FormEvent<HTMLDivElement>) => {
    const el = e.target as HTMLElement;
    if (!(el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement)) return;
    if (el instanceof HTMLInputElement && (el.type === 'checkbox' || el.type === 'radio')) return;
    start();
    const name = clip(fieldName(el), 30);
    if (el instanceof HTMLSelectElement) {
      addLog(`Chose “${clip(el.selectedOptions[0]?.text ?? el.value, 40)}” in ${name}`);
      return;
    }
    const v = el.value;
    addLog(v ? `Entered “${clip(v, 70)}” in ${name}` : `Cleared ${name}`, `f:${name}`);
  };

  // ── Bug lens ──
  const onMove = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (!reporting || draft) return;
    const c = contentRef.current;
    const t = e.target as HTMLElement;
    if (!c || !c.contains(t) || t === c) return setHover(null);
    const cr = c.getBoundingClientRect();
    const r = t.getBoundingClientRect();
    setHover({ x: r.left - cr.left, y: r.top - cr.top, w: r.width, h: r.height, label: describe(t) });
  };

  useEffect(() => {
    if (!reporting) setHover(null);
  }, [reporting]);

  const openDraft = (e: ReactMouseEvent<HTMLDivElement>) => {
    const c = contentRef.current;
    const f = frameRef.current;
    if (!c || !f) return;
    const t = e.target as HTMLElement;
    const spots: string[] = [];
    for (let el: HTMLElement | null = t; el && el !== c; el = el.parentElement) {
      const s = el.getAttribute('data-spot');
      if (s) spots.push(...s.split(/\s+/).filter(Boolean));
    }
    const cr = c.getBoundingClientRect();
    const fr = f.getBoundingClientRect();
    const cardW = Math.min(380, fr.width - 24);
    const cx = Math.max(12, Math.min(e.clientX - fr.left + 14, fr.width - cardW - 12));
    const cy = Math.max(56, Math.min(e.clientY - fr.top - 24, fr.height - 470));
    const steps = logLines.slice(logMark).slice(-8).map((l, i) => `${i + 1}. ${l.text}`).join('\n');
    setDraft({
      px: e.clientX - cr.left,
      py: e.clientY - cr.top,
      cx,
      cy: Math.max(56, cy),
      spots,
      target: describe(t),
      report: { title: '', severity: '', steps, expected: '', actual: '', flag: '' },
    });
    setHover(null);
  };

  const onCaptureClick = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (finished || !playing) return;
    if (!(lens || e.altKey)) return;
    e.preventDefault();
    e.stopPropagation();
    start();
    openDraft(e);
  };

  // ── Every confirmed bug counts straight away ──
  const flush = () => {
    const q = queue.current;
    if (q.busy || !q.next) return;
    const wait = q.last + 2100 - Date.now();
    if (wait > 0) {
      window.setTimeout(flush, wait);
      return;
    }
    const job = q.next;
    q.next = null;
    q.busy = true;
    q.last = Date.now();
    submitResult({ world: world.id, level, bugIds: job.bugIds, score: job.score, seconds: job.seconds }).then((res) => {
      q.busy = false;
      window.dispatchEvent(new Event(SYNC_EVENT));
      job.done?.(res);
      flush();
    });
  };
  const sendToBoard = (bugIds: string[], score: number, seconds: number, done?: (r: SubmitOutcome) => void) => {
    if (!signedIn) return;
    queue.current.next = { bugIds, score, seconds, done };
    flush();
  };
  const scoreOf = (list: Found[], falseN: number, hintN: number) =>
    Math.max(0, list.reduce((s, f) => s + f.base + f.bonus, 0) - falseN * PENALTY_FALSE - hintN * PENALTY_HINT);
  const secondsNow = () => (startedAt ? Math.round((Date.now() - startedAt - pausedMs - (pausedAt !== null ? Date.now() - pausedAt : 0)) / 1000) : 0);

  // ── Submitting a report ──
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    const r = draft.report;
    let bug: BugDef | undefined;

    if (flagMode) {
      const flag = r.flag.trim();
      if (!flag) return setDraft({ ...draft, warn: 'Paste the flag you captured, e.g. FLAG{…}.' });
      const match = active.find((b) => b.kind === 'flag' && b.flag === flag);
      if (match && foundIds.has(match.id)) return setDraft({ ...draft, warn: found.find((f) => f.bug.id === match.id)?.prior ? 'You captured that flag in an earlier run.' : 'You already captured that flag.' });
      bug = match;
    } else {
      // Something outside the planted bugs can still be sent as a finding, even on a planted bug's spot.
      const canFind = signedIn && findingsSent < MAX_FINDINGS_PER_RUN;
      const cands = active.filter((b) => draft.spots.includes(b.id) && !foundIds.has(b.id));
      bug = cands.find((b) => b.kind === 'visible' || triggered.current.has(b.id));
      if (!bug && cands.length) {
        return setDraft({
          ...draft,
          warn: canFind
            ? 'A planted bug is hidden in this part of the page, but you haven’t made it happen yet. Reporting something outside the requirements? Send it as a finding below.'
            : 'A bug is hidden in this part of the page, but you haven’t made it happen yet. Reporting something else? Close this and click right on the part of the page that shows the problem.',
          ...(canFind ? { miss: true, blocked: true, kind: draft.kind ?? 'functional' } : {}),
        });
      }
      const again = found.find((f) => draft.spots.includes(f.bug.id));
      if (!bug && again) {
        return setDraft({
          ...draft,
          warn: (again.prior
            ? 'You reported this bug in an earlier run, so it can’t be reported again.'
            : 'You’ve already reported the bug here.') + (canFind ? ' Found something else here, outside the requirements? Send it as a finding below.' : ' Look for a different one.'),
          ...(canFind ? { miss: true, blocked: true, kind: draft.kind ?? 'functional' } : {}),
        });
      }
    }

    if (!bug && !flagMode && signedIn && findingsSent < MAX_FINDINGS_PER_RUN) {
      return setDraft({ ...draft, miss: true, warn: undefined, kind: draft.kind ?? 'functional' });
    }
    if (!bug) {
      setFalseReports((n) => n + 1);
      setMisses((m) => [...m, { key: Date.now(), px: draft.px, py: draft.py }]);
      setToast({
        ok: false,
        key: Date.now(),
        title: flagMode ? 'Wrong flag' : 'Not a bug here',
        text: flagMode ? `That flag doesn’t match any flag in this level. (−${PENALTY_FALSE})` : `This part works as expected in this level. (−${PENALTY_FALSE})`,
      });
      track('hunt_false_report', { world: world.id, level });
      setDraft(null);
      return;
    }

    const q = quality(r, bug, flagMode);
    const entry: Found = { bug, report: r, base: diff.points, bonus: q.n, px: draft.px, py: draft.py };
    const next = [...found, entry];
    setFound(next);
    setLogMark(logLines.length);
    setToast({
      ok: true,
      key: Date.now(),
      title: flagMode ? `Flag captured: ${bug.title}` : `Bug confirmed: ${bug.title}`,
      text: `+${diff.points}${q.n ? ` · +${q.n} report quality (${q.parts.join(', ')})` : ' · add steps, expected vs actual and severity for a bonus'}${signedIn ? ' · counted on the board' : ''}`,
    });
    track('bug_found', { world: world.id, level, bug: bug.id });
    setDraft(null);
    // Saved and on the board now, not only when the hunt ends.
    const liveScore = scoreOf(next, falseReports, hints.length);
    const liveSeconds = secondsNow();
    const ids = next.map((f) => f.bug.id);
    if (!practice) {
      const saved = { world: world.id, level, bug_id: bug.id, title: r.title, severity: r.severity || null, steps: r.steps, expected: r.expected, actual: r.actual, flag: r.flag, bonus: q.n };
      rememberReports([{ ...saved, created_at: new Date().toISOString() }]);
      if (signedIn) saveHuntReport(saved);
      saveBest(world.id, level, { found: next.length, total: active.length, score: liveScore, seconds: liveSeconds, ids });
      sendToBoard(ids, liveScore, liveSeconds);
    }
    if (next.length === active.length) {
      setLens(false);
      window.setTimeout(() => finish(next), 900);
    }
  };

  /** Gives up on a report that matched no planted bug: the usual false-report penalty. */
  const countMiss = () => {
    if (!draft) return;
    setFalseReports((n) => n + 1);
    setMisses((m) => [...m, { key: Date.now(), px: draft.px, py: draft.py }]);
    setToast({ ok: false, key: Date.now(), title: 'Not a bug here', text: `This part works as expected in this level. (−${PENALTY_FALSE})` });
    track('hunt_false_report', { world: world.id, level });
    setDraft(null);
  };

  /** Sends a report that matched no planted bug to the backlog as a real finding (no penalty). */
  const sendAsFinding = async () => {
    if (!draft || draft.sending) return;
    const r = draft.report;
    if (r.title.trim().length < 3) return setDraft({ ...draft, warn: 'Give it a short title first (at least 3 characters).' });
    setDraft({ ...draft, sending: true, warn: undefined });
    const res = await sendFinding({
      world: world.id,
      level,
      kind: draft.kind ?? 'functional',
      severity: r.severity || null,
      title: r.title,
      steps: r.steps,
      expected: r.expected,
      actual: r.actual,
      target: draft.target,
    });
    if (!res.ok) return setDraft((d) => (d ? { ...d, sending: false, warn: res.error } : d));
    setFindingsSent((n) => n + 1);
    setToast({ ok: true, key: Date.now(), title: 'Finding sent for review', text: 'No penalty. You’ll see it, and its status, on My reports.' });
    track('hunt_finding_sent', { world: world.id, level });
    setDraft(null);
  };

  const finish = (list = found) => {
    if (finished) return;
    const end = Date.now();
    const pausedTotal = pausedMs + (pausedAt !== null ? end - pausedAt : 0);
    setPausedMs(pausedTotal);
    setPausedAt(null);
    setFinishedAt(end);
    setLens(false);
    setDraft(null);
    const final = scoreOf(list, falseReports, hints.length);
    const seconds = startedAt ? Math.round((end - startedAt - pausedTotal) / 1000) : 0;
    const ids = list.map((f) => f.bug.id);
    // Bugs were saved as they were reported, so compare with how things stood when the round began.
    const before = baseline.current.keys;
    const prior = baseline.current.best;
    if (practice) {
      track('hunt_finished', { world: world.id, level, found: list.length, score: final, seconds });
      setBoard(null);
      return;
    }
    saveBest(world.id, level, { found: list.length, total: active.length, score: final, seconds, ids });
    setNewBest(!!list.length && (!prior || list.length > prior.found || (list.length === prior.found && final > prior.score)));
    const after = unlockedKeys();
    setUnlocks(
      [...after].filter((key) => !before.has(key)).map((key) => {
        const [w, l] = key.split(':') as [WorldDef['id'], Difficulty];
        const h = findHunt(w, l);
        return h ? `${h.city.name}: ${huntLabel(h)}` : huntLabel({ world: w, level: l });
      }),
    );
    track('hunt_finished', { world: world.id, level, found: list.length, score: final, seconds });
    // Every finished run goes to the board, even one that found nothing.
    if (signedIn) {
      setBoard('pending');
      sendToBoard(ids, final, seconds, (res) => {
        setBoard(res);
        if (res.status === 'saved') track('hunt_submitted', { world: world.id, level, score: res.score });
      });
    } else {
      setBoard(signedIn ? null : { status: 'signed-out' });
    }
  };

  const hint = () => {
    const next = active.find((b) => !foundIds.has(b.id) && !hints.includes(b.id));
    if (!next) return;
    start();
    setHints([...hints, next.id]);
  };

  const replay = () => {
    triggered.current = new Set();
    setFindingsSent(0);
    baseline.current = { keys: unlockedKeys(), best: getBest(world.id, level) };
    queue.current.next = null;
    setPractice(false);
    setFound(buildPrior());
    setMisses([]);
    setFalseReports(0);
    setHints([]);
    setToast(null);
    setLogLines([]);
    setLogMark(0);
    setStartedAt(null);
    setPhase('brief');
    setPausedAt(null);
    setPausedMs(0);
    setPanel(null);
    setFinishedAt(null);
    setNewBest(false);
    setUnlocks([]);
    setBoard(null);
    setDraft(null);
    setLens(false);
    setUrl(world.startUrl);
    setRound((r) => r + 1);
  };

  useEffect(() => {
    replay();
  }, [level, world.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Drag the report card by its header, kept inside the frame.
  const cardRef = useRef<HTMLFormElement>(null);
  const startDrag = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!draft || e.button !== 0 || (e.target as HTMLElement).closest('button')) return;
    const f = frameRef.current;
    const card = cardRef.current;
    if (!f || !card) return;
    e.preventDefault();
    const ox = e.clientX - card.offsetLeft;
    const oy = e.clientY - card.offsetTop;
    card.classList.add('is-dragging');
    const move = (ev: PointerEvent) => {
      const x = Math.max(0, Math.min(ev.clientX - ox, f.clientWidth - card.offsetWidth));
      const y = Math.max(0, Math.min(ev.clientY - oy, f.clientHeight - card.offsetHeight));
      card.style.left = `${x}px`;
      card.style.top = `${y}px`;
    };
    const up = () => {
      card.classList.remove('is-dragging');
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      const cx = card.offsetLeft;
      const cy = card.offsetTop;
      setDraft((d) => (d ? { ...d, cx, cy } : d));
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  };

  const set = (patch: Partial<Report>) => draft && setDraft({ ...draft, report: { ...draft.report, ...patch }, warn: undefined });
  const upNext = finished ? nextHunt() : null;
  const nextLevel = upNext && !(upNext.world === world.id && upNext.level === level) ? upNext : null;
  const [cloudsOpen, setCloudsOpen] = useState(false);
  useEffect(() => {
    // The world appears as the clouds part.
    setCloudsOpen(false);
    const t = window.setTimeout(() => setCloudsOpen(true), 350);
    return () => window.clearTimeout(t);
  }, [round, world.id, level]);
  const World = world.Component;

  return (
    <div ref={rootRef} className={`hs-mission ${reporting ? 'is-lens' : ''} ${full ? 'is-full' : ''}`} style={{ ['--world' as string]: world.accent }}>
      {/* ── HUD ── */}
      <div className="hs-hud">
        <button type="button" className="hs-hud__back" onClick={onExit} aria-label="Back to the map">
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div className="hs-hud__title">
          <span className="hs-hud__world"><world.Icon className="w-4 h-4" aria-hidden="true" /> {world.name}</span>
          <span className={`hs-level hs-level--${level}`}>{diff.label}</span>
        </div>
        <div className="hs-hud__meter" aria-label={`${found.length} of ${active.length} found`}>
          {active.map((b, i) => (
            <span key={b.id} className={found[i] ? 'is-on' : ''} />
          ))}
          <strong>{found.length}/{active.length}</strong>
        </div>
        <div className="hs-hud__stat"><Trophy className="w-4 h-4" aria-hidden="true" /> <strong>{score}</strong></div>
        <div className={`hs-hud__stat mono ${paused ? 'is-paused' : ''}`}><Timer className="w-4 h-4" aria-hidden="true" /> {fmt(elapsed)}</div>
        {phase === 'play' && !finished && (
          <button type="button" className="hs-hud__btn" onClick={togglePause} aria-pressed={paused} title={paused ? 'Resume (P)' : 'Pause (P)'}>
            {paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
            <span>{paused ? 'Resume' : 'Pause'}</span>
          </button>
        )}
        {phase === 'play' && !finished && (
          <button type="button" className="hs-hud__btn hs-hud__btn--end" onClick={() => finish()} title="End the hunt now and score what you’ve found">
            <Square className="w-4 h-4" />
            <span>End</span>
          </button>
        )}
        <div className="hs-hud__tabs" role="group" aria-label="Side panel">
          <button type="button" className={panel === 'story' ? 'is-on' : ''} aria-pressed={panel === 'story'} onClick={() => togglePanel('story')} title="Mission story">
            <BookOpen className="w-4 h-4" /><span>Story</span>
          </button>
          <button type="button" className={panel === 'spec' ? 'is-on' : ''} aria-pressed={panel === 'spec'} onClick={() => togglePanel('spec')} title="Requirements (R)">
            <ClipboardList className="w-4 h-4" /><span>{flagMode ? 'Rules' : 'Requirements'}</span>
          </button>
          <button type="button" className={panel === 'progress' ? 'is-on' : ''} aria-pressed={panel === 'progress'} onClick={() => togglePanel('progress')} title="Found, hints and action log">
            <ListChecks className="w-4 h-4" /><span>Progress</span>
          </button>
        </div>
        {playing && (
          <button
            type="button"
            className={`hs-lens-btn ${lens ? 'is-on' : ''}`}
            aria-pressed={lens}
            onClick={() => { setLens((l) => !l); start(); }}
          >
            <Crosshair className="w-4 h-4" aria-hidden="true" />
            {lens ? 'Click the bug' : 'Report bug'}
            <kbd>B</kbd>
          </button>
        )}
        {canReveal && (
          <button
            type="button"
            className={`hs-hud__full hs-reveal-btn ${reveal ? 'is-on' : ''}`}
            onClick={() => setRevealOn((v) => !v)}
            aria-pressed={reveal}
            title="Admin: outline every bug in this level"
          >
            {reveal ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            <span className="sr-only">{reveal ? 'Hide bugs' : 'Show bugs'}</span>
          </button>
        )}
        <button type="button" className="hs-hud__full" onClick={toggleFull} aria-pressed={full} title={full ? 'Exit full screen (F)' : 'Full screen (F)'}>
          {full ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          <span>{full ? 'Exit' : 'Full screen'}</span>
        </button>
      </div>

      <div className={`hs-body ${panel ? 'has-panel' : ''}`}>
        {/* ── The world, in a fake browser ── */}
        <div className={`hs-frame ${phase === 'brief' || paused ? 'is-dim' : ''}`} ref={frameRef}>
          <CloudCurtain open={cloudsOpen} />
          <div className="hs-chrome" aria-hidden="true">
            <span className="hs-dots"><i /><i /><i /></span>
            <span className="hs-url"><Lock className="w-3 h-3" /> {url}</span>
            {reporting && !finished && <span className="hs-chrome__mode"><Crosshair className="w-3.5 h-3.5" /> Report mode</span>}
          </div>
          <div className="hs-viewport">
            <div
              className="hs-content"
              ref={contentRef}
              onClickCapture={onCaptureClick}
              onClick={onContentClick}
              onChange={onContentInput}
              onMouseMove={onMove}
              onMouseLeave={() => setHover(null)}
            >
              <Suspense fallback={<div className="hs-loading">Loading {world.product}…</div>}>
                <World key={`${level}-${round}`} {...api} />
              </Suspense>

              {/* Admin only: outline where each bug left in this level can be pinned. */}
              {reveal && (
                <>
                  <style>{active
                    .filter((b) => b.kind !== 'flag' && !foundIds.has(b.id))
                    .map((b) => `.hs-content [data-spot~="${b.id}"]{outline:2px dashed #dc2626!important;outline-offset:2px}`)
                    .join('')}</style>
                  <div className="hs-devspots" aria-hidden>
                    <strong>
                      ADMIN · {active.length} {flagMode ? 'flags' : 'bugs'} in this level
                      <span className="hs-devspots__count">{foundIds.size}/{active.length} found</span>
                    </strong>
                    {active.map((b, i) => {
                      const done = foundIds.has(b.id);
                      return (
                        <div key={b.id} className={done ? 'is-done' : ''}>
                          <span className="hs-devspots__n">{done ? '✓' : `${i + 1}.`}</span> <code>{b.id}</code> {b.title}
                          {!done && <em>{b.hint}</em>}
                        </div>
                      );
                    })}
                  </div>
                </>
              )}

              {/* Pins */}
              {found.filter((f) => !f.prior).map((f, i) => (
                <span key={f.bug.id} className="hs-pin is-found" style={{ left: f.px, top: f.py }} title={f.bug.title}>
                  {i + 1}
                  <span className="hs-burst" aria-hidden="true">{Array.from({ length: 10 }, (_, k) => <i key={k} style={{ ['--a' as string]: `${k * 36}deg` }} />)}</span>
                </span>
              ))}
              {misses.map((m) => <span key={m.key} className="hs-pin is-miss" style={{ left: m.px, top: m.py }}>✕</span>)}
              {draft && <span className="hs-pin is-draft" style={{ left: draft.px, top: draft.py }}><Bug className="w-3.5 h-3.5" /></span>}
              {hover && !draft && (
                <span className="hs-hover" style={{ left: hover.x, top: hover.y, width: hover.w, height: hover.h }}>
                  <em>Report: {hover.label}</em>
                </span>
              )}
            </div>
          </div>

          {/* Report card, right where the player clicked */}
          {draft && (
            <form ref={cardRef} className="hs-card" style={{ left: draft.cx, top: draft.cy }} onSubmit={submit} onKeyDown={(e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) submit(e); }}>
              <div className="hs-card__head" onPointerDown={startDrag} title="Drag to move">
                <span><GripHorizontal className="w-4 h-4 hs-card__grip" aria-hidden="true" /><Bug className="w-4 h-4" aria-hidden="true" /> {flagMode ? 'Submit a flag' : 'New bug report'}</span>
                <button type="button" onClick={() => setDraft(null)} aria-label="Cancel report"><X className="w-4 h-4" /></button>
              </div>
              <p className="hs-card__where">On: <strong>{draft.target}</strong></p>
              {flagMode && (
                <label className="hs-field">
                  <span>Flag</span>
                  <input ref={flagRef} className="mono" value={draft.report.flag} onChange={(e) => set({ flag: e.target.value })} placeholder="FLAG{...}" spellCheck={false} />
                </label>
              )}
              <label className="hs-field">
                <span>Title</span>
                <input ref={titleRef} value={draft.report.title} onChange={(e) => set({ title: e.target.value })} placeholder={flagMode ? 'Where the flag was hidden' : 'What is wrong, in one line'} />
              </label>
              <div className="hs-field">
                <span>Severity</span>
                <div className="hs-sev" role="radiogroup" aria-label="Severity">
                  {SEVERITIES.map((s) => (
                    <button
                      type="button"
                      key={s.id}
                      role="radio"
                      aria-checked={draft.report.severity === s.id}
                      className={`hs-sev--${s.id} ${draft.report.severity === s.id ? 'is-on' : ''}`}
                      onClick={() => set({ severity: s.id })}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>
              <label className="hs-field">
                <span>{flagMode ? 'How you got it' : 'Steps to reproduce'} <em>pre-filled from what you did</em></span>
                <textarea rows={4} value={draft.report.steps} onChange={(e) => set({ steps: e.target.value })} />
              </label>
              {!flagMode && (
                <div className="hs-field-row">
                  <div className="hs-field">
                    <span className="hs-field__row">
                      <label htmlFor="hs-expected">Expected</label>
                      {pickable.length > 0 && (
                        <button type="button" className="hs-linkbtn" onClick={() => setPickReq((v) => !v)} aria-expanded={pickReq} title="Use a requirement as the expected result">
                          <ClipboardList className="w-3 h-3" aria-hidden="true" /> Pick
                        </button>
                      )}
                    </span>
                    <textarea id="hs-expected" rows={2} value={draft.report.expected} onChange={(e) => set({ expected: e.target.value })} placeholder="What should happen?" />
                  </div>
                  <label className="hs-field">
                    <span>Actual</span>
                    <textarea rows={2} value={draft.report.actual} onChange={(e) => set({ actual: e.target.value })} />
                  </label>
                </div>
              )}
              {pickReq && !flagMode && (
                <div className="hs-reqpick" role="listbox" aria-label="Pick the requirement this breaks">
                  {pickable.map((sec) => (
                    <div key={sec.area}>
                      <p>{sec.area}</p>
                      {sec.items.map((r) => (
                        <button
                          type="button"
                          role="option"
                          aria-selected={draft.report.expected === r.text}
                          key={r.n}
                          onClick={() => { set({ expected: r.text }); setPickReq(false); }}
                        >
                          <b>R{r.n}</b> {r.text}
                        </button>
                      ))}
                    </div>
                  ))}
                </div>
              )}
              {draft.warn && <p className="hs-card__warn" role="status">{draft.warn}</p>}
              {draft.miss ? (
                <div className="hs-miss" role="status">
                  {draft.blocked ? (
                    <p><strong>A bug outside the requirements?</strong> Send it as a finding: no penalty, and you get points if it’s accepted.</p>
                  ) : (
                    <p><strong>Not one of the planted bugs in this level.</strong> If it’s a real problem, send it as a finding: no penalty, and you get points if it’s accepted.</p>
                  )}
                  <div className="hs-miss__kind" role="radiogroup" aria-label="Type of finding">
                    {([['functional', 'Functional'], ['non_functional', 'Non-functional']] as const).map(([k, label]) => (
                      <button key={k} type="button" role="radio" aria-checked={draft.kind === k} className={draft.kind === k ? 'is-on' : ''} onClick={() => setDraft({ ...draft, kind: k })}>
                        {label}
                      </button>
                    ))}
                  </div>
                  <p className="muted small">Non-functional: layout, speed, wording, accessibility, security. {MAX_FINDINGS_PER_RUN - findingsSent} left this run.</p>
                  <div className="hs-card__foot">
                    <button type="button" className="btn btn--primary btn--sm" onClick={sendAsFinding} disabled={draft.sending}>
                      <Bug className="w-4 h-4" /> {draft.sending ? 'Sending…' : 'Send as finding'}
                    </button>
                    {draft.blocked ? (
                      <button type="button" className="btn btn--ghost btn--sm" onClick={() => setDraft(null)} disabled={draft.sending}>Cancel</button>
                    ) : (
                      <button type="button" className="btn btn--ghost btn--sm" onClick={countMiss} disabled={draft.sending}>Count as miss (−{PENALTY_FALSE})</button>
                    )}
                  </div>
                  <Link to="/playground/reports" className="hs-miss__link" target="_blank" rel="noopener">See my reports</Link>
                </div>
              ) : (
                <div className="hs-card__foot">
                  <button type="submit" className="btn btn--primary btn--sm">{flagMode ? <Flag className="w-4 h-4" /> : <Bug className="w-4 h-4" />} Submit</button>
                  <span className="muted small">Ctrl+Enter · Esc to cancel</span>
                </div>
              )}
            </form>
          )}

          {toast && (
            <div key={toast.key} className={`hs-toast ${toast.ok ? 'is-ok' : 'is-bad'}`} role="status">
              <strong>{toast.title}</strong>
              <span>{toast.text}</span>
            </div>
          )}

          {phase === 'brief' && !finished && (
            <Briefing
              world={world}
              level={level}
              count={active.length}
              reported={practice ? 0 : priorCount}
              reqs={reqs}
              onStart={beginHunt}
              onPractice={allReported ? () => { setPractice(true); setFound([]); beginHunt(); } : undefined}
            />
          )}

          {paused && !finished && (
            <div className="hs-pause" role="dialog" aria-label="Paused">
              <div className="hs-pause__card">
                <Pause className="w-7 h-7" aria-hidden="true" />
                <h2>Paused</h2>
                <p className="muted small">The clock is stopped at {fmt(elapsed)}. The app is hidden until you resume.</p>
                <button type="button" className="btn btn--primary" onClick={togglePause} autoFocus><Play className="w-4 h-4" /> Resume <kbd>P</kbd></button>
                <button type="button" className="btn btn--ghost" onClick={() => finish()}><Square className="w-4 h-4" /> End hunt</button>
                <div className="toolbar" style={{ justifyContent: 'center' }}>
                  <button type="button" className="btn btn--ghost btn--sm" onClick={() => setPanel('story')}>Story</button>
                  <button type="button" className="btn btn--ghost btn--sm" onClick={() => setPanel('spec')}>{flagMode ? 'Rules' : 'Requirements'}</button>
                </div>
              </div>
            </div>
          )}

          {finished && (
            <Debrief
              world={world}
              active={active}
              found={found}
              score={score}
              time={fmt(elapsed)}
              falseReports={falseReports}
              hints={hints.length}
              points={diff.points}
              practice={practice}
              newBest={newBest}
              unlocks={unlocks}
              board={board}
              onReplay={replay}
              onNext={nextLevel ? () => onPlay(nextLevel.world, nextLevel.level) : undefined}
              nextLabel={nextLevel ? `${nextLevel.city.name}: ${huntLabel(nextLevel)}` : undefined}
              onExit={onExit}
            />
          )}
        </div>

        {/* ── Side panel: hidden until the player opens it ── */}
        {panel && (
          <aside className="hs-side" aria-label="Side panel">
            <div className="hs-side__head">
              <div className="hs-side__tabs" role="tablist">
                <button type="button" role="tab" aria-selected={panel === 'story'} className={panel === 'story' ? 'is-on' : ''} onClick={() => setPanel('story')}>Story</button>
                <button type="button" role="tab" aria-selected={panel === 'spec'} className={panel === 'spec' ? 'is-on' : ''} onClick={() => setPanel('spec')}>{flagMode ? 'Rules' : 'Requirements'}</button>
                <button type="button" role="tab" aria-selected={panel === 'progress'} className={panel === 'progress' ? 'is-on' : ''} onClick={() => setPanel('progress')}>Progress</button>
              </div>
              <button type="button" className="hs-side__close" onClick={() => setPanel(null)} aria-label="Close side panel"><X className="w-4 h-4" /></button>
            </div>

            {panel === 'story' && (
              <section className="hs-panel">
                <p className="hs-panel__title">{world.product} · {diff.label}</p>
                <p className="hs-brief">{world.blurb}</p>
                <p className="hs-brief hs-brief--quote">{world.briefing[level]}</p>
                <p className="muted small">
                  {active.length} {flagMode ? 'flags' : 'bugs'} hidden in this level, {diff.points} points each. To report: press <strong>Report bug</strong> (<kbd>B</kbd>) or hold <kbd>Alt</kbd>,
                  then click right where the problem is. <kbd>P</kbd> pauses, <kbd>R</kbd> opens the requirements.
                </p>
              </section>
            )}

            {panel === 'spec' && (
              <section className="hs-panel">
                <p className="hs-panel__title">{flagMode ? 'Rules' : 'Requirements'}</p>
                <p className="muted small">
                  {flagMode
                    ? 'The flag is your expected result: find it and submit it exactly.'
                    : 'This is how the product should behave: your expected result. Anything that doesn’t match is a bug.'}
                  {!flagMode && draft && ' Click one to use it as Expected.'}
                </p>
                <div className="hs-reqs">
                  {reqs.map((sec, si) => (
                    <div key={sec.area} className={`hs-reqs__sec ${openReq === si || openReq === null || reqs.length === 1 ? 'is-open' : ''}`}>
                      {reqs.length > 1 && (
                        <button type="button" className="hs-reqs__area" onClick={() => setOpenReq(openReq === si ? -1 : si)} aria-expanded={openReq === si || openReq === null}>
                          {sec.area} <span>{sec.items.length}</span>
                        </button>
                      )}
                      <ol>
                        {sec.items.map((r) => (
                          <li key={r.n}>
                            {draft && !flagMode ? (
                              <button type="button" onClick={() => set({ expected: r.text })}><b>R{r.n}</b> {r.text}</button>
                            ) : (
                              <span><b>R{r.n}</b> {r.text}</span>
                            )}
                          </li>
                        ))}
                      </ol>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {panel === 'progress' && (
              <>
                <section className="hs-panel">
                  <p className="hs-panel__title">{flagMode ? 'Captured' : 'Reported'}</p>
                  {found.length === 0 ? (
                    <p className="muted small">Nothing yet.</p>
                  ) : (
                    <ol className="hs-found">
                      {found.map((f) => (
                        <li key={f.bug.id}>
                          <span className={`hs-sevdot hs-sev--${f.bug.severity}`} />
                          <span>{f.bug.title}</span>
                          <em>+{f.base + f.bonus}</em>
                        </li>
                      ))}
                    </ol>
                  )}
                  {phase === 'play' && !finished && (
                    <div className="toolbar">
                      <button type="button" className="btn btn--ghost btn--sm" onClick={hint} disabled={hints.length + found.length >= active.length}>
                        <Lightbulb className="w-4 h-4" /> Hint (−{PENALTY_HINT})
                      </button>
                      <button type="button" className="btn btn--ghost btn--sm" onClick={() => finish()}><Square className="w-4 h-4" /> End hunt</button>
                    </div>
                  )}
                  {hints.filter((h) => !foundIds.has(h)).map((h) => (
                    <p key={h} className="hs-hint"><Lightbulb className="w-3.5 h-3.5" aria-hidden="true" /> {active.find((b) => b.id === h)!.hint}</p>
                  ))}
                </section>
                <section className="hs-panel">
                  <p className="hs-panel__title">Action log</p>
                  {logLines.length === 0 ? (
                    <p className="muted small">Your clicks and inputs show up here and fill in your steps to reproduce.</p>
                  ) : (
                    <ol className="hs-log">
                      {logLines.slice(-10).map((l, i) => <li key={`${l.key}-${i}`}>{l.text}</li>)}
                    </ol>
                  )}
                </section>
              </>
            )}
          </aside>
        )}
      </div>
    </div>
  );
}

function Briefing({ world, level, count, reported, reqs, onStart, onPractice }: {
  world: WorldDef;
  level: Difficulty;
  count: number;
  /** Bugs already reported in earlier runs. */
  reported: number;
  reqs: { area: string; items: { n: number; text: string }[] }[];
  onStart: () => void;
  /** Set when every bug is already reported: a practice run that isn't scored. */
  onPractice?: () => void;
}) {
  const diff = DIFFICULTIES.find((d) => d.id === level)!;
  const noun = world.flagMode ? 'flags' : 'bugs';
  const [sound, setSoundState] = useState(soundOn);

  // Story mode: the briefing is read aloud when it opens (sound is on by default).
  useEffect(() => {
    const sync = () => setSoundState(soundOn());
    window.addEventListener(SOUND_EVENT, sync);
    if (soundOn()) narrate(`${world.product}. ${world.blurb} ${world.briefing[level]}`);
    return () => {
      window.removeEventListener(SOUND_EVENT, sync);
      hush();
    };
  }, [world, level]);

  const toggle = () => {
    const on = !soundOn();
    setSound(on);
    if (on) narrate(`${world.product}. ${world.blurb} ${world.briefing[level]}`);
  };

  return (
    <div className="hs-brieflay" role="dialog" aria-label="Mission briefing">
      <div className="hs-brieflay__inner">
        <button type="button" className="hs-brieflay__sound" onClick={toggle} aria-pressed={sound} aria-label={sound ? 'Stop reading the briefing aloud' : 'Read the briefing aloud'} title={sound ? 'Sound on' : 'Sound off'}>
          {sound ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
        </button>
        <p className="hs-debrief__kicker">Mission briefing · <span className={`hs-level hs-level--${level}`}>{diff.label}</span></p>
        <h2><world.Icon className="w-6 h-6" aria-hidden="true" /> {world.product}</h2>
        <p className="hs-brieflay__story">{world.blurb}</p>
        <blockquote className="hs-brieflay__quote">{world.briefing[level]}</blockquote>

        <div className="hs-brieflay__facts">
          <div><strong>{reported ? `${count - reported}/${count}` : count}</strong><span>{reported ? `${noun} left to find` : `${noun} hidden`}</span></div>
          <div><strong>+{diff.points}</strong><span>per {world.flagMode ? 'flag' : 'bug'}</span></div>
          <div><strong>+5</strong><span>for a good report</span></div>
          <div><strong>−2</strong><span>false report</span></div>
        </div>

        {reqs.length > 0 && (
          <section>
            <h3>{world.flagMode ? 'Rules of engagement' : 'Requirements: what the product should do'}</h3>
            <p className="muted small">{world.flagMode ? 'Read these before you start.' : 'These are your expected results. Anything that behaves differently is a bug. You can reopen them any time with R.'}</p>
            <div className="hs-brieflay__reqs">
              {reqs.map((sec) => (
                <div key={sec.area}>
                  {reqs.length > 1 && <p>{sec.area}</p>}
                  <ol>
                    {sec.items.map((r) => <li key={r.n}><b>R{r.n}</b> {r.text}</li>)}
                  </ol>
                </div>
              ))}
            </div>
          </section>
        )}

        <section>
          <h3>How to report</h3>
          <ol className="hs-brieflay__steps">
            <li><strong>Explore.</strong> Use the app like a real customer, then like a tester.</li>
            <li><strong>Aim.</strong> Press <kbd>B</kbd> for Report bug, or hold <kbd>Alt</kbd>.</li>
            <li><strong>Click the bug.</strong> Fill in the report card right there. Your steps are pre-filled.</li>
          </ol>
        </section>

        {reported > 0 && (
          <p className={`hs-unlock ${onPractice ? 'is-open' : ''}`}>
            <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
            {onPractice
              ? ` You’ve reported all ${count} ${noun} in this level. Your reports are kept; play again for practice (not scored).`
              : ` You reported ${reported} of ${count} ${noun} in earlier runs. They’re kept and can’t be reported again: find the other ${count - reported}.`}
          </p>
        )}
        <div className="hs-brieflay__go">
          {onPractice ? (
            <button type="button" className="btn btn--primary" onClick={onPractice} autoFocus><RotateCcw className="w-4 h-4" /> Practice again</button>
          ) : (
            <button type="button" className="btn btn--primary" onClick={onStart} autoFocus><Play className="w-4 h-4" /> {reported ? 'Continue the hunt' : 'Start the hunt'}</button>
          )}
          <span className="muted small">The clock starts now. <kbd>P</kbd> pauses it.</span>
        </div>
      </div>
    </div>
  );
}

/** The most report-quality points one report can earn (see quality()). */
const MAX_QUALITY = 5;

/** What a report missed out on, phrased as how to get it next time. */
function qualityTips(r: Report, bug: BugDef, flagMode: boolean): string[] {
  const tips: string[] = [];
  if (r.title.trim().length < 8) tips.push('Write a clearer title of 8 characters or more (+1).');
  if (r.steps.split('\n').filter((l) => l.trim()).length < 2) tips.push('List at least two steps to reproduce (+2).');
  if (!flagMode && !(r.expected.trim() && r.actual.trim())) tips.push('Fill in both Expected and Actual; Pick a requirement for Expected (+1).');
  if (flagMode && r.steps.trim().length < 20) tips.push('Write up how you got the flag in a sentence or two (+1).');
  if (r.severity !== bug.severity) {
    tips.push(r.severity ? `Severity: you chose ${r.severity}, this one is ${bug.severity}. Think about how many users it hurts and how badly (+1).` : `Set a severity; this one is ${bug.severity} (+1).`);
  }
  return tips;
}

function Debrief({ world, active, found, score, time, falseReports, hints, points, practice, newBest, unlocks, board, onReplay, onNext, nextLabel, onExit }: {
  world: WorldDef;
  active: BugDef[];
  found: Found[];
  score: number;
  time: string;
  falseReports: number;
  hints: number;
  points: number;
  practice: boolean;
  newBest: boolean;
  unlocks: string[];
  board: SubmitOutcome | 'pending' | null;
  onReplay: () => void;
  onNext?: () => void;
  nextLabel?: string;
  onExit: () => void;
}) {
  const all = found.length === active.length;
  const need = needToClear(active.length);
  const gained = found.reduce((t, f) => t + f.bonus, 0);
  const lost = found.length * MAX_QUALITY - gained;
  const noun = world.flagMode ? 'flags' : 'bugs';
  return (
    <div className="hs-debrief" role="dialog" aria-label="Mission debrief">
      <div className="hs-debrief__inner">
        <p className="hs-debrief__kicker">{all ? 'Mission complete' : 'Mission over'}</p>
        <h2>You found {found.length} of {active.length} {world.flagMode ? 'flags' : 'bugs'}</h2>
        {practice && <p className="muted small">Practice run: not scored and not saved. Your earlier reports are kept.</p>}
        {!practice && found.some((f) => f.prior) && (
          <p className="muted small">{found.filter((f) => !f.prior).length} this run, {found.filter((f) => f.prior).length} from earlier runs.</p>
        )}
        <div className="hs-debrief__stats">
          <div><strong>{score}</strong><span>Score{newBest ? ' · new best' : ''}</span></div>
          <div><strong className="mono">{time}</strong><span>Time</span></div>
          <div><strong>{falseReports}</strong><span>False reports</span></div>
          <div><strong>{hints}</strong><span>Hints</span></div>
        </div>
        <div className="hs-debrief__notes">
          {unlocks.length > 0 ? (
            <p className="hs-unlock is-open"><LockOpen className="w-4 h-4" aria-hidden="true" /> Unlocked: {unlocks.join(' and ')}.</p>
          ) : found.length < need ? (
            <p className="hs-unlock"><Lock className="w-4 h-4" aria-hidden="true" /> Find {need - found.length} more {need - found.length === 1 ? noun.slice(0, -1) : noun} ({need} of {active.length}) to clear this level and open the next stop.</p>
          ) : null}
          {board === 'pending' && <p className="hs-unlock"><Medal className="w-4 h-4" aria-hidden="true" /> Sending your result to the leaderboard…</p>}
          {board && board !== 'pending' && board.status === 'saved' && (
            <p className="hs-unlock is-open">
              <Medal className="w-4 h-4" aria-hidden="true" />
              {board.place ? ` You’re #${board.place} on the Top Tester board.` : ' Saved to the leaderboard.'}
              {!board.best && ' (Your earlier run on this level was better, so that one counts.)'}
            </p>
          )}
          {board && board !== 'pending' && board.status === 'signed-out' && found.length > 0 && (
            <p className="hs-unlock"><Medal className="w-4 h-4" aria-hidden="true" /> Sign in on the map page to put this run on the Top Tester board. It’s saved here and goes up when you sign in.</p>
          )}
          {board && board !== 'pending' && board.status === 'no-nickname' && (
            <p className="hs-unlock"><Medal className="w-4 h-4" aria-hidden="true" /> Pick a nickname on the map page to join the leaderboard.</p>
          )}
          {board && board !== 'pending' && board.status === 'offline' && (
            <p className="hs-unlock"><Medal className="w-4 h-4" aria-hidden="true" /> The leaderboard is offline. Your result is saved in this browser.</p>
          )}
          {board && board !== 'pending' && board.status === 'rejected' && (
            <p className="hs-unlock"><Medal className="w-4 h-4" aria-hidden="true" /> Not added to the leaderboard: {board.message}</p>
          )}
        </div>
        {!all && (
          <section className="hs-coach" aria-label="How to score higher">
            <h3>How to score higher</h3>
            <ul>
              <li>
                <strong>{active.length - found.length} {active.length - found.length === 1 ? noun.slice(0, -1) : noun} still hidden</strong>, worth up to{' '}
                {(active.length - found.length) * (points + MAX_QUALITY)} more points. They stay secret so you can replay and find them yourself.
              </li>
              {lost > 0 && (
                <li><strong>Report quality: {gained}/{found.length * MAX_QUALITY} bonus points.</strong> The tips under each of your reports show where the other {lost} went.</li>
              )}
              {falseReports > 0 && (
                <li>
                  <strong>{falseReports} false {falseReports === 1 ? 'report' : 'reports'} cost {falseReports * PENALTY_FALSE} points.</strong> Make the bug happen first, then click
                  right on the spot where it shows. Not a planted bug? Send it as a finding instead.
                </li>
              )}
              {hints > 0 && <li><strong>{hints} {hints === 1 ? 'hint' : 'hints'} cost {hints * PENALTY_HINT} points.</strong> Try the requirements list first: every bug breaks one of them.</li>}
              <li><strong>Method:</strong> {DIFFICULTIES.find((d) => d.id === active[0]?.level)?.blurb ?? 'Compare what the app does with each requirement.'} Go through the requirements one by one and check each against the app.</li>
            </ul>
          </section>
        )}
        {!all && <h3 className="hs-debrief__sub">{found.length ? 'Your reports' : 'No confirmed reports this time'}</h3>}
        <div className="hs-debrief__list">
          {(all ? active : found.map((f) => f.bug)).map((b) => {
            const f = found.find((x) => x.bug.id === b.id);
            return (
              <article key={b.id} className={`hs-db ${f ? 'is-found' : 'is-miss'}`}>
                <header>
                  <strong>{f ? '✓' : '✗'} {b.title}</strong>
                  <span className={`hs-sevtag hs-sev--${b.severity}`}>{b.severity}</span>
                  {b.tag && <span className="hs-reftag">{b.tag}</span>}
                </header>
                <p>{b.explanation}</p>
                {b.flag && <p className="mono small">{b.flag}</p>}
                <p className="hs-db__lesson">Lesson: {b.lesson}</p>
                {f && f.report.title && <p className="muted small">Your report{f.prior ? ' (earlier run)' : ''}: “{f.report.title}”</p>}
                {f && f.prior && !f.report.title && <p className="muted small">Reported in an earlier run.</p>}
                {f && !(f.prior && !f.report.title) && (() => {
                  const tips = qualityTips(f.report, b, !!world.flagMode);
                  return (
                    <div className="hs-db__score">
                      <span className="mono small">+{f.base} found · +{f.bonus}/{MAX_QUALITY} report quality</span>
                      {tips.length > 0 && <ul>{tips.map((t) => <li key={t}>{t}</li>)}</ul>}
                    </div>
                  );
                })()}
              </article>
            );
          })}
        </div>
        <div className="toolbar">
          {onNext && <button type="button" className="btn btn--primary btn--sm" onClick={onNext}>Next: {nextLabel}</button>}
          <button type="button" className="btn btn--ghost btn--sm" onClick={onReplay}><RotateCcw className="w-4 h-4" /> Replay</button>
          <button type="button" className="btn btn--ghost btn--sm" onClick={onExit}><MapIcon className="w-4 h-4" /> Back to map</button>
        </div>
      </div>
    </div>
  );
}

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, Copy, Flag, Linkedin, RotateCcw, ShieldCheck } from 'lucide-react';
import PageShell from '../PageShell';
import NotFound from '../NotFound';
import LevelChoices from './LevelChoices';
import SignInModal from '../../hunt/SignInModal';
import GuestBar from '../../hunt/GuestBar';
import { startGuest } from '../../lib/guest';
import { useExamAccount, type ExamAccount } from '../../exam/useExamAccount';
import { pushAttempt, pushResults } from '../../lib/examApi';
import { pageMeta, SITE, type PageMeta } from '../../lib/seo';
import { track } from '../../lib/analytics';
import {
  buildPaper,
  CHAPTERS,
  clearSession,
  drawPaper,
  EXAM,
  formatClock,
  isAnswered,
  GUEST,
  isCorrect,
  LEVELS,
  loadAttempt,
  loadSession,
  paperInfo,
  paperRev,
  passMarkFor,
  POOL,
  practicePool,
  saveResult,
  saveSession,
  score,
  type ExamQuestion,
  type ExamSession,
  type PaperInfo,
} from '../../exam/exam';

const KEYS = ['A', 'B', 'C', 'D', 'E'];
const LOW_TIME_MS = 5 * 60_000;

function metaFor(info: PaperInfo): PageMeta {
  const path = `/exam/${info.id}`;
  const listed = pageMeta(path);
  if (listed.path === path) return listed;
  return {
    path,
    title: `${info.title}: free ISTQB CTFL practice | Surya Joshi`,
    description: `${info.title}. Free ISTQB Foundation Level style practice questions with explanations.`,
    heading: info.title,
  };
}

export default function ExamRunner() {
  const { paperId = '' } = useParams();
  // Memoised so the object identity stays stable for the runner's hooks.
  const info = useMemo(() => paperInfo(paperId), [paperId]);
  const account = useExamAccount();
  const [asking, setAsking] = useState(false);
  const { signedIn } = account;
  useEffect(() => {
    if (signedIn) setAsking(false);
  }, [signedIn]);
  if (!info) return <NotFound />;
  if (!account.loaded) {
    return (
      <PageShell meta={metaFor(info)} intro={<IntroText info={info} />}>
        <div className="card" aria-busy="true"><p className="muted">Loading your progress…</p></div>
      </PageShell>
    );
  }
  return (
    <Runner
      key={`${info.id}:${account.ownerId}`}
      info={info}
      account={account}
      onSignIn={() => setAsking(true)}
      signIn={asking && !signedIn && (
        <SignInModal player={account.player} purpose="exam" onClose={() => setAsking(false)} onGuest={() => setAsking(false)} onSignedIn={account.refresh} />
      )}
    />
  );
}

/** Sends the attempt just saved in this browser to the learner's account. */
function syncAttempt(ownerId: string | null) {
  const attempt = loadAttempt();
  if (ownerId && ownerId !== GUEST && attempt) pushAttempt(ownerId, attempt);
}

function Runner({ info, account, onSignIn, signIn }: {
  info: PaperInfo;
  account: ExamAccount;
  onSignIn: () => void;
  /** The sign-in dialog while it is open. */
  signIn: ReactNode;
}) {
  const { ownerId } = account;
  const meta = metaFor(info);
  const [session, setSession] = useState<ExamSession | null>(() => loadSession(info.id));
  const [extended, setExtended] = useState(false);
  const [current, setCurrent] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const [confirming, setConfirming] = useState(false);

  const seed = session?.seed;
  const drawn = session?.questions;
  const questions = useMemo(() => (seed ? buildPaper(info, seed, drawn) : []), [info, seed, drawn]);
  const view = !session ? 'intro' : session.submittedAt ? 'result' : 'exam';
  const endsAt = session && session.durationMs ? session.startedAt + session.durationMs : null;
  const remaining = endsAt === null ? null : endsAt - now;

  // When the question on screen was opened, to measure the time spent on it.
  const openedAt = useRef(Date.now());
  const withTime = useCallback((s: ExamSession, id: string, until = Date.now()): ExamSession => {
    const ms = Math.max(0, until - openedAt.current);
    openedAt.current = until;
    return { ...s, spent: { ...s.spent, [id]: (s.spent?.[id] ?? 0) + ms } };
  }, []);

  const persist = useCallback((next: ExamSession) => {
    saveSession(next);
    syncAttempt(ownerId);
    setSession(next);
  }, [ownerId]);

  const start = () => {
    const minutes = extended ? EXAM.extendedMinutes : EXAM.minutes;
    // New question and option order on every attempt; fixed papers keep the same 40 questions.
    const newSeed = Date.now().toString(36);
    const next: ExamSession = {
      paperId: info.id,
      seed: newSeed,
      questions: drawPaper(info, newSeed),
      rev: paperRev(info.id),
      startedAt: Date.now(),
      durationMs: info.timed ? minutes * 60_000 : 0,
      answers: {},
      flags: [],
    };
    persist(next);
    openedAt.current = next.startedAt;
    setCurrent(0);
    setNow(Date.now());
    window.scrollTo(0, 0);
    track('exam_start', { paper: info.id, timed: info.timed, extended: info.timed && extended });
  };

  const submit = useCallback(
    (auto: boolean) => {
      if (!session || session.submittedAt) return;
      const end = endsAt === null ? Date.now() : Math.min(Date.now(), endsAt);
      const done = { ...withTime(session, questions[current].id, end), submittedAt: end };
      persist(done);
      setConfirming(false);
      const result = {
        ...score(questions, done.answers, info, end - done.startedAt, done.spent),
        startedAt: done.startedAt,
        rev: done.rev ?? 1,
      };
      saveResult(result);
      if (ownerId && ownerId !== GUEST) void pushResults(ownerId, [result]);
      track('exam_finish', { paper: info.id, score: result.score, total: result.total, passed: result.passed, auto });
      window.scrollTo(0, 0);
    },
    [session, endsAt, persist, questions, current, withTime, info, ownerId],
  );

  // Clock: ticks while the exam runs and submits automatically at zero (also after a reload past the deadline).
  useEffect(() => {
    if (view !== 'exam' || endsAt === null) return;
    const t = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(t);
  }, [view, endsAt]);
  useEffect(() => {
    if (view === 'exam' && remaining !== null && remaining <= 0) submit(true);
  }, [view, remaining, submit]);

  const pick = useCallback(
    (i: number) => {
      if (!session || session.submittedAt) return;
      const q = questions[current];
      if (i >= q.options.length) return;
      const before = session.answers[q.id] ?? [];
      let next = [i];
      if (q.answer.length > 1) {
        if (before.includes(i)) next = before.filter((x) => x !== i);
        // Both choices used: one has to be cleared before another is accepted.
        else if (before.length === q.answer.length) return;
        else next = [...before, i];
      }
      persist({ ...session, answers: { ...session.answers, [q.id]: next } });
    },
    [session, questions, current, persist],
  );

  const toggleFlag = useCallback(() => {
    if (!session || session.submittedAt) return;
    const id = questions[current].id;
    const flags = session.flags.includes(id) ? session.flags.filter((f) => f !== id) : [...session.flags, id];
    persist({ ...session, flags });
  }, [session, questions, current, persist]);

  const go = useCallback(
    (i: number) => {
      if (session && !session.submittedAt) persist(withTime(session, questions[current].id));
      setCurrent(Math.max(0, Math.min(questions.length - 1, i)));
    },
    [session, questions, current, persist, withTime],
  );

  // Option buttons are reused between questions; drop focus so the ring does not look like a chosen answer.
  useEffect(() => {
    const el = document.activeElement as HTMLElement | null;
    if (el?.classList.contains('quiz-opt')) el.blur();
  }, [current]);

  // Keyboard: 1–5 or A–E answer, arrows move, F flags, Esc closes the submit dialog.
  useEffect(() => {
    if (view !== 'exam') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (confirming) {
        if (e.key === 'Escape') setConfirming(false);
        return;
      }
      const k = e.key.toLowerCase();
      const idx = /^[1-5]$/.test(k) ? Number(k) - 1 : KEYS.indexOf(e.key.toUpperCase());
      if (idx >= 0) {
        e.preventDefault();
        pick(idx);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        go(current + 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        go(current - 1);
      } else if (k === 'f') {
        e.preventDefault();
        toggleFlag();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [view, confirming, pick, go, toggleFlag, current]);

  const retake = () => {
    clearSession();
    syncAttempt(ownerId);
    setSession(null);
    setCurrent(0);
    window.scrollTo(0, 0);
  };

  if (view === 'intro') {
    return (
      <PageShell meta={meta} intro={<IntroText info={info} />}>
        {needsLevel(info) ? <ChooseLevel info={info} /> : <Intro info={info} extended={extended} setExtended={setExtended} onStart={start} account={account} onSignIn={onSignIn} />}
        {signIn}
      </PageShell>
    );
  }

  if (view === 'result' && session) {
    return (
      <PageShell meta={meta}>
        <Result info={info} session={session} questions={questions} onRetake={retake} />
      </PageShell>
    );
  }

  // Exam in progress.
  const s = session!;
  const q = questions[current];
  const picked = s.answers[q.id] ?? [];
  const selectTwo = q.answer.length > 1;
  const full = selectTwo && picked.length === q.answer.length;
  const state = (x: ExamQuestion) => (isAnswered(x, s.answers[x.id]) ? 'answered' : s.answers[x.id]?.length ? 'half answered' : '');
  const answered = questions.filter((x) => state(x) === 'answered').length;
  const flagged = s.flags.includes(q.id);
  const unanswered = questions.map((x, i) => (state(x) === '' ? i : -1)).filter((i) => i >= 0);
  const half = questions.map((x, i) => (state(x) === 'half answered' ? i : -1)).filter((i) => i >= 0);
  const flaggedIdx = questions.map((x, i) => (s.flags.includes(x.id) ? i : -1)).filter((i) => i >= 0);
  const chapter = CHAPTERS[q.chapter - 1];

  return (
    <PageShell meta={meta} hideCta>
      <div className="exam-bar" role="region" aria-label="Exam status">
        <div className="exam-bar__row">
          {remaining !== null ? (
            <span className={`exam-clock mono ${remaining < LOW_TIME_MS ? 'is-low' : ''}`} aria-live="off" title="Time left">
              {formatClock(remaining)}
            </span>
          ) : (
            <span className="exam-clock mono" title="Untimed">Untimed</span>
          )}
          <span className="muted small mono">{answered}/{questions.length} answered</span>
          <button type="button" className="btn btn--primary btn--sm exam-bar__submit" onClick={() => setConfirming(true)}>
            Submit
          </button>
        </div>
        <div className="progress" aria-hidden="true"><span style={{ width: `${(answered / questions.length) * 100}%` }} /></div>
      </div>

      <div className="exam-layout">
        <section className="card exam-question" aria-labelledby="exam-q">
          <div className="quiz-meta">
            <span className="tag tag--accent">Question {current + 1} of {questions.length}</span>
            {/* The real exam does not show these, so timed papers leave them to the review. */}
            {!info.timed && (
              <>
                <span className="tag">Ch.{q.chapter} {chapter.short}</span>
                <span className="tag">{q.k_level}</span>
                <span className="tag">{LEVELS[q.difficulty - 1].name}</span>
              </>
            )}
          </div>
          <h2 id="exam-q" className="quiz-q exam-q">{q.question}</h2>
          {selectTwo && (
            <p id="exam-hint" className="muted small exam-hint" role="status">
              Select TWO options.{full && ' To change your answer, clear one first.'}
            </p>
          )}
          <div className="quiz-options" role={selectTwo ? 'group' : 'radiogroup'} aria-labelledby="exam-q" aria-describedby={selectTwo ? 'exam-hint' : undefined}>
            {q.options.map((opt, i) => {
              const on = picked.includes(i);
              return (
                <button
                  key={i}
                  type="button"
                  role={selectTwo ? 'checkbox' : 'radio'}
                  aria-checked={on}
                  aria-disabled={(full && !on) || undefined}
                  className={`quiz-opt ${on ? 'is-picked' : ''}`}
                  onClick={() => pick(i)}
                >
                  <span className="quiz-opt__key">{KEYS[i]}</span>
                  <span>{opt}</span>
                </button>
              );
            })}
          </div>
          <div className="toolbar exam-controls">
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => go(current - 1)} disabled={current === 0}>
              <ArrowLeft className="w-4 h-4" /> Previous
            </button>
            <button
              type="button"
              className={`btn btn--ghost btn--sm ${flagged ? 'is-flagged' : ''}`}
              onClick={toggleFlag}
              aria-pressed={flagged}
            >
              <Flag className="w-4 h-4" /> {flagged ? 'Flagged' : 'Flag for review'}
            </button>
            {current < questions.length - 1 ? (
              <button type="button" className="btn btn--primary btn--sm" onClick={() => go(current + 1)}>
                Next <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button type="button" className="btn btn--primary btn--sm" onClick={() => setConfirming(true)}>
                Finish
              </button>
            )}
          </div>
          <p className="muted small exam-keys">Keys: {selectTwo ? '1–5 or A–E' : '1–4 or A–D'} to answer · ← → to move · F to flag</p>
        </section>

        <aside className="card exam-side" aria-label="Question navigator">
          <p className="in-label">Questions</p>
          <div className="exam-grid">
            {questions.map((x, i) => {
              const cls = [
                'exam-grid__btn',
                state(x) === 'answered' ? 'is-answered' : '',
                s.flags.includes(x.id) ? 'is-flagged' : '',
                i === current ? 'is-current' : '',
              ].join(' ');
              return (
                <button
                  key={x.id}
                  type="button"
                  className={cls}
                  onClick={() => go(i)}
                  aria-label={`Question ${i + 1}${state(x) && `, ${state(x)}`}${s.flags.includes(x.id) ? ', flagged' : ''}`}
                  aria-current={i === current ? 'step' : undefined}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>
          <div className="exam-legend small muted">
            <span><i className="exam-swatch is-answered" /> Answered</span>
            <span><i className="exam-swatch is-flagged" /> Flagged</span>
            <span><i className="exam-swatch" /> Not answered</span>
          </div>
        </aside>
      </div>

      {confirming && (
        <div className="exam-modal" role="presentation" onClick={() => setConfirming(false)}>
          <div className="exam-modal__box card" role="dialog" aria-modal="true" aria-labelledby="submit-title" onClick={(e) => e.stopPropagation()}>
            <p id="submit-title" className="card-title">Submit your answers?</p>
            <p className="muted" style={{ marginTop: 10 }}>
              {unanswered.length > 0 && `${unanswered.length} question${unanswered.length === 1 ? ' is' : 's are'} not answered. Unanswered questions score zero.`}
              {half.length > 0 && ` ${half.length} "Select TWO" question${half.length === 1 ? ' has' : 's have'} only one option chosen and will score zero.`}
              {unanswered.length + half.length === 0 && 'You have answered every question.'}
            </p>
            {unanswered.length > 0 && <JumpList label="Not answered" items={unanswered} onJump={(i) => { go(i); setConfirming(false); }} />}
            {half.length > 0 && <JumpList label="Half answered" items={half} onJump={(i) => { go(i); setConfirming(false); }} />}
            {flaggedIdx.length > 0 && <JumpList label="Flagged" items={flaggedIdx} onJump={(i) => { go(i); setConfirming(false); }} />}
            {remaining !== null && <p className="muted small" style={{ marginTop: 12 }}>Time left: <span className="mono">{formatClock(remaining)}</span></p>}
            <div className="toolbar" style={{ marginTop: 20 }}>
              <button type="button" className="btn btn--primary" onClick={() => submit(false)} autoFocus>Submit exam</button>
              <button type="button" className="btn btn--ghost" onClick={() => setConfirming(false)}>Keep working</button>
            </div>
          </div>
        </div>
      )}
    </PageShell>
  );
}

function JumpList({ label, items, onJump }: { label: string; items: number[]; onJump: (i: number) => void }) {
  return (
    <div style={{ marginTop: 14 }}>
      <p className="in-label">{label}</p>
      <div className="exam-grid exam-grid--small">
        {items.map((i) => (
          <button key={i} type="button" className="exam-grid__btn" onClick={() => onJump(i)}>{i + 1}</button>
        ))}
      </div>
    </div>
  );
}

function IntroText({ info }: { info: PaperInfo }) {
  if (!info.timed) {
    const level = info.level ? `${LEVELS[info.level - 1].name} ` : '';
    return (
      <p>
        {info.chapter ? `Every ${level}question in the pool for this chapter, in a random order.` : `Random ${level}questions from the whole pool, with the chapters mixed.`}{' '}
        There is no timer; you see the score and explanations at the end.
      </p>
    );
  }
  return (
    <p>
      {EXAM.questions} questions in {EXAM.minutes} minutes, weighted by chapter like the real Foundation Level exam. You need{' '}
      {EXAM.passMark} correct ({Math.round((EXAM.passMark / EXAM.questions) * 100)}%) to pass.
    </p>
  );
}

/** A mock exam's own address has no level. It only continues attempts started before levels existed. */
function needsLevel(info: PaperInfo): boolean {
  return info.timed && !info.level;
}

function ChooseLevel({ info }: { info: PaperInfo }) {
  return (
    <div className="card">
      <p className="card-title">Choose your difficulty</p>
      <LevelChoices paperId={info.id} />
      <div className="toolbar">
        <Link className="btn btn--ghost" to="/exam">All exams</Link>
        <Link className="btn btn--ghost" to="/exam/resources">Revise first</Link>
      </div>
    </div>
  );
}

function Intro({ info, extended, setExtended, onStart, account, onSignIn }: {
  info: PaperInfo;
  extended: boolean;
  setExtended: (v: boolean) => void;
  onStart: () => void;
  account: ExamAccount;
  onSignIn: () => void;
}) {
  const sample = drawPaper(info, 'count');
  const total = sample.length;
  // Random questions are drawn at the start, so look at everything that could be drawn.
  const possible = info.kind === 'level' && !info.mock ? POOL : info.timed ? POOL.filter((q) => sample.includes(q.id)) : practicePool(info.chapter, info.level);
  const twos = possible.some((q) => q.answer.length > 1);
  return (
    <div className="card">
      <p className="card-title">Before you start</p>
      <ul className="exam-rules">
        <li>
          {total} {twos ? 'questions' : 'single-best-answer questions'}, 1 mark each, no negative marking. Pass mark: {passMarkFor(total)}.
          {twos && ' If a question asks you to select TWO options, both must be right for the mark.'}
        </li>
        {info.timed ? (
          <li>The timer starts when you press Start and the paper is submitted automatically when it reaches zero.</li>
        ) : (
          <li>No time limit. Submit whenever you are ready.</li>
        )}
        <li>Questions and answer options are shuffled on every attempt. You can change answers, skip questions and flag them to come back to later.</li>
        <li>
          {account.guest
            ? 'Your answers and score are saved in this browser, so a reload or closed tab does not lose them.'
            : 'Your answers and score are saved to your account, so a reload or closed tab does not lose them, and you can continue on another device.'}
        </li>
        <li>Keyboard: {twos ? '1–5 or A–E' : '1–4 or A–D'} to answer, ← → to move, F to flag.</li>
      </ul>
      {info.timed && (
        <label className="exam-check">
          <input type="checkbox" checked={extended} onChange={(e) => setExtended(e.target.checked)} />
          <span>
            Extended time: {EXAM.extendedMinutes} minutes instead of {EXAM.minutes} (as given to candidates taking the exam in a second language)
          </span>
        </label>
      )}
      {account.guest && <div style={{ marginTop: 20 }}><GuestBar onSignIn={onSignIn} /></div>}
      {!account.allowed && (
        <p className="muted small" style={{ marginTop: 20 }}>
          It’s a one-time check with a code sent to your email. Only you can see your results. The same account works for Bug Hunt and QA Daily.
          {!account.player && ' Or continue as a guest, and your results stay in this browser only.'}
        </p>
      )}
      <div className="toolbar" style={{ marginTop: 24 }}>
        {account.allowed ? (
          <button type="button" className="btn btn--primary" onClick={onStart}>
            {info.timed ? `Start the ${extended ? EXAM.extendedMinutes : EXAM.minutes}-minute exam` : 'Start practice'}
          </button>
        ) : (
          <button type="button" className="btn btn--primary" onClick={onSignIn}>
            <ShieldCheck className="w-4 h-4" aria-hidden="true" /> {account.player ? 'Pick a nickname to start' : 'Verify my email to start'}
          </button>
        )}
        {!account.allowed && !account.player && (
          <button type="button" className="btn btn--ghost" onClick={startGuest}>Continue as guest</button>
        )}
        <Link className="btn btn--ghost" to="/exam">All exams</Link>
        <Link className="btn btn--ghost" to="/exam/resources">Revise first</Link>
      </div>
    </div>
  );
}

function passMessage(info: PaperInfo): string {
  if (info.level === 1) return 'Pass at Foundation level. Try Exam level next.';
  if (info.timed) return `Pass on this paper. Aim for ${EXAM.bookingScore} or more on papers you have not seen before you book.`;
  if (info.level) return `Pass on the ${LEVELS[info.level - 1].name} questions. Try a full mock exam next.`;
  if (info.chapter) return 'Pass on this chapter. Try a full mock exam when you have practised them all.';
  return 'Pass on this mix. Try a full mock exam next.';
}

type Filter = 'all' | 'wrong' | 'flagged';

function Result({ info, session, questions, onRetake }: {
  info: PaperInfo;
  session: ExamSession;
  questions: ExamQuestion[];
  onRetake: () => void;
}) {
  const timeMs = (session.submittedAt ?? Date.now()) - session.startedAt;
  const r = useMemo(() => score(questions, session.answers, info, timeMs), [questions, session.answers, info, timeMs]);
  const pct = Math.round((r.score / r.total) * 100);
  const pass = passMarkFor(r.total);
  const passText = passMessage(info);
  const [filter, setFilter] = useState<Filter>('all');
  const [copied, setCopied] = useState(false);

  const shown = questions
    .map((q, i) => ({ q, i }))
    .filter(({ q }) => {
      if (filter === 'wrong') return !isCorrect(q, session.answers[q.id]);
      if (filter === 'flagged') return session.flags.includes(q.id);
      return true;
    });
  const wrongCount = questions.filter((q) => !isCorrect(q, session.answers[q.id])).length;

  const shareUrl = `${SITE.url}/exam`;
  const shareText = `I scored ${r.score}/${r.total} (${pct}%) on ${info.title}, a free ISTQB CTFL-style mock exam. ${r.passed ? 'Passed.' : 'Still revising.'} ${shareUrl}`;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked */
    }
    track('share', { channel: 'copy', from: 'exam' });
  };

  return (
    <>
      <section className="card exam-score">
        <div className="exam-score__main">
          <div>
            <p className="in-label">{info.title}</p>
            <p className="exam-score__value">{r.score}<span>/{r.total}</span></p>
            <p className="muted mono">{pct}% · pass mark {pass} · time {formatClock(timeMs)}{session.durationMs ? ` of ${formatClock(session.durationMs)}` : ''}</p>
          </div>
          <div className={`notice ${r.passed ? 'notice--ok' : 'notice--bad'} exam-verdict`}>
            {r.passed ? passText : `Not yet. You needed ${pass - r.score} more correct answer${pass - r.score === 1 ? '' : 's'}.`}
          </div>
        </div>

        <div className="exam-scorebar" aria-hidden="true">
          <div className={`progress progress--pass ${r.passed ? '' : 'is-weak'}`}><span style={{ width: `${pct}%` }} /></div>
          <div className="exam-scorebar__legend"><span>Pass {pass}</span></div>
        </div>

        {r.byChapter.length > 1 && (
          <div className="exam-chapters">
            <p className="in-label">By chapter</p>
            {r.byChapter.map((c) => {
              const p = Math.round((c.correct / c.total) * 100);
              return (
                <div key={c.chapter} className="exam-chapter">
                  <span className="exam-chapter__name">Ch.{c.chapter} {CHAPTERS[c.chapter - 1].title}</span>
                  <span className="mono small">{c.correct}/{c.total}</span>
                  <div className={`progress progress--pass ${p < 65 ? 'is-weak' : ''}`}><span style={{ width: `${p}%` }} /></div>
                </div>
              );
            })}
            <p className="muted small" style={{ marginTop: 10 }}>The line marks the 65% pass level. Chapters under it are red: revise those first.</p>
          </div>
        )}

        <div className="toolbar" style={{ marginTop: 24 }}>
          <button type="button" className="btn btn--primary" onClick={onRetake}><RotateCcw className="w-4 h-4" /> {info.mock ? 'Retake this paper' : 'New attempt'}</button>
          <button type="button" className="btn btn--ghost" onClick={copy}>{copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />} {copied ? 'Copied' : 'Copy result'}</button>
          <a
            className="btn btn--ghost"
            href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => track('share', { channel: 'linkedin', from: 'exam' })}
          >
            <Linkedin className="w-4 h-4" /> Share
          </a>
          <Link className="btn btn--ghost" to="/exam">All exams</Link>
          <Link className="btn btn--ghost" to="/exam/resources">Study resources</Link>
        </div>
      </section>

      <h2 className="exam-h2">Review your answers</h2>
      <div className="toolbar" role="tablist" aria-label="Filter questions" style={{ marginBottom: 16 }}>
        {([
          ['all', `All (${questions.length})`],
          ['wrong', `Wrong or skipped (${wrongCount})`],
          ['flagged', `Flagged (${session.flags.length})`],
        ] as [Filter, string][]).map(([f, label]) => (
          <button key={f} type="button" role="tab" aria-selected={filter === f} className={`btn btn--sm ${filter === f ? 'btn--primary' : 'btn--ghost'}`} onClick={() => setFilter(f)}>
            {label}
          </button>
        ))}
      </div>

      {shown.length === 0 && <p className="muted">Nothing to show here.</p>}
      {shown.map(({ q, i }) => {
        const picked = session.answers[q.id] ?? [];
        const correct = isCorrect(q, picked);
        return (
          <article key={q.id} className="card exam-review">
            <div className="quiz-meta">
              <span className={`tag ${correct ? 'tag--ok' : 'tag--bug'}`}>Q{i + 1} · {picked.length === 0 ? 'Not answered' : correct ? 'Correct' : isAnswered(q, picked) ? 'Wrong' : 'Half answered'}</span>
              <span className="tag">Ch.{q.chapter}</span>
              <span className="tag">{q.k_level}</span>
              <span className="tag">{LEVELS[q.difficulty - 1].name}</span>
              {session.flags.includes(q.id) && <span className="tag"><Flag className="w-3 h-3" style={{ marginRight: 4 }} />Flagged</span>}
            </div>
            <p className="quiz-q exam-q">{q.question}</p>
            {q.answer.length > 1 && <p className="muted small exam-hint">Select TWO options.</p>}
            <div className="quiz-options">
              {q.options.map((opt, j) => (
                <div key={j} className={`quiz-opt ${q.answer.includes(j) ? 'is-correct' : picked.includes(j) ? 'is-wrong' : ''}`}>
                  <span className="quiz-opt__key">{KEYS[j]}</span>
                  <span>
                    {opt}
                    {picked.includes(j) && <span className="exam-yours"> · your answer</span>}
                    {q.optionNotes && <span className="muted small exam-note">{q.optionNotes[j]}</span>}
                  </span>
                </div>
              ))}
            </div>
            <div className="quiz-explain">{q.explanation}</div>
          </article>
        );
      })}
    </>
  );
}

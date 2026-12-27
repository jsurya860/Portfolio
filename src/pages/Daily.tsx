import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Copy, Flame, Linkedin, Lock, Share2, ShieldCheck } from 'lucide-react';
import PageShell from './PageShell';
import { pageMeta } from '../lib/seo';
import { track } from '../lib/analytics';
import { useQuestionBank } from '../daily/useQuestionBank';
import { CHAPTERS, loadHistory } from '../exam/exam';
import { usePlayer } from '../hunt/usePlayer';
import SignInModal from '../hunt/SignInModal';
import { needsNickname } from '../lib/huntApi';
import { startGuest } from '../lib/guest';
import GuestBar from '../hunt/GuestBar';
import SignOutButton from '../hunt/SignOutButton';
import { flushDaily, pullDaily, pushDaily } from '../lib/dailyApi';
import {
  addDays,
  answerDay,
  answeredOnDay,
  adoptStore,
  computeStats,
  dailyStoreKey,
  dateKey,
  dayNumber,
  isCleared,
  loadStore,
  mergeStores,
  msUntilTomorrow,
  practiseDay,
  questionOf,
  setDailyOwner,
  setDailyWriteHook,
  shareText,
  syncDays,
  type DailyQuestion,
  type Store,
} from '../daily/daily';

const KEYS = ['A', 'B', 'C', 'D', 'E', 'F'];

function QuestionCard({ q, picked, onPick, label }: {
  q: DailyQuestion;
  picked: number | null;
  onPick: (i: number) => void;
  label: string;
}) {
  const answered = picked !== null;
  return (
    <div>
      <div className="quiz-meta">
        <span className="tag tag--accent">{label}</span>
        <span className="tag">{q.topic}</span>
        <span className="tag">{q.k_level}</span>
      </div>
      <h2 className="quiz-q">{q.question}</h2>
      <div className="quiz-options" role="group" aria-label="Answer options">
        {q.options.map((opt, i) => {
          const state = !answered ? '' : i === q.answer ? 'is-correct' : i === picked ? 'is-wrong' : '';
          return (
            <button key={i} type="button" className={`quiz-opt ${state}`} disabled={answered} onClick={() => onPick(i)}>
              <span className="quiz-opt__key">{KEYS[i]}</span>
              <span>{opt}</span>
            </button>
          );
        })}
      </div>
      {answered && (
        <div className="quiz-explain" aria-live="polite">
          <p className="mb-2" style={{ color: picked === q.answer ? 'var(--ok)' : 'var(--bug)', fontWeight: 600 }}>
            {picked === q.answer ? 'Correct.' : `Not quite. The answer is ${KEYS[q.answer]}.`}
          </p>
          {q.explanation}
        </div>
      )}
    </div>
  );
}

function Countdown() {
  const [ms, setMs] = useState(() => msUntilTomorrow(new Date()));
  useEffect(() => {
    const t = window.setInterval(() => setMs(msUntilTomorrow(new Date())), 1000);
    return () => window.clearInterval(t);
  }, []);
  const s = Math.floor(ms / 1000);
  const hh = String(Math.floor(s / 3600)).padStart(2, '0');
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return <span className="mono">{hh}:{mm}:{ss}</span>;
}

export default function Daily() {
  const meta = pageMeta('/daily');
  const { bank, schedule, ready } = useQuestionBank();
  const [today] = useState(() => new Date());
  const todayKey = dateKey(today);
  const { player, guest, ready: playerReady, refresh } = usePlayer();
  // The same one-time email check as Bug Hunt, or the choice to continue as a guest.
  const signedIn = !!player && !needsNickname(player);
  const allowed = signedIn || guest;
  const ownerId = player?.userId ?? (guest ? 'guest' : null);
  const [asking, setAsking] = useState(false);
  useEffect(() => {
    if (signedIn) setAsking(false);
  }, [signedIn]);
  const [store, setStore] = useState<Store>(() => loadStore(today));
  /** The player's progress has been loaded from the database (or it can't be reached). */
  const [loaded, setLoaded] = useState(false);
  const [synced, setSynced] = useState(false);
  const [copied, setCopied] = useState(false);
  const [practice, setPractice] = useState<{ key: string; picked: number | null } | null>(null);

  // Whose progress this is. Every save goes to that player's private row in the database.
  useEffect(() => {
    if (!playerReady) return;
    let alive = true;
    setLoaded(false);
    setSynced(false);
    // Nothing is sent until the database copy has been read, so it's never overwritten by a blank start.
    setDailyWriteHook(null);
    setDailyOwner(ownerId);
    setStore(loadStore(today));
    if (!player) {
      setLoaded(!!ownerId);
      return;
    }
    const userId = player.userId;
    pullDaily(userId).then((server) => {
      if (!alive) return;
      const local = loadStore(today);
      const merged = server ? mergeStores(local, server) : local;
      setStore(adoptStore(merged));
      // Database unreachable: keep to this browser for now rather than risk overwriting the saved copy.
      if (server !== undefined) setDailyWriteHook((s) => pushDaily(userId, s));
      // First time on this account, or this browser had answers the database didn't: send them up.
      if (server === null || (server && JSON.stringify(merged) !== JSON.stringify(server))) pushDaily(userId, merged);
      setLoaded(true);
    });
    return () => {
      alive = false;
    };
  }, [playerReady, ownerId, player, today]);

  useEffect(() => {
    const hide = () => document.visibilityState === 'hidden' && flushDaily();
    document.addEventListener('visibilitychange', hide);
    return () => {
      document.removeEventListener('visibilitychange', hide);
      flushDaily();
      setDailyWriteHook(null);
    };
  }, []);

  // Give each day from the player's Day 1 to today its question, once the final bank and their saved progress are known.
  useEffect(() => {
    if (!ready || !loaded) return;
    setStore(syncDays(bank, today, schedule));
    setSynced(true);
  }, [ready, loaded, bank, schedule, today]);

  // Another tab answered or practised: pick up its changes so the two never disagree.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => { if (e.key && e.key === dailyStoreKey()) setStore(loadStore(today)); };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [today]);

  const q = useMemo(() => questionOf(store, todayKey, bank), [store, todayKey, bank]);
  const n = dayNumber(store, todayKey);
  const mine = store.days[todayKey];
  const picked = answeredOnDay(mine) ? mine!.choice! : null;
  const stats = computeStats(store, today);

  const pick = (i: number) => {
    if (!q || !allowed) return;
    const correct = i === q.answer;
    setStore(answerDay(todayKey, i, correct));
    track('quiz_answer', { question_id: q.id, correct, day: n });
  };

  const text = picked !== null ? shareText(!!mine?.correct, stats.streak) : '';

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
      track('share', { channel: 'copy', from: 'daily' });
    } catch {
      /* clipboard blocked: the text is still visible to copy by hand */
    }
  };

  const nativeShare = async () => {
    try {
      await navigator.share({ title: 'QA Daily', text });
      track('share', { channel: 'native', from: 'daily' });
    } catch {
      /* cancelled */
    }
  };

  const last14 = Array.from({ length: 14 }, (_, i) => addDays(today, i - 13));
  // Recent past days with a question this visitor can still see (a deleted question drops out).
  const archive = Array.from({ length: 10 }, (_, i) => addDays(today, -(i + 1)))
    .filter((d) => dateKey(d) >= store.start && questionOf(store, dateKey(d), bank));
  const practiceQ = practice ? questionOf(store, practice.key, bank) ?? null : null;

  const examRuns = loadHistory(ownerId);
  const examBest = examRuns.length ? Math.max(...examRuns.map((r) => Math.round((r.score / r.total) * 100))) : null;
  // A past question is cleared once it was answered correctly on the day or later in practice.
  const toClear = archive.filter((d) => !isCleared(store, dateKey(d)));
  const clearedInPractice = archive.filter((d) => !store.days[dateKey(d)]?.correct && isCleared(store, dateKey(d))).length;

  return (
    <PageShell
      meta={meta}
      wide
      intro={<p>One ISTQB Foundation-style testing question a day. A new question arrives at midnight. Keep your streak going.</p>}
    >
      <div className="daily-layout">
        <main className="daily-main">
          {guest && <GuestBar onSignIn={() => setAsking(true)} />}
          <div className="card">
            {!playerReady ? (
              <p className="muted">Loading…</p>
            ) : !allowed ? (
              <div className="daily-gate">
                <Lock className="w-6 h-6" aria-hidden="true" />
                <h2 className="quiz-q">{player ? 'Pick your nickname to start' : 'Verify your email to start your streak'}</h2>
                <p className="muted">
                  QA Daily keeps your Day 1, answers and streak in your own account, so they follow you to any device and nobody else can see them.
                  It’s a one-time check with a code sent to your email. The same account plays Bug Hunt.
                </p>
                <div className="toolbar">
                  <button type="button" className="btn btn--primary" onClick={() => setAsking(true)}>
                    <ShieldCheck className="w-4 h-4" aria-hidden="true" /> {player ? 'Pick a nickname' : 'Verify my email'}
                  </button>
                  {!player && <button type="button" className="btn btn--ghost" onClick={startGuest}>Continue as guest</button>}
                </div>
                {!player && <p className="muted small">As a guest, your streak stays in this browser only.</p>}
              </div>
            ) : !synced || !q ? (
              <p className="muted">Loading today’s question…</p>
            ) : (
              <QuestionCard q={q} picked={picked} onPick={pick} label={`Day ${n}`} />
            )}

            {picked !== null && (
              <div className="stack" style={{ marginTop: 28 }}>
                <p className="label">Share your result</p>
                <pre className="output">{text}</pre>
                <div className="toolbar">
                  <button type="button" className="btn btn--primary btn--sm" onClick={copy}>
                    {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    {copied ? 'Copied' : 'Copy result'}
                  </button>
                  <a
                    className="btn btn--ghost btn--sm"
                    href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent('https://joshisurya.com.np/daily')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => track('share', { channel: 'linkedin', from: 'daily' })}
                  >
                    <Linkedin className="w-4 h-4" /> Share on LinkedIn
                  </a>
                  {typeof navigator !== 'undefined' && 'share' in navigator && (
                    <button type="button" className="btn btn--ghost btn--sm" onClick={nativeShare}>
                      <Share2 className="w-4 h-4" /> Share
                    </button>
                  )}
                </div>
                <p className="muted small">Next question in <Countdown />. Bookmark this page and come back tomorrow.</p>
              </div>
            )}
          </div>

          {practice && practiceQ && (
            <div className="card" id="practice">
              <p className="label mb-4">Practice: a past question</p>
              <p className="muted small mb-4">Practice answers don’t change your streak.</p>
              <div className="stack">
                <QuestionCard
                  q={practiceQ}
                  picked={practice.picked}
                  onPick={(i) => {
                    setPractice({ ...practice, picked: i });
                    setStore(practiseDay(practice.key, i, i === practiceQ.answer));
                  }}
                  label={`Day ${dayNumber(store, practice.key)}`}
                />
                {practice.picked !== null && practice.picked === practiceQ.answer && (
                  <p className="notice notice--ok">Cleared from your missed questions.</p>
                )}
                <button type="button" className="btn btn--ghost btn--sm" onClick={() => setPractice(null)}>Close practice</button>
              </div>
            </div>
          )}

        </main>

        <aside className="daily-left" aria-label="Your progress">
          <div className="card">
            <p className="label mb-4">Your stats</p>
            <div className="quiz-stats quiz-stats--compact">
              <div className="quiz-stat"><div className="quiz-stat__v"><Flame className={`streak-icon ${stats.streak > 0 ? 'is-on' : ''}`} aria-hidden="true" />{stats.streak}</div><div className="quiz-stat__l">Day streak</div></div>
              <div className="quiz-stat"><div className="quiz-stat__v">{stats.best}</div><div className="quiz-stat__l">Best streak</div></div>
              <div className="quiz-stat"><div className="quiz-stat__v">{stats.answered}</div><div className="quiz-stat__l">Answered</div></div>
              <div className="quiz-stat">
                <div className="quiz-stat__v">{stats.answered ? Math.round((stats.correct / stats.answered) * 100) : 0}%</div>
                <div className="quiz-stat__l">Correct</div>
              </div>
            </div>
            <p className="in-label" style={{ marginTop: 18 }}>Last 14 days</p>
            <div className="streak-dots" aria-label="Last 14 days">
              {last14.map((d) => {
                const day = store.days[dateKey(d)];
                const a = answeredOnDay(day) ? day : undefined;
                return (
                  <span
                    key={dateKey(d)}
                    className={`streak-dot ${a ? (a.correct ? 'is-right' : 'is-wrong') : ''}`}
                    title={`${dateKey(d)}: ${a ? (a.correct ? 'correct' : 'wrong') : 'not answered'}`}
                  />
                );
              })}
            </div>
            <p className="muted small" style={{ marginTop: 10 }}>Answered and Correct include past questions answered in practice. Streaks count answers on the day. Saved to your account; only you can see it.</p>
            {player?.nickname && allowed && (
              <p className="muted small" style={{ marginTop: 8 }}>
                Signed in as <strong>{player.nickname}</strong> ·{' '}
                <SignOutButton className="link-btn">Sign out</SignOutButton>
              </p>
            )}
          </div>

          <div className="card exam-cta">
            <div>
              <p className="label mb-3">Mock exam</p>
              <p className="card-title">Ready for the full exam?</p>
              <p className="muted small" style={{ marginTop: 8, lineHeight: 1.6 }}>
                40 questions · 60 minutes · pass mark 26. Score and an explanation for every answer.
              </p>
              {examBest !== null && <p className="mono small" style={{ marginTop: 10, color: 'var(--accent)' }}>Your best: {examBest}%</p>}
            </div>
            <div className="toolbar">
              <Link className="btn btn--primary btn--sm" to="/exam">Take a mock exam</Link>
              <Link className="btn btn--ghost btn--sm" to="/exam/resources">Study resources</Link>
            </div>
          </div>
        </aside>

        <aside className="daily-right" aria-label="More practice">
          {archive.length > 0 && (
            <div className="card">
              <p className="label mb-3">Missed questions</p>
              <p className="muted small mb-4">
                {toClear.length > 0
                  ? `${toClear.length} past question${toClear.length === 1 ? '' : 's'} to get right. Answer one correctly to clear it.`
                  : 'All caught up: every recent question is answered correctly.'}
                {clearedInPractice > 0 && ` ${clearedInPractice} cleared in practice.`}
              </p>
              {toClear.length > 0 && (
                <div className="archive-list">
                  {toClear.map((d) => {
                    const key = dateKey(d);
                    const aq = questionOf(store, key, bank)!;
                    const status = answeredOnDay(store.days[key]) || store.practice[key] ? 'wrong' : 'missed';
                    return (
                      <button
                        key={key}
                        type="button"
                        className={`archive-item archive-item--${status} ${practice?.key === key ? 'is-active' : ''}`}
                        onClick={() => {
                          setPractice({ key, picked: null });
                          window.setTimeout(() => document.getElementById('practice')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 0);
                        }}
                      >
                        <span className="archive-item__head">
                          <span className="mono small" style={{ color: 'var(--fg-3)' }}>Day {dayNumber(store, key)}</span>
                          <span className={`tag ${status === 'wrong' ? 'tag--bug' : ''}`}>{status === 'missed' ? 'Missed' : 'Wrong'}</span>
                        </span>
                        <span>{aq.question.length > 80 ? `${aq.question.slice(0, 80)}…` : aq.question}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          <div className="card">
            <p className="label mb-4">Practise by chapter</p>
            <ul className="daily-links">
              {CHAPTERS.map((c) => (
                <li key={c.n}>
                  <Link to={`/exam/chapter-${c.n}`}><span className="mono small">Ch.{c.n}</span> {c.short}</Link>
                </li>
              ))}
            </ul>
            <p className="label mb-3" style={{ marginTop: 20 }}>More practice</p>
            <ul className="daily-links">
              <li><Link to="/tools/boundary-value-calculator">Boundary value calculator</Link></li>
              <li><Link to="/playground">Bug Hunt playground</Link></li>
              <li><Link to="/tools">All free QA tools</Link></li>
            </ul>
          </div>
        </aside>
      </div>

      {asking && !signedIn && (
        <SignInModal player={player} purpose="daily" onClose={() => setAsking(false)} onGuest={() => setAsking(false)} onSignedIn={refresh} />
      )}
    </PageShell>
  );
}

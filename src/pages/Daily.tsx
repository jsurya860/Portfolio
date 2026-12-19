import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Copy, Flame, Linkedin, Share2 } from 'lucide-react';
import PageShell from './PageShell';
import { pageMeta } from '../lib/seo';
import { track } from '../lib/analytics';
import { useQuestionBank } from '../daily/useQuestionBank';
import { CHAPTERS, loadHistory } from '../exam/exam';
import { loadTaskAnswers, taskFor } from '../daily/task';
import {
  addDays,
  answeredTotals,
  computeStats,
  dateKey,
  dayNumber,
  LAUNCH_KEY,
  loadAnswers,
  loadPractice,
  msUntilTomorrow,
  questionFor,
  saveAnswer,
  savePractice,
  shareText,
  type AnswerRecord,
  type DailyQuestion,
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
          <p className="mb-2" style={{ color: picked === q.answer ? 'var(--accent)' : 'var(--bug)', fontWeight: 600 }}>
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
  const { bank, ready } = useQuestionBank();
  const [today] = useState(() => new Date());
  const todayTask = taskFor(today);
  const [todayTaskDone] = useState(() => {
    const r = loadTaskAnswers()[dateKey(today)];
    return r?.id === todayTask.id ? r : null;
  });
  const todayKey = dateKey(today);
  const [answers, setAnswers] = useState<Record<string, AnswerRecord>>(() => loadAnswers());
  const [copied, setCopied] = useState(false);
  const [practice, setPractice] = useState<{ key: string; picked: number | null } | null>(null);
  const [practiced, setPracticed] = useState<Record<string, AnswerRecord>>(() => loadPractice());

  const q = useMemo(() => questionFor(today, bank), [today, bank]);
  const n = dayNumber(today);
  const mine = answers[todayKey];
  // A stored answer only counts if it was for the question shown today.
  const picked = mine && mine.id === q.id ? mine.choice : null;
  const stats = computeStats(answers, today);
  const totals = answeredTotals(answers, practiced);

  const pick = (i: number) => {
    const correct = i === q.answer;
    setAnswers({ ...saveAnswer(todayKey, { id: q.id, choice: i, correct }) });
    track('quiz_answer', { question_id: q.id, correct, day: n });
  };

  const text = mine ? shareText(mine.correct, stats.streak) : '';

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
      await navigator.share({ title: 'QA Question of the Day', text });
      track('share', { channel: 'native', from: 'daily' });
    } catch {
      /* cancelled */
    }
  };

  const last14 = Array.from({ length: 14 }, (_, i) => addDays(today, i - 13));
  const archive = Array.from({ length: 10 }, (_, i) => addDays(today, -(i + 1)))
    .filter((d) => dateKey(d) >= LAUNCH_KEY);
  const practiceDate = practice ? new Date(`${practice.key}T12:00:00`) : null;
  const practiceQ = practiceDate ? questionFor(practiceDate, bank) : null;

  const examRuns = loadHistory();
  const examBest = examRuns.length ? Math.max(...examRuns.map((r) => Math.round((r.score / r.total) * 100))) : null;
  // A past question is cleared once it was answered correctly on the day or later in practice.
  const isCleared = (d: Date) => {
    const key = dateKey(d);
    const id = questionFor(d, bank).id;
    return (answers[key]?.id === id && answers[key].correct) || (practiced[key]?.id === id && practiced[key].correct);
  };
  const toClear = archive.filter((d) => !isCleared(d));
  const clearedInPractice = archive.filter((d) => !answers[dateKey(d)]?.correct && isCleared(d)).length;

  return (
    <PageShell
      meta={meta}
      wide
      intro={<p>One ISTQB Foundation-style testing question a day. Same question for everyone, new one at midnight. Keep your streak going.</p>}
    >
      <div className="daily-layout">
        <main className="daily-main">
          <div className="card">
            {!ready ? (
              <p className="muted">Loading today’s question…</p>
            ) : (
              <QuestionCard q={q} picked={picked} onPick={pick} label={`Day ${n}`} />
            )}

            {mine && picked !== null && (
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
                    setPracticed(savePractice(practice.key, { id: practiceQ.id, choice: i, correct: i === practiceQ.answer }));
                  }}
                  label={`Day ${dayNumber(practiceDate!)}`}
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
              <div className="quiz-stat"><div className="quiz-stat__v">{totals.answered}</div><div className="quiz-stat__l">Answered</div></div>
              <div className="quiz-stat">
                <div className="quiz-stat__v">{totals.answered ? Math.round((totals.correct / totals.answered) * 100) : 0}%</div>
                <div className="quiz-stat__l">Correct</div>
              </div>
            </div>
            <p className="in-label" style={{ marginTop: 18 }}>Last 14 days</p>
            <div className="streak-dots" aria-label="Last 14 days">
              {last14.map((d) => {
                const a = answers[dateKey(d)];
                return (
                  <span
                    key={dateKey(d)}
                    className={`streak-dot ${a ? (a.correct ? 'is-right' : 'is-wrong') : ''}`}
                    title={`${dateKey(d)}: ${a ? (a.correct ? 'correct' : 'wrong') : 'not answered'}`}
                  />
                );
              })}
            </div>
            <p className="muted small" style={{ marginTop: 10 }}>Answered and Correct include past questions answered in practice. Streaks count answers on the day. Saved in this browser only.</p>
          </div>

          <div className="card exam-cta">
            <div>
              <p className="label mb-3">Daily task</p>
              <p className="card-title">{todayTask.title}</p>
              <p className="muted small" style={{ marginTop: 8, lineHeight: 1.6 }}>
                {todayTaskDone
                  ? todayTaskDone.correct ? 'Solved today. Next task at midnight.' : todayTask.fields.length === 1 ? 'Not right today. See the working.' : `${todayTaskDone.right.length} of ${todayTask.fields.length} right today. See the working.`
                  : `${todayTask.technique}. Work it out yourself, then check.`}
              </p>
            </div>
            <div className="toolbar">
              <Link className={`btn btn--sm ${todayTaskDone ? 'btn--ghost' : 'btn--primary'}`} to="/daily/task">
                {todayTaskDone ? 'View task' : 'Solve today’s task'}
              </Link>
            </div>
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
                    const aq = questionFor(d, bank);
                    const a = answers[key]?.id === aq.id ? answers[key] : undefined;
                    const p = practiced[key]?.id === aq.id ? practiced[key] : undefined;
                    const status = a || p ? 'wrong' : 'missed';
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
                          <span className="mono small" style={{ color: 'var(--fg-3)' }}>#{dayNumber(d)}</span>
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
    </PageShell>
  );
}

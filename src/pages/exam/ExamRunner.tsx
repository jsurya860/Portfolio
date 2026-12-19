import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, Copy, Flag, Linkedin, RotateCcw } from 'lucide-react';
import PageShell from '../PageShell';
import NotFound from '../NotFound';
import { pageMeta, SITE, type PageMeta } from '../../lib/seo';
import { track } from '../../lib/analytics';
import {
  buildPaper,
  CHAPTERS,
  clearSession,
  EXAM,
  formatClock,
  loadSession,
  paperInfo,
  passMarkFor,
  saveResult,
  saveSession,
  score,
  type ExamQuestion,
  type ExamSession,
  type PaperInfo,
} from '../../exam/exam';

const KEYS = ['A', 'B', 'C', 'D'];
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
  if (!info) return <NotFound />;
  return <Runner key={info.id} info={info} />;
}

function Runner({ info }: { info: PaperInfo }) {
  const meta = metaFor(info);
  const [session, setSession] = useState<ExamSession | null>(() => loadSession(info.id));
  const [extended, setExtended] = useState(false);
  const [current, setCurrent] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const [confirming, setConfirming] = useState(false);

  const seed = session?.seed;
  const questions = useMemo(() => (seed ? buildPaper(info, seed) : []), [info, seed]);
  const view = !session ? 'intro' : session.submittedAt ? 'result' : 'exam';
  const endsAt = session && session.durationMs ? session.startedAt + session.durationMs : null;
  const remaining = endsAt === null ? null : endsAt - now;

  const persist = useCallback((next: ExamSession) => {
    saveSession(next);
    setSession(next);
  }, []);

  const start = () => {
    const minutes = extended ? EXAM.extendedMinutes : EXAM.minutes;
    const next: ExamSession = {
      paperId: info.id,
      // New question and option order on every attempt; fixed papers keep the same 40 questions.
      seed: Date.now().toString(36),
      startedAt: Date.now(),
      durationMs: info.timed ? minutes * 60_000 : 0,
      answers: {},
      flags: [],
    };
    persist(next);
    setCurrent(0);
    setNow(Date.now());
    window.scrollTo(0, 0);
    track('exam_start', { paper: info.id, timed: info.timed, extended: info.timed && extended });
  };

  const submit = useCallback(
    (auto: boolean) => {
      if (!session || session.submittedAt) return;
      const end = endsAt === null ? Date.now() : Math.min(Date.now(), endsAt);
      persist({ ...session, submittedAt: end });
      setConfirming(false);
      const result = score(questions, session.answers, info, end - session.startedAt);
      saveResult(result);
      track('exam_finish', { paper: info.id, score: result.score, total: result.total, passed: result.passed, auto });
      window.scrollTo(0, 0);
    },
    [session, endsAt, persist, questions, info],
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
      persist({ ...session, answers: { ...session.answers, [q.id]: i } });
    },
    [session, questions, current, persist],
  );

  const toggleFlag = useCallback(() => {
    if (!session || session.submittedAt) return;
    const id = questions[current].id;
    const flags = session.flags.includes(id) ? session.flags.filter((f) => f !== id) : [...session.flags, id];
    persist({ ...session, flags });
  }, [session, questions, current, persist]);

  const go = useCallback((i: number) => setCurrent(Math.max(0, Math.min(questions.length - 1, i))), [questions.length]);

  // Option buttons are reused between questions; drop focus so the ring does not look like a chosen answer.
  useEffect(() => {
    const el = document.activeElement as HTMLElement | null;
    if (el?.classList.contains('quiz-opt')) el.blur();
  }, [current]);

  // Keyboard: 1–4 or A–D answer, arrows move, F flags, Esc closes the submit dialog.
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
      const idx = ['1', '2', '3', '4'].indexOf(k) >= 0 ? Number(k) - 1 : ['a', 'b', 'c', 'd'].indexOf(k);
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
    setSession(null);
    setCurrent(0);
    window.scrollTo(0, 0);
  };

  if (view === 'intro') {
    return (
      <PageShell meta={meta} eyebrow={info.timed ? 'Timed mock exam' : 'Untimed chapter practice'} intro={<IntroText info={info} />}>
        <Intro info={info} extended={extended} setExtended={setExtended} onStart={start} />
      </PageShell>
    );
  }

  if (view === 'result' && session) {
    return (
      <PageShell meta={meta} eyebrow="Your result">
        <Result info={info} session={session} questions={questions} onRetake={retake} />
      </PageShell>
    );
  }

  // Exam in progress.
  const s = session!;
  const q = questions[current];
  const answered = questions.filter((x) => s.answers[x.id] !== undefined).length;
  const flagged = s.flags.includes(q.id);
  const unanswered = questions.map((x, i) => (s.answers[x.id] === undefined ? i : -1)).filter((i) => i >= 0);
  const flaggedIdx = questions.map((x, i) => (s.flags.includes(x.id) ? i : -1)).filter((i) => i >= 0);
  const chapter = CHAPTERS[q.chapter - 1];

  return (
    <PageShell meta={meta} eyebrow={info.timed ? 'Exam in progress' : 'Practice in progress'} hideCta>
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
            <span className="tag">Ch.{q.chapter} {chapter.short}</span>
            <span className="tag">{q.k_level}</span>
          </div>
          <h2 id="exam-q" className="quiz-q exam-q">{q.question}</h2>
          <div className="quiz-options" role="radiogroup" aria-labelledby="exam-q">
            {q.options.map((opt, i) => {
              const picked = s.answers[q.id] === i;
              return (
                <button
                  key={i}
                  type="button"
                  role="radio"
                  aria-checked={picked}
                  className={`quiz-opt ${picked ? 'is-picked' : ''}`}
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
          <p className="muted small exam-keys">Keys: 1–4 or A–D to answer · ← → to move · F to flag</p>
        </section>

        <aside className="card exam-side" aria-label="Question navigator">
          <p className="in-label">Questions</p>
          <div className="exam-grid">
            {questions.map((x, i) => {
              const cls = [
                'exam-grid__btn',
                s.answers[x.id] !== undefined ? 'is-answered' : '',
                s.flags.includes(x.id) ? 'is-flagged' : '',
                i === current ? 'is-current' : '',
              ].join(' ');
              return (
                <button
                  key={x.id}
                  type="button"
                  className={cls}
                  onClick={() => go(i)}
                  aria-label={`Question ${i + 1}${s.answers[x.id] !== undefined ? ', answered' : ''}${s.flags.includes(x.id) ? ', flagged' : ''}`}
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
              {unanswered.length === 0
                ? 'You have answered every question.'
                : `${unanswered.length} question${unanswered.length === 1 ? ' is' : 's are'} not answered. Unanswered questions score zero.`}
            </p>
            {unanswered.length > 0 && <JumpList label="Not answered" items={unanswered} onJump={(i) => { go(i); setConfirming(false); }} />}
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
  if (info.kind === 'chapter') {
    return <p>Every question in the pool for this chapter, in a random order. There is no timer; you see the score and explanations at the end.</p>;
  }
  return (
    <p>
      {EXAM.questions} questions in {EXAM.minutes} minutes, weighted by chapter like the real Foundation Level exam. You need{' '}
      {EXAM.passMark} correct ({Math.round((EXAM.passMark / EXAM.questions) * 100)}%) to pass.
    </p>
  );
}

function Intro({ info, extended, setExtended, onStart }: {
  info: PaperInfo;
  extended: boolean;
  setExtended: (v: boolean) => void;
  onStart: () => void;
}) {
  const total = info.kind === 'chapter' ? buildPaper(info, 'count').length : EXAM.questions;
  return (
    <div className="card">
      <p className="card-title">Before you start</p>
      <ul className="exam-rules">
        <li>{total} single-best-answer questions, 1 mark each, no negative marking. Pass mark: {passMarkFor(total)}.</li>
        {info.timed ? (
          <li>The timer starts when you press Start and the paper is submitted automatically when it reaches zero.</li>
        ) : (
          <li>No time limit. Submit whenever you are ready.</li>
        )}
        <li>Questions and answer options are shuffled on every attempt. You can change answers, skip questions and flag them to come back to later.</li>
        <li>Your progress is saved in this browser, so a reload or closed tab does not lose your answers.</li>
        <li>Keyboard: 1–4 or A–D to answer, ← → to move, F to flag.</li>
      </ul>
      {info.timed && (
        <label className="exam-check">
          <input type="checkbox" checked={extended} onChange={(e) => setExtended(e.target.checked)} />
          <span>
            Extended time: {EXAM.extendedMinutes} minutes instead of {EXAM.minutes} (as given to candidates taking the exam in a second language)
          </span>
        </label>
      )}
      <div className="toolbar" style={{ marginTop: 24 }}>
        <button type="button" className="btn btn--primary" onClick={onStart}>
          {info.timed ? `Start the ${extended ? EXAM.extendedMinutes : EXAM.minutes}-minute exam` : 'Start practice'}
        </button>
        <Link className="btn btn--ghost" to="/exam">All exams</Link>
        <Link className="btn btn--ghost" to="/exam/resources">Revise first</Link>
      </div>
    </div>
  );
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
  const [filter, setFilter] = useState<Filter>('all');
  const [copied, setCopied] = useState(false);

  const shown = questions
    .map((q, i) => ({ q, i }))
    .filter(({ q }) => {
      if (filter === 'wrong') return session.answers[q.id] !== q.answer;
      if (filter === 'flagged') return session.flags.includes(q.id);
      return true;
    });
  const wrongCount = questions.filter((q) => session.answers[q.id] !== q.answer).length;

  const shareUrl = `${SITE.url}/exam`;
  const shareText = `I scored ${r.score}/${r.total} (${pct}%) on ${info.title}, a free ISTQB CTFL-style mock exam. ${r.passed ? 'Passed ✅' : 'Back to revising 📚'} ${shareUrl}`;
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
            {r.passed ? 'Pass. You are on track for the real exam.' : `Not yet. You needed ${pass - r.score} more correct answer${pass - r.score === 1 ? '' : 's'}.`}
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
          <button type="button" className="btn btn--primary" onClick={onRetake}><RotateCcw className="w-4 h-4" /> {info.kind === 'fixed' ? 'Retake this paper' : 'New attempt'}</button>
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
        const picked = session.answers[q.id];
        const correct = picked === q.answer;
        return (
          <article key={q.id} className="card exam-review">
            <div className="quiz-meta">
              <span className={`tag ${correct ? 'tag--accent' : 'tag--bug'}`}>Q{i + 1} · {picked === undefined ? 'Not answered' : correct ? 'Correct' : 'Wrong'}</span>
              <span className="tag">Ch.{q.chapter}</span>
              <span className="tag">{q.k_level}</span>
              {session.flags.includes(q.id) && <span className="tag"><Flag className="w-3 h-3" style={{ marginRight: 4 }} />Flagged</span>}
            </div>
            <p className="quiz-q exam-q">{q.question}</p>
            <div className="quiz-options">
              {q.options.map((opt, j) => (
                <div key={j} className={`quiz-opt ${j === q.answer ? 'is-correct' : j === picked ? 'is-wrong' : ''}`}>
                  <span className="quiz-opt__key">{KEYS[j]}</span>
                  <span>
                    {opt}
                    {j === picked && <span className="exam-yours"> · your answer</span>}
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

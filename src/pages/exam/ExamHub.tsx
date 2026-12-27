import { useCallback, useEffect, useMemo, useState, type MouseEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BookOpen, Clock, FileText, ShieldCheck, Shuffle, Target } from 'lucide-react';
import PageShell from '../PageShell';
import LevelDialog from './LevelDialog';
import SignInModal from '../../hunt/SignInModal';
import SignOutButton from '../../hunt/SignOutButton';
import GuestBar from '../../hunt/GuestBar';
import { startGuest } from '../../lib/guest';
import { useExamAccount } from '../../exam/useExamAccount';
import { pageMeta } from '../../lib/seo';
import {
  CHAPTERS,
  currentSession,
  EXAM,
  FIXED_PAPERS,
  formatClock,
  hasUnclaimedExams,
  levelPaperId,
  LEVELS,
  loadHistory,
  MIXED_SIZE,
  paperInfo,
  paperRev,
  practiceId,
  practicePool,
  type PaperInfo,
} from '../../exam/exam';

function formatDate(ms: number) {
  return new Date(ms).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function ExamHub() {
  const account = useExamAccount();
  const { loaded, ownerId } = account;
  const [asking, setAsking] = useState(false);
  useEffect(() => {
    if (account.signedIn) setAsking(false);
  }, [account.signedIn]);
  const history = useMemo(() => (loaded ? loadHistory(ownerId) : []), [loaded, ownerId]);
  const scoreText = (id: string) => {
    const b = best(id);
    if (b !== null) return `Best: ${b}/${EXAM.questions}${b >= EXAM.passMark ? ' · passed' : ''}`;
    return history.some((r) => r.paperId === id) ? 'Updated since your last attempt' : 'Not attempted yet';
  };
  /** Best score at each level of one mock exam. */
  const summary = (id: string) => {
    const scores = LEVELS.map((l) => ({ name: l.name, b: best(levelPaperId(id, l.n)) }))
      .filter((s) => s.b !== null)
      .map((s) => `${s.name} ${s.b}/${EXAM.questions}`);
    if (scores.length) return `Best: ${scores.join(' · ')}`;
    const tried = history.some((r) => r.paperId === id || r.paperId.startsWith(`${id}-level-`));
    return tried ? 'Updated since your last attempt' : 'Not attempted yet';
  };
  const [choosing, setChoosing] = useState<PaperInfo | null>(null);
  const closeDialog = useCallback(() => setChoosing(null), []);
  const choose = (e: MouseEvent, paper: PaperInfo) => {
    // In a new tab, the paper's own page asks for the level.
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    setChoosing(paper);
  };

  // Kept in the address, so the choice survives going back from a practice.
  const [params, setParams] = useSearchParams();
  const level = LEVELS.find((l) => String(l.n) === params.get('level'));
  const mixed = practicePool(undefined, level?.n).length;
  // ownerId is here because the attempt belongs to whoever is signed in.
  const inProgress = useMemo(() => (loaded && ownerId ? currentSession() : null), [loaded, ownerId]);
  const best = (id: string) => {
    const runs = history.filter((r) => r.paperId === id && (r.rev ?? 1) === paperRev(id));
    return runs.length ? Math.max(...runs.map((r) => r.score)) : null;
  };
  const resumeInfo = inProgress ? paperInfo(inProgress.paperId) : null;

  return (
    <PageShell
      meta={pageMeta('/exam')}
      wide
      intro={
        <p>
          Full-length timed papers with the real exam’s format and chapter weighting. You get a score, a pass/fail result and an
          explanation for every question at the end. Verify your email to keep your results on any device, or continue as a guest.
        </p>
      }
    >
      {inProgress && resumeInfo && (
        <div className="notice notice--ok exam-resume">
          <span>You have an unfinished attempt: <strong>{resumeInfo.title}</strong>.</span>
          <Link className="btn btn--primary btn--sm" to={`/exam/${resumeInfo.id}`}>Resume</Link>
        </div>
      )}

      <section className="card">
        <p className="card-title">Exam format</p>
        <div className="quiz-stats" style={{ marginTop: 18 }}>
          <div className="quiz-stat"><div className="quiz-stat__v">{EXAM.questions}</div><div className="quiz-stat__l">Questions</div></div>
          <div className="quiz-stat"><div className="quiz-stat__v">{EXAM.minutes}</div><div className="quiz-stat__l">Minutes</div></div>
          <div className="quiz-stat"><div className="quiz-stat__v">{EXAM.passMark}</div><div className="quiz-stat__l">To pass (65%)</div></div>
        </div>
        <p className="muted small" style={{ marginTop: 16, lineHeight: 1.6 }}>
          Multiple choice, one mark each, no negative marking. Most questions have one correct answer; a few ask you to select TWO. Questions per chapter follow the syllabus:{' '}
          {CHAPTERS.map((c) => `Ch.${c.n} ${c.weight}`).join(' · ')}. Candidates sitting the exam in a second language usually get{' '}
          {EXAM.extendedMinutes} minutes, and you can choose that before you start.
        </p>
      </section>

      <h2 className="exam-h2">Mock exams</h2>
      <div className="hub-grid hub-grid--3">
        {[...FIXED_PAPERS, 'random'].map((id) => {
          const paper = paperInfo(id)!;
          const Icon = id === 'random' ? Shuffle : FileText;
          return (
            <Link key={id} to={`/exam/${id}`} className="hub-card" aria-haspopup="dialog" onClick={(e) => choose(e, paper)}>
              <span className="hub-card__title"><Icon className="w-5 h-5" style={{ color: 'var(--accent)' }} />{paper.title}</span>
              <span className="hub-card__desc">
                {id === 'random'
                  ? 'A new paper every time, drawn at the level you choose with the real chapter weighting.'
                  : `${EXAM.questions} questions · ${EXAM.minutes} minutes. The same questions for everyone at each level, shuffled on every attempt, so you can compare scores and retake it.`}
              </span>
              {ownerId && loaded && <span className="hub-card__desc small mono">{summary(id)}</span>}
              <span className="hub-card__go">Choose difficulty →</span>
            </Link>
          );
        })}
        <Link to="/exam/resources" className="hub-card">
          <span className="hub-card__title"><BookOpen className="w-5 h-5" style={{ color: 'var(--accent)' }} />Exam resources</span>
          <span className="hub-card__desc">Study plans, a glossary, cheat sheets for every test technique and exam-day tips.</span>
          <span className="hub-card__go">Start revising →</span>
        </Link>
      </div>

      <h2 className="exam-h2">Practise at your level</h2>
      <p className="muted" style={{ marginBottom: 16 }}>
        Untimed and shuffled. New to a chapter? Read its <Link className="accent" to="/exam/resources">theory notes</Link> first, then practise here.
      </p>
      <section className="card exam-levels" aria-label="Choose a difficulty">
        <div className="toolbar" role="group" aria-label="Difficulty">
          {[undefined, ...LEVELS].map((l) => (
            <button
              key={l?.n ?? 0}
              type="button"
              className={`btn btn--sm ${l === level ? 'btn--primary' : 'btn--ghost'}`}
              aria-pressed={l === level}
              onClick={() => setParams(l ? { level: String(l.n) } : {}, { replace: true, preventScrollReset: true })}
            >
              {l?.name ?? 'All levels'}
            </button>
          ))}
        </div>
        <p className="muted" role="status">
          {level?.about ?? 'Easy and hard questions together.'} {mixed} questions in total.
        </p>
        <Link className="btn btn--ghost btn--sm" to={`/exam/${practiceId(undefined, level?.n)}`}>
          <Shuffle className="w-4 h-4" /> Practise {Math.min(mixed, MIXED_SIZE)} mixed questions
        </Link>
      </section>
      <p className="in-label exam-levels__or">Or choose a chapter</p>
      <div className="hub-grid hub-grid--3">
        {CHAPTERS.map((c) => {
          const count = practicePool(c.n, level?.n).length;
          const body = (
            <>
              <span className="hub-card__title"><Target className="w-5 h-5" style={{ color: 'var(--accent)' }} />Chapter {c.n}</span>
              <span className="hub-card__desc">{c.title}</span>
              <span className="hub-card__desc small mono">
                {count === 0 ? `No ${level?.name} questions yet` : `${count} question${count === 1 ? '' : 's'} · untimed`}
              </span>
            </>
          );
          return count === 0 ? (
            <div key={c.n} className="hub-card is-empty">{body}</div>
          ) : (
            <Link key={c.n} to={`/exam/${practiceId(c.n, level?.n)}`} className="hub-card">{body}</Link>
          );
        })}
      </div>

      <h2 className="exam-h2">Your attempts</h2>
      {!loaded ? (
        <p className="muted" aria-busy="true">Loading your results…</p>
      ) : !account.allowed ? (
        <div className="card">
          <p className="card-title">{account.player ? 'Pick your nickname to start' : 'Verify your email to save your progress'}</p>
          <p className="muted" style={{ marginTop: 10 }}>
            Your scores and unfinished attempts are kept in your own account, and nobody else can see them. It’s a one-time check with a
            code sent to your email. The same account works for Bug Hunt and QA Daily.
            {!account.player && hasUnclaimedExams() && ' The results already saved in this browser will move to your account.'}
          </p>
          <div className="toolbar" style={{ marginTop: 20 }}>
            <button type="button" className="btn btn--primary btn--sm" onClick={() => setAsking(true)}>
              <ShieldCheck className="w-4 h-4" aria-hidden="true" /> {account.player ? 'Pick a nickname' : 'Verify my email'}
            </button>
            {!account.player && <button type="button" className="btn btn--ghost btn--sm" onClick={startGuest}>Continue as guest</button>}
          </div>
        </div>
      ) : (
        <>
          {account.guest && <GuestBar onSignIn={() => setAsking(true)} />}
          {account.player && (
            <div className="toolbar exam-account">
              <span className="muted">Signed in as <strong>{account.player.nickname ?? account.player.email}</strong></span>
              <SignOutButton className="btn btn--ghost btn--sm" />
            </div>
          )}
          {account.offline && (
            <p className="muted small" role="status" style={{ marginBottom: 12 }}>
              Can’t reach your account right now, so this is the copy in this browser. New results will be sent the next time you open this page.
            </p>
          )}
          {history.length === 0 ? (
            <p className="muted">No attempts yet.</p>
          ) : (
            <div className="card table-wrap">
              <table className="data">
                <thead>
                  <tr><th>Date</th><th>Paper</th><th>Score</th><th>Result</th><th><Clock className="w-3.5 h-3.5 inline" /> Time</th></tr>
                </thead>
                <tbody>
                  {history.slice(0, 15).map((r) => (
                    <tr key={r.at}>
                      <td>{formatDate(r.at)}</td>
                      <td>{r.title}</td>
                      <td className="mono">{r.score}/{r.total} ({Math.round((r.score / r.total) * 100)}%)</td>
                      <td style={{ color: r.passed ? 'var(--ok)' : 'var(--bug)', fontWeight: 600 }}>{r.passed ? 'Pass' : 'Fail'}</td>
                      <td className="mono">{formatClock(r.timeMs)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      <p className="muted small" style={{ marginTop: 32, lineHeight: 1.6 }}>
        These are original practice questions written in the style of the ISTQB® Certified Tester Foundation Level v4.0 syllabus.
        This site is not affiliated with or endorsed by ISTQB®. For the official syllabus and sample exams, visit{' '}
        <a className="accent" href="https://www.istqb.org/" target="_blank" rel="noopener noreferrer">istqb.org</a>.
      </p>

      {choosing && <LevelDialog paper={choosing} scoreText={ownerId ? scoreText : undefined} onClose={closeDialog} />}
      {asking && !account.signedIn && (
        <SignInModal player={account.player} purpose="exam" onClose={() => setAsking(false)} onGuest={() => setAsking(false)} onSignedIn={account.refresh} />
      )}
    </PageShell>
  );
}

import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Clock, FileText, Shuffle, Target } from 'lucide-react';
import PageShell from '../PageShell';
import { pageMeta } from '../../lib/seo';
import {
  CHAPTERS,
  chapterPool,
  currentSession,
  EXAM,
  FIXED_PAPERS,
  formatClock,
  loadHistory,
  paperInfo,
} from '../../exam/exam';

function formatDate(ms: number) {
  return new Date(ms).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function ExamHub() {
  const history = useMemo(() => loadHistory(), []);
  const inProgress = useMemo(() => currentSession(), []);
  const best = (id: string) => {
    const runs = history.filter((r) => r.paperId === id);
    return runs.length ? Math.max(...runs.map((r) => r.score)) : null;
  };
  const resumeInfo = inProgress ? paperInfo(inProgress.paperId) : null;

  return (
    <PageShell
      meta={pageMeta('/exam')}
      eyebrow="ISTQB CTFL v4.0 style · free"
      wide
      intro={
        <p>
          Full-length timed papers with the real exam’s format and chapter weighting. You get a score, a pass/fail result and an
          explanation for every question at the end. Everything runs in your browser.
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
          <div className="quiz-stat"><div className="quiz-stat__v">1</div><div className="quiz-stat__l">Mark each</div></div>
        </div>
        <p className="muted small" style={{ marginTop: 16, lineHeight: 1.6 }}>
          Single-best-answer multiple choice, no negative marking. Questions per chapter follow the syllabus:{' '}
          {CHAPTERS.map((c) => `Ch.${c.n} ${c.weight}`).join(' · ')}. Candidates sitting the exam in a second language usually get{' '}
          {EXAM.extendedMinutes} minutes, and you can choose that before you start.
        </p>
      </section>

      <h2 className="exam-h2">Mock exams</h2>
      <div className="hub-grid hub-grid--3">
        {FIXED_PAPERS.map((id, i) => {
          const b = best(id);
          return (
            <Link key={id} to={`/exam/${id}`} className="hub-card">
              <span className="hub-card__title"><FileText className="w-5 h-5" style={{ color: 'var(--accent)' }} />Mock exam {i + 1}</span>
              <span className="hub-card__desc">
                {EXAM.questions} questions · {EXAM.minutes} minutes. The same questions for everyone, shuffled on every attempt, so you can compare scores and retake it.
              </span>
              <span className="hub-card__desc small mono">
                {b === null ? 'Not attempted yet' : `Best: ${b}/${EXAM.questions} ${b >= EXAM.passMark ? '· passed' : ''}`}
              </span>
              <span className="hub-card__go">Start paper →</span>
            </Link>
          );
        })}
        <Link to="/exam/random" className="hub-card">
          <span className="hub-card__title"><Shuffle className="w-5 h-5" style={{ color: 'var(--accent)' }} />Random mock exam</span>
          <span className="hub-card__desc">A new paper every time, drawn from the whole question pool with the real chapter weighting.</span>
          <span className="hub-card__desc small mono">
            {best('random') === null ? 'Not attempted yet' : `Best: ${best('random')}/${EXAM.questions}`}
          </span>
          <span className="hub-card__go">Generate paper →</span>
        </Link>
        <Link to="/exam/resources" className="hub-card">
          <span className="hub-card__title"><BookOpen className="w-5 h-5" style={{ color: 'var(--accent)' }} />Exam resources</span>
          <span className="hub-card__desc">Study plans, a glossary, cheat sheets for every test technique and exam-day tips.</span>
          <span className="hub-card__go">Start revising →</span>
        </Link>
      </div>

      <h2 className="exam-h2">Practise by chapter</h2>
      <p className="muted" style={{ marginBottom: 16 }}>
        Untimed and shuffled. New to a chapter? Read its <Link className="accent" to="/exam/resources">theory notes</Link> first, then practise here.
      </p>
      <div className="hub-grid hub-grid--3">
        {CHAPTERS.map((c) => (
          <Link key={c.n} to={`/exam/chapter-${c.n}`} className="hub-card">
            <span className="hub-card__title"><Target className="w-5 h-5" style={{ color: 'var(--accent)' }} />Chapter {c.n}</span>
            <span className="hub-card__desc">{c.title}</span>
            <span className="hub-card__desc small mono">{chapterPool(c.n).length} questions · untimed</span>
          </Link>
        ))}
      </div>

      <h2 className="exam-h2">Your attempts</h2>
      {history.length === 0 ? (
        <p className="muted">No attempts yet. Your results are saved in this browser only.</p>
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
                  <td style={{ color: r.passed ? 'var(--accent)' : 'var(--bug)', fontWeight: 600 }}>{r.passed ? 'Pass' : 'Fail'}</td>
                  <td className="mono">{formatClock(r.timeMs)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p className="muted small" style={{ marginTop: 32, lineHeight: 1.6 }}>
        These are original practice questions written in the style of the ISTQB® Certified Tester Foundation Level v4.0 syllabus.
        This site is not affiliated with or endorsed by ISTQB®. For the official syllabus and sample exams, visit{' '}
        <a className="accent" href="https://www.istqb.org/" target="_blank" rel="noopener noreferrer">istqb.org</a>.
      </p>
    </PageShell>
  );
}

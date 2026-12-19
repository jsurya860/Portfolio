import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, Copy, Flame, Linkedin, X } from 'lucide-react';
import PageShell from './PageShell';
import MiniMarkdown from './exam/MiniMarkdown';
import { pageMeta } from '../lib/seo';
import { track } from '../lib/analytics';
import { addDays, computeStats, dateKey, dayNumber, LAUNCH_KEY, msUntilTomorrow } from '../daily/daily';
import {
  answerText,
  checkField,
  loadTaskAnswers,
  saveTaskAnswer,
  taskFor,
  taskShareText,
  type DailyTask,
  type TaskRecord,
} from '../daily/task';

function Countdown() {
  const [ms, setMs] = useState(() => msUntilTomorrow(new Date()));
  useEffect(() => {
    const t = window.setInterval(() => setMs(msUntilTomorrow(new Date())), 1000);
    return () => window.clearInterval(t);
  }, []);
  const s = Math.floor(ms / 1000);
  const p = (n: number) => String(n).padStart(2, '0');
  return <span className="mono">{p(Math.floor(s / 3600))}:{p(Math.floor((s % 3600) / 60))}:{p(s % 60)}</span>;
}

/** The task with its answer fields. Locked and marked once checked. */
function TaskCard({ task, label, record, onCheck }: {
  task: DailyTask;
  label: string;
  record: TaskRecord | null;
  onCheck: (r: TaskRecord) => void;
}) {
  const [inputs, setInputs] = useState<Record<string, string>>(() => record?.inputs ?? {});
  const [error, setError] = useState('');
  const done = record !== null;
  const values = done ? record.inputs : inputs;

  useEffect(() => {
    setInputs(record?.inputs ?? {});
    setError('');
  }, [task.id, record]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const results = task.fields.map((f) => checkField(f, inputs[f.id] ?? ''));
    const blank = task.fields.filter((_, i) => results[i] === null);
    if (blank.length) {
      setError(blank.length === task.fields.length ? 'Fill in your answers first.' : `Check "${blank[0].label}": enter a number${blank[0].kind === 'numbers' ? ' list, separated by commas' : ''}.`);
      return;
    }
    const right = task.fields.filter((_, i) => results[i]).map((f) => f.id);
    onCheck({ id: task.id, inputs, right, correct: right.length === task.fields.length });
  };

  return (
    <form onSubmit={submit} noValidate>
      <div className="quiz-meta">
        <span className="tag tag--accent">{label}</span>
        <span className="tag">{task.technique}</span>
        <span className="tag">Ch.{task.chapter}</span>
      </div>
      <h2 className="quiz-q">{task.title}</h2>
      <div className="res-body task-brief">
        <MiniMarkdown source={task.brief} />
      </div>

      <div className="task-fields">
        {task.fields.map((f) => {
          const ok = done ? record.right.includes(f.id) : null;
          const id = `f-${task.id}-${f.id}`;
          return (
            <div key={f.id} className={`task-field ${ok === true ? 'is-right' : ok === false ? 'is-wrong' : ''}`}>
              <label className="task-field__label" htmlFor={id}>{f.label}</label>
              {f.kind === 'choice' ? (
                <select
                  id={id}
                  className="in-select"
                  disabled={done}
                  value={values[f.id] ?? ''}
                  onChange={(e) => setInputs({ ...inputs, [f.id]: e.target.value })}
                >
                  <option value="" disabled>Choose…</option>
                  {f.options.map((o, i) => <option key={o} value={i}>{o}</option>)}
                </select>
              ) : (
                <input
                  id={id}
                  className="in mono"
                  inputMode={f.kind === 'number' ? 'decimal' : 'text'}
                  autoComplete="off"
                  disabled={done}
                  placeholder={f.kind === 'numbers' ? 'e.g. 4, 5, 9' : f.unit === '%' ? 'e.g. 60' : 'e.g. 12'}
                  value={values[f.id] ?? ''}
                  onChange={(e) => setInputs({ ...inputs, [f.id]: e.target.value })}
                />
              )}
              {done && (
                <p className="task-field__result">
                  {ok ? <Check className="w-4 h-4" aria-hidden="true" /> : <X className="w-4 h-4" aria-hidden="true" />}
                  {ok ? 'Correct' : <>Answer: <span className="mono">{answerText(f)}</span></>}
                </p>
              )}
            </div>
          );
        })}
      </div>

      {!done && (
        <div className="toolbar" style={{ marginTop: 20 }}>
          <button type="submit" className="btn btn--primary">Check answers</button>
          <p className="muted small">One check per task. Lists can be in any order.</p>
        </div>
      )}
      {error && <p className="notice notice--bad" role="alert" style={{ marginTop: 12 }}>{error}</p>}

      {done && (
        <div className="quiz-explain" aria-live="polite">
          <p className="mb-2" style={{ color: record.correct ? 'var(--accent)' : 'var(--bug)', fontWeight: 600 }}>
            {record.correct ? 'All correct.' : task.fields.length === 1 ? 'Not quite. Here is the working.' : `${record.right.length} of ${task.fields.length} correct. Here is the working.`}
          </p>
          <div className="res-body">
            <MiniMarkdown source={task.solution} />
          </div>
          <p className="small" style={{ marginTop: 12 }}>
            <Link className="link-arrow" to={`/exam/resources/chapter-${task.chapter}`}>Read the Chapter {task.chapter} theory <ArrowRight className="w-4 h-4" aria-hidden="true" /></Link>
          </p>
        </div>
      )}
    </form>
  );
}

export default function DailyTaskPage() {
  const meta = pageMeta('/daily/task');
  const [today] = useState(() => new Date());
  const todayKey = dateKey(today);
  const task = taskFor(today);
  const [answers, setAnswers] = useState<Record<string, TaskRecord>>(() => loadTaskAnswers());
  const [practice, setPractice] = useState<{ key: string; record: TaskRecord | null } | null>(null);
  const [copied, setCopied] = useState(false);

  const mine = answers[todayKey]?.id === task.id ? answers[todayKey] : null;
  const stats = computeStats(answers, today);

  const recent = useMemo(() => {
    const out: Date[] = [];
    for (let i = 1; i <= 7; i++) {
      const d = addDays(today, -i);
      if (dateKey(d) < LAUNCH_KEY) break;
      out.push(d);
    }
    return out;
  }, [today]);

  const practiceDate = practice ? new Date(`${practice.key}T12:00:00`) : null;
  const practiceTask = practiceDate ? taskFor(practiceDate) : null;

  const check = (r: TaskRecord) => {
    setAnswers(saveTaskAnswer(today, r));
    track('quiz_answer', { kind: 'task', id: r.id, correct: r.correct, right: r.right.length });
  };

  const text = mine ? taskShareText(task, mine.right.length, task.fields.length, stats.streak) : '';
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      track('share', { channel: 'copy', from: 'task' });
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard blocked: the text is visible to copy by hand */
    }
  };

  return (
    <PageShell
      meta={meta}
      wide
      intro={<p>One hands-on testing task a day. Work out boundary values, decision tables, coverage and estimates yourself, then check your answers and see the full working. Same task for everyone, new one at midnight.</p>}
    >
      <div className="task-layout">
        <main className="task-main">
          <div className="card">
            <TaskCard task={task} label={`Day ${dayNumber(today)}`} record={mine} onCheck={check} />

            {mine && (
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
                    href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent('https://joshisurya.com.np/daily/task')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => track('share', { channel: 'linkedin', from: 'task' })}
                  >
                    <Linkedin className="w-4 h-4" /> Share on LinkedIn
                  </a>
                </div>
                <p className="muted small">Next task in <Countdown />.</p>
              </div>
            )}
          </div>

          {practice && practiceTask && (
            <div className="card" id="task-practice">
              <p className="label mb-4">Practice: a past task</p>
              <p className="muted small mb-4">Practice answers don’t change your streak.</p>
              <TaskCard
                key={practice.key}
                task={practiceTask}
                label={`Day ${dayNumber(practiceDate!)}`}
                record={practice.record}
                onCheck={(r) => setPractice({ ...practice, record: r })}
              />
              <button type="button" className="btn btn--ghost btn--sm" style={{ marginTop: 16 }} onClick={() => setPractice(null)}>Close practice</button>
            </div>
          )}
        </main>

        <aside className="task-side" aria-label="Your progress">
          <div className="card">
            <p className="label mb-4">Your task stats</p>
            <div className="quiz-stats quiz-stats--compact">
              <div className="quiz-stat"><div className="quiz-stat__v"><Flame className={`streak-icon ${stats.streak > 0 ? 'is-on' : ''}`} aria-hidden="true" />{stats.streak}</div><div className="quiz-stat__l">Day streak</div></div>
              <div className="quiz-stat"><div className="quiz-stat__v">{stats.best}</div><div className="quiz-stat__l">Best streak</div></div>
              <div className="quiz-stat"><div className="quiz-stat__v">{stats.answered}</div><div className="quiz-stat__l">Attempted</div></div>
              <div className="quiz-stat"><div className="quiz-stat__v">{stats.correct}</div><div className="quiz-stat__l">Fully solved</div></div>
            </div>
            <p className="muted small" style={{ marginTop: 12 }}>Saved in this browser only.</p>
          </div>

          {recent.length > 0 && (
            <div className="card">
              <p className="label mb-3">Past tasks</p>
              <p className="muted small mb-4">Try any task from the last week.</p>
              <div className="archive-list">
                {recent.map((d) => {
                  const key = dateKey(d);
                  const t = taskFor(d);
                  const a = answers[key]?.id === t.id ? answers[key] : undefined;
                  const status = !a ? 'Not tried' : a.correct ? 'Solved' : `${a.right.length}/${t.fields.length}`;
                  return (
                    <button
                      key={key}
                      type="button"
                      className={`archive-item archive-item--right ${practice?.key === key ? 'is-active' : ''}`}
                      onClick={() => {
                        setPractice({ key, record: null });
                        window.setTimeout(() => document.getElementById('task-practice')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 0);
                      }}
                    >
                      <span className="archive-item__head">
                        <span className="mono small" style={{ color: 'var(--fg-3)' }}>#{dayNumber(d)}</span>
                        <span className={`tag ${a?.correct ? 'tag--accent' : ''}`}>{status}</span>
                      </span>
                      <span>{t.title}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="card">
            <p className="label mb-3">Also today</p>
            <p className="muted small mb-4">The question of the day takes a minute: one multiple-choice question in the ISTQB exam style.</p>
            <div className="toolbar">
              <Link className="btn btn--ghost btn--sm" to="/daily">Today’s question</Link>
              <Link className="btn btn--ghost btn--sm" to="/exam">Mock exam</Link>
            </div>
          </div>
        </aside>
      </div>
    </PageShell>
  );
}

import { useEffect, useState } from 'react';
import { CalendarPlus, CalendarX, Check, Clock, Copy, Linkedin, Save } from 'lucide-react';
import {
  addDailySchedule,
  fetchScheduleRows,
  moveScheduleDay,
  removeScheduleDays,
  saveScheduleDays,
  setSchedulePosted,
  setScheduleTime,
  type DailyScheduleRow,
} from '../lib/supabase';
import { addDays, dateKey, keyToDate, type DailyQuestion } from '../daily/daily';
import { linkedInAnswer, linkedInPost } from '../daily/linkedin';
import { DEFAULT_TIME, editDay, isEditable, planSchedule, type ScheduledDay } from '../daily/schedule';

const button = 'flex items-center gap-2 px-3 py-2 rounded-lg border border-card text-sm disabled:opacity-50';
const input = 'w-full bg-primary border border-[var(--border-color)] px-3 py-2 rounded-lg focus:border-brand outline-none text-sm';
const fieldLabel = 'block space-y-1 text-xs text-secondary';
const notice = 'p-3 rounded-lg border border-yellow-500/40 bg-yellow-500/10 text-sm text-[var(--text-primary)]';
/** Keep in step with the first reminder in scripts/daily-reminder.mjs. */
const LOW = 14;

const dayLabel = (day: string) => keyToDate(day).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' });
const timeLabel = (time: string) => new Date(`2000-01-01T${time}:00`).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });

/** Date, question and time of one day, with Save and Unschedule. */
function DayOptions({ row, bank, rows, today, onSave, onRemove }: {
  row: DailyScheduleRow;
  bank: DailyQuestion[];
  rows: DailyScheduleRow[];
  today: string;
  onSave: (row: DailyScheduleRow, next: ScheduledDay) => void;
  onRemove: (row: DailyScheduleRow) => void;
}) {
  const [day, setDay] = useState(row.day);
  const [question, setQuestion] = useState(row.question_id);
  const [time, setTime] = useState(row.post_time);
  const editable = isEditable(row, today);
  const moving = day !== row.day;
  const holderOf = new Map(rows.map((r) => [r.question_id, r]));
  const choices = bank.filter((q) => {
    const holder = holderOf.get(q.id);
    return !holder || holder.day === row.day || isEditable(holder, today);
  });
  const swapsWith = moving ? rows.find((r) => r.day === day)?.day : question !== row.question_id ? holderOf.get(question)?.day : undefined;
  const changed = moving || question !== row.question_id || time !== row.post_time;

  return (
    <div className="p-3 rounded-lg border border-card space-y-3">
      <div className="grid gap-3 sm:grid-cols-[10rem_8rem_1fr]">
        <label className={fieldLabel}>
          <span>Date</span>
          <input type="date" className={input} value={day} min={dateKey(addDays(keyToDate(today), 1))} disabled={!editable || question !== row.question_id} onChange={(e) => setDay(e.target.value || row.day)} />
        </label>
        <label className={fieldLabel}>
          <span>Post time</span>
          <input type="time" className={input} value={time} onChange={(e) => setTime(e.target.value || row.post_time)} />
        </label>
        <label className={`${fieldLabel} min-w-0`}>
          <span>Question</span>
          <select className={input} value={question} disabled={!editable || moving} onChange={(e) => setQuestion(e.target.value)}>
            {!choices.some((q) => q.id === row.question_id) && <option value={row.question_id}>{row.question_id} (hidden or deleted)</option>}
            {choices.map((q) => {
              const holder = holderOf.get(q.id);
              return (
                <option key={q.id} value={q.id}>
                  {q.id}{holder && holder.day !== row.day ? ` (on ${holder.day})` : ''}: {q.question}
                </option>
              );
            })}
          </select>
        </label>
      </div>
      <p className="text-xs text-secondary">
        {!editable
          ? 'Only the time can change, because this question is already out.'
          : swapsWith
            ? `Saving swaps this question with the one on ${dayLabel(swapsWith)}.`
            : moving
              ? `Saving leaves ${dayLabel(row.day)} empty.`
              : 'Choosing a date or question that is already scheduled swaps the two days.'}
      </p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={button} disabled={!changed} onClick={() => onSave(row, { day, question_id: question, post_time: time })}>
          <Save className="w-4 h-4" /> Save changes
        </button>
        {editable && (
          <button type="button" className={`${button} text-red-600 dark:text-red-400`} onClick={() => onRemove(row)}>
            <CalendarX className="w-4 h-4" /> Unschedule
          </button>
        )}
      </div>
    </div>
  );
}

/** Admin panel: the shared QA Daily calendar and the LinkedIn text for each day. */
export default function LinkedInQueue({ bank, showMessage, setSaving }: {
  /** Active questions only. */
  bank: DailyQuestion[];
  showMessage: (type: 'success' | 'error', text: string) => void;
  setSaving: (s: boolean) => void;
}) {
  const [rows, setRows] = useState<DailyScheduleRow[] | null | undefined>(undefined);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [showAll, setShowAll] = useState(false);
  const [from, setFrom] = useState('');
  const [count, setCount] = useState('');
  const [time, setTime] = useState(DEFAULT_TIME);
  const [bulkFrom, setBulkFrom] = useState('');
  const [bulkTime, setBulkTime] = useState(DEFAULT_TIME);

  const load = async () => setRows(await fetchScheduleRows());
  useEffect(() => {
    load();
  }, []);

  if (rows === undefined) return <p className="font-mono text-sm animate-pulse">Loading calendar…</p>;
  if (rows === null) {
    return (
      <div className={notice}>
        The calendar couldn’t be loaded. In Supabase, run <code>20261226090000_daily_schedule.sql</code> and then{' '}
        <code>20261226120000_daily_schedule_options.sql</code> from <code>supabase/migrations</code>, and reload this page. Days that are already
        scheduled are kept, and /daily keeps using them.
      </div>
    );
  }

  const now = new Date();
  const today = dateKey(now);
  const tomorrow = dateKey(addDays(now, 1));
  const byId = new Map(bank.map((q) => [q.id, q]));
  const upcoming = rows.filter((r) => r.day >= today);
  const shown = showAll ? upcoming : upcoming.filter((r) => r.day <= dateKey(addDays(now, 7)));
  const missing = upcoming.filter((r) => !byId.has(r.question_id));
  const unused = planSchedule(bank, rows, now).length;
  const plan = planSchedule(bank, rows, now, { from: from || undefined, count: count ? Math.max(1, Math.floor(Number(count))) : undefined, time });
  const due = rows.find((r) => r.day === dateKey(addDays(now, -1)));
  const dueQuestion = due && byId.get(due.question_id);
  const next = upcoming.find((r) => !r.posted_at);
  const bulk = rows.filter((r) => isEditable(r, today) && r.day >= (bulkFrom || tomorrow));

  const copy = async (text: string, what: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showMessage('success', `${what} copied.`);
    } catch {
      showMessage('error', 'Could not copy. Select the text and copy it by hand.');
    }
  };

  /** Saves, reports the result and reloads, so the panel always shows what the database holds. */
  const run = async (save: () => Promise<boolean>, done: string) => {
    setSaving(true);
    const ok = await save();
    setSaving(false);
    showMessage(ok ? 'success' : 'error', ok ? done : 'Could not update the calendar.');
    await load();
  };

  const fill = () => {
    if (!confirm(`Schedule ${plan.length} questions from ${dayLabel(plan[0].day)} to ${dayLabel(plan[plan.length - 1].day)}? Everyone gets the same question on those days.`)) return;
    run(() => addDailySchedule(plan), `Scheduled ${plan.length} days.`);
  };

  const save = (row: DailyScheduleRow, changed: ScheduledDay) => {
    const edit = editDay(rows, row, changed, today);
    if (edit.kind === 'refused') showMessage('error', edit.reason);
    else if (edit.kind === 'move') run(() => moveScheduleDay(edit.from, edit.to, edit.post_time), `Moved to ${dayLabel(edit.to)}.`);
    else run(() => saveScheduleDays(edit.rows), edit.rows.length > 1 ? 'Swapped the two days.' : 'Saved.');
  };

  const remove = (row: DailyScheduleRow) => {
    if (!confirm(`Unschedule ${row.question_id} from ${dayLabel(row.day)}? The day stays empty until you fill it, and the question can be used again.`)) return;
    run(() => removeScheduleDays([row.day]), 'Unscheduled.');
  };

  const removeBulk = () => {
    if (!confirm(`Unschedule ${bulk.length} days, from ${dayLabel(bulk[0].day)} to ${dayLabel(bulk[bulk.length - 1].day)}? Their questions can be used again.`)) return;
    run(() => removeScheduleDays(bulk.map((r) => r.day)), `Unscheduled ${bulk.length} days.`);
  };

  return (
    <div className="bg-secondary text-[var(--text-primary)] rounded-xl p-6 border border-card space-y-5">
      <div className="space-y-1">
        <p className="font-bold">Daily calendar and LinkedIn posts</p>
        <p className="text-sm text-secondary">
          Everyone gets the scheduled question on /daily, and the post below uses the same one. Post it on LinkedIn yourself: the time is your
          plan, and nothing is sent automatically.
        </p>
        {next && (
          <p className="text-sm">
            Next to post: <span className="font-semibold">{next.day === today ? 'today' : dayLabel(next.day)} at {timeLabel(next.post_time)}</span> ({next.question_id}).{' '}
            {upcoming.length} {upcoming.length === 1 ? 'day' : 'days'} scheduled, until {dayLabel(upcoming[upcoming.length - 1].day)}.
          </p>
        )}
      </div>

      {upcoming.length < LOW && (
        <p className={notice}>
          {upcoming.length === 0 ? 'No days are scheduled.' : `Only ${upcoming.length} scheduled ${upcoming.length === 1 ? 'day is' : 'days are'} left.`}{' '}
          {unused > 0 ? 'Add the unused questions to the calendar.' : 'Every question has been used. Add new questions, then schedule them here.'}
        </p>
      )}
      {missing.length > 0 && (
        <p className={notice}>
          Hidden or deleted questions are scheduled on {missing.map((r) => `${r.day} (${r.question_id})`).join(', ')}. Players get their own
          question on those days. Choose another question for the day, or show this one again.
        </p>
      )}

      {unused > 0 && (
        <div className="p-4 rounded-lg border border-card space-y-3">
          <p className="font-semibold text-sm">Schedule unused questions ({unused})</p>
          <div className="grid gap-3 sm:grid-cols-3">
            <label className={fieldLabel}>
              <span>Start date</span>
              <input type="date" className={input} min={tomorrow} value={from} onChange={(e) => setFrom(e.target.value)} />
            </label>
            <label className={fieldLabel}>
              <span>Number of days</span>
              <input type="number" className={input} min={1} max={unused} placeholder={`All ${unused}`} value={count} onChange={(e) => setCount(e.target.value)} />
            </label>
            <label className={fieldLabel}>
              <span>Post time</span>
              <input type="time" className={input} value={time} onChange={(e) => setTime(e.target.value || DEFAULT_TIME)} />
            </label>
          </div>
          <p className="text-xs text-secondary">Uses the first free days from the start date. With no start date, it begins at the first free day after today.</p>
          <button type="button" onClick={fill} className="flex items-center gap-2 px-4 py-2 rounded-lg bg-brand text-[var(--on-accent)] font-semibold">
            <CalendarPlus className="w-4 h-4" /> Fill calendar ({plan.length})
          </button>
        </div>
      )}

      {rows.some((r) => isEditable(r, today)) && (
        <details className="p-4 rounded-lg border border-card">
          <summary className="cursor-pointer text-sm font-semibold">Change many days at once</summary>
          <div className="mt-3 space-y-3">
            <div className="grid gap-3 sm:grid-cols-2 max-w-md">
              <label className={fieldLabel}>
                <span>From date</span>
                <input type="date" className={input} min={tomorrow} value={bulkFrom} onChange={(e) => setBulkFrom(e.target.value)} />
              </label>
              <label className={fieldLabel}>
                <span>New post time</span>
                <input type="time" className={input} value={bulkTime} onChange={(e) => setBulkTime(e.target.value || DEFAULT_TIME)} />
              </label>
            </div>
            <p className="text-xs text-secondary">
              Applies to {bulk.length} upcoming {bulk.length === 1 ? 'day' : 'days'} not posted yet{bulkFrom ? ` from ${dayLabel(bulkFrom)}` : ', starting tomorrow'}.
            </p>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={button} disabled={bulk.length === 0} onClick={() => run(() => setScheduleTime(bulk.map((r) => r.day), bulkTime), `Set ${bulk.length} days to ${timeLabel(bulkTime)}.`)}>
                <Clock className="w-4 h-4" /> Set time for {bulk.length} days
              </button>
              <button type="button" className={`${button} text-red-600 dark:text-red-400`} disabled={bulk.length === 0} onClick={removeBulk}>
                <CalendarX className="w-4 h-4" /> Unschedule {bulk.length} days
              </button>
            </div>
          </div>
        </details>
      )}

      {dueQuestion && (
        <div className="p-4 rounded-lg border border-card space-y-3">
          <p className="font-semibold text-sm">Answer comment for yesterday’s post ({dueQuestion.id})</p>
          <p className="text-sm whitespace-pre-wrap">{linkedInAnswer(dueQuestion)}</p>
          <button type="button" className={button} onClick={() => copy(linkedInAnswer(dueQuestion), 'Answer comment')}>
            <Copy className="w-4 h-4" /> Copy answer comment
          </button>
        </div>
      )}

      {shown.map((r) => {
        const q = byId.get(r.question_id);
        const draftKey = `${r.day} ${r.question_id}`;
        const text = q ? drafts[draftKey] ?? linkedInPost(q, r.day) : '';
        const label = dayLabel(r.day);
        return (
          <details key={r.day} open={r.day === today} className="p-4 rounded-lg border border-card">
            <summary className="cursor-pointer text-sm">
              <span className="font-semibold">{r.day === today ? `Today, ${label}` : label}</span> · {timeLabel(r.post_time)} · {r.question_id} ·{' '}
              {q ? q.topic : 'hidden or deleted'}
              {r.posted_at ? ' · Posted' : ''}
            </summary>
            <div className="mt-3 space-y-3">
              {q && (
                <>
                  <textarea
                    aria-label={`LinkedIn post for ${label}`}
                    className={input}
                    rows={15}
                    value={text}
                    onChange={(e) => setDrafts({ ...drafts, [draftKey]: e.target.value })}
                  />
                  <p className="text-xs text-secondary">Text edits are kept until you leave this page.</p>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" className={button} onClick={() => copy(text, 'Post')}>
                      <Copy className="w-4 h-4" /> Copy post
                    </button>
                    <button type="button" className={button} onClick={() => copy(linkedInAnswer(q), 'Answer comment')}>
                      <Copy className="w-4 h-4" /> Copy answer comment
                    </button>
                    <a className={button} href="https://www.linkedin.com/feed/?shareActive=true" target="_blank" rel="noopener noreferrer">
                      <Linkedin className="w-4 h-4" /> Open LinkedIn
                    </a>
                    <button type="button" className={button} onClick={() => run(() => setSchedulePosted(r.day, !r.posted_at), r.posted_at ? 'Marked as not posted.' : 'Marked as posted.')}>
                      <Check className="w-4 h-4" /> {r.posted_at ? 'Mark not posted' : 'Mark posted'}
                    </button>
                  </div>
                </>
              )}
              <DayOptions
                key={`${draftKey} ${r.post_time}`}
                row={r}
                bank={bank}
                rows={rows}
                today={today}
                onSave={save}
                onRemove={remove}
              />
            </div>
          </details>
        );
      })}

      {(showAll || shown.length < upcoming.length) && (
        <button type="button" className={button} onClick={() => setShowAll(!showAll)}>
          {showAll ? 'Show the next 7 days only' : `Show all ${upcoming.length} scheduled days`}
        </button>
      )}
    </div>
  );
}

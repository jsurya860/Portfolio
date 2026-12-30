import { useEffect, useState } from 'react';
import { CalendarDays, CalendarPlus, Check, Clock, Copy, Linkedin, RotateCcw, Save, Trash2 } from 'lucide-react';
import {
  addDailySchedule,
  fetchScheduleRows,
  moveScheduleDay,
  removeScheduleDays,
  saveScheduleDays,
  setScheduleCaption,
  setSchedulePosted,
  setScheduleTime,
  type DailyScheduleRow,
} from '../lib/supabase';
import { addDays, dateKey, keyToDate, type DailyQuestion } from '../daily/daily';
import { fullPost, linkedInAnswer, linkedInPost, yesterdaysAnswer } from '../daily/linkedin';
import { DEFAULT_TIME, editDay, isEditable, isUpcoming, mayBeInBuffer, planSchedule, type ScheduledDay } from '../daily/schedule';

const button = 'flex items-center gap-2 px-3 py-2 rounded-lg border border-card text-sm disabled:opacity-50';
const input = 'w-full bg-primary border border-[var(--border-color)] px-3 py-2 rounded-lg focus:border-brand outline-none text-sm';
const fieldLabel = 'block space-y-1 text-xs text-secondary';
const notice = 'p-3 rounded-lg border border-yellow-500/40 bg-yellow-500/10 text-sm text-[var(--text-primary)]';
/** Keep in step with the first reminder in scripts/daily-reminder.mjs. */
const LOW = 14;

const dayLabel = (day: string) => keyToDate(day).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' });
const timeLabel = (time: string) => new Date(`2000-01-01T${time}:00`).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });

/** Date, question and time of one day. */
function DayOptions({ row, bank, rows, today, onSave }: {
  row: DailyScheduleRow;
  bank: DailyQuestion[];
  rows: DailyScheduleRow[];
  today: string;
  onSave: (row: DailyScheduleRow, next: ScheduledDay) => void;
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
  const target = moving ? rows.find((r) => r.day === day) : undefined;
  const blocked = !!target && !isEditable(target, today);
  const swapsWith = blocked ? undefined : moving ? rows.find((r) => r.day === day)?.day : question !== row.question_id ? holderOf.get(question)?.day : undefined;
  const changed = moving || question !== row.question_id || time !== row.post_time;

  return (
    <div className="p-3 rounded-lg border border-card space-y-3">
      <div className="grid gap-3 sm:grid-cols-[10rem_8rem_1fr]">
        <label className={fieldLabel}>
          <span>Date</span>
          <input type="date" className={input} value={day} min={today} disabled={!editable || question !== row.question_id} onChange={(e) => setDay(e.target.value || row.day)} />
        </label>
        <label className={fieldLabel}>
          <span>Post time</span>
          <input type="time" className={input} value={time} disabled={!editable} onChange={(e) => setTime(e.target.value || row.post_time)} />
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
          ? 'This day is marked as posted. Click Mark not posted first to change it.'
          : blocked
            ? 'That day has already been posted. Choose another date.'
            : swapsWith
            ? `Saving swaps this question with the one on ${dayLabel(swapsWith)}.`
            : moving
              ? `Saving leaves ${dayLabel(row.day)} empty.`
              : 'Choosing a date or question that is already scheduled swaps the two days.'}
      </p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={button} disabled={!changed || blocked} onClick={() => onSave(row, { day, question_id: question, post_time: time, caption: row.caption })}>
          <Save className="w-4 h-4" /> Save changes
        </button>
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
        The calendar couldn’t be loaded. In Supabase, run these files from <code>supabase/migrations</code> in order, skipping any
        you have already run, and reload this page: <code>20261226090000_daily_schedule.sql</code>,{' '}
        <code>20261226120000_daily_schedule_options.sql</code>, <code>20261226150000_daily_schedule_caption.sql</code>. Days that are already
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
  const passedToday = !rows.some((r) => r.day === today) && (!from || from === today) && !isUpcoming(today, time, now);
  const due = rows.find((r) => r.day === dateKey(addDays(now, -1)));
  const dueQuestion = due && byId.get(due.question_id);
  const next = upcoming.find((r) => !r.posted_at && isUpcoming(r.day, r.post_time, now));
  const bulk = rows.filter((r) => isEditable(r, today) && r.day > today && r.day >= (bulkFrom || tomorrow));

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
    // The page may have been open for a while: today's post time could have passed since.
    if (plan[0].day === today && !isUpcoming(today, time, new Date())) {
      showMessage('error', 'That time has passed today. Choose a later time.');
      return;
    }
    const note = plan[0].day === today ? ' Today’s question goes on /daily straight away.' : '';
    if (!confirm(`Schedule ${plan.length} questions from ${dayLabel(plan[0].day)} to ${dayLabel(plan[plan.length - 1].day)}? Everyone gets the same question on those days.${note}`)) return;
    run(() => addDailySchedule(plan), `Scheduled ${plan.length} days.`);
  };

  /** What the admin should know before changing or deleting days people may have seen or Buffer may hold. */
  const warnings = (affected: DailyScheduleRow[], action: 'change' | 'delete') => [
    affected.some((r) => r.day === today) && 'Players may already have seen today’s question on /daily, so using it again on another day would repeat it.',
    affected.some((r) => mayBeInBuffer(r.day, r.post_time, new Date())) && `This post may already be in Buffer. If it is, ${action} it there too.`,
  ].filter(Boolean).join('\n\n');

  const save = (row: DailyScheduleRow, changed: ScheduledDay) => {
    const edit = editDay(rows, row, changed, new Date());
    if (edit.kind !== 'refused') {
      const days = edit.kind === 'save' ? edit.rows.map((r) => r.day) : [edit.from, edit.to];
      const warning = warnings(rows.filter((r) => days.includes(r.day)), 'change');
      if (warning && !confirm(`${warning}\n\nSave this change?`)) return;
    }
    if (edit.kind === 'refused') showMessage('error', edit.reason);
    else if (edit.kind === 'move') run(() => moveScheduleDay(edit.from, edit.to, edit.post_time), `Moved to ${dayLabel(edit.to)}.`);
    else run(() => saveScheduleDays(edit.rows), edit.rows.length > 1 ? 'Swapped the two days.' : 'Saved.');
  };

  const remove = (row: DailyScheduleRow) => {
    const warning = warnings([row], 'delete');
    if (!confirm(`Delete the post for ${dayLabel(row.day)} (${row.question_id})? The day becomes empty. The question stays in your bank and can be scheduled again.${warning ? `\n\n${warning}` : ''}`)) return;
    run(() => removeScheduleDays([row.day]), 'Deleted from the calendar.');
  };

  const removeBulk = () => {
    if (!confirm(`Delete ${bulk.length} scheduled posts, from ${dayLabel(bulk[0].day)} to ${dayLabel(bulk[bulk.length - 1].day)}? The questions stay in your bank and can be scheduled again.`)) return;
    run(() => removeScheduleDays(bulk.map((r) => r.day)), `Deleted ${bulk.length} scheduled posts.`);
  };

  return (
    <div className="bg-secondary text-[var(--text-primary)] rounded-xl p-6 border border-card space-y-5">
      <div className="space-y-1">
        <p className="font-bold">Daily calendar and LinkedIn posts</p>
        <p className="text-sm text-secondary">
          Everyone gets the scheduled question on /daily, and the post below uses the same one. With Buffer connected, each
          post is sent to Buffer up to 24 hours before its time, and Buffer publishes it on LinkedIn. After that, change or cancel it in Buffer
          too. To post one yourself, copy it and click Mark posted so it isn’t sent again.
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
              <input type="date" className={input} min={today} value={from} onChange={(e) => setFrom(e.target.value)} />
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
          <p className="text-xs text-secondary">
            {passedToday
              ? `${timeLabel(time)} has passed today, so this starts tomorrow. Choose a later time to include today.`
              : 'Uses the first free days from the start date. With no start date, it begins at the first free day, which can be today.'}
          </p>
          <button type="button" onClick={fill} className="flex items-center gap-2 px-4 py-2 rounded-lg bg-brand text-[var(--on-accent)] font-semibold">
            <CalendarPlus className="w-4 h-4" /> Fill calendar ({plan.length})
          </button>
        </div>
      )}

      {rows.some((r) => isEditable(r, today) && r.day > today) && (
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
                <Trash2 className="w-4 h-4" /> Delete {bulk.length} days
              </button>
            </div>
          </div>
        </details>
      )}

      {dueQuestion && !rows.some((r) => r.day === today) && (
        <div className="p-4 rounded-lg border border-card space-y-3">
          <p className="font-semibold text-sm">No post today, so answer yesterday’s in a comment ({dueQuestion.id})</p>
          <p className="text-sm whitespace-pre-wrap">{linkedInAnswer(dueQuestion)}</p>
          <button type="button" className={button} onClick={() => copy(linkedInAnswer(dueQuestion), 'Answer comment')}>
            <Copy className="w-4 h-4" /> Copy answer comment
          </button>
        </div>
      )}

      {shown.map((r) => {
        const q = byId.get(r.question_id);
        const draftKey = `${r.day} ${r.question_id}`;
        const saved = q ? r.caption ?? linkedInPost(q, r.day) : '';
        const text = drafts[draftKey] ?? saved;
        const before = rows.find((x) => x.day === dateKey(addDays(keyToDate(r.day), -1)));
        const beforeQuestion = before && byId.get(before.question_id);
        const clearDraft = () => setDrafts(({ [draftKey]: _done, ...rest }) => rest);
        const label = dayLabel(r.day);
        return (
          <div key={r.day} className="relative">
          <details open={r.day === today} className="p-4 rounded-lg border border-card">
            <summary className={`cursor-pointer text-sm min-h-[1.75rem] ${isEditable(r, today) ? 'pr-24 sm:pr-56' : ''}`}>
              <span className="font-semibold">{r.day === today ? `Today, ${label}` : label}</span> · {timeLabel(r.post_time)} · {r.question_id} ·{' '}
              {q ? q.topic : 'hidden or deleted'}
              {r.posted_at ? ' · Posted' : ''}
            </summary>
            <div className="mt-3 space-y-3">
              <DayOptions
                key={`${draftKey} ${r.post_time}`}
                row={r}
                bank={bank}
                rows={rows}
                today={today}
                onSave={save}
              />
              {q && (
                <>
                  {beforeQuestion && (
                    <div className="p-3 rounded-lg border border-card text-sm space-y-1">
                      <p className="text-xs text-secondary">Added at the top automatically:</p>
                      <p className="whitespace-pre-wrap">{yesterdaysAnswer(beforeQuestion)}</p>
                    </div>
                  )}
                  <textarea
                    aria-label={`LinkedIn post for ${label}`}
                    className={input}
                    rows={15}
                    value={text}
                    onChange={(e) => setDrafts({ ...drafts, [draftKey]: e.target.value })}
                  />
                  <p className="text-xs text-secondary">
                    {text !== saved ? 'You have unsaved changes. Save the text so Buffer gets your version.' : r.caption ? 'Using your own text.' : 'Using the standard text. Edit it and save to use your own.'}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      className={button}
                      disabled={text === saved || !text.trim()}
                      onClick={() => run(async () => {
                        const ok = await setScheduleCaption(r.day, text.trim());
                        if (ok) clearDraft();
                        return ok;
                      }, 'Text saved.')}
                    >
                      <Save className="w-4 h-4" /> Save text
                    </button>
                    {r.caption && (
                      <button
                        type="button"
                        className={button}
                        onClick={() => confirm('Replace your text with the standard text?') && run(async () => {
                          const ok = await setScheduleCaption(r.day, null);
                          if (ok) clearDraft();
                          return ok;
                        }, 'Back to the standard text.')}
                      >
                        <RotateCcw className="w-4 h-4" /> Use standard text
                      </button>
                    )}
                    <button type="button" className={button} onClick={() => copy(fullPost(q, r.day, text, beforeQuestion), 'Post')}>
                      <Copy className="w-4 h-4" /> Copy post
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
            </div>
          </details>
          {isEditable(r, today) && (
            <div className="absolute top-2.5 right-3 flex gap-2">
              <button
                type="button"
                className={button}
                aria-label={`Change date of ${label}`}
                onClick={(e) => {
                  const details = e.currentTarget.parentElement?.parentElement?.querySelector('details');
                  if (!details) return;
                  details.open = true;
                  details.querySelector<HTMLInputElement>('input[type="date"]')?.focus();
                }}
              >
                <CalendarDays className="w-4 h-4" /> <span className="hidden sm:inline">Change date</span>
              </button>
              <button type="button" className={`${button} text-red-600 dark:text-red-400`} aria-label={`Delete ${label}`} onClick={() => remove(r)}>
                <Trash2 className="w-4 h-4" /> <span className="hidden sm:inline">Delete</span>
              </button>
            </div>
          )}
          </div>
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

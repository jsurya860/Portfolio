import { useEffect, useState } from 'react';
import { CalendarPlus, Check, Copy, Linkedin } from 'lucide-react';
import { addDailySchedule, fetchDailySchedule, setSchedulePosted, type DailyScheduleRow } from '../lib/supabase';
import { addDays, dateKey, keyToDate, type DailyQuestion } from '../daily/daily';
import { linkedInAnswer, linkedInPost, planSchedule } from '../daily/linkedin';

const button = 'flex items-center gap-2 px-3 py-2 rounded-lg border border-card text-sm';
const LOW = 14;

/** Admin panel: the shared QA Daily calendar and the LinkedIn text for each day. */
export default function LinkedInQueue({ bank, showMessage, setSaving }: {
  /** Active questions only. */
  bank: DailyQuestion[];
  showMessage: (type: 'success' | 'error', text: string) => void;
  setSaving: (s: boolean) => void;
}) {
  const [rows, setRows] = useState<DailyScheduleRow[] | null | undefined>(undefined);
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  const load = async () => setRows(await fetchDailySchedule());
  useEffect(() => {
    load();
  }, []);

  if (rows === undefined) return <p className="font-mono text-sm animate-pulse">Loading calendar…</p>;
  if (rows === null) {
    return (
      <div className="p-4 rounded-lg border border-yellow-500/40 bg-yellow-500/10 text-sm text-[var(--text-primary)]">
        The <code>daily_schedule</code> table isn’t reachable. Apply <code>supabase/migrations/20261226090000_daily_schedule.sql</code> in
        Supabase. Until then each player gets their own question order, and there are no LinkedIn posts to copy.
      </div>
    );
  }

  const now = new Date();
  const today = dateKey(now);
  const yesterday = dateKey(addDays(now, -1));
  const lastShown = dateKey(addDays(now, 7));
  const byId = new Map(bank.map((q) => [q.id, q]));
  const upcoming = rows.filter((r) => r.day >= today);
  const shown = upcoming.filter((r) => r.day <= lastShown);
  const missing = upcoming.filter((r) => !byId.has(r.question_id));
  const plan = planSchedule(bank, rows, now);
  const due = rows.find((r) => r.day === yesterday);
  const dueQuestion = due && byId.get(due.question_id);

  const copy = async (text: string, what: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showMessage('success', `${what} copied.`);
    } catch {
      showMessage('error', 'Could not copy. Select the text and copy it by hand.');
    }
  };

  const fill = async () => {
    if (!confirm(`Schedule ${plan.length} questions, one a day from ${plan[0].day}? Everyone will get the same question on those days.`)) return;
    setSaving(true);
    const ok = await addDailySchedule(plan);
    setSaving(false);
    if (ok) showMessage('success', `Scheduled ${plan.length} days.`);
    else showMessage('error', 'Could not save the calendar. Nothing was scheduled.');
    load();
  };

  const mark = async (r: DailyScheduleRow) => {
    setSaving(true);
    const ok = await setSchedulePosted(r.day, !r.posted_at);
    setSaving(false);
    if (ok) load();
    else showMessage('error', 'Could not update the calendar.');
  };

  return (
    <div className="bg-secondary text-[var(--text-primary)] rounded-xl p-6 border border-card space-y-5">
      <div className="flex flex-wrap items-start gap-3">
        <div className="flex-1 min-w-[16rem] space-y-1">
          <p className="font-bold">Daily calendar and LinkedIn posts</p>
          <p className="text-sm text-secondary">
            Everyone gets the scheduled question on /daily, and the post below uses the same one. Copy it, then post or schedule it on LinkedIn
            yourself. No question is ever scheduled twice.
          </p>
        </div>
        {plan.length > 0 && (
          <button type="button" onClick={fill} className="flex items-center gap-2 px-4 py-2 rounded-lg bg-brand text-[var(--on-accent)] font-semibold">
            <CalendarPlus className="w-4 h-4" /> Fill calendar ({plan.length})
          </button>
        )}
      </div>

      {upcoming.length < LOW && (
        <p className="p-3 rounded-lg border border-yellow-500/40 bg-yellow-500/10 text-sm text-[var(--text-primary)]">
          {upcoming.length === 0 ? 'No days are scheduled.' : `Only ${upcoming.length} scheduled days are left.`}{' '}
          {plan.length > 0 ? 'Use Fill calendar to add the unused questions.' : 'Every question has been used. Add new questions, then fill the calendar.'}
        </p>
      )}
      {missing.length > 0 && (
        <p className="p-3 rounded-lg border border-yellow-500/40 bg-yellow-500/10 text-sm text-[var(--text-primary)]">
          Hidden or deleted questions are scheduled on {missing.map((r) => `${r.day} (${r.question_id})`).join(', ')}. Players get their own
          question on those days unless you show it again.
        </p>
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
        if (!q) return null;
        const text = drafts[r.day] ?? linkedInPost(q, r.day);
        const label = keyToDate(r.day).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' });
        return (
          <details key={r.day} open={r.day === today} className="p-4 rounded-lg border border-card">
            <summary className="cursor-pointer text-sm">
              <span className="font-semibold">{r.day === today ? `Today, ${label}` : label}</span> · {q.id} · {q.topic}
              {r.posted_at ? ' · Posted' : ''}
            </summary>
            <div className="mt-3 space-y-3">
              <textarea
                aria-label={`LinkedIn post for ${label}`}
                className="w-full bg-primary border border-[var(--border-color)] p-3 rounded-lg focus:border-brand outline-none text-sm"
                rows={14}
                value={text}
                onChange={(e) => setDrafts({ ...drafts, [r.day]: e.target.value })}
              />
              <p className="text-xs text-secondary">Edits here are kept until you leave this page.</p>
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
                <button type="button" className={button} onClick={() => mark(r)}>
                  <Check className="w-4 h-4" /> {r.posted_at ? 'Mark not posted' : 'Mark posted'}
                </button>
              </div>
            </div>
          </details>
        );
      })}
    </div>
  );
}

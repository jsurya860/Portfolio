import { addDays, dateKey, keyToDate, type DailyQuestion } from './daily';

/* Rules for editing the shared QA Daily calendar in the admin. */

export interface ScheduledDay {
  /** "YYYY-MM-DD" */
  day: string;
  question_id: string;
  /** "HH:MM", the admin's local time */
  post_time: string;
}

export const DEFAULT_TIME = '09:00';

/**
 * A day can change only while nobody can have seen it: after today, and not
 * already posted (LinkedIn's own scheduler lets the admin post ahead).
 */
export function isEditable(r: { day: string; posted_at: string | null }, today: string): boolean {
  return r.day > today && !r.posted_at;
}

/**
 * Gives unused questions, in bank order, to the first free days from `from`.
 * Never before tomorrow: today's question may already have been answered.
 */
export function planSchedule(
  bank: DailyQuestion[],
  existing: { day: string; question_id: string }[],
  today: Date,
  options: { from?: string; count?: number; time?: string } = {},
): ScheduledDay[] {
  const used = new Set(existing.map((r) => r.question_id));
  const taken = new Set(existing.map((r) => r.day));
  const tomorrow = dateKey(addDays(today, 1));
  let day = options.from && options.from > tomorrow ? options.from : tomorrow;
  const plan: ScheduledDay[] = [];
  for (const q of bank.filter((b) => !used.has(b.id)).slice(0, options.count)) {
    while (taken.has(day)) day = dateKey(addDays(keyToDate(day), 1));
    plan.push({ day, question_id: q.id, post_time: options.time ?? DEFAULT_TIME });
    taken.add(day);
  }
  return plan;
}

export type ScheduleEdit =
  | { kind: 'save'; rows: ScheduledDay[] }
  | { kind: 'move'; from: string; to: string; post_time: string }
  | { kind: 'refused'; reason: string };

/**
 * What to save when the admin changes a day's date, question or time.
 * Taking another day's date or question swaps the two, so no question is lost
 * or used twice. Change the date or the question, not both at once.
 */
export function editDay(
  rows: (ScheduledDay & { posted_at: string | null })[],
  row: ScheduledDay,
  next: ScheduledDay,
  today: string,
): ScheduleEdit {
  const moving = next.day !== row.day;
  if (moving) {
    if (next.day <= today) return { kind: 'refused', reason: 'Choose a date after today.' };
    const other = rows.find((r) => r.day === next.day);
    if (!other) return { kind: 'move', from: row.day, to: next.day, post_time: next.post_time };
    if (!isEditable(other, today)) return { kind: 'refused', reason: 'That day has already been posted.' };
    return {
      kind: 'save',
      rows: [
        { day: next.day, question_id: row.question_id, post_time: next.post_time },
        { day: row.day, question_id: other.question_id, post_time: row.post_time },
      ],
    };
  }
  const holder = next.question_id === row.question_id ? undefined : rows.find((r) => r.question_id === next.question_id);
  if (holder && !isEditable(holder, today)) return { kind: 'refused', reason: 'That question has already been used.' };
  const saved: ScheduledDay[] = [next];
  if (holder) saved.push({ day: holder.day, question_id: row.question_id, post_time: holder.post_time });
  return { kind: 'save', rows: saved };
}

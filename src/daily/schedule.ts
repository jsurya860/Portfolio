import { addDays, dateKey, keyToDate, type DailyQuestion } from './daily';

/* Rules for editing the shared QA Daily calendar in the admin. */

export interface ScheduledDay {
  /** "YYYY-MM-DD" */
  day: string;
  question_id: string;
  /** "HH:MM", the admin's local time */
  post_time: string;
  /** The admin's own LinkedIn text, or null for the standard text. Belongs to the question, so it moves with it. */
  caption: string | null;
}

export const DEFAULT_TIME = '09:00';

/** "HH:MM" in local time, comparable with post_time. */
export function timeKey(date: Date): string {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

/** Today can still be scheduled while the post time is ahead. */
export function isUpcoming(day: string, post_time: string, now: Date): boolean {
  const today = dateKey(now);
  return day > today || (day === today && post_time > timeKey(now));
}

/**
 * A day's question can change only while nobody can have seen it: after today, and not
 * already posted (LinkedIn's own scheduler lets the admin post ahead).
 */
export function isEditable(r: { day: string; posted_at: string | null }, today: string): boolean {
  return r.day > today && !r.posted_at;
}

/**
 * Gives unused questions, in bank order, to the first free days from `from`.
 * Starts today at the earliest, or tomorrow when the post time has passed.
 */
export function planSchedule(
  bank: DailyQuestion[],
  existing: { day: string; question_id: string }[],
  now: Date,
  options: { from?: string; count?: number; time?: string } = {},
): ScheduledDay[] {
  const used = new Set(existing.map((r) => r.question_id));
  const taken = new Set(existing.map((r) => r.day));
  const time = options.time ?? DEFAULT_TIME;
  const today = dateKey(now);
  const earliest = isUpcoming(today, time, now) ? today : dateKey(addDays(now, 1));
  let day = options.from && options.from > earliest ? options.from : earliest;
  const plan: ScheduledDay[] = [];
  for (const q of bank.filter((b) => !used.has(b.id)).slice(0, options.count)) {
    while (taken.has(day)) day = dateKey(addDays(keyToDate(day), 1));
    plan.push({ day, question_id: q.id, post_time: time, caption: null });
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
  now: Date,
): ScheduleEdit {
  const today = dateKey(now);
  const moving = next.day !== row.day;
  if (moving) {
    if (next.day < today) return { kind: 'refused', reason: 'That date has passed.' };
    if (!isUpcoming(next.day, next.post_time, now)) return { kind: 'refused', reason: 'That time has passed today. Choose a later time.' };
    const other = rows.find((r) => r.day === next.day);
    if (!other) return { kind: 'move', from: row.day, to: next.day, post_time: next.post_time };
    if (!isEditable(other, today)) {
      return { kind: 'refused', reason: other.day === today ? 'Today already has a question, and players may have seen it.' : 'That day has already been posted.' };
    }
    return {
      kind: 'save',
      rows: [
        { day: next.day, question_id: row.question_id, post_time: next.post_time, caption: row.caption },
        { day: row.day, question_id: other.question_id, post_time: row.post_time, caption: other.caption },
      ],
    };
  }
  if (next.post_time !== row.post_time && next.day === today && !isUpcoming(next.day, next.post_time, now)) {
    return { kind: 'refused', reason: 'That time has passed today. Choose a later time.' };
  }
  const holder = next.question_id === row.question_id ? undefined : rows.find((r) => r.question_id === next.question_id);
  if (holder && !isEditable(holder, today)) return { kind: 'refused', reason: 'That question has already been used.' };
  const caption = holder ? holder.caption : next.question_id === row.question_id ? row.caption : null;
  const saved: ScheduledDay[] = [{ ...next, caption }];
  if (holder) saved.push({ day: holder.day, question_id: row.question_id, post_time: holder.post_time, caption: row.caption });
  return { kind: 'save', rows: saved };
}

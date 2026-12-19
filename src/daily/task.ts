import { TASKS, type DailyTask, type TaskField } from './tasks';
import { dateKey, dayNumber } from './daily';

const STORE_KEY = 'qa-task-v1';

export interface TaskRecord {
  id: string;
  /** What the visitor entered, by field id. */
  inputs: Record<string, string>;
  /** Field ids answered correctly. */
  right: string[];
  /** All fields right on the first check. */
  correct: boolean;
}

/** Same task for everyone on a day; walks the bank in order (see tasks.ts). */
export function taskFor(date: Date): DailyTask {
  const n = TASKS.length;
  const i = (((dayNumber(date) - 1) % n) + n) % n;
  return TASKS[i];
}

const EPS = 1e-9;

function parseNumber(raw: string): number | null {
  const s = raw.trim().replace(/[%\s]|days?|hours?|rs\.?/gi, '').replace(/,/g, '');
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

export function parseNumbers(raw: string): number[] | null {
  const parts = raw.split(/[\s,;]+/).filter(Boolean);
  if (!parts.length) return null;
  const nums = parts.map(Number);
  if (nums.some((n) => !Number.isFinite(n))) return null;
  return [...new Set(nums)].sort((a, b) => a - b);
}

/** null = not a valid entry yet (empty or not a number). */
export function checkField(f: TaskField, raw: string): boolean | null {
  if (f.kind === 'choice') return raw === '' ? null : Number(raw) === f.answer;
  if (f.kind === 'number') {
    const n = parseNumber(raw);
    return n === null ? null : Math.abs(n - f.answer) < EPS;
  }
  const got = parseNumbers(raw);
  if (!got) return null;
  const want = [...f.answer].sort((a, b) => a - b);
  return got.length === want.length && got.every((v, i) => Math.abs(v - want[i]) < EPS);
}

export function answerText(f: TaskField): string {
  if (f.kind === 'choice') return f.options[f.answer];
  if (f.kind === 'number') return f.unit === '%' ? `${f.answer}%` : `${f.answer}${f.unit ? ` ${f.unit}` : ''}`;
  return [...f.answer].sort((a, b) => a - b).join(', ');
}

export function loadTaskAnswers(): Record<string, TaskRecord> {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    if (parsed && typeof parsed.answers === 'object') return parsed.answers;
  } catch {
    /* blocked or corrupt storage */
  }
  return {};
}

export function saveTaskAnswer(date: Date, record: TaskRecord): Record<string, TaskRecord> {
  const answers = { ...loadTaskAnswers(), [dateKey(date)]: record };
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify({ answers }));
  } catch {
    /* still works for this visit */
  }
  return answers;
}

export function taskShareText(task: DailyTask, right: number, total: number, streak: number): string {
  return [
    right === total
      ? `I solved today's Daily QA Task: ${task.title}.`
      : total === 1
        ? `I tried today's Daily QA Task: ${task.title}.`
        : `I got ${right} of ${total} on today's Daily QA Task: ${task.title}.`,
    streak > 1 ? `Streak: ${streak} days in a row.` : null,
    'One hands-on testing task a day:',
    'https://joshisurya.com.np/daily/task',
  ]
    .filter(Boolean)
    .join('\n');
}

export { TASKS };
export type { DailyTask, TaskField };

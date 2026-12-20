import { STARTER_QUESTIONS, type DailyQuestion } from './questions';

const STORE_KEY = 'qa-daily-v1';
const START_KEY = 'qa-daily-start-v1';

export interface AnswerRecord {
  id: string;
  choice: number;
  correct: boolean;
}

interface Store {
  answers: Record<string, AnswerRecord>; // keyed by date "YYYY-MM-DD"
}

const pad = (n: number) => String(n).padStart(2, '0');

export function dateKey(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

const KEY_RE = /^\d{4}-\d{2}-\d{2}$/;
let startCache: string | null = null;

/**
 * This visitor's Day 1, as "YYYY-MM-DD" in their local time. Set the first time
 * they open QA Daily and kept in this browser, so every visitor starts on Day 1
 * with the first question in the bank. A visitor who already has answers keeps
 * their earliest answered day as Day 1, so their history still lines up.
 */
export function startKey(today: Date = new Date()): string {
  if (startCache) return startCache;
  let start: string | null = null;
  try {
    const raw = localStorage.getItem(START_KEY);
    if (raw && KEY_RE.test(raw)) start = raw;
  } catch {
    /* storage blocked */
  }
  if (!start) {
    const earliest = Object.keys(read().answers).filter((k) => KEY_RE.test(k)).sort()[0];
    const todayKey = dateKey(today);
    start = earliest && earliest < todayKey ? earliest : todayKey;
    try {
      localStorage.setItem(START_KEY, start);
    } catch {
      /* storage blocked: Day 1 is today for this visit */
    }
  }
  startCache = start;
  return start;
}

function dayIndexOf(date: Date): number {
  const [y, m, d] = startKey().split('-').map(Number);
  const utc = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  return Math.round((utc - Date.UTC(y, m - 1, d)) / 86_400_000);
}

/** "Day N" for this visitor: 1 on the day they started. Never below 1. */
export function dayNumber(date: Date): number {
  return Math.max(1, dayIndexOf(date) + 1);
}

/**
 * This visitor's question for a given day: Day 1 is the first question in the
 * bank, and the bank is walked in order so no question repeats until all have
 * been used.
 */
export function questionFor(date: Date, bank: DailyQuestion[]): DailyQuestion {
  const n = bank.length;
  const i = ((Math.max(0, dayIndexOf(date)) % n) + n) % n;
  return bank[i];
}

export function addDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

function read(): Store {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Store;
      if (parsed && typeof parsed.answers === 'object') return parsed;
    }
  } catch {
    /* corrupt or blocked storage: start fresh */
  }
  return { answers: {} };
}

export function loadAnswers(): Record<string, AnswerRecord> {
  return read().answers;
}

export function saveAnswer(key: string, record: AnswerRecord): Record<string, AnswerRecord> {
  const store = read();
  if (!store.answers[key]) store.answers[key] = record; // first answer counts
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(store));
  } catch {
    /* storage full or blocked: keep it in memory only */
  }
  return store.answers;
}

const PRACTICE_KEY = 'qa-daily-practice-v1';

/** Latest practice attempt at a past day's question, keyed by date. Never affects the streak. */
export function loadPractice(): Record<string, AnswerRecord> {
  try {
    const raw = localStorage.getItem(PRACTICE_KEY);
    const parsed = raw ? (JSON.parse(raw) as Record<string, AnswerRecord>) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function savePractice(key: string, record: AnswerRecord): Record<string, AnswerRecord> {
  const all = { ...loadPractice(), [key]: record };
  try {
    localStorage.setItem(PRACTICE_KEY, JSON.stringify(all));
  } catch {
    /* storage blocked: keep it for this visit */
  }
  return all;
}

export interface Stats {
  streak: number;
  best: number;
  answered: number;
  correct: number;
}

/** Streak = consecutive days answered, ending today (or yesterday if today is still open). */
export function computeStats(answers: Record<string, { correct: boolean }>, today: Date): Stats {
  const keys = Object.keys(answers).sort();
  const correct = keys.filter((k) => answers[k].correct).length;

  let streak = 0;
  let cursor = answers[dateKey(today)] ? today : addDays(today, -1);
  while (answers[dateKey(cursor)]) {
    streak++;
    cursor = addDays(cursor, -1);
  }

  let best = 0;
  let run = 0;
  let prev: string | null = null;
  for (const k of keys) {
    if (prev && dateKey(addDays(new Date(`${prev}T12:00:00`), 1)) === k) run++;
    else run = 1;
    best = Math.max(best, run);
    prev = k;
  }

  return { streak, best: Math.max(best, streak), answered: keys.length, correct };
}

/**
 * Questions answered in total: on the day or later in practice. A question
 * counts as correct once you have got it right either way. Streaks still only
 * count answers given on the day (see computeStats).
 */
export function answeredTotals(
  answers: Record<string, AnswerRecord>,
  practiced: Record<string, AnswerRecord>,
): { answered: number; correct: number } {
  const keys = new Set([...Object.keys(answers), ...Object.keys(practiced)]);
  let correct = 0;
  for (const k of keys) if (answers[k]?.correct || practiced[k]?.correct) correct++;
  return { answered: keys.size, correct };
}

export function shareText(correct: boolean, streak: number): string {
  const lines = [
    correct ? `I answered today's QA Question of the Day correctly.` : `I missed today's QA Question of the Day.`,
    streak > 1 ? `Streak: ${streak} days in a row.` : null,
    'One ISTQB-style testing question a day:',
    'https://joshisurya.com.np/daily',
  ];
  return lines.filter(Boolean).join('\n');
}

export function msUntilTomorrow(now: Date): number {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return next.getTime() - now.getTime();
}

export { STARTER_QUESTIONS };
export type { DailyQuestion };

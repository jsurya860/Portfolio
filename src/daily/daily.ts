import { STARTER_QUESTIONS, type DailyQuestion } from './questions';

/*
 * QA Daily: one question a day, per visitor.
 *
 * Everything lives in this browser's localStorage under one key, so each
 * visitor (each browser) has their own Day 1, questions, answers and streak.
 * Nothing is shared between visitors and nothing is sent to a server.
 *
 * The question for each day is assigned once and stored. History therefore
 * never shifts when the question bank changes (questions added, hidden or
 * reordered in Supabase), and the streak, the stats, the 14-day dots and the
 * missed-questions list all read the same records.
 */

const STORE_KEY = 'qa-daily-v2';
// Version 1 keys, migrated once into version 2.
const V1_ANSWERS = 'qa-daily-v1';
const V1_PRACTICE = 'qa-daily-practice-v1';
const V1_START = 'qa-daily-start-v1';

export interface DayRecord {
  /** The question this visitor got on this day. */
  qid: string;
  /** Answer given on the day itself. Only these count for the streak. */
  choice?: number;
  correct?: boolean;
  at?: number;
}

export interface PracticeRecord {
  choice: number;
  correct: boolean;
  at: number;
}

export interface Store {
  v: 2;
  /** This visitor's Day 1, "YYYY-MM-DD" in local time. */
  start: string;
  days: Record<string, DayRecord>;
  /** Latest practice attempt at a past day's question. Never affects the streak. */
  practice: Record<string, PracticeRecord>;
}

const pad = (n: number) => String(n).padStart(2, '0');
const KEY_RE = /^\d{4}-\d{2}-\d{2}$/;

export function dateKey(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function keyToDate(key: string): Date {
  return new Date(`${key}T12:00:00`);
}

export function addDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

function daysBetween(a: string, b: string): number {
  const [y1, m1, d1] = a.split('-').map(Number);
  const [y2, m2, d2] = b.split('-').map(Number);
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86_400_000);
}

// ── Storage ──

function readJson<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

let memory: Store | null = null; // used when storage is blocked

function write(store: Store): Store {
  memory = store;
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(store));
  } catch {
    /* storage full or blocked: keep it for this visit */
  }
  return store;
}

function isStore(x: unknown): x is Store {
  const s = x as Store;
  return !!s && s.v === 2 && KEY_RE.test(s.start) && typeof s.days === 'object' && typeof s.practice === 'object';
}

/** Builds a version 2 store from the version 1 keys, keeping the question each answer was actually for. */
function migrateV1(): Store | null {
  type V1 = { id: string; choice: number; correct: boolean };
  const answers = readJson<{ answers?: Record<string, V1> }>(V1_ANSWERS)?.answers ?? {};
  const practice = readJson<Record<string, V1>>(V1_PRACTICE) ?? {};
  let start: string | null = null;
  try {
    const raw = localStorage.getItem(V1_START);
    if (raw && KEY_RE.test(raw)) start = raw;
  } catch {
    /* ignore */
  }
  const keys = [...Object.keys(answers), ...Object.keys(practice)].filter((k) => KEY_RE.test(k)).sort();
  if (!start && keys.length === 0) return null;
  if (keys[0] && (!start || keys[0] < start)) start = keys[0];

  const store: Store = { v: 2, start: start!, days: {}, practice: {} };
  for (const [k, a] of Object.entries(answers)) {
    if (KEY_RE.test(k) && a && typeof a.id === 'string') store.days[k] = { qid: a.id, choice: a.choice, correct: !!a.correct };
  }
  for (const [k, p] of Object.entries(practice)) {
    if (!KEY_RE.test(k) || !p || typeof p.id !== 'string') continue;
    if (!store.days[k]) store.days[k] = { qid: p.id };
    if (store.days[k].qid === p.id) store.practice[k] = { choice: p.choice, correct: !!p.correct, at: 0 };
  }
  return store;
}

/** This visitor's saved progress. Day 1 is set the first time they open QA Daily. */
export function loadStore(today: Date = new Date()): Store {
  const saved = readJson<unknown>(STORE_KEY);
  if (isStore(saved)) return saved;
  if (memory) return memory;
  const migrated = migrateV1();
  return write(migrated ?? { v: 2, start: dateKey(today), days: {}, practice: {} });
}

/**
 * Gives every day from Day 1 to today a question, in date order, and saves it.
 * Each new day takes the bank question this visitor has seen the fewest times
 * (so no repeats until the bank is used up), earliest in the bank first.
 * Already-assigned days never change, except an unanswered day whose question
 * has since been removed from the bank.
 * Call it only with the final bank (after useQuestionBank says ready).
 */
export function syncDays(bank: DailyQuestion[], today: Date = new Date()): Store {
  const store = loadStore(today);
  if (bank.length === 0) return store;
  const todayKey = dateKey(today);
  // Clock moved back before Day 1: today becomes Day 1.
  const start = todayKey < store.start ? todayKey : store.start;
  const days = { ...store.days };
  const inBank = new Set(bank.map((q) => q.id));

  const uses = new Map<string, number>(bank.map((q) => [q.id, 0]));
  for (const d of Object.values(days)) if (uses.has(d.qid)) uses.set(d.qid, uses.get(d.qid)! + 1);
  const next = () => {
    let best = bank[0].id;
    for (const q of bank) if (uses.get(q.id)! < uses.get(best)!) best = q.id;
    uses.set(best, uses.get(best)! + 1);
    return best;
  };

  let changed = start !== store.start;
  const total = daysBetween(start, todayKey);
  for (let i = 0; i <= total; i++) {
    const k = dateKey(addDays(keyToDate(start), i));
    const d = days[k];
    if (!d) {
      days[k] = { qid: next() };
      changed = true;
    } else if (d.choice === undefined && !store.practice[k] && !inBank.has(d.qid)) {
      days[k] = { qid: next() };
      changed = true;
    }
  }
  return changed ? write({ ...store, start, days }) : store;
}

/** Saves the on-the-day answer. Only today's question can be answered, and only once. */
export function answerDay(key: string, choice: number, correct: boolean): Store {
  const store = loadStore();
  const d = store.days[key];
  if (!d || d.choice !== undefined) return store;
  return write({ ...store, days: { ...store.days, [key]: { ...d, choice, correct, at: Date.now() } } });
}

/** Saves a practice attempt at a past day's question. */
export function practiseDay(key: string, choice: number, correct: boolean): Store {
  const store = loadStore();
  if (!store.days[key]) return store;
  return write({ ...store, practice: { ...store.practice, [key]: { choice, correct, at: Date.now() } } });
}

/** "Day N" for this visitor: 1 on their first day. */
export function dayNumber(store: Store, key: string): number {
  return Math.max(1, daysBetween(store.start, key) + 1);
}

export function questionOf(store: Store, key: string, bank: DailyQuestion[]): DailyQuestion | undefined {
  const id = store.days[key]?.qid;
  return id ? bank.find((q) => q.id === id) : undefined;
}

export const answeredOnDay = (d: DayRecord | undefined) => d?.choice !== undefined;

/** Right on the day, or later in practice. */
export function isCleared(store: Store, key: string): boolean {
  return !!store.days[key]?.correct || !!store.practice[key]?.correct;
}

export interface Stats {
  streak: number;
  best: number;
  /** Questions answered at least once, on the day or in practice. */
  answered: number;
  /** Of those, answered correctly at least once. */
  correct: number;
}

/** Streak = consecutive days answered on the day, ending today (or yesterday while today is still open). */
export function computeStats(store: Store, today: Date): Stats {
  const answered = (k: string) => answeredOnDay(store.days[k]);
  let streak = 0;
  let cursor = answered(dateKey(today)) ? today : addDays(today, -1);
  while (answered(dateKey(cursor))) {
    streak++;
    cursor = addDays(cursor, -1);
  }

  const onDay = Object.keys(store.days).filter(answered).sort();
  let best = 0;
  let run = 0;
  let prev: string | null = null;
  for (const k of onDay) {
    run = prev && daysBetween(prev, k) === 1 ? run + 1 : 1;
    best = Math.max(best, run);
    prev = k;
  }

  const touched = Object.keys(store.days).filter((k) => answered(k) || store.practice[k]);
  return {
    streak,
    best: Math.max(best, streak),
    answered: touched.length,
    correct: touched.filter((k) => isCleared(store, k)).length,
  };
}

/** True when today's question has been answered (used by the floating Daily button). */
export function answeredToday(now: Date = new Date()): boolean {
  // Read only: opening the homepage must not set this visitor's Day 1.
  const saved = readJson<unknown>(STORE_KEY);
  if (isStore(saved)) return answeredOnDay(saved.days[dateKey(now)]);
  return !!readJson<{ answers?: Record<string, unknown> }>(V1_ANSWERS)?.answers?.[dateKey(now)];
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

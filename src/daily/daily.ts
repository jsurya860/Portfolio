// Types only: the homepage uses this file, and the question bank is large.
import type { DailyQuestion } from './questions';

/*
 * QA Daily: one question a day, per player.
 *
 * Players verify their email first (the same account as Bug Hunt). Each
 * player's Day 1, questions, answers and streak are saved in their own row in
 * the database (daily_progress, readable only by them) and cached in this
 * browser under a key per player, so two people on one browser never see
 * each other's progress. A guest's progress is kept only in this browser and
 * moves to the account they sign in to. With nobody signed in and no guest
 * there is no progress at all.
 *
 * From the shared calendar (daily_schedule), everyone gets the same question on
 * a date. Dates it doesn't cover use each player's own order.
 *
 * The question for each day is assigned once and stored. History therefore
 * never shifts when the question bank changes (questions added, hidden or
 * reordered in Supabase), and the streak, the stats, the 14-day dots and the
 * missed-questions list all read the same records.
 */

/** Progress from before sign-in existed: moved into the first player who signs in on this browser. */
const LEGACY_KEY = 'qa-daily-v2';
const PREFIX = 'qa-daily-v2:';
/** The last player who used QA Daily here, so the homepage button can show "done today". */
const LAST_OWNER = 'qa-daily-owner';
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

/** The shared calendar: date key to question id. */
export type Schedule = Record<string, string>;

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
let owner: string | null = null;
let onWrite: ((s: Store) => void) | null = null;

/** The localStorage key of the current player's cache, or null when nobody is signed in. */
export function dailyStoreKey(): string | null {
  return owner ? PREFIX + owner : null;
}

/**
 * Whose progress QA Daily shows: a player's user id, 'guest', or null (nobody).
 */
export function setDailyOwner(id: string | null): void {
  if (id === owner) return;
  owner = id;
  memory = null;
  if (!id) return;
  try {
    localStorage.setItem(LAST_OWNER, id);
    // Progress saved here before sign-in belongs to the first player who signs in.
    const legacy = localStorage.getItem(LEGACY_KEY);
    if (!localStorage.getItem(PREFIX + id)) {
      if (legacy) localStorage.setItem(PREFIX + id, legacy);
      else {
        const v1 = migrateV1();
        if (v1) localStorage.setItem(PREFIX + id, JSON.stringify(v1));
      }
    }
    [LEGACY_KEY, V1_ANSWERS, V1_PRACTICE, V1_START].forEach((k) => localStorage.removeItem(k));
    if (id === 'guest') return;
    // So does a guest's progress, once they have answered something.
    const guest = readJson<unknown>(PREFIX + 'guest');
    if (isStore(guest) && (Object.values(guest.days).some(answeredOnDay) || Object.keys(guest.practice).length)) {
      const mine = readJson<unknown>(PREFIX + id);
      localStorage.setItem(PREFIX + id, JSON.stringify(isStore(mine) ? mergeStores(guest, mine) : guest));
    }
    localStorage.removeItem(PREFIX + 'guest');
  } catch {
    /* storage blocked */
  }
}

/** Called after every save, so the page can send the change to the database. */
export function setDailyWriteHook(fn: ((s: Store) => void) | null): void {
  onWrite = fn;
}

function write(store: Store, notify = true): Store {
  memory = store;
  const key = dailyStoreKey();
  if (key) {
    try {
      localStorage.setItem(key, JSON.stringify(store));
    } catch {
      /* storage full or blocked: keep it for this visit */
    }
  }
  if (notify) onWrite?.(store);
  return store;
}

/** Replaces the cache with a copy from the database (without sending it back). */
export function adoptStore(store: Store): Store {
  return write(store, false);
}

export function isStore(x: unknown): x is Store {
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

/** This player's saved progress. Day 1 is set the first time they open QA Daily. */
export function loadStore(today: Date = new Date()): Store {
  const key = dailyStoreKey();
  const saved = key ? readJson<unknown>(key) : null;
  if (isStore(saved)) return saved;
  if (memory) return memory;
  const fresh: Store = { v: 2, start: dateKey(today), days: {}, practice: {} };
  // Nobody signed in: an empty, unsaved store.
  return key ? write(fresh) : fresh;
}

/**
 * Combines two copies of the same player's progress (this browser and the
 * database): the earlier Day 1, every answered day (an on-the-day answer wins
 * over none), and the latest practice attempt per day. For an unanswered
 * day the database copy wins, so every device shows the same question.
 */
export function mergeStores(local: Store, server: Store): Store {
  const start = local.start < server.start ? local.start : server.start;
  const days: Record<string, DayRecord> = { ...local.days };
  for (const [k, sd] of Object.entries(server.days)) {
    const ld = days[k];
    if (!ld) days[k] = sd;
    else if (answeredOnDay(sd) && !answeredOnDay(ld)) days[k] = sd;
    else if (answeredOnDay(sd) && answeredOnDay(ld)) days[k] = (sd.at ?? 0) <= (ld.at ?? 0) ? sd : ld;
    else if (!answeredOnDay(ld)) days[k] = sd;
  }
  const practice: Record<string, PracticeRecord> = { ...local.practice };
  for (const [k, sp] of Object.entries(server.practice)) {
    const lp = practice[k];
    if (!lp || sp.at > lp.at) practice[k] = sp;
  }
  // Drop practice for a day whose question changed.
  for (const k of Object.keys(practice)) if (!days[k]) delete practice[k];
  return { v: 2, start, days, practice };
}

/**
 * Gives every day from Day 1 to today a question, in date order, and saves it.
 * A day in the shared calendar takes its scheduled question. Any other new day
 * takes the bank question this visitor has seen the fewest times
 * (so no repeats until the bank is used up), earliest in the bank first.
 * Already-assigned days never change, except an unanswered day whose question
 * has since been removed from the bank or differs from the calendar (the
 * calendar may not have loaded when the day was assigned).
 * Call it only with the final bank (after useQuestionBank says ready).
 */
export function syncDays(bank: DailyQuestion[], today: Date = new Date(), schedule: Schedule = {}): Store {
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
    if (d && (d.choice !== undefined || store.practice[k])) continue;
    const planned = inBank.has(schedule[k]) ? schedule[k] : undefined;
    if (d && inBank.has(d.qid) && (!planned || planned === d.qid)) continue;
    if (d && uses.has(d.qid)) uses.set(d.qid, uses.get(d.qid)! - 1);
    if (planned) uses.set(planned, uses.get(planned)! + 1);
    days[k] = { qid: planned ?? next() };
    changed = true;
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

/**
 * Read-only summary for the homepage: has this player answered today, and
 * their streak. Uses the browser copy only, and never creates a store.
 */
export function dailySummary(userId: string, now: Date = new Date()): { today: boolean; streak: number } | null {
  const saved = readJson<unknown>(PREFIX + userId);
  if (!isStore(saved)) return null;
  return { today: answeredOnDay(saved.days[dateKey(now)]), streak: computeStats(saved, now).streak };
}

/** True when today's question has been answered (used by the floating Daily button). */
export function answeredToday(now: Date = new Date()): boolean {
  // Read only: opening the homepage must not set anyone's Day 1.
  let last: string | null = null;
  try {
    last = localStorage.getItem(LAST_OWNER);
  } catch {
    return false;
  }
  const saved = last ? readJson<unknown>(PREFIX + last) : null;
  return isStore(saved) && answeredOnDay(saved.days[dateKey(now)]);
}

export function shareText(correct: boolean, streak: number): string {
  const lines = [
    correct ? `I answered today's QA Daily question correctly.` : `I missed today's QA Daily question.`,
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

export type { DailyQuestion };

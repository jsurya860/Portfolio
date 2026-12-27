/**
 * This browser's copy of a learner's mock exam attempts and results.
 *
 * The database is the source of truth for a signed-in learner (lib/examApi.ts);
 * this copy is kept per learner, so the pages show at once and work offline.
 * A guest's exams are kept only here, under the keys from before accounts
 * existed, and move to the account they sign in to.
 *
 * Kept apart from exam.ts so the homepage can read the last result without
 * loading the question banks.
 *
 * Version 2 stores each answer as a list, for "Select TWO" questions. Version 1
 * data is converted the first time it is read; the old keys are left alone.
 */
import type { Chapter } from './types';

export interface ExamSession {
  paperId: string;
  seed: string;
  /** Ids drawn for this attempt; missing on attempts saved before papers had fixed lists. */
  questions?: string[];
  /** Revision of the paper when the attempt started; missing means 1. */
  rev?: number;
  startedAt: number;
  /** 0 when untimed. */
  durationMs: number;
  /** Chosen option indexes by question id. */
  answers: Record<string, number[]>;
  /** Milliseconds spent by question id. */
  spent?: Record<string, number>;
  flags: string[];
  submittedAt?: number;
}

export interface ChapterScore {
  chapter: Chapter;
  correct: number;
  total: number;
}

export interface QuestionResult {
  id: string;
  ok: boolean;
  seconds: number;
}

export interface ExamResult {
  paperId: string;
  title: string;
  at: number;
  score: number;
  total: number;
  passed: boolean;
  timeMs: number;
  byChapter: ChapterScore[];
  /** When the attempt started, which identifies it. Missing on results saved before accounts existed. */
  startedAt?: number;
  /** Paper revision; missing on older results, which are revision 1. */
  rev?: number;
  /** Missing on results saved before version 2. */
  items?: QuestionResult[];
}

/** The current attempt and when it last changed, so the newer copy wins. */
export interface SavedAttempt {
  session: ExamSession | null;
  savedAt: number;
}

export const GUEST = 'guest';
const HISTORY_MAX = 200;

// Per learner: the user id is added at the end.
const ATTEMPT_PREFIX = 'qa-exam-attempt-v1:';
const RESULTS_PREFIX = 'qa-exam-results-v1:';

// Before accounts existed, and for guests.
const SESSION_KEY = 'qa-exam-session-v2';
const HISTORY_KEY = 'qa-exam-history-v2';
/** First attempt at each paper, kept because the history was cut at 50. Only read now. */
const FIRST_KEY = 'qa-exam-first-v1';
const OLD_SESSION_KEY = 'qa-exam-session-v1';
const OLD_HISTORY_KEY = 'qa-exam-history-v1';

/** The stored value, or undefined when nothing readable is stored. A stored null counts as a value. */
function read<T>(key: string): T | null | undefined {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? undefined : (JSON.parse(raw) as T);
  } catch {
    return undefined;
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage full or blocked: the exam still works for this visit */
  }
}

type OldSession = Omit<ExamSession, 'answers'> & { answers: Record<string, number> };

function readGuestSession(): ExamSession | null {
  const s = read<ExamSession>(SESSION_KEY);
  if (s !== undefined) return s;
  const old = read<OldSession>(OLD_SESSION_KEY);
  if (!old) return null;
  const next: ExamSession = {
    ...old,
    answers: Object.fromEntries(Object.entries(old.answers).map(([id, i]) => [id, [i]])),
  };
  write(SESSION_KEY, next);
  return next;
}

function readGuestHistory(): ExamResult[] {
  const h = read<ExamResult[]>(HISTORY_KEY);
  if (h !== undefined) return Array.isArray(h) ? h : [];
  const old = read<ExamResult[]>(OLD_HISTORY_KEY);
  if (!Array.isArray(old)) return [];
  write(HISTORY_KEY, old);
  return old;
}

// ── Whose exams these are ───────────────────────────────────────

let owner: string | null = null;

/**
 * Whose exams the pages show: a user id, GUEST, or null (nobody).
 * A guest's exams, and any from before accounts existed, move to the learner who signs in.
 */
export function setExamOwner(id: string | null): void {
  owner = id;
  if (!id || id === GUEST || !hasUnclaimedExams()) return;
  const firsts = Object.values(read<Record<string, ExamResult>>(FIRST_KEY) ?? {});
  write(RESULTS_PREFIX + id, mergeResults(loadHistory(), [...readGuestHistory(), ...firsts]));
  const session = readGuestSession();
  const savedAt = session ? session.submittedAt ?? session.startedAt : 0;
  if (session && savedAt > (loadAttempt()?.savedAt ?? 0)) write(ATTEMPT_PREFIX + id, { session, savedAt });
  // Emptied, not removed: a missing key would bring the version 1 data back.
  write(HISTORY_KEY, []);
  write(SESSION_KEY, null);
  write(FIRST_KEY, {});
}

/** Exams saved in this browser that belong to no account. */
export function hasUnclaimedExams(): boolean {
  return readGuestHistory().length > 0 || readGuestSession() !== null;
}

/** The start time identifies an attempt, on every device. */
export function resultStart(r: ExamResult): number {
  return r.startedAt ?? r.at - r.timeMs;
}

/** Both lists, newest first. An attempt in both is taken from the first. */
function mergeResults(a: ExamResult[], b: ExamResult[]): ExamResult[] {
  const byStart = new Map([...b, ...a].map((r) => [resultStart(r), r]));
  return [...byStart.values()].sort((x, y) => y.at - x.at).slice(0, HISTORY_MAX);
}

/**
 * Merges the database copy into this browser's. Returns what the database is
 * missing: results it doesn't have, and the attempt if this browser's is newer.
 */
export function adoptServerExam(server: { results: ExamResult[]; attempt: SavedAttempt | null }): {
  results: ExamResult[];
  attempt: SavedAttempt | null;
} {
  const local = loadHistory();
  const known = new Set(server.results.map(resultStart));
  if (owner && owner !== GUEST) write(RESULTS_PREFIX + owner, mergeResults(local, server.results));

  const mine = loadAttempt();
  const newer = mine && (!server.attempt || mine.savedAt > server.attempt.savedAt) ? mine : null;
  if (!newer && server.attempt && owner && owner !== GUEST) write(ATTEMPT_PREFIX + owner, server.attempt);
  return { results: local.filter((r) => !known.has(resultStart(r))), attempt: newer };
}

// ── The current attempt ─────────────────────────────────────────

/** True for something shaped like an attempt, e.g. one read from the database. */
export function isSession(v: unknown): v is ExamSession {
  const s = v as ExamSession | null;
  return (
    !!s && typeof s === 'object' && typeof s.paperId === 'string' && typeof s.seed === 'string' &&
    typeof s.startedAt === 'number' && typeof s.durationMs === 'number' &&
    !!s.answers && typeof s.answers === 'object' && Array.isArray(s.flags)
  );
}

/** A signed-in learner's attempt with its time, or null when they have never had one here. */
export function loadAttempt(): SavedAttempt | null {
  return owner && owner !== GUEST ? read<SavedAttempt>(ATTEMPT_PREFIX + owner) ?? null : null;
}

function readSession(): ExamSession | null {
  if (!owner) return null;
  return owner === GUEST ? readGuestSession() : loadAttempt()?.session ?? null;
}

export function loadSession(paperId: string): ExamSession | null {
  const s = readSession();
  return s && s.paperId === paperId ? s : null;
}

/** Any unfinished attempt, whichever paper it belongs to. */
export function currentSession(): ExamSession | null {
  const s = readSession();
  return s && !s.submittedAt ? s : null;
}

export function saveSession(s: ExamSession | null) {
  if (!owner) return;
  // An empty session is stored as null, not removed: a missing key would bring an older attempt back.
  if (owner === GUEST) write(SESSION_KEY, s);
  else write(ATTEMPT_PREFIX + owner, { session: s, savedAt: Date.now() } satisfies SavedAttempt);
}

export function clearSession() {
  saveSession(null);
}

// ── Results ─────────────────────────────────────────────────────

/** Submitted attempts, newest first. */
export function loadHistory(of: string | null = owner): ExamResult[] {
  if (!of) return [];
  if (of === GUEST) return readGuestHistory();
  const saved = read<ExamResult[]>(RESULTS_PREFIX + of);
  return Array.isArray(saved) ? saved : [];
}

export function saveResult(r: ExamResult) {
  if (!owner) return;
  // The first submission of an attempt counts, if it was open in two tabs.
  write(owner === GUEST ? HISTORY_KEY : RESULTS_PREFIX + owner, mergeResults(loadHistory(), [r]));
}

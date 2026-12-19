/**
 * Mock exam engine for the ISTQB CTFL v4.0-style papers on /exam.
 *
 * The pool is the Foundation-level part of the daily starter bank plus the
 * exam banks. Papers 1–3 are fixed (same questions for everyone, so scores can
 * be compared); "random" draws a new paper each time. Every paper follows the
 * real exam's chapter weighting. Each attempt shuffles the question order and
 * the options with a seeded generator, so the order stays the same on a reload.
 */
import { STARTER_QUESTIONS } from '../daily/questions';
import { BANK_A } from './bank-a';
import { BANK_B } from './bank-b';
import type { Chapter, ExamQuestion } from './types';

export type { Chapter, ExamQuestion };

export const EXAM = {
  questions: 40,
  minutes: 60,
  /** +25% for candidates not taking the exam in their native language. */
  extendedMinutes: 75,
  passMark: 26,
} as const;

export const CHAPTERS: { n: Chapter; title: string; short: string; weight: number }[] = [
  { n: 1, title: 'Fundamentals of Testing', short: 'Fundamentals', weight: 8 },
  { n: 2, title: 'Testing Throughout the SDLC', short: 'SDLC', weight: 6 },
  { n: 3, title: 'Static Testing', short: 'Static testing', weight: 4 },
  { n: 4, title: 'Test Analysis and Design', short: 'Test techniques', weight: 11 },
  { n: 5, title: 'Managing the Test Activities', short: 'Test management', weight: 9 },
  { n: 6, title: 'Test Tools', short: 'Tools', weight: 2 },
];

export const FIXED_PAPERS = ['paper-1', 'paper-2', 'paper-3'] as const;

// Daily questions outside the CTFL syllabus (API, security, smoke testing) stay out of the exam.
const DAILY_CHAPTER: Record<string, Chapter> = {
  Fundamentals: 1,
  SDLC: 2,
  'Static testing': 3,
  'Test techniques': 4,
  'Test management': 5,
  Tools: 6,
};
const DAILY_EXCLUDED = new Set(['q059']);

function fromDaily(): ExamQuestion[] {
  const out: ExamQuestion[] = [];
  for (const q of STARTER_QUESTIONS) {
    const chapter = DAILY_CHAPTER[q.topic];
    if (!chapter || DAILY_EXCLUDED.has(q.id) || q.options.length !== 4) continue;
    out.push({
      id: q.id,
      chapter,
      k_level: q.k_level,
      question: q.question,
      options: q.options as ExamQuestion['options'],
      answer: q.answer as ExamQuestion['answer'],
      explanation: q.explanation,
    });
  }
  return out;
}

export const POOL: ExamQuestion[] = [...fromDaily(), ...BANK_A, ...BANK_B];

export function chapterPool(ch: Chapter): ExamQuestion[] {
  return POOL.filter((q) => q.chapter === ch);
}

// ── Seeded randomness ───────────────────────────────────────────

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(items: readonly T[], seed: string): T[] {
  const out = [...items];
  const r = rng(hash(seed));
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Question with its options in the order shown in this paper. */
function withShuffledOptions(q: ExamQuestion, seed: string): ExamQuestion {
  const order = shuffle([0, 1, 2, 3], `${seed}:${q.id}`);
  return {
    ...q,
    options: order.map((i) => q.options[i]) as ExamQuestion['options'],
    answer: order.indexOf(q.answer) as ExamQuestion['answer'],
  };
}

// ── Papers ──────────────────────────────────────────────────────

export type PaperKind = 'fixed' | 'random' | 'chapter';

export interface PaperInfo {
  id: string;
  kind: PaperKind;
  title: string;
  timed: boolean;
  chapter?: Chapter;
}

export function paperInfo(id: string): PaperInfo | null {
  const fixed = FIXED_PAPERS.indexOf(id as (typeof FIXED_PAPERS)[number]);
  if (fixed >= 0) return { id, kind: 'fixed', title: `Mock exam ${fixed + 1}`, timed: true };
  if (id === 'random') return { id, kind: 'random', title: 'Random mock exam', timed: true };
  const m = /^chapter-([1-6])$/.exec(id);
  if (m) {
    const n = Number(m[1]) as Chapter;
    return { id, kind: 'chapter', title: `Chapter ${n}: ${CHAPTERS[n - 1].title}`, timed: false, chapter: n };
  }
  return null;
}

/** Fixed papers take disjoint slices of each chapter's pool; with more questions than needed the slices simply move on. */
function fixedPaper(index: number): ExamQuestion[] {
  const out: ExamQuestion[] = [];
  for (const c of CHAPTERS) {
    const pool = shuffle(chapterPool(c.n), `pool-${c.n}`);
    for (let i = 0; i < c.weight; i++) out.push(pool[(index * c.weight + i) % pool.length]);
  }
  return out;
}

function randomPaper(seed: string): ExamQuestion[] {
  return CHAPTERS.flatMap((c) => shuffle(chapterPool(c.n), `${seed}-${c.n}`).slice(0, c.weight));
}

/** Builds the questions for a paper; the seed fixes the draw and option order. */
export function buildPaper(info: PaperInfo, seed: string): ExamQuestion[] {
  let qs: ExamQuestion[];
  if (info.kind === 'fixed') qs = fixedPaper(FIXED_PAPERS.indexOf(info.id as (typeof FIXED_PAPERS)[number]));
  else if (info.kind === 'random') qs = randomPaper(seed);
  else qs = chapterPool(info.chapter!);
  // Every attempt gets its own question order and option order; the seed keeps them stable across a reload.
  return shuffle(qs, `${info.id}:${seed}:order`).map((q) => withShuffledOptions(q, `${info.id}:${seed}`));
}

// ── Session (survives a reload) and history ────────────────────

export interface ExamSession {
  paperId: string;
  seed: string;
  startedAt: number;
  /** 0 when untimed. */
  durationMs: number;
  answers: Record<string, number>;
  flags: string[];
  submittedAt?: number;
}

export interface ChapterScore {
  chapter: Chapter;
  correct: number;
  total: number;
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
}

const SESSION_KEY = 'qa-exam-session-v1';
const HISTORY_KEY = 'qa-exam-history-v1';

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage full or blocked: the exam still works for this visit */
  }
}

export function loadSession(paperId: string): ExamSession | null {
  const s = read<ExamSession | null>(SESSION_KEY, null);
  return s && s.paperId === paperId ? s : null;
}

/** Any unfinished attempt, whichever paper it belongs to. */
export function currentSession(): ExamSession | null {
  const s = read<ExamSession | null>(SESSION_KEY, null);
  return s && !s.submittedAt ? s : null;
}

export function saveSession(s: ExamSession) {
  write(SESSION_KEY, s);
}

export function clearSession() {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    /* ignore */
  }
}

export function loadHistory(): ExamResult[] {
  return read<ExamResult[]>(HISTORY_KEY, []);
}

export function saveResult(r: ExamResult) {
  write(HISTORY_KEY, [r, ...loadHistory()].slice(0, 50));
}

/** Pass mark scales with paper length: 65%, as in the real exam. */
export function passMarkFor(total: number): number {
  return Math.ceil(total * (EXAM.passMark / EXAM.questions));
}

export function score(questions: ExamQuestion[], answers: Record<string, number>, info: PaperInfo, timeMs: number): ExamResult {
  const byChapter = CHAPTERS.map((c) => {
    const qs = questions.filter((q) => q.chapter === c.n);
    return { chapter: c.n, total: qs.length, correct: qs.filter((q) => answers[q.id] === q.answer).length };
  }).filter((c) => c.total > 0);
  const correct = byChapter.reduce((n, c) => n + c.correct, 0);
  return {
    paperId: info.id,
    title: info.title,
    at: Date.now(),
    score: correct,
    total: questions.length,
    passed: correct >= passMarkFor(questions.length),
    timeMs,
    byChapter,
  };
}

export function formatClock(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(s / 60);
  return `${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

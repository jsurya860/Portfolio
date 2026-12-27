/**
 * Mock exam engine for the ISTQB CTFL v4.0-style papers on /exam.
 *
 * The pool is the Foundation-level part of the daily starter bank plus the
 * exam banks. Papers 1–3 are fixed lists in papers.ts (same questions for
 * everyone, so scores can be compared); "random" draws a new paper each time.
 * Every paper follows the real exam's chapter weighting. Each attempt shuffles
 * the question order and the options with a seeded generator, so the order
 * stays the same on a reload.
 */
import { STARTER_QUESTIONS } from '../daily/questions';
import { BANK_A } from './bank-a';
import { BANK_B } from './bank-b';
import { BANK_C } from './bank-c';
import { BANK_G } from './bank-g';
import { DAILY_META } from './daily-meta';
import { LEGACY_POOL, PAPERS } from './papers';
import type { ExamResult } from './storage';
import type { Chapter, Difficulty, ExamQuestion } from './types';

export type { Chapter, Difficulty, ExamQuestion };
export * from './storage';

export const EXAM = {
  questions: 40,
  minutes: 60,
  /** +25% for candidates not taking the exam in their native language. */
  extendedMinutes: 75,
  passMark: 26,
  /** Suggested score on unseen papers before booking the real exam: our advice, not an ISTQB rule. */
  bookingScore: 32,
} as const;

export const CHAPTERS: { n: Chapter; title: string; short: string; weight: number }[] = [
  { n: 1, title: 'Fundamentals of Testing', short: 'Fundamentals', weight: 8 },
  { n: 2, title: 'Testing Throughout the SDLC', short: 'SDLC', weight: 6 },
  { n: 3, title: 'Static Testing', short: 'Static testing', weight: 4 },
  { n: 4, title: 'Test Analysis and Design', short: 'Test techniques', weight: 11 },
  { n: 5, title: 'Managing the Test Activities', short: 'Test management', weight: 9 },
  { n: 6, title: 'Test Tools', short: 'Tools', weight: 2 },
];

export const LEVELS: { n: Difficulty; name: string; about: string }[] = [
  { n: 1, name: 'Foundation', about: 'Direct questions with one idea each. Start here if a topic is new to you.' },
  { n: 2, name: 'Exam level', about: 'Short scenarios, with options that are closer together.' },
  { n: 3, name: 'Challenge', about: 'Several steps, or options that look right until you read them closely.' },
];

/** Most questions in one mixed practice, so that it fits in a short sitting. */
export const MIXED_SIZE = 20;

export const FIXED_PAPERS: readonly string[] = PAPERS.map((p) => p.id);

function fromDaily(): ExamQuestion[] {
  return STARTER_QUESTIONS.flatMap((q) => {
    const meta = DAILY_META[q.id];
    if (!meta) return [];
    return {
      ...meta,
      id: q.id,
      chapter: Number(meta.lo[0]) as Chapter,
      k_level: q.k_level,
      question: q.question,
      options: q.options,
      answer: [q.answer],
      explanation: q.explanation,
    };
  });
}

export const POOL: ExamQuestion[] = [...fromDaily(), ...BANK_A, ...BANK_B, ...BANK_C, ...BANK_G];

const BY_ID = new Map(POOL.map((q) => [q.id, q]));

export function chapterPool(ch: Chapter): ExamQuestion[] {
  return practicePool(ch);
}

/** Questions for untimed practice: one chapter or all of them, at one difficulty or all. */
export function practicePool(chapter?: Chapter, level?: Difficulty): ExamQuestion[] {
  return POOL.filter((q) => (!chapter || q.chapter === chapter) && (!level || q.difficulty === level));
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
  const order = shuffle(q.options.map((_, i) => i), `${seed}:${q.id}`);
  return {
    ...q,
    options: order.map((i) => q.options[i]),
    answer: q.answer.map((i) => order.indexOf(i)).sort((a, b) => a - b),
    optionNotes: q.optionNotes && order.map((i) => q.optionNotes![i]),
  };
}

// ── Papers ──────────────────────────────────────────────────────

export type PaperKind = 'fixed' | 'random' | 'chapter' | 'practice' | 'level';

export interface PaperInfo {
  id: string;
  kind: PaperKind;
  title: string;
  timed: boolean;
  chapter?: Chapter;
  /** Practice at one difficulty only; missing means all of them. */
  level?: Difficulty;
  /** For a mock exam at one level: 1–3, or missing for the random one. */
  mock?: number;
}

/** Permanent, like all paper ids: 'paper-1-level-3', 'random-level-3'. */
export function levelPaperId(id: string, level: Difficulty): string {
  return `${id}-level-${level}`;
}

/** Permanent, like all paper ids: 'chapter-4', 'chapter-4-level-2', 'practice', 'practice-level-2'. */
export function practiceId(chapter?: Chapter, level?: Difficulty): string {
  return `${chapter ? `chapter-${chapter}` : 'practice'}${level ? `-level-${level}` : ''}`;
}

export function paperInfo(id: string): PaperInfo | null {
  const fixed = FIXED_PAPERS.indexOf(id);
  if (fixed >= 0) return { id, kind: 'fixed', title: `Mock exam ${fixed + 1}`, timed: true };
  if (id === 'random') return { id, kind: 'random', title: 'Random mock exam', timed: true };
  const mock = /^(?:paper-([1-3])|random)-level-([1-3])$/.exec(id);
  if (mock) {
    const level = Number(mock[2]) as Difficulty;
    const n = mock[1] ? Number(mock[1]) : undefined;
    return { id, kind: 'level', title: `${n ? `Mock exam ${n}` : 'Random mock exam'} (${LEVELS[level - 1].name})`, timed: true, level, mock: n };
  }
  const m = /^(?:chapter-([1-6])|practice)(?:-level-([1-3]))?$/.exec(id);
  if (!m) return null;
  const chapter = m[1] ? (Number(m[1]) as Chapter) : undefined;
  const level = m[2] ? (Number(m[2]) as Difficulty) : undefined;
  if (practicePool(chapter, level).length === 0) return null;
  const name = chapter ? `Chapter ${chapter}: ${CHAPTERS[chapter - 1].title}` : 'Mixed practice';
  return {
    id,
    kind: chapter ? 'chapter' : 'practice',
    title: level ? `${name} (${LEVELS[level - 1].name})` : name,
    timed: false,
    chapter,
    level,
  };
}

/** Revision of a fixed paper's question list. Results saved before revisions existed are revision 1. */
export function paperRev(id: string): number {
  // Papers at one level change whenever questions are added, so the size of the pool is their revision.
  if (paperInfo(id)?.kind === 'level') return POOL.length;
  return PAPERS.find((p) => p.id === id)?.rev ?? 1;
}

function randomDraw(pool: ExamQuestion[], seed: string): ExamQuestion[] {
  return CHAPTERS.flatMap((c) => shuffle(pool.filter((q) => q.chapter === c.n), `${seed}-${c.n}`).slice(0, c.weight));
}

/**
 * A full paper at one level, with the real chapter weighting. A chapter with too
 * few questions at that level is filled from the nearest level, the easier one first.
 * Mock exams 1–3 start at different places in the same order, to share as few questions as possible.
 */
function levelDraw(level: Difficulty, seed: string, mock?: number): ExamQuestion[] {
  const nearest = LEVELS.map((l) => l.n).sort((a, b) => Math.abs(a - level) - Math.abs(b - level) || a - b);
  return CHAPTERS.flatMap((c) => {
    const picked: ExamQuestion[] = [];
    for (const l of nearest) {
      const pool = shuffle(practicePool(c.n, l), `${mock ? 'level' : seed}-${c.n}-${l}`);
      const from = mock ? ((mock - 1) * c.weight) % (pool.length || 1) : 0;
      picked.push(...[...pool.slice(from), ...pool.slice(0, from)].slice(0, c.weight - picked.length));
    }
    return picked;
  });
}

/** How many questions of each level a paper at this level has, its own level first. */
export function levelMix(level: Difficulty): { name: string; count: number }[] {
  const qs = levelDraw(level, 'mix');
  return LEVELS.map((l) => ({ n: l.n, name: l.name, count: qs.filter((q) => q.difficulty === l.n).length }))
    .filter((m) => m.count > 0)
    .sort((a, b) => Math.abs(a.n - level) - Math.abs(b.n - level));
}

/** True while a level has only enough questions for one paper, so that all its mock exams are the same. */
export function hasOnePaper(level: Difficulty): boolean {
  return CHAPTERS.every((c) => practicePool(c.n, level).length === c.weight);
}

/** Question ids for a new attempt. Saved with the attempt, so later changes to the banks or papers cannot alter it. */
export function drawPaper(info: PaperInfo, seed: string): string[] {
  if (info.kind === 'fixed') return [...PAPERS.find((p) => p.id === info.id)!.questions];
  if (info.kind === 'random') return randomDraw(POOL, seed).map((q) => q.id);
  if (info.kind === 'level') return levelDraw(info.level!, seed, info.mock).map((q) => q.id);
  const ids = practicePool(info.chapter, info.level).map((q) => q.id);
  return info.kind === 'practice' ? shuffle(ids, `${seed}-mixed`).slice(0, MIXED_SIZE) : ids;
}

/** Question ids for an attempt saved without its list: the original draw, from the original pool. */
function legacyDraw(info: PaperInfo, seed: string): string[] {
  const pool = LEGACY_POOL.flatMap((id) => BY_ID.get(id) ?? []);
  let qs: ExamQuestion[];
  if (info.kind === 'random') qs = randomDraw(pool, seed);
  else if (info.kind === 'chapter') qs = pool.filter((q) => q.chapter === info.chapter);
  else {
    const index = FIXED_PAPERS.indexOf(info.id);
    qs = CHAPTERS.flatMap((c) =>
      shuffle(pool.filter((q) => q.chapter === c.n), `pool-${c.n}`).slice(index * c.weight, (index + 1) * c.weight),
    );
  }
  return qs.map((q) => q.id);
}

/** Builds the questions of an attempt; the seed fixes the question and option order. */
export function buildPaper(info: PaperInfo, seed: string, ids: readonly string[] = legacyDraw(info, seed)): ExamQuestion[] {
  const qs = ids.flatMap((id) => BY_ID.get(id) ?? []);
  // Every attempt gets its own question order and option order; the seed keeps them stable across a reload.
  return shuffle(qs, `${info.id}:${seed}:order`).map((q) => withShuffledOptions(q, `${info.id}:${seed}`));
}

// ── Scoring ─────────────────────────────────────────────────────

/** A "Select TWO" question counts as answered only once both options are chosen. */
export function isAnswered(q: ExamQuestion, picked: readonly number[] | undefined): boolean {
  return picked?.length === q.answer.length;
}

/** The mark needs every right option and no wrong one: there is no partial credit. */
export function isCorrect(q: ExamQuestion, picked: readonly number[] | undefined): boolean {
  return picked !== undefined && isAnswered(q, picked) && q.answer.every((i) => picked.includes(i));
}

/** Pass mark scales with paper length: 65%, as in the real exam. */
export function passMarkFor(total: number): number {
  return Math.ceil(total * (EXAM.passMark / EXAM.questions));
}

export function score(
  questions: ExamQuestion[],
  answers: Record<string, number[]>,
  info: PaperInfo,
  timeMs: number,
  spent: Record<string, number> = {},
): ExamResult {
  const byChapter = CHAPTERS.map((c) => {
    const qs = questions.filter((q) => q.chapter === c.n);
    return { chapter: c.n, total: qs.length, correct: qs.filter((q) => isCorrect(q, answers[q.id])).length };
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
    items: questions.map((q) => ({ id: q.id, ok: isCorrect(q, answers[q.id]), seconds: Math.round((spent[q.id] ?? 0) / 1000) })),
  };
}

export function formatClock(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(s / 60);
  return `${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

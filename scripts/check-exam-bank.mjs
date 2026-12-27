// Checks the mock exam questions and papers. It runs before every build and
// stops it if a question or paper is broken. To run it alone: npm run check:exam
//
// It imports the site's TypeScript, so package.json bundles it with esbuild first.

import { STARTER_QUESTIONS } from '../src/daily/questions.ts';
import { DAILY_META } from '../src/exam/daily-meta.ts';
import { POOL } from '../src/exam/exam.ts';
import { LEGACY_POOL, PAPERS } from '../src/exam/papers.ts';
import { THEORY } from '../src/exam/theory.ts';

// How many questions each paper takes from each group of learning objectives.
// From ISTQB's Exam Structure Tables v1.18 (May 2026); see docs/ctfl-mock-improvement-plan.md, section 5.
const GROUPS = [
  ['K1', '1.1.1 1.2.2', 1],
  ['K1', '1.5.2', 1],
  ['K2', '1.1.2 1.2.1 1.2.3', 1],
  ['K2', '1.3.1', 1],
  ['K2', '1.4.1 1.4.2 1.4.3 1.4.4 1.4.5', 3],
  ['K2', '1.5.1 1.5.3', 1],
  ['K1', '2.1.2', 1],
  ['K1', '2.1.3', 1],
  ['K2', '2.2.1 2.2.2', 1],
  ['K2', '2.2.3 2.3.1', 1],
  ['K2', '2.1.1 2.1.6', 1],
  ['K2', '2.1.4 2.1.5', 1],
  ['K1', '3.1.1 3.2.1 3.2.3 3.2.5', 2],
  ['K2', '3.1.2 3.1.3', 1],
  ['K2', '3.2.2 3.2.4', 1],
  ['K2', '4.1.1', 1],
  ['K2', '4.3.1 4.3.2 4.3.3', 2],
  ['K2', '4.4.1 4.4.2 4.4.3', 2],
  ['K2', '4.5.1 4.5.2', 1],
  ['K3', '4.2.1 4.2.2 4.2.3 4.2.4 4.5.3', 5],
  ['K1', '5.1.2 5.1.6 5.2.1 5.3.1', 1],
  ['K2', '5.1.1 5.1.3', 1],
  ['K2', '5.1.7', 1],
  ['K2', '5.2.2 5.2.3 5.2.4', 1],
  ['K2', '5.3.2 5.3.3', 1],
  ['K2', '5.4.1', 1],
  ['K3', '5.1.4 5.1.5 5.5.1', 3],
  ['K2', '6.1.1', 1],
  ['K1', '6.2.1', 1],
].map(([level, los, count]) => ({ level, los: los.split(' '), count }));

const LEVEL = new Map(GROUPS.flatMap((g) => g.los.map((lo) => [lo, g.level])));
const SELECT_TWO = { 'paper-1': 1, 'paper-2': 1, 'paper-3': 2, 'paper-4': 2, 'paper-5': 2, 'paper-6': 2 };
const DAILY_ALLOWED = ['paper-1', 'paper-2'];
const MIN_PER_LO = 3;
const MAX_LONGEST = 12;

const errors = [];
const warnings = [];

// Banks that are still being written: checked here, but not shown on the site.
// Import a new bank and add it here until its review is done, then move it to POOL in exam.ts.
const drafts = [];
const ALL = [...POOL, ...drafts];

const byId = new Map();
for (const q of ALL) {
  if (byId.has(q.id)) errors.push(`${q.id}: the id is used twice`);
  byId.set(q.id, q);
}

// ── Questions ───────────────────────────────────────────────────

const sections = new Set(THEORY.flatMap((c) => c.sections.map((s) => s.id)));
const clean = (s) => s.trim().toLowerCase();

for (const q of ALL) {
  const bad = (text) => errors.push(`${q.id}: ${text}`);
  const level = LEVEL.get(q.lo);
  if (!level) bad(`"${q.lo}" is not a learning objective`);
  else if (level !== q.k_level && !q.practiceOnly) bad(`is ${q.k_level}, but ${q.lo} is ${level}`);
  if (!q.lo.startsWith(`${q.chapter}.`)) bad(`is in chapter ${q.chapter}, but its learning objective is ${q.lo}`);
  // The theory section follows from the objective: 4.2.2 is explained in t4-2.
  const section = `t${q.lo.split('.').slice(0, 2).join('-')}`;
  if (!sections.has(section)) bad(`theory section ${section} does not exist`);
  if (![1, 2, 3].includes(q.difficulty)) bad('difficulty must be 1, 2 or 3');
  if (!q.question.trim()) bad('has no question text');
  if (!q.explanation.trim()) bad('has no explanation');

  const n = q.answer.length;
  if (n !== 1 && n !== 2) bad(`has ${n} answers; it needs one, or two for "Select TWO"`);
  else if (q.options.length !== n + 3) bad(`has ${q.options.length} options; it needs ${n + 3}`);
  if (q.options.some((o) => !o.trim())) bad('has an empty option');
  if (new Set(q.options.map(clean)).size !== q.options.length) bad('has the same option twice');
  if (q.answer.some((i) => !Number.isInteger(i) || i < 0 || i >= q.options.length)) bad('an answer points at an option that does not exist');
  if (q.answer.some((a, i) => i > 0 && a <= q.answer[i - 1])) bad('answers must be different and in ascending order');
  if (q.optionNotes && q.optionNotes.length !== q.options.length) bad('needs one option note for each option');
}

const daily = new Set(STARTER_QUESTIONS.map((q) => q.id));
for (const id of Object.keys(DAILY_META)) if (!daily.has(id)) errors.push(`${id}: listed in daily-meta.ts, but not a daily question`);
for (const id of LEGACY_POOL) if (!byId.has(id)) errors.push(`${id}: was removed, but old saved attempts still need it`);

// ── Papers ──────────────────────────────────────────────────────

const usedIn = new Map();
const longest = (q) => q.answer.some((a) => q.options.every((o, i) => i === a || o.length < (q.options[a] ?? '').length));

for (const p of PAPERS) {
  const rule = (text) => errors.push(`${p.id}: ${text}`);

  if (p.questions.length !== 40) errors.push(`${p.id}: has ${p.questions.length} questions, not 40`);
  for (const id of p.questions) {
    if (!byId.has(id)) errors.push(`${p.id}: question ${id} does not exist`);
    else if (drafts.some((q) => q.id === id)) errors.push(`${p.id}: ${id} is still a draft`);
    if (usedIn.has(id)) errors.push(`${p.id}: ${id} is already in ${usedIn.get(id)}`);
    usedIn.set(id, p.id);
  }

  const qs = p.questions.flatMap((id) => byId.get(id) ?? []);
  // The groups cover every objective, so they also settle the chapter and K-level totals.
  const off = GROUPS.flatMap((g) => {
    const has = qs.filter((q) => g.los.includes(q.lo)).length;
    return has === g.count ? [] : [`${g.los.join('/')} has ${has}, needs ${g.count}`];
  });
  if (off.length) rule(off.join('; '));

  const practice = qs.filter((q) => q.practiceOnly).map((q) => q.id);
  if (practice.length) rule(`uses practice-only questions: ${practice.join(', ')}`);
  const fromDaily = qs.filter((q) => daily.has(q.id)).map((q) => q.id);
  if (!DAILY_ALLOWED.includes(p.id) && fromDaily.length) rule(`uses QA Daily questions: ${fromDaily.join(', ')}`);
  const twos = qs.filter((q) => q.answer.length === 2).length;
  if (twos !== SELECT_TWO[p.id]) rule(`has ${twos} "Select TWO" questions, needs ${SELECT_TWO[p.id]}`);

  const long = qs.filter(longest).length;
  if (long > MAX_LONGEST) warnings.push(`${p.id}: the correct option is the longest in ${long} questions (aim for ${MAX_LONGEST} or fewer)`);
}

// ── Whole pool ──────────────────────────────────────────────────

// Too few questions only stops the build once all six papers exist.
const thin = [...LEVEL.keys()].filter((lo) => POOL.filter((q) => q.lo === lo && !q.practiceOnly).length < MIN_PER_LO);
if (thin.length) (PAPERS.length < 6 ? warnings : errors).push(`fewer than ${MIN_PER_LO} questions: ${thin.join(', ')}`);

const words = ALL.map((q) => new Set(clean(q.question).match(/[\p{L}\d]+/gu)));
for (let i = 0; i < ALL.length; i++) {
  for (let j = i + 1; j < ALL.length; j++) {
    const shared = [...words[i]].filter((w) => words[j].has(w)).length;
    if (shared / (words[i].size + words[j].size - shared) >= 0.75) warnings.push(`${ALL[i].id} and ${ALL[j].id} are nearly the same question`);
  }
}

for (const w of warnings) console.warn(`warning  ${w}`);
for (const e of errors) console.error(`error    ${e}`);
console.log(`Exam bank: ${POOL.length} questions, ${drafts.length} drafts, ${PAPERS.length} papers, ${errors.length} errors, ${warnings.length} warnings`);
if (errors.length) process.exitCode = 1;

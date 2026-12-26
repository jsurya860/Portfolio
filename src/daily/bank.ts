import type { QaQuestionRow } from '../lib/supabase';
import { STARTER_QUESTIONS, type DailyQuestion } from './questions';

// No React or Supabase client here: scripts/linkedin-buffer.mjs uses this too.

export function rowToQuestion(r: QaQuestionRow): DailyQuestion {
  return {
    id: r.id,
    question: r.question,
    options: r.options,
    answer: r.answer_index,
    explanation: r.explanation,
    topic: r.topic,
    k_level: r.k_level,
  };
}

/**
 * Starter questions in their fixed order, with Supabase rows applied on top:
 * a row with a starter's id replaces it (or hides it when inactive), and rows
 * with new ids are appended in creation order.
 */
export function mergeBank(rows: QaQuestionRow[] | null): DailyQuestion[] {
  if (!rows || rows.length === 0) return STARTER_QUESTIONS;
  const byId = new Map(rows.map((r) => [r.id, r]));
  const starterIds = new Set(STARTER_QUESTIONS.map((q) => q.id));
  const merged: DailyQuestion[] = [];
  for (const q of STARTER_QUESTIONS) {
    const row = byId.get(q.id);
    if (!row) merged.push(q);
    else if (row.active) merged.push(rowToQuestion(row));
  }
  for (const r of rows) {
    if (!starterIds.has(r.id) && r.active) merged.push(rowToQuestion(r));
  }
  return merged.length > 0 ? merged : STARTER_QUESTIONS;
}

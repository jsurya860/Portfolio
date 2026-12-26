import { useEffect, useState } from 'react';
import { fetchDailySchedule, fetchQaQuestions, type QaQuestionRow } from '../lib/supabase';
import { STARTER_QUESTIONS, type DailyQuestion } from './questions';
import type { Schedule } from './daily';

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

/** Returns the starter bank at once, then the merged bank and the shared calendar when Supabase answers. */
export function useQuestionBank() {
  const [bank, setBank] = useState<DailyQuestion[]>(STARTER_QUESTIONS);
  const [schedule, setSchedule] = useState<Schedule>({});
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let alive = true;
    let settled = false;
    // Never keep visitors waiting on a slow database: the starter bank is fine.
    // Once the question is on screen, a late answer must not swap it.
    const fallback = window.setTimeout(() => {
      settled = true;
      if (alive) setReady(true);
    }, 4000);
    Promise.all([fetchQaQuestions(), fetchDailySchedule()])
      .then(([rows, days]) => {
        if (!alive || settled) return;
        setBank(mergeBank(rows));
        setSchedule(Object.fromEntries((days ?? []).map((d) => [d.day, d.question_id])));
      })
      .catch(() => undefined)
      .finally(() => {
        window.clearTimeout(fallback);
        if (alive) setReady(true);
      });
    return () => {
      alive = false;
      window.clearTimeout(fallback);
    };
  }, []);

  return { bank, schedule, ready };
}

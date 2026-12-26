import { useEffect, useState } from 'react';
import { fetchDailySchedule, fetchQaQuestions } from '../lib/supabase';
import { STARTER_QUESTIONS, type DailyQuestion } from './questions';
import type { Schedule } from './daily';
import { mergeBank } from './bank';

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

import { useMemo, useState } from 'react';
import { track } from '../lib/analytics';
import { addDays, computeStats, dateKey, LAUNCH_KEY } from './daily';
import { loadTaskAnswers, saveTaskAnswer, taskFor, type TaskRecord } from './task';

/** State for today's task and task practice, shared by the cards below. */
export function useDailyTask(today: Date) {
  const todayKey = dateKey(today);
  const task = taskFor(today);
  const [answers, setAnswers] = useState<Record<string, TaskRecord>>(() => loadTaskAnswers());
  const [practice, setPractice] = useState<{ key: string; record: TaskRecord | null } | null>(null);
  const mine = answers[todayKey]?.id === task.id ? answers[todayKey] : null;
  const stats = computeStats(answers, today);
  const recent = useMemo(() => {
    const out: Date[] = [];
    for (let i = 1; i <= 7; i++) {
      const d = addDays(today, -i);
      if (dateKey(d) < LAUNCH_KEY) break;
      out.push(d);
    }
    return out;
  }, [today]);
  const check = (r: TaskRecord) => {
    setAnswers(saveTaskAnswer(today, r));
    track('quiz_answer', { kind: 'task', id: r.id, correct: r.correct, right: r.right.length });
  };
  return { today, task, answers, mine, stats, recent, practice, setPractice, check };
}


import { supabase } from './supabase';
import { isSession, resultStart, type ExamResult, type SavedAttempt } from '../exam/storage';

/*
 * Mock exam results and the current attempt in the database (exam_results and
 * exam_attempts; row level security limits every learner to their own rows).
 * Fails quietly: offline, or before the tables exist, the browser's copy is
 * used and whatever the database is missing is sent on a later visit.
 */

/** Results loaded from the database; older ones stay there. */
const PULL_LIMIT = 200;

interface ResultRow {
  started_at: string;
  finished_at: string;
  paper_id: string;
  title: string;
  rev: number;
  score: number;
  total: number;
  passed: boolean;
  time_ms: number;
  by_chapter: ExamResult['byChapter'];
}

export interface ServerExam {
  results: ExamResult[];
  /** Null when this account has never had an attempt. */
  attempt: SavedAttempt | null;
}

/** The learner's saved exams, or undefined when the database can't be reached. */
export async function pullExam(userId: string): Promise<ServerExam | undefined> {
  try {
    const [results, attempt] = await Promise.all([
      supabase
        .from('exam_results')
        .select('started_at, finished_at, paper_id, title, rev, score, total, passed, time_ms, by_chapter')
        .eq('user_id', userId)
        .order('finished_at', { ascending: false })
        .limit(PULL_LIMIT),
      supabase.from('exam_attempts').select('data, saved_at').eq('user_id', userId).maybeSingle(),
    ]);
    if (results.error || attempt.error || !results.data) return undefined;
    return {
      results: (results.data as ResultRow[]).map((r) => ({
        paperId: r.paper_id,
        title: r.title,
        at: Date.parse(r.finished_at),
        startedAt: Date.parse(r.started_at),
        score: r.score,
        total: r.total,
        passed: r.passed,
        timeMs: Number(r.time_ms),
        byChapter: r.by_chapter,
        rev: r.rev,
      })),
      attempt: attempt.data
        ? { session: isSession(attempt.data.data) ? attempt.data.data : null, savedAt: Date.parse(attempt.data.saved_at) }
        : null,
    };
  } catch {
    return undefined;
  }
}

/** Saves submitted attempts. One the database already has is left as it was. */
export async function pushResults(userId: string, results: ExamResult[]): Promise<boolean> {
  if (!results.length) return true;
  try {
    const { error } = await supabase.from('exam_results').upsert(
      results.map((r) => {
        const started = resultStart(r);
        return {
          user_id: userId,
          started_at: new Date(started).toISOString(),
          finished_at: new Date(Math.max(r.at, started)).toISOString(),
          paper_id: r.paperId,
          title: r.title.slice(0, 120),
          rev: r.rev ?? 1,
          score: r.score,
          total: r.total,
          time_ms: Math.max(0, Math.round(r.timeMs)),
          by_chapter: r.byChapter,
          items: r.items ?? null,
        };
      }),
      { onConflict: 'user_id,started_at', ignoreDuplicates: true },
    );
    return !error;
  } catch {
    return false;
  }
}

let timer: number | null = null;
let pending: { userId: string; attempt: SavedAttempt } | null = null;

async function send(): Promise<void> {
  const job = pending;
  pending = null;
  timer = null;
  if (!job) return;
  try {
    await supabase
      .from('exam_attempts')
      .upsert({ user_id: job.userId, data: job.attempt.session, saved_at: new Date(job.attempt.savedAt).toISOString() });
  } catch {
    /* offline: the next change sends the whole attempt again */
  }
}

/** Saves the current attempt, at most about once a second. */
export function pushAttempt(userId: string, attempt: SavedAttempt): void {
  pending = { userId, attempt };
  if (timer === null) timer = window.setTimeout(() => void send(), 800);
}

/** Sends anything waiting straight away (e.g. when the page is hidden). */
export function flushAttempt(): void {
  if (timer !== null) {
    window.clearTimeout(timer);
    void send();
  }
}

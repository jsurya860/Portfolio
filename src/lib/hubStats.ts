import { supabase } from './supabase';
import { dailySummary } from '../daily/daily';
import { GUEST, loadHistory } from '../exam/storage';
import { isGuest } from './guest';

/*
 * Small, read-only facts for the homepage Practice cards. Only the browser
 * copy and two public/own leaderboard calls: nothing heavy (no map, no
 * question banks) is loaded on the homepage.
 */

export interface PracticeStats {
  signedIn: boolean;
  daily: { today: boolean; streak: number } | null;
  hunt: { kind: 'me'; place: number; score: number } | { kind: 'leader'; nickname: string; score: number } | null;
  exam: { score: number; total: number; passed: boolean } | null;
  studied: number;
}

function readJson<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

async function huntSummary(signedIn: boolean): Promise<PracticeStats['hunt']> {
  try {
    if (signedIn) {
      const { data } = await supabase.rpc('hunt_my_rank', { p_period: 'all' });
      const me = Array.isArray(data) ? data[0] : null;
      if (me && Number(me.score) > 0) return { kind: 'me', place: Number(me.place), score: Number(me.score) };
    }
    const { data } = await supabase.rpc('hunt_leaderboard', { p_limit: 1, p_period: 'all' });
    const top = Array.isArray(data) ? data.find((r) => Number(r.place) === 1) : null;
    return top && Number(top.score) > 0 ? { kind: 'leader', nickname: String(top.nickname), score: Number(top.score) } : null;
  } catch {
    return null;
  }
}

export async function loadPracticeStats(): Promise<PracticeStats> {
  let userId: string | null = null;
  try {
    const { data } = await supabase.auth.getSession();
    userId = data.session?.user.id ?? null;
  } catch {
    /* offline */
  }
  const owner = userId ?? (isGuest() ? GUEST : null);
  const [last] = loadHistory(owner);
  const studied = readJson<string[]>('qa-theory-studied-v1');
  return {
    signedIn: !!userId,
    daily: owner ? dailySummary(owner) : null,
    hunt: await huntSummary(!!userId),
    exam: last ? { score: last.score, total: last.total, passed: last.passed } : null,
    studied: Array.isArray(studied) ? studied.length : 0,
  };
}

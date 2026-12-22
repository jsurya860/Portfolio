import { supabase } from './supabase';
import { isStore, type Store } from '../daily/daily';

/*
 * QA Daily progress in the database: one private row per player
 * (daily_progress; row level security limits every player to their own row).
 * Fails quietly: offline, the browser's copy is used and sent later.
 */

/** The player's saved progress: a Store, null when they have none yet, or undefined when the database can't be reached. */
export async function pullDaily(userId: string): Promise<Store | null | undefined> {
  try {
    const { data, error } = await supabase.from('daily_progress').select('data').eq('user_id', userId).maybeSingle();
    if (error) return undefined;
    return data && isStore(data.data) ? (data.data as Store) : null;
  } catch {
    return undefined;
  }
}

let timer: number | null = null;
let pending: { userId: string; store: Store } | null = null;

async function send(): Promise<void> {
  const job = pending;
  pending = null;
  timer = null;
  if (!job) return;
  try {
    await supabase.from('daily_progress').upsert({ user_id: job.userId, data: job.store, updated_at: new Date().toISOString() });
  } catch {
    /* offline: the next change sends everything again */
  }
}

/** Saves the player's progress, at most about once a second. */
export function pushDaily(userId: string, store: Store): void {
  pending = { userId, store };
  if (timer === null) timer = window.setTimeout(() => void send(), 800);
}

/** Sends anything waiting straight away (e.g. when the page is hidden). */
export function flushDaily(): void {
  if (timer !== null) {
    window.clearTimeout(timer);
    void send();
  }
}

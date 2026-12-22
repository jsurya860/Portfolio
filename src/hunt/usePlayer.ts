import { useCallback, useEffect, useState } from 'react';
import { ensureProfile, fetchMyResults, getPlayer, REQUIRE_SIGN_IN, submitResult, watchPlayer, type Player } from '../lib/huntApi';
import { adoptServerBests, allBests, GUEST, PROGRESS_EVENT, setProgressOwner } from './progress';
import { DIFFICULTIES, type Difficulty, type WorldId } from './types';

/*
 * The signed-in player, if any, and their progress. The database holds the
 * player's results; this browser keeps a per-player cache so the map shows at
 * once. On sign-in (or a page load with a session) the cache is replaced by
 * the database copy, and better runs only this browser knows about are sent up.
 * With nobody signed in there's no progress: the journey starts fresh.
 */

/** Asks the hook to reload results from the database (fired after a run is submitted). */
export const SYNC_EVENT = 'bug-hunt:sync';

async function syncFromServer(player: Player): Promise<void> {
  const server = await fetchMyResults(player.userId);
  if (!server) return; // offline: keep showing the cached copy
  adoptServerBests(
    server.map((r) => ({
      world: r.world,
      level: r.level,
      best: { found: r.found.length, total: r.total, score: r.score, seconds: r.seconds, ids: r.found },
    })),
  );
  const local = allBests();
  let sent = false;
  for (const [world, levels] of Object.entries(local) as [WorldId, Partial<Record<Difficulty, { found: number; score: number; seconds: number; ids?: string[] }>>][]) {
    for (const d of DIFFICULTIES) {
      const best = levels?.[d.id];
      if (!best?.ids?.length) continue;
      const remote = server.find((r) => r.world === world && r.level === d.id);
      const better = !remote || best.found > remote.found.length || (best.found === remote.found.length && best.score > remote.score);
      if (better) {
        await submitResult({ world, level: d.id, bugIds: best.ids, score: best.score, seconds: best.seconds });
        sent = true;
      }
    }
  }
  if (sent) window.dispatchEvent(new Event(PROGRESS_EVENT));
}

export function usePlayer(): { player: Player | null; ready: boolean; syncing: boolean; refresh: () => void } {
  const [player, setPlayer] = useState<Player | null>(null);
  const [ready, setReady] = useState(false);
  const [syncing, setSyncing] = useState(false);

  const adopt = useCallback(async (p: Player | null) => {
    // Verified players are put on the board straight away.
    const full = p ? await ensureProfile(p).catch(() => p) : null;
    setProgressOwner(full ? full.userId : REQUIRE_SIGN_IN ? null : GUEST);
    setPlayer(full);
    setReady(true);
    if (!full) return;
    // Couldn't read the profile (network blip): try again shortly rather than guess.
    if (full.unread) window.setTimeout(() => {
      void getPlayer().then((again) => {
        if (again && !again.unread) void adopt(again);
      });
    }, 3000);
    setSyncing(true);
    await syncFromServer(full).catch(() => undefined);
    setSyncing(false);
  }, []);

  useEffect(() => watchPlayer((p) => void adopt(p)), [adopt]);

  // Reload from the database after each submitted run, and when the tab comes back.
  useEffect(() => {
    if (!player) return;
    const sync = () => void syncFromServer(player).catch(() => undefined);
    const onVisible = () => document.visibilityState === 'visible' && sync();
    window.addEventListener(SYNC_EVENT, sync);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.removeEventListener(SYNC_EVENT, sync);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [player]);

  const refresh = useCallback(() => {
    getPlayer().then((p) => adopt(p));
  }, [adopt]);

  return { player, ready, syncing, refresh };
}

import type { Difficulty, WorldId } from './types';

/*
 * Best result per world and level. The database is the source of truth for a
 * signed-in player; this browser keeps a cache per player so the map shows at
 * once. A guest's progress is kept only here, in a 'guest' cache. With nobody
 * signed in and no guest there is no progress (a fresh journey).
 */
const LEGACY_KEY = 'bug-hunt-v2';
const LEGACY_OWNER_KEY = 'bug-hunt-owner';
const PREFIX = 'bug-hunt-progress:';
export const GUEST = 'guest';

let owner: string | null = null;

export interface LevelBest {
  found: number;
  total: number;
  score: number;
  seconds: number;
  /** The bugs found in this run, so it can be sent to the leaderboard later. */
  ids?: string[];
}

type Store = Partial<Record<WorldId, Partial<Record<Difficulty, LevelBest>>>>;

function read(): Store {
  if (!owner) return {};
  try {
    return JSON.parse(localStorage.getItem(PREFIX + owner) || '{}') as Store;
  } catch {
    return {};
  }
}

function write(all: Store): void {
  if (!owner) return;
  try {
    localStorage.setItem(PREFIX + owner, JSON.stringify(all));
  } catch {
    /* storage blocked */
  }
}

/**
 * Whose progress the game shows: a player's user id, GUEST, or null (nobody).
 * Progress saved here before per-player caches existed goes to the first
 * player who signs in (or to the player who already owned it). So does a
 * guest's, keeping the better result per level.
 */
export function setProgressOwner(id: string | null): void {
  if (id === owner) return;
  owner = id;
  if (id && id !== GUEST) {
    try {
      const legacy = localStorage.getItem(LEGACY_KEY);
      const legacyOwner = localStorage.getItem(LEGACY_OWNER_KEY);
      if (legacy && (!legacyOwner || legacyOwner === id) && !localStorage.getItem(PREFIX + id)) {
        localStorage.setItem(PREFIX + id, legacy);
      }
      if (legacy && (!legacyOwner || legacyOwner === id)) {
        localStorage.removeItem(LEGACY_KEY);
        localStorage.removeItem(LEGACY_OWNER_KEY);
      }
      const guest = JSON.parse(localStorage.getItem(PREFIX + GUEST) || '{}') as Store;
      const all = read();
      for (const [w, levels] of Object.entries(guest) as [WorldId, Partial<Record<Difficulty, LevelBest>>][]) {
        for (const [l, best] of Object.entries(levels ?? {}) as [Difficulty, LevelBest][]) {
          const mine = all[w]?.[l];
          if (!mine || beats(best, mine)) all[w] = { ...all[w], [l]: best };
        }
      }
      if (Object.keys(guest).length) localStorage.setItem(PREFIX + id, JSON.stringify(all));
      localStorage.removeItem(PREFIX + GUEST);
    } catch {
      /* storage blocked */
    }
  }
  window.dispatchEvent(new Event(PROGRESS_EVENT));
}

export function progressOwner(): string | null {
  return owner;
}

/** Replaces the cache with the database copy, keeping the better result per level. */
export function adoptServerBests(rows: { world: WorldId; level: Difficulty; best: LevelBest }[]): void {
  if (!owner) return;
  const local = read();
  const next: Store = {};
  for (const r of rows) {
    const mine = local[r.world]?.[r.level];
    const keep = mine && beats(mine, r.best) ? mine : r.best;
    next[r.world] = { ...next[r.world], [r.level]: keep };
  }
  // Local runs the server hasn't got yet (they're uploaded right after) stay too.
  for (const [w, levels] of Object.entries(local) as [WorldId, Partial<Record<Difficulty, LevelBest>>][]) {
    for (const [l, b] of Object.entries(levels ?? {}) as [Difficulty, LevelBest][]) {
      if (!next[w]?.[l] && b.ids?.length) next[w] = { ...next[w], [l]: b };
    }
  }
  write(next);
  window.dispatchEvent(new Event(PROGRESS_EVENT));
}

function beats(a: LevelBest, b: LevelBest): boolean {
  return a.found > b.found || (a.found === b.found && a.score > b.score);
}

export function allBests(): Store {
  return read();
}

export function getBest(world: WorldId, level: Difficulty): LevelBest | undefined {
  return read()[world]?.[level];
}

/** Saves the result if it beats the stored one (more bugs, then higher score). Returns true when it did. */
export function saveBest(world: WorldId, level: Difficulty, result: LevelBest): boolean {
  const all = read();
  const old = all[world]?.[level];
  if (!owner || (old && !beats(result, old))) return false;
  all[world] = { ...all[world], [level]: result };
  write(all);
  window.dispatchEvent(new Event(PROGRESS_EVENT));
  return true;
}

/** How many bugs clear a level: at least half of them. */
export function needToClear(total: number): number {
  return Math.ceil(total / 2);
}

/** A level is cleared once a finished run found at least half its bugs. */
export function isCleared(best: LevelBest | undefined): boolean {
  return !!best && best.total > 0 && best.found >= needToClear(best.total);
}

/** Fired after a best changes, so the map and leaderboard can refresh. */
export const PROGRESS_EVENT = 'bug-hunt:progress';

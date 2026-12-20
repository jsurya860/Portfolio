import type { Difficulty, WorldId } from './types';

/** Best result per world and level, kept in this browser only. */
const KEY = 'bug-hunt-v2';

export interface LevelBest {
  found: number;
  total: number;
  score: number;
  seconds: number;
}

type Store = Partial<Record<WorldId, Partial<Record<Difficulty, LevelBest>>>>;

function read(): Store {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '{}') as Store;
  } catch {
    return {};
  }
}

export function getBest(world: WorldId, level: Difficulty): LevelBest | undefined {
  return read()[world]?.[level];
}

/** Saves the result if it beats the stored one (more bugs, then higher score). Returns true when it did. */
export function saveBest(world: WorldId, level: Difficulty, result: LevelBest): boolean {
  const all = read();
  const old = all[world]?.[level];
  const better = !old || result.found > old.found || (result.found === old.found && result.score > old.score);
  if (!better) return false;
  all[world] = { ...all[world], [level]: result };
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    /* storage blocked */
  }
  return true;
}

import type { Difficulty, WorldId } from './types';
import { GUEST, progressOwner } from './progress';
import type { HuntReport } from '../lib/huntApi';

/*
 * This browser's copy of the player's report history, per player, so a
 * replay knows at once which bugs were already reported (and works offline).
 * The database (hunt_reports) is the source of truth when signed in.
 */
const PREFIX = 'bug-hunt-reports:';

type Saved = Omit<HuntReport, 'world' | 'level'>;
type Store = Record<string, Record<string, Saved>>; // "world:level" -> bug id -> report

function read(): Store {
  const owner = progressOwner();
  if (!owner) return {};
  try {
    return JSON.parse(localStorage.getItem(PREFIX + owner) || '{}') as Store;
  } catch {
    return {};
  }
}

function write(all: Store): void {
  const owner = progressOwner();
  if (!owner) return;
  try {
    localStorage.setItem(PREFIX + owner, JSON.stringify(all));
  } catch {
    /* storage blocked */
  }
}

/** Moves a guest's reports to the player who just signed in, and returns them so they can be sent to the database. */
export function takeGuestReports(): HuntReport[] {
  const owner = progressOwner();
  if (!owner || owner === GUEST) return [];
  try {
    const guest = JSON.parse(localStorage.getItem(PREFIX + GUEST) || '{}') as Store;
    const rows = Object.entries(guest).flatMap(([key, level]) => {
      const [world, difficulty] = key.split(':') as [WorldId, Difficulty];
      return Object.values(level).map((r) => ({ ...r, world, level: difficulty }));
    });
    rememberReports(rows);
    localStorage.removeItem(PREFIX + GUEST);
    return rows;
  } catch {
    return [];
  }
}

/** Reports already made in this level, by bug id. */
export function levelHistory(world: WorldId, level: Difficulty): Record<string, Saved> {
  return read()[`${world}:${level}`] ?? {};
}

/** Remembers reports; an existing entry for a bug is kept (the first report stands). */
export function rememberReports(rows: HuntReport[]): void {
  if (!rows.length) return;
  const all = read();
  for (const r of rows) {
    const key = `${r.world}:${r.level}`;
    const level = (all[key] ??= {});
    if (!level[r.bug_id]) {
      const { world: _w, level: _l, ...rest } = r;
      void _w; void _l;
      level[r.bug_id] = rest;
    }
  }
  write(all);
}

import { DIFFICULTIES, type Difficulty, type WorldDef, type WorldId } from './types';
import { WORLDS } from './worlds';
import { getBest, isCleared } from './progress';
import { CITIES, HUNTS, findHunt, type City, type Hunt } from './journey';

/*
 * Unlocking follows the journey (journey.ts), west to east:
 *  - Every hunt in the first city (Dhangadhi) is open.
 *  - A city opens once every hunt in the city before it is cleared.
 * "Cleared" means a finished run found at least half the bugs (see progress.ts).
 */

export function worldOf(id: WorldId): WorldDef {
  return WORLDS.find((w) => w.id === id)!;
}

export function huntCleared(h: { world: WorldId; level: Difficulty }): boolean {
  return isCleared(getBest(h.world, h.level));
}

export function cityCleared(city: City): boolean {
  return city.hunts.every(huntCleared);
}

export function cityIndex(city: City): number {
  return CITIES.indexOf(city);
}

export function cityUnlocked(city: City): boolean {
  const i = cityIndex(city);
  return i <= 0 || cityCleared(CITIES[i - 1]);
}

/** The hunt that has to be cleared first, or null when this one is open. */
export function blocker(world: WorldId, level: Difficulty): (Hunt & { city: City }) | null {
  const hunt = findHunt(world, level);
  if (!hunt || cityUnlocked(hunt.city)) return null;
  // The first uncleared hunt in the nearest locked-off city before this one.
  for (let i = cityIndex(hunt.city) - 1; i >= 0; i--) {
    if (cityUnlocked(CITIES[i])) {
      const h = CITIES[i].hunts.find((x) => !huntCleared(x)) ?? CITIES[i].hunts[0];
      return { ...h, city: CITIES[i] };
    }
  }
  return null;
}

export function isUnlocked(world: WorldId, level: Difficulty): boolean {
  return blocker(world, level) === null;
}

export type StopState = 'locked' | 'open' | 'cleared' | 'perfect';

export function huntState(h: { world: WorldId; level: Difficulty }): StopState {
  if (!isUnlocked(h.world, h.level)) return 'locked';
  const best = getBest(h.world, h.level);
  if (!isCleared(best)) return 'open';
  return best && best.found >= best.total ? 'perfect' : 'cleared';
}

/** Every open hunt, as "world:level" keys. Compare before and after a run to see what it unlocked. */
export function unlockedKeys(): Set<string> {
  return new Set(HUNTS.filter((h) => isUnlocked(h.world, h.level)).map((h) => `${h.world}:${h.level}`));
}

/** Where the player should go next: the first open hunt that isn't cleared, west to east. */
export function nextHunt() {
  return HUNTS.find((h) => isUnlocked(h.world, h.level) && !huntCleared(h)) ?? null;
}

/** The furthest city the player has reached. */
export function currentCity(): City {
  return nextHunt()?.city ?? CITIES[CITIES.length - 1];
}

export function levelLabel(level: Difficulty): string {
  return DIFFICULTIES.find((d) => d.id === level)?.label ?? level;
}

export function huntLabel(h: { world: WorldId; level: Difficulty }): string {
  return `${worldOf(h.world).name} · ${levelLabel(h.level)}`;
}

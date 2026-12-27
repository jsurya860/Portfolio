import { REQUIRE_SIGN_IN } from './huntApi';

/*
 * Guest mode: Bug Hunt, QA Daily and the mock exams without an email.
 *
 * One choice covers all three. A guest's progress stays in this browser under
 * the 'guest' owner of each area, and moves to the account of the next person
 * who signs in here. Guests aren't on the leaderboard and can't send reports
 * of real bugs, because both belong to an account.
 */

const KEY = 'qa-guest-v1';

/** Fired when someone chooses to continue as a guest. */
export const GUEST_EVENT = 'qa-guest';

let chosen = false; // used when storage is blocked

export function isGuest(): boolean {
  if (!REQUIRE_SIGN_IN || chosen) return true;
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

export function startGuest(): void {
  chosen = true;
  try {
    localStorage.setItem(KEY, '1');
  } catch {
    /* storage blocked: a guest for this visit */
  }
  window.dispatchEvent(new Event(GUEST_EVENT));
}

/** After signing in: signing out again then asks, instead of carrying on as a guest. */
export function endGuest(): void {
  chosen = false;
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* storage blocked */
  }
}

import { useEffect, useState } from 'react';
import { needsNickname, type Player } from '../lib/huntApi';
import { flushAttempt, pullExam, pushAttempt, pushResults } from '../lib/examApi';
import { usePlayer } from '../hunt/usePlayer';
import { adoptServerExam, GUEST, setExamOwner } from './storage';

/** How long to wait for the database before showing the browser's copy. */
const PULL_TIMEOUT_MS = 6000;

export interface ExamAccount {
  player: Player | null;
  /** Whose results are shown: a user id, 'guest', or null when nobody is signed in. */
  ownerId: string | null;
  /** Signed in with a nickname. */
  signedIn: boolean;
  guest: boolean;
  /** Signed in or a guest, so attempts can be started. */
  allowed: boolean;
  /** The saved results are in place, so the page can read them. */
  loaded: boolean;
  /** The database couldn't be reached; the browser's copy is shown. */
  offline: boolean;
  refresh: () => void;
}

/** The signed-in learner and their mock exams. The same account as Bug Hunt and QA Daily. */
export function useExamAccount(): ExamAccount {
  const { player, guest, ready, refresh } = usePlayer();
  const ownerId = player?.userId ?? (guest ? GUEST : null);
  const signedIn = !!player && !needsNickname(player);
  const [state, setState] = useState<{ owner: string | null; offline: boolean } | null>(null);

  useEffect(() => {
    if (!ready) return;
    let alive = true;
    setExamOwner(ownerId);
    if (!ownerId || ownerId === GUEST) {
      setState({ owner: ownerId, offline: false });
      return;
    }
    const late = new Promise<undefined>((r) => window.setTimeout(() => r(undefined), PULL_TIMEOUT_MS));
    void Promise.race([pullExam(ownerId), late]).then((server) => {
      if (!alive) return;
      if (server) {
        const missing = adoptServerExam(server);
        void pushResults(ownerId, missing.results);
        if (missing.attempt) pushAttempt(ownerId, missing.attempt);
      }
      setState({ owner: ownerId, offline: !server });
    });
    return () => {
      alive = false;
    };
  }, [ready, ownerId]);

  useEffect(() => {
    const hide = () => document.visibilityState === 'hidden' && flushAttempt();
    document.addEventListener('visibilitychange', hide);
    return () => {
      document.removeEventListener('visibilitychange', hide);
      flushAttempt();
    };
  }, []);

  const loaded = ready && state !== null && state.owner === ownerId;
  return {
    player,
    ownerId,
    signedIn,
    guest,
    allowed: signedIn || guest,
    loaded,
    offline: loaded && state.offline,
    refresh,
  };
}

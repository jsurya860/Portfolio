import { useEffect, useState, type FormEvent } from 'react';
import { LogOut, MapPin, Pencil, ShieldCheck, UserRound } from 'lucide-react';
import { BOARD_EVENT, myPlace, NICKNAME_RULE, saveNickname, signOut, type Player } from '../lib/huntApi';
import { HUNTS } from './journey';
import { currentCity, huntCleared } from './unlock';
import { PROGRESS_EVENT } from './progress';

/** The player's status card: how to join, or nickname, rank, points and how far across Nepal they are. */
export default function PlayerBar({ player, ready, syncing, onChange }: {
  player: Player | null;
  ready: boolean;
  syncing?: boolean;
  onChange: () => void;
}) {
  const [rank, setRank] = useState<{ place: number; score: number } | null>(null);
  const [renaming, setRenaming] = useState(false);
  const [nick, setNick] = useState('');
  const [error, setError] = useState('');
  const [, setTick] = useState(0);

  useEffect(() => {
    const bump = () => setTick((n) => n + 1);
    window.addEventListener(PROGRESS_EVENT, bump);
    return () => window.removeEventListener(PROGRESS_EVENT, bump);
  }, []);

  useEffect(() => {
    if (!player?.nickname) {
      setRank(null);
      return;
    }
    const load = () => myPlace().then(setRank);
    load();
    window.addEventListener(BOARD_EVENT, load);
    return () => window.removeEventListener(BOARD_EVENT, load);
  }, [player?.nickname]);

  if (!ready) return <div className="hb-player" aria-busy="true" />;

  if (!player) {
    return (
      <div className="hb-player">
        <p className="hb-player__title"><ShieldCheck className="w-4 h-4" aria-hidden="true" /> Join the hunt</p>
        <p className="hb-player__text">
          Press Play on any hunt to join. You verify your email once, pick a nickname, and your points go on Top Testers. Your journey is saved to your account, so it follows you to any device.
        </p>
      </div>
    );
  }

  const rename = async (e: FormEvent) => {
    e.preventDefault();
    const res = await saveNickname(player.userId, nick);
    if (res.ok) {
      setRenaming(false);
      setError('');
      onChange();
      window.dispatchEvent(new Event(BOARD_EVENT));
    } else setError(res.error ?? 'Something went wrong.');
  };

  const cleared = HUNTS.filter(huntCleared).length;
  const city = currentCity();

  return (
    <div className="hb-player is-in">
      <div className="hb-player__head">
        <span className="hb-avatar" aria-hidden="true"><UserRound className="w-4 h-4" /></span>
        <div>
          <p className="hb-player__title">{player.nickname}</p>
          <p className="muted small">{rank ? `#${rank.place} on the board · ${rank.score} pts` : 'On the board · 0 pts'}</p>
        </div>
        <button type="button" className="btn btn--ghost btn--sm" onClick={() => signOut()} aria-label="Sign out" title="Sign out">
          <LogOut className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
      <dl className="hb-stats">
        <div><dt>Hunts cleared</dt><dd>{syncing ? '…' : `${cleared}/${HUNTS.length}`}</dd></div>
        <div><dt>Now in</dt><dd><MapPin className="w-3.5 h-3.5" aria-hidden="true" /> {syncing ? 'Loading your journey…' : city.name}</dd></div>
      </dl>
      {renaming ? (
        <form className="hb-form" onSubmit={rename}>
          <label className="sr-only" htmlFor="hb-rename">New nickname</label>
          <input id="hb-rename" required minLength={3} maxLength={20} pattern={NICKNAME_RULE.source.slice(1, -1)} value={nick} onChange={(e) => setNick(e.target.value)} />
          <button type="submit" className="btn btn--primary btn--sm">Save</button>
        </form>
      ) : (
        <button type="button" className="hb-link" onClick={() => { setNick(player.nickname ?? ''); setRenaming(true); }}>
          <Pencil className="w-3 h-3" aria-hidden="true" /> Change nickname
        </button>
      )}
      {error && <p className="hb-error" role="alert">{error}</p>}
    </div>
  );
}

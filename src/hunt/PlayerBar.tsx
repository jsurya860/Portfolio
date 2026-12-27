import { useEffect, useState, type FormEvent } from 'react';
import { Bug, CheckCircle2, ClipboardList, MapPin, PencilLine, ShieldCheck, UserRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import { BOARD_EVENT, myPlace, NICKNAME_RULE, saveNickname, type Player } from '../lib/huntApi';
import { HUNTS } from './journey';
import { currentCity, huntCleared } from './unlock';
import { getBest, PROGRESS_EVENT } from './progress';
import { WORLDS } from './worlds';
import { DIFFICULTIES } from './types';
import SignOutButton from './SignOutButton';

/** The player's status card: how to join, or nickname, rank, points and how far across Nepal they are. */
export default function PlayerBar({ player, guest, ready, syncing, onChange, onSignIn }: {
  player: Player | null;
  guest: boolean;
  onSignIn: () => void;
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

  if (!player && !guest) {
    return (
      <div className="hb-player">
        <p className="hb-player__title"><ShieldCheck className="w-4 h-4" aria-hidden="true" /> Join the hunt</p>
        <p className="hb-player__text">
          Press Play on any hunt to join. You verify your email once, pick a nickname, and your points go on Top Testers. Your journey is saved to your account, so it follows you to any device. No email? Choose “Continue as guest” instead.
        </p>
      </div>
    );
  }

  const rename = async (e: FormEvent) => {
    e.preventDefault();
    if (!player) return;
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
  const totalBugs = WORLDS.reduce((n, w) => n + w.bugs.length, 0);
  const found = WORLDS.reduce((n, w) => n + DIFFICULTIES.reduce((t, d) => t + (getBest(w.id, d.id)?.found ?? 0), 0), 0);
  const pct = totalBugs ? Math.min(100, Math.round((found / totalBugs) * 100)) : 0;
  const wait = syncing ? '…' : null;

  return (
    <div className="hb-player is-in">
      <div className="hb-id">
        <span className="hb-avatar" aria-hidden="true"><UserRound className="w-6 h-6" /></span>
        <div className="hb-id__text">
          <p className="hb-player__title">{player ? player.nickname : 'Guest'}</p>
          <p className="hb-id__rank">{!player ? 'Not on the board · saved in this browser only' : rank ? `#${rank.place} on the board · ${rank.score} pts` : 'On the board · 0 pts'}</p>
          {!player ? (
            <button type="button" className="hb-link" onClick={onSignIn}>
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" /> Verify my email to join the board
            </button>
          ) : renaming ? (
            <form className="hb-form" onSubmit={rename}>
              <label className="sr-only" htmlFor="hb-rename">New nickname</label>
              <input id="hb-rename" required minLength={3} maxLength={20} pattern={NICKNAME_RULE.source.slice(1, -1)} value={nick} onChange={(e) => setNick(e.target.value)} autoFocus />
              <button type="submit" className="btn btn--primary btn--sm">Save</button>
              <button type="button" className="btn btn--ghost btn--sm" onClick={() => { setRenaming(false); setError(''); }}>Cancel</button>
            </form>
          ) : (
            <button type="button" className="hb-link" onClick={() => { setNick(player.nickname ?? ''); setRenaming(true); }}>
              <PencilLine className="w-3.5 h-3.5" aria-hidden="true" /> Change nickname
            </button>
          )}
          {player && !renaming && (
            <Link to="/playground/reports" className="hb-link">
              <ClipboardList className="w-3.5 h-3.5" aria-hidden="true" /> My bug reports
            </Link>
          )}
          {error && <p className="hb-error" role="alert">{error}</p>}
        </div>
      </div>

      {player && <SignOutButton className="hb-signout" />}

      <dl className="hb-stats">
        <div>
          <dt><Bug className="w-3.5 h-3.5" aria-hidden="true" /> Bugs found</dt>
          <dd>{wait ?? <>{found}<span className="hb-stats__of">/{totalBugs}</span></>}</dd>
          <span className="hb-stats__bar" aria-hidden="true"><span style={{ width: syncing ? 0 : `${pct}%` }} /></span>
        </div>
        <div>
          <dt><CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" /> Hunts cleared</dt>
          <dd>{wait ?? <>{cleared}<span className="hb-stats__of">/{HUNTS.length}</span></>}</dd>
        </div>
        <div>
          <dt><MapPin className="w-3.5 h-3.5" aria-hidden="true" /> Now in</dt>
          <dd>{syncing ? 'Loading…' : city.name}</dd>
        </div>
      </dl>
    </div>
  );
}

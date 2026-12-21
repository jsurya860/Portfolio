import { Suspense, lazy, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Box, CheckCircle2, Crosshair, List, Lock, Map as MapIcon, MousePointerClick, Search, Trophy, X } from 'lucide-react';
import PageShell from './PageShell';
import Mission from '../hunt/Mission';
import Leaderboard from '../hunt/Leaderboard';
import PlayerBar from '../hunt/PlayerBar';
import SignInModal from '../hunt/SignInModal';
import CityPanel from '../hunt/map3d/CityPanel';
import FlatMap from '../hunt/map/FlatMap';
import { usePlayer } from '../hunt/usePlayer';
import { WORLDS, findWorld } from '../hunt/worlds';
import { DIFFICULTIES, type Difficulty, type WorldId } from '../hunt/types';
import { getBest } from '../hunt/progress';
import { CITIES, HUNTS, findHunt } from '../hunt/journey';
import { blocker, huntLabel } from '../hunt/unlock';
import { needsNickname, REQUIRE_SIGN_IN } from '../lib/huntApi';
import { pageMeta } from '../lib/seo';
import '../hunt/hunt.css';
import '../hunt/map/map.css';

const Map3D = lazy(() => import('../hunt/map3d/Map3D'));

const LEVELS = DIFFICULTIES.map((d) => d.id);
const VIEW_KEY = 'bug-hunt-view-v3';
type View = '3d' | 'flat' | 'list';

export default function Playground() {
  const [params, setParams] = useSearchParams();
  const requested = findWorld(params.get('w'));
  const levelParam = params.get('l') as Difficulty | null;
  const level: Difficulty = levelParam && LEVELS.includes(levelParam) ? levelParam : 'easy';
  const lock = requested ? blocker(requested.id, level) : null;
  const { player, ready, syncing, refresh } = usePlayer();
  // Before a hunt: a verified email (once per browser session) and, for a new player, a nickname.
  const needsSignIn = REQUIRE_SIGN_IN && (!player || needsNickname(player));
  const settled = ready && !syncing;
  const world = requested && !lock && !needsSignIn ? requested : undefined;
  const focus = params.get('c');
  const [note, setNote] = useState<string | null>(null);
  const [pending, setPending] = useState<{ w: WorldId; l: Difficulty } | null>(null);
  const [view, setView] = useState<View>(() => {
    try {
      const v = localStorage.getItem(VIEW_KEY);
      return v === 'list' || v === 'flat' ? v : '3d';
    } catch {
      return '3d';
    }
  });

  const play = (w: WorldId, l: Difficulty) => {
    setNote(null);
    if (needsSignIn) {
      setPending({ w, l });
      return;
    }
    setParams({ w, l });
    window.scrollTo({ top: 0 });
  };
  const exit = (w: WorldId, l: Difficulty) => {
    const h = findHunt(w, l);
    setParams(h ? { c: h.city.id } : {});
  };
  const setFocus = (id: string | null) => setParams(id ? { c: id } : {}, { replace: true });
  const pickView = (v: View) => {
    setView(v);
    try {
      localStorage.setItem(VIEW_KEY, v);
    } catch {
      /* storage blocked */
    }
  };

  // A link to a hunt that isn't open yet goes back to the map, with a note saying what to clear first.
  useEffect(() => {
    if (!settled || !requested || !lock) return;
    const h = findHunt(requested.id, level);
    setNote(`${h ? `${h.city.name}: ${huntLabel(h)}` : requested.name} is locked. Clear ${lock.city.name}: ${huntLabel(lock)} first (find at least half its bugs).`);
    setParams(h ? { c: h.city.id } : {}, { replace: true });
  }, [settled, requested, lock, level, setParams]);

  // A link to a hunt while signed out: ask for the one-time email check, then carry on.
  useEffect(() => {
    if (!settled || !requested || lock || !needsSignIn) return;
    setPending({ w: requested.id, l: level });
    const h = findHunt(requested.id, level);
    setParams(h ? { c: h.city.id } : {}, { replace: true });
  }, [settled, requested, lock, needsSignIn, level, setParams]);

  // Signed in (here or via the email link in another tab): start the hunt they picked.
  useEffect(() => {
    if (pending && !needsSignIn && settled) {
      setParams({ w: pending.w, l: pending.l });
      setPending(null);
      window.scrollTo({ top: 0 });
    }
  }, [pending, needsSignIn, settled, setParams]);

  useEffect(() => {
    if (world) window.scrollTo({ top: 0 });
  }, [world]);

  if (world) {
    return (
      <PageShell meta={pageMeta('/playground')} wide hideHead hideCta>
        <Mission
          world={world}
          level={level}
          signedIn={!!player?.nickname}
          onExit={() => exit(world.id, level)}
          onPlay={play}
        />
      </PageShell>
    );
  }

  const totalBugs = WORLDS.reduce((s, w) => s + w.bugs.length, 0);
  const totalFound = WORLDS.reduce(
    (s, w) => s + LEVELS.reduce((t, l) => t + (getBest(w.id, l)?.found ?? 0), 0),
    0,
  );

  return (
    <PageShell
      meta={pageMeta('/playground')}
      wide
      intro={
        <p>
          A tester’s journey across Nepal, from the far west to Everest: {CITIES.length} cities, {HUNTS.length} bug hunts and {totalBugs} planted bugs and flags. The further east you go, the harder
          the hunts. Clear every hunt in a city to open the road to the next one, and climb the Top Testers board.
        </p>
      }
    >
      <div className="hb-wrap">
        <Leaderboard />
        <PlayerBar player={player} ready={ready} syncing={syncing} onChange={refresh} />
      </div>

      <section className="hs-how" aria-label="How it works">
        <div><Search className="w-5 h-5" aria-hidden="true" /><strong>Explore</strong><span>Read the requirements (that’s your expected result), then use the app and break things on purpose.</span></div>
        <div><Crosshair className="w-5 h-5" aria-hidden="true" /><strong>Aim</strong><span>Press <kbd>B</kbd> (or hold <kbd>Alt</kbd>) to turn on the Bug lens.</span></div>
        <div><MousePointerClick className="w-5 h-5" aria-hidden="true" /><strong>Report</strong><span>Click the bug. Your steps are already filled in. Add severity, expected and actual.</span></div>
        <div><Trophy className="w-5 h-5" aria-hidden="true" /><strong>Travel</strong><span>Find half a hunt’s bugs to clear it. Clear a city to move east. Every confirmed bug counts on the board straight away.</span></div>
      </section>

      {note && (
        <p className="hm-note" role="status">
          <Lock className="w-4 h-4" aria-hidden="true" /> {note}
          <button type="button" onClick={() => setNote(null)} aria-label="Dismiss"><X className="w-4 h-4" /></button>
        </p>
      )}

      <div className="hm-viewbar">
        <p className="hs-progress-line" style={{ margin: 0 }}>
          {syncing ? <span className="muted">Loading your journey…</span> : totalFound > 0 && <><CheckCircle2 className="w-4 h-4" aria-hidden="true" /> You’ve found {totalFound} of {totalBugs} so far.</>}
        </p>
        <div className="hm-toggle" role="group" aria-label="View">
          <button type="button" aria-pressed={view === '3d'} onClick={() => pickView('3d')}><Box className="w-4 h-4" aria-hidden="true" /> 3D map</button>
          <button type="button" aria-pressed={view === 'flat'} onClick={() => pickView('flat')}><MapIcon className="w-4 h-4" aria-hidden="true" /> Flat map</button>
          <button type="button" aria-pressed={view === 'list'} onClick={() => pickView('list')}><List className="w-4 h-4" aria-hidden="true" /> List</button>
        </div>
      </div>

      {!ready ? (
        <div className="m3-stage-fallback" aria-busy="true" />
      ) : view === '3d' ? (
        <Suspense fallback={<div className="m3-stage-fallback" />}>
          <Map3D
            focus={focus}
            onFocus={setFocus}
            onPlay={play}
            onFail={() => {
              setView('flat');
              setNote('The 3D map couldn’t load on this device, so here’s the flat map.');
            }}
          />
        </Suspense>
      ) : view === 'flat' ? (
        <FlatMap focus={focus} onFocus={setFocus} onPlay={play} />
      ) : (
        <div className="hj-list">
          {CITIES.map((c) => (
            <section key={c.id} className="hm-panel" aria-label={c.name}>
              <CityPanel city={c} onPlay={play} onNext={() => undefined} />
            </section>
          ))}
        </div>
      )}

      {pending && needsSignIn && (
        <SignInModal player={player} onClose={() => setPending(null)} onSignedIn={refresh} />
      )}
    </PageShell>
  );
}

import { Suspense, lazy, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Lock, X } from 'lucide-react';
import PageShell from './PageShell';
import Mission from '../hunt/Mission';
import Leaderboard from '../hunt/Leaderboard';
import PlayerBar from '../hunt/PlayerBar';
import HowToPlay from '../hunt/HowToPlay';
import SummitArt from '../hunt/SummitArt';
import SignInModal from '../hunt/SignInModal';
import FlatMap from '../hunt/map/FlatMap';
import MapViewSwitch, { type MapView } from '../hunt/map/MapViewSwitch';
import { usePlayer } from '../hunt/usePlayer';
import { WORLDS, findWorld } from '../hunt/worlds';
import { DIFFICULTIES, type Difficulty, type WorldId } from '../hunt/types';
import { CITIES, HUNTS, findHunt } from '../hunt/journey';
import { blocker, huntLabel } from '../hunt/unlock';
import { needsNickname } from '../lib/huntApi';
import { pageMeta } from '../lib/seo';
import '../hunt/hunt.css';
import '../hunt/map/map.css';

const Map3D = lazy(() => import('../hunt/map3d/Map3D'));

const LEVELS = DIFFICULTIES.map((d) => d.id);
const VIEW_KEY = 'bug-hunt-view-v3';

export default function Playground() {
  const [params, setParams] = useSearchParams();
  const requested = findWorld(params.get('w'));
  const levelParam = params.get('l') as Difficulty | null;
  const level: Difficulty = levelParam && LEVELS.includes(levelParam) ? levelParam : 'easy';
  const lock = requested ? blocker(requested.id, level) : null;
  const { player, guest, ready, syncing, refresh } = usePlayer();
  const signedIn = !!player && !needsNickname(player);
  // Before a hunt: a verified email and, for a new player, a nickname. Or the choice to play as a guest.
  const needsSignIn = !signedIn && !guest;
  /** A guest asked to move their progress to an account. */
  const [joining, setJoining] = useState(false);
  const settled = ready && !syncing;
  const world = requested && !lock && !needsSignIn ? requested : undefined;
  const focus = params.get('c');
  const [note, setNote] = useState<string | null>(null);
  const [panelHost, setPanelHost] = useState<HTMLDivElement | null>(null);
  const [pending, setPending] = useState<{ w: WorldId; l: Difficulty } | null>(null);
  const [view, setView] = useState<MapView>(() => {
    try {
      return localStorage.getItem(VIEW_KEY) === 'flat' ? 'flat' : '3d';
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
  const pickView = (v: MapView) => {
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
    if (signedIn) setJoining(false);
  }, [signedIn]);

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

  return (
    <PageShell
      meta={pageMeta('/playground')}
      wide
      art={<SummitArt />}
      intro={
        <p>
          A tester’s journey across Nepal, from the far west to Everest: {CITIES.length} cities, {HUNTS.length} bug hunts and {totalBugs} planted bugs and flags. The further east you go, the harder
          the hunts. Clear every hunt in a city to open the road to the next one, and climb the Top Testers board.
        </p>
      }
    >
      {/* Main column: you, how to play and the map. Sidebar: Top Testers and the map's city panel. */}
      <div className="hz">
        <div className="hz-main">
          <PlayerBar player={player} guest={guest} onSignIn={() => setJoining(true)} ready={ready} syncing={syncing} onChange={refresh} />
          <HowToPlay />

          {note && (
            <p className="hm-note" role="status">
              <Lock className="w-4 h-4" aria-hidden="true" /> {note}
              <button type="button" onClick={() => setNote(null)} aria-label="Dismiss"><X className="w-4 h-4" /></button>
            </p>
          )}

          {!ready ? (
            <div className="m3-stage-fallback" aria-busy="true" />
          ) : view === '3d' ? (
            <Suspense fallback={<div className="m3-stage-fallback" />}>
              <Map3D
                focus={focus}
                onFocus={setFocus}
                onPlay={play}
                panelHost={panelHost}
                controls={<MapViewSwitch view={view} onChange={pickView} />}
                onFail={() => {
                  setView('flat');
                  setNote('The 3D map couldn’t load on this device, so here’s the flat map.');
                }}
              />
            </Suspense>
          ) : (
            <FlatMap focus={focus} onFocus={setFocus} onPlay={play} panelHost={panelHost} controls={<MapViewSwitch view={view} onChange={pickView} />} />
          )}
        </div>

        <div className="hz-side">
          <Leaderboard />
          <div ref={setPanelHost} className="hz-panel" />
        </div>
      </div>

      {((pending && needsSignIn) || (joining && !signedIn)) && (
        <SignInModal player={player} onClose={() => { setPending(null); setJoining(false); }} onSignedIn={refresh} />
      )}
    </PageShell>
  );
}

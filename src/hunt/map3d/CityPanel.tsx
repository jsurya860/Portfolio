import { ArrowRight, Check, Lock, MapPin, Play, Route, Star } from 'lucide-react';
import { DIFFICULTIES, type Difficulty, type WorldId } from '../types';
import { getBest, needToClear } from '../progress';
import { CITIES, type City, type Hunt } from '../journey';
import { cityCleared, cityUnlocked, huntState, levelLabel, worldOf } from '../unlock';

/** The side panel for one city: its hunts, your best, and the road on. */
export default function CityPanel({ city, onPlay, onNext }: {
  city: City;
  onPlay: (world: WorldId, level: Difficulty) => void;
  onNext: (c: City) => void;
}) {
  const index = CITIES.indexOf(city);
  const next = CITIES[index + 1];
  const open = cityUnlocked(city);
  const done = city.hunts.filter((h) => ['cleared', 'perfect'].includes(huntState(h))).length;

  return (
    <div className="hm-city-panel">
      <p className="hm-panel__kicker"><MapPin className="w-3.5 h-3.5" aria-hidden="true" /> Stop {index + 1} of {CITIES.length} · {city.province} Province</p>
      <h2 className="hm-panel__title">{city.name}</h2>
      <p className="hm-panel__text">{city.story[0]}</p>

      {!open && (
        <p className="hm-lock"><Lock className="w-4 h-4" aria-hidden="true" /> Clear every hunt in {CITIES[index - 1]?.name} to open the road here.</p>
      )}

      <ul className="hp-hunts" aria-label={`Hunts in ${city.name}`}>
        {city.hunts.map((h) => <HuntRow key={`${h.world}:${h.level}`} hunt={h} onPlay={onPlay} />)}
      </ul>

      <div className="hp-road">
        <span className="muted small">{done} of {city.hunts.length} cleared here</span>
        {next && (cityCleared(city) ? (
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => onNext(next)}>
            On to {next.name} <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        ) : (
          <span className="muted small">Next: {next.name} (clear all hunts here)</span>
        ))}
        {!next && cityCleared(city) && <strong className="small">You’ve crossed Nepal. Go back for perfect runs.</strong>}
      </div>
    </div>
  );
}

function HuntRow({ hunt, onPlay }: { hunt: Hunt; onPlay: (world: WorldId, level: Difficulty) => void }) {
  const w = worldOf(hunt.world);
  const st = huntState(hunt);
  const best = getBest(hunt.world, hunt.level);
  const count = w.bugs.filter((b) => b.level === hunt.level).length;
  const diff = DIFFICULTIES.find((d) => d.id === hunt.level)!;
  const noun = w.flagMode ? 'flags' : 'bugs';
  return (
    <li className={`hp-hunt is-${st}`} style={{ ['--world' as string]: w.accent }}>
      <span className="hp-hunt__icon" aria-hidden="true">
        {st === 'locked' ? <Lock className="w-4 h-4" /> : st === 'perfect' ? <Star className="w-4 h-4" /> : st === 'cleared' ? <Check className="w-4 h-4" /> : <w.Icon className="w-4 h-4" />}
      </span>
      <div className="hp-hunt__body">
        <p className="hp-hunt__head">
          <strong>{w.name}</strong>
          <span className={`hs-level hs-level--${hunt.level}`}>{levelLabel(hunt.level)}</span>
        </p>
        <p className="muted small">{w.product} · at {hunt.place}</p>
        <p className="muted small">
          {count} {noun} · {diff.points} pts each
          {best ? ` · best ${best.found}/${best.total}, ${best.score} pts` : ''}
          {best && st === 'open' ? ` · find ${needToClear(best.total) - best.found} more to clear` : ''}
        </p>
        <p className="hp-hunt__brief">{w.briefing[hunt.level]}</p>
      </div>
      {st !== 'locked' && (
        <button type="button" className="btn btn--primary btn--sm hp-hunt__play" onClick={() => onPlay(hunt.world, hunt.level)}>
          <Play className="w-4 h-4" aria-hidden="true" /> {best ? 'Again' : 'Play'}
        </button>
      )}
    </li>
  );
}

/** The panel when zoomed out: the whole journey and where to go next. */
export function JourneyPanel({ next, onTravel, onPlay }: {
  next: (Hunt & { city: City }) | null;
  onTravel: (c: City) => void;
  onPlay: (world: WorldId, level: Difficulty) => void;
}) {
  return (
    <div>
      <p className="hm-panel__kicker"><Route className="w-4 h-4" aria-hidden="true" /> Your journey</p>
      <h2 className="hm-panel__title">From the far west to Everest</h2>
      <p className="hm-panel__text">Seven stops, one in each province. Hunts get harder as you go east. Clear every hunt in a city to open the road to the next.</p>
      {next && (
        <div className="hm-next">
          <span className="muted small">Next hunt</span>
          <strong>{next.city.name} · {worldOf(next.world).name} {levelLabel(next.level)}</strong>
          <div className="toolbar">
            <button type="button" className="btn btn--primary btn--sm" onClick={() => onPlay(next.world, next.level)}><Play className="w-4 h-4" aria-hidden="true" /> Play</button>
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => onTravel(next.city)}>Fly there</button>
          </div>
        </div>
      )}
      <ol className="hm-cities">
        {CITIES.map((c, i) => {
          const open = cityUnlocked(c);
          const cleared = c.hunts.filter((h) => ['cleared', 'perfect'].includes(huntState(h))).length;
          return (
            <li key={c.id}>
              <button type="button" onClick={() => onTravel(c)} disabled={!open}>
                <span className={`hm-cities__dot ${cityCleared(c) ? 'is-done' : ''}`} aria-hidden="true">{open ? i + 1 : <Lock className="w-3 h-3" />}</span>
                <span><strong>{c.name}</strong> <span className="muted small">{c.province}</span></span>
                <span className="muted small">{open ? `${cleared}/${c.hunts.length}` : 'Locked'}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

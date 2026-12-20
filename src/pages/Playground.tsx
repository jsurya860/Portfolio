import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CheckCircle2, Crosshair, MousePointerClick, Search, Trophy } from 'lucide-react';
import PageShell from './PageShell';
import Mission from '../hunt/Mission';
import { WORLDS, findWorld } from '../hunt/worlds';
import { DIFFICULTIES, type Difficulty } from '../hunt/types';
import { getBest } from '../hunt/progress';
import { pageMeta } from '../lib/seo';
import '../hunt/hunt.css';

const LEVELS = DIFFICULTIES.map((d) => d.id);

export default function Playground() {
  const [params, setParams] = useSearchParams();
  const world = findWorld(params.get('w'));
  const levelParam = params.get('l') as Difficulty | null;
  const level: Difficulty = levelParam && LEVELS.includes(levelParam) ? levelParam : 'easy';
  const [, refresh] = useState(0);

  const play = (w: string, l: Difficulty) => {
    setParams({ w, l });
    window.scrollTo({ top: 0 });
  };
  const exit = () => {
    setParams({});
    refresh((n) => n + 1);
  };

  useEffect(() => {
    if (world) window.scrollTo({ top: 0 });
  }, [world]);

  if (world) {
    return (
      <PageShell meta={pageMeta('/playground')} wide hideHead hideCta>
        <Mission world={world} level={level} onExit={exit} onLevel={(l) => play(world.id, l)} />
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
          {['One', 'Two', 'Three', 'Four', 'Five'][WORLDS.length - 1]} worlds, four levels each, {totalBugs} bugs and flags planted on purpose. Explore each app like a real tester. When something is wrong,
          point the Bug lens at it and file your report right there.
        </p>
      }
    >
      <section className="hs-how" aria-label="How it works">
        <div><Search className="w-5 h-5" aria-hidden="true" /><strong>Explore</strong><span>Read the requirements (that’s your expected result), then use the app and break things on purpose.</span></div>
        <div><Crosshair className="w-5 h-5" aria-hidden="true" /><strong>Aim</strong><span>Press <kbd>B</kbd> (or hold <kbd>Alt</kbd>) to turn on the Bug lens.</span></div>
        <div><MousePointerClick className="w-5 h-5" aria-hidden="true" /><strong>Report</strong><span>Click the bug. Your steps are already filled in. Add severity, expected and actual.</span></div>
        <div><Trophy className="w-5 h-5" aria-hidden="true" /><strong>Score</strong><span>Points per level, a bonus for a good report, −2 for a false alarm.</span></div>
      </section>

      {totalFound > 0 && (
        <p className="hs-progress-line">
          <CheckCircle2 className="w-4 h-4" aria-hidden="true" /> You’ve found {totalFound} of {totalBugs} so far.
        </p>
      )}

      <div className="hs-worlds">
        {WORLDS.map((w) => {
          const done = LEVELS.reduce((t, l) => t + (getBest(w.id, l)?.found ?? 0), 0);
          return (
            <article key={w.id} className="hs-world" style={{ ['--world' as string]: w.accent }}>
              <div className="hs-world__art" aria-hidden="true">
                <w.Icon className="hs-world__icon" />
                <span className="hs-world__grid" />
              </div>
              <div className="hs-world__body">
                <p className="hs-world__kicker">{w.name}</p>
                <h2 className="hs-world__name">{w.product}</h2>
                <p className="hs-world__tag">{w.tagline}</p>
                <p className="hs-world__blurb">{w.blurb}</p>
                <div className="hs-world__levels">
                  {DIFFICULTIES.map((d) => {
                    const count = w.bugs.filter((b) => b.level === d.id).length;
                    const best = getBest(w.id, d.id);
                    const cleared = best && best.found === count;
                    return (
                      <button
                        key={d.id}
                        type="button"
                        className={`hs-lvl hs-level--${d.id} ${cleared ? 'is-cleared' : ''}`}
                        onClick={() => play(w.id, d.id)}
                        title={d.blurb}
                      >
                        <span className="hs-lvl__name">{d.label}</span>
                        <span className="hs-lvl__meta">
                          {best ? `${best.found}/${count}` : `${count} ${w.flagMode ? 'flags' : 'bugs'}`}
                          {cleared && <CheckCircle2 className="w-3.5 h-3.5" aria-label="cleared" />}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <div className="hs-world__foot">
                  <div className="hs-world__bar" aria-label={`${done} of ${w.bugs.length} found`}>
                    <span style={{ width: `${(done / w.bugs.length) * 100}%` }} />
                  </div>
                  <span className="muted small">{done}/{w.bugs.length}</span>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      <section className="hs-levels-key" aria-label="Difficulty levels">
        {DIFFICULTIES.map((d) => (
          <div key={d.id}>
            <span className={`hs-level hs-level--${d.id}`}>{d.label}</span>
            <span className="muted small">{d.blurb} {d.points} points a bug.</span>
          </div>
        ))}
      </section>
    </PageShell>
  );
}

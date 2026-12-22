import { useState } from 'react';
import { ChevronDown, ChevronUp, Map as MapIcon } from 'lucide-react';

const HIDE_KEY = 'bug-hunt-howto-hidden';

const STEPS = [
  { title: 'Explore', text: <>Read the requirements (your expected result), then break the app on purpose.</> },
  { title: 'Aim', text: <>Press <kbd>B</kbd> or hold <kbd>Alt</kbd> to turn on the Bug lens.</> },
  { title: 'Report', text: <>Click the bug. Steps are filled in; add severity, expected and actual.</> },
  { title: 'Travel', text: <>Find half a hunt’s bugs to clear it. Clear a city to move east.</> },
];

/** The four steps as one numbered strip. Players can hide it, and the choice is remembered. */
export default function HowToPlay() {
  const [hidden, setHidden] = useState(() => {
    try {
      return localStorage.getItem(HIDE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const toggle = () => {
    const next = !hidden;
    setHidden(next);
    try {
      if (next) localStorage.setItem(HIDE_KEY, '1');
      else localStorage.removeItem(HIDE_KEY);
    } catch {
      /* storage blocked */
    }
  };

  return (
    <section className={`hs-steps${hidden ? ' is-hidden' : ''}`} aria-labelledby="hs-steps-title">
      <div className="hs-steps__head">
        <h2 id="hs-steps-title"><MapIcon className="w-5 h-5" aria-hidden="true" /> How to play</h2>
        <button type="button" className="hs-steps__toggle" onClick={toggle} aria-expanded={!hidden} aria-controls="hs-steps-list">
          {hidden ? <>Show <ChevronDown className="w-4 h-4" aria-hidden="true" /></> : <>Hide <ChevronUp className="w-4 h-4" aria-hidden="true" /></>}
        </button>
      </div>
      {!hidden && (
        <ol id="hs-steps-list" className="hs-steps__list">
          {STEPS.map((s, i) => (
            <li key={s.title}>
              <span className="hs-steps__num" aria-hidden="true">{i + 1}</span>
              <strong>{s.title}</strong>
              {i < STEPS.length - 1 && <span className="hs-steps__line" aria-hidden="true" />}
              <span className="hs-steps__text">{s.text}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

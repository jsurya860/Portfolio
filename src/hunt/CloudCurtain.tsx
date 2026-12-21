import { useEffect, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import './clouds.css';

/*
 * A bank of clouds that covers the view and then parts left and right,
 * as if you were dropping through them. `open` false = covered.
 * With reduced motion the clouds simply fade.
 */

const PUFFS: { x: number; y: number; s: number; side: 'l' | 'r' }[] = [
  { x: 8, y: 18, s: 62, side: 'l' }, { x: 22, y: 52, s: 78, side: 'l' }, { x: 4, y: 80, s: 66, side: 'l' },
  { x: 30, y: 12, s: 58, side: 'l' }, { x: 38, y: 70, s: 72, side: 'l' }, { x: 44, y: 36, s: 64, side: 'l' },
  { x: 92, y: 20, s: 64, side: 'r' }, { x: 78, y: 54, s: 80, side: 'r' }, { x: 96, y: 82, s: 64, side: 'r' },
  { x: 70, y: 14, s: 60, side: 'r' }, { x: 62, y: 74, s: 70, side: 'r' }, { x: 56, y: 40, s: 66, side: 'r' },
];

export default function CloudCurtain({ open, onOpened }: { open: boolean; onOpened?: () => void }) {
  const reduce = useReducedMotion();
  const [gone, setGone] = useState(open);

  useEffect(() => {
    if (!open) {
      setGone(false);
      return;
    }
    const t = window.setTimeout(() => {
      setGone(true);
      onOpened?.();
    }, reduce ? 300 : 1500);
    return () => window.clearTimeout(t);
    // onOpened is a callback for this opening only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, reduce]);

  if (gone && open) return null;
  return (
    <div className={`cc ${open ? 'is-open' : 'is-closed'} ${reduce ? 'is-calm' : ''}`} aria-hidden="true">
      <div className="cc__haze" />
      {PUFFS.map((p, i) => (
        <span
          key={i}
          className={`cc__puff cc__puff--${p.side}`}
          style={{ left: `${p.x}%`, top: `${p.y}%`, width: `${p.s}vmax`, height: `${p.s * 0.62}vmax`, transitionDelay: `${(i % 6) * 40}ms` }}
        />
      ))}
    </div>
  );
}

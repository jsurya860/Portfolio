import { useLayoutEffect, useRef, useState } from 'react';

/** Where the seven stops sit along the trail (0 = far west, 1 = the summit). */
const STOPS = [0, 0.17, 0.33, 0.49, 0.64, 0.78, 0.9];

/** The artwork is 1600 × 534; drawn here at 600 wide. */
const W = 600;
const H = 200;
const IMG_H = (W * 534) / 1600;
/** Everest's summit in the artwork. */
const TOP = { x: 455.5, y: 70.5 };

/**
 * Header art for Bug Hunt: the Himalaya, a dotted trail from the far west up
 * to Everest, and a tester planting a flag on the summit. Decorative only.
 */
export default function SummitArt() {
  const trail = useRef<SVGPathElement>(null);
  const [dots, setDots] = useState<[number, number][]>([]);

  useLayoutEffect(() => {
    const p = trail.current;
    if (!p) return;
    const len = p.getTotalLength();
    setDots(STOPS.map((t) => {
      const pt = p.getPointAtLength(len * t);
      return [pt.x, pt.y];
    }));
  }, []);

  return (
    <svg className="summit-art" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMaxYMax meet" role="presentation" focusable="false">
      <image className="sa-mountains" href="/assets/hunt/himalaya.webp" x="0" y={H - IMG_H} width={W} height={IMG_H} preserveAspectRatio="none" />

      {/* Trail: far west, along the foothills, up to the top */}
      <path ref={trail} className="sa-trail" d={`M12 196C70 189 120 179 170 169S258 148 300 138S372 120 400 110S440 88 ${TOP.x} ${TOP.y + 1}`} />
      {dots.map(([x, y], i) => (
        <circle key={i} className={`sa-stop${i === 0 ? ' is-start' : ''}`} cx={x} cy={y} r={i === 0 ? 4.5 : 3.5} style={{ animationDelay: `${0.15 * i}s` }} />
      ))}

      {/* Tester on the summit holding the flag (drawn with the feet at 390,40, moved to the summit) */}
      <g className="sa-climber" transform={`translate(${TOP.x - 390} ${TOP.y - 40})`}>
        <line x1="397" y1="4" x2="397" y2="40" className="sa-pole" />
        <path className="sa-flag" d="M397.5 4.5L416 9L410 13L416 17L397.5 20Z" />
        <circle cx="389" cy="19.5" r="3.4" className="sa-body-fill" />
        <path className="sa-body" d="M389 23.5V32M389 25.5L396.5 21M389 25.5L384 30.5M389 32L385.5 40M389 32L392.5 40" />
      </g>

      <text x={TOP.x + 30} y={TOP.y - 14} className="sa-label">Everest</text>
      <text x={TOP.x + 30} y={TOP.y - 2} className="sa-label sa-label--sub">8,849 m</text>
      <text x="10" y="182" className="sa-label">Far west</text>
    </svg>
  );
}

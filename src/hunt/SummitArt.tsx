import { useId, useLayoutEffect, useMemo, useRef, useState } from 'react';

/** Where the seven stops sit along the trail (0 = far west, 1 = the summit). */
const STOPS = [0, 0.17, 0.33, 0.49, 0.64, 0.78, 0.9];

const W = 520;
const H = 280;
type Pt = [number, number];

/** Small seeded random generator, so the range looks the same on every visit. */
function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A jagged ridge between two points that never rises above either end, so peaks stay peaks. */
function ridge(a: Pt, b: Pt, depth: number, rough: number, rand: () => number): Pt[] {
  if (depth === 0) return [a];
  const top = Math.min(a[1], b[1]);
  const mid: Pt = [(a[0] + b[0]) / 2, Math.max(top + 1, (a[1] + b[1]) / 2 + (rand() - 0.5) * rough * (b[0] - a[0]))];
  return [...ridge(a, mid, depth - 1, rough, rand), ...ridge(mid, b, depth - 1, rough, rand)];
}

function line(anchors: Pt[], depth: number, rough: number, rand: () => number): Pt[] {
  const pts: Pt[] = [];
  for (let i = 0; i < anchors.length - 1; i++) pts.push(...ridge(anchors[i], anchors[i + 1], depth, rough, rand));
  pts.push(anchors[anchors.length - 1]);
  return pts;
}

const d = (pts: Pt[]) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('');
const closed = (pts: Pt[]) => `${d(pts)}L${W} ${H}L0 ${H}Z`;

/** Points on a crooked line from a to b (used for gullies and spines). */
function crooked(a: Pt, b: Pt, steps: number, wobble: number, rand: () => number): Pt[] {
  const pts: Pt[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const edge = i === 0 || i === steps ? 0 : 1;
    pts.push([a[0] + (b[0] - a[0]) * t + (rand() - 0.5) * wobble * edge, a[1] + (b[1] - a[1]) * t]);
  }
  return pts;
}

const path = (pts: Pt[]) => `${d(pts)}Z`;

/**
 * A range: its silhouette, a snowcap on every peak that rises above the
 * snowline (with ragged fingers running down), and the shaded east face of
 * each peak, between the ridge and a crooked spine.
 */
function range(anchors: Pt[], snowline: number, seed: number, rough = 0.38) {
  const rand = rng(seed);
  const sil = line(anchors, 5, rough, rand);
  const shade: string[] = [];
  const snow: string[] = [];
  anchors.forEach((p, i) => {
    const prev = anchors[i - 1];
    const next = anchors[i + 1];
    if (!prev || !next || p[1] >= prev[1] || p[1] >= next[1]) return; // only peaks
    const at = sil.findIndex(([x]) => x >= p[0]);

    // Snowcap: the ridge near the top, closed by a ragged lower edge.
    const cap = snowline > p[1] ? (snowline - p[1]) * 0.75 + 8 : 0;
    if (cap > 0) {
      let l = at;
      let r = at;
      while (l > 0 && sil[l - 1][1] < p[1] + cap && sil[l - 1][0] > prev[0]) l--;
      while (r < sil.length - 1 && sil[r + 1][1] < p[1] + cap && sil[r + 1][0] < next[0]) r++;
      const top = sil.slice(l, r + 1);
      const [xr, yr] = sil[r];
      const [xl, yl] = sil[l];
      const n = 9;
      const edge: Pt[] = [];
      for (let k = 1; k < n; k++) {
        const t = k / n;
        const w = Math.sin(Math.PI * t);
        const deep = p[1] + cap * (k % 2 ? 0.95 + rand() * 0.35 : 0.55 + rand() * 0.2);
        edge.push([xr + (xl - xr) * t + (rand() - 0.5) * 4, (yr + (yl - yr) * t) * (1 - w) + deep * w]);
      }
      snow.push(path([...top, ...edge]));
    }

    // Shaded face: summit, down the ridge to the valley, down the gully, back up the spine.
    const face = sil.filter(([x]) => x >= p[0] && x <= next[0]);
    const footX = p[0] + (next[0] - p[0]) * 0.55;
    const gully = crooked(next, [next[0] - (next[0] - p[0]) * 0.12, H], 8, 5, rand);
    const spine = crooked([footX, H], p, 10, 7, rand);
    shade.push(path([...face, ...gully.slice(1), ...spine.slice(1, -1)]));
  });
  return { body: closed(sil), snow, shade };
}

/**
 * Header art for Bug Hunt: the Himalaya rising to Everest, a dotted trail from
 * the far west to the top, and a tester planting a flag on the summit. Decorative only.
 */
export default function SummitArt() {
  const uid = useId().replace(/:/g, '');
  const trail = useRef<SVGPathElement>(null);
  const [dots, setDots] = useState<Pt[]>([]);

  const art = useMemo(() => ({
    far: range([[0, 150], [52, 104], [96, 128], [150, 84], [204, 112], [252, 72], [300, 102], [338, 66], [372, 88], [424, 58], [468, 50], [520, 86]], 96, 7, 0.32),
    main: range([[0, 196], [42, 150], [74, 172], [116, 126], [156, 158], [204, 108], [244, 142], [292, 94], [330, 122], [362, 96], [390, 40], [428, 92], [456, 66], [492, 106], [520, 98]], 112, 21),
    hills: range([[0, 236], [70, 214], [130, 230], [200, 206], [270, 226], [340, 204], [410, 222], [470, 208], [520, 218]], 0, 3, 0.18),
    near: range([[0, 258], [90, 244], [180, 254], [260, 240], [350, 252], [440, 238], [520, 248]], 0, 5, 0.12),
  }), []);

  useLayoutEffect(() => {
    const p = trail.current;
    if (!p) return;
    const len = p.getTotalLength();
    setDots(STOPS.map((t) => {
      const pt = p.getPointAtLength(len * t);
      return [pt.x, pt.y];
    }));
  }, []);

  const layer = (key: 'far' | 'main', cls: string) => {
    const r = art[key];
    const clip = `${uid}-${key}`;
    return (
      <g className={cls}>
        <clipPath id={clip}><path d={r.body} /></clipPath>
        <path className="sa-rock" d={r.body} />
        <g clipPath={`url(#${clip})`}>
          {r.snow.map((s, i) => <path key={`s${i}`} className="sa-snow" d={s} />)}
          {r.shade.map((s, i) => <path key={i} className="sa-shade" d={s} fill={`url(#${uid}-shade)`} />)}
        </g>
      </g>
    );
  };

  return (
    <svg className="summit-art" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMaxYMax meet" role="presentation" focusable="false">
      <defs>
        {/* Shadows fade out lower down, where the mist sits */}
        <linearGradient id={`${uid}-shade`} gradientUnits="userSpaceOnUse" x1="0" y1="40" x2="0" y2="215">
          <stop offset="0" className="sa-shade-0" />
          <stop offset="1" className="sa-shade-1" />
        </linearGradient>
        <linearGradient id={`${uid}-mist`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className="sa-mist-0" />
          <stop offset="1" className="sa-mist-1" />
        </linearGradient>
      </defs>

      <circle className="sa-sun" cx="470" cy="70" r="28" />

      {layer('far', 'sa-range sa-range--far')}
      <rect x="0" y="110" width={W} height="110" fill={`url(#${uid}-mist)`} />
      {layer('main', 'sa-range sa-range--main')}
      <rect x="0" y="140" width={W} height="90" fill={`url(#${uid}-mist)`} />

      <path className="sa-hills" d={art.hills.body} />
      <path className="sa-near" d={art.near.body} />

      {/* Trail: far west to the top */}
      <path ref={trail} className="sa-trail" d="M16 262C78 252 110 234 160 236S238 216 280 206S334 178 350 150S374 92 390 41" />
      {dots.map(([x, y], i) => (
        <circle key={i} className={`sa-stop${i === 0 ? ' is-start' : ''}`} cx={x} cy={y} r={i === 0 ? 4.5 : 3.5} style={{ animationDelay: `${0.15 * i}s` }} />
      ))}

      {/* Tester on the summit holding the flag */}
      <g className="sa-climber" transform="translate(390 40) scale(1.35) translate(-390 -40)">
        <line x1="397" y1="4" x2="397" y2="40" className="sa-pole" />
        <path className="sa-flag" d="M397.5 4.5L416 9L410 13L416 17L397.5 20Z" />
        <circle cx="389" cy="19.5" r="3.4" className="sa-body-fill" />
        <path className="sa-body" d="M389 23.5V32M389 25.5L396.5 21M389 25.5L384 30.5M389 32L385.5 40M389 32L392.5 40" />
      </g>

      <text x="414" y="40" className="sa-label">Everest</text>
      <text x="414" y="53" className="sa-label sa-label--sub">8,849 m</text>
      <text x="10" y="248" className="sa-label">Far west</text>
    </svg>
  );
}

import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode, type PointerEvent as RPointerEvent } from 'react';
import { Check, Lock, Maximize2, Minus, Plus } from 'lucide-react';
import type { Difficulty, WorldId } from '../types';
import { PROGRESS_EVENT } from '../progress';
import { CITIES, COMING_SOON, type City, type LngLat } from '../journey';
import { cityCleared, cityUnlocked, currentCity, huntState, worldOf } from '../unlock';
import { NEPAL_OUTLINE, PROVINCES, type Ring } from '../map3d/nepalGeo';
import SidePanel from './SidePanel';
import CityPanel from '../map3d/CityPanel';
import { track } from '../../lib/analytics';
import '../map3d/map3d.css';
import './flat.css';

/*
 * The flat political map, styled after the Survey Department's "Map of Nepal
 * (Political and Administrative)": pastel province fills, a red international
 * boundary, dashed province lines, graticule and compass. Plain SVG, so it
 * works without WebGL. Drag to move, wheel or +/- to zoom, double-click to
 * zoom in. Cities are buttons; the side panel shows the selected city's hunts.
 */

// Equirectangular projection, scaled for latitude so Nepal isn't stretched.
const K = 130;
const COS = Math.cos((28.3 * Math.PI) / 180);
const PAD = 26;
const LON0 = 80.0;
const LAT0 = 30.55;
const W = (88.3 - LON0) * K * COS + PAD * 2;
const H = (LAT0 - 26.3) * K + PAD * 2;
const P = ([lon, lat]: LngLat | [number, number]): [number, number] => [PAD + (lon - LON0) * K * COS, PAD + (LAT0 - lat) * K];
const path = (ring: Ring) => ring.map((pt, i) => `${i ? 'L' : 'M'}${P(pt).map((n) => n.toFixed(1)).join(',')}`).join('') + 'Z';

/** Colours of the official map: pink, lavender, green. */
const FILL: Record<string, string> = {
  Sudurpashchim: '#f7d3dc',
  Karnali: '#d9d6f5',
  Lumbini: '#d3efd0',
  Gandaki: '#f7d3dc',
  Bagmati: '#d9d6f5',
  Madhesh: '#d3efd0',
  Koshi: '#f7d3dc',
};

/** Where each province's name sits (lon, lat), clear of the city pins. */
const PROVINCE_LABEL: Record<string, LngLat> = {
  Sudurpashchim: [80.85, 29.45],
  Karnali: [82.35, 29.05],
  Lumbini: [82.95, 27.95],
  Gandaki: [84.05, 28.55],
  Bagmati: [85.6, 27.95],
  Madhesh: [85.6, 26.95],
  Koshi: [87.3, 27.25],
};

/** Labelled peaks; `left` puts the name on the left of the triangle. */
const PEAKS: { name: string; at: LngLat; h: string; left?: boolean }[] = [
  { name: 'Sagarmatha (Everest)', at: [86.925, 27.988], h: '8848.86' },
  { name: 'Kanchenjunga', at: [88.147, 27.703], h: '8586', left: true },
  { name: 'Dhaulagiri', at: [83.495, 28.697], h: '8167', left: true },
];

/** A gentle curve between two cities, bowing to the north of the line. */
function leg(a: LngLat, b: LngLat): string {
  const [x1, y1] = P(a);
  const [x2, y2] = P(b);
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const bow = Math.min(40, len * 0.18);
  const cx = mx + (dy / len) * bow;
  const cy = my - (Math.abs(dx) / len) * bow;
  return `M${x1.toFixed(1)},${y1.toFixed(1)} Q${cx.toFixed(1)},${cy.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}`;
}

type Box = { x: number; y: number; w: number; h: number };
const FULL: Box = { x: 0, y: 0, w: W, h: H };
const MIN_W = W / 8;

function clamp(b: Box): Box {
  const w = Math.max(MIN_W, Math.min(W, b.w));
  const h = (w / W) * H;
  return { w, h, x: Math.max(0, Math.min(W - w, b.x)), y: Math.max(0, Math.min(H - h, b.y)) };
}

export default function FlatMap({ focus, onFocus, onPlay, controls, panelHost }: {
  focus: string | null;
  onFocus: (id: string | null) => void;
  onPlay: (world: WorldId, level: Difficulty) => void;
  /** Extra controls drawn inside the map (the 3D / Flat switch). */
  controls?: ReactNode;
  /** Where to draw the side panel (the page's sidebar). Next to the map when missing. */
  panelHost?: HTMLElement | null;
}) {
  const [, setTick] = useState(0);
  const [box, setBox] = useState<Box>(FULL);
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef<{ x: number; y: number; box: Box; moved: boolean; id: number } | null>(null);
  const city: City = CITIES.find((c) => c.id === focus) ?? currentCity();

  useEffect(() => {
    const bump = () => setTick((n) => n + 1);
    window.addEventListener(PROGRESS_EVENT, bump);
    return () => window.removeEventListener(PROGRESS_EVENT, bump);
  }, []);

  const provinces = useMemo(() => PROVINCES.map((p) => ({ name: p.name, d: path(p.ring) })), []);
  const outline = useMemo(() => path(NEPAL_OUTLINE), []);
  const legs = useMemo(() => CITIES.slice(1).map((c, i) => ({ from: CITIES[i], to: c, d: leg(CITIES[i].at, c.at) })), []);
  const graticule = useMemo(() => {
    const lines: { d: string; label: string; at: [number, number]; v: boolean }[] = [];
    for (let lon = 81; lon <= 88; lon++) {
      const [x] = P([lon, 0]);
      lines.push({ d: `M${x},0V${H}`, label: `${lon}°E`, at: [x + 3, H - 6], v: true });
    }
    for (let lat = 27; lat <= 30; lat++) {
      const [, y] = P([0, lat]);
      lines.push({ d: `M0,${y}H${W}`, label: `${lat}°N`, at: [4, y - 3], v: false });
    }
    return lines;
  }, []);

  // Sizes stay the same on screen whatever the zoom, and grow a little on small screens.
  const [boost, setBoost] = useState(1);
  useEffect(() => {
    const el = svg.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(([e]) => setBoost(Math.max(1, Math.min(1.9, 720 / Math.max(1, e.contentRect.width)))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const s = (box.w / W) * boost;

  /** Converts a screen point to map units. */
  const toMap = (clientX: number, clientY: number): [number, number] => {
    const r = svg.current!.getBoundingClientRect();
    return [box.x + ((clientX - r.left) / r.width) * box.w, box.y + ((clientY - r.top) / r.height) * box.h];
  };

  const zoomAt = (factor: number, at?: [number, number]) => {
    setBox((b) => {
      const [cx, cy] = at ?? [b.x + b.w / 2, b.y + b.h / 2];
      const w = Math.max(MIN_W, Math.min(W, b.w / factor));
      const h = (w / W) * H;
      return clamp({ w, h, x: cx - ((cx - b.x) / b.w) * w, y: cy - ((cy - b.y) / b.h) * h });
    });
  };

  // Wheel zoom needs a non-passive listener to stop the page scrolling.
  useEffect(() => {
    const el = svg.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const r = el.getBoundingClientRect();
      setBox((b) => {
        const cx = b.x + ((e.clientX - r.left) / r.width) * b.w;
        const cy = b.y + ((e.clientY - r.top) / r.height) * b.h;
        const factor = e.deltaY < 0 ? 1.2 : 1 / 1.2;
        const w = Math.max(MIN_W, Math.min(W, b.w / factor));
        const h = (w / W) * H;
        return clamp({ w, h, x: cx - ((cx - b.x) / b.w) * w, y: cy - ((cy - b.y) / b.h) * h });
      });
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  const down = (e: RPointerEvent<SVGSVGElement>) => {
    if (e.button !== 0) return;
    drag.current = { x: e.clientX, y: e.clientY, box, moved: false, id: e.pointerId };
  };
  const move = (e: RPointerEvent<SVGSVGElement>) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.moved && Math.hypot(dx, dy) < 5) return;
    if (!d.moved) {
      d.moved = true;
      svg.current?.setPointerCapture(d.id);
    }
    const r = svg.current!.getBoundingClientRect();
    setBox(clamp({ ...d.box, x: d.box.x - (dx / r.width) * d.box.w, y: d.box.y - (dy / r.height) * d.box.h }));
  };
  const up = () => {
    const d = drag.current;
    if (d?.moved && svg.current?.hasPointerCapture(d.id)) svg.current.releasePointerCapture(d.id);
    // Let the click that ends a drag know it was a drag.
    window.setTimeout(() => (drag.current = null), 0);
  };
  const wasDrag = () => !!drag.current?.moved;

  const pick = (c: City) => {
    if (wasDrag()) return;
    onFocus(c.id);
    track('map_city', { city: c.id, view: 'flat' });
  };
  const keyPick = (c: City) => (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onFocus(c.id);
    }
  };

  const vb = `${box.x.toFixed(1)} ${box.y.toFixed(1)} ${box.w.toFixed(1)} ${box.h.toFixed(1)}`;

  return (
    <div className={`hm fm${panelHost ? ' is-solo' : ''}`}>
      <div className="fm-stage">
        {controls}
        <svg
          ref={svg}
          className="fm-svg"
          style={{ aspectRatio: `${W.toFixed(0)} / ${H.toFixed(0)}` }}
          viewBox={vb}
          role="img"
          aria-label="Political map of Nepal with the seven provinces and the seven cities of the journey"
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
          onDoubleClick={(e) => zoomAt(1.6, toMap(e.clientX, e.clientY))}
        >
          <rect x={0} y={0} width={W} height={H} className="fm-sea" />
          <g className="fm-grat">
            {graticule.map((g) => (
              <g key={g.label}>
                <path d={g.d} strokeWidth={0.6 * s} />
                <text x={g.at[0]} y={g.at[1]} fontSize={9 * s}>{g.label}</text>
              </g>
            ))}
          </g>
          <text className="fm-country" x={P([85.2, 30.0])[0]} y={P([85.2, 30.0])[1]} fontSize={15 * s} letterSpacing={14 * s}>CHINA (TIBET)</text>
          <text className="fm-country" x={P([82.3, 26.75])[0]} y={P([82.3, 26.75])[1]} fontSize={15 * s} letterSpacing={14 * s}>INDIA</text>
          <text className="fm-country" x={P([86.2, 26.42])[0]} y={P([86.2, 26.42])[1]} fontSize={15 * s} letterSpacing={14 * s}>INDIA</text>

          {provinces.map((p) => (
            <path key={p.name} d={p.d} fill={FILL[p.name]} className="fm-prov" strokeWidth={1 * s} strokeDasharray={`${6 * s} ${3 * s} ${1.5 * s} ${3 * s}`} />
          ))}
          <path d={outline} className="fm-border" strokeWidth={2.6 * s} />

          {provinces.map((p) => {
            const [x, y] = P(PROVINCE_LABEL[p.name]);
            return <text key={p.name} className="fm-prov-label" x={x} y={y} fontSize={14 * s}>{p.name} Province</text>;
          })}

          {PEAKS.map((pk) => {
            const [x, y] = P(pk.at);
            return (
              <g key={pk.name} className="fm-peak">
                <path d={`M${x},${y - 6 * s}L${x + 5 * s},${y + 3 * s}L${x - 5 * s},${y + 3 * s}Z`} />
                <text x={pk.left ? x - 7 * s : x + 7 * s} y={y + 3 * s} fontSize={8.5 * s} textAnchor={pk.left ? 'end' : 'start'}>{pk.name} ({pk.h} m)</text>
              </g>
            );
          })}

          {legs.map((l) => {
            // Travelled roads are gold, the road just opened marches, roads ahead are dotted.
            const state = !cityCleared(l.from) ? 'ahead' : cityCleared(l.to) ? 'done' : 'next';
            return (
              <g key={l.to.id} className={`fm-leg is-${state}`}>
                {state === 'done' && <path d={l.d} className="fm-leg__glow" strokeWidth={7 * s} />}
                <path d={l.d} strokeWidth={(state === 'ahead' ? 2 : 3.2) * s} strokeDasharray={state === 'ahead' ? `${1 * s} ${6 * s}` : state === 'next' ? `${9 * s} ${7 * s}` : undefined} style={{ ['--dash' as string]: `${-16 * s}` }} />
              </g>
            );
          })}

          {COMING_SOON.map((c) => {
            const [x, y] = P(c.at);
            return (
              <g key={c.id} className="fm-soon">
                <circle cx={x} cy={y} r={8 * s} strokeWidth={1.4 * s} strokeDasharray={`${3 * s} ${2 * s}`} />
                <text x={x} y={y + 19 * s} fontSize={9 * s}>{c.name}: soon</text>
              </g>
            );
          })}

          {CITIES.map((c, i) => {
            const [x, y] = P(c.at);
            const open = cityUnlocked(c);
            const done = cityCleared(c);
            const here = c.id === city.id;
            const state = done ? 'done' : open ? 'open' : 'locked';
            const cleared = c.hunts.filter((h) => ['cleared', 'perfect'].includes(huntState(h))).length;
            const above = c.id === 'rara';
            return (
              <g
                key={c.id}
                className={`fm-city is-${state} ${here ? 'is-here' : ''}`}
                role="button"
                tabIndex={0}
                aria-pressed={here}
                aria-label={`${i + 1}. ${c.name}, ${c.province} Province. ${done ? 'Cleared' : open ? `Open, ${cleared} of ${c.hunts.length} cleared` : 'Locked'}. Hunts: ${c.hunts.map((h) => worldOf(h.world).name).join(', ')}.`}
                onClick={() => pick(c)}
                onKeyDown={keyPick(c)}
              >
                {here && <circle cx={x} cy={y} r={17 * s} className="fm-city__halo" />}
                <circle cx={x} cy={y} r={11 * s} strokeWidth={2 * s} className="fm-city__dot" />
                <text x={x} y={y + 3.6 * s} fontSize={10.5 * s} className="fm-city__num">{done ? '✓' : open ? i + 1 : ''}</text>
                {!open && (
                  <g transform={`translate(${x - 5 * s} ${y - 5.5 * s}) scale(${(10 / 24) * s})`} className="fm-city__lock">
                    <rect x="5" y="11" width="14" height="10" rx="2" />
                    <path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" />
                  </g>
                )}
                <text x={x} y={above ? y - 18 * s : y + 25 * s} fontSize={12 * s} className="fm-city__name">{c.name}</text>
              </g>
            );
          })}

          {/* Compass */}
          <g transform={`translate(${box.x + box.w - 30 * s} ${box.y + 86 * s}) scale(${s})`} className="fm-compass" aria-hidden="true">
            <path d="M0,-22L6,4L0,0L-6,4Z" />
            <text y={-26} fontSize={11}>N</text>
          </g>
          {/* Scale bar: 100 km */}
          <g transform={`translate(${box.x + 16 * s} ${box.y + box.h - 18 * s})`} className="fm-scale" aria-hidden="true">
            <rect width={(K * 100) / 111.32} height={4 * s} />
            <text y={-5 * s} fontSize={9 * s}>100 km</text>
          </g>
        </svg>

        <div className="fm-zoom" role="group" aria-label="Zoom">
          <button type="button" onClick={() => zoomAt(1.5)} aria-label="Zoom in" title="Zoom in"><Plus className="w-4 h-4" /></button>
          <button type="button" onClick={() => zoomAt(1 / 1.5)} aria-label="Zoom out" title="Zoom out"><Minus className="w-4 h-4" /></button>
          <button type="button" onClick={() => setBox(FULL)} aria-label="Show all of Nepal" title="Show all of Nepal"><Maximize2 className="w-4 h-4" /></button>
        </div>

        <ul className="fm-legend" aria-label="Legend">
          <li><i className="fm-key fm-key--border" /> International boundary</li>
          <li><i className="fm-key fm-key--prov" /> Province boundary</li>
          <li><i className="fm-key fm-key--dot is-done"><Check className="w-2.5 h-2.5" /></i> Cleared</li>
          <li><i className="fm-key fm-key--dot is-open" /> Open</li>
          <li><i className="fm-key fm-key--dot is-locked"><Lock className="w-2.5 h-2.5" /></i> Locked</li>
        </ul>
        <p className="fm-credit">Border: Survey Department of Nepal via geoBoundaries (CC BY 3.0 IGO)</p>
      </div>

      <SidePanel host={panelHost}>
        <CityPanel city={city} onPlay={onPlay} onNext={(c) => onFocus(c.id)} />
      </SidePanel>
    </div>
  );
}

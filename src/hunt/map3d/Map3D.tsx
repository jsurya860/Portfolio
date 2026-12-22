import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useReducedMotion } from 'framer-motion';
import { Map as MLMap, Marker, NavigationControl, LngLatBounds, setWorkerUrl, type GeoJSONSource, type MapOptions } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import 'maplibre-gl/dist/maplibre-gl.css';
import { Check, Clapperboard, Compass, Lock, Map as MapIcon, Move, Plane, Rotate3d, SkipForward, Star, Volume2, VolumeX } from 'lucide-react';
import type { Difficulty, WorldId } from '../types';
import { PROGRESS_EVENT } from '../progress';
import { CITIES, COMING_SOON, type City, type LngLat } from '../journey';
import { cityCleared, cityUnlocked, huntState, nextHunt, currentCity, levelLabel, worldOf } from '../unlock';
import { NEPAL_OUTLINE, PROVINCES } from './nepalGeo';
import CloudCurtain from '../CloudCurtain';
import SidePanel from '../map/SidePanel';
import CityPanel, { JourneyPanel } from './CityPanel';
import { track } from '../../lib/analytics';
import { hush, narrate, readingMs, setSound, SOUND_EVENT, soundOn, soundReady, startAmbience, stopAmbience, whoosh } from '../sound';
import './map3d.css';

/*
 * The 3D journey across Nepal: satellite imagery draped over real terrain,
 * the official border and the seven provinces, and a trail of seven cities
 * from the far west to the east.
 *
 *  - First visit in a session: a drop flight to your current city.
 *  - Arriving anywhere: the clouds part, and the first time you reach a city
 *    its story plays while the camera circles it.
 *  - Travelling: the plane follows the trail; a city only opens once every
 *    hunt in the city before it is cleared.
 *  - "All Nepal" zooms out to the whole country.
 *
 * Imagery: Sentinel-2 cloudless 2016 by EOX (CC BY 4.0).
 * Elevation: AWS Terrain Tiles. Border: Survey Department of Nepal (geoBoundaries).
 */

setWorkerUrl(workerUrl);

const FLOWN_KEY = 'bug-hunt-flown';
const STORIES_KEY = 'bug-hunt-stories';
const CAPTION_MS = 5200;

const ring = (r: [number, number][]) => [...r, r[0]];

/** The trail between two cities: a gentle curve, like a road through the hills. */
function segment(a: LngLat, b: LngLat, bend: number, steps = 24): LngLat[] {
  const mx = (a[0] + b[0]) / 2;
  const my = (a[1] + b[1]) / 2;
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const c: LngLat = [mx - dy * bend, my + dx * bend];
  const out: LngLat[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const u = 1 - t;
    out.push([u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]);
  }
  return out;
}
const BENDS = [0.18, -0.22, 0.2, -0.16, 0.2, -0.24];
const SEGMENTS: LngLat[][] = CITIES.slice(1).map((c, i) => segment(CITIES[i].at, c.at, BENDS[i] ?? 0.15));

/** Province names, placed by hand inside each province. */
const PROVINCE_LABELS: { name: string; at: LngLat }[] = [
  { name: 'Sudurpashchim', at: [80.95, 29.45] },
  { name: 'Karnali', at: [82.55, 29.05] },
  { name: 'Lumbini', at: [82.75, 27.95] },
  { name: 'Gandaki', at: [84.55, 28.2] },
  { name: 'Bagmati', at: [85.05, 27.45] },
  { name: 'Madhesh', at: [84.95, 27.08] },
  { name: 'Koshi', at: [87.35, 27.35] },
];

const PEAKS: { name: string; m: number; at: LngLat }[] = [
  { name: 'Api', m: 7132, at: [80.93, 30.0] },
  { name: 'Saipal', m: 7031, at: [81.5, 29.89] },
  { name: 'Dhaulagiri', m: 8167, at: [83.493, 28.697] },
  { name: 'Annapurna I', m: 8091, at: [83.82, 28.596] },
  { name: 'Machhapuchhre', m: 6993, at: [83.949, 28.495] },
  { name: 'Manaslu', m: 8163, at: [84.559, 28.55] },
  { name: 'Langtang Lirung', m: 7234, at: [85.517, 28.256] },
  { name: 'Everest', m: 8849, at: [86.925, 27.988] },
  { name: 'Ama Dablam', m: 6812, at: [86.861, 27.862] },
  { name: 'Kanchenjunga', m: 8586, at: [88.147, 27.703] },
];

const NEPAL_BOUNDS: [LngLat, LngLat] = [[80.0, 26.3], [88.25, 30.5]];

const STYLE: MapOptions['style'] = {
  version: 8,
  sources: {
    satellite: {
      type: 'raster',
      tiles: ['https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg'],
      tileSize: 256,
      maxzoom: 14,
      attribution: '<a href="https://s2maps.eu" target="_blank" rel="noopener">Sentinel-2 cloudless 2016</a> by EOX (Copernicus Sentinel data)',
    },
    dem: {
      type: 'raster-dem',
      tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],
      tileSize: 256,
      maxzoom: 13,
      encoding: 'terrarium',
      attribution: 'Elevation: <a href="https://registry.opendata.aws/terrain-tiles/" target="_blank" rel="noopener">AWS Terrain Tiles</a>',
    },
    shade: {
      type: 'raster-dem',
      tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],
      tileSize: 256,
      maxzoom: 13,
      encoding: 'terrarium',
    },
    nepal: {
      type: 'geojson',
      data: { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: ring(NEPAL_OUTLINE) } },
      attribution: 'Border: Survey Department of Nepal via <a href="https://www.geoboundaries.org" target="_blank" rel="noopener">geoBoundaries</a>',
    },
    // Everything outside Nepal, dimmed so the country stands out.
    outside: {
      type: 'geojson',
      data: {
        type: 'Feature',
        properties: {},
        geometry: { type: 'Polygon', coordinates: [[[70, 20], [100, 20], [100, 36], [70, 36], [70, 20]], [...ring(NEPAL_OUTLINE)].reverse()] },
      },
    },
    provinces: {
      type: 'geojson',
      data: {
        type: 'FeatureCollection',
        features: PROVINCES.map((p) => ({ type: 'Feature', properties: { name: p.name }, geometry: { type: 'LineString', coordinates: ring(p.ring) } })),
      },
    },
    trailDone: { type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
    trailNext: { type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
    trailAhead: { type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
  },
  layers: [
    { id: 'bg', type: 'background', paint: { 'background-color': '#1b2430' } },
    { id: 'satellite', type: 'raster', source: 'satellite', paint: { 'raster-saturation': -0.05, 'raster-contrast': 0.08 } },
    { id: 'shade', type: 'hillshade', source: 'shade', paint: { 'hillshade-exaggeration': 0.35, 'hillshade-shadow-color': '#0b1220' } },
    { id: 'outside', type: 'fill', source: 'outside', paint: { 'fill-color': '#0b1220', 'fill-opacity': 0.5 } },
    { id: 'provinces', type: 'line', source: 'provinces', paint: { 'line-color': '#e2e8f0', 'line-opacity': 0.45, 'line-width': 1, 'line-dasharray': [4, 3] } },
    { id: 'nepal-glow', type: 'line', source: 'nepal', paint: { 'line-color': '#dc2626', 'line-opacity': 0.35, 'line-width': 9, 'line-blur': 6 } },
    { id: 'nepal', type: 'line', source: 'nepal', layout: { 'line-join': 'round' }, paint: { 'line-color': '#f8fafc', 'line-width': 2.2 } },
    { id: 'trail-ahead', type: 'line', source: 'trailAhead', layout: { 'line-cap': 'round' }, paint: { 'line-color': '#f8fafc', 'line-opacity': 0.55, 'line-width': 2, 'line-dasharray': [1, 3] } },
    { id: 'trail-done-glow', type: 'line', source: 'trailDone', paint: { 'line-color': '#f59e0b', 'line-opacity': 0.4, 'line-width': 10, 'line-blur': 6 } },
    { id: 'trail-done', type: 'line', source: 'trailDone', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#fde68a', 'line-width': 3.5 } },
    { id: 'trail-next-glow', type: 'line', source: 'trailNext', paint: { 'line-color': '#fbbf24', 'line-opacity': 0.35, 'line-width': 9, 'line-blur': 5 } },
    { id: 'trail-next', type: 'line', source: 'trailNext', layout: { 'line-cap': 'round' }, paint: { 'line-color': '#fde68a', 'line-width': 3, 'line-dasharray': [0, 4, 3] } },
  ],
  terrain: { source: 'dem', exaggeration: 1.5 },
  sky: {
    'sky-color': '#6fa3d8',
    'horizon-color': '#dbe7f3',
    'fog-color': '#c9d8e8',
    'sky-horizon-blend': 0.6,
    'horizon-fog-blend': 0.5,
    'fog-ground-blend': 0.85,
    'atmosphere-blend': 0.6,
  },
};

/** Marching dashes for the trail to the next city. */
const DASH_STEPS: number[][] = [
  [0, 4, 3], [0.5, 4, 2.5], [1, 4, 2], [1.5, 4, 1.5], [2, 4, 1], [2.5, 4, 0.5], [3, 4, 0],
  [0, 0.5, 3, 3.5], [0, 1, 3, 3], [0, 1.5, 3, 2.5], [0, 2, 3, 2], [0, 2.5, 3, 1.5], [0, 3, 3, 1], [0, 3.5, 3, 0.5],
];

function hasWebGL(): boolean {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

function bearing(a: LngLat, b: LngLat): number {
  const kx = Math.cos(((a[1] + b[1]) / 2) * (Math.PI / 180));
  return (Math.atan2((b[0] - a[0]) * kx, b[1] - a[1]) * 180) / Math.PI;
}
function dist(a: LngLat, b: LngLat): number {
  const kx = Math.cos(((a[1] + b[1]) / 2) * (Math.PI / 180));
  return Math.hypot((b[0] - a[0]) * kx, b[1] - a[1]);
}
/** A point part-way along a path, by distance, with the heading there. */
function along(path: LngLat[], t: number): { p: LngLat; heading: number } {
  const lens = path.slice(1).map((p, i) => dist(path[i], p));
  const total = lens.reduce((s, x) => s + x, 0);
  let d = t * total;
  for (let i = 0; i < lens.length; i++) {
    if (d <= lens[i] || i === lens.length - 1) {
      const f = lens[i] ? Math.min(d / lens[i], 1) : 0;
      const a = path[i];
      const b = path[i + 1];
      return { p: [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f], heading: bearing(a, b) };
    }
    d -= lens[i];
  }
  return { p: path[path.length - 1], heading: 0 };
}
const smoothstep = (t: number) => t * t * (3 - 2 * t);

function seenStories(): string[] {
  try {
    return JSON.parse(localStorage.getItem(STORIES_KEY) || '[]') as string[];
  } catch {
    return [];
  }
}
function markStory(id: string) {
  try {
    localStorage.setItem(STORIES_KEY, JSON.stringify([...new Set([...seenStories(), id])]));
  } catch {
    /* storage blocked */
  }
}

type Mode = 'loading' | 'flight' | 'clouds' | 'story' | 'city' | 'overview';

export default function Map3D({ focus, onFocus, onPlay, onFail, controls, panelHost }: {
  focus: string | null;
  onFocus: (id: string | null) => void;
  onPlay: (world: WorldId, level: Difficulty) => void;
  onFail: () => void;
  /** Extra controls drawn inside the map (the 3D / Flat switch). */
  controls?: ReactNode;
  /** Where to draw the side panel (the page's sidebar). Next to the map when missing. */
  panelHost?: HTMLElement | null;
}) {
  const reduce = useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MLMap | null>(null);
  const planeRef = useRef<Marker | null>(null);
  const frame = useRef<number | null>(null);
  const timers = useRef<number[]>([]);
  const failRef = useRef(onFail);
  failRef.current = onFail;

  const [mode, setMode] = useState<Mode>('loading');
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const [city, setCity] = useState<City>(() => CITIES.find((c) => c.id === focus) ?? currentCity());
  const cityRef = useRef(city);
  cityRef.current = city;
  const [heading, setHeading] = useState<City | null>(null);
  const [cloudsOpen, setCloudsOpen] = useState(true);
  const [caption, setCaption] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  /** Turn mode: dragging with the left mouse button (or one finger) turns and tilts the view instead of moving it. */
  const [turn, setTurn] = useState(false);
  /** Narration and ambience during stories (on by default). */
  const [sound, setSoundState] = useState(soundOn);
  /** Bumped to cancel a story that's still narrating. */
  const storyRun = useRef(0);
  const [, setTick] = useState(0);

  const els = useMemo(() => {
    const make = () => document.createElement('div');
    return {
      cities: Object.fromEntries([...CITIES.map((c) => c.id), ...COMING_SOON.map((c) => c.id)].map((id) => [id, make()])) as Record<string, HTMLDivElement>,
      hunts: Object.fromEntries(CITIES.flatMap((c) => c.hunts.map((h) => [`${h.world}:${h.level}`, make()]))) as Record<string, HTMLDivElement>,
      peaks: PEAKS.map(() => make()),
      provinces: PROVINCE_LABELS.map(() => make()),
      plane: make(),
    };
  }, []);

  useEffect(() => {
    const sync = () => setSoundState(soundOn());
    window.addEventListener(SOUND_EVENT, sync);
    return () => {
      window.removeEventListener(SOUND_EVENT, sync);
      hush();
      stopAmbience();
    };
  }, []);

  // Progress changes (a cleared hunt) redraw the trail and the pins.
  useEffect(() => {
    const bump = () => setTick((n) => n + 1);
    window.addEventListener(PROGRESS_EVENT, bump);
    window.addEventListener('storage', bump);
    return () => {
      window.removeEventListener(PROGRESS_EVENT, bump);
      window.removeEventListener('storage', bump);
    };
  }, []);

  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  };
  const stopAll = () => {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = null;
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
    mapRef.current?.stop();
    storyRun.current++;
  };

  const say = (text: string) => {
    setToast(text);
    window.setTimeout(() => setToast((t) => (t === text ? null : t)), 3800);
  };

  /** The camera framing a city and its hunts. */
  const cityCamera = (c: City) => {
    const map = mapRef.current!;
    const bounds = new LngLatBounds(c.at, c.at);
    for (const h of c.hunts) bounds.extend(h.at);
    const narrow = (box.current?.clientWidth ?? 900) < 600;
    const cam = map.cameraForBounds(bounds, { padding: narrow ? 60 : { top: 90, bottom: 120, left: 90, right: 90 }, bearing: c.view.bearing });
    return {
      center: cam?.center ?? c.at,
      zoom: Math.min(c.view.zoom ?? cam?.zoom ?? 12, 12.5),
      bearing: c.view.bearing,
      pitch: c.view.pitch,
    };
  };

  /**
   * The story: captions while the camera slowly circles the city. With sound
   * on, a narrator reads each caption over soft mountain ambience, and the
   * next caption comes when the narrator has finished.
   */
  const story = (c: City) => {
    const map = mapRef.current;
    if (!map) return;
    stopAll();
    const run = storyRun.current;
    markStory(c.id);
    setMode('story');
    setCaption(0);
    track('map_city', { city: c.id, via: 'story' });
    const voiced = soundOn();
    const lengths = c.story.map((t) => (voiced ? Math.max(CAPTION_MS, readingMs(t)) : CAPTION_MS));
    const cam = cityCamera(c);
    map.jumpTo({ ...cam, zoom: cam.zoom - 0.5 });
    if (!reduce) {
      map.easeTo({ bearing: cam.bearing + 70, zoom: cam.zoom, pitch: Math.min(cam.pitch + 8, 72), duration: lengths.reduce((a, b) => a + b, 0), easing: (t) => t });
    }
    if (!voiced) {
      let at = 0;
      c.story.forEach((_, i) => {
        later(() => setCaption(i), at);
        at += lengths[i];
      });
      return;
    }
    startAmbience();
    const step = (i: number) => {
      if (storyRun.current !== run || i >= c.story.length) return;
      setCaption(i);
      const shown = Date.now();
      // Before the first click the browser won't speak: keep to the clock until then.
      const speech = narrate(c.story[i]);
      const spoken = soundReady() ? speech : Promise.resolve();
      spoken.then(() => later(() => step(i + 1), Math.max(700, lengths[i] - (Date.now() - shown))));
    };
    step(0);
  };

  const toggleSound = () => {
    const on = !soundOn();
    setSound(on);
    if (on && modeRef.current === 'story') {
      startAmbience();
      narrate(cityRef.current.story[caption] ?? '');
    }
  };

  const endStory = () => {
    hush();
    stopAmbience();
    stopAll();
    const map = mapRef.current;
    if (map) map.easeTo({ ...cityCamera(cityRef.current), duration: reduce ? 0 : 1400 });
    setMode('city');
  };

  /** Arrive in a city: clouds cover, the camera moves underneath, the clouds part. */
  const arrive = (c: City, opts: { instant?: boolean; tell?: boolean } = {}) => {
    const map = mapRef.current;
    if (!map) return;
    stopAll();
    planeRef.current?.getElement().classList.remove('is-flying');
    setCity(c);
    setHeading(null);
    // Story mode is on by default: flying in always tells the city's story; otherwise only the first time.
    const newStory = opts.tell ?? !seenStories().includes(c.id);
    if (opts.instant) {
      map.jumpTo(cityCamera(c));
      setCloudsOpen(true);
      if (newStory) story(c);
      else setMode('city');
      return;
    }
    setMode('clouds');
    setCloudsOpen(false);
    later(() => {
      map.jumpTo(cityCamera(c));
      setCloudsOpen(true);
      whoosh();
      later(() => (newStory ? story(c) : setMode('city')), 700);
    }, reduce ? 250 : 650);
  };

  /** Fly the plane along a path with the camera riding behind it. */
  const fly = (path: LngLat[], ms: number, view: { zoom: number; pitch: number }, done: () => void) => {
    const map = mapRef.current;
    const plane = planeRef.current;
    if (!map || !plane) return;
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    setMode('flight');
    plane.setLngLat(path[0]);
    plane.getElement().classList.add('is-flying');
    let lastHeading = bearing(path[0], path[1] ?? path[0]);
    const t0 = performance.now();
    const step = (now: number) => {
      const t = ms > 0 ? Math.min((now - t0) / ms, 1) : 1;
      const { p, heading: h } = along(path, smoothstep(t));
      // Turn the camera smoothly instead of snapping at each bend.
      const diff = ((h - lastHeading + 540) % 360) - 180;
      lastHeading += diff * 0.08;
      plane.setLngLat(p);
      map.jumpTo({ center: p, bearing: lastHeading, pitch: view.pitch, zoom: view.zoom });
      if (t < 1) frame.current = requestAnimationFrame(step);
      else {
        frame.current = null;
        done();
      }
    };
    frame.current = requestAnimationFrame(step);
  };

  /** The opening drop flight into the player's current city. */
  const dropIn = (c: City) => {
    try {
      sessionStorage.setItem(FLOWN_KEY, '1');
    } catch {
      /* storage blocked */
    }
    setHeading(c);
    const start: LngLat = [c.at[0] - 2.2, c.at[1] + 0.55];
    fly([start, c.at], 6000, { zoom: 8.3, pitch: 66 }, () => arrive(c, { tell: true }));
    track('map_city', { city: c.id, via: 'drop' });
  };

  /** Travel along the trail to another city, if it's open. */
  const travel = (to: City) => {
    const map = mapRef.current;
    if (!map) return;
    if (!cityUnlocked(to)) {
      const prev = CITIES[CITIES.indexOf(to) - 1];
      say(`${to.name} is locked. Clear every hunt in ${prev.name} first.`);
      return;
    }
    const from = modeRef.current === 'overview' ? null : cityRef.current;
    if (from && to.id === from.id) return;
    track('map_city', { city: to.id });
    if (reduce || !from) {
      arrive(to, { instant: !!reduce, tell: true });
      return;
    }
    // Follow the trail through every city in between.
    const a = CITIES.indexOf(from);
    const b = CITIES.indexOf(to);
    const path: LngLat[] = [];
    if (b > a) for (let i = a; i < b; i++) path.push(...SEGMENTS[i]);
    else for (let i = a - 1; i >= b; i--) path.push(...[...SEGMENTS[i]].reverse());
    stopAll();
    setHeading(to);
    setMode('flight');
    map.flyTo({ center: from.at, zoom: 8.4, pitch: 62, bearing: bearing(path[0], path[3] ?? path[1]), duration: 1100, essential: true });
    later(() => {
      const length = path.slice(1).reduce((s, p, i) => s + dist(path[i], p), 0);
      fly(path, Math.min(Math.max(length * 1600, 2600), 7000), { zoom: 8.4, pitch: 62 }, () => arrive(to, { tell: true }));
    }, 1150);
  };

  /** Zoom out to the whole country. */
  const overview = () => {
    const map = mapRef.current;
    if (!map) return;
    stopAll();
    planeRef.current?.getElement().classList.remove('is-flying');
    setCloudsOpen(true);
    setMode('overview');
    const cam = map.cameraForBounds(NEPAL_BOUNDS, { padding: { top: 60, bottom: 90, left: 50, right: 50 }, bearing: 0 });
    map.flyTo({ center: cam?.center ?? [84.1, 28.4], zoom: (cam?.zoom ?? 6.5) + 0.15, pitch: 35, bearing: 0, duration: reduce ? 0 : 2200, essential: true });
    onFocus(null);
  };

  // Create the map once.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    if (!hasWebGL()) {
      failRef.current();
      return;
    }
    let map: MLMap;
    try {
      map = new MLMap({
        container: el,
        style: STYLE,
        center: cityRef.current.at,
        zoom: 8,
        pitch: 60,
        maxPitch: 78,
        maxZoom: 14.5,
        minZoom: 5.5,
        maxBounds: [[76.5, 24.0], [92.0, 32.5]],
        attributionControl: { compact: true },
        fadeDuration: 150,
      });
    } catch {
      failRef.current();
      return;
    }
    mapRef.current = map;
    // A missing or blank tile isn't worth a console error; the map keeps working.
    map.on('error', () => undefined);
    map.addControl(new NavigationControl({ visualizePitch: true }), 'top-right');

    let loaded = false;
    const timeout = window.setTimeout(() => {
      if (!loaded) failRef.current();
    }, 25000);

    let dash = 0;
    const dashTimer = window.setInterval(() => {
      if (!loaded || !map.getLayer('trail-next') || document.hidden) return;
      dash = (dash + 1) % DASH_STEPS.length;
      map.setPaintProperty('trail-next', 'line-dasharray', DASH_STEPS[dash]);
    }, 90);

    map.on('load', () => {
      loaded = true;
      window.clearTimeout(timeout);
      for (const c of CITIES) new Marker({ element: els.cities[c.id], anchor: 'bottom' }).setLngLat(c.at).addTo(map);
      for (const c of COMING_SOON) new Marker({ element: els.cities[c.id], anchor: 'bottom' }).setLngLat(c.at).addTo(map);
      for (const c of CITIES) {
        c.hunts.forEach((h, i) => {
          new Marker({ element: els.hunts[`${h.world}:${h.level}`], anchor: i % 2 ? 'top' : 'bottom' }).setLngLat(h.at).addTo(map);
        });
      }
      PEAKS.forEach((p, i) => new Marker({ element: els.peaks[i], anchor: 'bottom' }).setLngLat(p.at).addTo(map));
      PROVINCE_LABELS.forEach((p, i) => new Marker({ element: els.provinces[i], anchor: 'center', pitchAlignment: 'map', rotationAlignment: 'map' }).setLngLat(p.at).addTo(map));
      planeRef.current = new Marker({ element: els.plane, anchor: 'bottom', pitchAlignment: 'viewport', rotationAlignment: 'viewport' }).setLngLat(cityRef.current.at).addTo(map);

      let flown = false;
      try {
        flown = sessionStorage.getItem(FLOWN_KEY) === '1';
      } catch {
        flown = true;
      }
      const target = cityRef.current;
      if (focus || flown || reduce) arrive(target, { instant: true });
      else dropIn(target);
    });

    return () => {
      window.clearTimeout(timeout);
      window.clearInterval(dashTimer);
      stopAll();
      map.remove();
      mapRef.current = null;
      planeRef.current = null;
    };
    // The map is created once; later changes are handled below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Draw the trail: cleared legs in gold, the next leg marching, the rest dotted.
  const doneCount = CITIES.filter((c, i) => i > 0 && cityUnlocked(c)).length;
  useEffect(() => {
    const map = mapRef.current;
    if (!map || mode === 'loading') return;
    const lines = (list: LngLat[][]) => ({
      type: 'FeatureCollection' as const,
      features: list.map((coordinates) => ({ type: 'Feature' as const, properties: {}, geometry: { type: 'LineString' as const, coordinates } })),
    });
    const next = CITIES.findIndex((c, i) => i > 0 && !cityUnlocked(c));
    (map.getSource('trailDone') as GeoJSONSource | undefined)?.setData(lines(SEGMENTS.slice(0, doneCount)));
    (map.getSource('trailNext') as GeoJSONSource | undefined)?.setData(lines(next > 0 ? [SEGMENTS[next - 1]] : []));
    (map.getSource('trailAhead') as GeoJSONSource | undefined)?.setData(lines(next > 0 ? SEGMENTS.slice(next) : []));
  }, [mode, doneCount]);

  // Follow the URL (?c=) when it names another city.
  useEffect(() => {
    if (mode !== 'city' || !focus || focus === city.id) return;
    const c = CITIES.find((x) => x.id === focus);
    if (c) travel(c);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus]);

  // Keep the URL on the city we're in, so Back from a hunt returns here.
  useEffect(() => {
    if ((mode === 'city' || mode === 'story') && focus !== city.id) onFocus(city.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, city]);

  const busy = mode === 'flight' || mode === 'clouds' || mode === 'loading';
  const inCity = mode === 'city' || mode === 'story' || mode === 'clouds';
  const next = nextHunt();

  // Turn mode: a left drag (or one-finger drag) changes the direction and tilt.
  // Without it, right-drag or Ctrl + drag still turn the map, as in any MapLibre map.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !turn || (mode !== 'city' && mode !== 'overview')) return;
    const canvas = map.getCanvas();
    map.dragPan.disable();
    canvas.style.cursor = 'grab';
    let last: { x: number; y: number } | null = null;
    const down = (e: PointerEvent) => {
      if (e.button !== 0) return;
      last = { x: e.clientX, y: e.clientY };
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        /* pointer already gone */
      }
      canvas.style.cursor = 'grabbing';
    };
    const move = (e: PointerEvent) => {
      if (!last) return;
      const dx = e.clientX - last.x;
      const dy = e.clientY - last.y;
      last = { x: e.clientX, y: e.clientY };
      map.jumpTo({ bearing: map.getBearing() - dx * 0.4, pitch: Math.max(0, Math.min(78, map.getPitch() - dy * 0.25)) });
    };
    const up = (e: PointerEvent) => {
      last = null;
      if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
      canvas.style.cursor = 'grab';
    };
    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    return () => {
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', up);
      canvas.removeEventListener('pointercancel', up);
      canvas.style.cursor = '';
      map.dragPan.enable();
    };
  }, [turn, mode]);

  const northUp = () => mapRef.current?.easeTo({ bearing: 0, duration: 700 });

  return (
    <div className={`hm m3${panelHost ? ' is-solo' : ''}`}>
      <div className={`m3-stage is-${mode}`}>
        <div ref={box} className="m3-map" aria-label="3D map of Nepal" role="region" />

        {mode === 'loading' && <div className="m3-loading">Loading the mountains…</div>}
        {controls}
        <CloudCurtain open={cloudsOpen} />

        {mode === 'flight' && (
          <div className="m3-hud" role="status">
            <Plane className="w-4 h-4" aria-hidden="true" />
            <span>Flying to <strong>{heading?.name}</strong></span>
            <button type="button" className="m3-btn" onClick={() => heading && arrive(heading, { tell: true })} aria-label="Skip the flight"><SkipForward className="w-4 h-4" /> Skip</button>
          </div>
        )}

        {mode === 'story' && (
          <div className="m3-story" role="dialog" aria-label={`Arriving in ${city.name}`}>
            <div className="m3-story__bar m3-story__bar--top" />
            <div className="m3-story__bar m3-story__bar--bottom" />
            <div className="m3-story__title">
              <span>{city.province} Province</span>
              <strong>{city.name}</strong>
            </div>
            <p key={caption} className="m3-story__caption">{city.story[caption]}</p>
            <div className="m3-story__actions">
              <button type="button" className="m3-btn m3-btn--icon" onClick={toggleSound} aria-pressed={sound} aria-label={sound ? 'Turn story sound off' : 'Turn story sound on'} title={sound ? 'Sound on' : 'Sound off'}>
                {sound ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>
              <span className="m3-story__dots" aria-hidden="true">
                {city.story.map((_, i) => <i key={i} className={i <= caption ? 'is-on' : ''} />)}
              </span>
              {caption < city.story.length - 1 ? (
                <button type="button" className="m3-btn" onClick={endStory}>Skip story</button>
              ) : (
                <button type="button" className="m3-btn is-primary" onClick={endStory}>Start exploring</button>
              )}
            </div>
          </div>
        )}

        {(mode === 'city' || mode === 'overview') && (
          <div className="m3-tools">
            {mode === 'city' ? (
              <>
                <button type="button" className="m3-btn" onClick={overview}><MapIcon className="w-3.5 h-3.5" aria-hidden="true" /> All Nepal</button>
                <button type="button" className="m3-btn" onClick={() => story(city)}><Clapperboard className="w-3.5 h-3.5" aria-hidden="true" /> Story</button>
              </>
            ) : (
              <button type="button" className="m3-btn is-primary" onClick={() => arrive(cityRef.current)}>Back to {cityRef.current.name}</button>
            )}
            <span className="m3-tools__sep" aria-hidden="true" />
            <div className="m3-seg" role="group" aria-label="Mouse drag">
              <button type="button" className="m3-btn" aria-pressed={!turn} onClick={() => setTurn(false)} title="Drag to move the map">
                <Move className="w-3.5 h-3.5" aria-hidden="true" /> Move
              </button>
              <button type="button" className="m3-btn" aria-pressed={turn} onClick={() => setTurn(true)} title="Drag left and right to turn, up and down to tilt. Right-drag or Ctrl + drag also turns.">
                <Rotate3d className="w-3.5 h-3.5" aria-hidden="true" /> Turn
              </button>
            </div>
            <button type="button" className="m3-btn" onClick={toggleSound} aria-pressed={sound} aria-label={sound ? 'Turn story sound off' : 'Turn story sound on'} title={sound ? 'Story sound on' : 'Story sound off'}>
              {sound ? <Volume2 className="w-3.5 h-3.5" aria-hidden="true" /> : <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />}
            </button>
            <button type="button" className="m3-btn" onClick={northUp} aria-label="Face north" title="Face north">
              <Compass className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        )}

        {toast && <p className="m3-toast" role="status">{toast}</p>}

        <nav className="m3-route" aria-label="Journey: far west to east">
          {CITIES.map((c, i) => {
            const open = cityUnlocked(c);
            const done = cityCleared(c);
            return (
              <span key={c.id} className="m3-route__item">
                {i > 0 && <span className={`m3-route__line ${open ? 'is-open' : ''}`} aria-hidden="true" />}
                <button
                  type="button"
                  className={`m3-route__city ${c.id === city.id && inCity ? 'is-here' : ''} ${open ? '' : 'is-locked'} ${done ? 'is-done' : ''}`}
                  onClick={() => travel(c)}
                  disabled={busy || mode === 'story'}
                  aria-current={c.id === city.id && inCity ? 'location' : undefined}
                  aria-label={`${c.name}, ${c.province}. ${done ? 'Cleared.' : open ? 'Open.' : 'Locked.'}`}
                  title={c.name}
                >
                  <span className="m3-route__dot" aria-hidden="true">{done ? <Check className="w-3 h-3" /> : open ? i + 1 : <Lock className="w-3 h-3" />}</span>
                  <span className="m3-route__name">{c.name}</span>
                </button>
              </span>
            );
          })}
        </nav>
      </div>

      <SidePanel host={panelHost}>
        {mode === 'overview' ? (
          <JourneyPanel next={next} onTravel={(c) => travel(c)} onPlay={onPlay} />
        ) : (
          <CityPanel city={city} onPlay={onPlay} onNext={(c) => travel(c)} />
        )}
      </SidePanel>

      {/* Marker contents, rendered into the map's marker elements */}
      {CITIES.map((c, i) =>
        createPortal(
          <CityPin city={c} index={i} hidden={inCity && c.id === city.id} onClick={() => !busy && mode !== 'story' && travel(c)} />,
          els.cities[c.id],
          `c-${c.id}`,
        ),
      )}
      {COMING_SOON.map((c) =>
        createPortal(
          <div className="m3-pin is-soon" title={`${c.name}: coming soon`}>
            <span className="m3-pin__dot"><Lock className="w-3 h-3" aria-hidden="true" /></span>
            <span className="m3-pin__label">{c.city}<em>{c.name} · soon</em></span>
          </div>,
          els.cities[c.id],
          `c-${c.id}`,
        ),
      )}
      {CITIES.flatMap((c) =>
        c.hunts.map((h, i) => {
          const show = (mode === 'city' || mode === 'story') && c.id === city.id;
          const st = huntState(h);
          const w = worldOf(h.world);
          return createPortal(
            show ? (
              <button
                type="button"
                className={`m3-stop is-${st} ${i % 2 ? 'is-below' : ''}`}
                style={{ ['--world' as string]: w.accent }}
                onClick={() => (st === 'locked' ? say(`Clear the hunts in ${CITIES[CITIES.indexOf(c) - 1]?.name} first.`) : onPlay(h.world, h.level))}
                aria-label={`${w.name} ${levelLabel(h.level)} at ${h.place}: ${st}. ${st === 'locked' ? '' : 'Play.'}`}
              >
                <span className="m3-stop__dot" aria-hidden="true">
                  {st === 'locked' ? <Lock className="w-3.5 h-3.5" /> : st === 'perfect' ? <Star className="w-3.5 h-3.5" /> : st === 'cleared' ? <Check className="w-3.5 h-3.5" /> : <w.Icon className="w-3.5 h-3.5" />}
                </span>
                <span className="m3-stop__label">
                  <strong>{w.name} · {levelLabel(h.level)}</strong>
                  <span>{h.place}</span>
                </span>
              </button>
            ) : null,
            els.hunts[`${h.world}:${h.level}`],
            `h-${h.world}-${h.level}`,
          );
        }),
      )}
      {PEAKS.map((p, i) =>
        createPortal(
          <div className="m3-peak" aria-hidden="true">
            <span>{p.name}</span>
            <em>{p.m.toLocaleString('en')} m</em>
          </div>,
          els.peaks[i],
          `p-${p.name}`,
        ),
      )}
      {PROVINCE_LABELS.map((p, i) =>
        createPortal(<div className="m3-province" aria-hidden="true">{p.name}</div>, els.provinces[i], `pr-${p.name}`),
      )}
      {createPortal(
        <div className="m3-plane" aria-hidden="true">
          <svg viewBox="0 0 64 64" className="m3-plane__icon">
            <path d="M32 4c2.2 0 3.6 3.4 3.6 8v12l20 12v5l-20-6v12l6 5v4l-9.6-3L32 60l-.4-6.6L22 56v-4l6-5V35l-20 6v-5l20-12V12c0-4.6 1.8-8 4-8z" />
          </svg>
          <span className="m3-plane__shadow" />
        </div>,
        els.plane,
        'plane',
      )}
    </div>
  );
}

function CityPin({ city, index, hidden, onClick }: { city: City; index: number; hidden: boolean; onClick: () => void }) {
  if (hidden) return null;
  const open = cityUnlocked(city);
  const done = cityCleared(city);
  const cleared = city.hunts.filter((h) => ['cleared', 'perfect'].includes(huntState(h))).length;
  return (
    <button
      type="button"
      className={`m3-pin ${open ? '' : 'is-locked'} ${done ? 'is-done' : ''}`}
      onClick={onClick}
      aria-label={`${open ? 'Travel to' : 'Locked:'} ${city.name}, ${city.province}. ${cleared} of ${city.hunts.length} hunts cleared.`}
    >
      <span className="m3-pin__dot">{done ? <Check className="w-3 h-3" aria-hidden="true" /> : open ? <span>{index + 1}</span> : <Lock className="w-3 h-3" aria-hidden="true" />}</span>
      <span className="m3-pin__label">{city.name}<em>{city.province} · {cleared}/{city.hunts.length}</em></span>
    </button>
  );
}

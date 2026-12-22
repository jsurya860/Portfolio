import type { Difficulty, WorldId } from './types';

/*
 * The Bug Hunt journey: seven stops, one in each province, from the far west
 * to the east of Nepal. Hunts get harder as you travel east. Clear every hunt
 * in a city to open the road to the next one.
 *
 * A hunt is one world at one level (see worlds/). Results are stored by world
 * and level, so moving a hunt to another city never loses anyone's score.
 */

export type LngLat = [number, number];

export interface Hunt {
  world: WorldId;
  level: Difficulty;
  /** The landmark where this hunt sits on the map. */
  place: string;
  at: LngLat;
}

export interface City {
  id: string;
  name: string;
  province: string;
  at: LngLat;
  /** Camera on arrival: facing so the hunts spread across the screen. */
  view: { bearing: number; pitch: number; zoom?: number };
  /** The arrival story, shown as captions while the camera circles the place. */
  story: string[];
  hunts: Hunt[];
}

export const CITIES: City[] = [
  {
    id: 'dhangadhi',
    name: 'Dhangadhi',
    province: 'Sudurpashchim',
    at: [80.5895, 28.6852],
    view: { bearing: -20, pitch: 55 },
    story: [
      'Your journey starts in the far west, on the flat Terai plain of Sudurpashchim Province.',
      'Dhangadhi is the province’s biggest town. Next door, Shuklaphanta’s grasslands hold the world’s largest herd of swamp deer.',
      'Two clients here need a tester who reads carefully. Start with the easy hunts and learn to use Report bug.',
    ],
    hunts: [
      { world: 'ui', level: 'easy', place: 'Dhangadhi bazaar', at: [80.5895, 28.6852] },
      { world: 'functional', level: 'easy', place: 'Shuklaphanta', at: [80.235, 28.84] },
    ],
  },
  {
    id: 'rara',
    name: 'Rara Lake',
    province: 'Karnali',
    at: [82.085, 29.527],
    view: { bearing: 0, pitch: 55 },
    story: [
      'North into the mountains of Karnali, Nepal’s most remote province.',
      'Rara is the country’s largest lake, almost 3,000 m up, ringed by pine forest in Nepal’s smallest national park.',
      'Out here the signal is weak and the stakes are higher: your first flags, and a design that hides its flaws.',
    ],
    hunts: [
      { world: 'ctf', level: 'easy', place: 'Rara Lake, west shore', at: [82.068, 29.531] },
      { world: 'ui', level: 'intermediate', place: 'Murma Top viewpoint', at: [82.112, 29.508] },
    ],
  },
  {
    id: 'lumbini',
    name: 'Lumbini',
    province: 'Lumbini',
    at: [83.276, 27.4693],
    view: { bearing: 10, pitch: 55 },
    story: [
      'Back down to the plains: Lumbini, birthplace of Siddhartha Gautama, the Buddha.',
      'The Maya Devi Temple and the pillar Emperor Ashoka raised here in 249 BCE are a UNESCO World Heritage Site.',
      'Calm place, tricky work: boundary values, sorting and a target that leaks more than it should.',
    ],
    hunts: [
      { world: 'functional', level: 'intermediate', place: 'Maya Devi Temple', at: [83.276, 27.4693] },
      { world: 'ctf', level: 'intermediate', place: 'Lumbini Peace Pagoda', at: [83.2785, 27.4985] },
    ],
  },
  {
    id: 'pokhara',
    name: 'Pokhara',
    province: 'Gandaki',
    at: [83.985, 28.209],
    view: { bearing: 70, pitch: 55 },
    story: [
      'Gandaki Province, and Pokhara: Phewa Lake with Machhapuchhre, the Fishtail, mirrored in it.',
      'This is the gateway to the Annapurna treks, and paragliders drift down from Sarangkot every morning.',
      'The hard hunts start here. Recalculate everything, click twice, and compare every screen.',
    ],
    hunts: [
      { world: 'ui', level: 'hard', place: 'Lakeside', at: [83.96, 28.211] },
      { world: 'functional', level: 'hard', place: 'Sarangkot', at: [83.943, 28.244] },
    ],
  },
  {
    id: 'kathmandu',
    name: 'Kathmandu',
    province: 'Bagmati',
    at: [85.324, 27.717],
    view: { bearing: 15, pitch: 60 },
    story: [
      'Bagmati Province and the capital, Kathmandu: a valley with seven UNESCO monument zones.',
      'Thamel’s cafés, the stupas of Swayambhunath and Boudhanath, and a lot of software being shipped in a hurry.',
      'Super hard starts now. Think like an attacker, and like a designer who never cuts corners.',
    ],
    hunts: [
      { world: 'ctf', level: 'hard', place: 'Boudhanath', at: [85.362, 27.7215] },
      { world: 'ui', level: 'super', place: 'Thamel', at: [85.3105, 27.7153] },
    ],
  },
  {
    id: 'janakpur',
    name: 'Janakpur',
    province: 'Madhesh',
    at: [85.9255, 26.7308],
    view: { bearing: 0, pitch: 55 },
    story: [
      'South-east to Madhesh Province and Janakpur, the city of Sita.',
      'The white Janaki Mandir, finished in 1910, stands among ponds, and the walls around town are painted in bright Mithila art.',
      'The shop’s orders, payments and warehouse disagree. Follow one order end to end.',
    ],
    hunts: [
      { world: 'functional', level: 'super', place: 'Janaki Mandir', at: [85.9255, 26.7308] },
    ],
  },
  {
    id: 'namche',
    name: 'Namche Bazaar',
    province: 'Koshi',
    at: [86.7135, 27.8045],
    view: { bearing: 40, pitch: 58 },
    story: [
      'The last leg: Koshi Province and the Khumbu. Namche Bazaar, the Sherpa town at 3,440 m.',
      'Above it, Sagarmatha National Park and Everest, 8,849 m, the roof of the world.',
      'Your final hunt waits at Everest Base Camp: a chained attack. Clear it and you’ve crossed Nepal.',
    ],
    hunts: [
      { world: 'ctf', level: 'super', place: 'Everest Base Camp', at: [86.8528, 28.0043] },
    ],
  },
];

/** Every hunt in journey order, west to east. */
export const HUNTS: (Hunt & { city: City; index: number })[] = CITIES.flatMap((city) => city.hunts.map((h) => ({ ...h, city }))).map((h, index) => ({ ...h, index }));

export function findHunt(world: string | null, level: string | null) {
  return HUNTS.find((h) => h.world === world && h.level === level);
}

export function cityOf(world: WorldId, level: Difficulty): City | undefined {
  return findHunt(world, level)?.city;
}

/** Worlds still being built: shown on the map as "coming soon". */
export const COMING_SOON: { id: string; name: string; at: LngLat; city: string }[] = [
  { id: 'security', name: 'Security', at: [87.28, 26.55], city: 'Biratnagar' },
  { id: 'sqli', name: 'SQL Injection', at: [84.43, 27.53], city: 'Chitwan' },
];

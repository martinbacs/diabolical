import type { Lung } from './lungs';
import { ease } from '../combat';
// The Procession, as data. x runs along the road, y is height above it. Nothing here draws or decides.
export type Kind =
  | 'husk'
  | 'moth'
  | 'throat'
  | 'cocoon'
  | 'bearer'
  | 'matron'
  | /* the giant's own, see game/colossus/vermin */ 'tick'
  | 'sty'
  | 'lash'
  | 'molar'
  | 'blister'
  | 'cantor'
  | 'twin'
  | 'glutton'
  | /* see game/colossus/vermin/Flock.ts */ 'lavabat'
  | 'swift';
export interface Spawn {
  kind: Kind;
  x: number;
  y?: number;
  /** a moth that comes out of the background */
  deep?: boolean;
  /** a moth that hangs higher up and spits before it dives */
  hover?: boolean;
  /** comes from behind the hero */
  behind?: boolean;
  /** comes so many seconds into its wave, or when the others are dead */
  late?: number;
  /** leaps up out of the pit here, and lands at x */
  out?: number;
}
export interface Ambush {
  x: number;
  waves: Spawn[][];
  /** how many of the wave before may still be alive when each one starts, so that they begin to run into each other */
  left: number[];
}
/** The road left of 292 teaches: walk, a small gap, a higher step, something slow that throws at him, the same thing above him, a runner, a flame to wait for, a pit too wide for a plain jump, a lung. One thing at a time, without a word, and falling costs nothing yet. */
export const START = -1000,
  END = 4795,
  GATE = 4660;
/** Solid road. The gaps between are pits. */
export const SEGMENTS: [number, number][] = [
  [-1400, -800],
  [-764, -660],
  [-550, -20],
  [80, 180],
  [292, 545],
  [600, 1010],
  [1062, 1190],
  [1500, 2158],
  [2640, 2740],
  [3235, 3800],
  [4000, 4140],
  [4470, 5175],
];
/** Hanging slabs: centre and height of the top. They breathe a little. */
export const SLAB = 35;
export const SLABS: { x: number; y: number }[] = [
  { x: 455, y: 48 },
  { x: 800, y: 46 },
  { x: 902, y: 74 },
  { x: 1753, y: 52 },
  { x: 1903, y: 52 },
  { x: 3385, y: 50 },
  { x: -605, y: 36 },
  { x: -265, y: 50 },
  // One over the last quiet pit, and three over the furnace: its fire reaches the low ones and not the high one.
  { x: 3900, y: 36 },
  { x: 4205, y: 44 },
  { x: 4305, y: 82 },
  { x: 4405, y: 44 },
];
export const CHECKPOINTS = [START, 318, 1085, 1533, 2133, 3275, 3735];
/** Each appears when the camera first sees its place. */
export const SPAWNS: Spawn[] = [
  { kind: 'bearer', x: -410 },
  { kind: 'bearer', x: -265, y: 50 },
  { kind: 'husk', x: -95 },
  { kind: 'husk', x: 440 },
  { kind: 'husk', x: 500 },
  { kind: 'cocoon', x: 455, y: 158 },
  { kind: 'husk', x: 645, out: 574 },
  { kind: 'moth', x: 650 },
  { kind: 'throat', x: 720 },
  { kind: 'bearer', x: 800, y: 46 },
  { kind: 'husk', x: 850 },
  { kind: 'husk', x: 885 },
  { kind: 'throat', x: 902, y: 74 },
  { kind: 'husk', x: 940 },
  { kind: 'moth', x: 960, deep: true },
  { kind: 'moth', x: 1030, behind: true },
  { kind: 'husk', x: 1100 },
  { kind: 'husk', x: 1130 },
  { kind: 'husk', x: 1168 },
  { kind: 'bearer', x: 1172 },
  { kind: 'moth', x: 1610 },
  { kind: 'husk', x: 1655 },
  { kind: 'husk', x: 1700 },
  { kind: 'bearer', x: 1725 },
  { kind: 'moth', x: 1735, behind: true, hover: true },
  { kind: 'husk', x: 1760 },
  { kind: 'husk', x: 2085 },
  { kind: 'moth', x: 2110, deep: true },
  { kind: 'husk', x: 2125 },
  { kind: 'husk', x: 2100, out: 2195 },
  { kind: 'cocoon', x: 3345, y: 160 },
  { kind: 'husk', x: 3400 },
  { kind: 'throat', x: 3465 },
  { kind: 'husk', x: 3535 },
  { kind: 'husk', x: 3575 },
  { kind: 'moth', x: 3615, deep: true },
  { kind: 'matron', x: 3690 },
  { kind: 'moth', x: 3700, hover: true },
  { kind: 'husk', x: 3725 },
  { kind: 'bearer', x: 3770 },
  { kind: 'moth', x: 4070, hover: true },
  { kind: 'husk', x: 4080 },
  { kind: 'husk', x: 4105 },
  { kind: 'husk', x: 4548, out: 4430 },
  { kind: 'bearer', x: 4515 },
  { kind: 'bearer', x: 4560 },
  { kind: 'husk', x: 4590 },
  { kind: 'cocoon', x: 4598, y: 158 },
  { kind: 'moth', x: 4600, hover: true },
  { kind: 'husk', x: 4618 },
  { kind: 'moth', x: 4625, behind: true },
  { kind: 'husk', x: 4640 },
  { kind: 'bearer', x: 4655 },
];
/** The camera stops until every wave is dead. It starts slowly and climbs: more in each wave, from both sides and above, and the next one comes before the last is quite gone. The matron has one to herself: he meets her here, and again on the far side of the bridge with the others round her. */
export const AMBUSHES: Ambush[] = [
  {
    x: 1828,
    left: [2, 3, 2, 0, 0],
    waves: [
      // He learns where they come from: one side, then the other.
      [
        { kind: 'husk', x: 2043 },
        { kind: 'husk', x: 1613, late: 0.9 },
        { kind: 'husk', x: 2053, late: 1.6 },
        { kind: 'moth', x: 1628, late: 2.1 },
        { kind: 'husk', x: 1613, late: 2.7 },
        { kind: 'husk', x: 2053, late: 3.1 },
      ],
      // Something that throws, behind what runs, and something that hangs over it all and spits.
      [
        { kind: 'bearer', x: 2035 },
        { kind: 'husk', x: 1613, late: 0.4 },
        { kind: 'husk', x: 2053, late: 0.9 },
        { kind: 'moth', x: 1778, late: 1.3, deep: true },
        { kind: 'moth', x: 2028, late: 1.7, hover: true },
        { kind: 'husk', x: 2053, late: 2.1 },
        { kind: 'husk', x: 1613, late: 2.5 },
        { kind: 'bearer', x: 1625, late: 2.9 },
        { kind: 'husk', x: 2053, late: 3.3 },
      ],
      // From above, on both sides of him.
      [
        { kind: 'cocoon', x: 1753, y: 172 },
        { kind: 'cocoon', x: 1903, y: 172 },
        { kind: 'throat', x: 1986 },
        { kind: 'husk', x: 1613, late: 0.8 },
        { kind: 'moth', x: 1628, late: 1.3, hover: true },
        { kind: 'husk', x: 2053, late: 1.7 },
        { kind: 'husk', x: 1613, late: 2.1 },
        { kind: 'moth', x: 1868, late: 2.6, deep: true },
        { kind: 'husk', x: 2053, late: 3 },
        { kind: 'moth', x: 2028, late: 3.4, hover: true },
        { kind: 'husk', x: 1613, late: 3.8 },
      ],
      [{ kind: 'matron', x: 2043 }],
      // All of it, without a pause to stand still in.
      [
        { kind: 'husk', x: 2053 },
        { kind: 'husk', x: 1613, late: 0.3 },
        { kind: 'husk', x: 2053, late: 0.7 },
        { kind: 'moth', x: 1868, late: 1, deep: true },
        { kind: 'moth', x: 1628, late: 1.2, hover: true },
        { kind: 'husk', x: 1613, late: 1.5 },
        { kind: 'bearer', x: 2043, late: 1.8 },
        { kind: 'husk', x: 2053, late: 2.1 },
        { kind: 'husk', x: 1613, late: 2.5 },
        { kind: 'cocoon', x: 1828, late: 2.8, y: 172 },
        { kind: 'moth', x: 2028, late: 3.1 },
        { kind: 'husk', x: 2053, late: 3.4 },
        { kind: 'bearer', x: 1625, late: 3.7 },
        { kind: 'husk', x: 1613, late: 4.1 },
        { kind: 'moth', x: 2028, late: 4.4, hover: true },
        { kind: 'moth', x: 1778, late: 4.8, deep: true },
        { kind: 'husk', x: 2053, late: 5.1 },
        { kind: 'husk', x: 1613, late: 5.4 },
        { kind: 'husk', x: 2053, late: 5.8 },
        { kind: 'husk', x: 1613, late: 6.2 },
      ],
    ],
  },
];
/** No more than this many at once in an ambush: the rest wait outside until there is room. */
export const CROWD = 9;
/** The choir throws burning coals out of the picture while the hero is between these. */
export const RAINS: { from: number; to: number }[] = [
  { from: 1508, to: 1648 },
  { from: 2078, to: 2123 },
];
export const VENTS = [-120, 660, 930, 2093, 3520];
/** How far a vent's flame has shot up, 0 to 1, by where the vent is in its breath. The picture and the blow both read this, so that it hurts as high as it stands. */
export const flare = (c: number) => ease((c - 1.6) / 0.12) * (1 - ease((c - 2.2) / 0.2));
export const FLARE = { tall: 58, hurts: 48, half: 13 };
/** The Saint cannot wait: its hand comes down here, long before the hero has seen what it belongs to. */
export const HANDS = [3315, 3430, 3565];
/** One over a small pit to find out what it does, three across a pit, and the bridge: two rows of four with a piece of road between. */
export const LUNGS: Lung[] = [
  { x: 236, y: 2, phase: 0 },
  ...[1244, 1344, 1444].map((x, i) => ({ x, y: 2, phase: i * 0.16 })),
  ...[2250, 2362, 2474, 2586, 2845, 2957, 3069, 3181].map((x, i) => ({ x, y: 1, phase: (3 - i * 0.4) % 1 })),
];
/** Birds that swoop low between two lungs. They wait up in the dark until he has landed on a lung, so he always meets the lung first: one, then two, then three. On the bridge they come while the hand is behind him. low: how high each one passes over the road, late: seconds after the first. */
export interface Flight {
  lung: number;
  speed: number;
  /** how far ahead of the lung the first one starts */
  ahead: number;
  /** comes in low all the way, so that it is seen from the edge of the picture */
  level?: true;
  birds: { low: number; late: number }[];
}
export const FLIGHTS: Flight[] = [
  { lung: 1, speed: 165, ahead: 310, birds: [{ low: 48, late: 0 }] },
  {
    lung: 2,
    speed: 175,
    ahead: 310,
    birds: [
      { low: 40, late: 0 },
      { low: 66, late: 0.5 },
    ],
  },
  {
    lung: 3,
    speed: 185,
    ahead: 310,
    birds: [
      { low: 62, late: 0 },
      { low: 36, late: 0.4 },
      { low: 58, late: 0.85 },
    ],
  },
  // The first meets him at the top of his jump: shoot it, or dash through. The last one passes while he is low, on the next lung: whoever keeps his rhythm is safe.
  { lung: 5, speed: 130, ahead: 345, level: true, birds: [{ low: 80, late: 0 }] },
  { lung: 9, speed: 115, ahead: 225, level: true, birds: [{ low: 80, late: 0 }] },
];
/** Birds over the furnace. As he lands on the first low slab two come in, as high as the jump up to the high one: shoot them, wait for them to pass overhead, or jump when they have. Whoever stays up there gets another after every fire, and lies down under it, jumps it or shoots it. on: the first slab, top: the high one, ahead: where they start, low: how high they pass, late: seconds after he lands, again: after the fire has gone out. */
export const FLOCK = {
  on: [4168, 4242],
  top: [4262, 4348],
  ahead: 220,
  low: 103,
  speed: 160,
  late: [0, 0.55],
  again: 0.5,
  /* The first time he lands on the high slab one comes from behind, so that going back is no way out of the fire ahead. It flies just over the low slab and climbs over the high one: on both he can lie down under it, jump it or turn and shoot it. */
  back: { behind: 225, speed: 190, low: 69, climb: 4222 },
};
/** The pit that is open all the way down to the furnace, with slabs over it. Whoever runs when it has just burned gets across in one go; whoever is late waits on the high slab. Its fire comes up over the road, every so many seconds. swell: it glows and climbs first. */
export const FURNACE = { a: 4140, b: 4470, high: 58, every: 3.6, swell: 1.1, burn: 1 };
/** How high its fire stands, -1 (only a glow far down) to 1 (over the road). */
export const furnace = (t: number) => {
  const c = t % FURNACE.every,
    u = c - (FURNACE.every - FURNACE.burn - FURNACE.swell),
    k = u - FURNACE.swell;
  return u < 0
    ? -1 + 0.2 * Math.max(0, 1 - c / 0.4)
    : k < 0
      ? -1 + (0.55 * u) / FURNACE.swell
      : k < 0.14
        ? -0.45 + (1.45 * k) / 0.14
        : k < FURNACE.burn - 0.2
          ? 1
          : 1 - (1.8 * (k - FURNACE.burn + 0.2)) / 0.2;
};
/** On the bridge the Saint's hand comes down on one thing after another, right behind him: only a sprint keeps ahead of it, and nobody who loses a bounce does. */
export const CHASE = {
  at: [2250, 2362, 2474, 2586, 2690, 2845, 2957, 3069, 3181],
  start: 1.1,
  mercy: 0.2,
  every: 0.84,
  warn: 0.52,
};
export function floorAt(x: number, y: number, t = 0): number {
  let top = -Infinity;
  for (const [a, b] of SEGMENTS) if (x > a && x < b && y >= -12) top = 0;
  for (const [i, s] of SLABS.entries()) {
    const h = slabY(i, t);
    if (Math.abs(x - s.x) < SLAB && h <= y && h > top) top = h;
  }
  return top;
}
export const slabY = (i: number, t: number) => SLABS[i].y + Math.sin(t * 1.1 + i * 1.9) * 2.5;

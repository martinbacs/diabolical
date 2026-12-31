import type { Lung } from './lungs';
// The Procession, as data. x runs along the road, y is height above it. Nothing here draws or decides.
export type Kind = 'husk' | 'moth' | 'throat' | 'cocoon' | /* the giant's own, see game/colossus/vermin */ 'tick' | 'sty' | 'lash' | 'molar' | 'blister' | 'cantor' | 'twin' | 'glutton';
export interface Spawn { kind: Kind; x: number; y?: number; /** a moth that comes out of the background */ deep?: boolean; /** a cocoon that has grown shut across the road: it sleeps, and he has to shoot his way through */ caul?: boolean; /** comes from behind the hero */ behind?: boolean }
export interface Ambush { x: number; waves: Spawn[][] }
/** The road left of 292 teaches: walk, a small gap, a higher step, shoot ahead, shoot up, a runner, a flame to wait for, a pit too wide for a plain jump, a lung. One thing at a time, without a word, and falling costs nothing yet. */
export const START = -1000, END = 3895, GATE = 3760;
/** Solid road. The gaps between are pits. */
export const SEGMENTS: [number, number][] = [[-1400, -800], [-764, -660], [-550, -20], [80, 180], [292, 545], [600, 1010], [1062, 1190], [1500, 2158], [2640, 2740], [3235, 4275]];
/** Hanging slabs: centre and height of the top. They breathe a little. */
export const SLAB = 35;
export const SLABS: { x: number; y: number }[] = [{ x: 455, y: 48 }, { x: 800, y: 46 }, { x: 902, y: 74 }, { x: 1753, y: 52 }, { x: 1903, y: 52 }, { x: 3385, y: 50 }, { x: -605, y: 36 }];
export const CHECKPOINTS = [START, 318, 1085, 1533, 2133, 3275];
/** Each appears when the camera first sees its place. */
export const SPAWNS: Spawn[] = [
  { kind: 'cocoon', x: -470, y: 47, caul: true }, { kind: 'cocoon', x: -320, y: 134, caul: true }, { kind: 'husk', x: -95 },
  { kind: 'husk', x: 440 }, { kind: 'husk', x: 500 }, { kind: 'cocoon', x: 455, y: 158 },
  { kind: 'moth', x: 650 }, { kind: 'throat', x: 720 }, { kind: 'husk', x: 850 }, { kind: 'throat', x: 902, y: 74 }, { kind: 'moth', x: 960, deep: true },
  { kind: 'husk', x: 1130 },
  { kind: 'cocoon', x: 3345, y: 160 }, { kind: 'throat', x: 3465 }, { kind: 'husk', x: 3575 }, { kind: 'moth', x: 3615, deep: true }, { kind: 'throat', x: 3650 },
];
/** The camera stops until every wave is dead. */
export const AMBUSHES: Ambush[] = [{ x: 1828, waves: [
  [{ kind: 'husk', x: 2033 }, { kind: 'husk', x: 1623 }],
  [{ kind: 'moth', x: 1778, deep: true }, { kind: 'moth', x: 2028 }],
  [{ kind: 'cocoon', x: 1753, y: 172 }, { kind: 'cocoon', x: 1903, y: 172 }, { kind: 'throat', x: 1986 }],
  [{ kind: 'husk', x: 2033 }, { kind: 'husk', x: 2073 }, { kind: 'husk', x: 1623 }, { kind: 'moth', x: 1868, deep: true }],
] }];
/** The choir throws burning coals out of the picture while the hero is between these. */
export const RAINS: { from: number; to: number }[] = [{ from: 1508, to: 1648 }, { from: 2078, to: 2123 }];
export const VENTS = [-120, 660, 930, 2093, 3520];
/** The Saint cannot wait: its hand comes down here, long before the hero has seen what it belongs to. */
export const HANDS = [3315, 3430, 3565];
/** One over a small pit to find out what it does, three across a pit under the flocks, and the bridge: two rows of four with a piece of road between. */
export const LUNGS: Lung[] = [{ x: 236, y: 2, phase: 0 }, ...[1244, 1344, 1444].map((x, i) => ({ x, y: 2, phase: i * .16 })), ...[2250, 2362, 2474, 2586, 2845, 2957, 3069, 3181].map((x, i) => ({ x, y: 1, phase: (3 - i * .4) % 1 }))];
/** Flocks sweep low along the road on the breath of the lung they come to first. Too long to dash through and too high to jump, so he has to be thrown over them. They come while he is between from and to; low from a to b. */
export interface Flock { from: number; to: number; a: number; b: number; lung: number; /** where in that lung's breath they reach it */ meet: number; long: number }
export const FLOCKS: Flock[] = [{ from: 1095, to: 1455, a: 1240, b: 1460, lung: 3, meet: .37, long: 4 }];
export const FLOCK = { speed: 185, ahead: 1.5, rows: [22, 47, 72], gap: 23 };
/** On the bridge the Saint's hand comes down on one thing after another, a little faster than anyone can go without sprinting. */
export const CHASE = { at: [2250, 2362, 2474, 2586, 2690, 2845, 2957, 3069, 3181], start: 1.6, mercy: .4, every: .84, warn: .52 };
export function floorAt(x: number, y: number, t = 0): number {
  let top = -Infinity; for (const [a, b] of SEGMENTS) if (x > a && x < b && y >= -12) top = 0;
  for (const [i, s] of SLABS.entries()) { const h = slabY(i, t); if (Math.abs(x - s.x) < SLAB && h <= y && h > top) top = h; } return top;
}
export const slabY = (i: number, t: number) => SLABS[i].y + Math.sin(t * 1.1 + i * 1.9) * 2.5;

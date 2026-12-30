// The Procession, as data. x runs along the road, y is height above it. Nothing here draws or decides.
export type Kind = 'husk' | 'moth' | 'throat' | 'cocoon';
export interface Spawn { kind: Kind; x: number; y?: number; /** a moth that comes out of the background */ deep?: boolean; /** comes from behind the hero */ behind?: boolean }
export interface Ambush { x: number; waves: Spawn[][] }
export const START = 40, END = 2720, GATE = 2585;
/** Solid road. The gaps between are pits. */
export const SEGMENTS: [number, number][] = [[-300, 545], [600, 1010], [1062, 1190], [1372, 2030], [2084, 3100]];
/** Hanging slabs: centre and height of the top. They breathe a little. */
export const SLAB = 35;
export const SLABS: { x: number; y: number }[] = [{ x: 455, y: 48 }, { x: 800, y: 46 }, { x: 902, y: 74 }, { x: 1243, y: 24 }, { x: 1322, y: 42 }, { x: 1625, y: 52 }, { x: 1775, y: 52 }, { x: 2210, y: 50 }];
export const CHECKPOINTS = [START, 1085, 1405, 2110];
/** Each appears when the camera first sees its place. */
export const SPAWNS: Spawn[] = [
  { kind: 'husk', x: 330 }, { kind: 'husk', x: 470 }, { kind: 'cocoon', x: 455, y: 158 },
  { kind: 'moth', x: 650 }, { kind: 'throat', x: 720 }, { kind: 'husk', x: 850 }, { kind: 'throat', x: 902, y: 74 }, { kind: 'moth', x: 960, deep: true },
  { kind: 'husk', x: 1130 }, { kind: 'moth', x: 1230 }, { kind: 'moth', x: 1300, deep: true },
  { kind: 'cocoon', x: 2170, y: 160 }, { kind: 'throat', x: 2290 }, { kind: 'husk', x: 2400 }, { kind: 'moth', x: 2440, deep: true }, { kind: 'throat', x: 2475 },
];
/** The camera stops until every wave is dead. */
export const AMBUSHES: Ambush[] = [{ x: 1700, waves: [
  [{ kind: 'husk', x: 1905 }, { kind: 'husk', x: 1495 }],
  [{ kind: 'moth', x: 1650, deep: true }, { kind: 'moth', x: 1900 }],
  [{ kind: 'cocoon', x: 1625, y: 172 }, { kind: 'cocoon', x: 1775, y: 172 }, { kind: 'throat', x: 1858 }],
  [{ kind: 'husk', x: 1905 }, { kind: 'husk', x: 1945 }, { kind: 'husk', x: 1495 }, { kind: 'moth', x: 1740, deep: true }],
] }];
/** The choir throws burning coals out of the picture while the hero is between these. */
export const RAINS: { from: number; to: number }[] = [{ from: 1380, to: 1520 }, { from: 1950, to: 2030 }];
export const VENTS = [660, 930, 1965, 2345];
/** The Saint cannot wait: its hand comes down here, long before the hero has seen what it belongs to. */
export const HANDS = [2140, 2255, 2390];
export function floorAt(x: number, y: number, t = 0): number {
  let top = -Infinity; for (const [a, b] of SEGMENTS) if (x > a && x < b && y >= -12) top = 0;
  for (const [i, s] of SLABS.entries()) { const h = slabY(i, t); if (Math.abs(x - s.x) < SLAB && h <= y && h > top) top = h; } return top;
}
export const slabY = (i: number, t: number) => SLABS[i].y + Math.sin(t * 1.1 + i * 1.9) * 2.5;

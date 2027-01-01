// The hole in the hall's far wall, shared by what happens inside (Fist.ts) and outside (game/colossus/Cast.ts): when it opens, where it is, and what is seen through it.
import { swing, type Breach, type Orbit, type Shards } from '../../engine/renderer/Renderer';
import { ease } from '../combat';
import { THEMES, lin } from '../levels/themes';
import { colours } from '../Encounter';
const { max } = Math;
/** Seconds: it begins to cover the window, has covered it, the walls give, the window breaks and draws him in, everything bursts. */
export const COVER = 0.5,
  DARK = 2.5,
  CRACKS = [3.3, 3.95, 4.45],
  BREACH = 4.9,
  END = 5.95;
/** The light behind the walls: the black sun's. The same in the hall and outside. */
export const GLOW = lin(THEMES.giant.key).map((c, i) => c * 0.3 + [0.85, 0.22, 0.05][i]);
/** Where the hole is, and how far in the viewer has gone when it bursts. */
export const HOLE: [number, number] = [0, 126];
export const LEAN = 0.16,
  IN = 34;
/** The viewer, with the hall leaning. */
export const eye = (lean: number, t: number): Orbit => ({
  x: 0,
  y: 0,
  far: 520,
  roll: lean,
  pivot: [0, 100, 0],
  zoom: 1 + 0.07 * ease(t / DARK) + 0.13 * ease(lean / LEAN),
  at: [0, 108],
  relief: 1,
});
/** Where the hole is in the picture. */
export const seen = (o: Orbit): [number, number] => {
  const [x, y] = swing(o, HOLE[0], HOLE[1], 0);
  return [(x - o.at[0]) * o.zoom, 108 + (y - o.at[1]) * o.zoom];
};
/** The last picture's hole, and how large he is in it. */
export const GAP = seen(eye(LEAN, END)),
  SMALL = eye(LEAN, END).zoom / 2.45;
/** How far from the hole the wall has come loose at which second: it opens in one movement that only swells, and runs on while he is already outside. */
const WHEN = [
  0,
  CRACKS[0],
  9,
  CRACKS[0] + 0.25,
  20,
  CRACKS[1],
  31,
  CRACKS[2],
  44,
  BREACH,
  62,
  BREACH + 0.4,
  86,
  BREACH + 0.75,
  120,
  END,
  200,
  END + 0.3,
  420,
  END + 0.75,
];
/** t: seconds since the scene began. */
export const breach = (
  t: number,
  hole: [number, number],
  sky?: Omit<NonNullable<Breach['sky']>, 'time' | 'colours'>,
): Breach => ({
  t,
  when: WHEN,
  hole,
  in: IN * ease((t - BREACH) / (END - BREACH)) + 800 * max(0, t - END) ** 1.4,
  rays: (0.75 + 0.3 * ease((t - CRACKS[2]) / 1.2)) * (1 - ease((t - END - 0.3) / 0.8)),
  glow: GLOW,
  kept: ease((t - END) / 0.3),
  ...(sky ? { sky: { ...sky, time: t - END, colours: colours('giant') } } : {}),
});
/** The slabs t seconds after the burst. */
export const shards = (t: number): Shards => ({
  reach: 999,
  heave: 1.1,
  t,
  hole: GAP,
  glow: GLOW,
  power: 1.4,
  cam: [0, 0, IN, 0],
  kept: t > 0,
});

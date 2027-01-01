// The level he was picked for: one short stretch of road, always the same, and a little more rotten every time it starts over.
// Lengths in stage units. One block is 24 wide; he is 40 tall and jumps 66 high. y 0 is the ground.
export const T = 24;
export type Kind = 'brick' | 'eye' | 'pipe' | 'stone' | 'digit';
/** Something solid. x0..x1 and y0..y1 are its sides. */
export interface Solid {
  kind: Kind;
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  hp: number;
  /** How far an eye is open, 0..1. */
  open: number;
  /** An eye that has given what it had. */
  spent: boolean;
  /** Seconds since it was last struck. */
  struck: number;
  seed: number;
}
export const START = 84,
  END = 84 * T,
  POLE = 77 * T,
  HALF_WAY = 50.5 * T;
/** Solid ground, by columns. Between them it is open. */
export const GROUND: [number, number][] = [
  [-12, 27],
  [30, 46],
  [49, 66],
  [69, 96],
];
const ROWS: [string, number, number][] = [
  ['BEB', 12, 3],
  ['BEBBEB', 36, 3],
  ['BB', 54, 3],
  ['EBE', 57, 5],
];
/** Column, height. */
const PIPES: [number, number][] = [
  [20, 36],
  [32, 52],
  [62, 52],
];
const STONES: [number, number][] = [
  [43, 1],
  [44, 2],
  [45, 3],
  [49, 1],
  [70, 1],
  [71, 2],
  [72, 3],
  [73, 4],
];
/** Pipes with something in them, by the run it first shows itself in. */
export const NESTS: {
  pipe: number;
  from: number;
}[] = [
  { pipe: 1, from: 0 },
  { pipe: 2, from: 0 },
  { pipe: 0, from: 1 },
];
export const pipeAt = (i: number) => ({ x: (PIPES[i][0] + 1) * T, top: PIPES[i][1] });
/** Coins: they hang where a jump takes him anyway. */
export const COINS: [number, number][] = [
  [10, 62],
  [11, 74],
  [28, 78],
  [28.9, 78],
  [37, 112],
  [38, 112],
  [39, 112],
  [40, 112],
  [47, 118],
  [48, 118],
  [57.5, 160],
  [58.5, 160],
  [59.5, 160],
  [67, 74],
  [68, 74],
].map(([c, y]) => [c * T + 12, y]);
/** The strung: column, and the run they first come in. */
export const STRUNG: [number, number][] = [
  [18, 0],
  [27, 0],
  [40, 0],
  [56, 0],
  [61, 0],
  [24, 1],
  [47, 1],
  [53, 1],
  [69, 1],
  [34, 2],
  [66, 2],
];
export function solids(): Solid[] {
  const out: Solid[] = [],
    add = (kind: Kind, x0: number, x1: number, y0: number, y1: number, hp: number) =>
      out.push({ kind, x0, x1, y0, y1, hp, open: 0, spent: false, struck: 9, seed: (out.length * 0.618) % 1 });
  for (const [row, col, high] of ROWS)
    [...row].forEach((c, i) =>
      add(c === 'E' ? 'eye' : 'brick', (col + i) * T, (col + i + 1) * T, high * T, (high + 1) * T, 14),
    );
  for (const [c, h] of PIPES) add('pipe', c * T, (c + 2) * T, 0, h, 1e9);
  for (const [c, n] of STONES) for (let i = 0; i < n; i++) add('stone', c * T, (c + 1) * T, i * T, (i + 1) * T, 1e9);
  // The one block of bone he wakes up on.
  add('stone', START - 12, START + 12, 0, T, 1e9);
  out[out.length - 1].seed = 0;
  return out;
}
export const onGround = (x: number) => GROUND.some(([a, b]) => x > a * T && x < b * T);

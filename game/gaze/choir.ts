// The Choir's body: many heads round one throat, and the two openings its fire has to go through. Reads a pose, decides nothing.
import type { Mesh } from '../../engine/renderer/Deep';
export interface Pose {
  /** The middle of the throat, where shots count. */
  x: number;
  y: number;
  /** The openings: how far to each side, how high. */
  gate: number;
  sill: number;
  /** 0 its lips are shut, 1 wide open. */
  open: number;
  /** 0..1: how surely the fire's way is known. The openings are only half there until then. */
  told: number;
  /** 0..1 while fire flies, or it stands on the ground. */
  sing?: number;
  pain?: number;
  /** Seconds since it was beaten. */
  over?: number;
  time?: number;
}
type V3 = [number, number, number];
const { sin, cos, min, max, PI } = Math,
  clamp = (v: number, a: number, b: number) => max(a, min(b, v)),
  mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** Turns: first a leaning towards the camera, then b round the upright, then c in the picture. */
function turned(a: number, b: number, c: number): [V3, V3, V3] {
  const f = (x: number, y: number, z: number): V3 => {
    [y, z] = [y * cos(a) - z * sin(a), y * sin(a) + z * cos(a)];
    [x, z] = [x * cos(b) + z * sin(b), z * cos(b) - x * sin(b)];
    return [x * cos(c) - y * sin(c), x * sin(c) + y * cos(c), z];
  };
  return [f(1, 0, 0), f(0, 1, 0), f(0, 0, 1)];
}
/** Where its singers hang: x, y, z from the throat, size. */
const SINGERS: [number, number, number, number][] = [
  [-27, 7, 14, 1.05],
  [27, 7, 14, 1.05],
  [-48, 14, 8, 0.95],
  [48, 14, 8, 0.95],
  [-68, 27, 2, 0.84],
  [68, 27, 2, 0.84],
  [-15, 27, 17, 0.84],
  [16, 29, 16, 0.8],
  [-35, 36, 10, 0.74],
  [36, 37, 10, 0.74],
  [0, 45, 13, 0.72],
];
export function choir(p: Pose): Mesh[] {
  const out: Mesh[] = [],
    t = p.time ?? 0,
    over = p.over ?? 0,
    open = clamp(over ? 1 : p.open, 0, 1),
    sing = p.sing ?? 0,
    pain = p.pain ?? 0,
    drop = 260 * over * over,
    there = over ? max(0, 1 - over) : 1,
    heat: [number, number, number, number] = [
      0,
      0,
      0,
      over ? 0 : 0.62 * open * (0.85 + 0.15 * sin(t * 9)) + pain * 0.4,
    ],
    sway = 0.025 * sin(t * 0.8),
    X = p.x + sin(t * 90) * pain * 1.6,
    Y = p.y - drop;
  const put = (mesh: string, at: V3, a = 0, b = 0, c = 0, k = 1, solid = there, tile = 70) => {
    const m = turned(a, b, c);
    out.push({
      mesh,
      model: [...m[0].map(v => v * k), 0, ...m[1].map(v => v * k), 0, ...m[2].map(v => v * k), 0, ...at, 1],
      heat,
      tile,
      dim: 1,
      ...(solid < 1 ? { solid } : {}),
    });
  };
  put('c-trunk', [X, Y + 6, 0], 0, 0, sway);
  put('c-coal', [X, Y + 8 - 2 * open, 0], 0, t * 0.3, 0, 0.6 + 0.25 * open);
  for (let i = 0; i < 6; i++) {
    const b = ((i + 0.5) / 6) * PI * 2,
      m = turned(-(open * 0.8 + 0.07 * sin(t * 13 + i) * open) + 0.5 * (1 - open), b, 0),
      R = 20;
    out.push({
      mesh: 'c-petal',
      model: [...m[0], 0, ...m[1], 0, ...m[2], 0, X + sin(b) * R, Y + 5, cos(b) * R * 0.85, 1],
      heat,
      tile: 44,
      dim: 1,
      ...(there < 1 ? { solid: there } : {}),
    });
  }
  // They breathe in one after the other, and sing together.
  SINGERS.forEach(([x, y, z, k], i) => {
    const wide = clamp(open * 1.6 - i * 0.06, 0, 1),
      up = -0.5 * wide - 0.1 * sing * sin(t * 21 + i * 2) + 0.06 * sin(t * 1.1 + i),
      side = x / 90,
      c = sway * 2 + 0.05 * sin(t * 0.9 + i * 1.3) - x * 0.004 * wide,
      m = turned(0.42 + up, side, c),
      n = (q: V3): V3 => [0, 1, 2].map(j => q[0] * m[0][j] * k + q[1] * m[1][j] * k + q[2] * m[2][j] * k) as V3,
      at: V3 = [X + x, Y + y + 16 - over * i * 20, z],
      h = n([0, -17.5, 1.5]);
    put('c-singer', at, 0.42 + up, side, c, k);
    put('c-jaw', [at[0] + h[0], at[1] + h[1], at[2] + h[2]], 0.42 + up + mix(0.05, 0.95, wide), side, c, k);
  });
  for (const e of [-1, 1])
    put(
      'c-slit',
      [p.x + e * p.gate, p.sill - drop * 0.7, 0],
      0,
      0.25 * e * (1 - p.told),
      0.03 * sin(t * 0.7 + e),
      1,
      there * mix(0.35, 1, p.told),
    );
  return out;
}

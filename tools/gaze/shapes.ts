// The third zone's sculptures. +x along the road, +y up, +z towards the camera. The road lies at y=0.
import {
  BONE,
  CABLE,
  FIRE,
  SINEW,
  STONE,
  TOOTH,
  PI,
  abs,
  cone,
  cos,
  ell,
  fbm,
  h1,
  hypot,
  max,
  min,
  round,
  sin,
  smax,
  smin,
  type Blend,
  type P,
  type Shape,
} from '../colossus/kit.ts';
import type { Part } from '../colossus/mesh.ts';
const TAU = PI * 2,
  rough = (r: Blend, x: number, y: number, z: number, f: number, a: number) => {
    if (r.d < a * 2) r.d += (fbm(x * f, y * f, z * f) - 0.45) * a;
  };
const box = (x: number, y: number, z: number, a: number, b: number, c: number) => {
  const u = abs(x) - a,
    v = abs(y) - b,
    w = abs(z) - c;
  return hypot(max(u, 0), max(v, 0), max(w, 0)) + min(max(u, v, w), 0);
};
/** An eye that is shut: a swollen almond with one seam and lashes. a, b: half its size. */
const shut = (r: Blend, x: number, y: number, z: number, a: number, b: number) => {
  if (hypot(x, y, z) > a * 1.6) return;
  r.add(ell(x, y, z, a, b, b * 0.8), BONE, b * 0.3);
  r.cut(max(abs(y + b * 0.18 * cos((x / a) * 1.5)) - b * 0.07, abs(x) - a * 0.92, -z), b * 0.06);
  for (let i = -3; i < 4; i++)
    r.add(
      cone(x, y, z, [i * a * 0.26, -b * 0.15, b * 0.75], [i * a * 0.34, -b * 0.95, b * 1.15], b * 0.07, b * 0.02),
      CABLE,
    );
};

/** The road, the same again every 200. It repeats: a causeway of folded hands and slabs, and below it roots that hold nothing. */
const road: Shape = (x, y, z, r) => {
  const L = 200,
    w = (n: number, p = 0) => sin((x / L) * TAU * n + p),
    edge = 46 + 5 * w(2) + 3 * w(5, 1);
  r.add(box(x, y + 15, z + 4, 999, 14, edge) - 1 + 0.7 * w(9, z * 0.1) * (y > -2 ? 0.3 : 1), STONE);
  for (let i = -3; i < 4; i++) {
    const c = i * 40,
      q = x - c,
      k = h1((((i % 5) + 5) % 5) + 3);
    r.cut(max(abs(q + 5 * sin(z * 0.08 + k * 6)) - 0.8, -y - 9), 0.8);
    const l = 34 + 46 * k,
      zz = 26 * (k - 0.5);
    r.add(cone(x, y, z, [c + 12, -22, zz], [c + 20 + 12 * k, -22 - l, zz * 0.4], 11, 1.5), SINEW, 9);
    r.add(cone(x, y, z - edge * 0.92, [c, -6, 0], [c + 6, -18 - 12 * k, 3], 3.4, 1.2), BONE, 2);
  }
  rough(r, x, y < -3 ? y : -3, z, 0.07, y < -3 ? 5 : 0.6);
};
/** Ground that needs to be seen: one long flat stone with a shut eye under its edge. 100 long. */
const slab: Shape = (x, y, z, r) => {
  r.add(box(x, y + 6, z + 2, 48, 5, 30 - 0.004 * x * x) - 1, BONE);
  for (const s of [-1, 1]) r.add(cone(x, y, z, [s * 30, -9, 0], [s * 8, -27, 0], 7, 2.5), BONE, 8);
  shut(r, x, y + 13, z - 27, 17, 8);
  for (let i = -4; i < 5; i++) r.cut(max(abs(x - i * 11 - 2 * sin(z * 0.2 + i)) - 0.5, -y - 2.5), 0.5);
};
/** A wall that needs to be seen: a gate that was grown shut, with one shut eye. 190 high. */
const wall: Shape = (x, y, z, r) => {
  r.add(box(x + 2 * sin(y * 0.06), y - 92, z + 4, 6 + 2 * sin(y * 0.11 + z * 0.1), 96, 44) - 2, BONE);
  for (let i = 0; i < 9; i++) {
    const c = -40 + i * 10,
      k = h1(i + 7);
    r.add(cone(x, y, z, [-7, 0, c], [-9 - 3 * k, 188, c * 0.8 + 6 * k], 4.4, 2), SINEW, 3);
  }
  rough(r, x, y, z, 0.09, 4);
};
/** One who stands at the edge and does not look: robe, folded hands, and an eye for a face. 250 high. The ball and the lids lie at its face. */
const watcher: Shape = (x, y, z, r) => {
  const s = abs(x),
    a = hypot(x, z),
    fold = 2.4 * sin(Math.atan2(z, x) * 13 + y * 0.02) * max(0, 1 - y / 210);
  r.add((cone(x, y, z, [0, -30, 0], [0, 172, -4], 52, 25) + fold) * 0.75, STONE);
  r.add(ell(x, y - 174, z + 2, 42, 17, 22), STONE, 14);
  void a;
  r.add(cone(s, y, z, [36, 172, 2], [31, 118, 19], 8.5, 6), BONE, 5);
  r.add(cone(s, y, z, [31, 118, 19], [3, 133, 35], 6, 4), BONE, 3);
  for (let i = 0; i < 4; i++)
    r.add(cone(s, y, z, [2 + i, 130 + i * 2, 36], [4 + i * 2, 154 + i * 2 - i * i, 37 - i], 2.1, 0.7), BONE, 1);
  r.add(cone(x, y, z, [0, 182, 0], [0, 206, 2], 9, 11), SINEW, 5);
  r.add(ell(x, y - 222, z, 24, 30, 21), BONE, 6);
  r.cut(ell(x, y - 222, z - 21, 23, 15, 13), 4);
  for (let i = 0; i < 9; i++) {
    const g = (i - 4) * 0.34,
      l = 26 + 16 * h1(i + 11) + (i === 4 ? 20 : 0);
    r.add(
      cone(
        x,
        y,
        z,
        [22 * sin(g), 222 + 26 * cos(g), -3],
        [(26 + l) * sin(g * 1.1), 224 + (28 + l) * cos(g * 1.1), -9],
        3.4,
        0.6,
      ),
      BONE,
      3,
    );
  }
  rough(r, x, y, z, 0.05, 3);
};

export const PARTS: Record<string, Part> = {
  slab: { shape: slab, lo: [-54, -34, -34], hi: [54, 3, 44], cell: 1.4 },
  wall: { shape: wall, lo: [-20, -8, -54], hi: [16, 196, 52], cell: 2.2 },
  watcher: { shape: watcher, lo: [-86, -36, -64], hi: [86, 326, 60], cell: 3 },
};
/** The road comes in five pieces of 40, so that it can end anywhere. */
for (let i = 0; i < 5; i++)
  PARTS[`road${i}`] = {
    shape: (x, y, z, r) => {
      road(x + i * 40 + 20, y, z, r);
      r.cut(20 - abs(x));
    },
    lo: [-22, -112, -62],
    hi: [22, 4, 62],
    cell: 1.7,
  };
for (const [n, cell] of Object.entries({ road0: 5, road1: 5, road2: 5, road3: 5, road4: 5, watcher: 8 }))
  PARTS[`${n}-far`] = { ...PARTS[n], cell };
void round;
void smin;
export type { P };

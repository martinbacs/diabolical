// What he climbs when the giant tips its arm: the side of the forearm, seen from in front. y runs up along the arm, the skin he holds on to lies at z=0, x=0 is its middle.
// Soft flesh takes his claws. The bands of bone that grow across it don't (game/colossus/ascent/shape.ts).
import {
  BONE,
  CABLE,
  FIRE,
  SINEW,
  abs,
  atan2,
  cone,
  cos,
  ell,
  fbm,
  floor,
  h1,
  hypot,
  max,
  min,
  pow,
  round,
  sin,
  smax,
  vn,
  type Shape,
} from './kit.ts';
import type { Part } from './mesh.ts';
import { HALF, LEDGE, TOP } from '../../game/colossus/ascent/shape.ts';
const wide = (y: number) => HALF + 20 + 9 * sin(y * 0.011) + 7 * sin(y * 0.027 + 1) + 3 * sin(y * 0.071);
const sleeve: Shape = (x, y, z, r) => {
  const W = wide(y),
    q = (pow(pow(abs(x) / W, 4) + pow(abs(z + 176) / 170, 4), 0.25) - 1) * 150,
    /* long cords of muscle that run up the arm and cross each other, flat enough to play on */
    u = x + 16 * sin(y * 0.0085) + 8 * sin(y * 0.021 + x * 0.02),
    cord = abs(sin(u * 0.062 + 0.5 * sin(y * 0.006))),
    fine = abs(sin(u * 0.19 + y * 0.012));
  r.add((q + 8 * (1 - pow(cord, 0.55)) + 2.4 * (1 - fine) - 3) * 0.72, SINEW);
  // Old scars: short, deep folds, the kind a claw finds.
  {
    const c = 74,
      i = round(x / c),
      j = floor(y / 62),
      s = h1(i * 7 + j * 13 + 3),
      fx = x - i * c - 20 * (s - 0.5),
      fy = y - (j + 0.5) * 62 - 14 * (h1(i + j * 5) - 0.5),
      a = 0.5 * (h1(i * 3 + j) - 0.5),
      X = fx * cos(a) + fy * sin(a),
      Y = fy * cos(a) - fx * sin(a);
    if (s > 0.35) {
      const l = 15 + 13 * s;
      r.cut(ell(X, Y - 0.006 * X * X, z + 2, l, 4.6, 12), 7);
    }
  }
  // Veins like cables, sunk in at the sides and never in the way.
  for (let i = 0; i < 4; i++) {
    const s = i % 2 ? 1 : -1,
      cx = s * (W - 26 - 20 * (i > 1 ? 1 : 0)) + 12 * sin(y * 0.014 + i * 2),
      cz = -7 - 16 * (i > 1 ? 0 : 1) + 5 * sin(y * 0.02 + i);
    r.add((hypot(x - cx, z - cz) - (8 + 2 * (i % 3)) * (0.88 + 0.12 * abs(sin(y * 0.13)))) * 0.75, CABLE, 1.5);
  }
  // Its own bone breaks out along both edges, pointing up and out.
  for (const s of [-1, 1]) {
    const c = 86,
      j = round((y - (s > 0 ? 40 : 0)) / c),
      o = h1(j * 3 + s + 20),
      py = y - j * c - (s > 0 ? 40 : 0),
      e = wide(j * c);
    r.add(
      cone(x * s, py, z, [e - 16, -14, -44], [e + 20 + 34 * o, 26 + 30 * o, -30 - 20 * o], 14 + 6 * o, 1.2),
      BONE,
      14,
    );
  }
  // The dead in its skin press out through the edges, never where he climbs.
  {
    const c = 250,
      j = round(y / c),
      s = h1(j + 9) > 0.5 ? 1 : -1,
      fx = x * s - (W - 30),
      fy = y - j * c - 40,
      fz = z + 22;
    let k = ell(fx, fy, fz, 24, 34, 24);
    k = smax(k, -ell(abs(fx) - 9, fy - 6, fz - 20, 6, 8, 12), 4);
    k = smax(k, -ell(fx, fy + 15, fz - 19, 6, 11, 12), 4);
    r.add(k * 0.85, BONE, 16);
  }
  // Two ribs that lie round the arm: the one below the first hold, and the one he climbs up on to.
  for (const t of [LEDGE, TOP]) {
    const fy = y - t + 11,
      b = 1 - 0.1 * abs(sin(x * 0.17)),
      e = smax(hypot(fy, z + 2 + 0.0009 * x * x) - 12 * b, abs(x) - HALF - 34, 8);
    r.add(e * 0.85, BONE, 7);
  }
  if (r.d < 14) r.d += (fbm(x * 0.05, y * 0.05, z * 0.05) - 0.45) * 5;
};
/** One piece of the bone that grows across the flesh: a worn plate with a hooked tooth, close against the next. Forty wide. */
const scute =
  (seed: number): Shape =>
  (x, y, z, r) => {
    const X = x + y * 0.1 * (seed - 1),
      side = pow(pow(abs(X) / 21.5, 5) + pow(abs(y) / (22 + 2 * seed), 4), 0.22) - 1;
    r.add(smax(side * 17, abs(z - 1) - 11 - 5 * (1 - min(1, (X * X) / 420)), 9), BONE);
    // ridges of growth, like a horn's
    r.d += 1.5 * abs(sin(y * 0.24 + X * 0.05 + seed)) - 0.5;
    r.add(cone(X, y, z, [3 * (seed - 1), 6, 15], [4 * (1 - seed), -27 - 4 * seed, 22], 7 + seed, 1), BONE, 7);
    r.add(cone(X, y, z, [9 - 9 * seed, 14, 6], [12 - 12 * seed, 33 + 4 * seed, 11], 7, 0.8), BONE, 6);
    // the crack it will break along
    r.cut(max(abs(X * 0.8 + 5 * sin(y * 0.3 + seed) + (seed ? 7 : -7)) - 0.9, 7 - z), 1.5);
    if (r.d < 4) r.d += (fbm(x * 0.12, y * 0.12, z * 0.12 + seed) - 0.45) * 1.8;
  };
/** What its own claw leaves in the flesh: a hole with torn lips. */
const pock: Shape = (x, y, z, r) => {
  const d = hypot(x, y * 0.86),
    a = atan2(y, x),
    R = 17 + 4 * sin(a * 3 + 1) + 3 * sin(a * 7);
  r.add((hypot(d - R, (z + 2) * 1.1) - 5.5 - 2.4 * sin(a * 11)) * 0.7, SINEW);
  for (let i = 0; i < 9; i++) {
    const b = i * 0.698 + 0.2 * h1(i),
      c = cos(b),
      s = sin(b);
    r.add(cone(x, y, z, [c * 20, s * 23, 0], [c * (27 + 6 * h1(i + 5)), s * (30 + 7 * h1(i)), 2], 4.5, 0.8), SINEW, 5);
  }
  r.add(max(d - R, abs(z + 5) - 2), FIRE);
  if (r.d < 4) r.d += (vn(x * 0.2, y * 0.2, z * 0.2) - 0.5) * 1.6;
};
export const ASCENT: Record<string, Part> = {
  sleeve: { shape: sleeve, lo: [-250, -190, -360], hi: [250, TOP + 280, 26], cell: 6.2 },
  'scute-a': { shape: scute(0), lo: [-28, -36, -20], hi: [28, 40, 28], cell: 2.2 },
  'scute-b': { shape: scute(1), lo: [-28, -36, -20], hi: [28, 40, 28], cell: 2.2 },
  'scute-c': { shape: scute(2), lo: [-28, -40, -20], hi: [28, 44, 28], cell: 2.2 },
  pock: { shape: pock, lo: [-40, -44, -12], hi: [40, 44, 10], cell: 1.9 },
};

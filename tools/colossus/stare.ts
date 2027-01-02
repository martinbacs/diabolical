// The great eye under its brow: two lids that tear apart, and the spires on the halo that he hides behind.
import {
  BONE,
  SINEW,
  TOOTH,
  abs,
  cone,
  cos,
  exp,
  fbm,
  h1,
  hypot,
  max,
  min,
  pow,
  sin,
  smax,
  sqrt,
  step,
  type Blend,
  type P,
  type Shape,
} from './kit.ts';
import type { Part } from './mesh.ts';
import { R, SPIRE } from '../../game/colossus/stare/shape.ts';
const rough = (r: Blend, x: number, y: number, z: number, f: number, a: number) => {
  if (r.d < a * 2 + 0.5) r.d += (fbm(x * f, y * f, z * f) - 0.45) * a;
};
const W = R + 26;
/** One lid, shut: its rim lies along y = 0 in front. side 1 is the upper. It rolls back about x. */
const lid =
  (side: number): Shape =>
  (x, y, z, r) => {
    const Y = y * side,
      l = hypot(x, y, z),
      wave = 7 * sin(x * 0.035 + side) + 4 * sin(x * 0.09 + 2 * side),
      up = Y - wave,
      /* folds packed towards the rim, as skin that has been shut for a very long time */
      fold = pow(abs(sin(sqrt(max(0, up + 6)) * 1.9 + 0.35 * sin(x * 0.021 + side))), 1.6),
      thick = 15 + 9 * exp(-(((up - 9) / 15) ** 2)) - 7 * (1 - fold) * step(4, 30, up);
    r.add(max(smax(abs(l - W) - thick, -up, 9), -z - 30, Y - 190), SINEW);
    // Ridges of bone that grow out of the folds and end as thorns over the brow.
    for (let i = -4; i <= 4; i++) {
      const u = (i + 0.3 * h1(i + 9 * side)) * 43;
      if (abs(u) > 190) continue;
      const on = (yy: number, out: number): P => [
          u * (1 + 0.0012 * yy),
          yy * side,
          sqrt(max(900, (W + out) ** 2 - u * u - yy * yy)),
        ],
        a = on(168, 4),
        b = on(96, 12),
        c = on(34 + 12 * h1(i + 3), 15);
      r.add(min(cone(x, y, z, a, b, 13, 10), cone(x, y, z, b, c, 10, 7)), BONE, 13);
    }
    // Horns where lashes would be. They cross those of the other lid while it is shut.
    for (let i = -6; i <= 6; i++) {
      const u = (i + (side > 0 ? 0 : 0.5)) * 29,
        h = h1(i * 3 + 40 * side);
      if (abs(u) > 185) continue;
      const z0 = sqrt(max(400, W * W - u * u)) + 6,
        len = 34 + 34 * h * (1 - abs(u) / 260);
      const a: P = [u, 12 * side, z0 - 4],
        b: P = [u + 4 * (h - 0.5), (4 - len * 0.45) * side, z0 + 15],
        c: P = [u * 0.985, (4 - len) * side, z0 + 9];
      r.add(cone(x, y, z, a, b, 9.5, 6), TOOTH, 9);
      r.add(cone(x, y, z, b, c, 6, 0.7), TOOTH, 2);
    }
    rough(r, x, y, z, 0.055, 5);
  };
/** A spire: three bones grown round each other, hooked, hollow between them lower down. */
const spire: Shape = (x, y, z, r) => {
  const H = SPIRE.high,
    F = SPIRE.foot,
    u = max(0, min(1, y / H)),
    bend = 7 * sin(u * 3.14) - 5 * u;
  for (let i = 0; i < 3; i++) {
    const pts = [0, 0.25, 0.5, 0.75, 1].map((v): P => {
      const a = i * 2.094 + v * 2.6,
        q = F * 0.62 * (1 - v) ** 0.8;
      return [cos(a) * q + 7 * sin(v * 3.14) - 5 * v, v * (H - i * 9) - 6, sin(a) * q];
    });
    for (let k = 0; k < 4; k++)
      r.add(cone(x, y, z, pts[k], pts[k + 1], 9.5 * (1 - k * 0.23), 9.5 * (1 - (k + 1) * 0.235)), BONE, 3);
  }
  r.add(hypot(x - bend, z) - F * (1 - u) ** 0.9 * 0.9 + max(0, abs(y - H / 2) - H / 2), SINEW, 5);
  for (let i = 0; i < 6; i++) {
    const v = 0.14 + i * 0.13,
      s = i % 2 ? 1 : -1,
      q = F * (1 - v);
    r.add(
      cone(x, y, z, [s * q * 0.7 + 4, v * H, 0], [s * (q + 9 + 5 * h1(i)) + 4, v * H + 13, 5 * h1(i + 5)], 4.6, 0.6),
      BONE,
      3,
    );
  }
  r.add(cone(x, y, z, [0, -8, 0], [0, 12, 0], F + 7, F - 2), BONE, 9);
  rough(r, x, y, z, 0.11, 2.6);
};
/** What is left when its gaze has burned one through. */
const snag: Shape = (x, y, z, r) => {
  for (let i = 0; i < 4; i++) {
    const a = i * 1.57 + 0.5,
      h = 16 + 16 * h1(i + 2);
    r.add(cone(x, y, z, [cos(a) * 9, -6, sin(a) * 8], [cos(a) * 7, h, sin(a) * 6], 7.5, 1.6), BONE, 3);
  }
  r.add(cone(x, y, z, [0, -8, 0], [0, 9, 0], SPIRE.foot + 7, SPIRE.foot - 2), BONE, 8);
  rough(r, x, y, z, 0.12, 3);
};
export const STARE: Record<string, Part> = {
  'great-up': {
    shape: lid(1),
    lo: [-262, -64, -40],
    hi: [262, 200, 275],
    cell: 3.4,
  },
  'great-low': {
    shape: lid(-1),
    lo: [-262, -200, -40],
    hi: [262, 64, 275],
    cell: 3.4,
  },
  spire: { shape: spire, lo: [-32, -14, -28], hi: [36, 112, 30], cell: 1.6 },
  snag: { shape: snag, lo: [-28, -14, -28], hi: [28, 40, 28], cell: 1.25 },
};

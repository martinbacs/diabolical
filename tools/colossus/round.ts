// Sketches for three ways to fight on the halo: its horn that lies along it, a nail in its crown, a broken pillar to stand on, and the three pieces of a round window.
import {
  BONE,
  SINEW,
  TOOTH,
  abs,
  cone,
  cos,
  fbm,
  h1,
  hypot,
  max,
  min,
  sin,
  smax,
  type Blend,
  type P,
  type Shape,
} from './kit.ts';
import type { Part } from './mesh.ts';
const rough = (r: Blend, x: number, y: number, z: number, f: number, a: number) => {
  if (r.d < a * 2 + 0.5) r.d += (fbm(x * f, y * f, z * f) - 0.45) * a;
};
/** Its point is at x=0 and goes first. It lies along the halo, then bends inwards to the skull. */
const horn: Shape = (x, y, z, r) => {
  const pts: P[] = [
      [0, 3, 4],
      [45, 7, 3],
      [95, 10, -6],
      [150, 18, -40],
      [200, 34, -110],
      [228, 62, -200],
      [226, 96, -310],
      [200, 118, -430],
      [150, 120, -570],
    ],
    w = [0.8, 6, 10, 15, 21, 29, 38, 46, 50];
  for (let i = 0; i < 8; i++) r.add(cone(x, y, z, pts[i], pts[i + 1], w[i], w[i + 1]), BONE, 5);
  // Rings grow round it, closer towards the root.
  if (r.d < 8) {
    const u = x * 0.22 - z * 0.13;
    r.d += 1.5 * abs(sin(u)) * min(1, max(0, (x - 20) / 60)) - 0.4;
  }
  rough(r, x, y, z, 0.08, 2.4);
};
/** Driven through the halo from outside. Its head is at the bottom, its point up. */
const nail: Shape = (x, y, z, r) => {
  const a = 0.5 * sin(y * 0.02),
    X = x * cos(a) - z * sin(a),
    Z = x * sin(a) + z * cos(a),
    w = y < 150 ? 11 : 11 * max(0, (262 - y) / 112);
  r.add(smax(max(abs(X), abs(Z)) - w, max(-y - 6, y - 262), 2), BONE);
  for (let i = 0; i < 5; i++) {
    const h = 34 + i * 30,
      s = i % 2 ? 1 : -1;
    r.add(cone(x, y, z, [s * 7, h, 0], [s * (20 - i), h - 13, 3], 4.6, 0.7), TOOTH, 3);
  }
  r.add(smax(hypot(x, z) - 24 - 2 * sin(5 * Math.atan2(x, z)), abs(y) - 8, 5), SINEW, 5);
  rough(r, x, y, z, 0.12, 2.2);
};
/** What is left of a pillar. He stands on top, at 58. */
const pillar: Shape = (x, y, z, r) => {
  const a = Math.atan2(z, x),
    R = 15 + 4 * ((y - 28) / 28) ** 2 + 1.6 * sin(a * 8);
  r.add(smax(hypot(x, z) - R, max(-y - 6, y - 50), 4), BONE);
  r.add(smax(smax(abs(x) - 30 - 2 * h1(Math.round(z / 9)), abs(z) - 17, 4), abs(y - 53) - 4.5, 2.5), BONE, 3);
  r.add(smax(smax(abs(x) - 25, abs(z) - 20, 4), abs(y) - 6, 3), BONE, 4);
  for (let i = 0; i < 4; i++) {
    const s = i < 2 ? 1 : -1;
    r.add(cone(x, y, z, [s * 13, 40, i % 2 ? 9 : -9], [s * 27, 49, i % 2 ? 11 : -11], 4, 3), SINEW, 4);
  }
  rough(r, x, y, z, 0.13, 2.4);
};
/** A third of a round window, its middle at 0,0, as high as one of three floors. */
export const PANE = { R: 62, floor: 58 };
const pane =
  (i: number): Shape =>
  (x, y, z, r) => {
    const d = hypot(x, y),
      a = Math.atan2(y, x),
      band = abs(y - (i - 1) * PANE.floor) - PANE.floor / 2 + 1.2;
    r.add(hypot(d - PANE.R - 8, z) - 9 - 1.3 * sin(a * 26 + z * 0.3), BONE);
    r.add(hypot(d - PANE.R + 4, z - 5) - 3.2, SINEW, 3);
    for (let k = 0; k < 20; k++) {
      const q = (k * 6.2832) / 20 + 0.1,
        l = 24 + 12 * h1(k);
      r.add(
        cone(
          x,
          y,
          z,
          [cos(q) * 72, sin(q) * 72, 0],
          [cos(q + 0.06) * (72 + l), sin(q + 0.06) * (72 + l), -3],
          6.5,
          0.8,
        ),
        BONE,
        3,
      );
    }
    r.d = smax(r.d, band, 2);
    rough(r, x, y, z, 0.12, 2);
  };
const P3 = (i: number): Part => ({
  shape: pane(i),
  lo: [-112, (i - 1) * 58 - 33, -16],
  hi: [112, (i - 1) * 58 + 33, 20],
  cell: 1.7,
});
export const ROUND: Record<string, Part> = {
  horn: { shape: horn, lo: [-6, -12, -620], hi: [280, 180, 30], cell: 2.6 },
  stake: { shape: nail, lo: [-34, -14, -34], hi: [34, 268, 34], cell: 1.7 },
  pillar: { shape: pillar, lo: [-38, -12, -28], hi: [38, 64, 28], cell: 1.5 },
  'pane-0': P3(0),
  'pane-1': P3(1),
  'pane-2': P3(2),
};

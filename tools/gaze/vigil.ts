// The Vigil, a clock that does not run while it is watched. Four stilts carry a yoke; from the yoke hangs a burning weight on a long spine.
// Stage units, he stands 40 tall. Each piece turns round its own joint at the origin; y is up, +x is forward.
import {
  BONE,
  CABLE,
  HEART,
  SINEW,
  TOOTH,
  abs,
  clamp,
  cone,
  ell,
  fbm,
  hose,
  hypot,
  max,
  muscle,
  sin,
  smax,
  type Blend,
  type P,
  type Shape,
} from '../colossus/kit.ts';
import type { Part } from '../colossus/mesh.ts';
const rough = (r: Blend, x: number, y: number, z: number, f: number, a: number) => {
  if (r.d < 1.5) r.d += (fbm(x * f, y * f, z * f) - 0.45) * a;
};
/** The pivot at the origin; hips at x ±9, z ±7. A crown of thin hands of a clock stands behind a head bowed to look at its own weight. */
const yoke: Shape = (x, y, z, r) => {
  const Z = abs(z);
  r.add(ell(x, y - 3, z, 9.5, 3.6, 6) * 0.9, BONE);
  r.cut(ell(x, y + 1.2, z, 5.5, 3.4, 2.6), 1);
  for (const s of [-1, 1]) {
    r.add(muscle(x, y, Z, [s * 2, 4, 3], [s * 9, 0.4, 7], 1.5, 2.2, 1.3, 7), SINEW, 0.8);
    r.add(ell(x - s * 9, y, Z - 7, 2, 2, 1.8), TOOTH, 0.6);
  }
  r.add(cone(x, y, z, [0, 0, -4], [0, 0, 4], 1.3, 1.3), TOOTH, 0.4);
  r.add(muscle(x, y, z, [-3, 5, 0], [7, 11, 0], 2.8, 2.3, 1.5, 9), CABLE, 1);
  const hx = x - 9.5,
    hy = y - 9;
  let h = ell(hx * 0.9 + hy * 0.3, hy * 0.9 - hx * 0.3, z, 3, 5.6, 2.8);
  h = smax(h, -ell(hx - 2.8, hy + 1.5, z, 1.6, 3, 1.5), 0.5);
  r.add(h * 0.9, TOOTH, 0.5);
  for (let i = 0; i < 9; i++) {
    const a = -0.25 + i * 0.3,
      l = 11 + 6 * (i % 3 === 0 ? 1 : 0) + 2 * sin(i * 2.3);
    r.add(
      cone(x, y, z, [-2 - sin(a) * 2, 6, 0], [-2 - sin(a) * l, 6 + Math.cos(a) * l, ((i % 2) - 0.5) * 3], 0.75, 0.06),
      TOOTH,
      0.6,
    );
  }
  rough(r, x, y, z, 0.7, 0.4);
};
/** Hip to knee, down to -40. */
const upper: Shape = (x, y, z, r) => {
  r.add(cone(x, y, z, [0, 0, 0], [0, -40, 0], 1.2, 0.8), BONE);
  r.add(muscle(x, y, z, [0.3, -1, 0], [0, -26, 0], 0.9, 2.1, 0.4, 7), SINEW, 0.6);
  r.add(ell(x, y + 40, z, 1.7, 1.9, 1.6), TOOTH, 0.6);
  r.add(cone(x, y, z, [0, -39.5, 0], [0, -33, 0], 1.2, 0.3), TOOTH, 0.4);
  r.add(cone(x, y, z, [0.4, -40, 0], [4.6, -36, 0], 0.8, 0.06), TOOTH, 0.5);
  rough(r, x, y, z, 0.8, 0.3);
};
/** Knee to the point it stands on, down to -44. */
const lower: Shape = (x, y, z, r) => {
  r.add(cone(x, y, z, [0, 0, 0], [0, -30, 0], 1.1, 0.7), BONE);
  r.add(cone(x, y, z, [0, -28, 0], [0, -44, 0], 0.95, 0.08), TOOTH, 0.4);
  r.add(muscle(x, y, z, [-0.5, -1, 0], [-0.3, -18, 0], 0.5, 1.3, 0.3, 6), CABLE, 0.5);
  rough(r, x, y, z, 0.9, 0.25);
};
/** The spine it hangs on, down to -50. */
const rod: Shape = (x, y, z, r) => {
  r.add(hose(x, y, z, [0, 0, 0], [0, -50, 0], 0.95, 1.15, 26, 0.3), CABLE);
  for (let i = 0; i < 13; i++) {
    const v = -4 - i * 3.6;
    r.add(ell(x, y - v, z, 1.75, 0.8, 1.5), TOOTH, 0.4);
    r.add(cone(x, y, z, [-1, v, 0], [-3.4, v + 1.7, 0], 0.5, 0.05), TOOTH, 0.3);
  }
  r.add(ell(x, y, z, 2.2, 2.2, 2), TOOTH, 0.5);
};
/** What burns in the weight; its middle is 9 below its own joint. */
const ember: Shape = (x, y, z, r) => {
  r.add(ell(x, y + 9, z, 5.4, 6.4, 5.2), HEART);
  rough(r, x, y, z, 0.6, 0.9);
  for (let i = 0; i < 5; i++) {
    const a = i * 1.2566;
    r.add(cone(x, y, z, [Math.cos(a) * 2, -1, sin(a) * 2], [Math.cos(a) * 5.4, -10, sin(a) * 5], 0.5, 0.3), SINEW, 0.5);
  }
  r.add(cone(x, y, z, [0, 0.5, 0], [0, -4, 0], 1.6, 2.4), CABLE, 0.8);
};
/** One of its two lids, hinged at the origin and shut round the ember on the +x side. Its rim is a row of teeth, and its lower end a hook. */
const lid: Shape = (x, y, z, r) => {
  const Y = y + 9;
  let d = ell(x, Y, z, 8.4, 9.6, 7);
  d = smax(d, -ell(x, Y, z, 7, 8.2, 5.7), 0.3);
  d = smax(d, -x + 0.2, 0.3);
  r.add(d * 0.85, BONE);
  if (r.d < 3)
    for (let i = 0; i < 3; i++) {
      const q = abs(hypot(x / 8.4, Y / 9.6) - (0.35 + i * 0.22)) * 8;
      r.add(max(q - 0.35, abs(d) - 0.55), TOOTH, 0.4);
    }
  for (let i = 0; i < 6; i++) {
    const a = -1.15 + i * 0.46,
      zz = 6.3 * sin(a) * 1,
      yy = -9 - 8.8 * Math.cos(a) * (i % 2 ? 0.72 : 0.8);
    void zz;
    r.add(
      cone(
        x,
        y,
        abs(z),
        [0.8, yy + 5 * clamp(a, 0, 1), 6 - abs(a)],
        [-1.6, yy + 5 * clamp(a, 0, 1) - 0.8, 5.4 - abs(a)],
        0.6,
        0.06,
      ),
      TOOTH,
      0.3,
    );
  }
  r.add(cone(x, y, z, [1, -17.6, 0], [-1.2, -22, 0], 1.3, 0.06), TOOTH, 0.8);
  rough(r, x, y, z, 0.7, 0.4);
};
const box = (shape: Shape, lo: P, hi: P, cell: number): Part => ({ shape, lo, hi, cell });
export const PARTS: Record<string, Part> = {
  'v-yoke': box(yoke, [-22, -5, -10], [15, 25, 10], 0.72),
  'v-upper': box(upper, [-3.4, -43, -3], [5.6, 2.4, 3], 0.62),
  'v-lower': box(lower, [-3, -45, -2.6], [2.6, 2.2, 2.6], 0.55),
  'v-rod': box(rod, [-4.4, -52, -2.8], [3, 3.2, 2.8], 0.55),
  'v-ember': box(ember, [-7, -18, -7], [7, 2.6, 7], 0.8),
  'v-lid': box(lid, [-3, -23, -8.4], [9.6, 2, 8.4], 0.66),
};

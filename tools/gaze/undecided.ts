// The Undecided, in pieces that each turn round their own joint. Stage units: he stands 40 tall. All face +x, y is up, +z comes towards the camera.
// It has three faces for one head. As long as nobody looks they stand apart, each turned to another world; seen, they slam shut into one.
import {
  BONE,
  CABLE,
  HEART,
  SINEW,
  TOOTH,
  abs,
  atan2,
  clamp,
  cone,
  ell,
  fbm,
  hose,
  hypot,
  max,
  min,
  muscle,
  sin,
  smax,
  sqrt,
  type Blend,
  type P,
  type Shape,
} from '../colossus/kit.ts';
import type { Part } from '../colossus/mesh.ts';
const rough = (r: Blend, x: number, y: number, z: number, f: number, a: number) => {
  if (r.d < 1.5) r.d += (fbm(x * f, y * f, z * f) - 0.45) * a;
};
/** Hip at the origin, neck at 2.6, 14.6. A cage that never closed in front; what burns in it burns only when it is real. */
const torso: Shape = (x, y, z, r) => {
  const bx = -2.6 + 0.05 * (y - 6) ** 2,
    wide = 1 - 0.32 * clamp((9 - y) / 9, 0, 1);
  for (let i = 0; i < 8; i++) {
    const v = i * 2 - 0.4,
      vx = -2.6 + 0.05 * (v - 6) ** 2;
    r.add(ell(x - vx, y - v, z, 1.15, 0.8, 1.05) * 0.9, BONE, 0.5);
    r.add(cone(x, y, z, [vx - 0.4, v, 0], [vx - 3.1 - 0.5 * sin(i * 1.7), v + 1.7, 0], 0.52, 0.07), TOOTH, 0.4);
  }
  for (let i = 0; i < 5; i++) {
    const v = 6 + i * 1.75,
      R = 3.5 - 0.22 * (i - 2) ** 2,
      X = x - bx - R * 0.86,
      l = hypot(X * 0.95, z * 1.12),
      a = atan2(z, X);
    r.add(max(hypot(l - R, y - v + 0.42 * X) - 0.5, abs(a) < 0.5 ? 0.6 - abs(a) : -1) * 0.8, TOOTH, 0.35);
  }
  r.add(muscle(x, y, z, [-1.6, 1, 0], [-1.2, 7, 0], 1.7, 1.1, 1.5, 9), CABLE, 0.7);
  r.add(ell(x + 0.4, y - 0.2, z, 2.4, 1.9, 3.1) * 0.9, BONE, 0.8);
  r.cut(ell(x - 1.4, y + 0.3, abs(z) - 1.5, 1.3, 1, 1), 0.4);
  r.add(ell(x - 0.6, y - 9.6, z, 1.9 * wide, 3.2, 1.7), HEART);
  for (const s of [-1, 1]) {
    r.add(muscle(x, y, z, [-0.6, 13.4, s * 0.6], [1, 12.7, s * 4], 0.9, 1.15, 0.8, 7), SINEW, 0.5);
    r.add(hose(x, y, z, [-1.5, 2, s * 1.1], [0.6, 13.8, s * 1.5], 0.42, 0.38, 14, 0.25), CABLE, 0.3);
  }
  r.add(hose(x, y, z, [0.2, 12.6, 0], [2.6, 15, 0], 0.95, 0.8, 5, 0.25), CABLE, 0.5);
  rough(r, x, y, z, 0.9, 0.32);
};
/** A blank half moon, hinged at the neck. Where eyes should be the bone has healed over; it has only a slit from brow to chin. */
const mask: Shape = (x, y, z, r) => {
  const Y = y - 3.6,
    c = -0.034 * Y * Y,
    k = 1 - 0.35 * clamp(-Y / 7, 0, 1);
  let d = ell(x - 1.2 - c, Y, z, 2.5, 8, 3.1 * k);
  d = smax(d, -ell(x + 0.5 - c, Y - 0.3, z, 2.5, 7.4, 2.5 * k), 0.35);
  r.add(d * 0.75, TOOTH);
  for (const s of [-1, 1]) r.cut(ell(x - 3.6 - c, Y - 1.6, z - s * 1.35, 0.75, 1.35, 0.72), 0.5);
  r.cut(max(abs(z + 0.22 * sin(y * 1.9)) - 0.16, max(abs(Y + 1) - 4.4, -(x - 1.6 - c))), 0.12);
  for (let i = 0; i < 4; i++) {
    const v = -3.8 + i * 1.5;
    r.add(
      cone(x, Y, z, [3.1 + -0.034 * v * v, v, -0.75], [3.2 - 0.034 * v * v, v + 0.35, 0.75], 0.16, 0.12),
      CABLE,
      0.1,
    );
  }
  r.add(cone(x, y, z, [0.2, 9, 0], [-3.6, 14.2, 0], 0.8, 0.06), TOOTH, 0.6);
  r.add(cone(x, y, z, [-0.2, -0.6, 0], [0.6, 1.2, 0], 0.8, 0.7), CABLE, 0.5);
  rough(r, x, y, z, 1.1, 0.22);
};
/** Hip to knee, down to -12.5. */
const thigh: Shape = (x, y, z, r) => {
  r.add(cone(x, y, z, [0, 0.4, 0], [0, -12.5, 0], 1, 0.75), BONE);
  r.add(ell(x, y, z, 1.6, 1.5, 1.5), BONE, 0.6);
  r.add(ell(x - 0.2, y + 12.5, z, 1.45, 1.35, 1.3), TOOTH, 0.5);
  r.add(muscle(x, y, z, [-0.6, 0, 0], [-0.4, -10.5, 0], 0.9, 2, 0.5, 8), SINEW, 0.5);
  r.add(cone(x, y, z, [0.8, -12.4, 0], [3.4, -10.6, 0], 0.7, 0.06), TOOTH, 0.4);
  rough(r, x, y, z, 1, 0.25);
};
/** Knee to a single point, down to -15. */
const shin: Shape = (x, y, z, r) => {
  const c = 0.9 * sin(clamp(-y / 15, 0, 1) * 3.14);
  r.add(cone(x + c, y, z, [0, 0.2, 0], [0, -9, 0], 1, 0.7), BONE);
  r.add(cone(x + c, y, z, [0, -9, 0], [0, -15, 0], 0.72, 0.06), TOOTH, 0.3);
  r.add(muscle(x + c, y, z, [-0.7, -0.4, 0], [-0.4, -7.5, 0], 0.5, 1.15, 0.3, 6), CABLE, 0.4);
  r.add(cone(x + c, y, z, [-0.3, -8.6, 0], [-3, -7.2, 0], 0.5, 0.05), TOOTH, 0.3);
  rough(r, x, y, z, 1.1, 0.2);
};
/** Shoulder to elbow, down to -9. */
const arm: Shape = (x, y, z, r) => {
  r.add(cone(x, y, z, [0, 0, 0], [0, -9, 0], 0.85, 0.6), BONE);
  r.add(ell(x, y, z, 1.35, 1.35, 1.3), TOOTH, 0.5);
  r.add(muscle(x, y, z, [0.3, -0.4, 0.2], [0.2, -8, 0], 0.5, 1.05, 0.35, 7), SINEW, 0.4);
  r.add(ell(x, y + 9, z, 1, 1, 1), BONE, 0.4);
  rough(r, x, y, z, 1.1, 0.2);
};
/** Elbow to the tip of a scythe, down to -21: this is what cuts. The edge is on the +x side. */
const blade: Shape = (x, y, z, r) => {
  const h = clamp(-y / 21, 0, 1),
    c = 2.6 * sin(h * 3.14) - 1.4 * h * h,
    w = (h < 0.22 ? 0.7 + h * 5 : 1.95 * sqrt(max(0, 1 - (h - 0.22) / 0.78))) + 0.05,
    t = 0.3 * w + 0.25;
  r.add(max((abs(x + c) / w + abs(z) / t - 1) * min(w, t) * 0.75, max(y - 0.3, -21 - y)), TOOTH);
  r.add(cone(x + c - 0.1, y, z, [0, 0.3, 0], [0, -7, 0], 0.85, 0.3), BONE, 0.4);
  for (let i = 0; i < 4; i++) {
    const v = -4 - i * 3,
      C = 2.6 * sin((-v / 21) * 3.14);
    r.add(cone(x, y, z, [-C - 1.3, v, 0], [-C - 3.2 + i * 0.3, v + 1.5, 0], 0.4, 0.04), TOOTH, 0.3);
  }
};
const box = (shape: Shape, lo: P, hi: P, cell: number): Part => ({ shape, lo, hi, cell });
export const PARTS: Record<string, Part> = {
  torso: box(torso, [-7, -3, -6], [7, 17, 6], 0.5),
  mask: box(mask, [-5, -6, -4], [5, 15.5, 4], 0.56),
  thigh: box(thigh, [-3.4, -15, -3], [4.6, 2.6, 3], 0.5),
  shin: box(shin, [-5, -16, -2.4], [2.6, 2.2, 2.4], 0.44),
  arm: box(arm, [-2.6, -11, -2.4], [2.6, 2.4, 2.4], 0.46),
  blade: box(blade, [-7.6, -22, -2], [2.6, 2, 2], 0.48),
};

// The Vow: one bride, cut down the middle and set up in two places. Both halves are this same piece; +x is the side of the cut, y is up from the ground.
import {
  BONE,
  CABLE,
  HEART,
  PI,
  SINEW,
  TOOTH,
  abs,
  atan2,
  clamp,
  cone,
  cos,
  ell,
  fbm,
  hose,
  hypot,
  max,
  min,
  muscle,
  sin,
  smax,
  type Blend,
  type P,
  type Shape,
} from '../colossus/kit.ts';
import type { Part } from '../colossus/mesh.ts';
const rough = (r: Blend, x: number, y: number, z: number, f: number, a: number) => {
  if (r.d < a * 2) r.d += (fbm(x * f, y * f, z * f) - 0.45) * a;
};
/** Half a gown, half a rib cage with nothing in front, half a face in profile under half a crown. 62 to the brow. */
const half: Shape = (x, y, z, r) => {
  const a = atan2(z, x),
    q = hypot(x, z),
    hem = 5 + 4 * abs(sin(a * 3.5)) + 2 * sin(a * 8),
    R =
      6.4 + 9 * clamp((30 - y) / 27, 0, 1) ** 1.6 + (0.55 + 0.7 * clamp((26 - y) / 20, 0, 1)) * sin(a * 11 + 0.06 * y),
    top = 47;
  let g = max(abs(q - R) - 1, hem - y, y - top) * 0.62;
  g = smax(g, x - 0.6 - 0.5 * sin(y * 1.1), 0.5);
  r.add(g, BONE);
  r.add(smax(ell(x + 1, y - 45, z, 7.4, 4.8, 10.4) * 0.9, x - 1.2, 0.6), TOOTH, 2);
  for (let i = 0; i < 8; i++) {
    const v = 24 + i * 2.7,
      w = 7 - 0.16 * (i - 4) ** 2;
    r.add(max(hypot(q - w, y - v - 0.25 * x) - 0.75, x - 1.6) * 0.85, TOOTH, 0.5);
  }
  r.add(hose(x, y, z, [-5.4, 8, 0], [-4.4, 47, 0], 1.3, 1.1, 13, 0.3), CABLE, 0.8);
  r.add(muscle(x, y, z, [-1, 46, 0], [-0.4, 53, 0], 2.4, 1.9, 2.1, 8), CABLE, 1);
  let f = ell(x + 0.2, y - 58, z, 6.2, 7.6, 5.4);
  f = smax(f, -ell(x - 2, y - 58, z, 4.4, 5.8, 3.6), 0.6);
  f = smax(f, x - 1, 0.5);
  r.add(f * 0.85, TOOTH, 0.8);
  for (const s of [-1, 1]) r.cut(ell(x + 2.6, y - 58.6, z - s * 5, 1.5, 0.8, 1.5), 0.5);
  for (let i = 0; i < 6; i++) {
    const g = 0.1 + i * 0.36,
      l = 17 - i * 1.5 + 3 * (i % 2);
    r.add(
      cone(
        x,
        y,
        z,
        [-6 * sin(g), 58 + 6.6 * cos(g), 0],
        [-(6 + l) * sin(g * 1.05), 58 + (6.6 + l) * cos(g * 1.05), ((i % 2) - 0.5) * 3],
        1.05,
        0.06,
      ),
      TOOTH,
      0.8,
    );
  }
  for (let i = 0; i < 7; i++) {
    const g = PI / 2 + ((i + 0.5) / 7) * PI;
    r.add(
      cone(x, y, z, [13 * cos(g), 7, 13 * sin(g)], [10 * cos(g), -1 + 2 * (i % 2), 10 * sin(g)], 1.1, 0.06),
      SINEW,
      1,
    );
  }
  rough(r, x, y, z, 0.55, 0.5);
};
/** What burns between the ribs. */
const heart: Shape = (x, y, z, r) => {
  r.add(ell(x, y, z, 4.4, 8.6, 5), HEART);
  rough(r, x, y, z, 0.6, 1.2);
};
/** One of two doors of ribs over it, hinged at the origin on the edge towards the camera and reaching to the middle at z -7.4. The same upside down. */
const door: Shape = (x, y, z, r) => {
  const Z = -z,
    arch = 3 * sin(clamp(Z / 15, 0, 0.5) * PI);
  for (let i = -4; i < 5; i++)
    r.add(cone(x - arch, y, Z, [0, i * 2.7, -0.2], [0, i * 2.7 * 0.96, 7.6], 1.05, 0.7), TOOTH, 0.6);
  r.add(max(abs(x - arch) - 0.5, abs(y) - 11.6, abs(Z - 3.6) - 3.6) * 0.8, BONE, 0.6);
  r.add(cone(x, y, z, [0, -12, 0], [0, 12, 0], 0.95, 0.95), CABLE, 0.4);
  rough(r, x, y, z, 0.7, 0.3);
};
/** One link of the arm: from the origin down to -8. */
const link: Shape = (x, y, z, r) => {
  r.add(cone(x, y, z, [0, 0.4, 0], [0, -8, 0], 1.25, 1), CABLE);
  r.add(ell(x, y + 1, z, 2.3, 1.7, 2), TOOTH, 0.6);
  r.add(muscle(x, y, z, [0.6, 0, 0.3], [0.4, -8, 0.3], 0.5, 1, 0.5, 6), SINEW, 0.4);
  r.add(cone(x, y, z, [-1.4, -1, 0], [-3.4, 1.4, 0], 0.6, 0.06), TOOTH, 0.4);
  rough(r, x, y, z, 0.9, 0.25);
};
/** A hand: wrist at the origin, fingers down to about -19; the palm looks along +x. */
const hand: Shape = (x, y, z, r) => {
  r.add(ell(x, y + 4.5, z, 1.9, 4.6, 4) * 0.9, BONE, 1);
  for (let i = 0; i < 4; i++) {
    const u = (i - 1.5) * 2.1,
      l = 1 - 0.12 * abs(i - 1.3);
    const k: P = [-0.9, -8, u],
      m: P = [-0.4, -8 - 5 * l, u * 1.25],
      t: P = [2.2, -8 - 11.5 * l, u * 1.4];
    r.add(cone(x, y, z, [0, -4, u * 0.5], k, 1.1, 1), BONE, 0.7);
    r.add(cone(x, y, z, k, m, 1, 0.8), BONE, 0.4);
    r.add(cone(x, y, z, m, t, 0.85, 0.07), TOOTH, 0.3);
    r.add(ell(x - k[0], y - k[1], z - k[2], 1.2, 1.2, 1.2), TOOTH, 0.3);
  }
  r.add(cone(x, y, z, [0.4, -3, 3], [2.6, -8.4, 5.6], 1.1, 0.8), BONE, 0.7);
  r.add(cone(x, y, z, [2.6, -8.4, 5.6], [4.6, -12, 5], 0.85, 0.07), TOOTH, 0.3);
  rough(r, x, y, z, 0.9, 0.3);
};
const box = (shape: Shape, lo: P, hi: P, cell: number): Part => ({ shape, lo, hi, cell });
void min;
export const PARTS: Record<string, Part> = {
  'w-half': box(half, [-27, -4, -19], [4, 88, 19], 0.74),
  'w-heart': box(heart, [-6.4, -10.6, -7], [6.4, 10.6, 7], 0.8),
  'w-door': box(door, [-2.4, -13.6, -9.6], [5.4, 13.6, 2], 0.5),
  'w-link': box(link, [-4.6, -10, -3], [3.4, 3.6, 3], 0.56),
  'w-hand': box(hand, [-4, -21.6, -6.8], [6, 2.4, 8], 0.5),
};

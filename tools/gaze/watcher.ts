// The Watcher: an eye that hangs in a crown of long bone rays, and two masks it wears, one alive and one dead. +z comes towards the camera, y is up.
import {
  BONE,
  CABLE,
  HEART,
  PI,
  SINEW,
  STONE,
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
/** The socket: the ball of the eye lies at the origin, 30 across half its middle. Folds of skin round it, lashes that are fingers, and cords up into the dark. */
const socket: Shape = (x, y, z, r) => {
  const s = abs(x),
    a = atan2(y, x),
    q = hypot(x * 0.84, y),
    ring = (R: number, w: number, zz: number) => hypot(q - R - 1.2 * sin(a * 7 + R), z - zz) - w;
  r.add(ring(36, 5, -4) * 0.85, SINEW);
  r.add(ring(43, 5.5, -9) * 0.85, BONE, 3);
  r.add(ring(50, 4, -15) * 0.85, SINEW, 3);
  r.add(ell(x, y, z + 20, 50, 42, 14), STONE, 6);
  r.cut(ell(x, y, z - 4, 38, 32, 26), 2);
  for (let i = 0; i < 9; i++) {
    const g = PI * (0.5 + (i - 4) * 0.1),
      e = 1 + 0.14 * (i % 2);
    r.add(
      cone(x, y, z, [43 * cos(g) * 1.15, 43 * sin(g), -5], [52 * cos(g) * 1.18 * e, 53 * sin(g) * e, 9], 3, 2.1),
      BONE,
      2,
    );
    r.add(
      cone(x, y, z, [52 * cos(g) * 1.18 * e, 53 * sin(g) * e, 9], [54 * cos(g) * 1.2 * e, 47 * sin(g) * e, 21], 2, 0.2),
      TOOTH,
      1,
    );
  }
  for (let i = 0; i < 5; i++)
    r.add(
      muscle(s, y, z, [5 + i * 8, 40 - i * 4, -12], [12 + i * 15, 200, -34 - 6 * (i % 2)], 4.4 - i * 0.4, 5.4, 2.4, 8),
      i % 2 ? CABLE : SINEW,
      5,
    );
  for (let i = -3; i < 4; i++)
    r.add(
      cone(
        x,
        y,
        z,
        [i * 9, -42 + i * i * 1.4, -10],
        [i * 7 + 3 * sin(i * 5), -62 - (13 * ((i * i) % 3)) / 2, -8],
        3.2,
        0.2,
      ),
      SINEW,
      3,
    );
  rough(r, x, y, z, 0.12, 1.8);
};
/** One ray of its crown, hinged at the origin and 96 long, straight down: a nail with a head that was a fist, and a point. */
const ray: Shape = (x, y, z, r) => {
  const k = clamp(-y / 96, 0, 1),
    sq = max(abs(x) * 0.94, abs(z) * 0.94, (abs(x) + abs(z)) * 0.72);
  r.add(max(sq - (4.6 * (1 - k) ** 0.8 + 0.25 + 0.4 * sin(y * 0.9) * (1 - k)), y - 1, -97 - y) * 0.8, TOOTH);
  r.add(ell(x, y - 2, z, 7.4, 4.2, 7), BONE, 2);
  for (let i = -1; i < 3; i++)
    r.add(cone(x, y, z, [i * 3.3 - 1.6, 4.5, 3], [i * 3.1 - 1.4, -2, 7.2], 2, 1.5), BONE, 0.7);
  r.add(hose(x, y, z, [0, -9, 0], [0, -30, 0], 5.8, 3.9, 6, 0.25), CABLE, 0.6);
  rough(r, x, y, z, 0.3, 0.5);
};
/** A mask, 78 high, hollow behind. dead: only what doesn't rot is left of it, and its jaw is a piece of its own. */
const mask =
  (dead: boolean): Shape =>
  (x, y, z, r) => {
    const s = abs(x),
      narrow = 1 + 0.32 * clamp(-y / 42, 0, 1) ** 1.5;
    let d = ell(x * narrow, y, z + 7, dead ? 27 : 28, 40, 21);
    d = smax(d, -ell(x * narrow, y, z + 11, 24.5, 36.5, 20), 1);
    d = smax(d, -z - 9 - 0.06 * y, 1);
    r.add(d * 0.8, dead ? STONE : TOOTH);
    if (dead) {
      r.add(ell(s - 15, y + 5, z - 6, 8, 5, 6), STONE, 5);
      r.add(ell(s - 10, y - 16, z - 8, 11, 4.6, 6), STONE, 5);
      r.cut(ell(s - 10.4, y - 6, z - 12, 7.8, 8.4, 13), 2);
      r.cut(max(ell(x, y + 10, z - 14, 5.4 - (y + 10) * 0.24, 7.4, 9), -abs(x) + 0.5), 1);
      r.cut(ell(s - 15, y + 19, z - 6, 5, 7, 14), 2);
      r.cut(y + 25 + 0.01 * x * x, 1);
      for (let i = 0; i < 6; i++)
        r.add(
          cone(
            s,
            y,
            z,
            [1.8 + i * 3, -19 + i * 0.5, 13 - i * i * 0.5],
            [1.8 + i * 2.9, -29 + i * 1.1, 13.4 - i * i * 0.5],
            1.75,
            1,
          ),
          TOOTH,
          0.4,
        );
      for (const [a, b, c, e] of [
        [2, 40, 9, 24],
        [9, 24, 5, 17],
        [9, 24, 17, 22],
        [-14, 34, -9, 22],
      ])
        r.cut(cone(x, y, z, [a, b, 12], [c, e, 14], 1.1, 0.6), 0.4);
    } else {
      r.add(cone(x, y, z, [0, 11, 12], [0, -7, 19], 2.2, 3.6), TOOTH, 4);
      r.add(ell(x, y + 18.4, z - 13.4, 7.6, 2.2, 3), TOOTH, 2);
      r.add(ell(x, y + 22.6, z - 12.6, 5.6, 2.4, 3), TOOTH, 2);
      r.cut(max(abs(y + 20.6 - 0.021 * x * x) - (s < 8 ? 0.9 : 0.55), s - 21, -z), 0.4);
      for (let i = 2; i < 8; i++)
        r.add(
          cone(
            s,
            y,
            z,
            [i * 2.7, -24 + 0.15 * i * i, 14.6 - i * i * 0.2],
            [i * 2.7 + 0.5, -17.6 + 0.15 * i * i, 14.8 - i * i * 0.2],
            0.5,
            0.35,
          ),
          CABLE,
        );
      r.add(ell(s - 11, y - 14.5 - 0.1 * s, z - 11.5, 9.4, 1.8, 2.6), TOOTH, 2.4);
      r.add(ell(x, y + 33, z - 6, 8, 5.6, 7), TOOTH, 4);
      r.cut(ell(s - 11, y - 4 + 0.1 * (s - 11), z - 12, 7.2, 3.9, 14), 1);
      for (const [a, b, c, e] of [
        [3, 40, -2, 27],
        [-2, 27, 5, 17],
        [5, 17, 4, 4],
        [-2, 27, -13, 21],
        [-13, 21, -17, 8],
        [20, 20, 12, 3],
      ])
        r.cut(cone(x, y, z - 6, [a, b, 0], [c, e, 7], 1.1, 0.8), 0.3);
      for (let i = 0; i < 3; i++)
        r.cut(max(abs(s - 11 - i * 2.4 + 1.6 * sin(y * 0.35 + i)) - 0.5, y + 1, -y - 17 + i * 4, 2 - z), 0.3);
    }
    // Its rim is sewn on: hooks all round, and what held it.
    for (let i = 0; i < 9; i++) {
      const g = PI * (0.08 + i * 0.105);
      r.add(
        cone(
          s,
          y,
          z,
          [(26 * sin(g)) / narrow, 38 * cos(g), -8],
          [(32 * sin(g)) / narrow, 45 * cos(g), -12 - 3 * (i % 2)],
          1.9,
          0.2,
        ),
        CABLE,
        1,
      );
    }
    r.add(cone(s, y, z, [5, 36, -5], [13, 52, -11], 3, 0.3), BONE, 2);
    r.add(hose(x, y, z, [0, 38, -6], [0, 190, -30], 2.4, 1.6, 26, 0.3), CABLE, 2);
    rough(r, x, y, z, 0.2, dead ? 1.1 : 0.3);
  };
/** The dead one's jaw, hinged beside its ears at the origin; the chin lies 21 lower. */
const jaw: Shape = (x, y, z, r) => {
  const s = abs(x);
  let d = ell(x, y + 9, z - 2, 19, 14, 16);
  d = smax(d, -ell(x, y + 4, z - 0, 15.4, 13.5, 13), 1.4);
  d = smax(d, y - 1 + 0.1 * z, 1);
  r.add(d * 0.8, STONE);
  r.add(cone(s, y, z, [18, 8, -7], [17, -6, -1], 2.6, 3.4), STONE, 2);
  r.add(ell(x, y + 21, z - 11, 6, 4, 4), STONE, 3);
  for (let i = 0; i < 6; i++)
    r.add(
      cone(
        s,
        y,
        z,
        [1.6 + i * 2.8, -5, 13.6 - i * i * 0.52],
        [1.6 + i * 2.7, 4.4 - i * 0.3, 14.4 - i * i * 0.52],
        1.6,
        0.8,
      ),
      TOOTH,
      0.4,
    );
  rough(r, x, y, z, 0.3, 0.7);
};
/** The ball of its eye, 30 across half its middle, looking along +z: ivory with raised veins, an iris that burns in furrows, and a black slit. */
const ball: Shape = (x, y, z, r) => {
  const q = hypot(x, y, z),
    a = atan2(y, x),
    u = hypot(x, y),
    bulge = z > 0 ? 2.2 * clamp((20 - u) / 8, 0, 1) : 0;
  if (z > 0 && u < 19) r.add(q - 30 - bulge + 0.9 * abs(sin(a * 13 + 0.25 * sin(u))) * clamp((u - 5) / 6, 0, 1), HEART);
  else r.add(q - 30, TOOTH);
  if (z > 0) {
    r.add(hypot(u - 19.4, (q - 30.6) * 1.2) - 1.1, CABLE);
    const slit = max(ell(x, y, 0, 4.6, 16, 9), 20 - q);
    r.cut(slit, 0.4);
    if (slit < 0.7) r.m = CABLE;
  }
  for (let i = 0; i < 11; i++) {
    const g = (i / 11) * PI * 2 + 0.3 * sin(i * 5),
      w = g + 0.16 * sin(u * 0.5 + i * 2);
    if (z > -6 && u > 20 && u < 30)
      r.add(
        max(hypot(atan2(sin(a - w), cos(a - w)) * u, q - 30) - 0.75 * clamp((u - 20) / 7, 0.3, 1), 0) * 0.8,
        SINEW,
        0.4,
      );
  }
};
const box = (shape: Shape, lo: P, hi: P, cell: number): Part => ({ shape, lo, hi, cell });
void min;
export const PARTS: Record<string, Part> = {
  'o-socket': box(socket, [-84, -80, -46], [84, 196, 26], 1.7),
  'o-ball': box(ball, [-33, -33, -12], [33, 33, 35], 1),
  'o-ray': box(ray, [-9, -99, -9], [9, 8, 11], 0.95),
  'o-live': box(mask(false), [-38, -44, -36], [38, 130, 25], 1),
  'o-dead': box(mask(true), [-38, -36, -36], [38, 130, 20], 1),
  'o-jaw': box(jaw, [-23, -28, -13], [23, 10, 21], 0.8),
};

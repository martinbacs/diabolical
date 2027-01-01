// The Choir: many who sing with one throat. Round the throat hang bowed heads with loose jaws; its lips are six long petals. Its fire leaves through two tall openings, shaped like eyes that have nothing in them.
// Each piece turns round its own joint at the origin; y is up, +z comes towards the camera.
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
/** The trunk: the throat's rim at the origin, everything else above it. Pipes of an organ that were ribs once. */
const trunk: Shape = (x, y, z, r) => {
  const s = abs(x),
    a = atan2(z, x),
    q = hypot(x, z * 1.15),
    R = 13 + 9 * clamp((14 - y) / 22, 0, 1) ** 2 + 0.8 * sin(a * 12);
  r.add(max(abs(q - R) - 2, y - 26, -6 - y) * 0.7, SINEW);
  r.add(ell(x, y - 30, z, 21, 16, 15), BONE, 9);
  r.add(cone(x, y, z, [0, 40, 0], [0, 200, -22], 11, 7) + 1.3 * sin(y * 0.55), CABLE, 8);
  for (let i = 0; i < 6; i++) {
    const u = 9 + i * 7.4,
      h = 92 - 9 * i + 7 * sin(i * 2.6),
      zz = -4 - i * 1.6;
    r.add(
      hose(s, y, z, [u * 0.8, 26 + i * 2, zz], [u * 1.32, h, zz - 5], 3.3 - i * 0.16, 3.9 - i * 0.2, 9, 0.16),
      BONE,
      3,
    );
    r.cut(cone(s, y, z, [u * 1.27, h - 6, zz - 4.6], [u * 1.36, h + 6, zz - 5.4], 2.5 - i * 0.16, 2.8 - i * 0.16), 0.6);
    r.add(cone(s, y, z, [u * 1.1, 60 - 4 * i, zz], [u * 1.1 + 7, 55 - 4 * i, zz - 1], 1.5, 1.2), SINEW, 2);
  }
  for (let i = 0; i < 4; i++)
    r.add(
      muscle(s, y, z, [4 + i * 5, 24, 9 - i * 2], [16 + i * 13, 9 + i * 12, 6 - i * 2], 2.6, 3.2, 1.6, 7),
      SINEW,
      3,
    );
  rough(r, x, y, z, 0.12, 2.2);
};
/** One long petal of its lips, hinged at the rim; it hangs down, 24 long, its inner side full of teeth (+z is out). */
const petal: Shape = (x, y, z, r) => {
  const k = clamp(-y / 24, 0, 1),
    w = 8.6 * Math.sqrt(max(0, 1 - k)) * (0.75 + 0.6 * k) + 0.3,
    c = 4.5 * sin(k * PI) - 1;
  r.add(smax(max(abs(x) - w, abs(z - c) - 1.5 + k * 0.9), max(y - 1.5, -24.5 - y), 1.2) * 0.75, SINEW);
  r.add(cone(x, y, z, [0, 1, -0.4], [0, -26, -1.4], 1.7, 0.1), BONE, 1.5);
  for (const s of [-1, 1])
    for (let i = 0; i < 5; i++) {
      const v = -4 - i * 3.7,
        kk = -v / 24,
        ww = 8.6 * Math.sqrt(1 - kk) * (0.75 + 0.6 * kk);
      r.add(
        cone(
          x,
          y,
          z,
          [s * ww * 0.9, v, 4 * sin(kk * PI) - 1],
          [s * (ww * 0.9 - 1.4), v - 2.2, 4 * sin(kk * PI) - 5.4],
          0.95,
          0.08,
        ),
        TOOTH,
        0.5,
      );
    }
  rough(r, x, y, z, 0.3, 0.7);
};
/** A singer: hung by the neck at the origin, the face looks along +z and down. The hood is its own skin. */
const singer: Shape = (x, y, z, r) => {
  r.add(cone(x, y, z, [0, 0, 0], [0, -8, 1], 2.2, 3), CABLE);
  r.add(ell(x, y + 14, z - 1, 7.2, 9.6, 7), TOOTH, 2);
  r.cut(ell(x, y + 21, z - 6, 4.4, 6, 6), 0.8);
  for (const s of [-1, 1]) {
    r.cut(ell(x - s * 2.9, y + 12.4, z - 8, 1.9, 1.1, 2), 0.7);
    r.add(cone(x, y, z, [s * 2, -11.4, 7.2], [s * 5, -11.8, 5.8], 0.55, 0.3), CABLE, 0.3);
  }
  const q = hypot(x, (y + 13) * 0.8);
  r.add(max(ell(x, y + 12, z + 2, 10, 13.5, 8.4), -(q - 6.9), z - 5 + 0.12 * (y + 12)) * 0.7, SINEW, 0.8);
  r.cut(ell(x, y + 24, z - 1, 6.4, 6, 8), 1);
  r.add(cone(x, y, z, [0, -1, -3], [0, 8, -9], 1.6, 0.2), BONE, 1);
  rough(r, x, y, z, 0.35, 0.6);
};
/** Its jaw, hinged at the origin beside the ears; the chin lies 8 ahead. */
const jaw: Shape = (x, y, z, r) => {
  let d = ell(x, y, z - 2, 5.6, 2.6, 7.2);
  d = smax(d, -ell(x, y - 1.7, z - 0.6, 4.2, 2.6, 6.4), 0.5);
  r.add(d * 0.85, TOOTH);
  for (let i = -3; i < 4; i++)
    r.add(cone(x, y, z, [i * 1.25, 0.4, 7.6 - i * i * 0.35], [i * 1.2, 2.4, 7.9 - i * i * 0.35], 0.5, 0.12), BONE, 0.2);
  rough(r, x, y, z, 0.5, 0.4);
};
/** What burns in the throat. */
const coal: Shape = (x, y, z, r) => {
  r.add(ell(x, y + 2, z, 12, 13, 10), HEART);
  rough(r, x, y, z, 0.3, 1.6);
};
/** An opening: two lids that never close round nothing, 56 high, held on a cord. Lashes all round, and hands of a clock in no order. */
const slit: Shape = (x, y, z, r) => {
  const s = abs(x),
    W = 15 * cos((clamp(y / 29, -1, 1) * PI) / 2) ** 0.8,
    d = (s - W) * 0.72,
    u = hypot(d, z * 0.8) - 2.7 - 0.5 * sin(y * 0.9);
  r.add(max(u, abs(y) - 30) * 0.8, BONE);
  r.add(hypot((s - W - 3.6) * 0.7, z + 1.5, max(0, abs(y) - 27)) - 1.7, SINEW, 1.6);
  for (let i = -4; i < 5; i++) {
    const v = i * 6,
      w = 15 * cos(((v / 29) * PI) / 2) ** 0.8,
      l = 9 + 4 * ((i * i) % 3);
    r.add(cone(s, y, z, [w + 2, v, 0], [w + l, v + i * 1.9, -3], 1.4, 0.1), TOOTH, 0.8);
    r.add(cone(s, y, z, [w - 1, v + 1, 1], [w - 3.6, v + 1 + i * 0.3, 2.4], 0.8, 0.08), TOOTH, 0.5);
  }
  r.add(cone(x, y, z, [0, 26, 0], [0, 40, -1], 3, 1.3), BONE, 2);
  r.add(cone(x, y, z, [0, -26, 0], [0, -44, 1], 2.8, 0.1), TOOTH, 2);
  r.add(hose(x, y, z, [0, 38, -1], [0, 230, -16], 1.5, 1.5, 34, 0.25), CABLE, 1);
  rough(r, x, y, z, 0.3, 0.6);
};
const box = (shape: Shape, lo: P, hi: P, cell: number): Part => ({ shape, lo, hi, cell });
export const PARTS: Record<string, Part> = {
  'c-trunk': box(trunk, [-78, -9, -46], [78, 196, 22], 1.7),
  'c-petal': box(petal, [-11, -28, -8], [11, 4, 7], 0.9),
  'c-singer': box(singer, [-12, -27, -13], [12, 3, 10], 0.95),
  'c-jaw': box(jaw, [-7, -4, -7], [7, 4, 11], 0.7),
  'c-coal': box(coal, [-14, -17, -12], [14, 13, 12], 1.6),
  'c-slit': box(slit, [-31, -46, -18], [31, 220, 5], 1.1),
};

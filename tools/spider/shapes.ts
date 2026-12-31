// The spider that ends "Under the Cloth", carved in pieces: its body looks along +z, every piece of a leg stands along +y with its outside towards +z, the iron ring lies flat round y.
// Lengths of the leg's pieces: game/swarm/boss/body.ts stretches them between its joints.
import { ell, max, min, mix, abs, sin, hypot, atan2, PI, smin, step, clamp, vn, type P, type Shape } from '../colossus/kit.ts'; import type { Part } from '../colossus/mesh.ts';
/** Read by engine/shaders/passes/spider.frag.glsl. */ const FLESH = 1, BONE = 2, FIRE = 4, IRON = 5, EYE = 6;
export const LONG = { upper: 67, lower: 61, blade: 45 };
const fr = (v: number) => v - Math.floor(v);
const cap = (x: number, y: number, z: number, a: P, b: P, r: number, s: number) => { const X = b[0] - a[0], Y = b[1] - a[1], Z = b[2] - a[2], u = x - a[0], v = y - a[1], w = z - a[2], h = clamp((u * X + v * Y + w * Z) / (X * X + Y * Y + Z * Z), 0, 1); return hypot(u - X * h, v - Y * h, w - Z * h) - mix(r, s, h); };
/** A horn from a over b to its point c. */
const tusk = (x: number, y: number, z: number, a: P, b: P, c: P, r: number) => { const m = b.map((v, i) => v * 2 - (a[i] + c[i]) * .5) as P; let g = 1e9, q = a; for (let i = 1; i < 7; i++) { const t = i / 6, n = a.map((v, k) => mix(mix(v, m[k], t), mix(m[k], c[k], t), t)) as P; g = min(g, cap(x, y, z, q, n, r * (1.17 - t) * .85, r * max(.02, 1 - t) * .85)); q = n; } return g; };
/** Thick cords wound round a core, in plates that lie over each other towards the foot. */
const cords = (x: number, y: number, z: number, L: number, r: number, s: number, n: number, seed: number) => { const h = clamp(y / L, 0, 1), w = atan2(x, z), f = fr(h * n), R = mix(r, s, h) * (.94 + .15 * sin(w * 4 + h * L * .16 + seed) + .08 * sin(w * 7 - h * L * .31) + .3 * f * f); return (hypot(x, y - h * L, z) - R) * .68; };
const upper: Shape = (x, y, z, r) => { let d = cords(x, y, z, LONG.upper, 9.5, 6.8, 3, 0); d = min(d, cap(x, y, z, [0, 40, 4], [0, 52, 19], 3.6, .3), cap(x, y, z, [3, 22, 5], [6, 33, 15], 2.8, .3)); r.add(d, FLESH); };
const lower: Shape = (x, y, z, r) => { let d = cords(x, y, z, LONG.lower, 7.6, 4.6, 3, 2); d = smin(d, hypot(x, y, z) - 7.6, 5); d = min(d, cap(x, y, z, [0, 22, 3], [0, 32, 18], 3.4, .3), cap(x, y, z, [0, 41, 2], [0, 51, 14], 2.8, .3)); r.add(d, FLESH); r.add(tusk(x, y, z, [0, 5, 1], [0, -7, 13], [0, -27, 14], 5.6), BONE); };
const blade: Shape = (x, y, z, r) => { const L = LONG.blade, flat = x * 1.5, bow = 6 * sin(clamp(y / L, 0, 1) * PI); let d = min(cap(flat, y, z - bow, [0, -5, 0], [0, L * .45, 0], 5.6, 4.6), cap(flat, y, z - bow, [0, L * .45, 0], [0, L, 0], 4.6, .2)); d = max(d, -(cap(flat, y, z - bow, [6.5, 2, -1], [5.5, L * .7, 0], 1.7, .4))); r.add(d * .72, BONE); };
const body: Shape = (x, y, z, r) => {
  const X = abs(x);
  // The mass: a chest of knots, a neck, and behind it the great sack under plates.
  let m = ell(x, y, z, 25, 17, 29); m = smin(m, ell(X - 15, y - 4, z - 13, 13, 11, 12), 9); m = smin(m, ell(X - 17, y - 4, z + 10, 13, 11, 13), 9); m = smin(m, ell(x, y - 7, z - 27, 16, 12, 17), 8);
  const qy = y - 14, qz = z + 62, f = fr((qz + 44) / 88 * 5), l = 1 + .15 * f * f; let s = ell(x, qy, qz, 37 * l, 30 * l, 45 * l) * .8; s -= 2.6 * sin(x * .21 + sin(qz * .13) * 2) * sin(qy * .19 + qz * .08); m = smin(m, s, 12) - .9 * sin(x * .5 + z * .24) * sin(z * .42 - y * .3) - 1.2 * vn(x * .13, y * .13, z * .13);
  // It is split along its back, and what burns in it shows.
  const wide = 4.6 * step(-108, -66, z) * step(-12, -38, z), gap = max(abs(x + 2.4 * sin(z * .17) + 1.3 * sin(z * .41)) - wide, 18 - y); r.add(max(m, -gap) * .8, FLESH); r.add(max(m + 4.5, gap - 2), FIRE);
  for (let g = 0; g < 5; g++) { const b: P = [12 + 5 * sin(g * 1.3 + .6), 39 - g * g * 1.7, -38 - g * 14]; r.add(tusk(X, y, z, b, [b[0] + 6, b[1] + 13, b[2] - 5], [b[0] + 5, b[1] + 23 - g * 1.6, b[2] - 19], 4.8 - .3 * g), g % 2 ? BONE : FLESH); }
  // Its face: a well in the skull with a fire in it, held by a broken crown. k: across, up the face, out of it.
  const ey = y - 17, ez = z - 33, kx = X, ky = ey * .6 - ez * .8, kz = ey * .8 + ez * .6; r.cut((hypot(kx * .86, ky * 1.12, kz - 6) - 13) * .85); r.add(hypot(x, ey, ez) - 9.6, EYE);
  // Two brows that meet low over it, two cheeks that run down to the fangs, and three broad horns: one face, cut like an arrow.
  let br = min(cap(kx, ky, kz, [0, 9.5, 8.5], [20, 22, -1], 5, 2.6), cap(kx, ky, kz, [13.5, 7, 4], [20, 22, -1], 3.6, 2.8)); let ch = smin(cap(kx, ky, kz, [14, 6, 4], [9.5, -11, 6], 3.8, 3.8), cap(kx, ky, kz, [9.5, -11, 6], [2.4, -24, 2], 3.8, 1.2), 3); br = smin(br, ch, 2.5); br = max(br, -max(abs(kx - 1.2 * sin(ky * .6)) - .8, 4 - ky)); r.add(br * .85, BONE);
  r.add(tusk(kx, ky, kz * 2.1, [0, 12, 10], [0, 31, 16], [0, 58, 10], 7.4) * .5, BONE); r.add(tusk(kx, ky, kz * 1.7, [15, 18, 0], [33, 32, 8], [27, 61, 16], 6.6) * .6, BONE); r.add(tusk(kx, ky, kz, [18, 9, 0], [33, 8, 1], [41, 22, 8], 4.4), BONE);
  r.add(tusk(X, y, z, [13, 6, 40], [24, 2, 56], [12, -8, 74], 5.8), FLESH); r.add(tusk(X, y, z, [5, 4, 44], [8, -6, 55], [3, -20, 58], 3.6), BONE);
};
/** The ring it turns time with: heavy iron, broken in three places, lit from inside. */
const ring: Shape = (x, y, z, r) => { const R = 57, a = atan2(z, x) / (2 * PI), br = (abs(fr(a * 3 + .5) - .5) - .05) * R, c = hypot(x, z) - R, n = 3.6 + (fr(a * 24) > .72 ? 2.6 : 0); r.add(max(abs(c - n * .4) - n, abs(y) - 2.6, -br) * .7, IRON); r.add(max(abs(c + 3.6) - 1.2, abs(y) - 1.4, -br - 1) * .7, FIRE); };
export const PARTS: Record<string, Part> = {
  body: { shape: body, lo: [-56, -24, -124], hi: [56, 78, 84], cell: 1.8 }, upper: { shape: upper, lo: [-14, -14, -14], hi: [14, 80, 24], cell: 1.6 }, lower: { shape: lower, lo: [-12, -32, -12], hi: [12, 72, 24], cell: 1.45 }, blade: { shape: blade, lo: [-6, -12, -8], hi: [6, 48, 14], cell: 1 }, ring: { shape: ring, lo: [-68, -6, -68], hi: [68, 6, 68], cell: 1.6 },
};


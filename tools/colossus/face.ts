// What the fight at the head needs: one finger of the giant, and what climbs out of its eye.
import { BONE, CABLE, HEART, SINEW, TOOTH, abs, cone, ell, fbm, hose, max, muscle, min, mix, sin, type Blend, type P, type Shape } from './kit.ts';
import type { Part } from './mesh.ts';
/** Several joined pieces of tube. */ const path = (x: number, y: number, z: number, pts: P[], ra: number, rb: number, n: number, amp: number) => { let d = 1e9; for (let i = 0; i + 1 < pts.length; i++) d = min(d, hose(x, y, z, pts[i], pts[i + 1], mix(ra, rb, i / (pts.length - 1)), mix(ra, rb, (i + 1) / (pts.length - 1)), n, amp)); return d; };
const rough = (r: Blend, x: number, y: number, z: number, f: number, a: number) => { if (r.d < a * 2 + .5) r.d += (fbm(x * f, y * f, z * f) - .45) * a; };
/** One finger, arched like a spider's leg. The point of the nail is the origin, the hand is to the right and high up. Never wider at the bottom than what it hurts: 16. */
const digit: Shape = (x, y, z, r) => {
  const j: P[] = [[4, 62, 0], [20, 150, 0], [120, 262, -4], [300, 300, -10], [470, 250, -20]], w = [12, 17, 21, 27, 36];
  for (let i = 0; i < 4; i++) r.add(muscle(x, y, z, j[i], j[i + 1], w[i], (w[i] + w[i + 1]) * .46, w[i + 1] * .8, 9), SINEW, i ? 12 : 0);
  for (let i = 1; i < 4; i++) { const q = j[i], k = w[i] * 1.12; r.add(ell(x - q[0], y - q[1], z, k, k, k), BONE, 9); for (const s of [0, 1]) r.add(cone(x, y, z, [q[0] - k * .5, q[1] + k * (.5 - s * .6), 0], [q[0] - k * (1.5 - s * .1), q[1] + k * (1.25 - s * 1.3), s * 6], k * .3, .8), BONE, 6); }
  for (let i = 0; i < 6; i++) { const u = i / 5, a: P = [22 + 90 * u, 160 + 100 * u, 0]; r.add(ell(x - a[0] + 7, y - a[1] - 7, z, 11, 9, 15), BONE, 4); }
  r.add(path(x, y, z, [[10, 74, 12], [30, 150, 19], [124, 250, 22], [300, 286, 26]], 4.5, 5, 16, .2), CABLE, 4);
  r.add(cone(x, y, z, [6, 78, 0], [3, 48, 0], 13, 11), TOOTH, 5); r.add(cone(x, y, z, [3, 50, 0], [0, 0, 0], 11, .8), TOOTH, 2); rough(r, x, y, z, .06, 4);
};
/** What lived behind its eye: thin as a hanged man, horned, with a rib cage that never closed. Feet at the origin, 62 to the shoulders, facing +x. */
const stalker: Shape = (x, y, z, r) => {
  const s = z < 0 ? -1 : 1, u = abs(z);
  // The back is a bow, with a comb.
  const back: P[] = [[-7, 31, 0], [-10, 41, 0], [-5, 51, 0], [5, 57, 0]]; for (let i = 0; i < 3; i++) r.add(muscle(x, y, z, back[i], back[i + 1], 3.6, 4.4, 3.4, 6), SINEW, 2); for (let i = 0; i < 6; i++) { const v = i / 5, a: P = [-9 - 3 * sin(v * 3) + 9 * v * v, 33 + 24 * v, 0]; r.add(cone(x, y, z, a, [a[0] - 7 - 3 * sin(v * 3), a[1] + 4, 0], 1.7, .1), BONE, .8); }
  for (let i = 0; i < 5; i++) { const v = 38 + i * 4, o = 5.2 + 1.5 * sin(i * .8), b = -8 + 1.7 * i; r.add(path(x, y, u, [[b, v + 2, 1], [b + 5, v + 1, o], [b + 11, v - 2, o * .9], [b + 13.5, v - 5, 2.6]], 1, .55, 4, .1), TOOTH, .5); } r.add(ell(x + 1, y - 46, z, 3.6, 7, 3.2), HEART);
  // Legs of a goat, long and drawn up.
  for (const q of [0]) { void q; const f = s > 0 ? 9 : -5, h: P = [-7, 30, 3], k: P = [f - 1 + 4, 24, 5.5], a: P = [f - 9, 10, 5.5], t: P = [f, 1, 5.5]; r.add(muscle(x, y, u, h, k, 3, 3.4, 1.9, 7), SINEW, 1.2); r.add(muscle(x, y, u, k, a, 1.8, 2.3, 1.2, 7), SINEW, .8); r.add(cone(x, y, u, a, t, 1.3, 1.5), BONE, .8); r.add(cone(x, y, u, k, [k[0] + 5, k[1] + 3, 6], 1.3, .1), BONE, .6); r.add(cone(x, y, u, t, [t[0] + 6, 0, 6.5], 1.5, .2), TOOTH, .6); r.add(cone(x, y, u, t, [t[0] + 4, 0, 2.5], 1.2, .2), TOOTH, .6); }
  // Arms too long for it: one reaches, one hangs.
  { const sh: P = [3, 54, 6], e: P = s > 0 ? [13, 42, 10] : [-3, 40, 10], w: P = s > 0 ? [28, 47, 8] : [10, 27, 9]; r.add(muscle(x, y, u, sh, e, 2.4, 2.6, 1.5, 7), SINEW, 1.4); r.add(muscle(x, y, u, e, w, 1.6, 2.2, 1, 7), SINEW, .8); r.add(cone(x, y, u, e, [e[0] - 6, e[1] - 1, 11], 1.3, .1), BONE, .6); for (let i = 0; i < 4; i++) { const g = (i - 1.5), dx = s > 0 ? 11 : 6, dy = s > 0 ? -2 + g * 2.6 : -10 + abs(g); r.add(path(x, y, u, [w, [w[0] + dx * .45, w[1] + dy * .4 + (s > 0 ? 2.5 : 0), 8 + g * 1.6], [w[0] + dx, w[1] + dy, 8 + g * 2.2]], .9, .12, 1, .1), TOOTH, .5); } }
  // The head hangs low before the shoulders: long skull, open jaw, two great horns swept back and up.
  r.add(muscle(x, y, z, [4, 56, 0], [12, 57, 0], 2.8, 2.8, 2.2, 6), SINEW, 1.4); r.add(ell(x - 14, y - 59, z, 5.4, 4.6, 4), TOOTH, 1); r.add(cone(x, y, z, [16, 58.5, 0], [25, 55, 0], 3, 1.5), TOOTH, 1.6); r.cut(ell(x - 17.4, y - 59.4, u - 2.9, 2, 1.3, 1.5), .4); r.add(ell(x - 16.6, y - 59.2, u - 2.2, 1.1, .8, .9), HEART);
  r.add(cone(x, y, z, [13, 55, 0], [22.5, 48.5, 0], 1.7, 1), TOOTH, .8); for (let i = 0; i < 4; i++) { r.add(cone(x, y, u, [19 + i * 1.7, 55.6 - i * .6, 1.1], [19.4 + i * 1.8, 52.6 - i * .5, 1.1], .55, .08), TOOTH, .2); r.add(cone(x, y, u, [16.4 + i * 1.7, 52.6 - i * 1.15, 1], [17 + i * 1.8, 55 - i * 1.1, 1], .5, .08), TOOTH, .2); }
  r.add(path(x, y, u, [[13, 62, 2.6], [8, 70, 6], [-2, 77, 8], [-13, 80, 6.5]], 2.3, .15, 7, .22), BONE, 1); r.add(path(x, y, u, [[11, 61, 3.4], [4, 64, 7], [-3, 63, 8.4]], 1.3, .1, 5, .2), BONE, .7);
  // The strings it was hung in behind the eye still trail from it.
  for (const [a, b] of [[-3, 2], [3, -1]]) r.add(hose(x, y, z, [-9, 40, a], [-26, 28 + b * 3, a * 2], .8, .5, 5, .3), CABLE, .6); rough(r, x, y, z, .5, .5);
};
export const FACE: Record<string, Part> = { digit: { shape: digit, lo: [-60, -4, -52], hi: [520, 350, 50], cell: 5 }, stalker: { shape: stalker, lo: [-32, -3, -17], hi: [46, 86, 17], cell: .75 } };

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
// What lived behind its eye, in pieces that each turn round their own joint: thin as a hanged man, horned, with a rib cage that never closed. All face +x, y is up.
/** From the hip at the origin to the neck at (12, 27); its shoulders are at (10, 23). */
const torso: Shape = (x, y, z, r) => {
  const u = abs(z), back: P[] = [[0, 0, 0], [-3, 11, 0], [2, 21, 0], [12, 27, 0]]; r.add(ell(x, y, z, 3.6, 3.4, 4.6), SINEW); for (let i = 0; i < 3; i++) r.add(muscle(x, y, z, back[i], back[i + 1], 2.9, 3.7, 3, 6), SINEW, 2);
  for (let i = 0; i < 6; i++) { const v = i / 5, a: P = [-2 - 3 * sin(v * 3) + 10 * v * v, 3 + 24 * v, 0]; r.add(cone(x, y, z, a, [a[0] - 8 - 3 * sin(v * 3), a[1] + 5, 0], 1.7, .1), BONE, .8); }
  for (let i = 0; i < 5; i++) { const v = 8 + i * 3.9, o = 5 + 1.6 * sin(i * .8), b = -1.5 + 1.8 * i; r.add(path(x, y, u, [[b, v + 2, 1], [b + 5, v + 1, o], [b + 10, v - 2, o * .9], [b + 12.5, v - 5, 2.6]], 1, .5, 4, .1), TOOTH, .5); } r.add(ell(x - 7, y - 15, z, 3.2, 6.4, 3), HEART);
  r.add(ell(x - 10, y - 23, u - 5.4, 3.4, 3.2, 3), SINEW, 1.6); r.add(cone(x, y, u, [9, 25, 6], [4, 32, 9], 1.5, .1), BONE, .8); for (const [a, b] of [[-3, 2], [3, -1]]) r.add(hose(x, y, z, [-1, 9, a], [-17, 0 + b * 3, a * 2], .8, .45, 5, .3), CABLE, .6); rough(r, x, y, z, .5, .5);
};
/** Neck at the origin: a long skull, its jaw open, two great horns swept back and up. */
const demonHead: Shape = (x, y, z, r) => {
  const u = abs(z); r.add(muscle(x, y, z, [-1, -1, 0], [8, 1, 0], 2.8, 2.8, 2.2, 6), SINEW); r.add(ell(x - 10, y - 3, z, 5.4, 4.6, 4), TOOTH, 1); r.add(cone(x, y, z, [12, 2.5, 0], [22, -1, 0], 3, 1.5), TOOTH, 1.6); r.cut(ell(x - 13.4, y - 3.4, u - 2.9, 2.2, 1.4, 1.6), .4); r.add(ell(x - 12.6, y - 3.2, u - 2.1, 1.3, .95, 1), HEART);
  r.add(cone(x, y, z, [9, -1, 0], [19, -8, 0], 1.7, 1), TOOTH, .8); for (let i = 0; i < 4; i++) { r.add(cone(x, y, u, [15 + i * 1.8, -.4 - i * .6, 1.1], [15.4 + i * 1.9, -3.6 - i * .5, 1.1], .6, .08), TOOTH, .2); r.add(cone(x, y, u, [12.4 + i * 1.8, -3.5 - i * 1.2, 1], [13 + i * 1.9, -.9 - i * 1.2, 1], .55, .08), TOOTH, .2); }
  r.add(path(x, y, u, [[9, 6, 2.6], [4, 14, 6], [-6, 21, 8], [-18, 24, 6.5]], 2.5, .15, 7, .22), BONE, 1); r.add(path(x, y, u, [[7, 5, 3.4], [0, 8, 7], [-7, 7, 8.4]], 1.4, .1, 5, .2), BONE, .7); rough(r, x, y, z, .5, .4);
};
/** From the hip, 15 down. */ const thigh: Shape = (x, y, z, r) => { r.add(muscle(x, y, z, [0, 1, 0], [0, -15, 0], 3, 3.7, 1.9, 7), SINEW); r.add(cone(x, y, z, [0, -15, 0], [4.6, -11.5, 0], 1.7, .1), BONE, .8); rough(r, x, y, z, .5, .4); };
/** From the knee back to the hock, then forward to the hoof: the hoof stands 21 below. */ const shin: Shape = (x, y, z, r) => { const u = abs(z); r.add(muscle(x, y, z, [0, 0, 0], [-6, -12, 0], 1.9, 2.5, 1.2, 7), SINEW); r.add(cone(x, y, z, [-6, -12, 0], [-9.5, -9, 0], 1.2, .1), BONE, .6); r.add(cone(x, y, z, [-6, -12, 0], [0, -20.4, 0], 1.3, 1.5), BONE, .8); r.add(cone(x, y, u, [0, -20, .7], [6, -21, 2], 1.4, .2), TOOTH, .6); rough(r, x, y, z, .5, .3); };
/** From the shoulder, 16 down. */ const upperArm: Shape = (x, y, z, r) => { r.add(muscle(x, y, z, [0, .5, 0], [0, -16, 0], 2.3, 2.7, 1.5, 7), SINEW); r.add(cone(x, y, z, [0, -15.5, 0], [-6, -17.5, 0], 1.4, .1), BONE, .7); rough(r, x, y, z, .5, .3); };
/** From the elbow, 16 down to the wrist, and four claws as long as knives. They bend towards +x. */ const claws: Shape = (x, y, z, r) => { r.add(muscle(x, y, z, [0, 0, 0], [0, -16, 0], 1.6, 2.2, 1.1, 7), SINEW); r.add(ell(x, y + 17, z, 1.7, 2, 2.6), SINEW, .8); for (let i = 0; i < 4; i++) { const g = i - 1.5; r.add(path(x, y, z, [[0, -17.5, g * 1.2], [2.4, -23, g * 2.3], [7.5 - abs(g), -30, g * 2.6]], 1, .1, 1, .1), TOOTH, .4); } rough(r, x, y, z, .5, .3); };
export const FACE: Record<string, Part> = {
  digit: { shape: digit, lo: [-60, -4, -52], hi: [520, 350, 50], cell: 5 }, 'd-torso': { shape: torso, lo: [-22, -6, -12], hi: [22, 38, 12], cell: .75 }, 'd-head': { shape: demonHead, lo: [-22, -12, -12], hi: [26, 28, 12], cell: .7 }, 'd-thigh': { shape: thigh, lo: [-5, -19, -5], hi: [7, 5, 5], cell: .7 }, 'd-shin': { shape: shin, lo: [-12, -24, -5], hi: [8, 4, 5], cell: .65 }, 'd-upper': { shape: upperArm, lo: [-8, -21, -4], hi: [4, 4, 4], cell: .65 }, 'd-claws': { shape: claws, lo: [-4, -32, -7], hi: [10, 4, 7], cell: .6 },
};

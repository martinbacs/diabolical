// The scythe: a finger of the giant that is a creature of its own. Blind: a great hooked blade that lifts with the crest behind it, two thin jaws below, and raw flesh where they meet.
// In four pieces, so that it can open and so that it can be snapped off at the knuckle. All lie in the same place: right is towards whoever it stabs at, up is the back of the finger. The places it moves about are in game/colossus/ascent/shape.ts.
import {
  BONE,
  FIRE,
  SINEW,
  TOOTH,
  abs,
  atan2,
  cone,
  cos,
  ell,
  fbm,
  h1,
  hypot,
  max,
  min,
  muscle,
  sin,
  smax,
  type Blend,
  type P,
  type Shape,
} from './kit.ts';
import { slapper } from './shapes.ts';
import type { Part } from './mesh.ts';
import { SCYTHE } from '../../game/colossus/ascent/shape.ts';
const [KX, KY] = SCYTHE.knuckle;
/** From the head by the knuckle where it snaps to the hand. */
const J: P[] = [
    [-20, 0, 0],
    [-66, -7, 0],
    [KX, KY, -4],
    [-172, 142, -8],
    [-184, 330, -14],
  ],
  W = [10.5, 12, 16, 21, 29];
const grain = (r: Blend, x: number, y: number, z: number, k = 1) => {
  if (r.d < 5) r.d += (fbm(x * 0.09, y * 0.09, z * 0.09) - 0.45) * 2.4 * k;
};
/** A curved blade or horn from a by way of b to c, thick at the root. flat: how much thinner it is from side to side. tip: from where on it is nail and no longer old bone. Along its sides run the lines it has grown by. */
const curve = (r: Blend, x: number, y: number, z: number, a: P, b: P, c: P, w: number, flat = 1, tip = 2, k = 4) => {
  const n = 12,
    at = (u: number): P => [0, 1, 2].map(i => (1 - u) ** 2 * a[i] + 2 * u * (1 - u) * b[i] + u * u * c[i]) as P;
  let bone = 1e9,
    nail = 1e9;
  for (let i = 0; i < n; i++) {
    const p = at(i / n),
      q = at((i + 1) / n),
      R = (u: number) => w * (1 - u ** 1.7) + 0.9,
      d =
        cone(x, y, z * flat, [p[0], p[1], p[2] * flat], [q[0], q[1], q[2] * flat], R(i / n), R((i + 1) / n)) /
        (flat > 1 ? sqrtOf(flat) : 1);
    if (i / n < tip) bone = min(bone, d);
    else nail = min(nail, d);
  }
  if (bone < 1e8) r.add(bone, BONE, k);
  if (nail < 1e8) r.add(nail, TOOTH, 1.5);
};
const sqrtOf = Math.sqrt;
/** One stretch of the finger: a bundle of muscle, and spurs along its back that lie towards the hand. */
const limb = (r: Blend, x: number, y: number, z: number, i: number) => {
  const a = J[i],
    b = J[i + 1],
    l = hypot(b[0] - a[0], b[1] - a[1]),
    dx = (b[0] - a[0]) / l,
    dy = (b[1] - a[1]) / l;
  r.add(muscle(x, y, z, a, b, W[i] * 0.9, (W[i] + W[i + 1]) * 0.47, W[i + 1] * 0.75, 7, 0.24), SINEW, 9);
  for (const u of [0.16, 0.46, 0.76]) {
    const px = a[0] + (b[0] - a[0]) * u,
      py = a[1] + (b[1] - a[1]) * u,
      w = W[i] * 0.7,
      h = u < 0.2 ? 15 : 10;
    r.add(
      cone(
        x,
        y,
        z,
        [px + dy * w, py - dx * w, 0],
        [px + dy * (w + h) + dx * h, py - dx * (w + h) + dy * h, 0],
        5.5,
        0.9,
      ),
      BONE,
      5,
    );
  }
};
/** The head without its jaws, and the finger as far as the knuckle. Where it has been snapped off it ends in splinters. */
const head: Shape = (x, y, z, r) => {
  limb(r, x, y, z, 0);
  limb(r, x, y, z, 1);
  r.add(ell(x - J[1][0], y - J[1][1], z, 13.5, 13.5, 13), BONE, 8);
  r.add(ell(x + 8, y - 4, z, 24, 15, 14), BONE, 9);
  // what holds the jaws together
  r.add(ell(x - 7, y - 2, z, 19, 11.5, 9.5), SINEW, 4);
  for (const s of [-1, 1]) {
    r.add(cone(x, y, z, [8, 5, 4 * s], [34, 20, 3 * s], 5, 2), SINEW, 5);
    r.add(cone(x, y, z, [6, -6, 4 * s], [32, -19, 4 * s], 4.5, 1.8), SINEW, 5);
  }
  // the broken end, hidden in the knuckle until then
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9,
      c = cos(a) * 8,
      s = sin(a) * 8;
    r.add(
      cone(
        x,
        y,
        z,
        [KX + 14 - s * 0.5, KY - 11 + c * 0.8, s],
        [KX - 3 - 9 * h1(i) - s * 0.5, KY + 2 + 6 * h1(i + 4) + c * 0.8, s],
        4.5,
        0.9,
      ),
      BONE,
      3,
    );
  }
  grain(r, x, y, z);
};
/** Two blades that sweep back from its cheeks. It spreads them as it breathes. */
const cheek: Shape = (x, y, z, r) => {
  curve(r, x, y, abs(z), [-6, -3, 11], [-36, -15, 20], [-66, -25, 19], 6, 1, 2, 5);
  grain(r, x, y, z, 0.7);
};
/** What lives in it: one wet sac between blade and jaws, tied off in lobes, with a thick vessel back into the finger. */
const heart: Shape = (x, y, z, r) => {
  const X = x - 19,
    Y = y + 1;
  r.add(ell(X - 2, Y, z, 19, 14.5, 14), SINEW);
  r.add(ell(X + 9, Y - 6, z - 3, 10, 9, 10), SINEW, 3);
  r.add(ell(X + 5, Y + 7, z + 2, 11, 8, 10.5), SINEW, 3);
  r.add(cone(x, y, z, [6, 3, 0], [-10, 6, 0], 9, 7), SINEW, 5);
  if (r.d < 4) r.d += 1.1 * sin(X * 0.42 + 2 * sin(Y * 0.3) + z * 0.2) * sin(Y * 0.5 + z * 0.35);
};
/** The great blade and its crest, one lever. */
const blade: Shape = (x, y, z, r) => {
  r.add(ell(x + 8, y - 11, z, 21, 12, 13), BONE, 8);
  curve(r, x, y, z, [-8, 9, 0], [62, 74, 0], [114, -26, 0], 13, 1.7, 0.45);
  for (const [q, h] of [
    [14, 30],
    [36, 41],
    [60, 41],
  ])
    curve(r, x, y, z, [q, h, 0], [q - 4, h + 11, 0], [q - 21, h + 15, 0], 5, 1, 2, 4);
  curve(r, x, y, z, [-10, 11, 0], [-40, 58, 0], [-112, 66, 0], 12, 1.7, 0.6);
  curve(r, x, y, abs(z), [-12, 8, 9], [-38, 26, 20], [-74, 26, 25], 6.5, 1, 2, 5);
  // the groove along its inner edge
  grain(r, x, y, z, 0.7);
};
/** The two jaws under it. */
const jaw: Shape = (x, y, z, r) => {
  r.add(ell(x + 10, y + 5, z, 13, 8, 12), BONE, 5);
  curve(r, x, y, abs(z), [-12, -5, 8], [34, -24, 13], [82, -4, 4], 8, 1, 0.55);
  curve(r, x, y, abs(z), [14, -15, 9], [10, -28, 11], [-8, -33, 11], 4, 1, 2, 3);
  grain(r, x, y, z, 0.7);
};
/** What is left: from the knuckle to the hand. The bone in it is hollow and burns. */
const stump: Shape = (x, y, z, r) => {
  limb(r, x, y, z, 2);
  limb(r, x, y, z, 3);
  r.add(ell(x - J[3][0], y - J[3][1], z + 8, 23, 23, 22), BONE, 10);
  // along the finger, out of the break
  const ux = 0.81,
    uy = -0.586,
    a = (x - KX) * ux + (y - KY) * uy,
    v = (x - KX) * -uy + (y - KY) * ux,
    q = hypot(v, z + 4),
    an = atan2(v, z + 4),
    rim = 7 + 5 * abs(sin(an * 2.5 + 1)) + 4 * sin(an * 3 + 2);
  r.add(smax(hypot(q - 11.5 - 1.5 * sin(an * 4), (a + 4) * 0.55) - 6, a - 6, 5) * 0.7, SINEW, 7);
  r.add(smax(abs(q - 8) - 3, max(a - rim, -a - 16), 2) * 0.7, BONE, 2);
  r.add(max(q - 6, abs(a + 4) - 6) * 0.8, FIRE);
  for (let i = 0; i < 6; i++) {
    const b = i * 1.05,
      l = 7 + 12 * h1(i + 2),
      c = cos(b) * 13,
      s = sin(b) * 13;
    r.add(
      cone(
        x,
        y,
        z,
        [KX - ux * 3 - uy * c, KY - uy * 3 + ux * c, s - 4],
        [KX + ux * l - uy * c * 1.25, KY + uy * l + ux * c * 1.25, s * 1.25 - 4],
        4,
        0.9,
      ),
      SINEW,
      5,
    );
  }
  grain(r, x, y, z);
};
export const SCYTHES: Record<string, Part> = {
  'scythe-head': { shape: head, lo: [-150, -48, -34], hi: [46, 62, 34], cell: 2.3 },
  'scythe-cheek': { shape: cheek, lo: [-72, -36, -30], hi: [6, 12, 30], cell: 2 },
  'scythe-heart': { shape: heart, lo: [-22, -24, -20], hi: [44, 24, 20], cell: 1.7 },
  'scythe-blade': { shape: blade, lo: [-122, -34, -36], hi: [124, 84, 36], cell: 2.3 },
  'scythe-jaw': { shape: jaw, lo: [-30, -44, -26], hi: [92, 10, 26], cell: 2 },
  /** The whole hand, far away, without the finger that he has broken. */
  slapper: { shape: slapper(1), lo: [-560, -90, -1060], hi: [320, 460, 190], cell: 10 },
  'scythe-stump': { shape: stump, lo: [-232, 0, -60], hi: [-92, 372, 44], cell: 3.2 },
};

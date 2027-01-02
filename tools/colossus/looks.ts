// Sketches: the giant's fingers as creatures, three looks, each closed (0) and open (1). The point is to the right, the hand to the left and up.
import {
  BONE,
  CABLE,
  FIRE,
  SINEW,
  TOOTH,
  abs,
  cone,
  cos,
  ell,
  fbm,
  hypot,
  muscle,
  sin,
  smax,
  max,
  type Blend,
  type P,
  type Shape,
} from "./kit.ts";
import type { Part } from "./mesh.ts";
const J: P[] = [
    [-22, 0, 0],
    [-66, -6, 0],
    [-128, 40, -4],
    [-172, 142, -8],
    [-180, 300, -14],
  ],
  W = [10, 12, 16, 21, 28];
/** What is still a finger: long muscle from joint to joint, drawn in hard between them. thorn: how long the spurs of bone along its back are. */
const neck = (x: number, y: number, z: number, r: Blend, thorn: number) => {
  for (let i = 0; i < 4; i++)
    r.add(
      muscle(
        x,
        y,
        z,
        J[i],
        J[i + 1],
        W[i] * 0.86,
        (W[i] + W[i + 1]) * 0.44,
        W[i + 1] * 0.72,
        9,
      ),
      SINEW,
      i ? 10 : 0,
    );
  for (let i = 1; i < 4; i++) {
    const q = J[i],
      k = W[i] * 1.02;
    r.add(ell(x - q[0], y - q[1], z, k, k, k), BONE, 9);
  }
  /* The back of it: one row of spurs that lie back towards the hand, longest at the joints. */
  for (let i = 0; i < 4; i++)
    for (const u of [0.1, 0.45, 0.8]) {
      const a = J[i],
        b = J[i + 1],
        l = hypot(b[0] - a[0], b[1] - a[1]),
        dx = (b[0] - a[0]) / l,
        dy = (b[1] - a[1]) / l,
        px = a[0] + (b[0] - a[0]) * u,
        py = a[1] + (b[1] - a[1]) * u,
        w = W[i] * 0.7,
        h = thorn * (u === 0.1 ? 1.5 : 1);
      /* left of the way up is the outside of the bend */
      r.add(
        cone(
          x,
          y,
          z,
          [px - dy * -w, py - dx * w, 0],
          [px + dy * (w + h) + dx * h, py - dx * (w + h) + dy * h, 0],
          5,
          0.7,
        ),
        BONE,
        5,
      );
    }
};
const turn = (x: number, y: number, a: number): [number, number] => [
  x * cos(a) + y * sin(a),
  y * cos(a) - x * sin(a),
];
const grain = (r: Blend, x: number, y: number, z: number) => {
  if (r.d < 5) r.d += (fbm(x * 0.08, y * 0.08, z * 0.08) - 0.45) * 2.6;
};
/** Chain of cones. */
const horn = (x: number, y: number, z: number, p: P[], w: number[]) => {
  let d = 1e9;
  for (let i = 0; i + 1 < p.length; i++)
    d = Math.min(d, cone(x, y, z, p[i], p[i + 1], w[i], w[i + 1]));
  return d;
};
/** A curved blade or horn: from a by way of b to c, thick at the root. flat: how much thinner it is from side to side. tip: from where on it is nail and no longer old bone. */
const curve = (
  r: Blend,
  x: number,
  y: number,
  z: number,
  a: P,
  b: P,
  c: P,
  w: number,
  flat = 1,
  tip = 2,
  k = 4,
) => {
  const n = 9,
    at = (u: number): P =>
      [0, 1, 2].map(
        (i) => (1 - u) ** 2 * a[i] + 2 * u * (1 - u) * b[i] + u * u * c[i],
      ) as P;
  let bone = 1e9,
    nail = 1e9;
  for (let i = 0; i < n; i++) {
    const p = at(i / n),
      q = at((i + 1) / n),
      d =
        cone(
          x,
          y,
          z * flat,
          [p[0], p[1], p[2] * flat],
          [q[0], q[1], q[2] * flat],
          w * (1 - (i / n) ** 1.7) + 0.5,
          w * (1 - ((i + 1) / n) ** 1.7) + 0.5,
        ) / (flat > 1 ? flat ** 0.5 : 1);
    if (i / n < tip) bone = Math.min(bone, d);
    else nail = Math.min(nail, d);
  }
  if (bone < 1e8) r.add(bone, BONE, k);
  if (nail < 1e8) r.add(nail, TOOTH, 1);
};
/** Raw flesh that has grown together inside and tears as it opens: a few strings from one side to the other. */
const strands = (
  r: Blend,
  x: number,
  y: number,
  z: number,
  up: number[][],
  low: number[][],
) => {
  r.add(ell(x + 6, y, z, 13, 10, 9), SINEW, 5);
  up.forEach((a, i) => {
    const b = low[i],
      o = i % 2 ? 3 : -3,
      m: P = [(a[0] + b[0]) / 2 - 13, (a[1] + b[1]) / 2, o];
    r.add(cone(x, y, z, [a[0], a[1], o], m, 3.6, 1.7), SINEW, 4);
    r.add(cone(x, y, z, m, [b[0], b[1], o], 1.7, 3.6), SINEW, 4);
  });
};
/** A, the pickaxe: blind. One great hooked blade in front, one swept back behind, and under it two thin mandibles that only show when it opens. */
const beak =
  (o: number): Shape =>
  (x, y, z, r) => {
    neck(x, y, z, r, 8);
    const Z = abs(z);
    {
      const [u, v] = turn(x + 8, y, 0.42 * o),
        U = u - 8;
      r.add(ell(U + 10, v - 9, z, 25, 15, 14), BONE, 8);
      curve(
        r,
        U,
        v,
        z,
        [-6, 8, 0],
        [62, 74, 0],
        [114, -26, 0],
        12.5,
        1.7,
        0.45,
      );
      for (const [q, h] of [
        [18, 30],
        [40, 40],
        [62, 39],
      ])
        curve(
          r,
          U,
          v,
          z,
          [q, h, 0],
          [q - 6, h + 10, 0],
          [q - 20, h + 13, 0],
          4.5,
          1,
          2,
          3,
        );
      curve(
        r,
        U,
        v,
        z,
        [-10, 10, 0],
        [-40, 58, 0],
        [-112, 66, 0],
        12,
        1.7,
        0.6,
      );
      curve(r, U, v, Z, [-10, 8, 11], [-40, 22, 20], [-70, 20, 26], 6, 1, 0.8);
    }
    if (o)
      strands(
        r,
        x,
        y,
        z,
        [
          [28, 46],
          [10, 20],
        ],
        [
          [28, -26],
          [10, -12],
        ],
      );
    {
      const [u, v] = turn(x + 12, y + 4, -0.5 * o),
        U = u - 12,
        V = v - 4;
      curve(
        r,
        U,
        V,
        Z,
        [-12, -5, 8],
        [34, -20, 9 + 16 * o],
        [78, -6 - 4 * o, 3 + 8 * o],
        8,
        1,
        0.55,
      );
    }
    grain(r, x, y, z);
  };
/** B, the horned skull: long and narrow, its snout is the nail, its horns stand free of the neck. */
const wyrm =
  (o: number): Shape =>
  (x, y, z, r) => {
    neck(x, y, z, r, 11);
    const Z = abs(z);
    {
      const [u, v] = turn(x + 14, y - 2, 0.3 * o),
        U = u - 14;
      r.add(ell(U + 8, v - 10, z, 25, 17, 15), TOOTH, 6);
      r.add(cone(U, v, z * 1.2, [6, 12, 0], [70, 3, 0], 14, 8), TOOTH, 9);
      curve(r, U, v, z, [56, 6, 0], [90, 8, 0], [102, -18, 0], 9, 1.3, 0);
      // heavy brows over deep sockets, and the long hollow of the nose
      curve(r, U, v, Z, [38, 13, 6], [12, 24, 15], [-20, 27, 15], 5.5, 1, 2, 2);
      r.cut(
        ell(
          (U - 3) * 0.95 + (v - 10) * 0.3,
          (v - 10) * 0.95 - (U - 3) * 0.3,
          Z - 15,
          14,
          6.5,
          12,
        ),
        1,
      );
      r.cut(ell(U - 46, v - 8, Z - 9, 13, 2.6, 4), 2);
      r.cut(ell(U + 14, v + 1, Z - 15, 7, 6, 7), 2);
      r.add(ell(U - 3, v - 10.5, Z, 13, 7.5, 6.5), CABLE);

      // horns
      curve(
        r,
        U,
        v,
        Z,
        [-14, 22, 9],
        [-36, 92, 26],
        [-112, 78, 30],
        9.5,
        1,
        2,
        5,
      );
      curve(r, U, v, Z, [-22, 8, 13], [-52, 24, 30], [-70, 4, 34], 6, 1, 2, 4);
      for (const [q, l] of [
        [50, 9],
        [64, 7],
      ])
        curve(
          r,
          U,
          v,
          Z,
          [q, -1, 5],
          [q + 3, -l * 0.6, 7],
          [q - 1, -l, 6],
          3,
          1,
          0,
          2,
        );
    }
    if (o)
      strands(
        r,
        x,
        y,
        z,
        [
          [34, 19],
          [14, 10],
        ],
        [
          [28, -32],
          [10, -18],
        ],
      );
    {
      const [u, v] = turn(x + 16, y + 4, -0.46 * o),
        U = u - 16,
        V = v - 4;
      curve(r, U, V, Z, [-16, -3, 12], [30, -24, 9], [80, -5, 1], 6.5, 1, 0.35);
      curve(r, U, V, z, [26, -14, 0], [22, -28, 0], [2, -36, 0], 4, 1, 2);
    }
    grain(r, x, y, z);
  };
/** C, the blossom of hooks: closed a spear of four blades wound together, open a claw of its own around a raw heart. */
const bloom =
  (o: number): Shape =>
  (x, y, z, r) => {
    neck(x, y, z, r, 6);
    for (let i = 0; i < 3; i++) {
      const c = -26 + i * 8,
        R = 12 + i * 2 + 2 * o;
      r.add(smax(abs(hypot(y, z) - R + 3) - 3, abs(x - c) - 2.6, 3), BONE, 3);
    }
    r.add(ell(x + 5, y, z, 14, 11, 11), SINEW, 5);
    if (o)
      strands(
        r,
        x,
        y,
        z,
        [
          [24, 44],
          [10, 26],
        ],
        [
          [22, -42],
          [10, -26],
        ],
      );
    for (let k = 0; k < 4; k++) {
      const a = 0.42 + (k * Math.PI) / 2 + 0.25 * (1 - o) * (x / 60),
        c = cos(a),
        s = sin(a),
        R = y * c + z * s,
        T = z * c - y * s;
      if (o)
        curve(r, x, R, T, [-8, 11, 0], [26, 96, 0], [98, 40, 0], 8.5, 1, 0.42);
      else
        curve(r, x, R, T, [-8, 10, 0], [44, 26, 0], [114, 1, 0], 8.5, 1, 0.42);
      curve(
        r,
        x,
        R,
        T,
        [-2, 14, 0],
        [-14, 34, 0],
        [-42, 34 + 8 * o, 0],
        5,
        1,
        2,
      );
    }
    grain(r, x, y, z);
  };
/** The other hand, of the same family as A: the great blade is the lower one and hooks upwards, a fan of three stands up behind, and what lies in its throat is fire. */
const forge =
  (o: number): Shape =>
  (x, y, z, r) => {
    neck(x, y, z, r, 8);
    const Z = abs(z);
    r.add(ell(x + 6, y - 2, z, 24, 15, 14), BONE, 8);
    curve(r, x, y, z, [-8, 8, 0], [-22, 66, 0], [-96, 84, 0], 11, 1.7, 0.6);
    curve(r, x, y, z, [2, 10, 0], [4, 70, 0], [-46, 108, 0], 10, 1.7, 0.6);
    curve(r, x, y, Z, [-12, 6, 10], [-52, 34, 20], [-100, 38, 24], 7, 1, 0.7);
    {
      const [u, v] = turn(x + 10, y, -0.42 * o),
        U = u - 10;
      curve(r, U, v, z, [-6, -6, 0], [66, -58, 0], [110, 20, 0], 13, 1.7, 0.45);
      for (const [q, h] of [
        [20, -25],
        [42, -31],
      ])
        curve(
          r,
          U,
          v,
          z,
          [q, h, 0],
          [q - 6, h - 10, 0],
          [q - 20, h - 13, 0],
          4.5,
          1,
          2,
          3,
        );
    }
    {
      const [u, v] = turn(x + 10, y, 0.4 * o),
        U = u - 10;
      curve(
        r,
        U,
        v,
        Z,
        [-4, 6, 8],
        [36, 20, 10 + 12 * o],
        [74, 8, 4 + 8 * o],
        8,
        1,
        0.5,
      );
    }
    if (o) {
      strands(r, x, y, z, [[24, 26]], [[30, -30]]);
      r.add(ell(x - 9, y, z, 7, 9, 7), FIRE);
    }
    grain(r, x, y, z);
  };
const part = (shape: Shape): Part => ({
  shape,
  lo: [-250, -75, -70],
  hi: [122, 340, 70],
  cell: 3.1,
});
export const LOOKS: Record<string, Part> = Object.fromEntries(
  Object.entries({ beak, wyrm, bloom, forge }).flatMap(([n, f]) =>
    [0, 1].map((o) => [`look-${n}-${o}`, part(f(o))]),
  ),
);

// What the flight is made of, carved as code. The bike looks along +x, y is up, z comes towards us. 40 is as tall as he stands.
import {
  BONE,
  CABLE,
  FIRE,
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
  mix,
  muscle,
  sin,
  smin,
  step,
  type Blend,
  type P,
  type Shape,
} from '../colossus/kit.ts';
import type { Part } from '../colossus/mesh.ts';
const box = (x: number, y: number, z: number, a: number, b: number, c: number, r = 0) => {
  const X = abs(x) - a + r,
    Y = abs(y) - b + r,
    Z = abs(z) - c + r;
  return hypot(max(X, 0), max(Y, 0), max(Z, 0)) + min(0, max(X, Y, Z)) - r;
};
/** A blade: a cone pressed flat in z. */
const blade = (x: number, y: number, z: number, a: P, b: P, ra: number, rb: number, flat = 2.4) =>
  (cone(x, y, z * flat, [a[0], a[1], a[2] * flat], [b[0], b[1], b[2] * flat], ra, rb) / flat) * 1.35;
/** Points joined into one bent, tapering thing. */
const bend = (
  x: number,
  y: number,
  z: number,
  p: P[],
  a: number,
  b: number,
  f = cone as (x: number, y: number, z: number, a: P, b: P, ra: number, rb: number) => number,
) => {
  let d = 1e9;
  const n = p.length - 1;
  for (let i = 0; i < n; i++) d = min(d, f(x, y, z, p[i], p[i + 1], mix(a, b, i / n), mix(a, b, (i + 1) / n)));
  return d;
};
const torus = (a: number, b: number, c: number, R: number, r: number) => hypot(hypot(a, b) - R, c) - r;

/** Where the black star hangs. */
export const STAR: P = [-22, -3, 0];
/** The bike: one long black beast of a thing, all neck and jaw in front, and behind him an iron wheel that never touches the ground, with a star caught in it. Few shapes and large ones: it is played at a hundred points long. */
const bike: Shape = (x, y, z, r) => {
  const s = abs(z);
  // The skull in front: a smooth brow drawn out into a beak, and under it a lower jaw, a little open.
  r.add(
    bend(
      x,
      y,
      z,
      [
        [4, 1, 0],
        [20, 3.5, 0],
        [37, 0.5, 0],
        [53, -8, 0],
      ],
      7.6,
      0.3,
      (X, Y, Z, A, B, q, w) => blade(X, Y, Z, A, B, q, w, 1.25),
    ),
    CABLE,
    2,
  );
  r.add(
    bend(
      x,
      y,
      z,
      [
        [2, -8, 0],
        [18, -11.5, 0],
        [33, -14.5, 0],
        [43, -14, 0],
      ],
      4.8,
      0.2,
      (X, Y, Z, A, B, q, w) => blade(X, Y, Z, A, B, q, w, 1.2),
    ),
    CABLE,
    2,
  );
  r.cut(cone(x, y, s, [14, 3.6, 7.6], [33, 0.8, 5.4], 1.9, 0.5), 0.6);
  for (let i = 0; i < 5; i++)
    r.add(
      cone(
        x,
        y,
        s,
        [20 + i * 5.2, -2.4 - i * 0.9, 3.4 - i * 0.5],
        [22.4 + i * 5.2, -8.2 - i * 0.7 + (i % 2) * 1.6, 3 - i * 0.5],
        1.25 - 0.1 * i,
        0.1,
      ),
      TOOTH,
      0.3,
    );
  // The body between: flayed cords under plates.
  r.add(cone(x, y, z, [-12, -2, 0], [8, -3, 0], 6, 7.4), CABLE, 3);
  for (let i = 0; i < 4; i++)
    r.add(blade(x, y, z, [6 - i * 7, 2.5 - i * 0.4, 0], [-4 - i * 8, 8 + i * 1.5, 0], 4, 0.3, 1.15), CABLE, 1);
  r.add(muscle(x, y, s, [-10, -7, 3.4], [14, -8, 3.6], 1.7, 2.7, 1.4, 6), CABLE, 0.6);
  // The wheel: a heavy rim, and hooks that hold the star without touching it.
  const X = x - STAR[0],
    Y = y - STAR[1],
    a = atan2(Y, X),
    R = 14.6,
    teeth = Math.pow(abs(sin(a * 5)), 6);
  r.add(torus(X * 1, Y, z, R, 2.9 + 0.9 * teeth) * 0.75, CABLE, 1);
  for (let i = 0; i < 5; i++) {
    const q = (i * 2 * PI) / 5 + 0.6,
      c = cos(q),
      n = sin(q),
      c2 = cos(q + 0.5),
      n2 = sin(q + 0.5);
    r.add(cone(X, Y, z, [c * R, n * R, 0], [c2 * 7.6, n2 * 7.6, 0], 2.4, 0.15), i % 2 ? CABLE : TOOTH, 0.6);
  }
  // Two scythes swept back, over it and under it.
  r.add(
    bend(
      x,
      y,
      z,
      [
        [-20, 12, 0],
        [-34, 19, 0],
        [-50, 20, 0],
        [-64, 13, 0],
      ],
      5,
      0.2,
      (X1, Y1, Z1, A, B, q, w) => blade(X1, Y1, Z1, A, B, q, w, 1.5),
    ),
    CABLE,
    1.5,
  );
  r.add(
    bend(
      x,
      y,
      z,
      [
        [-16, -17, 0],
        [-30, -23, 0],
        [-46, -21, 0],
      ],
      3.8,
      0.2,
      (X1, Y1, Z1, A, B, q, w) => blade(X1, Y1, Z1, A, B, q, w, 1.4),
    ),
    CABLE,
    1.5,
  );
  // His own light, in two lines: one down its neck, one along its back.
  r.add(cone(x, y, s, [14, 3.4, 5.6], [32, 0.8, 3.6], 0.95, 0.4), FIRE);
  r.add(cone(x, y, s, [-27, 16.6, 3.1], [-50, 20.3, 1.7], 0.75, 0.3), FIRE);
  // Him. Lying low and ready: a narrow waist, broad shoulders, the helm forward. One knee up against its side.
  r.add(ell(x + 9, y - 13, z, 5, 4.2, 5), CABLE, 1);
  r.add(cone(x, y, z, [-8, 14, 0], [1, 19, 0], 3.6, 4.4), CABLE, 2);
  r.add(cone(x, y, z, [1, 19, 0], [10, 23.4, 0], 5, 5.6), CABLE, 2);
  r.add(ell(x - 9.5, y - 23.6, z, 5, 4.4, 7.6), CABLE, 1.4);
  r.add(cone(x, y, z, [12, 25, 0], [16, 27, 0], 2.3, 2.4), CABLE, 0.8);
  r.add(ell(x - 19, y - 28.4, z, 5.6, 4.5, 4), CABLE, 0.6);
  r.add(blade(x, y, z, [18, 31.5, 0], [4.5, 35.4, 0], 2.5, 0.2, 1.1), CABLE, 1);
  r.add(cone(x, y, z, [22.4, 26.6, 0], [26, 24.6, 0], 2.2, 0.8), CABLE, 0.8);
  r.add(cone(x, y, s, [24.2, 27.8, 0.9], [19.2, 29.3, 3.8], 1.05, 0.6), FIRE);
  r.add(muscle(x, y, s, [-9, 12.4, 4.4], [7, 9.2, 8.6], 3.9, 4, 2.6, 5), CABLE, 0.6);
  r.add(blade(x, y, s, [6.4, 8.6, 8.8], [12.6, 13.6, 9], 2.4, 0.2, 1.1), CABLE, 0.5);
  r.add(cone(x, y, s, [7, 8.8, 8.6], [-9, 0.6, 8.2], 2.8, 1.8), CABLE);
  r.add(cone(x, y, s, [-9, 0.6, 8.2], [-3.6, -2.4, 8.6], 2, 0.8), CABLE, 0.4);
  r.add(cone(x, y, s, [4.6, 8.4, 11], [-4.6, 3.6, 10.2], 0.7, 0.6), FIRE);
  r.add(cone(x, y, z, [-5, 17.6, 4.4], [6, 22.6, 5.8], 0.55, 0.7), FIRE);
  r.add(cone(x, y, z, [10, 23, -7], [17, 15, -8], 2.6, 2), CABLE);
  r.add(cone(x, y, z, [17, 15, -8], [23, 8.4, -4], 2.1, 1.5), CABLE);
  r.add(blade(x, y, s, [15, 5, 2], [26, 11.4, 3.4], 2, 0.4, 1.2), CABLE);
};
/** The free arm with the rifle in it, from the shoulder along +x. */
const gun: Shape = (x, y, z, r) => {
  r.add(ell(x, y, z, 4, 3.7, 3.4), CABLE, 0.6);
  r.add(cone(x, y, z, [0, 0, 0], [5, -7, 1], 3, 2.3), CABLE, 1);
  r.add(cone(x, y, z, [5, -7, 1], [13, -2.4, 0], 2.5, 1.7), CABLE);
  r.add(box(x - 15, y + 0.2, z, 9, 2.5, 1.7, 0.6), CABLE);
  r.add(cone(x, y, z, [22, 0.7, 0], [39, 0.7, 0], 1.7, 1.25), CABLE);
  r.add(blade(x, y, z, [22, -1, 0], [31, -5.4, 0], 2, 0.15, 1.2), CABLE, 0.3);
  r.add(box(x - 16, y - 0.9, abs(z) - 1.8, 6, 0.6, 0.4), FIRE);
};

/** The shaft repeats every so far. */
export const RUN = 240;
const turn = (2 * PI) / RUN;
const wrap = (x: number, s: number) => x - s * Math.round(x / s);
/** One side of the shaft: its inner face is y=0, and it goes on downwards. Ribs of iron and bone round it, packed with what was thrown down here. */
const wall: Shape = (x, y, z, r) => {
  const lump = 7 * sin(x * turn * 3 + 1) * sin(z * 0.035 + 2) + 5 * sin(x * turn * 5) * sin(z * 0.06),
    deep = y + 15 + lump;
  r.add(max(deep * 0.8, z - 5), STONE);
  // Cords along it, which never stop.
  for (let i = 0; i < 5; i++) {
    const Z = -6 - i * 17 + 4 * sin(x * turn * 2 + i * 2),
      Y = -11 + 3 * sin(x * turn * 3 + i);
    r.add((hypot(y - Y, z - Z) - 5.5 - 1.1 * sin(x * turn * 24 + i)) * 0.8, i % 2 ? SINEW : CABLE, 2);
  }
  // Two ribs in every length of it, and they alone reach the inner face: the edge of where he can fly is a clean row of them.
  for (const [X0, w] of [
    [-60, 1],
    [60, 0.8],
  ] as const) {
    const X = wrap(x - X0, RUN);
    r.add(box(X, y + 20, z + 40, 8 * w, 19.5, 48, 3) - 0.6 * sin(z * 0.3), CABLE);
    r.add(max(hypot(X, y + 3) - 4 * w - 0.5 * sin(z * 0.6), z - 9) * 0.85, TOOTH, 1);
    r.add(ell(X, y + 7, z - 6, 9 * w, 7, 5), TOOTH, 1);
    r.add(cone(X, y, z, [0, -12, 7], [0, -40, 5], 5 * w, 2.4), TOOTH, 1);
  }
  // The dead, pressed into the stone.
  for (let i = 0; i < 6; i++) {
    const X = wrap(x + 105 - i * 41, RUN),
      Z = z + 62 * ((i * 0.37) % 1) + 4,
      Y = y + 13.5;
    if (abs(X) > 22 || abs(Z) > 20) continue;
    let d = ell(X, Y, Z, 8.5, 7, 7);
    d = max(d, -ell(X - 3, Y - 6, abs(Z) - 3, 2.2, 2.4, 2));
    d = max(d, -ell(X + 3.6, Y - 6.4, Z, 1.3, 2, 2.6));
    r.add(d, BONE);
  }
};
/** What closes the picture behind him: arches, one over another, and through them nothing but light that stands still. */
const back: Shape = (x, y, z, r) => {
  const X = wrap(x, RUN / 2),
    q = abs(y),
    arch = max(hypot(max(abs(X) - 8, 0), 0) - 30, q - 62),
    hole = smin(max(abs(X) - 30, q - 44), hypot(X, (q - 44) * 0.8) - 30, 6),
    plate = max(box(0, 0, z, 1, 1, 9), -hole);
  void arch;
  r.add(max(abs(z) - 9 - 2.4 * fbm((x * 0.05) % 12, y * 0.05, 1), -hole) * 0.7, STONE);
  void plate;
  r.add((hypot(max(-hole, hole - 7, 0), z - 9) - 3.2 - 0.8 * sin(atan2(y, X) * 22)) * 0.7, CABLE, 1.5);
  for (const k of [-1, 1]) {
    const B = wrap(x - (RUN / 4) * k, RUN);
    r.add((hypot(B, z - 12) - 8 - 1.5 * abs(sin(y * 0.09))) * 0.8, k > 0 ? BONE : CABLE, 3);
    r.add((hypot(abs(B) - 12, z - 6) - 3) * 0.9, SINEW, 1);
  }
  for (let i = 0; i < 3; i++) {
    const g = -62 + i * 62;
    r.add(cone(X, y, z, [-32, g, 6], [32, g + 18, 8], 2.1, 2.1), CABLE);
  }
};
/** Half a gate: its edge is y=0, and it goes up from there. A spine grown out of the wall, bound in black cord, and at its end a fist of fangs round a hot throat. */
const gate: Shape = (x, y, z, r) => {
  const n = 21,
    k = max(0, Math.round((y - 50) / n)),
    Y = y - 50 - k * n,
    s = abs(x),
    wide = 8.2 + 0.9 * sin(k * 2.3);
  // The spine: a waisted body for each link, two thorns at its sides pointing back, a knuckle towards us.
  r.add(
    max(hypot(x, z) - wide + 2.9 * smin(1, (Y * Y) / 60, 0.3) * (1 - smin(1, Math.pow(abs(Y) / 9.5, 6), 0.1)), 34 - y) *
      0.6,
    BONE,
    2,
  );
  r.add(hypot(hypot(x, z) - 6.8, Y - n / 2) - 2.6, CABLE, 0.8);
  r.add(cone(s, Y, z, [6, -1, 1], [13.6, 7.5, -1], 2.6, 0.2), BONE, 1.2);
  r.add(ell(x, Y, z - 8.5, 3, 5.4, 3.6), BONE, 1.6);
  for (const q of [0, 1, 2]) {
    const a = y * 0.052 + q * 2.1;
    r.add(max(hypot(x - cos(a) * 9.2, z - sin(a) * 9.2) - 1.5, 30 - y) * 0.8, CABLE, 1);
  }
  // The throat, and the fangs closing over it. The longest ends on the edge itself.
  r.add(cone(x, y, z, [0, 42, 0], [0, 25, 0], 9.6, 10.6), CABLE, 3);
  r.cut(cone(x, y, z, [0, 31, 0], [0, 8, 0], 4, 9), 1);
  r.add(cone(x, y, z, [0, 32, 0], [0, 15, 0], 6.8, 2.4), FIRE);
  for (let i = 0; i < 6; i++) {
    const a = (i * PI) / 3 + 0.5,
      c = cos(a),
      d = sin(a),
      e = [0, 6, 2, 1, 7, 3][i];
    r.add(
      bend(
        x,
        y,
        z,
        [
          [c * 8.6, 34, d * 8.6],
          [c * 12.4, 21, d * 12.4],
          [c * 8.6, 9 + e * 0.6, d * 8.6],
          [c * 2.2, e, d * 2.2],
        ],
        2.7,
        0.12,
      ),
      TOOTH,
      0.8,
    );
  }
};
/** A hundred of chain, hanging down from the origin. */
const chain: Shape = (x, y, z, r) => {
  for (let i = 0; i < 2; i++) {
    const Y = wrap(y + 5 + i * 8, 16);
    if (y > 1 || y < -101) {
      r.add(max(y - 1, -101 - y) + 2, CABLE);
      continue;
    }
    const a = i ? z : x,
      b = i ? x : z,
      q = max(abs(Y) - 3.4, 0);
    r.add((hypot(hypot(a, q) - 3, b) - 1.15) * 0.9, CABLE);
  }
};
/** A cage with a head in it, hung by its crown. What burns in it shows between the bars. */
const censer: Shape = (x, y, z, r) => {
  const h = hypot(x, z),
    a = atan2(z, x);
  r.add(ell(x, y, z, 8.6, 9.4, 8.2), TOOTH);
  r.cut(ell(abs(x) - 3.6, y - 0.8, z - 7, 2.5, 2.3, 4), 0.5);
  r.cut(ell(x, y + 5, z - 7, 3.4, 2.4, 4), 0.5);
  r.add(ell(x, y - 0.4, z, 6, 6.4, 5.6), HEART);
  for (let i = 0; i < 6; i++) {
    const q = (i * PI) / 3 + 0.52,
      c = cos(q),
      s = sin(q);
    r.add(
      bend(
        x,
        y,
        z,
        [
          [c * 3, 15, s * 3],
          [c * 11.4, 8, s * 11.4],
          [c * 12, -4, s * 12],
          [c * 5, -14, s * 5],
          [c * 7.6, -19, s * 7.6],
        ],
        1.5,
        0.25,
      ),
      CABLE,
    );
  }
  for (const Y of [8, -4]) r.add((hypot(h - 11.8, y - Y) - 1.25 - 0.25 * sin(a * 12)) * 0.9, CABLE);
  r.add(torus(x, y - 17, z, 3.4, 1.1), CABLE);
  r.add(cone(x, y, z, [0, 13, 0], [0, 15.5, 0], 4, 2), CABLE);
};
/** A throat in the wall that throws coals: its mouth looks up along +y. */
const maw: Shape = (x, y, z, r) => {
  const a = atan2(z, x),
    h = hypot(x, z),
    q = 13 - 0.55 * y + 1.6 * sin(a * 5);
  r.add(max(h - q, y - 8, -14 - y) * 0.7, CABLE);
  r.add(ell(x, y + 6, z, 19, 8, 17) * 0.8, CABLE, 5);
  for (let i = 0; i < 7; i++) {
    const t = (i * 2 * PI) / 7 + 0.3,
      c = cos(t),
      s = sin(t);
    r.add(
      bend(
        x,
        y,
        z,
        [
          [c * 21, -13, s * 18],
          [c * 18.5, -3, s * 16.5],
          [c * 11.5, 5, s * 11.5],
        ],
        2,
        1.2,
      ),
      BONE,
      0.8,
    );
  }
  r.cut(cone(x, y, z, [0, -6, 0], [0, 14, 0], 3, 8), 1);
  r.add(ell(x, y + 5, z, 6.4, 3.4, 6.4), HEART);
  for (let i = 0; i < 9; i++) {
    const t = (i * 2 * PI) / 9,
      c = cos(t),
      s = sin(t);
    r.add(
      bend(
        x,
        y,
        z,
        [
          [c * 9, 4, s * 9],
          [c * 11.6, 11, s * 11.6],
          [c * (7 + (i % 3)), 18 + ((i * 2) % 5), s * (7 + (i % 3))],
        ],
        2.1,
        0.1,
      ),
      TOOTH,
      0.6,
    );
  }
};
/** A skull drawn out into a beak of fangs, on a broken spine, with torn black skin between long finger bones. wing: how far they are raised. */
const moth =
  (wing: number): Shape =>
  (x, y, z, r) => {
    const s = abs(z),
      Y = y - wing * s * 0.8;
    r.add(ell(x - 2, y, z, 5.6, 4, 3.8), TOOTH);
    r.add(cone(x, y, z, [4, 0.6, 0], [13, -3.4, 0], 2.9, 0.9), TOOTH, 1);
    for (let i = 0; i < 3; i++)
      r.add(
        cone(
          x,
          y,
          s,
          [11 - i * 3, -2.2 + i * 0.6, 0.8 + i * 0.5],
          [11.6 - i * 3, -6.6 + i * 0.7, 1 + i * 0.5],
          0.8,
          0.08,
        ),
        TOOTH,
        0.2,
      );
    r.add(cone(x, y, z, [1, -3, 0], [9, -8, 0], 1.5, 0.3), TOOTH, 0.5);
    r.cut(ell(x - 5.4, y - 0.9, s - 2.6, 2.3, 1.2, 2), 0.3);
    r.add(ell(x - 3.4, y - 0.7, z, 2.6, 1.5, 2.7), HEART);
    r.add(
      bend(
        x,
        y,
        s,
        [
          [0, 2.6, 2],
          [-6, 7, 3.4],
          [-13, 8, 3],
        ],
        1.3,
        0.1,
      ),
      TOOTH,
      0.4,
    );
    for (let i = 0; i < 5; i++) r.add(ell(x + 5 + i * 3.4, y + 0.2 * i, z, 1.5, 2 - i * 0.25, 2.2 - i * 0.3), TOOTH);
    r.add(cone(x, y, z, [-3, 0, 0], [-22, -1, 0], 1.1, 0.3), CABLE);
    for (let i = 0; i < 4; i++)
      r.add(
        bend(
          x,
          Y,
          s,
          [
            [-2, 1, 2],
            [4 - i * 5, 3 - i, 10],
            [3 - i * 9, -i * 1.6, 21 - i * 3],
          ],
          1,
          0.12,
        ),
        TOOTH,
      );
    const k = clamp((s - 2) / 18, 0, 1),
      lo = -17 + 7 * k - 3.4 * abs(sin(s * 0.55));
    r.add(max(abs(Y + 0.1 * (4 - x)) - 0.55, x - 3, lo - x, s - 19) * 0.7, CABLE);
  };
const part = (shape: Shape, lo: P, hi: P, cell: number): Part => ({ shape, lo, hi, cell });
export const PARTS: Record<string, Part> = {
  bike: part(bike, [-66, -28, -14], [56, 38, 14], 0.62),
  gun: part(gun, [-5, -11, -5], [42, 6, 6], 0.55),
  wall: part(wall, [-120, -84, -86], [120, 6, 16], 1.9),
  back: part(back, [-120, -240, -16], [120, 240, 26], 2.6),
  gate: part(gate, [-17, -1, -15], [17, 238, 16], 0.95),
  chain: part(chain, [-5, -104, -5], [5, 3, 5], 0.95),
  censer: part(censer, [-15, -21, -15], [15, 23, 15], 0.62),
  maw: part(maw, [-21, -16, -19], [21, 25, 19], 0.8),
  'moth-a': part(moth(0.55), [-26, -12, -23], [16, 22, 23], 0.6),
  'moth-b': part(moth(-0.35), [-26, -22, -23], [16, 12, 23], 0.6),
};
void step;
void hose;

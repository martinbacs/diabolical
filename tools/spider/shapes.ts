// The spider that ends "Under the Cloth", carved in pieces: its body looks along +z, every piece of a leg stands along +y with its outside towards +z, the iron ring lies flat round y.
// Lengths of the leg's pieces: game/swarm/boss/body.ts stretches them between its joints.
import {
  ell,
  max,
  min,
  mix,
  abs,
  sin,
  hypot,
  atan2,
  PI,
  smin,
  step,
  clamp,
  vn,
  type Blend,
  type P,
  type Shape,
} from '../colossus/kit.ts';
import type { Part } from '../colossus/mesh.ts';
/** Read by engine/shaders/passes/spider.frag.glsl. */
const FLESH = 1,
  BONE = 2,
  FIRE = 4,
  IRON = 5,
  EYE = 6;
export const LONG = { upper: 67, lower: 61, blade: 45 };
const fr = (v: number) => v - Math.floor(v);
const cap = (x: number, y: number, z: number, a: P, b: P, r: number, s: number) => {
  const X = b[0] - a[0],
    Y = b[1] - a[1],
    Z = b[2] - a[2],
    u = x - a[0],
    v = y - a[1],
    w = z - a[2],
    h = clamp((u * X + v * Y + w * Z) / (X * X + Y * Y + Z * Z), 0, 1);
  return hypot(u - X * h, v - Y * h, w - Z * h) - mix(r, s, h);
};
/** A horn from a over b to its point c. */
const tusk = (x: number, y: number, z: number, a: P, b: P, c: P, r: number) => {
  const m = b.map((v, i) => v * 2 - (a[i] + c[i]) * 0.5) as P;
  let g = 1e9,
    q = a;
  for (let i = 1; i < 7; i++) {
    const t = i / 6,
      n = a.map((v, k) => mix(mix(v, m[k], t), mix(m[k], c[k], t), t)) as P;
    g = min(g, cap(x, y, z, q, n, r * (1.17 - t) * 0.85, r * max(0.02, 1 - t) * 0.85));
    q = n;
  }
  return g;
};
/** Thick cords wound round a core, in plates that lie over each other towards the foot. */
const cords = (x: number, y: number, z: number, L: number, r: number, s: number, n: number, seed: number) => {
  const h = clamp(y / L, 0, 1),
    w = atan2(x, z),
    f = fr(h * n),
    R =
      mix(r, s, h) * (0.94 + 0.15 * sin(w * 4 + h * L * 0.16 + seed) + 0.08 * sin(w * 7 - h * L * 0.31) + 0.3 * f * f);
  return (hypot(x, y - h * L, z) - R) * 0.68;
};
const upper: Shape = (x, y, z, r) => {
  let d = cords(x, y, z, LONG.upper, 9.5, 6.8, 3, 0);
  d = min(d, cap(x, y, z, [0, 40, 4], [0, 52, 19], 3.6, 0.3), cap(x, y, z, [3, 22, 5], [6, 33, 15], 2.8, 0.3));
  r.add(d, FLESH);
};
const lower: Shape = (x, y, z, r) => {
  let d = cords(x, y, z, LONG.lower, 7.6, 4.6, 3, 2);
  d = smin(d, hypot(x, y, z) - 7.6, 5);
  d = min(d, cap(x, y, z, [0, 22, 3], [0, 32, 18], 3.4, 0.3), cap(x, y, z, [0, 41, 2], [0, 51, 14], 2.8, 0.3));
  r.add(d, FLESH);
  r.add(tusk(x, y, z, [0, 5, 1], [0, -7, 13], [0, -27, 14], 5.6), BONE);
};
const blade: Shape = (x, y, z, r) => {
  const L = LONG.blade,
    flat = x * 1.5,
    bow = 6 * sin(clamp(y / L, 0, 1) * PI);
  let d = min(
    cap(flat, y, z - bow, [0, -5, 0], [0, L * 0.45, 0], 5.6, 4.6),
    cap(flat, y, z - bow, [0, L * 0.45, 0], [0, L, 0], 4.6, 0.2),
  );
  d = max(d, -cap(flat, y, z - bow, [6.5, 2, -1], [5.5, L * 0.7, 0], 1.7, 0.4));
  r.add(d * 0.72, BONE);
};
/** Its chest, which every form keeps. */
const chest = (x: number, y: number, z: number) => {
  const X = abs(x);
  let m = ell(x, y, z, 25, 17, 29);
  m = smin(m, ell(X - 15, y - 4, z - 13, 13, 11, 12), 9);
  m = smin(m, ell(X - 17, y - 4, z + 10, 13, 11, 13), 9);
  return smin(m, ell(x, y - 7, z - 27, 16, 12, 17), 8);
};
const grain = (x: number, y: number, z: number) =>
  0.9 * sin(x * 0.5 + z * 0.24) * sin(z * 0.42 - y * 0.3) + 1.2 * vn(x * 0.13, y * 0.13, z * 0.13);
/** A well in the skull with a fire in it, held by a broken crown. grown: 0 three broad horns, 1 the outer ones long and swept back, 2 a black sun of seven. */
const head = (x: number, y: number, z: number, r: Blend, grown: 0 | 1 | 2) => {
  const X = abs(x),
    ey = y - 17,
    ez = z - 33,
    kx = X,
    ky = ey * 0.6 - ez * 0.8,
    kz = ey * 0.8 + ez * 0.6;
  r.cut((hypot(kx * 0.86, ky * 1.12, kz - 6) - 13) * 0.85);
  r.add(hypot(x, ey, ez) - 9.6, EYE);
  // Two brows that meet low over it, two cheeks that run down to the fangs: one face, cut like an arrow.
  let br = min(
    cap(kx, ky, kz, [0, 9.5, 8.5], [20, 22, -1], 5, 2.6),
    cap(kx, ky, kz, [13.5, 7, 4], [20, 22, -1], 3.6, 2.8),
  );
  const ch = smin(
    cap(kx, ky, kz, [14, 6, 4], [9.5, -11, 6], 3.8, 3.8),
    cap(kx, ky, kz, [9.5, -11, 6], [2.4, -24, 2], 3.8, 1.2),
    3,
  );
  br = smin(br, ch, 2.5);
  br = max(br, -max(abs(kx - 1.2 * sin(ky * 0.6)) - 0.8, 4 - ky));
  r.add(br * 0.85, BONE);
  r.add(tusk(kx, ky, kz * 2.1, [0, 12, 10], [0, 31, 16], [0, grown === 2 ? 74 : 58, 10], 7.4) * 0.5, BONE);
  r.add(tusk(kx, ky, kz, [18, 9, 0], [33, 8, 1], [41, 22, 8], 4.4), BONE);
  if (grown === 0) r.add(tusk(kx, ky, kz * 1.7, [15, 18, 0], [33, 32, 8], [27, 61, 16], 6.6) * 0.6, BONE);
  if (grown === 1) {
    r.add(tusk(kx, ky, kz * 1.4, [15, 18, 0], [47, 30, 4], [52, 78, 24], 7.2) * 0.7, BONE);
    r.add(tusk(kx, ky, kz, [17, 15, 0], [44, 12, 2], [66, 34, 14], 5), BONE);
  }
  if (grown === 2)
    for (const [a, l, w] of [
      [0.42, 76, 6.4],
      [0.86, 68, 6],
      [1.3, 56, 5.2],
    ]) {
      const c = sin(a),
        q = sin(PI / 2 - a);
      r.add(
        tusk(kx, ky, kz * 1.5, [13 * c + 3, 4 + 13 * q, 1], [30 * c + 7, 4 + 32 * q, 9], [l * c, 4 + l * q, 9], w) *
          0.68,
        BONE,
      );
    }
  r.add(tusk(X, y, z, [13, 6, 40], [24, 2, 56], [12, -8, 74], 5.8), FLESH);
  r.add(tusk(X, y, z, [5, 4, 44], [8, -6, 55], [3, -20, 58], 3.6), BONE);
};
const body: Shape = (x, y, z, r) => {
  const X = abs(x);
  let m = chest(x, y, z);
  // Behind it the great sack under plates.
  const qy = y - 14,
    qz = z + 62,
    f = fr(((qz + 44) / 88) * 5),
    l = 1 + 0.15 * f * f;
  let s = ell(x, qy, qz, 37 * l, 30 * l, 45 * l) * 0.8;
  s -= 2.6 * sin(x * 0.21 + sin(qz * 0.13) * 2) * sin(qy * 0.19 + qz * 0.08);
  m = smin(m, s, 12) - grain(x, y, z);
  // It is split along its back, and what burns in it shows.
  const wide = 4.6 * step(-108, -66, z) * step(-12, -38, z),
    gap = max(abs(x + 2.4 * sin(z * 0.17) + 1.3 * sin(z * 0.41)) - wide, 18 - y);
  r.add(max(m, -gap) * 0.8, FLESH);
  r.add(max(m + 4.5, gap - 2), FIRE);
  for (let g = 0; g < 5; g++) {
    const b: P = [12 + 5 * sin(g * 1.3 + 0.6), 39 - g * g * 1.7, -38 - g * 14];
    r.add(
      tusk(X, y, z, b, [b[0] + 6, b[1] + 13, b[2] - 5], [b[0] + 5, b[1] + 23 - g * 1.6, b[2] - 19], 4.8 - 0.3 * g),
      g % 2 ? BONE : FLESH,
    );
  }
  head(x, y, z, r, 0);
};
/** Second form: the sack has torn open like two jaws, long ribs stand out of its edges, and what it breeds burns between them. */
const torn: Shape = (x, y, z, r) => {
  const X = abs(x);
  const m = chest(x, y, z) - grain(x, y, z);
  r.add(m * 0.8, FLESH);
  // Each half of the sack: a shell that has fallen outwards.
  const a = 0.5,
    hx = (X - 17) * 0.88 + (y - 8) * a * 0.95,
    hy = (y - 8) * 0.88 - (X - 17) * a * 0.95,
    hz = z + 60,
    f = fr(((hz + 46) / 92) * 6),
    l = 1 + 0.13 * f * f,
    out = ell(hx, hy, hz, 25 * l, 30 * l, 46 * l) * 0.8,
    shell = max(out, -(ell(hx + 9, hy - 9, hz, 22, 27, 42) * 0.8)) - grain(x, y, z) * 0.7;
  r.add(shell, FLESH, 0);
  r.add(cap(x, y, z, [0, 4, -18], [0, 2, -98], 9, 3), FLESH);
  r.add(ell(x, y - 13, z + 56, 12 + 2 * sin(z * 0.3), 13 + 2 * sin(z * 0.4 + x * 0.3), 27), FIRE);
  for (let g = 0; g < 3; g++) r.add(hypot(X - 8 - ((3 * g) % 5), y - 10 - 4 * g, z + 40 + 17 * g) - 7, FIRE);
  for (let g = 0; g < 7; g++) {
    const q = -24 - g * 12,
      w = 1 - 0.09 * abs(g - 2.5);
    r.add(tusk(X, y, z, [21, 30 * w, q], [43 * w, 56 * w, q - 4], [17, 76 * w, q - 15], 4.6 - 0.25 * g), BONE);
  }
  head(x, y, z, r, 1);
};
/** Third form: nothing but bone is left of its back, a spine that stands up like a mast, ribs, and one fire hanging in them. */
const bare: Shape = (x, y, z, r) => {
  const X = abs(x);
  let m = chest(x, y * 1.12, z) - grain(x, y, z);
  m = max(m, -ell(X - 19, y - 9, z + 2, 9, 8, 11));
  r.add(m * 0.78, FLESH);
  const S: P[] = [
    [0, 10, -18],
    [0, 16, -38],
    [0, 21, -58],
    [0, 30, -76],
    [0, 45, -90],
    [0, 64, -96],
  ];
  for (let i = 1; i < S.length; i++) r.add(cap(x, y, z, S[i - 1], S[i], 6.4 - 0.8 * i, 5.8 - 0.8 * i), FLESH, 3);
  for (let i = 0; i < 13; i++) {
    const u = (i / 12) * 4.99,
      k = Math.floor(u),
      b = S[k].map((v, n) => mix(v, S[k + 1][n], u - k)) as P,
      w = 1 - i * 0.05;
    r.add(ell(x, y - b[1], z - b[2], 8.6 * w, 5.4 * w, 3.6), BONE);
    r.add(
      tusk(
        x,
        y,
        z,
        [0, b[1] + 3, b[2]],
        [0, b[1] + 11 * w, b[2] - 3 - i * 0.4],
        [0, b[1] + 17 * w, b[2] - 10 * w - i * 0.6],
        3 * w,
      ),
      BONE,
    );
  }
  for (let g = 0; g < 6; g++) {
    const q = -28 - g * 10,
      t = 17 + g * 2.6,
      w = 1 - 0.08 * abs(g - 2);
    r.add(tusk(X, y, z, [3, t, q], [46 * w, t + 9, q - 3], [13, -20 * w + g * 2, q + 5], 3.9), BONE);
  }
  r.add(
    ell(x, y - 15 + (z + 56) * 0.28, z + 56, 36, 20, 33) + 2.2 * sin(x * 0.3 + z * 0.08) * sin(z * 0.24 + y * 0.2),
    FIRE,
  );
  head(x, y, z, r, 2);
};
/** One of its young, all of a piece, in the middle of a step. way: 1 or -1, which feet are forward. */
const young =
  (way: number): Shape =>
  (x, y, z, r) => {
    const X = abs(x),
      side = x < 0 ? -way : way;
    let m = ell(x, y - 9, z - 1, 6, 4.6, 7);
    m = smin(m, ell(x, y - 11, z + 10, 7.4, 6.4, 8.6), 3);
    r.add(m * 0.8, FLESH);
    for (let i = 0; i < 4; i++) {
      const a = [1.0, 0.35, -0.35, -0.95][i] + side * (i % 2 ? 0.2 : -0.2),
        c = sin(PI / 2 - a),
        q = sin(a),
        up = side * (i % 2 ? 1 : -1) > 0 ? 2.4 : 0,
        k: P = [4 + 11 * c, 16 + up, 11 * q],
        f: P = [4 + 20 * c, up, 21 * q];
      r.add(cap(X, y, z, [3, 9, 4 * q], k, 2.1, 1.8), FLESH);
      r.add(cap(X, y, z, k, f, 1.9, 0.5), BONE);
    }
    r.add(hypot(x, y - 11.5, z - 7.4) - 2.9, FIRE);
    r.add(tusk(X, y, z, [1.5, 14, 6], [6, 19, 7], [4, 25, 4], 2), BONE);
    r.add(tusk(X, y, z, [2, 8, 7], [5, 6, 12], [1.5, 3, 15], 1.7), BONE);
    r.add(cap(x, y, z, [0, 16, 10 - 20], [0, 17, -18], 1.6, 0.8), FIRE);
  };
/** The ring it turns time with: heavy iron, broken in three places, lit from inside. */
const ring: Shape = (x, y, z, r) => {
  const R = 57,
    a = atan2(z, x) / (2 * PI),
    br = (abs(fr(a * 3 + 0.5) - 0.5) - 0.05) * R,
    c = hypot(x, z) - R,
    n = 3.6 + (fr(a * 24) > 0.72 ? 2.6 : 0);
  r.add(max(abs(c - n * 0.4) - n, abs(y) - 2.6, -br) * 0.7, IRON);
  r.add(max(abs(c + 3.6) - 1.2, abs(y) - 1.4, -br - 1) * 0.7, FIRE);
};
export const PARTS: Record<string, Part> = {
  body: { shape: body, lo: [-56, -24, -124], hi: [56, 78, 84], cell: 1.8 },
  torn: { shape: torn, lo: [-76, -26, -118], hi: [76, 96, 84], cell: 1.9 },
  bare: { shape: bare, lo: [-82, -28, -116], hi: [82, 100, 84], cell: 1.8 },
  'young-a': { shape: young(1), lo: [-28, -4, -26], hi: [28, 30, 26], cell: 1.15 },
  'young-b': { shape: young(-1), lo: [-28, -4, -26], hi: [28, 30, 26], cell: 1.15 },
  upper: { shape: upper, lo: [-14, -14, -14], hi: [14, 80, 24], cell: 1.6 },
  lower: { shape: lower, lo: [-12, -32, -12], hi: [12, 72, 24], cell: 1.45 },
  blade: { shape: blade, lo: [-6, -12, -8], hi: [6, 48, 14], cell: 1 },
  ring: { shape: ring, lo: [-68, -6, -68], hi: [68, 6, 68], cell: 1.6 },
};

// The Saint's hall as a real place, for the moment something lifts it off him: game/bosses/Lid.ts. He stands at 0, 0, 0; x to the right, z towards us.
//   hall   walls and vault in one piece, open towards us, its lower edge torn off the floor    ground  the floor it stood on, and the stumps of its pillars    grasp  the fingertips that hold it, from both sides
import type { Part } from './mesh.ts';
import {
  BONE,
  CABLE,
  SINEW,
  STONE,
  TOOTH,
  abs,
  cone,
  ell,
  fbm,
  h1,
  hose,
  hypot,
  max,
  min,
  smax,
  smin,
  spine,
  step,
  vn,
  type Shape,
} from './kit.ts';
const { floor, sin, cos, round, PI } = Math;
export const WIDE = 300,
  BACK = -400,
  FRONT = 190,
  SPRING = 210,
  ARCHES = [170, 55, -60, -175, -290];
const C = 150;
/** How far outside the pointed vault a point lies. */
const vault = (x: number, y: number) =>
  y > SPRING ? hypot(abs(x) + C, (y - SPRING) * 0.98) - WIDE - C : abs(x) - WIDE;
/** How far up along the vault's line, in units: over the pillar, then along the arch. */
const along = (x: number, y: number) => (y > SPRING ? SPRING + Math.atan2(y - SPRING, abs(x) + C) * (WIDE + C) : y);
const jag = (x: number, z: number) =>
  -26 + 44 * (vn(x * 0.045, 3, z * 0.045) - 0.5) + 26 * abs(vn(x * 0.14, 9, z * 0.14) - 0.5);
const lid: Shape = (x, y, z, r) => {
  const d = vault(x, y),
    s = along(x, y),
    u = abs(x);
  // The skin of the walls: folds that hang down between the arches.
  const fold =
      9 * sin(z * 0.13 + 2 * sin(s * 0.02)) * sin(s * 0.011 + z * 0.02) + 9 * (fbm(x * 0.02, y * 0.02, z * 0.02) - 0.5),
    wall = max(abs(d - 22 + fold) - 15, max(BACK - z, z - FRONT)),
    end = max(abs(z - BACK + 6 + 0.6 * fold + 5 * sin(x * 0.11)) - 15, d - 26);
  r.add(min(wall, end), SINEW);
  // Ribs lie along the walls from arch to arch, like the inside of a chest.
  if (d > -45) {
    const q = (s + 14 * sin(z * 0.026)) / 27,
      c = (q - round(q)) * 27,
      near = ARCHES.reduce((m, a) => min(m, abs(z - a)), 99);
    r.add(max(hypot(c, d + 4 - near * 0.12) - 5.2, max(BACK + 6 - z, z - FRONT)) * 0.8, BONE, 6);
  }
  // The arches: backbones that stand as pillars and meet at the top.
  for (const a of ARCHES) {
    if (abs(z - a) > 70 || d < -90) continue;
    const k = 0.5 + 0.5 * step(SPRING + 60, 40, y);
    r.add(spine(z - a, s, -(d + 14) * 1, 30 + 7 * k), BONE, 5);
    for (const e of [-1, 1])
      r.add(hypot(z - a - e * (23 + 5 * sin(s * 0.02)), d + 3) - 8 - 2 * sin(s * 0.06 + e), CABLE, 9);
  }
  // Along the ridge.
  const top = SPRING + Math.sqrt((WIDE + C) ** 2 - C ** 2) / 0.98;
  if (y > top - 130) {
    r.add(spine(x, z, -(y - top + 26), 34), BONE, 8);
    for (let i = 0; i < 9; i++) {
      const Z = 150 - 62 * i;
      if (abs(z - Z) < 60)
        r.add(
          cone(x, y, z, [0, top - 20, Z], [16 * sin(i * 3), top - 86 - 34 * h1(i), Z + 10], 9, 1.5),
          i % 3 ? CABLE : BONE,
          7,
        );
    }
  }
  // The far end: a fan of ribs over a great pelvis, as in the hall he fought in.
  if (z < BACK + 90) {
    const Z = z - BACK - 14;
    for (let i = 0; i < 9; i++) {
      const a = (PI * (i + 0.5)) / 9,
        R = 190 + 80 * sin(a);
      r.add(cone(x, y, Z, [34 * cos(a), 150 + 22 * sin(a), 14], [R * cos(a), 150 + R * sin(a), 2], 12, 5), BONE, 6);
    }
    r.add(hose(u, y, Z, [0, 128, 22], [120, 176, 10], 17, 11, 5, 0.18), BONE, 14);
    r.add(ell(x, y - 140, Z - 8, 36, 30, 26), BONE, 14);
    r.add(spine(x, y - 10, Z - 12, 26) + 400 * step(128, 150, y), BONE, 5);
    for (let i = 0; i < 6; i++) {
      const Y = 22 + 19 * i;
      r.add(hose(u, y, Z, [8, Y, 16], [100 + 24 * i, Y - 14 + 3 * i, 4], 6, 3.4, 6, 0.1), BONE, 5);
    }
  }
  // Torn off the floor.
  r.d = smax(r.d, jag(x, z) - y, 5);
  // What still hangs from its edge.
  for (let i = 0; i < 34; i++) {
    const e = h1(i * 3 + 1),
      t = i / 34,
      X = t < 0.3 ? -WIDE - 8 : t < 0.7 ? -WIDE + ((t - 0.3) / 0.4) * 2 * WIDE : WIDE + 8,
      Z = t < 0.3 ? FRONT - (t / 0.3) * (FRONT - BACK) : t < 0.7 ? BACK : BACK + ((t - 0.7) / 0.3) * (FRONT - BACK),
      L = 20 + 75 * e * e;
    if (abs(x - X) < 30 && abs(z - Z) < 30 && y < 30)
      r.add(
        cone(x, y, z, [X, 6, Z], [X + 12 * sin(i * 5), -14 - L, Z + 10 * cos(i * 3)], 7, 1.4),
        i % 3 === 1 ? BONE : SINEW,
        6,
      );
  }
};
const EDGE = (x: number, z: number) => {
  const a = Math.atan2(z + 90, x - 60);
  return 560 + 60 * sin(a * 3 + 1) + 46 * (vn(cos(a) * 6 + 9, sin(a) * 6 + 9, 4) - 0.5) * 2;
};
const ground: Shape = (x, y, z, r) => {
  // Slabs, each a little higher or lower and split by what has happened on them.
  const row = floor((z + 1000) / 62),
    off = (row % 2) * 48 + 30 * h1(row),
    col = floor((x + off + 3000) / 96),
    u = abs(((x + off + 3000) / 96 - col - 0.5) * 96),
    v = abs(((z + 1000) / 62 - row - 0.5) * 62),
    id = h1(row * 37 + col * 11),
    seam = max(u - 48, v - 31) + 3.2,
    crack = abs(vn(x * 0.021 + 5, 2, z * 0.027) - 0.5) * 60,
    flat = step(70, 20, abs(z)) * step(430, 380, abs(x)),
    high = -2 + (4.5 * id - 2.5) * (1 - flat) + 1.6 * (fbm(x * 0.06, 1, z * 0.06) - 0.5),
    R = hypot(x - 60, z + 90) - EDGE(x, z);
  r.add(y - high + 7 * step(-3, 1.5, seam) + 5 * step(1.6, 0.2, crack) * (1 - 0.6 * flat), STONE);
  r.d = smax(r.d * 0.8, -(y + 150 - 110 * step(0, -260, R) + 30 * fbm(x * 0.02, y * 0.02, z * 0.02)), 12);
  r.d = smax(r.d, R + 0.5 * (y + 60) * 0.6 + 16 * (fbm(x * 0.03, y * 0.05, z * 0.03) - 0.5), 9);
  // Roots and ribs that stick out of its broken rim.
  for (let i = 0; i < 26; i++) {
    const a = (i * 2 * PI) / 26 + 0.1 * sin(i * 7),
      c = cos(a),
      s = sin(a),
      E = 540,
      p: [number, number, number] = [60 + c * (E - 50), -46, -90 + s * (E - 50)];
    if (hypot(x - p[0], z - p[2]) < 190)
      r.add(
        cone(x, y, z, p, [p[0] + c * (100 + 50 * h1(i)), -95 - 60 * h1(i + 40), p[2] + s * (100 + 50 * h1(i))], 13, 3),
        i % 2 ? BONE : CABLE,
        10,
      );
  }
  // The stumps of the pillars, and the splinters of the far wall.
  for (const e of [-1, 1])
    for (const a of ARCHES) {
      const X = e * (WIDE - 10);
      if ((e > 0 && a > 0) || hypot(x - X, z - a) > 70) continue; // he has to get out there
      const h = 12 + 34 * h1(a + e * 9 + 50);
      r.add(max(spine(z - a, y, -e * (x - X), 32), y - h - 9 * sin(x * 0.3) * cos(z * 0.33)), BONE, 5);
      r.add(cone(x, y, z, [X + 10 * e, -6, a + 20], [X + 4 * e, h + 26, a + 26], 9, 1.5), BONE, 5);
    }
  if (abs(z - BACK) < 50)
    for (let i = 0; i < 17; i++) {
      const X = -WIDE + 20 + i * 35,
        h = 10 + 42 * h1(i * 7 + 2) ** 2;
      if (abs(x - X) < 34)
        r.add(cone(x, y, z, [X, -8, BACK], [X + 8 * sin(i * 3), h, BACK + 6 * cos(i)], 9, 1.6), BONE, 6);
    }
};
/** Four fingers under one side and a thumb under the other, hooked in from outside. Nothing more of it is ever seen. */
const DIGITS: [number, number, number, number][] = [
  [-1, 60, 0.9, 0],
  [-1, -62, 1.06, 8],
  [-1, -186, 1, 20],
  [-1, -300, 0.8, 6],
  [1, -120, 1.15, 10],
];
const grasp: Shape = (x, y, z, r) => {
  for (const [e, Z, k, deep] of DIGITS) {
    const u = x * e;
    if (u < 0 || abs(z - Z) > 70) continue;
    const a: [number, number, number] = [450, 300, Z - 30],
      b: [number, number, number] = [418, 86, Z - 10],
      c: [number, number, number] = [352, -66 * k - deep, Z],
      d: [number, number, number] = [262 - 20 * k, -74 * k - deep, Z + 4],
      f: [number, number, number] = [214 - 34 * k, -34 * k - deep, Z + 6];
    r.add(hose(u, y, z, a, b, 34 * k, 28 * k, 5, 0.1), SINEW);
    r.add(hose(u, y, z, b, c, 25 * k, 17 * k, 5, 0.14), SINEW, 12);
    r.add(hose(u, y, z, c, d, 18 * k, 13 * k, 4, 0.14), SINEW, 9);
    r.add(hose(u, y, z, d, f, 13 * k, 10 * k, 3, 0.1), SINEW, 7);
    r.add(ell(u - b[0], y - b[1], z - Z + 10, 33 * k, 33 * k, 31 * k), BONE, 12);
    r.add(ell(u - c[0], y - c[1], z - Z, 24 * k, 24 * k, 22 * k), BONE, 9);
    r.add(ell(u - d[0], y - d[1], z - Z - 4, 17 * k, 17 * k, 16 * k), BONE, 7);
    /* a long nail, bent upwards */
    const g: [number, number, number] = [f[0] - 36 * k, f[1] + 20, Z + 7];
    r.add(
      smin(
        cone(u, y, z, [f[0] + 6, f[1] - 4, Z + 6], g, 9 * k, 5),
        cone(u, y, z, g, [g[0] - 20, g[1] + 54 * k, Z + 8], 5, 0.8),
        6,
      ),
      TOOTH,
      4,
    );
  }
};
export const HALL: Record<string, Part> = {
  hall: { shape: lid, lo: [-360, -110, -470], hi: [360, 680, 230], cell: 6 },
  ground: { shape: ground, lo: [-720, -260, -860], hi: [840, 90, 640], cell: 9 },
  grasp: { shape: grasp, lo: [-500, -150, -390], hi: [500, 340, 150], cell: 5 },
};

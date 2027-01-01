// The hand that holds the halo up: what he fights on in the first part of the battle with its head (game/colossus/hold). Fine enough to hang on with the camera close.
// A finger comes over the knuckle towards us and down; the point of its nail is the origin, its joint in the hand is JOINT. -z is away from us.
import {
  BONE,
  CABLE,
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
  pow,
  round,
  sin,
  smax,
  type Blend,
  type P,
  type Shape,
} from './kit.ts';
import type { Part } from './mesh.ts';
import { FEET, JOINT } from '../../game/colossus/hold/shape.ts';
const rough = (r: Blend, x: number, y: number, z: number, f: number, a: number) => {
  if (r.d < a * 2 + 0.5) r.d += (fbm(x * f, y * f, z * f) - 0.45) * a;
};
/** A strand through points, round and even. */
const strand = (x: number, y: number, z: number, pts: P[], ra: number, rb = ra) => {
  let d = 1e9;
  for (let i = 0; i + 1 < pts.length; i++) {
    const n = pts.length - 1;
    d = min(d, cone(x, y, z, pts[i], pts[i + 1], ra + ((rb - ra) * i) / n, ra + ((rb - ra) * (i + 1)) / n));
  }
  return d;
};
const B: P = [0, JOINT[0], JOINT[1]];
/** The way the cord takes over the knuckle. */
const OVER: P[] = [
  [0, 96, 17],
  [0, 128, 21],
  [0, 158, 20],
  [0, 180, 10],
  [0, 190, -8],
  [0, 186, -34],
  [0, 172, -72],
  [0, 146, -126],
  [0, 112, -186],
];
const finger: Shape = (x, y, z, r) => {
  const k: P = [0, 158, -6],
    m: P = [0, 156, -92];
  // The piece he climbs: long cords of muscle round the bone, flat enough in front to lie against.
  {
    const u = (y - 46) / 104,
      w = 20 + 3.5 * sin(max(0, min(1, u)) * 3.14) - 2 * u,
      a = atan2(x, z + 2),
      q = pow(pow(abs(x) / w, 2.6) + pow(abs(z + 2) / (w * 0.92), 2.6), 1 / 2.6) - 1,
      cord = abs(sin(a * 4 + y * 0.018 + 0.6 * sin(y * 0.04))),
      fine = abs(sin(a * 13 + y * 0.05));
    r.add(smax(q * w + 3 * (1 - pow(cord, 0.5)) + 0.9 * (1 - fine), abs(y - 97) - 62, 12) * 0.8, SINEW);
    // Old scars for his claws.
    for (let i = 0; i < 4; i++) {
      const sy = 62 + i * 23,
        sx = (i % 2 ? 1 : -1) * 5,
        t = 0.35 * (i % 2 ? 1 : -1),
        X = (x - sx) * cos(t) + (y - sy) * sin(t),
        Y = (y - sy) * cos(t) - (x - sx) * sin(t);
      r.cut(ell(X, Y - 0.02 * X * X, z - 18, 10, 2.1, 5), 3);
    }
  }
  // Over the knuckle and back to the hand.
  r.add(ell(x - k[0], y - k[1], z - k[2], 25, 25, 27), BONE, 12);
  for (const s of [-1, 1]) {
    r.add(cone(x, y, z, [s * 17, 164, -10], [s * 35, 184 + 6 * s, -20], 8, 0.8), BONE, 7);
    r.add(cone(x, y, z, [s * 19, 150, -2], [s * 33, 152, 4], 6, 0.8), BONE, 5);
  }
  r.add(muscle(x, y, z, k, m, 21, 24, 24, 9), SINEW, 14);
  r.add(ell(x - m[0], y - m[1], z - m[2], 27, 26, 27), BONE, 14);
  r.add(cone(x, y, z, [m[0], m[1] + 14, m[2]], [6, 214, -112], 9, 0.8), BONE, 8);
  r.add(muscle(x, y, z, m, B, 25, 30, 32, 9), SINEW, 16);
  // The groove the cord runs in.
  r.cut(strand(x, y, z - 1, OVER.slice(1), 6.5), 5);
  // Nail: as long as he is tall, worn and split, dug into the bone.
  {
    const u = max(0, min(1, y / 62)),
      w = 1.5 + 17 * pow(u, 0.72),
      c = -5 * sin(u * 3.14),
      q = hypot(x * (1 - 0.1 * u), (z - c) * 1.1) - w + 0.9 * abs(sin(atan2(x, z - c) * 6 + y * 0.03)) * u;
    r.add(smax(q * 0.72, abs(y - 20) - 42, 3), TOOTH, 3);
    r.cut(max(abs(x - 3 - 2.5 * sin(y * 0.11)) - 0.8, 7 - (z - c), 26 - y), 1.2);
  }
  // The flesh has shrunk back from the nail in tatters.
  for (let i = 0; i < 9; i++) {
    const a = i * 0.698,
      s = sin(a),
      c = cos(a),
      l = 13 + 9 * h1(i + 3);
    r.add(cone(x, y, z, [s * 18, 62, c * 17 - 2], [s * 17.5, 60 - l, c * 16.5 - 4], 4.2, 0.7), SINEW, 4);
  }
  rough(r, x, y, z, 0.085, 2.6);
};
/** The collar that grows round the cord in front: two plates that lock over each other. side: which of them. */
const collar =
  (side: number): Shape =>
  (x, y, z, r) => {
    const X = x * side,
      a = atan2(X, z + 4),
      rr = hypot(X, z + 4),
      top = 170 + 7 * sin(a * 5 + side) - 5 * a,
      low = 130 - 6 * abs(sin(a * 4 + 1)) + 5 * a,
      // it stands off the finger, thickest in front
      q = abs(rr - 29 - 2.4 * sin((y - 128) * 0.11) + 2 * a) - 4.4;
    r.add(smax(smax(q, max(y - top, low - y), 4), max(-a - 0.14, a - 1.75) * 24, 5) * 0.8, BONE);
    // ribs of growth and the lock
    r.d += 1.1 * abs(sin(y * 0.3 + a * 2)) - 0.4;
    r.add(cone(x, y, z, [side * 5, 148, 28], [-side * 8, 143 + 4 * side, 33], 5.5, 2), BONE, 4);
    r.add(cone(x, y, z, [side * 22, 160, 14], [side * 37, 174, 20], 6, 0.8), BONE, 6);
    r.add(cone(x, y, z, [side * 25, 138, 8], [side * 40, 130, 14], 5.5, 0.8), BONE, 6);
    if (r.d < 4) r.d += (fbm(x * 0.14, y * 0.14, z * 0.14 + side) - 0.45) * 1.8;
  };
/** The cord itself, three strands wound round each other. */
const cord: Shape = (x, y, z, r) => {
  for (let i = 0; i < 3; i++) {
    const w = (u: number) => u * 0.9 + i * 2.094,
      pts = OVER.map(([a, b, c], n): P => [a + 2.6 * cos(w(n)), b + 1.4 * sin(w(n)), c + 2.2 * sin(w(n))]);
    r.add(strand(x, y, z, pts, 3.3, 4.2), SINEW, 1.6);
  }
  // knots where it has been strained before
  for (const [cy, cz, k] of [
    [118, 20, 6.4],
    [184, 4, 7],
  ] as const)
    r.add(ell(x, y - cy, z - cz, k, k * 1.25, k * 0.9), SINEW, 4);
  rough(r, x, y, z, 0.2, 1.2);
};
/** What is left where a finger was: split flesh round a hollow that burns. Its middle is the joint. */
const stump: Shape = (x, y, z, r) => {
  const a = atan2(x, y),
    d = hypot(x, y * 0.95);
  r.add(smax(hypot(d - 23 - 3 * sin(a * 3), (z - 6) * 0.7) - 9 - 2 * sin(a * 9), -z - 20, 6) * 0.75, SINEW);
  for (let i = 0; i < 11; i++) {
    const b = i * 0.571 + 0.2 * h1(i),
      l = 14 + 20 * h1(i + 7);
    r.add(
      cone(x, y, z, [sin(b) * 26, cos(b) * 26, 6], [sin(b) * (30 + l * 0.5), cos(b) * (30 + l * 0.4), 8 + l], 7, 0.9),
      SINEW,
      7,
    );
  }
  r.add(cone(x, y, z, [3, -2, -8], [5, 3, 24], 10, 7.5), BONE, 3);
  r.cut(ell(x - 5, y - 3, z - 27, 4.5, 4.5, 9), 2);
  r.add(max(d - 24, abs(z + 3) - 4), FIRE);
  rough(r, x, y, z, 0.12, 2.2);
};
/** The back of the hand behind the halo, from the joints down to the wrist. 0,0 is the same place as the middle of the halo's edge. */
const palm: Shape = (x, y, z, r) => {
  const [jy, jz] = JOINT,
    wrist: P = [20, -330, -330];
  r.add(
    smax(ell(x, y + 70, z - jz + 40, 196, 176, 78) * 0.8, abs(x) - 190 - 0.1 * y, 30),
    SINEW,
  );
  FEET.forEach((f, i) => {
    const j: P = [f, jy, jz];
    r.add(ell(x - f, y - jy + 4, z - jz, 40, 38, 40), BONE, 20);
    r.add(muscle(x, y, z, j, [f * 0.62 + 6, -110, jz - 34], 34, 40, 34, 9), SINEW, 26);
    // the cords of the back of the hand, drawn together towards the wrist
    r.add(
      strand(
        x,
        y,
        z,
        [
          [f, jy + 34, jz + 16],
          [f * 0.94, jy - 20, jz + 42],
          [f * 0.72 + 4, -60, jz + 34],
          [f * 0.34 + 12, -210, jz - 10],
        ],
        8,
        10,
      ),
      CABLE,
      9,
    );
    for (let n = 0; n < 3; n++) {
      const py = jy - 50 - n * 52,
        k = 1 - n * 0.16,
        px = f * (0.9 - n * 0.1);
      r.add(cone(x, y, z, [px, py, jz + 30], [px + 6 * (i - 1.5), py + 16, jz + 30 + 34 * k], 15 * k, 1.5), BONE, 12);
    }
    if (i < 3) r.add(ell(x - f - 47, y - jy + 34, z - jz, 40, 14, 20), SINEW, 16);
  });
  r.add(muscle(x, y, z, [6, -190, jz - 40], wrist, 120, 104, 96, 15), SINEW, 50);
  r.add(muscle(x, y, z, wrist, [120, -900, -470], 100, 150, 150, 16), SINEW, 40);
  r.add(ell(x - wrist[0], y - wrist[1], z - wrist[2], 116, 84, 100), BONE, 40);
  for (let i = 0; i < 6; i++) {
    const t = i / 5;
    r.add(
      cone(
        x,
        y,
        z,
        [wrist[0] + 100 * t, wrist[1] - 90 - 400 * t, wrist[2] + 96 - 90 * t],
        [wrist[0] + 84 * t, wrist[1] - 30 - 400 * t, wrist[2] + 180 - 80 * t],
        26,
        2,
      ),
      BONE,
      20,
    );
  }
  // The thumb, round under the halo.
  {
    const a: P = [176, -60, jz - 10],
      b: P = [232, -100, -120],
      c: P = [214, -92, -30],
      e: P = [176, -62, 8];
    r.add(muscle(x, y, z, a, b, 54, 46, 38, 9), SINEW, 30);
    r.add(muscle(x, y, z, b, c, 36, 34, 27, 8), SINEW, 16);
    r.add(ell(x - b[0], y - b[1], z - b[2], 42, 40, 40), BONE, 16);
    r.add(ell(x - c[0], y - c[1], z - c[2], 30, 28, 29), BONE, 12);
    r.add(cone(x, y, z, c, e, 20, 3), TOOTH, 6);
  }
  rough(r, x, y, z, 0.04, 6);
  void round;
};
export const HOLD: Record<string, Part> = {
  finger: { shape: finger, lo: [-46, -26, -240], hi: [46, 222, 36], cell: 2.5 },
  'collar-l': { shape: collar(-1), lo: [-50, 112, -24], hi: [18, 190, 48], cell: 1.7 },
  'collar-r': { shape: collar(1), lo: [-18, 112, -24], hi: [50, 190, 48], cell: 1.7 },
  cord: { shape: cord, lo: [-14, 86, -196], hi: [14, 204, 32], cell: 1.6 },
  stump: { shape: stump, lo: [-60, -60, -30], hi: [60, 60, 50], cell: 2.6 },
  back: { shape: palm, lo: [-260, -920, -640], hi: [300, 160, 60], cell: 8.5 },
};

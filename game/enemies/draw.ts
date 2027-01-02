// How the Saint's children move. Reads their rules, never changes them. x is already shifted to the stage.
import type { Piece } from '../../engine/renderer/Renderer';
import type { Limbs, V } from '../player/Limbs';
import type { Foe } from './Brood';
import { ease } from '../combat';
import { LEVELS, type Level } from '../combat';
import { BEARER, MATRON, reared, size } from './Brood';
const { sin, cos, PI, hypot, atan2, max, min, abs } = Math;
type Put = (
  piece: string,
  x: number,
  y: number,
  angle: number,
  z: number,
  mirror?: number,
  scale?: number,
  flail?: number,
  quick?: Piece['quick'],
  hot?: number,
) => void;
/** How near a creature is to its blow, 0 to 1. Until then it is pale and lit by nothing of its own: only this heats its edge and the lamp it carries. */
export const heat = (f: Foe) =>
  f.mode === 'coil' ||
  f.mode === 'lock' ||
  f.mode === 'open' ||
  f.mode === 'tear' ||
  f.mode === 'rear' ||
  f.mode === 'spew' ||
  f.mode === 'lean'
    ? ease(f.t / 0.3)
    : f.mode === 'dive' || f.mode === 'leap' || f.mode === 'spit' || f.mode === 'swoop' || f.mode === 'far'
      ? 1
      : 0;
/** How keen a calm one is. */
const CALM = 0.8;
/** keen: see Piece. */
export const putter =
  (out: Piece[], keen = 0): Put =>
  (piece, x, y, angle, z, mirror = 1, scale = 15, flail = 0, quick, hot = 1) => {
    out.push({ piece, x, y, angle, z, mirror, scale, flail, keen: quick ? 0.4 * keen : keen * hot, quick });
  };
/** Two bones from a joint to a palm. bend picks which way the elbow goes. */
export function arm(
  put: Put,
  x: number,
  y: number,
  tx: number,
  ty: number,
  S: number,
  bend: number,
  z: number,
  names = ['thigh', 'claw'],
) {
  const L1 = 1.6 * S,
    L2 = 1.5 * S,
    D = min(hypot(tx - x, ty - y), L1 + L2 - 0.2),
    a = Math.acos(max(-1, min(1, (L1 * L1 + D * D - L2 * L2) / (2 * L1 * D || 1)))),
    u = atan2(ty - y, tx - x) + a * bend,
    ex = x + cos(u) * L1,
    ey = y + sin(u) * L1;
  put(names[0], x, y, u + PI / 2, z, -bend, S);
  put(names[1], ex, ey, atan2(ty - ey, tx - ex) + PI / 2, z + 3, -bend, S);
}
/** How large the Saint's children are, against how they were first carved. The rules in Brood.ts know the same number. */
export function drawFoe(f: Foe, ox: number, G: number, t: number, level: Level, place: Put, limb: Limbs) {
  const hot = CALM + (1 - CALM) * heat(f),
    X0 = f.x + ox,
    Y0 = G + f.y,
    K = size(f.kind),
    put: Put = (piece, x, y, a, z, m, s = 15, fl, q) =>
      place(piece, X0 + (x - X0) * K, Y0 + (y - Y0) * K, a, z, m, s * K, fl, q, hot),
    at = (v: V): V => [X0 + (v[0] - X0) * K, Y0 + (v[1] - Y0) * K, v[2]],
    limbs = {
      part: (a: V, ra: number, b: V, rb: number, mat: number, rings = 0, glow = 0) =>
        limb.part(at(a), ra * K, at(b), rb * K, mat, rings, glow),
    };
  const x = f.x + ox,
    y = G + f.y,
    d = f.dir,
    W = LEVELS[level].warn,
    hurt = f.pain * sin(t * 70) * 1.6;
  if (f.kind === 'husk') {
    const air = !f.ground,
      coil = f.mode === 'coil' ? ease(f.t / (0.34 * W)) : 0,
      ph = (f.x * d) / (9.5 * K),
      bob = air ? 0 : abs(sin(ph)) * 2.2,
      bx = x + hurt - d * coil * 5,
      by = y + 23 + bob - coil * 9,
      tilt = air ? max(-0.5, min(0.6, f.vy / 420)) : coil * 0.22 + sin(ph) * 0.07;
    // Four arms where legs should be. The far pair is a little behind.
    for (const [k, off, z] of [
      [0, 9, 30],
      [1, -8, 30],
      [2, 11, 47],
      [3, -6, 47],
    ]) {
      const q = ph + [0, PI * 0.9, PI, PI * 1.9][k],
        hx = bx + d * ((off > 0 ? off : off - 2) * cos(tilt)),
        hy = by + (off > 0 ? 1 : 3) + off * sin(tilt),
        fx = air ? hx + d * (off > 0 ? 9 : -10) : x + d * (off + sin(q) * 9),
        fy = air ? y + (off > 0 ? 8 : 3) + 2 : y + 2 + max(0, cos(q)) * 6;
      arm(put, hx, hy, fx, fy, 5.5, (off > 0 ? 1 : -1) * d, z);
    }
    put('husk', bx, by, tilt * d, 38, d, 15);
  } else if (f.kind === 'moth') {
    const near = 1 - 0.72 * f.depth,
      S = 14 * near,
      z = 44 - f.depth * 330,
      dive = f.mode === 'dive',
      lock = f.mode === 'lock' ? ease(f.t / 0.3) : 0,
      /* one that spits hangs upright under wide, slow wings */
      hang = f.mode === 'hover' ? 0.55 : f.mode === 'spew' ? 0.55 + 0.5 * ease(f.t / 0.3) : 0,
      flap = hang
        ? sin(t * 6.5 + f.id) * 0.34 + 0.42
        : dive
          ? -0.75
          : sin(t * (f.mode === 'lock' ? 26 : 13) + f.id) * 0.62 + 0.15 + lock * 0.4,
      tilt = dive ? atan2(f.vy, abs(f.vx)) : hang + lock * -0.3 + sin(t * 3 + f.id) * 0.12,
      X = x + hurt;
    put('wing', X - d * 2, y + 3 * near, flap, z - 6, 1, S * 1.35);
    put('wing', X - d * 2, y + 3 * near, -flap, z - 6, -1, S * 1.35);
    put('moth', X, y, tilt * d, z + 2, d, S * 1.1);
  } else if (f.kind === 'throat') {
    const open = f.mode === 'shut' ? 1 - ease(f.t / 0.25) : f.mode === 'open' ? ease(f.t / 0.3) : 1,
      gulp = f.mode === 'open' ? sin(t * 30) * 0.04 : sin(t * 2.1 + f.id) * 0.03,
      S = 25 * (1 + gulp),
      X = x + hurt,
      kick = f.mode === 'spit' ? 2.5 : 0,
      swing = sin(t * 1.3 + f.id) * 0.06 * (1 - open);
    put('stalk', X, y - 1 - kick, 0, 34, d, S, 0);
    for (const s of [1, -1])
      put(
        'petal',
        X + s * (5 + open * 3),
        y + 26 * (1 + gulp) - kick,
        swing - s * (open * 1.05 - 0.16),
        s > 0 ? 40 : 38,
        s,
        21,
      );
    if (open > 0.3) {
      limbs.part([X, y + 27, 52], 4.2 * open, [X, y + 31, 52], 3 * open, 4, 0, 1);
      for (const s of [-1, 0, 1])
        limbs.part(
          [X + s * 4, y + 26, 50],
          1.1,
          [X + s * 5 + sin(t * 9 + s * 2) * 3, y + 30 + 13 * open, 50],
          0.2,
          4,
          3,
          0.2,
        );
    }
  } else if (f.kind === 'bearer') {
    // A husk that learned to stand. Its jaws point up and hold the coal like a bowl.
    const W2 = BEARER.lean * W,
      back = f.mode === 'lean' ? ease(f.t / (W2 * 0.7)) : 0,
      whip = f.mode === 'spent' ? 1 - ease(f.t / 0.45) : 0,
      ph = (f.x * d) / (7 * K),
      go = f.vx ? 1 : 0,
      rock = go * sin(ph) * 0.09 + sin(t * 2.2 + f.id) * 0.03,
      lean = 1.32 + rock + back * 0.42 - whip * 0.75,
      X = x + hurt - d * (back * 4 - whip * 5),
      by = y + 30 + go * abs(cos(ph)) * 1.6 - back * 3;
    for (const [q, z] of [
      [0, 30],
      [PI, 46],
    ]) {
      const s = q ? 1 : -1;
      arm(
        put,
        X + d * s * 2,
        by - 5,
        x + d * (s * 5 + go * sin(ph + q) * 6),
        y + 2 + go * max(0, cos(ph + q)) * 4,
        7.6,
        d,
        z,
      );
    }
    // Its arms hang, and grab its own knees when it leans back.
    for (const s of [-1, 1])
      arm(
        put,
        X + d * 3 * s,
        by + 8,
        X + d * (7 + 3 * s + whip * 9 - back * 3),
        y + 17 + 2 * sin(t * 3 + s) + whip * 12,
        4.9,
        -d,
        s > 0 ? 48 : 28,
      );
    put('husk', X, by, lean * d, 38, d, 17);
  } else if (f.kind === 'matron') {
    // All hands and ribs, and the womb they guard hangs between them: wet, brown and knotted, the one soft thing on her.
    const up = reared(f, level),
      fell = f.mode === 'spent' ? 1 - ease((f.t - 0.35) / 0.5) : 0,
      squat = f.mode === 'bear' ? ease(f.t / (MATRON.bear * W)) : 0,
      ph = (f.x * d) / 15,
      go = f.vx ? 1 : 0,
      rock = sin(t * 1.7 + f.id) * 0.03 + go * sin(ph) * 0.05,
      X = x + hurt - d * up * 9 + d * fell * 5,
      by = y + 45 + sin(t * 1.7 + f.id) * 1.2 + go * abs(cos(ph)) * 1.5 + up * 15 - fell * 10 - squat * 8;
    for (const [k, off, z] of [
      [0, 15, 26],
      [1, -19, 27],
      [2, 21, 48],
      [3, -13, 49],
    ]) {
      const q = ph + [0, PI * 0.9, PI, PI * 1.9][k],
        front = off > 0,
        lift = front ? up : 0,
        hx = X + d * off * 0.62,
        hy = by - 4 + (front ? up * 10 : -up * 4),
        fx =
          x +
          d *
            (off * 1.35 +
              go * sin(q) * 8 +
              lift * 16 +
              (front ? fell * (MATRON.reach / K - off * 1.35 + (k ? 5 : -5)) : 0)),
        fy = y + 4 + go * max(0, cos(q)) * 6 + lift * (66 + (k ? 6 : 0));
      arm(put, hx, hy, fx, fy, 12.6, (front ? 1 : -1) * d, z);
    }
    const womb = 18 * (1 + sin(t * 2.3 + f.id) * 0.025 + squat * 0.1 * (1 + 0.5 * sin(t * 30))),
      wy = y + (MATRON.womb + MATRON.up * up) / K;
    put('cocoon', x - d * 3.6 + hurt, wy + womb * 0.95, sin(t * 1.3) * 0.05 + d * up * 0.16, 40, 1, womb, 0, [
      0,
      -1,
      4.2,
      0.72 + 0.1 * up,
    ]);
    put('hulk', X, by, (up * 0.62 - fell * 0.2 + rock - 0.06) * d, 38, d, 23);
  } else {
    const tear = f.mode === 'tear' ? f.t / (0.6 * W) : 0,
      a = sin(t * 1.1 + f.id) * 0.07 + sin(t * 47) * 0.09 * tear,
      S = 20 * (1 + tear * 0.16 + sin(t * 2.6 + f.id) * 0.02),
      top = y + (226 - y) / K;
    const X = x + hurt;
    limbs.part([X - sin(a) * (top - y), top, 24], 1.5, [X, y + 5, 26], 1.2, 1, 9);
    put('cocoon', X, y, a, 34, 1, S);
  }
}

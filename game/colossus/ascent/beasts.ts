// How the climbers and the flyers of the ascent move. Reads their rules (Vermin.ts), never changes them. The climbers are carved for this wall (carvings.ts), the flyer is the first act's moth.
import type { Piece } from '../../../engine/renderer/Renderer';
import { LEVELS, ease, type Level } from '../../combat';
import { SMALL, hatch, type Foe } from '../../enemies/Brood';
import { drawFoe, putter } from '../../enemies/draw';
import type { Limbs } from '../../player/Limbs';
import { ROUND } from './shape';
import { FLYER, KINDS, type Climber, type Flyer } from './Vermin';
const { sin, cos, max, min, hypot, PI } = Math;
type Put = ReturnType<typeof putter>;
/** Keeps its own dark colours with a black line around it; `heat`, 0..1, turns what strikes red like iron in a fire. */
const own = (heat: number): [number, number] => {
  const q = 0.3 + 0.6 * heat;
  return [-1000 * q, 1000 * (1 - q)];
};
/** A piece laid along a line: it is as long as the line, and side -1 turns it over. `tip` is where its far end was carved. */
function lay(put: Put, name: string, a: number[], b: number[], side: number, z: number, tip = [1, 0]) {
  const u = Math.atan2(b[1] - a[1], b[0] - a[0]) - side * Math.atan2(tip[1], tip[0]);
  put(name, a[0], a[1], side < 0 ? u + PI : u, z, side, hypot(b[0] - a[0], b[1] - a[1]) / hypot(tip[0], tip[1]));
}
/** Where the joint is between a hip and a foot. */
function joint(a: number[], b: number[], l1: number, l2: number, side: number) {
  const D = min(hypot(b[0] - a[0], b[1] - a[1]), l1 + l2 - 0.05),
    c = Math.acos(max(-1, min(1, (l1 * l1 + D * D - l2 * l2) / (2 * l1 * D || 1)))),
    u = Math.atan2(b[1] - a[1], b[0] - a[0]) + c * side;
  return [a[0] + cos(u) * l1, a[1] + sin(u) * l1];
}
/** A foot holds still in the skin while the body goes over it, then is lifted quickly ahead. From -1 (behind) to 1. */
function stride(q: number) {
  const f = (((q / (2 * PI)) % 1) + 1) % 1;
  return f < 0.68 ? 1 - (2 * f) / 0.68 : -cos(((f - 0.68) / 0.32) * PI);
}
/** What it hurts with. */
const STRIKES = new Set(['reaperblade', 'spinehead', 'hangedhead', 'hangedlower']);
const BLADE = [0.98, -0.54];
/** In the coordinates of the wall. */
export function drawClimber(c: Climber, t: number, level: Level, out: Piece[]) {
  const u = [cos(c.a), sin(c.a)],
    K = KINDS[c.look],
    long = K.coil * LEVELS[level].warn,
    coil = c.mode === 'coil' ? ease(c.t / (long * 0.6)) : 0,
    leap = c.mode === 'leap' ? 1 - ease((c.t - K.fly + 0.12) / 0.12) : 0,
    off = c.mode === 'off' ? 1 : 0,
    tremble = coil * sin(t * 62) * 0.5 + c.pain * sin(t * 80) * 1.4,
    at = (along: number, side: number) => [
      c.x + u[0] * along - u[1] * (side + tremble),
      c.y + u[1] * along + u[0] * (side + tremble),
    ],
    hot = max(coil, leap),
    put: Put = (piece, x, y, angle, z, mirror = 1, scale = 1) => {
      out.push({
        piece,
        x,
        y,
        angle,
        /* over a rock it is nearer to us than the rock is, and behind one it lies close to the skin, which bends away from us */
        z:
          z +
          84 * c.high -
          (c.den === undefined ? 0 : (1 - c.high) * (20 + ROUND - Math.sqrt(ROUND * ROUND - c.x * c.x))),
        mirror,
        scale: scale * (1 + 0.1 * c.high),
        flail: 0,
        keen: 1 - off,
        lip: own(STRIKES.has(piece) && z !== 31 ? hot : 0),
      });
    },
    gait = c.gait * 2.4,
    kind = c.look;
  if (kind === 'spine') {
    const way = c.gait * 9,
      wide = (3.2 - 3 * leap + 1.2 * coil) * (1 - 0.4 * off) + off * 2 * sin(t * 18),
      gap = 4.1 - 0.5 * coil + 0.9 * leap,
      /* Every joint hangs on the one before it, so the back bends and is never torn apart. */
      spine = [[7 - 4 * coil, 0]];
    for (let i = 1; i < 8; i++) {
      const lean = wide * 0.24 * cos((way - i * 4.1) * 0.19) * min(1, 0.4 + i * 0.3);
      spine.push([spine[i - 1][0] - gap * cos(lean), spine[i - 1][1] - gap * sin(lean)]);
    }
    const spot = (i: number) => (i < 0 ? at(spine[0][0] + 4, spine[0][1]) : at(spine[i][0], spine[i][1]));
    for (let i = 7; i >= 0; i--) {
      const a = spot(i),
        b = spot(i - 1),
        turn = Math.atan2(b[1] - a[1], b[0] - a[0]),
        row = sin(gait * 1.3 - i * 1.25) * 0.34 - 0.2 * leap,
        S = i ? 7 - 0.5 * i : 6.3;
      if (!i) put('spinehead', a[0], a[1], turn, 42, 1, S);
      else if (i === 7) put('spinetail', a[0], a[1], turn, 34, 1, 5.5);
      else put('spinelink', a[0], a[1], turn + row * 0.5, 34 + (8 - i) * 0.6, 1, S);
    }
    return;
  }
  /* Its blades are fast in the skin where it landed, and it tugs. */
  const fast = c.mode === 'rest' && kind === 'reaper' ? min(1, c.t / 0.08, max(0, 1 - (c.t - K.rest * 0.55) / 0.2)) : 0,
    tug = fast * max(0, sin(c.t * 19)) * 3.2,
    back = -4 * coil + 3 * leap - tug,
    yaw = c.a + (c.mode === 'climb' ? sin(gait) * 0.13 : 0) + off * 0.3 * sin(t * 21);
  if (kind === 'hanged') {
    for (const [k, along, side] of [
      [0, 6.2, 1],
      [1, 6.2, -1],
      [2, -6.4, -1],
      [3, -6.4, 1],
    ]) {
      const front = along > 0,
        step = c.mode === 'climb' ? stride(gait + [0, PI, 0.5, PI + 0.5][k]) * 5 : 0,
        hip = at(along + back, side * (front ? 4 : 1.2)),
        foot = front
          ? at(15 + step - coil * 11 + leap * 7, side * (10 + 5 * coil - 3 * leap))
          : at(-13 + step - coil * 3.5 - leap * 2, side * (10.5 - 4 * coil - 3 * leap)),
        bow = side * (front ? -1 : 1) * -1,
        knee = joint(hip, foot, 8.8, 9.6, bow);
      lay(put, 'hangedupper', hip, knee, 1, 32);
      lay(put, 'hangedlower', knee, foot, -bow, front ? 33 : 31);
    }
    const [x, y] = at(back, 0),
      [hx, hy] = at(back + 8.2, 0);
    put('hanged', x, y, yaw, 38, 1, 10);
    put('hangedhead', hx, hy, yaw + 0.25 * sin(t * 3 + c.id) * (1 - coil), 42, 1, 7.8);
    return;
  }
  for (const side of [1, -1]) {
    const q = gait * 0.8 + (side > 0 ? 0 : PI),
      step = c.mode === 'climb' ? stride(q) * 5.5 : 0,
      hip = at(4 + back, side * 2.4),
      ahead = max(leap, fast),
      foot = at(15 + step - 9 * coil + 7 * ahead, side * (5.5 + 5 * coil - 3.5 * ahead)),
      elbow = joint(hip, foot, 7.4, 11.5, side);
    lay(put, 'reaperthigh', hip, elbow, side, 40);
    lay(put, 'reaperblade', elbow, foot, side, 44, BLADE);
    for (const i of [0, 1]) {
      const s = c.mode === 'climb' ? stride(gait * 1.25 + i * PI + (side > 0 ? 0 : PI)) * 2.6 : 0,
        h = at(-i * 3.6 + 0.6 + back, side * 2);
      lay(put, 'reaperleg', h, at(-i * 7 + s - 1 - 4 * leap, side * (12.5 - 1.5 * i - 4 * leap)), -side, 32);
    }
  }
  const [x, y] = at(back, 0);
  put('reaper', x, y, yaw, 38, 1, 9);
}
export function drawFlyer(f: Flyer, t: number, level: Level, out: Piece[], limbs: Limbs, wall: number) {
  const swell = f.mode === 'swell' ? ease(f.t / (FLYER.aim * LEVELS[level].warn * 0.8)) : 0,
    foe: Foe = {
      ...hatch(f.id, { kind: 'moth', x: f.x + wall, y: f.y }, 1e4),
      mode: swell ? 'lock' : 'drift',
      t: f.t,
      pain: f.pain,
      dir: 1,
    };
  drawFoe(foe, 0, 0, t, level, putter(out, 1), limbs);
  return { swell, mouth: [f.x + 9 * SMALL, f.y - 1] as [number, number] };
}

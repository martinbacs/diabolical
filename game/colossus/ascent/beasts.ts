// How the climbers and the flyers of the ascent move. Reads their rules (Vermin.ts), never changes them. The pieces are the first act's own carvings: the husk, seen from behind as it clings to the wall with all four hands, and the moth.
import type { Piece } from '../../../engine/renderer/Renderer';
import { LEVELS, ease, type Level } from '../../combat';
import { SMALL, hatch, type Foe } from '../../enemies/Brood';
import { arm, drawFoe, putter } from '../../enemies/draw';
import type { Limbs } from '../../player/Limbs';
import { CLIMBER, FLYER, type Climber, type Flyer } from './Vermin';
const { sin, cos, max } = Math;
/** In the coordinates of the wall. */
export function drawClimber(c: Climber, t: number, level: Level, out: Piece[]) {
  const put = putter(out, c.mode === 'off' ? 0 : 1),
    K = 0.92,
    u = [cos(c.a), sin(c.a)],
    n = [-u[1], u[0]],
    long = CLIMBER.coil * LEVELS[level].warn,
    coil = c.mode === 'coil' ? ease(c.t / (long * 0.6)) : 0,
    leap = c.mode === 'leap' ? 1 - ease((c.t - CLIMBER.fly + 0.12) / 0.12) : 0,
    off = c.mode === 'off' ? 1 : 0,
    tremble = coil * sin(t * 62) * 0.7 + c.pain * sin(t * 80) * 1.6,
    sway = (c.mode === 'climb' ? sin(c.gait) * 0.16 : 0) + off * 0.3 * sin(t * 21),
    at = (along: number, side: number): [number, number] => [
      c.x + (u[0] * along + n[0] * (side + tremble)) * K,
      c.y + (u[1] * along + n[1] * (side + tremble)) * K,
    ],
    back = -6 * coil + 3 * leap;
  /* Two hands ahead and two behind. Those that hold stay where they are in the skin while the body goes over them. */
  for (const [k, along, side] of [
    [0, 9, 1],
    [1, 9, -1],
    [2, -9, -1],
    [3, -9, 1],
  ]) {
    const q = c.gait + [0, Math.PI, 0.4, Math.PI + 0.4][k],
      step = c.mode === 'climb' ? cos(q) * 6.5 : 0,
      lift = c.mode === 'climb' ? max(0, sin(q)) * 3 : 0,
      front = along > 0,
      [hx, hy] = at(along * 0.72 + back, side * 3.5),
      reach = front ? 15 - 7 * coil + 8 * leap : -13 - 3 * coil - 9 * leap,
      wide = 13.5 - lift + 3 * coil - 7.5 * leap + off * 3 * sin(t * 30 + k * 2),
      [fx, fy] = at(reach + step, side * wide);
    arm(put, hx, hy, fx, fy, 5.1 * K, (front ? 1 : -1) * side, 31);
  }
  const [x, y] = at(back + 1, 0),
    right = cos(c.a) >= 0 ? 1 : -1;
  /* The carving faces right; on its way to the left it is turned over, so that its back stays its back. */
  put('husk', x, y, c.a + sway + (right < 0 ? Math.PI : 0), 38, right, 15 * K);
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

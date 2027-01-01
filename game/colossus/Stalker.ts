// A lean goat demon that hunts on foot, with its rules, its movements and its sculptures (assets/colossus/d-*.bin). Out of work: it climbed out of the giant's eye until the user found that it made no sense there, and liked it enough to save it for another encounter.
// To use it: loose() where it comes from, hunt() each step, begin a leap or a rake with order(), Stalker draws it on the halo (give stand() another road elsewhere). SOUNDS names its sounds in the game's mix.
import type { Mesh } from '../../engine/renderer/Deep';
import { clamp, type Level, type Target } from '../combat';
import * as Giant from './giant';
import { add, onHalo, type V3 } from './space';
const { sin, cos, atan2, acos, hypot, min, max, abs, exp } = Math;
type P = [number, number];
const turn = ([x, y]: P, a: number): P => [x * cos(a) - y * sin(a), x * sin(a) + y * cos(a)];
/** A sculpture upright on the halo. a: how far it is turned in his plane; dir -1: mirrored. */
export function stand(s: number, y: number, z: number, a: number, dir: number, k: number, x = 0): number[] {
  const q = onHalo(s),
    mix = (p: number, r: number): V3 => [q.t[0] * p + q.u[0] * r, q.t[1] * p + q.u[1] * r, q.t[2] * p + q.u[2] * r];
  return Giant.place(
    add(add(add(q.p, q.t, x), q.u, y), q.n, z),
    mix(dir * cos(a), sin(a)),
    mix(-dir * sin(a), cos(a)),
    q.n,
    [k, k, k],
  );
}

/** The demon. walk: units a second when it only circles him. fly: seconds in the air. high: of the leap. land: how far beside it the landing hurts. run: how fast it rakes along the ground. rest: seconds it stands there spent, and shots do more. */
export const DEMON = {
  walk: 62,
  near: 74,
  far: 128,
  fly: 0.62,
  high: 92,
  land: 24,
  run: { normal: 300, hard: 325, nightmare: 345 } as Record<Level, number>,
  past: 105,
  low: 27,
  rest: 0.97,
  harm: 2,
  r: 13,
  tall: 56,
};
/** Seconds of build-up. */
export const ORDER = { leap: 0.7, rake: 0.65 };
export const SOUNDS: Record<string, string> = {
  warnLeap: 'demonSnarl',
  warnRake: 'demonSnarl',
  leap: 'demonSnarl',
  rake: 'demonRake',
  demonLand: 'demonLand',
  demonDie: 'demonDie',
};
export interface Demon {
  x: number;
  y: number;
  dir: number;
  mode: 'climb' | 'walk' | 'crouch' | 'leap' | 'run' | 'rest' | 'dead';
  t: number;
  from: number;
  to: number;
  hurt: number;
  /** What it is about, and how long it has been. */
  does: {
    kind: 'leap' | 'rake';
    t: number;
    warn: number;
    n: number;
    times: number;
    hit: boolean;
    x: number;
    dir: number;
  } | null;
}
/** It climbs down from a wall on one side. edge: where the ground ends. */
export const loose = (side: number, edge: number): Demon => ({
  x: side * edge,
  y: 120,
  dir: -side,
  mode: 'climb',
  t: 0,
  from: side * (edge + 30),
  to: side * edge * 0.66,
  hurt: 0,
  does: null,
});
/** False while it is busy with something else. */
export function order(d: Demon, kind: 'leap' | 'rake', times = 1, warn = 1): boolean {
  if (d.does || d.mode === 'dead' || d.mode === 'climb') return false;
  d.does = { kind, t: 0, warn: ORDER[kind] * warn, n: 0, times, hit: false, x: 0, dir: 1 };
  return true;
}
const beside = (h: Target, x: number, r: number) => abs(h.x - x) < r + 5;
/** One step of it. say: what is heard and seen. */
export function hunt(
  d: Demon,
  h: Target,
  dt: number,
  level: Level,
  edge: number,
  say: (kind: string, x: number) => void,
) {
  d.hurt = max(0, d.hurt - dt * 6);
  const a = d.does;
  if (d.mode === 'dead') {
    d.t += dt;
    return;
  }
  if (d.mode === 'climb') {
    d.t += dt;
    const k = min(1, d.t / 1.1);
    d.x = d.from + (d.to - d.from) * k;
    d.y = 150 * (1 - k * k);
    d.dir = -Math.sign(d.from);
    if (k >= 1) {
      d.mode = 'walk';
      d.y = 0;
      say('demonLand', d.x);
    }
    return;
  }
  if (!a) {
    if (d.mode === 'rest') {
      if ((d.t += dt) > DEMON.rest) {
        d.mode = 'walk';
        d.t = 0;
      }
      return;
    }
    const q = h.x - d.x,
      far = abs(q),
      v = far > DEMON.far ? 1 : far < DEMON.near ? -0.8 : 0;
    d.dir = Math.sign(q) || d.dir;
    d.t += dt * abs(v);
    d.x = clamp(d.x + d.dir * v * DEMON.walk * dt, -edge, edge);
    return;
  }
  const u = (a.t += dt) - a.warn;
  if (u < 0) {
    if (d.mode !== 'crouch') say(a.kind === 'leap' ? 'warnLeap' : 'warnRake', d.x);
    d.mode = 'crouch';
    d.t = a.t / a.warn;
    d.dir = Math.sign(h.x - d.x) || d.dir;
    return;
  }
  // It gathers itself, and comes down where he was going.
  if (a.kind === 'leap') {
    if (!a.hit) {
      a.hit = true;
      d.mode = 'leap';
      d.from = d.x;
      d.to = clamp(h.x + h.vx * 0.3, -edge, edge);
      d.dir = Math.sign(d.to - d.from) || d.dir;
      say('leap', d.x);
    }
    const k = min(1, u / DEMON.fly);
    d.t = k;
    d.x = d.from + (d.to - d.from) * k;
    d.y = 4 * DEMON.high * k * (1 - k);
    if (k > 0.45 && beside(h, d.x, DEMON.r) && h.y < d.y + DEMON.tall - 12 && h.y + 30 > d.y)
      h.blow(d.x, 'Leaping demon');
    if (k >= 1) {
      d.y = 0;
      say('demonLand', d.x);
      if (beside(h, d.x, DEMON.land) && h.y < 14) h.blow(d.x, 'Leaping demon');
      d.mode = 'rest';
      d.t = 0;
      d.does = null;
    }
    return;
  }
  // Its claws in the ground, it tears along through him, and back again if it was told to.
  if (!a.hit) {
    a.hit = true;
    d.mode = 'run';
    d.t = 0;
    a.dir = d.dir;
    a.x = clamp(h.x + d.dir * DEMON.past, -edge, edge);
    say('rake', d.x);
  }
  d.t += dt;
  d.x += a.dir * DEMON.run[level] * dt;
  if (beside(h, d.x, DEMON.r + 3) && h.y < DEMON.low) h.blow(d.x, 'Raking demon');
  if ((d.x - a.x) * a.dir >= 0 || abs(d.x) >= edge) {
    d.x = clamp(d.x, -edge, edge);
    if (++a.n < a.times) {
      a.hit = false;
      a.t = a.warn - 0.42;
    } else {
      d.mode = 'rest';
      d.t = 0;
      d.does = null;
    }
  }
}
/** Where a shot hurts it, and how much more it does while it is spent. */
export const soft = (d: Demon): [number, number, number, number] | null =>
  d.mode === 'dead' || d.mode === 'climb' ? null : [d.x + d.dir * 3, d.y + 34, 17, d.mode === 'rest' ? DEMON.harm : 1];

/** How the demon holds itself, from the place it stands, forward and up: hip, how far it leans, its head, both hooves and both claws. */
type Pose = [
  hx: number,
  hy: number,
  lean: number,
  head: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
  ex: number,
  ey: number,
];
const SIZE = 1.12,
  THIGH = 15 * SIZE,
  SHIN = 20.6 * SIZE,
  UPPER = 16 * SIZE,
  FORE = 27 * SIZE;
/** The two bones between a joint and what it reaches for. side: which way the middle joint points. */
function bones(from: P, to: P, a: number, b: number, side: number): [number, P, number] {
  const dx = to[0] - from[0],
    dy = from[1] - to[1],
    d = min(max(hypot(dx, dy), abs(a - b) + 0.5), (a + b) * 0.995),
    f = atan2(dx, dy) + side * acos(max(-1, min(1, (a * a + d * d - b * b) / (2 * a * d)))),
    knee: P = [from[0] + a * sin(f), from[1] - a * cos(f)];
  return [f, knee, atan2(to[0] - knee[0], knee[1] - to[1])];
}
interface Bit {
  mesh: string;
  x: number;
  y: number;
  z: number;
  a: number;
}
export class Stalker {
  private pose: Pose = [0, 31, 0.4, 0, 8, 0, -8, 0, 14, 22, 6, 20];
  private last = 0;
  private gait = 0;
  private bits: Bit[] = [];
  step(d: Demon, raking: boolean, t: number, dt: number) {
    this.gait += (d.x - this.last) * d.dir * 0.143;
    this.last = d.x;
    if (d.mode === 'dead') return;
    const g = this.gait,
      k = d.t,
      foot = (p: number, r: number, h: number): P => [r * cos(p), max(0, -h * sin(p))],
      breath = sin(t * 3.1),
      P0 = this.pose;
    let to: Pose;
    if (d.mode === 'crouch')
      to = raking
        ? [-9, 31 - 9 * k, 0.4 + 0.85 * k, 0.5 * k, -2, 0, -17, 0, 29 + sin(t * 60) * k, 2, 22 - sin(t * 60) * k, 2]
        : [-5 * k, 31 - 13 * k, 0.4 + 0.5 * k, 0.35 * k, 9, 0, -9, 0, 14 - 32 * k, 22 + 12 * k, 6 - 24 * k, 20 + 8 * k];
    else if (d.mode === 'leap' || d.mode === 'climb') {
      const up = d.mode === 'climb' || k < 0.5;
      to = up ? [0, 30, 0.55, 0.3, -6, 6, -15, 12, 24, 66, 14, 70] : [0, 30, 0.8, 0, 6, 4, -8, 8, 28, 8, 20, 4];
    } else if (d.mode === 'run') {
      const [a, b] = foot(g * 1.1, 15, 12),
        [c, e] = foot(g * 1.1 + 3.6, 15, 12);
      to = [-7, 22 + 2.5 * sin(g * 2.2), 1.2, 0.75, a - 6, b, c - 6, e, 31, 1, 24, 1];
    } else if (d.mode === 'rest') to = [-3, 20 + 1.5 * breath, 1.02 + 0.05 * breath, -0.35, 6, 0, -10, 0, 21, 0, 13, 0];
    else {
      const [a, b] = foot(g, 11, 9),
        [c, e] = foot(g + 3.14, 11, 9),
        w = 5 * sin(g);
      to = [
        -1,
        30.5 + abs(sin(g)) * 1.4 + 0.5 * breath,
        0.42 + 0.03 * breath,
        0.22,
        a,
        b,
        c,
        e,
        17 + w,
        23 + breath,
        8 - w,
        21 - breath,
      ];
    }
    const q = 1 - exp(-dt * (d.mode === 'leap' || d.mode === 'run' ? 26 : 15));
    this.pose = P0.map((v, i) => v + (to[i] - v) * q) as Pose;
    const [hx, hy, lean, head, ax, ay, bx, by, cx, cy, ex, ey] = this.pose,
      S = SIZE,
      hip: P = [hx, hy * S],
      on = (p: P): P => {
        const [x, y] = turn(p, -lean);
        return [hip[0] + x * S, hip[1] + y * S];
      },
      neck = on([12, 27]),
      arm = on([10, 23]),
      out: Bit[] = [];
    const leg = (x: number, y: number, z: number) => {
        const [a, knee, b] = bones(hip, [x, y], THIGH, SHIN, 1);
        out.push({ mesh: 'd-thigh', x: hip[0], y: hip[1], z, a }, { mesh: 'd-shin', x: knee[0], y: knee[1], z, a: b });
      },
      reach = (x: number, y: number, z: number) => {
        const [a, bow, b] = bones(arm, [x, y], UPPER, FORE, -1);
        out.push({ mesh: 'd-upper', x: arm[0], y: arm[1], z, a }, { mesh: 'd-claws', x: bow[0], y: bow[1], z, a: b });
      };
    leg(ax, ay, 4);
    leg(bx, by, -4);
    reach(cx, cy, 7);
    reach(ex, ey, -7);
    out.push(
      { mesh: 'd-torso', x: hip[0], y: hip[1], z: 0, a: -lean },
      { mesh: 'd-head', x: neck[0], y: neck[1], z: 0, a: -lean * 0.55 + head * 0.6 },
    );
    this.bits = out;
  }
  /** Dead, it comes apart at the joints and falls past the halo. */
  draw(d: Demon, keen: number): Mesh[] {
    const u = d.mode === 'dead' ? d.t : 0;
    if (u > 1.6) return [];
    const jerk = d.hurt * 1.4 * sin(d.hurt * 40);
    return this.bits.map((b, i) => {
      const vx = 85 * sin(i * 2.4 + 0.6),
        vy = 150 + 60 * cos(i * 1.7);
      return {
        mesh: b.mesh,
        model: stand(
          d.x,
          d.y + b.y + vy * u - 330 * u * u,
          b.z + 30 * u,
          b.a + u * 5 * sin(i * 3.3),
          d.dir,
          SIZE,
          d.dir * (b.x + jerk) + vx * u,
        ),
        tile: 40,
        own: 0.85,
        keen: u ? 0 : keen,
      };
    });
  }
}

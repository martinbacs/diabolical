// The Vigil: a clock on four stilts that does not run while it is watched (the quantum Zeno effect). Body first, rules below; no drawing, no chance, no clock of its own.
// What hurts is the weight, and only that: he can run between the stilts. Seen, it stops where it is, even hanging askew, and its lids shut, so staring keeps him safe but never kills it.
// It can only be hurt by someone who shoots at it without looking at it: hold the cursor short of the weight, or past it.
import type { Mesh } from '../../engine/renderer/Deep';
import { LEVELS, harm, touches, type Level, type Target } from '../combat';
import { LOOK } from './shape';
import type { Gaze } from './Room';
export interface Pose {
  /** x: under the pivot; y: the ground. */
  x: number;
  y: number;
  dir: number;
  /** Where the weight hangs, radians from straight down, + is forward. */
  swing: number;
  /** How far it has walked, in strides of STRIDE units; feet stay planted when x moves along with it. */
  step: number;
  /** 0 the lids are shut and nothing gets in, 1 wide open. */
  open: number;
  pain?: number;
  /** 0..1 through its fall. */
  dead?: number;
  time?: number;
}
type V = [number, number];
const { sin, cos, atan2, hypot, acos, min, max, PI, abs, floor } = Math,
  clamp = (v: number, a: number, b: number) => max(a, min(b, v)),
  ease = (k: number) => {
    k = clamp(k, 0, 1);
    return k * k * (3 - 2 * k);
  };
/** Height of the pivot, from there to the middle of the weight, and how far round it hurts. */
export const PIVOT = 74,
  REACH = 59,
  SIZE = 9,
  STRIDE = 40;
const UP = 40,
  LOW = 44,
  HIP = 9;
const top = (p: Pose) => PIVOT + 1.6 * cos(p.step * PI * 4) - 58 * ease((p.dead ?? 0) * 1.3);
/** The weight, in the world: where it hurts and where it can be hurt while open. */
export function weight(p: Pose): V {
  const H = top(p),
    lie = acos(clamp((H - SIZE) / REACH, -1, 1)),
    a = max(abs(p.swing), H - REACH < SIZE - 1 ? lie : 0) * (p.swing < 0 ? -1 : 1);
  return [p.x + sin(a) * REACH * p.dir, p.y + H - cos(a) * REACH];
}
export function vigil(p: Pose): Mesh[] {
  const out: Mesh[] = [],
    t = p.time ?? 0,
    d = p.dir,
    dead = p.dead ?? 0,
    open = clamp(p.open, 0, 1),
    H = top(p),
    hurt = (p.pain ?? 0) * sin(t * 70) * 1.5,
    heat: [number, number, number, number] = [
      0,
      0,
      0,
      max(0.12, open) * (0.85 + 0.15 * sin(t * 8)) * (1 - dead) + (p.pain ?? 0),
    ];
  const put = (mesh: string, at: V, a: number, z = 0, back = false) => {
    const c = cos(a),
      s = sin(a),
      f = back ? -1 : 1;
    out.push({
      mesh,
      model: [c * f * d, s * f, 0, 0, -s * d, c, 0, 0, 0, 0, f * d, 0, p.x + (at[0] + hurt) * d, p.y + at[1], z * d, 1],
      heat,
      tile: 60,
      dim: 1,
    });
  };
  const sag = dead * 0.5;
  put('v-yoke', [0, H], -sag - p.swing * 0.06);
  for (let i = 0; i < 4; i++) {
    const s = i % 2 ? -1 : 1,
      z = i < 2 ? 7 : -7,
      q = p.step + (i === 0 || i === 3 ? 0 : 0.5),
      k = q - floor(q),
      S = STRIDE / 4,
      gone = k < 0.5 ? S - k * 4 * S : -S + ease((k - 0.5) * 2) * 2 * S,
      lift = k < 0.5 ? 0 : 13 * sin((k - 0.5) * 2 * PI);
    const hip: V = [s * HIP, H],
      foot: V = [s * (24 + dead * 22) + gone, lift],
      l = clamp(hypot(foot[0] - hip[0], foot[1] - hip[1]), abs(UP - LOW) + 0.5, UP + LOW - 0.05),
      u =
        atan2(foot[1] - hip[1], foot[0] - hip[0]) +
        s * acos(clamp((UP * UP + l * l - LOW * LOW) / (2 * UP * l), -1, 1)),
      knee: V = [hip[0] + cos(u) * UP, hip[1] + sin(u) * UP];
    put('v-upper', hip, u + PI / 2, z);
    put('v-lower', knee, atan2(foot[1] - knee[1], foot[0] - knee[0]) + PI / 2, z * 1.3);
  }
  const w = weight(p),
    m: V = [(w[0] - p.x) * d, w[1] - p.y],
    a = atan2(H - m[1], -m[0]) - PI / 2,
    hang = a,
    j: V = [m[0] - sin(hang) * 9, m[1] + cos(hang) * 9];
  put('v-rod', [0, H], hang);
  put('v-ember', j, hang);
  const gape = open * (0.72 + 0.06 * sin(t * 6)) + dead * 0.4;
  put('v-lid', j, hang + gape);
  put('v-lid', j, hang - gape, 0, true);
  return out;
}

/** One of them. run: how fast its clock goes, 0..1. held: seconds it still stands after the look has left. time: its own clock, in seconds. come: 0..1 while it appears, and it can't hurt before 1. */
export interface Vigil {
  id: number;
  x: number;
  y: number;
  dir: number;
  hp: number;
  time: number;
  step: number;
  v: number;
  run: number;
  held: number;
  watched: boolean;
  come: number;
  pain: number;
  dead: number;
  age: number;
  gone?: boolean;
}
/** wide: radians to each side; beat: seconds there and back; hold: how long a stare lasts after the eye has left; walk: units a second. */
export const CLOCK = { wide: 1.2, beat: 2.7, hold: 0.55, stop: 0.1, start: 0.35, walk: 23, hp: 22, come: 0.9 };
export const wake = (id: number, x: number, near: number, y = 0): Vigil => ({
  id,
  x,
  y,
  dir: near < x ? -1 : 1,
  hp: CLOCK.hp,
  time: CLOCK.beat * 0.25,
  step: 0,
  v: 0,
  run: 0,
  held: 0,
  watched: false,
  come: 0,
  pain: 0,
  dead: 0,
  age: id * 1.7,
});
/** How it holds itself now; the drawing and the rules read the same body. */
export const pose = (v: Vigil): Pose => ({
  x: v.x,
  y: v.y,
  dir: v.dir,
  swing: -CLOCK.wide * sin((v.time / CLOCK.beat) * PI * 2),
  step: v.step,
  open: v.come < 1 ? 0 : v.run,
  pain: v.pain,
  dead: v.dead,
  time: v.age,
});
/** Is it being looked at? Only the weight counts: that is where its time is. */
export function seen(v: Vigil, gaze: Gaze) {
  if (!gaze) return false;
  const p = pose(v),
    [x, y] = weight(p);
  return hypot(gaze[0] - x, gaze[1] - y) < LOOK + 9;
}
export function step(
  v: Vigil,
  h: Target,
  gaze: Gaze,
  dt: number,
  level: Level = 'normal',
  say: (kind: string, x: number, y: number) => void = () => {},
) {
  const L = LEVELS[level];
  v.age += dt;
  v.pain = max(0, v.pain - dt * 6);
  if (v.dead) {
    v.dead = min(1, v.dead + dt / 1.1);
    if (v.dead === 1 && (v.come -= dt / 0.7) <= 0) v.gone = true;
    return;
  }
  v.come = min(1, v.come + dt / CLOCK.come);
  const was = v.watched;
  v.watched = seen(v, gaze);
  v.held = v.watched ? CLOCK.hold : max(0, v.held - dt);
  if (v.watched && !was && v.run > 0.5) say('collapse', ...weight(pose(v)));
  const stood = v.run === 0;
  v.run = v.held || v.come < 1 ? max(0, v.run - dt / CLOCK.stop) : min(1, v.run + dt / (CLOCK.start * L.warn));
  if (stood && v.run > 0) say('enemyOpen', ...weight(pose(v)));
  // Its own time: everything it does goes slower and stops with it, the walking too.
  const d = (dt * v.run) / L.warn,
    far = h.x - v.x,
    half = CLOCK.beat / 2,
    side = floor((v.time - half / 2) / half),
    tick = floor((v.time / half) * 4);
  v.v += ((abs(far) < 10 ? 0 : far > 0 ? 1 : -1) * CLOCK.walk - v.v) * min(1, d * 2.5);
  v.x += v.v * d;
  v.step += (v.v * d * v.dir) / STRIDE;
  v.time += d;
  if (floor((v.time / half) * 4) !== tick) say('vigilTick', ...weight(pose(v)));
  if (floor((v.time - half / 2) / half) !== side) say('enemyDive', ...weight(pose(v)));
  const at = weight(pose(v));
  if (v.run > 0.3 && v.come === 1 && touches(h, at[0], at[1], SIZE)) h.blow(v.x, 'The Vigil');
  for (const s of h.shots)
    if (!s.dead && hypot(s.x - at[0], s.y - at[1]) < 14 + (s.wide ?? 0)) {
      s.dead = true;
      if (v.run < 0.5) {
        say('blocked', s.x, s.y);
        continue;
      }
      v.hp -= harm(h, s);
      v.pain = 1;
      say('hit', s.x, s.y);
      if (v.hp <= 0) {
        v.dead = 0.001;
        say('enemyDie', ...at);
        return;
      }
    }
}

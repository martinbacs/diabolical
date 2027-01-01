// The Vow: one bride in two places, him between them (entanglement: ask either half, and both have answered). Body first, rules below; no drawing, no chance, no clock of its own.
// Whatever one half does, the other does in the same instant, mirrored, so the one he watches tells him what comes from behind. Until someone looks, each holds all its arms up at once, pale, and neither has chosen; a look at one settles both.
// Three blows: both hands on the ground send fire along it (jump; in the middle the two fires arrive as one), both drawn back at the chest clasp through him (lie flat), both joined high above fall where he stood (leave the middle).
// A shot at one opens the other's ribs, and only what is open can be hurt. They share one life.
import type { Mesh } from '../../engine/renderer/Deep';
import { LEVELS, harm, touches, type Level, type Target } from '../combat';
import { LOOK } from './shape';
import type { Gaze } from './Room';
export type Blow = 'fire' | 'clasp' | 'fall';
const BLOWS: Blow[] = ['fire', 'clasp', 'fall'];
export interface Pose {
  /** the middle between them */
  x: number;
  y: number;
  blow: Blow;
  /** 0..1 winding up, 1..2 striking, 2..3 letting go; 0 rest */
  u: number;
  /** 0 nobody knows which blow, 1 it is this one */
  told: number;
  /** how far the ribs of the left and the right one stand open */
  open: [number, number];
  pain?: number;
  dead?: number;
  time?: number;
}
type V = [number, number];
const { sin, cos, atan2, hypot, min, max, PI, abs } = Math,
  clamp = (v: number, a: number, b: number) => max(a, min(b, v)),
  ease = (k: number) => {
    k = clamp(k, 0, 1);
    return k * k * (3 - 2 * k);
  },
  mix = (a: V, b: V, k: number): V => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
/** From the middle to each half; height of the heart; how high the clasped hands pass. */
export const APART = 112,
  HEART: V = [-2, 36],
  LEVEL = 27,
  SHOULDER: V = [1, 45];
/** A hand, seen from its own half: x towards the middle, y up. */
function hand(b: Blow, u: number, t: number): V {
  const rest: V = [9 + sin(t * 0.9), 15 + sin(t * 1.3)],
    shake = u < 1 ? sin(t * 47) * 0.8 * clamp(u * 2 - 1, 0, 1) : 0,
    ready: V = b === 'fire' ? [15 + shake, 5] : b === 'clasp' ? [-25 + shake, LEVEL + 4] : [APART - 5, 94 + shake],
    hit: V = b === 'fire' ? [31, 4] : b === 'clasp' ? [APART - 1, LEVEL] : [APART - 5, 25];
  if (u < 1) return mix(rest, ready, ease(u * 1.9));
  if (u < 2) {
    const k = u - 1;
    return mix(ready, hit, b === 'clasp' ? ease(k / 0.4) : b === 'fall' ? clamp(k / 0.35, 0, 1) ** 2 : ease(k / 0.16));
  }
  return mix(hit, rest, ease(u - 2));
}
/** Its arm, from shoulder to hand, seen from its own half. k 0..1 along it. When they clasp it drops to the height of his chest at once and runs level. */
function along(b: Blow, u: number, S: V, h: V, k: number): V {
  const L = hypot(h[0] - S[0], h[1] - S[1]),
    bend = max(0, 34 - L) * 0.8,
    mid: V = [(S[0] + h[0]) / 2, (S[1] + h[1]) / 2],
    C: V =
      b === 'fall'
        ? [mid[0] - 6, mid[1] + 26]
        : b === 'clasp'
          ? mix([mid[0] - 10, mid[1] + 10], [S[0] + 5, LEVEL - 1], ease((u - 1) * 3))
          : [mid[0] + bend, mid[1] + bend * 0.2];
  return mix(mix(S, C, k), mix(C, h, k), k);
}
/** Both fires along the ground: how far they have run from their halves, or null. */
const run = (p: Pose) =>
  p.blow === 'fire' && p.u > 1.08 && p.u < 2 ? 26 + ((p.u - 1.08) / 0.92) * (2 * APART - 40) : null;
/** Everything that hurts now, as circles in the world. The drawing puts its fire at the same places. */
export function hurts(p: Pose): [number, number, number][] {
  if (p.dead || p.told < 1 || p.u < 1 || p.u >= 2) return [];
  const k = p.u - 1,
    out: [number, number, number][] = [],
    h = hand(p.blow, p.u, p.time ?? 0);
  if (p.blow === 'fire') {
    const d = run(p);
    if (d !== null) for (const s of [-1, 1]) out.push([p.x + s * (APART - d), p.y + 7, 8]);
  } else if (p.blow === 'clasp') {
    for (let i = 1; i <= 14; i++) {
      const [x, y] = along(p.blow, p.u, SHOULDER, h, i / 14);
      for (const s of [-1, 1]) out.push([p.x + s * (APART - x), p.y + y, 5]);
    }
  } else if (k > 0.12 && k < 0.6) {
    out.push([p.x, p.y + h[1] - 12, 13]);
    if (k > 0.35) out.push([p.x - 17, p.y + 6, 10], [p.x + 17, p.y + 6, 10]);
  }
  return out;
}
/** The heart of one half, 0 left, 1 right: where to shoot, and where its light is. */
export const heart = (p: Pose, i: number): V => [
  p.x + (i ? 1 : -1) * (APART - HEART[0]),
  p.y + HEART[1] + 2 * sin((p.time ?? 0) * 1.1),
];
export function vow(p: Pose): Mesh[] {
  const out: Mesh[] = [],
    t = p.time ?? 0,
    dead = p.dead ?? 0,
    bob = 2 * sin(t * 1.1);
  for (let i = 0; i < 2; i++) {
    const d = i ? -1 : 1,
      X = p.x - d * APART,
      open = max(p.open[i], ease(dead * 3)),
      hurt = (p.pain ?? 0) * sin(t * 80) * 1.4,
      heat: [number, number, number, number] = [
        0,
        0,
        0,
        (0.12 + 0.7 * open) * (1 - dead) * (0.85 + 0.15 * sin(t * 8)) + (p.pain ?? 0) * open,
      ],
      tip = -dead * 0.55,
      base: V = [-dead * 10, bob - dead * 14];
    const put = (
      mesh: string,
      at: V,
      a: number,
      z = 0,
      yaw = 0,
      over = false,
      long = 1,
      solid = 1,
      pale = 0,
      size = 1,
    ) => {
      const c = cos(a),
        s = sin(a),
        cy = cos(yaw),
        sy = sin(yaw),
        f = over ? -1 : 1,
        w = (v: number[], k = 1) => [v[0] * d * k * size, v[1] * k * size, v[2] * d * k * size, 0];
      const g = solid * (1 - ease(dead * 1.4 - 0.4));
      out.push({
        mesh,
        model: [
          ...w([c * cy, s * cy, -sy]),
          ...w([-s, c, 0], long * f),
          ...w([c * sy, s * sy, cy], f),
          X + (at[0] + hurt) * d,
          p.y + at[1],
          z * d,
          1,
        ],
        heat,
        tile: 52,
        dim: 1,
        ...(pale ? { pale } : {}),
        ...(g < 1 ? { solid: g, spread: [2, 1, 0] as [number, number, number] } : {}),
      });
    };
    const lean = tip + 0.02 * sin(t * 0.8),
      on = (q: V): V => [base[0] + q[0] * cos(lean) - q[1] * sin(lean), base[1] + q[0] * sin(lean) + q[1] * cos(lean)];
    put('w-half', base, lean);
    put('w-heart', on(HEART), lean);
    for (const f of [1, -1]) put('w-door', on([1.6, HEART[1]]), lean, 7.4 * f, open * 1.9 * f, f < 0);
    const arm = (b: Blow, solid: number, pale: number) => {
      const H = mix(hand(b, p.u, t), [10, 4], ease(dead * 2)),
        S = on(SHOULDER),
        h: V = [H[0] + base[0], H[1] + (p.u ? 0 : bob)],
        q = (k: number) => along(b, p.u, S, h, k),
        n = 9;
      let a: V = S,
        turn = 0;
      for (let j = 1; j <= n; j++) {
        const e = q(j / n),
          l = hypot(e[0] - a[0], e[1] - a[1]);
        turn = atan2(e[1] - a[1], e[0] - a[0]) + PI / 2;
        put('w-link', a, turn, 4, 0, false, max(0.45, l / 8), solid, pale);
        a = e;
      }
      const aim = b === 'fire' ? 1.25 : b === 'clasp' ? PI / 2 : p.u < 1 ? PI * 0.55 : 0.25;
      put(
        'w-hand',
        h,
        turn + (aim - turn) * ease(p.u * 3) * (p.u > 2 ? 3 - p.u : 1),
        4,
        b === 'fall' ? 0 : 0.5,
        false,
        1,
        solid,
        pale,
        1.45,
      );
    };
    if (p.u === 0 || p.told >= 1 || dead) arm(p.blow, 1, 0);
    else if (p.told > 0.02) arm(p.blow, 0.25 + 0.75 * p.told, 1 - p.told); // Until then its arms are waves, see arms().
  }
  return out;
}
/** Its arms while nobody knows which blow it is: all three, for both halves, from shoulder to hand, in the world. k: how much of each is left. */
export function arms(p: Pose): { line: V[]; k: number }[] {
  if (!p.u || p.told >= 1 || p.dead) return [];
  const t = p.time ?? 0,
    out: { line: V[]; k: number }[] = [],
    bob = 2 * sin(t * 1.1);
  for (const d of [1, -1])
    for (const b of BLOWS) {
      const S: V = [SHOULDER[0], SHOULDER[1] + bob],
        h = hand(b, p.u, t);
      out.push({
        line: [0, 1, 2, 3, 4, 5, 6].map(i => {
          const q = along(b, p.u, S, h, i / 6);
          return [p.x + d * (q[0] - APART), p.y + q[1]] as V;
        }),
        k: 1 - p.told,
      });
    }
  return out;
}
/** Where the fire along the ground is now, in the world, for the drawing. */
export function flames(p: Pose): number[] {
  const d = run(p);
  return d === null || p.told < 1 ? [] : [p.x - APART + d, p.x + APART - d];
}

/** Both of them. open: seconds each one's ribs stay open. told: how far they have settled; early: he looked, it wasn't time that settled it. */
export interface Vow {
  id: number;
  x: number;
  y: number;
  hp: number;
  state: 'rest' | 'wind' | 'strike' | 'ease';
  t: number;
  n: number;
  told: number;
  early: boolean;
  open: [number, number];
  ribs: [number, number];
  come: number;
  pain: number;
  dead: number;
  age: number;
  gone?: boolean;
}
/** rest, wind: seconds; settle: this long before the blow they settle by themselves; ribs: how long a shot at one opens the other; strike: seconds each blow takes. */
export const PACT = {
  hp: 44,
  rest: 1.1,
  wind: 1.45,
  settle: 0.75,
  ribs: 1.7,
  ease: 0.45,
  come: 0.9,
  strike: { fire: 1.35, clasp: 0.85, fall: 0.7 } as Record<Blow, number>,
};
const ORDER: Blow[] = ['clasp', 'fire', 'fall', 'fire', 'clasp', 'fall', 'clasp', 'fall', 'fire'];
export const wed = (id: number, x: number, y = 0): Vow => ({
  id,
  x,
  y,
  hp: PACT.hp,
  state: 'rest',
  t: 0,
  n: id * 4,
  told: 0,
  early: false,
  open: [0, 0],
  ribs: [0, 0],
  come: 0,
  pain: 0,
  dead: 0,
  age: id * 1.3,
});
export const blow = (v: Vow): Blow => ORDER[v.n % ORDER.length];
export function pose(v: Vow, level: Level = 'normal'): Pose {
  const L = LEVELS[level],
    b = blow(v),
    u =
      v.state === 'rest'
        ? 0
        : v.state === 'wind'
          ? max(0.001, min(0.999, v.t / (PACT.wind * L.warn)))
          : v.state === 'strike'
            ? 1 + min(0.999, v.t / PACT.strike[b])
            : 2 + min(0.999, v.t / PACT.ease);
  return {
    x: v.x,
    y: v.y,
    blow: b,
    u,
    told: v.told,
    open: [ease(v.ribs[0]), ease(v.ribs[1])],
    pain: v.pain,
    dead: v.dead,
    time: v.age,
  };
}
/** bounds: how far the middle may go. */
export function step(
  v: Vow,
  h: Target,
  gaze: Gaze,
  dt: number,
  level: Level = 'normal',
  say: (kind: string, x: number, y: number) => void = () => {},
  bounds: [number, number] = [-1e9, 1e9],
) {
  const L = LEVELS[level];
  v.age += dt;
  v.t += dt;
  v.pain = max(0, v.pain - dt * 6);
  if (v.dead) {
    v.dead = min(1, v.dead + dt / 1.4);
    if (v.dead === 1) v.gone = true;
    return;
  }
  if (v.come < 1) {
    v.come = min(1, v.come + dt / PACT.come);
    v.t = 0;
  }
  for (const i of [0, 1]) {
    v.open[i] = max(0, v.open[i] - dt);
    v.ribs[i] = clamp(v.ribs[i] + (v.open[i] > 0 ? dt / 0.12 : -dt / 0.3), 0, 1);
  }
  const b = blow(v),
    next = (s: Vow['state']) => {
      v.state = s;
      v.t = 0;
    },
    wind = PACT.wind * L.warn,
    far = h.x - v.x,
    free = v.state === 'rest' || (v.state === 'wind' && v.t < wind - 0.5);
  // They keep him between them, and stand still from half a second before the blow.
  if (free)
    v.x = clamp(
      v.x + clamp(far * 3, -1, 1) * min(abs(far) * 4, abs(far) > APART - 20 ? 170 : 62) * dt,
      bounds[0] + 40,
      bounds[1] - 40,
    );
  if (v.state === 'rest') {
    v.told = 0;
    v.early = false;
    if (v.t > PACT.rest * L.rest + 0.5) {
      next('wind');
      say('enemyWake', v.x, 40);
    }
  } else if (v.state === 'wind') {
    const p = pose(v, level),
      look =
        !!gaze &&
        [0, 1].some(i => {
          const q = heart(p, i);
          return abs(gaze[0] - q[0]) < LOOK + 6 && gaze[1] > v.y - 10 && gaze[1] < v.y + 84;
        });
    if (look && v.t > 0.25) v.early = true;
    if (v.early || v.t > wind - PACT.settle * L.warn) {
      if (!v.told) say('collapse', v.x, 40);
      v.told = min(1, v.told + dt / 0.1);
    }
    if (v.t > wind) {
      next('strike');
      say(b === 'fall' ? 'enemyDive' : 'enemyOpen', v.x, 30);
    }
  } else if (v.state === 'strike') {
    const was = v.t - dt;
    if (b === 'fall' && was < PACT.strike.fall * 0.35 && v.t >= PACT.strike.fall * 0.35) say('boneLand', v.x, 0);
    for (const [x, y, r] of hurts(pose(v, level)))
      if (touches(h, x, y, r)) {
        h.blow(x, 'The Vow');
        break;
      }
    if (v.t > PACT.strike[b]) next('ease');
  } else if (v.t > PACT.ease) {
    v.n++;
    next('rest');
    v.told = 0;
  }
  const p = pose(v, level);
  for (const s of h.shots)
    if (!s.dead)
      for (const i of [0, 1]) {
        const q = heart(p, i);
        if (abs(s.x - q[0]) > 13 + (s.wide ?? 0) || abs(s.y - v.y - 34) > 32) continue;
        s.dead = true;
        if (!v.open[1 - i]) say('enemyOpen', ...heart(p, 1 - i));
        v.open[1 - i] = PACT.ribs;
        if (v.ribs[i] < 0.5) {
          say('blocked', s.x, s.y);
          break;
        }
        v.hp -= harm(h, s);
        v.pain = 1;
        say('hit', s.x, s.y);
        if (v.hp <= 0) {
          v.dead = 0.001;
          for (const j of [0, 1]) say('enemyDie', ...heart(p, j));
          return;
        }
        break;
      }
}

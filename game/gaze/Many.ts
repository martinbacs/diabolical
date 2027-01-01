// The Many: what rises when the waves of everything that drowned here run together. The rules and the body; Unseen.ts draws the sea (sea.glsl).
// Four swells stand in the sea, and between two of them the waves cancel: there it is calm, and nothing can ever rise there. The higher a swell, the likelier it is to come up in it.
// Left alone it gathers in one of them when it likes. Whoever looks at a swell makes it decide: it is pulled up before it is ready and hangs open for longer, or that swell was empty and goes out.
import type { Mesh } from '../../engine/renderer/Deep';
import { LEVELS, clamp, ease, harm, touches, type Level, type Target } from '../combat';
import { LOOK, SEA } from './shape';
import type { Gaze } from './Room';
const { sin, cos, min, max, abs, hypot, atan2, sign, PI } = Math,
  mix = (a: number, b: number, k: number) => a + (b - a) * k;
type V = [number, number];
/** calm: flat. build: the swells grow. gather: all of it runs into one. stab: its closed beak comes up and goes. rise, up, bow, slam, down, sink: the whole of it. */
export type Phase = 'calm' | 'build' | 'gather' | 'stab' | 'rise' | 'up' | 'bow' | 'slam' | 'down' | 'sink';
export interface Place {
  x: number;
  /** How likely, 0..1. */
  p: number;
  seen: number;
  /** How high the sea stands there now. */
  high: number;
}
export interface Many {
  on: boolean;
  phase: Phase;
  t: number;
  time: number;
  hp: number;
  full: number;
  pain: number;
  places: Place[];
  /** The swell it comes up in. */
  x: number;
  /** How far from there its head will land. */
  reach: number;
  /** Pulled up by a look. */
  pulled: boolean;
  /** Stabs left before the whole of it comes. */
  stabs: number;
  round: number;
  /** Fire running over the water: where, which way. */
  runs: { x: number; way: number; t: number }[];
  /** Seconds since it died. */
  over: number;
}
export const DEEP = {
    places: 4,
    apart: 128,
    wide: 30,
    calm: 0.9,
    build: 2.7,
    gather: 0.72,
    again: 0.62,
    stab: 0.62,
    rise: 0.3,
    up: 2.3,
    pulled: 1.5,
    bow: 0.78,
    slam: 0.24,
    down: 1.7,
    sink: 0.55,
    run: 165,
    tall: 13,
    high: 126,
    hp: { normal: 80, hard: 95, nightmare: 110 },
    end: 3.4,
  },
  ODDS = [0.46, 0.27, 0.17, 0.1];
export const deep = (level: Level): Many => ({
  on: false,
  phase: 'calm',
  t: 0,
  time: 0,
  hp: DEEP.hp[level],
  full: DEEP.hp[level],
  pain: 0,
  places: [],
  x: SEA.at,
  reach: 0,
  pulled: false,
  stabs: 0,
  round: 0,
  runs: [],
  over: 0,
});
/** How long a phase lasts. */
export function long(m: Many, level: Level): number {
  const L = LEVELS[level],
    slow = 0.65 + 0.4 * L.rest;
  switch (m.phase) {
    case 'calm':
      return DEEP.calm;
    case 'build':
      return DEEP.build * L.warn;
    case 'gather':
      return (
        (m.pulled ? 0.3 : m.round > 1 && m.stabs < 2 && m.hp < m.full * 0.55 ? DEEP.again : DEEP.gather) *
        (m.pulled ? 1 : L.warn)
      );
    case 'up':
      return DEEP.up * slow + (m.pulled ? DEEP.pulled : 0);
    case 'bow':
      return DEEP.bow * L.warn;
    case 'down':
      return DEEP.down * slow;
    default:
      return DEEP[m.phase];
  }
}
type Say = (kind: string, x: number, y?: number) => void;
/** Its spine from the water to its head, in the world. Drawing and rules read the same one. */
export function spine(m: Many, level: Level): V[] {
  const k = clamp(m.t / long(m, level), 0, 1),
    t = m.time,
    d = sign(m.reach) || 1,
    sway: V = [m.x + 5 * sin(t * 1.3), DEEP.high + 4 * sin(t * 2.1)],
    back: V = [m.x - d * 34, DEEP.high + 16 + sin(t * 50) * k],
    land: V = [m.x + m.reach, 15],
    low: V = [m.x, -70];
  let H: V = low,
    bend: V = [m.x, 40];
  const go = (a: V, b: V, q: number): V => [mix(a[0], b[0], q), mix(a[1], b[1], q)];
  if (m.over) {
    const q = ease(m.over / 2.6);
    H = go(sway, [m.x + 20 * sin(m.over * 2), DEEP.high + 70], q);
  } else if (m.phase === 'stab') H = go(low, [m.x, 72], k < 0.3 ? ease(k / 0.3) : 1 - ease((k - 0.5) / 0.5));
  else if (m.phase === 'rise') H = go(low, sway, 1 - (1 - k) ** 3);
  else if (m.phase === 'up') H = sway;
  else if (m.phase === 'bow') {
    H = go(sway, back, ease(k * 1.6));
    bend = [m.x + d * 14 * ease(k * 1.6), 46];
  } else if (m.phase === 'slam') {
    const a = k * k;
    H = [mix(back[0], land[0], a), mix(back[1], land[1], a ** 1.6)];
    bend = [m.x + m.reach * 0.4, 74];
  } else if (m.phase === 'down') {
    H = [land[0], land[1] + 2 * sin(t * 6)];
    bend = [m.x + m.reach * 0.35, 58];
  } else if (m.phase === 'sink') {
    H = go(land, [m.x + m.reach * 0.3, -80], ease(k));
    bend = [m.x + m.reach * 0.2, 58 - 120 * ease(k)];
  }
  const S: V = [m.x, -46],
    out: V[] = [];
  for (let i = 0; i <= 6; i++) {
    const q = i / 6;
    out.push(go(go(S, bend, q), go(bend, H, q), q));
  }
  return out;
}
/** How far its flower of blades stands open: only then its heart can be hit. */
export function open(m: Many, level: Level) {
  if (m.over) return 1;
  const k = m.t / long(m, level);
  return m.phase === 'up'
    ? ease(m.t / 0.3)
    : m.phase === 'bow'
      ? 1 - ease(k * 3)
      : m.phase === 'down'
        ? ease(m.t / 0.2)
        : m.phase === 'sink'
          ? 1 - ease(k * 3)
          : 0;
}
export const core = (m: Many, level: Level): V => spine(m, level)[6];
/** What of it hurts now: circles. Lying down or sinking, it is spent. */
export function bites(m: Many, level: Level): [number, number, number][] {
  if (!m.on || m.over) return [];
  const out: [number, number, number][] = m.runs.map(r => [r.x, DEEP.tall / 2 - 2, DEEP.tall / 2]);
  if (m.phase === 'stab' ? m.t > DEEP.stab * 0.75 : !/rise|up|bow|slam/.test(m.phase)) return out;
  const s = spine(m, level);
  s.forEach(([x, y], i) => {
    if (y > -12) out.push([x, y, i === 6 ? 20 : 12]);
    if (i) out.push([(x + s[i - 1][0]) / 2, (y + s[i - 1][1]) / 2, 12]);
  });
  return out;
}
export function step(m: Many, h: Target, gaze: Gaze, dt: number, level: Level, say: Say, chance: () => number) {
  m.time += dt;
  m.pain = max(0, m.pain - dt * 6);
  if (m.over) {
    m.over += dt;
    for (const p of m.places) p.high -= p.high * min(1, dt * 2);
    return;
  }
  if (!m.on) return;
  const go = (p: Phase) => {
    m.phase = p;
    m.t = 0;
  };
  m.t += dt;
  const L = long(m, level),
    end = m.t >= L,
    rage = m.hp < m.full * 0.55;
  const pick = () => {
    let r = chance() * m.places.reduce((a, p) => a + p.p, 0);
    for (const p of m.places) if ((r -= p.p) <= 0) return p;
    return m.places[m.places.length - 1];
  };
  const gather = (p: Place, pulled: boolean) => {
      m.pulled = pulled;
      m.x = p.x;
      if (pulled) m.stabs = 0;
      go('gather');
      say(pulled ? 'collapse' : 'manyGather', p.x, 30);
    },
    lay = () => {
      const o = [...ODDS],
        shift = (chance() - 0.5) * 40;
      m.places = Array.from({ length: DEEP.places }, (_, i) => ({
        x: SEA.at + (i - (DEEP.places - 1) / 2) * DEEP.apart + shift,
        p: o.splice(Math.floor(chance() * o.length), 1)[0],
        seen: 0,
        high: 0,
      }));
    };
  const sum = m.places.reduce((a, p) => a + p.p, 0) || 1;
  for (const p of m.places) {
    const to =
      m.phase === 'build'
        ? 10 + min(78, (112 * p.p) / sum) * ease((m.t / L) * 1.3)
        : m.phase === 'gather'
          ? p.x === m.x
            ? 92 * ease((m.t / L) * 1.4) + 14
            : 0
          : m.phase === 'stab' || m.phase === 'rise'
            ? p.x === m.x
              ? 40 * (1 - m.t / L)
              : 0
            : 0;
    p.high += (to - p.high) * min(1, dt * (to > p.high ? 5 : 7));
  }
  switch (m.phase) {
    case 'calm':
      if (end) {
        m.round++;
        m.stabs = rage ? 2 : 0;
        m.pulled = false;
        lay();
        go('build');
        say('manySwell', SEA.at, 20);
      }
      break;
    case 'build': {
      for (const p of m.places)
        p.seen =
          gaze && m.t > 0.5 && abs(gaze[0] - p.x) < LOOK + 8 && gaze[1] < p.high + 34 && gaze[1] > -34
            ? p.seen + dt
            : 0;
      const s = m.places.find(p => p.seen > 0.2);
      if (s) {
        if (m.places.length === 1 || chance() < s.p / sum) {
          gather(s, true);
          break;
        }
        m.places.splice(m.places.indexOf(s), 1);
        say('smear', s.x, 20);
      }
      if (end) gather(pick(), false);
      break;
    }
    case 'gather':
      if (end) {
        if (m.stabs > 0) {
          go('stab');
          say('enemyDive', m.x, 0);
        } else {
          go('rise');
          say('manyRise', m.x, 0);
        }
      }
      break;
    case 'stab':
      if (end) {
        m.stabs--;
        const was = m.x;
        lay();
        m.places = m.places.filter(p => abs(p.x - was) > 60);
        gather(m.places.sort((a, b) => abs(a.x - h.x) - abs(b.x - h.x))[0], false);
      }
      break;
    case 'rise':
      if (end) go('up');
      break;
    case 'up':
      if (end) {
        m.reach = clamp(h.x - m.x, -168, 168);
        if (abs(m.reach) < 66) m.reach = 66 * (sign(m.reach) || 1);
        m.reach = clamp(m.x + m.reach, SEA.a + 24, SEA.b - 24) - m.x;
        go('bow');
        say('manyBow', m.x, 90);
      }
      break;
    case 'bow':
      if (end) go('slam');
      break;
    case 'slam':
      if (end) {
        go('down');
        const x = m.x + m.reach;
        say('manyLand', x, 0);
        if (rage) m.runs.push({ x: x + 26, way: 1, t: 0 }, { x: x - 26, way: -1, t: 0 });
      }
      break;
    case 'down':
      if (end) {
        go('sink');
        say('smear', m.x, 10);
      }
      break;
    case 'sink':
      if (end) go('calm');
      break;
  }
  for (const r of m.runs) {
    r.t += dt;
    r.x += r.way * DEEP.run * dt;
  }
  m.runs = m.runs.filter(r => r.x > SEA.a - 10 && r.x < SEA.b + 10 && r.t < 2.4);
  for (const [x, y, r] of bites(m, level))
    if (touches(h, x, y, r)) {
      h.blow(x, 'The Many');
      break;
    }
  if (open(m, level) > 0.5) {
    const c = core(m, level);
    for (const q of h.shots)
      if (!q.dead && hypot(q.x - c[0], q.y - c[1]) < 26 + (q.wide ?? 0)) {
        q.dead = true;
        wound(m, harm(h, q), say, q.x, q.y);
        if (m.over) return;
      }
  }
}
export function wound(m: Many, k: number, say: Say, x: number, y: number) {
  if (!m.on || m.over) return;
  m.hp -= k;
  m.pain = 1;
  say('hit', x, y);
  if (m.hp <= 0) {
    m.over = 0.001;
    m.runs = [];
    m.pulled = false;
    say('manyDie', m.x, 80);
  }
}
/** The body: everything that drowned, grown into one. Ribcages make the spine, blades the ribs and the flower round its heart, and many faces look out of it. */
export function body(m: Many, level: Level): Mesh[] {
  if (!m.on || (!m.over && /calm|build|gather/.test(m.phase)) || m.over > DEEP.end) return [];
  const s = spine(m, level),
    o = open(m, level),
    t = m.time,
    out: Mesh[] = [],
    dead = clamp((m.over - 0.3) / 2.4, 0, 1),
    born = m.phase === 'rise' || m.phase === 'stab' ? clamp(m.t / 0.14, 0, 1) : 1,
    solid = min(born * 0.7 + 0.3, 1 - dead),
    hurt = m.pain * sin(t * 80) * 1.6,
    glow = (0.16 + 0.34 * o + m.pain * 0.5) * (0.85 + 0.15 * sin(t * 8)) * (1 - dead);
  // A piece at a point, its own up along a (0 is up), turned by yaw round that, k times its size.
  const put = (mesh: string, [x, y]: V, a: number, k: number, z = 0, yaw = 0, tip = 0, heat = glow) => {
    const c = cos(a),
      n = sin(a),
      cy = cos(yaw),
      sy = sin(yaw),
      ct = cos(tip),
      st = sin(tip),
      F: number[] = [c, -n, 0],
      U: number[] = [n, c, 0],
      X = [F[0] * cy, F[1] * cy, -sy],
      Z0 = [F[0] * sy, F[1] * sy, cy],
      Y = U.map((u, i) => u * ct + Z0[i] * st),
      Z = Z0.map((v, i) => v * ct - U[i] * st),
      w = (v: number[]) => [v[0] * k, v[1] * k, v[2] * k, 0];
    out.push({
      mesh,
      model: [...w(X), ...w(Y), ...w(Z), x + hurt, y, z, 1],
      heat: [0, 0, 0, heat],
      tile: 60,
      dim: 1,
      ...(solid < 1
        ? { solid, spread: [6 + 26 * dead, 3 + 20 * dead, 0] as [number, number, number], fades: dead > 0 }
        : {}),
    });
  };
  for (let i = 0; i < 6; i++) {
    const a = s[i],
      b = s[i + 1],
      u = atan2(b[0] - a[0], b[1] - a[1]),
      l = hypot(b[0] - a[0], b[1] - a[1]),
      k = 3.9 - i * 0.26,
      y: V = a;
    put('torso', y, u, max(k * 0.8, l / 13), 0, 0.5 * sin(i * 2.1 + t * 0.5));
    for (const e of [-1, 1]) {
      const w = 0.25 * sin(t * 2 + i * 1.1 + e);
      put(
        'blade',
        [a[0] + e * 8 * cos(u), a[1] - e * 8 * sin(u)],
        u + e * (1.15 + w + 0.25 * (1 - o)) + PI,
        2.2 - i * 0.12,
        e * 5,
        e * 0.5,
      );
    }
    if (i % 2)
      for (const e of [-1, 1])
        put(
          'mask',
          [mix(a[0], b[0], 0.5) + e * 9 * cos(u), mix(a[1], b[1], 0.5) - e * 9 * sin(u)],
          u + e * 0.5 + 0.1 * sin(t * 1.7 + i),
          2.1,
          16,
          e * 0.7,
        );
  }
  const H = s[6],
    p = s[5],
    u = atan2(H[0] - p[0], H[1] - p[1]);
  put('w-heart', [H[0], H[1]], u, 1.9 + 0.2 * sin(t * 7) * o, 0, 0, 0, (0.35 + 1.1 * o + m.pain) * (1 - dead));
  const root: V = [H[0] - sin(u) * 14, H[1] - cos(u) * 14];
  for (let i = 0; i < 7; i++) {
    const q = (i / 7) * 2 * PI + 0.3,
      side = cos(q),
      far = sin(q),
      splay = 0.1 + 1.05 * o + 0.06 * sin(t * 3 + i);
    put(
      'blade',
      [root[0] + side * 9 * cos(u), root[1] - side * 9 * sin(u)],
      u + side * splay + PI,
      2.7,
      far * 12,
      side * 0.6,
      -far * splay * 0.7,
      glow * 1.3,
    );
  }
  for (const e of [-1, 0, 1])
    put('mask', [root[0] + e * 12 * cos(u), root[1] - e * 12 * sin(u)], u + e * 0.5, 2.6, 14 - abs(e) * 3, e * 0.6);
  return out;
}

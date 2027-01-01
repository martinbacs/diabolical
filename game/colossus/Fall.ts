// The long fall down its throat, as rules only. x, y: a point in the opening he falls through, 0,0 in the middle. z: how far below him.
// The throat does all of it itself, no creatures. What has a hole is steered through, and the hole is never in the middle; what has none is shot open;
// ribs stab out of the wall, and some of them stand in a hoop that turns. Nothing flies at him: the user found that out of place. Who stays still is hit (tests/throat.test.ts).
import { ease, harm, type Event, type Level } from '../combat';
import { OVER, stabbed, winding, type Gate } from './throat';
import { gulpAt } from './shape';
import { WEAPONS } from '../weapons';
/** How far from the middle he may steer. */
export const ROOM = 138;
export const LONG = 46;
/** Units a second at the top, and how much of it he gains: a plunge that never stops getting faster. 700 to 1360 was too fast to play and 320 to 430 felt like floating. What he meets is set in seconds (COURSE), so the speed takes no time from him. */
const FAST = 620,
  GAIN = 2.6;
/** How far he has fallen after so many seconds. */
export const travel = (t: number) => FAST * t + GAIN * t * t,
  speed = (t: number) => FAST + 2 * GAIN * t;
/** When he is that far down. */
export const when = (at: number) => (Math.sqrt(FAST * FAST + 4 * GAIN * at) - FAST) / (2 * GAIN);
/** The clenched teeth: six across, each this wide. */
export const FANGS = 6,
  FANG = 50;
const fangAt = (i: number) => (i - (FANGS - 1) / 2) * FANG;
/** A knot's size for his shots, and how close to a skin it lies. */
const KNOT = 34;
/** A clot that hangs loose in the way, for his body. */
export const CLOT = 30;
const TURN = Math.PI / 2,
  g = (at: number, kind: Gate['kind'], turns = 0, more: Partial<Gate> = {}): Gate => ({
    at,
    kind,
    angle: turns * TURN,
    ...more,
  });
/** What one shot of the rifle does. Everything in the way is counted in these: the user found it took too many. */
const RIFLE = WEAPONS.rifle.power;
/** Shots for each knot of a skin with one, two or three of them. */
const KNOTS = [3, 2, 2].map(n => n * RIFLE);
/** A skin with these knots; it tears when all are burst. spin: it writhes round. */
const caul = (at: number, knots: [number, number][], spin = 0) =>
  g(at, 'caul', 0, { spin, parts: knots.map(([x, y]) => ({ x, y, hp: KNOTS[knots.length - 1], pain: 0 })) });
/** Teeth shut across the way; each that breaks leaves a gap. */
const clench = (at: number, turns: number, hp = 3 * RIFLE) =>
  g(at, 'clench', turns, { parts: Array.from({ length: FANGS }, (_, i) => ({ x: fangAt(i), y: 0, hp, pain: 0 })) });
/** Clots of its blood on their cords, circling the way down: shoot a hole in the ring, or steer through where it is open. */
const clots = (at: number, n: number, r: number, spin: number, middle = false) =>
  g(at, 'clots', 0, {
    spin,
    parts: [
      ...Array.from({ length: n }, (_, i) => ({
        x: r * Math.cos((i / n) * 2 * Math.PI),
        y: r * Math.sin((i / n) * 2 * Math.PI),
        hp: 2 * RIFLE,
        pain: 0,
      })),
      ...(middle ? [{ x: 0, y: 0, hp: 2 * RIFLE, pain: 0 }] : []),
    ],
  });
/** A hoop of the throat that turns; its ribs stab out until they nearly meet in the middle, and cut the way in n. */
const spokes = (at: number, n: number, turns: number, spin: number) => g(at, 'spokes', turns, { spin, n });
/** Ribs that stab out one after another, each from another side. */
const ribs = (at: number, apart: number, ...turns: number[]) => turns.map((n, i) => g(at + i * apart, 'rib', n));
/** How wide they are for his body. */
export const WIDE = { rib: 25, tip: 92, spoke: 12 };
/** Seconds, and what he has to pass. A gulp leaves a hole beside the middle, a flap less than one half. Each new thing comes alone first, then they begin to turn, then they come close together. */
const COURSE: Gate[] = [
  g(3.4, 'gulp', 0),
  g(5.8, 'gulp', 2.4),
  g(7.9, 'flap', 0.5),
  caul(10.2, [[40, 52]]),
  ...ribs(12.5, 1.1, 0, 1),
  clots(16, 3, 74, 0.35, true),
  g(18.2, 'gulp', 1.5),
  g(20, 'rib', 2),
  clench(21.6, 0),
  g(23.1, 'gulp', 1, { spin: 0.6 }),
  spokes(25, 2, 1.5, 0.7),
  caul(
    27.3,
    [
      [-70, 30],
      [70, -30],
    ],
    0.35,
  ),
  ...ribs(28.6, 0.7, 3, 1, 2),
  g(31.6, 'flap', 1, { spin: 0.6 }),
  g(33.4, 'gulp', 2.5, { spin: 0.7 }),
  ...ribs(34.4, 0.7, 1, 2),
  clots(36.4, 6, 92, 0.6, true),
  spokes(37.7, 3, 1.1, -0.9),
  g(39, 'gulp', 3, { spin: -0.8 }),
  caul(
    40.9,
    [
      [0, 82],
      [-74, -44],
      [74, -44],
    ],
    -0.4,
  ),
  ...ribs(41.9, 0.55, 0.5, 2.5, 1.5),
  g(44.1, 'flap', 2, { spin: -0.7 }),
  spokes(45.2, 2, 1.5, 1.2),
];
/** It flies in a straight line through the air, from his muzzle to the spot he pointed at, and stays on that spot however the throat bends. x, y: where it left from. z: how far below him it is. at: how far down the spot is, u, v: where in the throat, part: which knot or tooth. fx, fy: how much it spreads. dx, dy: its slope once it is past. */
export interface Dart {
  x: number;
  y: number;
  z: number;
  at: number;
  u: number;
  v: number;
  part?: number;
  fx: number;
  fy: number;
  dx?: number;
  dy?: number;
  /** what it does, in rifle shots */
  power?: number;
  /** how deep it gets */
  reach?: number;
  gone?: boolean;
}
export interface Fall {
  t: number;
  level: Level;
  gates: Gate[];
  passed: number;
  darts: Dart[];
  events: Event[];
  heat: number;
  done: boolean;
  rush: number;
}
/** Harder levels grow tougher knots and teeth. */
const tough: Record<Level, number> = {
  normal: 1,
  hard: 1.35,
  nightmare: 1.7,
};
export const begin = (level: Level, t = 0): Fall => ({
  t,
  level,
  gates: COURSE.filter(c => c.at > t + 1).map(c => ({
    ...c,
    at: travel(c.at),
    parts: c.parts?.map(p => ({ ...p, hp: Math.round((p.hp * tough[level]) / RIFLE) * RIFLE })),
  })),
  passed: 0,
  darts: [],
  events: [],
  heat: 0,
  done: false,
  rush: 0,
});
const alive = (q: Gate) => !!q.parts?.some(p => p.hp > 0);
/** What turns, turns so that it always stands the same way when he gets there. */
const turnTo = (q: Gate, t: number) => {
  if (!q.spin) return;
  q.home ??= q.angle;
  q.angle = q.home + q.spin * (t - when(q.at));
};
/** From the picture's axes to the gate's own. */
const own = (q: Gate, x: number, y: number): [number, number] => {
  const c = Math.cos(q.angle),
    s = Math.sin(q.angle);
  return [x * c + y * s, y * c - x * s];
};
/** Does one of the ribs in a turning hoop stand here? */
function spoke(q: Gate, u: number, v: number) {
  const out = -165 + (WIDE.spoke + 165) * stabbed(q.lead ?? 0);
  for (let i = 0; i < q.n!; i++) {
    const a = (i / q.n!) * 2 * Math.PI,
      c = Math.cos(a),
      s = Math.sin(a);
    if (Math.abs(u * c + v * s) < sharp(out - v * c + u * s)) return true;
  }
  return false;
}
/** How wide a rib is so far behind its point, for his body: it ends in a splinter. */
const sharp = (d: number) => (d > 0 ? Math.min(WIDE.rib, 9 + d * 0.28) : 0);
/** Is this point of a gate solid? */
export function solid(q: Gate, x: number, y: number): boolean {
  const [u, v] = own(q, x, y);
  if (q.kind === 'gulp') return Math.hypot(...gulpAt(u, v)) > 84;
  if (q.kind === 'flap') return v < OVER - 7;
  if (q.kind === 'rib') return Math.abs(u) < sharp(-165 + (WIDE.tip + 165) * stabbed(q.lead ?? 0) - v);
  if (q.kind === 'spokes') return spoke(q, u, v);
  if (q.kind === 'caul') return alive(q);
  if (q.kind === 'clots') return q.parts!.some(p => p.hp > 0 && Math.hypot(u - p.x, v - p.y) < CLOT);
  return q.parts!.some(p => p.hp > 0 && Math.abs(u - p.x) < FANG / 2 - 3);
}
/** Where the way through lies, or the middle of what has none: light falls from there. */
export function middle(q: Gate): [number, number] {
  const c = Math.cos(q.angle),
    s = Math.sin(q.angle),
    [x, y] = q.kind === 'gulp' ? [78, 0] : q.kind === 'flap' ? [0, 60] : q.kind === 'rib' ? [60, 0] : [0, 0];
  return [x * c - y * s, x * s + y * c];
}
/** The parts of a gate that his shots can break, in the picture's axes: x, y, radius, which. Of a tooth he may hit any height, so its point follows y. */
export function marks(q: Gate, x = 0, y = 0): [number, number, number, number][] {
  const c = Math.cos(q.angle),
    s = Math.sin(q.angle);
  return (q.parts ?? []).flatMap((p, i) => {
    if (p.hp <= 0) return [];
    const v = q.kind === 'clench' ? Math.max(-120, Math.min(120, own(q, x, y)[1])) : p.y;
    return [[p.x * c - v * s, p.x * s + v * c, q.kind === 'clench' ? FANG / 2 : KNOT, i]] as [
      number,
      number,
      number,
      number,
    ][];
  });
}
/** The next gate that has to be shot open, if it can already be seen. */
export const shut = (f: Fall): Gate | null => {
  const now = travel(f.t);
  return f.gates.find(q => q.at > now && q.at < travel(f.t + SIGHT) && alive(q)) ?? null;
};
/** Where a shot is when it is z below him, seen from him: where it is drawn and what it hits are the same. */
export function where(f: Fall, d: Dart, z = d.z): [number, number] {
  if (d.dx !== undefined) return [d.x + d.dx * z, d.y + d.dy! * z];
  const now = travel(f.t),
    deep = Math.max(60, d.at - now),
    [a, b] = winding(now, deep),
    k = z / deep;
  return [d.x + (d.u + a - d.x) * k + d.fx * z, d.y + (d.v + b - d.y) * k + d.fy * z];
}
export interface Spot {
  at: number;
  u: number;
  v: number;
  part?: number;
  /** Nothing is there: the shot just flies on. */
  free?: boolean;
}
/** What lies under the pointer. px(z): the point it covers so far below him, seen from him. A knot or tooth close to it, otherwise the first wall it covers, otherwise a point far down. */
export function pointed(f: Fall, px: (z: number) => [number, number]): Spot {
  const now = travel(f.t);
  for (const q of f.gates) {
    const z = q.at - now;
    if (z < 40 || q.at > travel(f.t + SIGHT)) continue;
    const [a, b] = winding(now, z),
      [X, Y] = px(z),
      x = X - a,
      y = Y - b;
    let best: Spot | null = null,
      top = 52;
    for (const [mx, my, , i] of marks(q, x, y)) {
      const d = Math.hypot(mx - x, my - y);
      if (d < top) {
        top = d;
        best = { at: q.at, u: mx, v: my, part: i };
      }
    }
    if (best) return best;
    if (solid(q, x, y)) return { at: q.at, u: x, v: y };
  }
  const z = 2400,
    [a, b] = winding(now, z),
    [X, Y] = px(z);
  return { at: now + z, u: X - a, v: Y - b, free: true };
}
/** Without a pointer, and for what finds its own way: the nearest thing that has to be shot. */
export function nearest(f: Fall, x: number, y: number): Spot {
  const q = shut(f),
    m = q && marks(q, x, y).sort((a, b) => Math.hypot(a[0] - x, a[1] - y) - Math.hypot(b[0] - x, b[1] - y))[0];
  return m ? { at: q!.at, u: m[0], v: m[1], part: m[3] } : { at: travel(f.t) + 1500, u: x, v: y, free: true };
}
/** Shoots from a point at a spot far below. */
export function shoot(
  f: Fall,
  x: number,
  y: number,
  to: Spot,
  gun?: { power: number; life?: number; turn?: number; fan?: [number, number, number] },
) {
  for (let i = 0; i < (gun?.fan?.[0] ?? 1); i++) {
    /* down here the cone is round: one in the middle, three around it, the rest outside them */ const r = !i
        ? 0
        : i < 4
          ? 0.06
          : 0.13,
      a = i * 2.4;
    const fx = r * Math.cos(a),
      fy = r * Math.sin(a),
      now = travel(f.t),
      z = to.at - now,
      [wx, wy] = winding(now, z),
      past = to.free ? { dx: (to.u + wx - x) / z + fx, dy: (to.v + wy - y) / z + fy } : {};
    f.darts.push({
      x,
      y,
      z: 6,
      at: to.at,
      u: to.u,
      v: to.v,
      part: to.part,
      ...past,
      power: gun?.power,
      reach: gun?.life && !gun.turn ? 1500 : 4200,
      fx,
      fy,
    });
  }
}
/** A nuke breaks open whatever is shut ahead of him. */
export function blast(f: Fall) {
  const q = shut(f);
  if (!q) return;
  for (const p of q.parts!)
    if (p.hp > 0) {
      p.hp = 0;
      p.pain = 1;
      f.events.push({ kind: q.kind === 'clench' ? 'fangBreak' : 'knotBurst', x: p.x, y: p.y });
    }
  if (q.kind === 'caul') {
    q.torn = 0;
    f.events.push({ kind: 'caulTear', x: 0, y: 0 });
  }
}
/** How fast his shots leave him, and how many seconds ahead his aim takes to a gate by itself. */
export const DART = 2300,
  SIGHT = 3.6;
export function step(
  f: Fall,
  h: { x: number; y: number; vx: number; vy: number; blow(from: number, what?: string): boolean; power?: number },
  dt: number,
) {
  f.events = [];
  if (f.done) return;
  const say = (kind: string, x = 0, y = 0) => f.events.push({ kind, x, y }),
    was = travel(f.t);
  f.t += dt;
  if ((f.rush -= dt) <= 0) {
    f.rush = 4;
    say('throatFall');
  }
  const now = travel(f.t),
    rush = (now - was) / dt;
  f.heat = ease((f.t - LONG + 9) / 9);
  for (const q of f.gates) {
    q.lead = when(q.at) - f.t;
    turnTo(q, f.t);
    if ((q.kind === 'rib' || q.kind === 'spokes') && !q.torn && stabbed(q.lead) > 0) {
      q.torn = 1e-3;
      say('spear');
    }
    for (const p of q.parts ?? []) p.pain = Math.max(0, p.pain - dt * 7);
    if (q.torn !== undefined) q.torn += dt;
    if (q.at <= now && q.at > was) {
      f.passed++;
      say('gullet', h.x, h.y);
      if (solid(q, h.x, h.y)) {
        h.blow(h.x, WHAT[q.kind]);
        // He goes through it all the same, and leaves a hole.
        if (q.kind === 'caul') {
          for (const p of q.parts!) p.hp = 0;
          q.torn = 0;
          say('caulTear');
        }
        if (q.kind === 'clots') {
          const [u, v] = own(q, h.x, h.y);
          for (const p of q.parts!) if (Math.hypot(u - p.x, v - p.y) < CLOT) p.hp = 0;
          say('knotBurst', h.x, h.y);
        }
        if (q.kind === 'clench') {
          const [u] = own(q, h.x, h.y);
          for (const p of q.parts!) if (p.hp > 0 && Math.abs(p.x - u) < FANG / 2 + 6) p.hp = 0;
          say('fangBreak', h.x, h.y);
        }
      }
    }
  }
  for (const d of f.darts) {
    // A shot flies on from where he is, so it closes in on a gate faster than he does. What it was aimed at may turn: it stays on it.
    const a = d.z,
      goal = d.part === undefined ? null : f.gates.find(q => q.at === d.at);
    if (goal?.spin) {
      const m = marks(goal).find(m => m[3] === d.part);
      if (m) {
        d.u = m[0];
        d.v = m[1];
      }
    }
    d.z += DART * dt;
    if (d.dx === undefined && d.z > d.at - now) {
      const z = Math.max(60, d.at - now),
        [X, Y] = where(f, d, z);
      d.dx = (X - d.x) / z;
      d.dy = (Y - d.y) / z;
    }
    for (const q of f.gates) {
      const z = q.at - now;
      if (d.gone || z < a - rush * dt || z > d.z) continue;
      const [x, y] = where(f, d, Math.max(0, z)),
        [wx, wy] = winding(now, z),
        X = x - wx,
        Y = y - wy,
        m = marks(q, X, Y)
          .filter(([mx, my, r]) => Math.hypot(X - mx, Y - my) < r + z * 0.006)
          .sort((p, r) => Math.hypot(X - p[0], Y - p[1]) - Math.hypot(X - r[0], Y - r[1]))[0];
      if (m) {
        const p = q.parts![m[3]];
        d.gone = true;
        p.pain = 1;
        p.hp -= harm(h, d);
        if (p.hp > 0) say(q.kind === 'clench' ? 'bone' : 'hit', X, Y);
        else if (q.kind === 'clench') say('fangBreak', X, Y);
        else {
          say('knotBurst', X, Y);
          if (!alive(q) && q.kind === 'caul') {
            q.torn = 0;
            say('caulTear');
          }
        }
      } else if (solid(q, X, Y)) {
        d.gone = true;
        say('blocked', X, Y);
      }
    }
    if (d.z > d.reach!) d.gone = true;
  }
  f.darts = f.darts.filter(d => !d.gone);
  if (f.t >= LONG) {
    f.done = true;
    say('swallow');
  }
}
/** What admin mode calls a hit. */
export const WHAT: Record<Gate['kind'], string> = {
  flap: 'Wall of the throat',
  caul: 'Skin across the throat',
  clench: 'Clenched teeth',
  clots: 'Hanging clot',
  gulp: 'Wall of the throat',
  rib: 'Stabbing rib',
  spokes: 'Turning ribs',
};

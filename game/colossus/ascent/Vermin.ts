// What lives on the giant's arm, as rules only: no drawing, no clock, no chance. Both come from the first act, for it is the same place.
// Climbers hang on the front of the arm as he does, heads up or down, and come for him along the skin. They gather themselves, then leap in a straight line: who moves aside lets them pass. Whatever shakes him off shakes them off as well, and the giant's claws and its burning blood make no difference between them and him.
// Flyers keep out in the air beside the arm and spit one slow lump at a time at where he is.
import { LEVELS, clamp, harm, touches, type Event, type Level, type Target } from '../../combat';
import { HALF } from './shape';
/** speed: along the skin. near: from how far it leaps. coil: how long it gathers itself, and how long before the end of that it has chosen its way. leap and fly: speed and seconds. rest: seconds until it can move again. above, below: where it comes into the picture, from his feet. */
export const CLIMBER = {
  hp: 3,
  speed: 76,
  near: 82,
  coil: 0.5,
  lock: 0.2,
  leap: 235,
  fly: 0.46,
  rest: 0.75,
  r: 7.5,
  hit: 13,
  above: 206,
  below: -112,
};
export interface Climber {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Which way its head points, in radians. */
  a: number;
  mode: 'climb' | 'coil' | 'leap' | 'rest' | 'off';
  t: number;
  hp: number;
  pain: number;
  /** How far its arms have moved. */
  gait: number;
  look: 'reaper' | 'spine' | 'hanged';
  gone?: boolean;
}
export const climber = (id: number, x: number, y: number, down: boolean): Climber => ({
  id,
  x,
  y,
  vx: 0,
  vy: 0,
  a: down ? -Math.PI / 2 : Math.PI / 2,
  mode: 'climb',
  t: 0,
  hp: CLIMBER.hp,
  pain: 0,
  gait: id,
  look: (['reaper', 'spine', 'hanged'] as const)[id % 3],
});
/** Turns a towards b by no more than d. */
const towards = (a: number, b: number, d: number) => {
  const q = Math.atan2(Math.sin(b - a), Math.cos(b - a));
  return a + clamp(q, -d, d);
};
/** Shots that reach something round. True when it dies. */
function shot(
  f: { x: number; y: number; hp: number; pain: number; gone?: boolean },
  r: number,
  h: Target,
  events: Event[],
) {
  for (const s of h.shots)
    if (!s.dead && !f.gone && Math.hypot(s.x - f.x, s.y - f.y) < r + (s.wide ?? 0)) {
      s.dead = true;
      f.hp -= harm(h, s);
      f.pain = 1;
      events.push({ kind: 'hit', x: s.x, y: s.y });
      if (f.hp <= 0) {
        f.gone = true;
        events.push({ kind: 'enemyDie', x: f.x, y: f.y });
      }
    }
  return !!f.gone;
}
/** It loses its hold and falls out of the picture. */
export function thrown(f: Climber, events: Event[], vx = 0) {
  if (f.mode === 'off') return;
  f.mode = 'off';
  f.t = 0;
  f.vx = vx || (f.id % 2 ? 40 : -40);
  f.vy = 90;
  events.push({ kind: 'shaken', x: f.x, y: f.y });
}
export function crawl(f: Climber, all: Climber[], h: Target, level: Level, dt: number, events: Event[]) {
  const C = CLIMBER,
    L = LEVELS[level],
    hy = h.y + 23,
    dx = h.x - f.x,
    dy = hy - f.y,
    far = Math.hypot(dx, dy);
  f.t += dt;
  f.pain = Math.max(0, f.pain - dt * 6);
  const go = (m: Climber['mode']) => {
    f.mode = m;
    f.t = 0;
  };
  if (f.mode === 'off') {
    f.vy -= 620 * dt;
    f.a += dt * (f.id % 2 ? 5 : -5);
    f.x += f.vx * dt;
    f.y += f.vy * dt;
    if (f.y < h.y - 190) f.gone = true;
    return;
  }
  if (f.mode === 'climb') {
    /* Not straight at him: each has a side it likes, so that two never come as one. */
    const side = (f.id % 2 ? 1 : -1) * 26 * Math.min(1, far / 160),
      want = Math.atan2(dy, dx + side);
    let ax = Math.cos(want),
      ay = Math.sin(want);
    for (const o of all)
      if (o !== f && o.mode !== 'off') {
        const q = Math.hypot(f.x - o.x, f.y - o.y);
        if (q < 46) {
          ax += ((f.x - o.x) / (q || 1)) * (1 - q / 46) * 1.6;
          ay += ((f.y - o.y) / (q || 1)) * (1 - q / 46) * 1.6;
        }
      }
    f.a = towards(f.a, Math.atan2(ay, ax), 3.4 * dt);
    /* It climbs as he does, in heaves. */
    const v = C.speed * (1 + 0.45 * Math.sin(f.gait * 2));
    f.vx = Math.cos(f.a) * v;
    f.vy = Math.sin(f.a) * v;
    f.gait += (v * dt) / 9;
    if (far < C.near && f.t > 0.5) {
      go('coil');
      events.push({ kind: 'enemyWake', x: f.x, y: f.y });
    }
  } else if (f.mode === 'coil') {
    const long = C.coil * L.warn;
    f.vx = f.vy = 0;
    if (f.t < long - C.lock) f.a = towards(f.a, Math.atan2(dy, dx), 9 * dt);
    if (f.t >= long) {
      f.vx = Math.cos(f.a) * C.leap;
      f.vy = Math.sin(f.a) * C.leap;
      go('leap');
    }
  } else if (f.mode === 'leap') {
    if (f.t > C.fly) {
      f.vx = f.vy = 0;
      go('rest');
    }
  } else if (f.t > C.rest * (0.5 + 0.5 * L.rest)) go('climb');
  f.x = clamp(f.x + f.vx * dt, 10 - HALF, HALF - 10);
  f.y += f.vy * dt;
  if (touches(h, f.x, f.y, C.r)) h.blow(f.x, 'Climber');
  shot(f, C.hit, h, events);
  if (Math.abs(dy) > 420) f.gone = true;
}
/** x: how far from the skin it keeps, and high: from his middle, by place. aim: how long it swells before it spits, and lock: how long before that it no longer follows him. */
export const FLYER = {
  hp: 4.5,
  at: [
    [-138, 112],
    [-236, -64],
  ] as [number, number][],
  first: 1.3,
  every: 2.9,
  aim: 0.7,
  lock: 0.16,
  speed: 128,
  r: 4,
  hit: 13,
};
export interface Flyer {
  id: number;
  /** Which of the places it keeps to. */
  place: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  mode: 'come' | 'hover' | 'swell';
  t: number;
  hp: number;
  pain: number;
  aim: [number, number];
  gone?: boolean;
}
export interface Spit {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  t: number;
  dead?: boolean;
}
export const flyer = (id: number, place: number, y: number): Flyer => ({
  id,
  place,
  x: -350,
  y: y + FLYER.at[place][1] * 1.3,
  vx: 0,
  vy: 0,
  mode: 'come',
  t: 0,
  hp: FLYER.hp,
  pain: 0,
  aim: [0, y],
});
export function flutter(f: Flyer, h: Target, level: Level, dt: number, spits: Spit[], events: Event[]) {
  const F = FLYER,
    L = LEVELS[level],
    [px, py] = F.at[f.place],
    tx = px + 12 * Math.sin(f.t * 1.3 + f.id),
    ty = h.y + 23 + py + 8 * Math.sin(f.t * 2.3 + f.id * 2);
  f.t += dt;
  f.pain = Math.max(0, f.pain - dt * 6);
  f.vx += clamp((tx - f.x) * 2.4 - f.vx, -300 * dt, 300 * dt);
  f.vy += clamp((ty - f.y) * 2.8 - f.vy, -340 * dt, 340 * dt);
  f.x += f.vx * dt;
  f.y += f.vy * dt;
  if (f.mode === 'come') {
    if (Math.abs(f.x - px) < 30) {
      f.mode = 'hover';
      f.t = F.every * L.rest - F.first;
    }
  } else if (f.mode === 'hover') {
    if (f.t > F.every * L.rest) {
      f.mode = 'swell';
      f.t = 0;
      events.push({ kind: 'enemyOpen', x: f.x, y: f.y });
    }
  } else {
    const long = F.aim * L.warn;
    if (f.t < long - F.lock) f.aim = [h.x, h.y + 23];
    if (f.t >= long) {
      const a = Math.atan2(f.aim[1] - f.y, f.aim[0] - f.x);
      spits.push({ id: f.id, x: f.x, y: f.y, vx: Math.cos(a) * F.speed, vy: Math.sin(a) * F.speed, t: 0 });
      events.push({ kind: 'enemyShot', x: f.x, y: f.y });
      f.vx -= Math.cos(a) * 90;
      f.vy -= Math.sin(a) * 90;
      f.mode = 'hover';
      f.t = 0;
    }
  }
  shot(f, F.hit, h, events);
}
/** What they have spat: it flies straight, and bursts on the skin. */
export function spit(s: Spit, h: Target, dt: number, events: Event[]) {
  s.t += dt;
  s.x += s.vx * dt;
  s.y += s.vy * dt;
  if (touches(h, s.x, s.y, FLYER.r)) {
    h.blow(s.x, 'Spat fire');
    s.dead = true;
  }
  if (s.x > -3 || s.t > 5) {
    s.dead = true;
    events.push({ kind: 'spatter', x: s.x, y: s.y });
  }
}

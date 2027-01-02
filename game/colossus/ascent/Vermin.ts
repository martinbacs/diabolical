// What lives on the giant's arm, as rules only: no drawing, no clock, no chance. Both come from the first act, for it is the same place.
// Climbers hang on the front of the arm as he does, heads up or down, and come for him along the skin. Whatever shakes him off shakes them off as well, and the giant's claws and its burning blood make no difference between them and him.
// Flyers keep out in the air beside the arm and spit one slow lump at a time at where he is.
import { LEVELS, clamp, harm, touches, type Event, type Level, type Target } from '../../combat';
import { HALF } from './shape';
// Three climbers, each with one thing to learn. The spine winds itself up and runs a long straight line over the skin: step out of the line. The reaper leaps, short and fast, and its two blades stick where it lands: then it takes double. The hanged one never comes straight at him: it crawls to a place over his head, lets go with its hands, hangs, and drops: do not stay under it.
export type Look = 'spine' | 'reaper' | 'hanged';
/** speed: along the skin. near: from how far it strikes. coil: how long it gathers itself, and lock: how long before the end of that it has chosen its way. leap and fly: speed and seconds of the blow. rest: seconds until it can move again. */
export const KINDS: Record<
  Look,
  { hp: number; speed: number; near: number; coil: number; lock: number; leap: number; fly: number; rest: number }
> = {
  spine: { hp: 2, speed: 84, near: 118, coil: 0.55, lock: 0.24, leap: 205, fly: 0.95, rest: 0.6 },
  reaper: { hp: 3, speed: 72, near: 82, coil: 0.5, lock: 0.2, leap: 245, fly: 0.44, rest: 1.15 },
  hanged: { hp: 4, speed: 92, near: 14, coil: 0.62, lock: 0.62, leap: 30, fly: 0.78, rest: 0.8 },
};
/** What they share. r: how close it hurts. hit: how close a shot has to come. above, below: where it comes into the picture, from his feet. over: how high above his middle the hanged one hangs. heavy: how fast it falls faster. lurks: how many seconds it waits behind a rock before it comes out by itself. */
export const CLIMBER = { r: 7.5, hit: 13, above: 206, below: -112, over: 92, heavy: 620, lurks: 5 };
export interface Climber {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Which way its head points, in radians. */
  a: number;
  /** lurk: behind a rock, with only what it strikes with around the edge. */
  mode: 'lurk' | 'climb' | 'coil' | 'leap' | 'rest' | 'off';
  t: number;
  hp: number;
  pain: number;
  /** How far its arms have moved. */
  gait: number;
  look: Look;
  /** 0 on the skin, 1 on top of a rock. */
  high: number;
  /** The rock it lurks behind. */
  den?: number;
  gone?: boolean;
}
export const climber = (id: number, x: number, y: number, down: boolean, look: Look = 'reaper'): Climber => ({
  id,
  x,
  y,
  vx: 0,
  vy: 0,
  a: down ? -Math.PI / 2 : Math.PI / 2,
  mode: 'climb',
  t: 0,
  hp: KINDS[look].hp,
  pain: 0,
  gait: id,
  look,
  high: 0,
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
  soft = 1,
) {
  for (const s of h.shots)
    if (!s.dead && !f.gone && Math.hypot(s.x - f.x, s.y - f.y) < r + (s.wide ?? 0)) {
      s.dead = true;
      f.hp -= harm(h, s) * soft;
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
/** The reaper's blades are fast in the skin: it can't turn to the one who shoots it. */
export const stuck = (f: Climber) => f.look === 'reaper' && f.mode === 'rest';
export function crawl(f: Climber, all: Climber[], h: Target, level: Level, dt: number, events: Event[]) {
  const C = KINDS[f.look],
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
    f.vy -= CLIMBER.heavy * dt;
    f.a += dt * (f.id % 2 ? 5 : -5);
    f.x += f.vx * dt;
    f.y += f.vy * dt;
    if (f.y < h.y - 190) f.gone = true;
    return;
  }
  const odd = f.id % 2 ? 1 : -1;
  if (f.mode === 'lurk') {
    /* It waits for him to come near under it, and strikes from there. If he gets past it, it comes after him. */
    if (f.t > 0.9 && far < C.near && dy < -14) {
      go('coil');
      events.push({ kind: 'enemyWake', x: f.x, y: f.y });
    } else if (dy > 0 || f.t > CLIMBER.lurks) go('climb');
  }
  if (f.mode === 'climb') {
    let want: number,
      ready = far < C.near;
    if (f.look === 'hanged') {
      /* Over his head; on the way up it goes wide around him. */
      const up = f.y - hy,
        round = up < CLIMBER.over * 0.6 ? Math.sign(f.x - h.x || odd) * 52 : 0,
        side = Math.abs(h.x + round) > HALF - 12 ? -round : round;
      want = Math.atan2(hy + CLIMBER.over + 8 - f.y, h.x + side - f.x);
      ready = Math.abs(dx) < C.near && up > CLIMBER.over * 0.75 && up < CLIMBER.over * 1.35;
    } else {
      /* Not straight at him: each has a side it likes, so that two never come as one. */
      want = Math.atan2(dy, dx + odd * 26 * Math.min(1, far / 160));
      if (f.look === 'spine') want += 0.5 * Math.sin(f.gait * 0.55) * Math.min(1, far / 150);
    }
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
    f.a = towards(f.a, Math.atan2(ay, ax), (f.look === 'hanged' ? 5 : 3.4) * dt);
    /* The spine pours itself along. The others climb as he does, in heaves. */
    const v = C.speed * (f.look === 'spine' ? 1 : 1 + 0.45 * Math.sin(f.gait * 2));
    f.vx = Math.cos(f.a) * v;
    f.vy = Math.sin(f.a) * v;
    f.gait += (v * dt) / 9;
    if (ready && f.t > 0.5) {
      go('coil');
      events.push({ kind: 'enemyWake', x: f.x, y: f.y });
    }
  } else if (f.mode === 'coil') {
    const long = C.coil * L.warn,
      drops = f.look === 'hanged';
    f.vx = f.vy = 0;
    if (drops) f.a = towards(f.a, -Math.PI / 2, 9 * dt);
    else if (f.t < long - C.lock) f.a = towards(f.a, Math.atan2(dy, dx), 9 * dt);
    if (f.t >= long) {
      f.vx = drops ? 0 : Math.cos(f.a) * C.leap;
      f.vy = drops ? -C.leap : Math.sin(f.a) * C.leap;
      go('leap');
    }
  } else if (f.mode === 'leap') {
    if (f.look === 'hanged') f.vy -= CLIMBER.heavy * dt;
    f.gait += (Math.hypot(f.vx, f.vy) * dt) / 9;
    /* It catches hold again a good way below him, and the spine turns where the arm ends. */
    if (f.t > C.fly || (f.look === 'spine' && Math.abs(f.x) > HALF - 11)) {
      f.vx = f.vy = 0;
      go('rest');
      if (f.look !== 'spine') events.push({ kind: 'skid', x: f.x, y: f.y });
    }
  } else if (f.mode === 'rest' && f.t > C.rest * (0.5 + 0.5 * L.rest)) go('climb');
  f.x = clamp(f.x + f.vx * dt, 10 - HALF, HALF - 10);
  f.y += f.vy * dt;
  if (touches(h, f.x, f.y, CLIMBER.r)) h.blow(f.x, 'Climber');
  shot(f, CLIMBER.hit, h, events, stuck(f) ? 2 : 1);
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

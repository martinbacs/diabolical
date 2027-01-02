// What lives inside the giant's arm, as rules only: no drawing, no clock, no chance. Nobody sees them before the claw opens the arm: every time it stabs itself, lava bats burst out of the wound.
// They shoot out into the air, out of his reach, take their places there and spit one small lump of fire at a time at where he is. They take turns, so there is always time between two lumps, and two hits kill one.
import { LEVELS, clamp, harm, touches, type Event, type Level, type Target } from '../../combat';
/** at: the places they keep to, from his middle. first and every: seconds to their first lump and between two. turns: seconds between lumps from two of them. aim: how long the fire rises in the throat, and lock: how long before the end of that it has chosen its way. burst: how long they are only carried by the blow. */
export const BAT = {
  hp: 2,
  at: [
    [-132, 100],
    [-214, -58],
    [-226, 62],
    [-148, -92],
  ] as [number, number][],
  first: 0.9,
  every: 2.5,
  turns: 0.7,
  aim: 0.6,
  lock: 0.14,
  speed: 132,
  r: 4,
  hit: 12,
  burst: 0.42,
};
export interface Bat {
  id: number;
  /** Which of the places it keeps to. */
  place: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  mode: 'burst' | 'come' | 'hover' | 'swell';
  t: number;
  hp: number;
  pain: number;
  aim: [number, number];
  /** How far its wings have beaten. */
  beat: number;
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
/** Out of a wound at the skin, at this height. */
export const bat = (id: number, place: number, y: number): Bat => {
  const a = [0.55, -0.4, 0.15, -0.75][place];
  return {
    id,
    place,
    x: -6,
    y,
    vx: -430 * Math.cos(a),
    vy: 430 * Math.sin(a),
    mode: 'burst',
    t: 0,
    hp: BAT.hp,
    pain: 0,
    aim: [0, y],
    beat: id * 0.37,
  };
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
/** ready: whether it is its turn to spit. */
export function flutter(
  f: Bat,
  h: Target,
  level: Level,
  dt: number,
  spits: Spit[],
  events: Event[],
  ready = true,
  calm = false,
) {
  const F = BAT,
    L = LEVELS[level],
    [px, py] = F.at[f.place],
    tx = px + 15 * Math.sin(f.t * 1.5 + f.id),
    ty = h.y + 23 + py + 10 * Math.sin(f.t * 2.3 + f.id * 2);
  f.t += dt;
  f.pain = Math.max(0, f.pain - dt * 6);
  /* Hard strokes while it climbs or has just burst out, and it glides while the fire rises. */
  f.beat += dt * (f.mode === 'burst' ? 6.5 : f.mode === 'swell' ? 2.6 : 3.6 + clamp(f.vy / 60, -0.8, 1.6));
  if (f.mode === 'burst') {
    f.vx *= 1 - 2.2 * dt;
    f.vy *= 1 - 2.2 * dt;
  } else {
    f.vx += clamp((tx - f.x) * 2.4 - f.vx, -420 * dt, 420 * dt);
    f.vy += clamp((ty - f.y) * 2.8 - f.vy, -460 * dt, 460 * dt);
  }
  f.x += f.vx * dt;
  f.y += f.vy * dt;
  if (f.mode === 'burst') {
    if (f.t > F.burst) {
      f.mode = 'come';
      f.t = 0;
    }
  } else if (f.mode === 'come') {
    if (Math.hypot(f.x - px, f.y - h.y - 23 - py) < 46 || f.t > 2.5) {
      f.mode = 'hover';
      f.t = F.every * L.rest - F.first;
    }
  } else if (f.mode === 'hover') {
    if (f.t > F.every * L.rest && ready && !calm) {
      f.mode = 'swell';
      f.t = 0;
      events.push({ kind: 'enemyOpen', x: f.x, y: f.y });
    }
  } else {
    const long = F.aim * L.warn;
    if (f.t < long - F.lock) f.aim = [h.x, h.y + 23];
    if (f.t >= long) {
      const a = Math.atan2(f.aim[1] - f.y, f.aim[0] - f.x);
      spits.push({
        id: f.id,
        x: f.x,
        y: f.y,
        vx: Math.cos(a) * F.speed,
        vy: Math.sin(a) * F.speed,
        t: 0,
      });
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
  if (touches(h, s.x, s.y, BAT.r)) {
    h.blow(s.x, 'Spat fire');
    s.dead = true;
  }
  if (s.x > -3 || s.t > 5) {
    s.dead = true;
    events.push({ kind: 'spatter', x: s.x, y: s.y });
  }
}

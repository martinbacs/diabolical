// The lava bats over the fires at the start of the giant's arm, as rules only: no drawing, no clock, no chance. They live in the burning wounds, and when a fire stands up it throws them out.
//   lavabat  the slow one: hangs in the air before or behind him, lets the fire rise in its throat and spits one lump at where he is    keep moving
//   swift    the fast one: sweeps over the whole picture and lets a lump fall ahead of him, turns outside, comes back                  look where it will land, slow down or hurry
// They take turns: two never breathe in at once. On the climb there are more of them, with rules for a wall: ascent/Bats.ts.
import { LEVELS, clamp, harm, touches, type Level, type Target } from '../../combat';
import type { Foe, Yard } from '../../enemies/Brood';
const { sin, cos, abs, sign, hypot, atan2, sqrt } = Math;
/** high: over the road. away: how far beside him it hangs. aim: how long the fire rises, lock: how long before the end of that it has chosen its way. lead: how much of his speed it reckons with: who runs on without a thought is hit, who slows down, turns or jumps is not. */
export const SLOW = {
  hp: 5,
  high: 121,
  away: 82,
  pace: 112,
  every: 1.7,
  aim: 0.6,
  lock: 0.14,
  speed: 165,
  lead: 0.6,
  r: 4,
};
/** aim: the same, as it flies. lead: how much of his own speed it reckons with. turn: so far beside him, outside the picture, it turns. passes: so often it crosses. */
export const SWIFT = {
  hp: 2,
  high: 128,
  pace: 205,
  aim: 0.34,
  rest: 0.35,
  lead: 0.95,
  keep: 0.3,
  down: 50,
  g: 300,
  r: 4,
  turn: 250,
  passes: 4,
};
/** Seconds they are only thrown upwards, and so long after one has begun to breathe in the next may. */
export const THROWN = 0.5,
  TURNS = 0.3;
/** How far to each side the picture surely goes: nothing is spat from further away. */
const SEEN = 160;
export const FLOCK_HP = { lavabat: SLOW.hp, swift: SWIFT.hp };
export type Bat = keyof typeof FLOCK_HP;
export const isBat = (k: string): k is Bat => k in FLOCK_HP;
export const body = (f: Foe): [number, number, number, boolean] => [f.x, f.y, f.kind === 'swift' ? 12 : 13, true];
/** How far the fire has risen in its throat, 0..1. */
export const risen = (f: Foe, level: Level) =>
  f.mode === 'swell' ? clamp(f.t / ((f.kind === 'swift' ? SWIFT : SLOW).aim * LEVELS[level].warn * 0.85), 0, 1) : 0;
/** Thrown out of a fire: `n` tells those of one fire apart. */
export function thrown(f: Foe, n: number): Foe {
  f.mode = 'burst';
  f.y = 24;
  f.vx = [50, -45, 95, -5, -90][n % 5];
  f.vy = 330 + 22 * (n % 3);
  return f;
}
/** aim[0]: the place it chose to spit at. from[0]: how far its wings have beaten, from[1]: its own height. n: how often the fast one has crossed, and which place the slow one keeps to. cool: until it may spit. */
export function flap(f: Foe, h: Target, w: Yard, dt: number, /** They are done here and fly off. */ leave = false) {
  const L = LEVELS[w.level],
    say = (kind: string, x = f.x, y = f.y) => w.events.push({ kind, x, y }),
    go = (m: string) => {
      f.mode = m;
      f.t = 0;
    },
    swift = f.kind === 'swift',
    K = swift ? SWIFT : SLOW,
    /* and a speed of its own, so that those of one fire don't fly as one */ pace =
      K.pace * (swift ? [1, 0.86, 1.1, 0.93][f.id % 4] : 1),
    /* Each keeps a height of its own. */ high = K.high + [0, 15, -5, 22][(swift ? f.id : f.n) % 4],
    steer = (vx: number, vy: number, a: number) => {
      f.vx += clamp(vx - f.vx, -a * dt, a * dt);
      f.vy += clamp(vy - f.vy, -a * dt, a * dt);
    },
    turn = () =>
      f.cool <= 0 &&
      !leave &&
      abs(f.x - h.x) < SEEN &&
      !w.foes.some(q => q !== f && !q.gone && isBat(q.kind) && q.mode === 'swell' && q.t < TURNS * L.warn);
  f.t += dt;
  f.cool -= dt;
  f.pain = Math.max(0, f.pain - dt * 6);
  /* Hard strokes while it climbs, and it glides while the fire rises. */
  f.from[0] +=
    dt * (f.mode === 'burst' ? 6.5 : f.mode === 'swell' ? 2.4 : (swift ? 4.6 : 3.3) + clamp(f.vy / 60, -0.8, 1.6));
  if (f.mode === 'burst') {
    f.vx *= 1 - 1.2 * dt;
    f.vy *= 1 - 2.3 * dt;
    if (f.t > THROWN) {
      f.cool = swift ? 0.25 : 0.7 + 0.35 * (f.id % 3);
      /* The fast ones first get out of the way, ahead of him, and come back at him. */
      f.dir = swift ? sign(f.x - h.x) || 1 : f.dir;
      go(swift ? 'cross' : 'hover');
    }
  } else if (f.mode === 'off') {
    steer(f.dir * pace, 190, 420);
    if (f.y > 290) f.gone = true;
  } else if (leave && f.mode !== 'swell') {
    f.dir = swift ? f.dir : sign(f.x - h.x) || 1;
    go('off');
  } else if (swift) {
    steer(f.dir * pace, (high + 9 * sin(f.t * 3 + f.id) - f.y) * 4, 700);
    if (f.mode === 'cross') {
      if ((f.x - h.x) * f.dir > SWIFT.turn) {
        if (++f.n >= SWIFT.passes) go('off');
        else f.dir = -f.dir;
      } else {
        /* It breathes in when the lump would come down where he will be, and never spits into a wound: whoever is over one can't get away. */
        const warn = SWIFT.aim * L.warn,
          fall = (sqrt(SWIFT.down ** 2 + 2 * SWIFT.g * (f.y - 14)) - SWIFT.down) / SWIFT.g,
          lands = f.x + f.dir * pace * (warn + SWIFT.keep * fall),
          he = h.x + clamp(h.vx, -130, 130) * SWIFT.lead * (warn + fall);
        if (abs(lands - he) < 18 && turn() && [-10, 0, 10].every(o => w.floor(lands + o, 1) !== -Infinity)) {
          go('swell');
          say('enemyOpen');
        }
      }
    } else if (f.t >= SWIFT.aim * L.warn) {
      w.bolts.push({
        x: f.x,
        y: f.y - 4,
        vx: f.dir * pace * SWIFT.keep,
        vy: -SWIFT.down,
        g: SWIFT.g,
        r: SWIFT.r,
        what: 'Spat fire',
      });
      say('enemyShot');
      f.cool = SWIFT.rest * L.rest;
      go('cross');
    }
  } else {
    /* One before him, the next behind. */
    const side = f.n % 2 ? -1 : 1,
      tx = h.x + side * (SLOW.away + 34 * (f.n >> 1)) + 14 * sin(f.from[0] * 0.5 + f.id),
      ty = high + 8 * sin(f.from[0] * 0.8 + f.id * 2);
    steer(clamp((tx - f.x) * 2.2, -pace, pace), (ty - f.y) * 3, 420);
    f.dir = sign(h.x - f.x) || f.dir;
    if (f.mode === 'hover') {
      if (turn()) {
        go('swell');
        say('enemyOpen');
      }
    } else {
      const long = SLOW.aim * L.warn;
      if (f.t < long - SLOW.lock) {
        const far = hypot(h.x - f.x, h.y + 20 - f.y) / SLOW.speed + SLOW.lock;
        f.aim = [h.x + clamp(h.vx, -130, 130) * far * SLOW.lead, h.y + 20];
      }
      if (f.t >= long) {
        const a = atan2(f.aim[1] - f.y, f.aim[0] - f.x);
        w.bolts.push({
          x: f.x,
          y: f.y,
          vx: cos(a) * SLOW.speed,
          vy: sin(a) * SLOW.speed,
          r: SLOW.r,
          what: 'Spat fire',
        });
        say('enemyShot');
        f.vx -= cos(a) * 80;
        f.vy -= sin(a) * 80;
        f.cool = SLOW.every * L.rest;
        go('hover');
      }
    }
  }
  f.x += f.vx * dt;
  f.y += f.vy * dt;
  if (touches(h, f.x, f.y, 7)) h.blow(f.x, 'Lava bat');
  const [x, y, r] = body(f);
  for (const b of h.shots)
    if (!b.dead && !f.gone && hypot(b.x - x, b.y - y) < r + (b.wide ?? 0)) {
      b.dead = true;
      f.hp -= harm(h, b);
      f.pain = 1;
      say('hit', b.x, b.y);
      if (f.hp <= 0) {
        f.gone = f.slain = true;
        say('enemyDie');
      }
    }
}

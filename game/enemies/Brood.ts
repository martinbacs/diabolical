// The Saint's children, as rules: no drawing, no clock, no randomness. Plain data, fixed steps.
import { LEVELS, clamp, ease, harm, touches, type Event, type Level, type Target } from '../combat';
import type { Kind, Spawn } from '../zone/level';
import { FIRST, VERMIN_HP, isPest, stir, weakness } from '../colossus/vermin/Vermin';
import { FLOCK_HP, body, flap, isBat } from '../colossus/vermin/Flock';
export interface Foe {
  id: number;
  kind: Kind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  dir: number;
  hp: number;
  mode: string;
  t: number;
  cool: number;
  n: number;
  aim: [number, number];
  from: [number, number];
  pain: number;
  ground: boolean;
  /** 1 far in the background, 0 beside the hero */
  depth: number;
  /** hangs on the cord of the matron with this id, and dies with her */
  tied?: number;
  /** a moth that stays up and spits: how many it has left before it dives like the others */
  spits?: number;
  gone?: boolean;
  slain?: boolean;
}
export interface Bolt {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  dead?: boolean;
  /** how fast it falls */
  g?: number;
  /** its name, if it isn't spit */
  what?: string;
  /** can be shot apart, and by how much */
  hp?: number;
}
const HP: Record<Kind, number> = {
  husk: 3,
  moth: 3,
  throat: 22,
  cocoon: 9,
  bearer: 5,
  matron: 64,
  ...VERMIN_HP,
  ...FLOCK_HP,
};
/** How large they are, against how they were first carved. Two sizes of body: the starved ones are small and fall at once, the heavy ones look heavy and take it. */
export const SMALL = 0.8,
  LEAN = 0.68;
export const size = (k: Kind) => (k === 'husk' || k === 'bearer' || k === 'moth' ? LEAN : SMALL);
export const MOUTH = 26,
  TALL = 172;
/** The bearer walks upright with a burning coal in its upturned jaws. It leans back, throws the coal in a slow arc at where he stands, and then has to cough up the next. fly: seconds in the air. */
export const BEARER = { walk: 36, near: 70, from: 178, lean: 0.75, tired: 1.5, fly: 1.05, g: 340, high: 40 };
/** The matron, the one the others come from. She drags a womb between her hands and bears husks as long as she lives, each on a cord, never more than most at once. They live through her: kill her, and all of them drop. So whoever shoots her children first never gets done. Her bones and her skull stop every shot; only the womb takes them.
 * Near her she rears up, and her hands come down where he stood: step back, leap it, or stay and shoot, for a womb that is bared like that takes twice as much. bear: seconds she squats first, every: seconds between two. rear: seconds on her hind hands, tired: and bent over afterwards. near: this close she rears. reach, half, high: where her hands land, how far to each side, and how high it hurts. */
export const MATRON = {
  walk: 19,
  bear: 0.7,
  every: 2.3,
  most: 3,
  near: 66,
  rear: 0.8,
  tired: 1.05,
  reach: 36,
  half: 27,
  high: 15,
  bare: 2,
  womb: 17,
  up: 11,
};
/** How far up she stands, 0..1. */
export const reared = (f: Foe, level: Level) => {
  const long = MATRON.rear * LEVELS[level].warn;
  return f.kind !== 'matron'
    ? 0
    : f.mode === 'rear'
      ? ease(f.t / (long * 0.55)) * (1 - ease((f.t - long + 0.1) / 0.1))
      : 0;
};
/** A moth with fire in its belly hangs higher up than the others, hardly beating its wings. It rears upright, the coal swells under it, and it spits that straight at where he is; three times, and then it dives. every: seconds between two, rear: seconds upright first, high: how far over him it hangs, side: how far beside him, speed: of the spit. */
export const SPITTER = { many: 3, every: 0.9, rear: 0.7, high: 122, side: 92, speed: 135, belly: 9 };
/** A cocoon is let down on its cord from above the picture, this far. */
const LOWERED = 80;
/** A husk that leaps up out of a pit, and how fast it comes: high enough over the edge, and down where it was sent. */
const OUT = { deep: 70, up: 360, long: 0.914 };
export function hatch(id: number, s: Spawn, hero: number): Foe {
  const f = born(id, s, hero);
  if (s.kind === 'cocoon') f.y += LOWERED;
  if (s.out === undefined) return f;
  return {
    ...f,
    x: s.out,
    y: -OUT.deep,
    mode: 'leap',
    vy: OUT.up,
    vx: (s.x - s.out) / OUT.long,
    dir: Math.sign(s.x - s.out),
  };
}
const born = (id: number, s: Spawn, hero: number): Foe => ({
  id,
  kind: s.kind,
  x: s.x,
  y: s.y ?? (s.kind === 'moth' ? 118 : 0),
  vx: 0,
  vy: 0,
  dir: hero < s.x ? -1 : 1,
  hp: HP[s.kind],
  mode: isPest(s.kind)
    ? FIRST[s.kind]
    : isBat(s.kind)
      ? s.kind === 'swift'
        ? 'cross'
        : 'hover'
      : s.kind === 'bearer' || s.kind === 'matron'
        ? 'walk'
        : s.deep
          ? 'far'
          : s.kind === 'husk'
            ? 'run'
            : s.kind === 'moth'
              ? s.hover
                ? 'hover'
                : 'drift'
              : s.kind === 'throat'
                ? 'shut'
                : 'hang',
  t: 0,
  cool: 0,
  n: 0,
  aim: [hero, 14],
  from: [s.x, s.y ?? 118],
  pain: 0,
  ground: false,
  depth: s.deep ? 1 : 0,
  ...(s.hover ? { spits: SPITTER.many, cool: 0.7 } : {}),
});
/** One moth of a flock that flies left, low between a and b. */
export const flier = (id: number, x: number, low: number, a: number, b: number, speed: number): Foe => ({
  ...hatch(id, { kind: 'moth', x, y: 160 }, x - 1),
  mode: 'swoop',
  hp: 1,
  vx: -speed,
  aim: [0, low],
  from: [a, b],
});
/** One that comes from behind and flies right: level at low until climb, and then up to high. */
export const chaser = (id: number, x: number, low: number, climb: number, high: number, speed: number): Foe => ({
  ...flier(id, x, high, climb, climb + 150, -speed),
  dir: 1,
  aim: [high - low, high],
});
/** Where a foe can be hurt, and whether it is open now. */
export function heart(f: Foe): [number, number, number, boolean] | null {
  if (isPest(f.kind)) return weakness(f);
  if (isBat(f.kind)) return body(f);
  if (f.depth > 0.12) return null;
  if (f.kind === 'husk') return [f.x, f.y + 13, 11, true];
  if (f.kind === 'bearer') return [f.x, f.y + 22, 11.5, true];
  if (f.kind === 'moth') return [f.x, f.y, f.mode === 'swoop' ? 13 : 10.5, true];
  if (f.kind === 'cocoon') return [f.x, f.y - 17, 12.5, true];
  if (f.kind === 'matron')
    return [f.x - f.dir * 3, f.y + MATRON.womb + (f.mode === 'rear' ? MATRON.up * ease(f.t / 0.4) : 0), 12.5, true];
  return [f.x, f.y + 23, 13, f.mode !== 'shut'];
}
/** A bone as thick as it is drawn: from one point to another, and how thick. */
export type Bone = [number, number, number, number, number];
/** What of it can be shot, beside its heart: the coal thrower from its hips to its jaws, the runner from end to end. */
export const flesh = (f: Foe): Bone | null =>
  f.kind === 'bearer'
    ? [f.x, f.y + 13, f.x, f.y + 31, 9.5]
    : f.kind === 'husk'
      ? [f.x - 7, f.y + 14, f.x + 7, f.y + 14, 9]
      : null;
/** The matron's ribs and jaws, which stop every shot, as she holds them: level while she walks, tipped up when she rears. */
export function ribs(f: Foe, level: Level): Bone {
  const up = reared(f, level),
    fell = f.mode === 'spent' ? 1 - ease((f.t - 0.35) / 0.5) : 0,
    a = up * 0.62 - fell * 0.2 - 0.06,
    x = f.x - f.dir * (up * 7 - fell * 4),
    y = f.y + 43 + up * 12 - fell * 8,
    c = Math.cos(a) * f.dir,
    s = Math.sin(a);
  return [x - 15 * c, y - 15 * s, x + 17 * c, y + 17 * s, 9];
}
/** What hurts him when he touches it. */
export const limbs = (f: Foe, level: Level): Bone[] =>
  f.kind === 'bearer'
    ? [[f.x, f.y + 9, f.x, f.y + 30, 5]]
    : f.kind === 'husk'
      ? [[f.x - 7, f.y + 13, f.x + 7, f.y + 13, 6.5]]
      : f.kind === 'matron'
        ? [
            [f.x, f.y + 22, f.x, f.y + 22, 12],
            [...(ribs(f, level).slice(0, 4) as [number, number, number, number]), 6],
          ]
        : [];
const along = ([x1, y1, x2, y2]: Bone, k: number) => [x1 + (x2 - x1) * k, y1 + (y2 - y1) * k] as const;
const brushes = (h: Target, b: Bone) => [0, 0.25, 0.5, 0.75, 1].some(k => touches(h, ...along(b, k), b[4]));
/** How far a point is from the middle of a bone. */
const off = (b: Bone, x: number, y: number) => {
  const X = b[2] - b[0],
    Y = b[3] - b[1],
    k = clamp(((x - b[0]) * X + (y - b[1]) * Y) / (X * X + Y * Y || 1), 0, 1);
  return Math.hypot(x - b[0] - X * k, y - b[1] - Y * k);
};
export interface Yard {
  foes: Foe[];
  bolts: Bolt[];
  events: Event[];
  level: Level;
  floor: (x: number, y: number) => number;
  /** ids of the newly born */
  next: () => number;
  /** a wind towards something that breathes in, units a second */
  pull?: number;
}
/** A blast reaches everything small around a point. all: a nuke, which nothing shuts out. Otherwise what the shot struck itself is left alone. */
export function scorch(w: Pick<Yard, 'foes' | 'events'>, x: number, y: number, r: number, harm: number, all = false) {
  for (const f of w.foes) {
    if (f.gone) continue;
    const o = heart(f) ?? (all ? ([f.x, f.y + 14, 0, true] as const) : null);
    if (!o) continue;
    const d = Math.hypot(o[0] - x, o[1] - y);
    if (d > r + o[2] || (!all && (!o[3] || d < o[2] + 4))) continue;
    f.hp -= harm;
    f.pain = 1;
    w.events.push({ kind: 'hit', x: o[0], y: o[1] });
    if (f.hp <= 0) {
      f.gone = f.slain = true;
      w.events.push({ kind: 'enemyDie', x: o[0], y: o[1] });
    }
  }
  w.foes = w.foes.filter(f => !f.gone);
}
export function live(f: Foe, h: Target, w: Yard, dt: number) {
  if (isPest(f.kind)) return stir(f, h, w, dt);
  if (isBat(f.kind)) return flap(f, h, w, dt);
  const L = LEVELS[w.level],
    say = (kind: string, x = f.x, y = f.y) => w.events.push({ kind, x, y }),
    go = (m: string) => {
      f.mode = m;
      f.t = 0;
    };
  f.t += dt;
  f.pain = Math.max(0, f.pain - dt * 6);
  f.cool -= dt;
  if (f.tied !== undefined && !w.foes.some(m => m.id === f.tied && !m.gone)) {
    f.gone = f.slain = true;
    say('enemyDie', f.x, f.y + 13);
    return;
  }
  if (f.kind === 'husk') {
    if (f.mode === 'run') {
      const dx = h.x - f.x;
      if (f.ground && Math.sign(dx) !== f.dir && Math.abs(dx) > 58) f.dir = Math.sign(dx) || 1;
      f.vx += clamp(f.dir * 82 - f.vx, -300 * dt, 300 * dt);
      const pit = f.ground && w.floor(f.x + f.dir * 14, f.y + 1) === -Infinity;
      if (pit) {
        f.vy = 230;
        f.vx = f.dir * 125;
        f.ground = false;
        go('leap');
      } else if (f.ground && Math.abs(dx) < 74 && dx * f.dir > 18 && f.cool <= 0) {
        f.vx = 0;
        go('coil');
        say('enemyWake');
      }
    } else if (f.mode === 'coil') {
      f.vx = 0;
      if (f.t > 0.34 * L.warn) {
        const d = clamp(Math.abs(h.x - f.x), 40, 96);
        f.vy = 205;
        f.vx = (f.dir * d) / ((2 * 205) / 620);
        f.ground = false;
        go('leap');
      }
    } else if (f.ground) {
      f.cool = 0.8 * L.rest + 0.3;
      go('run');
    }
    f.x += f.vx * dt;
    const under = w.floor(f.x, f.y + 0.5);
    if (f.ground && under < f.y - 3) f.ground = false;
    if (!f.ground) {
      f.vy -= 620 * dt;
      f.y += f.vy * dt;
      if (f.vy <= 0 && f.y <= under) {
        f.y = under;
        f.vy = 0;
        f.ground = true;
      }
    } else f.y = under;
    if (f.y < -110) f.gone = true;
    if (limbs(f, w.level).some(b => brushes(h, b))) h.blow(f.x, 'Husk');
  } else if (f.kind === 'moth') {
    if (f.mode === 'far') {
      // out of the picture, straight at where the hero was
      const long = 1.35 * L.warn,
        k = Math.min(1, f.t / long);
      if (k < 0.55) f.aim = [h.x, h.y + 14];
      if (f.n === 0 && k > 0.5) {
        f.n = 1;
        say('enemyDive');
      }
      const e = k * k;
      f.x = f.from[0] + (f.aim[0] - f.from[0]) * e;
      f.y = f.from[1] + (f.aim[1] - f.from[1]) * e + Math.sin(k * 9) * 7 * (1 - k);
      f.depth = 1 - k;
      if (k >= 1) {
        if (Math.abs(h.x - f.aim[0]) < 17 && Math.abs(h.y + 14 - f.aim[1]) < 24)
          h.blow(f.aim[0] - f.dir, 'Moth from the background');
        f.depth = 0;
        f.n = 0;
        f.cool = 1.2;
        f.vy = 120;
        f.vx = f.dir * 60;
        go(f.spits ? 'hover' : 'drift');
      }
      return;
    }
    if (f.mode === 'swoop') {
      // one of a flock: low between the two marks, high before and after
      const [a, b] = f.from,
        on = f.vx > 0,
        out = on ? Math.max(0, f.x - b) : Math.max(0, f.x - b, a - f.x),
        under = on ? f.aim[0] * (1 - ease((f.x - a) / 45)) : 0;
      f.x += f.vx * dt;
      f.y = f.aim[1] - under + 105 * ease(out / 125) + Math.sin(f.t * 7 + f.id) * 2.5;
      f.vy = 0;
      if (on ? f.x > b + 210 : f.x < a - 210) f.gone = true;
      if (touches(h, f.x, f.y, 5.5)) h.blow(f.x, 'Flock');
    } else {
      if (f.mode === 'hover' || f.mode === 'spew') {
        const S = SPITTER,
          /* it stays on the side it is on, so that its spit always comes slanting */ side = Math.sign(f.x - h.x) || 1,
          still = f.mode === 'spew' ? 0.25 : 1,
          tx = h.x + side * (S.side + (f.id % 3) * 12 + 10 * Math.sin(f.t * 0.9 + f.id)),
          ty = Math.min(150, Math.max(h.y, 0) + S.high) + Math.sin(f.t * 1.7 + f.id) * 6;
        f.vx += clamp(clamp((tx - f.x) * 1.5, -115, 115) * still - f.vx, -240 * dt, 240 * dt);
        f.vy += clamp((ty - f.y) * 2 * still - f.vy, -240 * dt, 240 * dt);
        f.dir = Math.sign(h.x - f.x) || 1;
        if (f.mode === 'hover') {
          if (f.cool <= 0 && Math.abs(h.x - f.x) < 150) {
            go('spew');
            say('enemyWake');
          }
        } else {
          const long = S.rear * L.warn;
          if (f.t < long - 0.1) f.aim = [h.x, h.y + 14];
          if (f.t > long) {
            const y = f.y - S.belly,
              a = Math.atan2(f.aim[1] - y, f.aim[0] - f.x);
            w.bolts.push({
              x: f.x,
              y,
              vx: Math.cos(a) * S.speed,
              vy: Math.sin(a) * S.speed,
              r: 2.8,
              what: 'Spat ember',
            });
            say('enemyShot', f.x, y);
            f.spits!--;
            f.cool = f.spits ? S.every * L.rest : 0.9;
            go(f.spits ? 'hover' : 'drift');
          }
        }
      } else if (f.mode === 'drift') {
        const side = f.id % 2 ? 1 : -1,
          tx = h.x + side * (78 + 16 * Math.sin(f.t * 1.3)),
          ty = Math.max(h.y, 0) + 92 + Math.sin(f.t * 3.1 + f.id) * 10;
        f.vx += clamp((tx - f.x) * 2.2 - f.vx, -260 * dt, 260 * dt);
        f.vy += clamp((ty - f.y) * 2.6 - f.vy, -320 * dt, 320 * dt);
        f.dir = Math.sign(h.x - f.x) || 1;
        if (f.t > 1.1 * L.rest + 0.6 + (f.id % 3) * 0.25 && f.cool <= 0 && Math.abs(h.x - f.x) < 150) {
          go('lock');
          say('enemyDive');
        }
      } else if (f.mode === 'lock') {
        f.vx *= 1 - 6 * dt;
        f.vy *= 1 - 6 * dt;
        if (f.t < 0.42 * L.warn) f.aim = [h.x, h.y + 14];
        f.dir = Math.sign(f.aim[0] - f.x) || 1;
        if (f.t > 0.62 * L.warn) {
          const a = Math.atan2(f.aim[1] - f.y, f.aim[0] - f.x);
          f.vx = Math.cos(a) * 245;
          f.vy = Math.sin(a) * 245;
          go('dive');
        }
      } else {
        const low = Math.max(0, w.floor(f.x, Math.max(f.y, 0))) + 9;
        if (f.y < low && f.vy < 0) f.vy = 40;
        if (f.t > 0.62) {
          f.vy += 420 * dt;
          f.vx *= 1 - 1.5 * dt;
        }
        if (f.t > 1.05) {
          f.cool = 0.5;
          go('drift');
        }
      }
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      if (touches(h, f.x, f.y, 5.5)) h.blow(f.x, 'Moth');
    }
  } else if (f.kind === 'throat') {
    f.y = w.floor(f.x, f.y + 6);
    const near = Math.abs(h.x - f.x) < 185;
    f.dir = Math.sign(h.x - f.x) || 1;
    if (f.mode === 'shut') {
      if (f.t > 0.8 * L.rest + 0.35 && near) {
        f.n = 0;
        go('open');
        say('enemyOpen');
      }
    } else if (f.mode === 'open') {
      if (f.t < 0.6 * L.warn) f.aim = [h.x, h.y + 14];
      if (f.t > 0.85 * L.warn) go('spit');
    } else if (f.mode === 'spit') {
      const shots = w.level === 'normal' ? 3 : 4;
      if (f.t > f.n * 0.17) {
        const a = Math.atan2(f.aim[1] - f.y - MOUTH, f.aim[0] - f.x) + (f.n - (shots - 1) / 2) * 0.13;
        w.bolts.push({ x: f.x, y: f.y + MOUTH, vx: Math.cos(a) * 165, vy: Math.sin(a) * 165, r: 3 });
        f.n++;
        say('enemyShot', f.x, f.y + MOUTH);
      }
      if (f.n >= shots) go('gape');
    } else if (f.t > 0.75) go('shut');
    if (touches(h, f.x, f.y + 11, 8)) h.blow(f.x, 'Throat');
  } else if (f.kind === 'bearer') {
    f.y = w.floor(f.x, f.y + 6);
    const dx = h.x - f.x,
      far = Math.abs(dx);
    if (f.mode !== 'lean') f.dir = Math.sign(dx) || 1;
    if (f.mode === 'walk') {
      const next = f.x + f.dir * 12,
        ok = far > BEARER.near && Math.abs(w.floor(next, f.y + 6) - f.y) < 8;
      f.vx = ok ? f.dir * BEARER.walk : 0;
      f.x += f.vx * dt;
      if (f.t > 0.5 && f.cool <= 0 && far < BEARER.from) {
        f.vx = 0;
        go('lean');
        say('enemyWake');
      }
    } else if (f.mode === 'lean') {
      const long = BEARER.lean * L.warn;
      if (f.t < long - 0.12) f.aim = [h.x, Math.max(0, h.y)];
      if (f.t > long) {
        const T = BEARER.fly,
          x = f.x + f.dir * 5,
          y = f.y + BEARER.high,
          tx = f.aim[0] - x,
          ty = f.aim[1] + 6 - y;
        w.bolts.push({ x, y, vx: tx / T, vy: ty / T + (BEARER.g * T) / 2, r: 3.8, g: BEARER.g, what: 'Thrown coal' });
        say('coal', x, y);
        go('spent');
      }
    } else if (f.t > BEARER.tired * (0.5 + 0.5 * L.rest)) {
      f.cool = 0.25;
      go('walk');
    }
    if (limbs(f, w.level).some(b => brushes(h, b))) h.blow(f.x, 'Bearer');
  } else if (f.kind === 'matron') {
    f.y = w.floor(f.x, f.y + 6);
    const dx = h.x - f.x,
      far = Math.abs(dx),
      kids = w.foes.filter(k => k.tied === f.id && !k.gone).length,
      free = f.mode === 'walk';
    if (free) {
      if (far > 14) f.dir = Math.sign(dx) || 1;
      const next = f.x + f.dir * 30,
        ok = far > 34 && Math.abs(w.floor(next, f.y + 6) - f.y) < 8;
      f.vx = ok ? f.dir * MATRON.walk : 0;
      f.x += f.vx * dt;
      if (far < MATRON.near && h.y < 70 && f.t > 0.35) {
        f.vx = 0;
        go('rear');
        say('enemyOpen', f.x, f.y + 40);
      } else if (f.cool <= 0 && kids < MATRON.most && far < 230) {
        f.vx = 0;
        go('bear');
        say('warn');
      }
    } else if (f.mode === 'bear') {
      if (f.t > MATRON.bear * L.warn) {
        const c = hatch(w.next(), { kind: 'husk', x: f.x - f.dir * 6, y: f.y + 10 }, h.x);
        c.tied = f.id;
        c.mode = 'leap';
        c.vy = 175;
        c.vx = f.dir * 62;
        w.foes.push(c);
        say('cocoon', f.x, f.y + 14);
        f.cool = MATRON.every * L.rest;
        go('walk');
      }
    } else if (f.mode === 'rear') {
      if (f.t > MATRON.rear * L.warn) {
        const at = f.x + f.dir * MATRON.reach;
        say('slam', at, f.y);
        if (Math.abs(h.x - at) < MATRON.half && h.y < f.y + MATRON.high) h.blow(at - f.dir, "The matron's hands");
        go('spent');
      }
    } else if (f.t > MATRON.tired * (0.5 + 0.5 * L.rest)) go('walk');
    if (limbs(f, w.level).some(b => brushes(h, b))) h.blow(f.x, 'Matron');
    // What hits bone first is lost.
    const bone = ribs(f, w.level);
    for (const b of h.shots)
      if (!b.dead && off(bone, b.x, b.y) < bone[4]) {
        b.dead = true;
        say('blocked', b.x, b.y);
      }
  } else {
    // cocoon
    if (f.mode === 'hang') {
      const left = f.y - f.from[1];
      f.y -= Math.min(left, clamp(left * 5, 12, 170) * dt);
      if (left < 4 && Math.abs(h.x - f.x) < 66) {
        go('tear');
        say('warn');
      }
    } else if (f.t > 0.6 * L.warn) {
      f.gone = true;
      say('cocoon', f.x, f.y - 26);
      const c = hatch(w.next(), { kind: 'husk', x: f.x, y: f.y - 40 }, h.x);
      c.mode = 'leap';
      c.vy = -20;
      w.foes.push(c);
    }
    if (touches(h, f.x, f.y - 21, 9.5)) h.blow(f.x, 'Cocoon');
  }
  // Shots that reach it.
  const o = heart(f),
    body = flesh(f);
  if (o)
    for (const b of h.shots)
      if (
        !b.dead &&
        (Math.hypot(b.x - o[0], b.y - o[1]) < o[2] + (b.wide ?? 0) ||
          (body && off(body, b.x, b.y) < body[4] + (b.wide ?? 0)))
      ) {
        b.dead = true;
        if (o[3]) {
          f.hp -= harm(h, b) * (f.kind === 'matron' && f.mode === 'rear' ? MATRON.bare : 1);
          f.pain = 1;
          say('hit', b.x, b.y);
        } else say('blocked', b.x, b.y);
        if (f.hp <= 0) {
          f.gone = f.slain = true;
          say('enemyDie', o[0], o[1]);
          if (f.kind === 'matron') say('ramDie', o[0], o[1]);
          break;
        }
      }
}

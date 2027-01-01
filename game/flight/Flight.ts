// The flight, as rules only: a bike with a black star in it, in a shaft that tips over. No drawing, no clock.
//
// THE ONE BUTTON. Held, the star crushes him to almost nothing. He fits through what would tear him apart, and shots that
// come near are pulled into a ring around him instead of hitting. He flies just as freely as when he is whole, but it takes his breath
// and he can't shoot. Let go, or run out of breath, and he bursts back to his size where he is, and all he caught flies where he aims.
//
// THE SHAFT TIPS. Down is always down on the screen; only the way he is going turns.
// Nothing about the controls ever changes: up is up, whole or crushed, whichever way the shaft lies.
//
// x, y: on the screen, 0,0 in the middle. u, w: along the shaft the way he is going, and across it. `way` is the angle between the two.
import { LEVELS, clamp, ease, type Event, type Level } from '../combat';
import type { Keys } from '../player/Hero';
const { sin, cos, hypot, min, max, abs, PI, sign } = Math;

/** Half of what one sees, upright and sideways. */
export const HALF = 120,
  WIDE = (HALF * 16) / 9;
/** What he does. big and tiny: how much room he needs along and across. core: what shots must touch. */
export const BIKE = {
  fast: 172,
  gain: 1500,
  tiny: 0.2,
  shrink: 0.07,
  grow: 0.3,
  along: 30,
  across: 26,
  core: 8,
  nimble: 2400,
  full: 0.55,
  /** seconds of breath, seconds to get it back, and how much he needs again once he has run out */
  lasts: 2.3,
  rests: 1.6,
  again: 0.35,
  reach: 40,
  catches: 6,
  gap: 5 / 60,
  shot: 430,
};
/** The three ways the shaft lies: how he flies, how fast, how long, half its width, and how far back in the picture he starts. */
export const LEGS = [
  { name: 'Up', way: PI / 2, pace: 112, lasts: 29, room: 146, start: -44 },
  { name: 'Across', way: 0, pace: 138, lasts: 34, room: 104, start: -96 },
  { name: 'Down', way: -PI / 2, pace: 176, lasts: 26, room: 146, start: -50 },
] as const;
/** Seconds the shaft takes to tip over, and the quiet before something strikes it. */
export const TIP = {
  groans: 1.1,
  falls: 1.5,
  settles: 0.9,
};

/** Shut iron with a hole in it. at: along the shaft; mid: where the hole is, 0 in the middle, 1 at the wall; gap: half of it. beat: it opens and shuts, seconds. */
export interface Gate {
  at: number;
  mid: number;
  gap: number;
  beat?: number;
  phase?: number;
  deep: number;
  passed?: boolean;
}
export interface Foe {
  kind: 'moth' | 'censer' | 'maw';
  u: number;
  w: number;
  t: number;
  hp: number;
  pain: number;
  seed: number;
  next: number;
  /** seconds until it fires, once it has begun to open */
  open: number;
  x: number;
  y: number;
  swing: number;
  speed: number;
}
/** heavy: it falls, always down the screen. ring: caught, and where in the ring. */
export interface Shot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  t: number;
  heavy: boolean;
  seed: number;
  dead?: boolean;
}
export interface Caught {
  a: number;
  r: number;
  seed: number;
}
export interface Bolt {
  x: number;
  y: number;
  vx: number;
  vy: number;
  t: number;
  /** thrown back */
  star?: boolean;
  dead?: boolean;
}
export interface Wreck {
  x: number;
  y: number;
  vx: number;
  vy: number;
  t: number;
  kind: Foe['kind'];
  spin: number;
}
export interface Flight {
  level: Level;
  leg: number;
  /** seconds in this leg */
  t: number;
  /** how far along the shaft */
  far: number;
  way: number;
  room: number;
  /** seconds since it was struck for the last time, or null */
  tip: number | null;
  lull: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** 1 whole, BIKE.tiny crushed */
  size: number;
  held: number;
  was: boolean;
  /** 0 to 1 */
  breath: number;
  /** ran out: he must let go and get some back */
  spent: boolean;
  idle: number;
  ward: number;
  wait: number;
  aim: [number, number];
  /** seconds since the last burst */
  burst: number;
  caught: Caught[];
  shots: Shot[];
  bolts: Bolt[];
  foes: Foe[];
  gates: Gate[];
  wrecks: Wreck[];
  cues: Cue[];
  seed: number;
  events: Event[];
  done: boolean;
  hit: string | null;
  blows: number[];
}
interface Cue {
  t: number;
  do: 'moths' | 'censer' | 'maw' | 'gate' | 'row' | 'shears';
  w?: number;
  n?: number;
  gap?: number;
  step?: number;
}

/** What he meets, leg by leg, in seconds. One new thing at a time; then two of the old ones at once. */
const COURSE: Cue[][] = [
  [
    { t: 1.5, do: 'moths', w: 0, n: 3 },
    { t: 4.5, do: 'gate', w: -0.25, gap: 36 },
    { t: 7, do: 'gate', w: 0.2, gap: 21 },
    { t: 9.5, do: 'moths', w: 0.4, n: 4 },
    { t: 11.5, do: 'censer', w: -0.45 },
    { t: 14.5, do: 'censer', w: 0.5 },
    { t: 17, do: 'gate', w: -0.3, gap: 21 },
    { t: 18.5, do: 'moths', w: -0.5, n: 4 },
    { t: 20.5, do: 'maw', w: 1 },
    { t: 22, do: 'maw', w: -1 },
    { t: 23.5, do: 'censer', w: 0 },
    { t: 25.5, do: 'gate', w: 0.3, gap: 21 },
  ],
  [
    { t: 1, do: 'moths', w: 0.3, n: 4 },
    { t: 3, do: 'gate', w: -0.25, gap: 21 },
    { t: 5.2, do: 'gate', w: 0.3, gap: 21 },
    { t: 7, do: 'censer', w: 1 },
    { t: 9, do: 'maw', w: -1 },
    { t: 11, do: 'moths', w: -0.3, n: 4 },
    { t: 12.5, do: 'row', w: 0, n: 3, gap: 21, step: 0.12 },
    { t: 16, do: 'censer', w: 1 },
    { t: 17, do: 'maw', w: -1 },
    { t: 18.6, do: 'gate', w: -0.1, gap: 21 },
    { t: 20.5, do: 'moths', w: 0.5, n: 5 },
    { t: 21.6, do: 'maw', w: -1 },
    { t: 23.5, do: 'row', w: 0.2, n: 4, gap: 21, step: -0.16 },
    { t: 27, do: 'censer', w: 1 },
    { t: 27.8, do: 'maw', w: -1 },
    { t: 29.5, do: 'gate', w: 0.1, gap: 21 },
  ],
  [
    { t: 1, do: 'moths', w: 0, n: 5 },
    { t: 3, do: 'shears', w: 0, gap: 40 },
    { t: 6, do: 'maw', w: 1 },
    { t: 7, do: 'maw', w: -1 },
    { t: 8.5, do: 'gate', w: 0.35, gap: 21 },
    { t: 10, do: 'gate', w: -0.3, gap: 21 },
    { t: 12, do: 'censer', w: 0.4 },
    { t: 13.5, do: 'shears', w: -0.3, gap: 40 },
    { t: 15.5, do: 'moths', w: 0.2, n: 6 },
    { t: 17, do: 'shears', w: 0.35, gap: 40 },
    { t: 19, do: 'censer', w: -0.3 },
    { t: 20.5, do: 'gate', w: 0, gap: 21 },
    { t: 22, do: 'shears', w: 0, gap: 40 },
  ],
];
/** When something outside strikes the shaft, before the blow that tips it. */
const BLOWS = [[9, 17.5, 24.5], [14.5, 26], []];
const HARD: Record<Level, { shots: number; rest: number; speed: number }> = {
  normal: { shots: 1, rest: 1, speed: 1 },
  hard: { shots: 1.35, rest: 0.8, speed: 1.12 },
  nightmare: { shots: 1.7, rest: 0.65, speed: 1.25 },
};
/** How fast a thing falls that nobody holds up. */
const FALL = 300,
  HP: Record<Foe['kind'], number> = { moth: 1, censer: 7, maw: 6 };
/** Seconds a creature opens before it fires: that is what he sees. */
export const OPENS = { censer: 0.75, maw: 0.6 };

const chance = (f: Flight) => {
  f.seed = (f.seed * 16807) % 2147483647;
  return f.seed / 2147483647;
};
/** From the shaft to the screen. */
export const put = (f: { way: number }, u: number, w: number): [number, number] => [
  u * cos(f.way) - w * sin(f.way),
  u * sin(f.way) + w * cos(f.way),
];
/** From the screen to the shaft. */
export const own = (f: { way: number }, x: number, y: number): [number, number] => [
  x * cos(f.way) + y * sin(f.way),
  y * cos(f.way) - x * sin(f.way),
];
/** How far ahead along the shaft one sees. */
export const sight = (f: { way: number }) => abs(cos(f.way)) * WIDE + abs(sin(f.way)) * HALF;
export const lives = (l: Level) => LEVELS[l].lives;

export function begin(level: Level, leg = 0, seed = 1): Flight {
  const L = LEGS[leg],
    f: Flight = {
      level,
      leg,
      t: 0,
      far: 0,
      way: L.way,
      room: L.room,
      tip: null,
      lull: 0,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      size: 1,
      held: 0,
      was: false,
      breath: 1,
      spent: false,
      idle: 0,
      ward: 1,
      wait: 0,
      aim: [1, 0],
      burst: 9,
      caught: [],
      shots: [],
      bolts: [],
      foes: [],
      gates: [],
      wrecks: [],
      cues: [...COURSE[leg]],
      seed: (seed * 7919) % 2147483647 || 1,
      events: [],
      done: false,
      hit: null,
      blows: [...BLOWS[leg]],
    };
  [f.x, f.y] = put(f, L.start, 0);
  return f;
}
/** How wide the hole of a gate is now, half of it. */
export const gape = (g: Gate, t: number) =>
  g.beat ? g.gap * clamp(0.5 + 0.95 * sin((t / g.beat + (g.phase ?? 0)) * 2 * PI), 0, 1) : g.gap;
/** Where the hole of a gate is across the shaft. */
export const hole = (g: Gate, room: number) => g.mid * (room - 30);

function cue(f: Flight, c: Cue) {
  const edge = sight(f) + 46,
    w = (c.w ?? 0) * (f.room - 30),
    foe = (kind: Foe['kind'], u: number, w: number, more: Partial<Foe> = {}) =>
      f.foes.push({
        kind,
        u,
        w,
        t: 0,
        hp: HP[kind],
        pain: 0,
        seed: chance(f),
        next: 0.5,
        open: 0,
        x: 0,
        y: 0,
        swing: 0,
        speed: 0,
        ...more,
      });
  if (c.do === 'moths')
    for (let i = 0; i < c.n!; i++) foe('moth', f.far + edge + i * 30, w, { speed: 62, swing: i * 0.55 });
  if (c.do === 'censer') foe('censer', f.far + edge, abs(c.w!) === 1 ? sign(c.w!) * f.room : w, { next: 0.9 });
  if (c.do === 'maw') foe('maw', f.far + edge, sign(c.w!) * (f.room - 8), { next: 0.7 });
  if (c.do === 'gate') f.gates.push({ at: f.far + edge, mid: c.w!, gap: c.gap!, deep: 7 });
  if (c.do === 'row')
    for (let i = 0; i < c.n!; i++)
      f.gates.push({ at: f.far + edge + i * 74, mid: c.w! + c.step! * i, gap: c.gap!, deep: 7 });
  if (c.do === 'shears') f.gates.push({ at: f.far + edge, mid: c.w!, gap: c.gap!, deep: 7, beat: 1.5, phase: 0 });
}
/** Does he touch a gate? Crushed, he is almost a point. */
export function caughtIn(f: Flight, g: Gate): boolean {
  const [u, w] = own(f, f.x, f.y),
    d = abs(f.far + u - g.at),
    k = f.size;
  return d < g.deep + BIKE.along * k * 0.8 && abs(w - hole(g, f.room)) > gape(g, f.t) - BIKE.across * k * 0.86;
}
function hurt(f: Flight, what: string) {
  if (f.ward > 0 || f.tip !== null || f.hit) return;
  f.hit = what;
  f.ward = 1.5;
  f.caught = [];
}

export function step(f: Flight, keys: Keys, dt: number) {
  f.events = [];
  f.hit = null;
  if (f.done) return;
  const L = LEGS[f.leg],
    H = HARD[f.level],
    say = (kind: string, x = f.x, y = f.y, level?: number) => f.events.push({ kind, x, y, level });
  f.ward = max(0, f.ward - dt);
  f.burst += dt;
  const last = f.leg === LEGS.length - 1;
  // Something strikes the shaft from outside. The last blow tips it over.
  if (f.blows.length && f.t >= f.blows[0]) {
    f.blows.shift();
    say('struck');
  }
  if (f.tip === null && f.t >= L.lasts) {
    if (last) {
      f.done = true;
      say('out');
      return;
    }
    f.tip = 0;
    f.shots = [];
    say('tips');
  }
  let pace: number = L.pace;
  if (f.tip !== null) {
    const was = f.tip,
      n = LEGS[f.leg + 1];
    f.tip += dt;
    const k = ease((f.tip - TIP.groans) / TIP.falls);
    f.way = L.way + (n.way - L.way) * k;
    f.room = L.room + (n.room - L.room) * k;
    pace = L.pace + (n.pace - L.pace) * k;
    if (was < TIP.groans + TIP.falls && f.tip >= TIP.groans + TIP.falls) say('landed');
    // He is carried along to where the next stretch wants him, but may still steer.
    const [tx, ty] = put(f, L.start + (n.start - L.start) * k, 0),
      pull = min(1, dt * 2.6 * k);
    f.x += (tx - f.x) * pull;
    f.y += (ty - f.y) * pull;
    if (f.tip >= TIP.groans + TIP.falls + TIP.settles) {
      f.leg++;
      f.t = 0;
      f.tip = null;
      f.way = n.way;
      f.room = n.room;
      f.cues = [...COURSE[f.leg]];
      f.blows = [...BLOWS[f.leg]];
      f.ward = max(f.ward, 0.6);
      say('leg');
    }
  } else f.t += dt;
  f.far += pace * dt;
  while (f.tip === null && f.cues.length && f.t >= f.cues[0].t) cue(f, f.cues.shift()!);

  // The button.
  if (f.spent && !keys.jump && f.breath >= BIKE.again) f.spent = false;
  if (f.was) {
    f.breath = max(0, f.breath - dt / BIKE.lasts);
    f.idle = 0.25;
    if (!f.breath) f.spent = true;
  } else if ((f.idle -= dt) <= 0) f.breath = min(1, f.breath + dt / BIKE.rests);
  const press = !!keys.jump && !f.spent;
  if (press && !f.was) {
    f.held = 0;
    say('crush');
  }
  if (press) {
    f.held += dt;
    f.size = max(BIKE.tiny, f.size - (dt * (1 - BIKE.tiny)) / BIKE.shrink);
  }
  if (!press && f.was) {
    const k = min(1, f.held / BIKE.full);
    f.burst = 0;
    say('burst', f.x, f.y, 0.55 + 0.45 * k);
    const n = f.caught.length,
      at = Math.atan2(f.aim[1], f.aim[0]);
    f.caught.forEach((c, i) => {
      const a = at + (n > 1 ? (i / (n - 1) - 0.5) * min(0.5, n * 0.09) : 0);
      f.bolts.push({ x: f.x + 8 * cos(a), y: f.y + 8 * sin(a), vx: cos(a) * 520, vy: sin(a) * 520, t: 0, star: true });
      void c;
    });
    if (n) say('hurl', f.x, f.y);
    f.caught = [];
  }
  if (!press) f.size = min(1, f.size + (dt * (1 - BIKE.tiny)) / BIKE.grow);
  f.was = press;

  // He goes where he is told, at once. Crushed he turns quicker still.
  const X = (keys.right ? 1 : 0) - (keys.left ? 1 : 0),
    Y = (keys.up ? 1 : 0) - (keys.down ? 1 : 0),
    l = hypot(X, Y) || 1,
    to = (v: number, goal: number, r: number) => v + clamp(goal - v, -r * dt, r * dt);
  const gain = press ? BIKE.nimble : BIKE.gain;
  f.vx = to(f.vx, (X / l) * BIKE.fast, gain);
  f.vy = to(f.vy, (Y / l) * BIKE.fast, gain);
  f.x += f.vx * dt;
  f.y += f.vy * dt;
  {
    // The walls hold him; they don't hurt.
    let [u, w] = own(f, f.x, f.y);
    const e = sight(f) - 8 - BIKE.along * f.size * 0.9,
      r = f.room - 6 - BIKE.across * f.size;
    if (abs(w) > r || abs(u) > e) {
      w = clamp(w, -r, r);
      u = clamp(u, -e, e);
      const [x, y] = put(f, u, w);
      if (abs(x - f.x) > 0.01) f.vx = 0;
      if (abs(y - f.y) > 0.01) f.vy = 0;
      f.x = x;
      f.y = y;
    }
  }
  // His gun. Not while he is crushed.
  if (keys.aim && hypot(...keys.aim) > 1) {
    const d = hypot(...keys.aim);
    f.aim = [keys.aim[0] / d, keys.aim[1] / d];
  } else if (!keys.aim) f.aim = [cos(f.way), sin(f.way)];
  f.wait -= dt;
  if (keys.strike && !press && f.size > 0.7 && f.wait <= 0 && f.tip === null) {
    f.wait = BIKE.gap;
    f.bolts.push({
      x: f.x + f.aim[0] * 20,
      y: f.y + f.aim[1] * 20 + 4,
      vx: f.aim[0] * BIKE.shot,
      vy: f.aim[1] * BIKE.shot,
      t: 0,
    });
    say('shot');
  }

  // What lives in the shaft.
  for (const q of f.foes) {
    q.t += dt;
    q.pain = max(0, q.pain - dt * 7);
    const u = q.u - f.far;
    if (q.kind === 'moth') {
      q.u -= q.speed * H.speed * dt;
      const [x, y] = put(f, u, clamp(q.w + 34 * sin(q.t * 2.3 + q.swing), -f.room + 14, f.room - 14));
      q.x = x;
      q.y = y;
    }
    // It hangs from its chain, and a chain always hangs down the screen.
    else if (q.kind === 'censer') {
      const [x, y] = put(f, u, q.w);
      q.swing = 0.32 * sin(q.t * 1.5 + q.seed * 6);
      q.x = x + sin(q.swing) * 52;
      q.y = y - cos(q.swing) * 52;
    } else {
      [q.x, q.y] = put(f, u, q.w);
    }
    const seen = abs(q.x) < WIDE - 8 && abs(q.y) < HALF - 2,
      ahead = u > -sight(f) * 0.55;
    if (q.kind !== 'moth' && f.tip === null && (seen || q.open > 0) && ahead) {
      if (q.open > 0) {
        q.open -= dt;
        if (q.open <= 0) {
          fire(f, q, H);
          q.next = (q.kind === 'censer' ? 1.9 : 1.5) * H.rest;
        }
      } else if ((q.next -= dt) <= 0) {
        q.open = OPENS[q.kind];
        say(q.kind === 'censer' ? 'censerOpen' : 'mawOpen', q.x, q.y);
      }
    }
    if (f.size > 0.5 && hypot(q.x - f.x, q.y - f.y) < BIKE.core * f.size + (q.kind === 'moth' ? 8 : 12))
      hurt(f, q.kind === 'moth' ? 'A moth' : q.kind === 'censer' ? 'A censer' : 'A maw');
  }
  // What he fires.
  for (const b of f.bolts) {
    b.t += dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (abs(b.x) > WIDE + 20 || abs(b.y) > HALF + 20) b.dead = true;
    const [u, w] = own(f, b.x, b.y);
    if (abs(w) > f.room) b.dead = true;
    for (const g of f.gates)
      if (!b.dead && abs(f.far + u - g.at) < g.deep && abs(w - hole(g, f.room)) > gape(g, f.t)) {
        b.dead = true;
        say('blocked', b.x, b.y);
      }
    for (const q of f.foes)
      if (!b.dead && q.hp > 0 && hypot(q.x - b.x, q.y - b.y) < (q.kind === 'moth' ? 11 : 16) + (b.star ? 7 : 1)) {
        b.dead = true;
        q.hp -= b.star ? 4 : 1;
        q.pain = 1;
        say('hit', b.x, b.y);
        if (q.hp <= 0) {
          say('enemyDie', q.x, q.y);
          f.wrecks.push({
            x: q.x,
            y: q.y,
            vx: b.vx * 0.12,
            vy: 60 + b.vy * 0.08,
            t: 0,
            kind: q.kind,
            spin: chance(f) * 8 - 4,
          });
        }
      }
  }
  // Their shots. Those that come near while he is crushed are pulled into the ring.
  for (const s of f.shots) {
    s.t += dt;
    if (s.heavy) s.vy -= FALL * dt;
    const dx = f.x - s.x,
      dy = f.y - s.y,
      d = hypot(dx, dy);
    if (press && d < BIKE.reach * 1.7) {
      const k = 2600 * (1 - d / (BIKE.reach * 1.9));
      s.vx += (dx / (d || 1)) * k * dt;
      s.vy += (dy / (d || 1)) * k * dt;
    }
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    if (press && f.size < 0.6 && d < BIKE.reach * 0.62 && f.caught.length < BIKE.catches) {
      s.dead = true;
      f.caught.push({ a: Math.atan2(-dy, -dx), r: d, seed: s.seed });
      say('catch', s.x, s.y);
      continue;
    }
    if (d < BIKE.core * max(0.45, f.size) + 3) {
      const was = f.ward;
      hurt(f, s.heavy ? "A maw's coal" : "A censer's ember");
      if (!was) s.dead = true;
    }
    const [, w] = own(f, s.x, s.y);
    if (abs(s.x) > WIDE + 30 || abs(s.y) > HALF + 60 || abs(w) > f.room + 2 || s.t > 9) s.dead = true;
  }
  f.caught.forEach((c, i) => {
    c.a += dt * 9;
    const n = f.caught.length;
    c.a +=
      Math.atan2(sin(f.caught[0].a + (i / n) * 2 * PI - c.a), cos(f.caught[0].a + (i / n) * 2 * PI - c.a)) *
      min(1, dt * 7);
    c.r += (19 - c.r) * min(1, dt * 12);
  });
  for (const g of f.gates) {
    if (!g.passed && g.at < f.far + own(f, f.x, f.y)[0] - g.deep - 20) {
      g.passed = true;
      say('passed');
    }
    if (caughtIn(f, g)) hurt(f, g.beat ? 'The shears' : 'A gate');
  }
  for (const r of f.wrecks) {
    r.t += dt;
    r.vy -= FALL * 1.3 * dt;
    r.x += r.vx * dt;
    r.y += r.vy * dt;
  }
  const back = f.far - sight(f) - 70;
  f.foes = f.foes.filter(q => q.hp > 0 && q.u > back);
  f.gates = f.gates.filter(g => g.at > back);
  f.shots = f.shots.filter(s => !s.dead);
  f.bolts = f.bolts.filter(b => !b.dead);
  f.wrecks = f.wrecks.filter(r => r.y > -HALF - 40 && r.t < 4);
}
function fire(f: Flight, q: Foe, H: { shots: number; speed: number }) {
  const dx = f.x - q.x,
    dy = f.y - q.y,
    d = hypot(dx, dy) || 1,
    a = Math.atan2(dy, dx),
    add = (vx: number, vy: number, heavy: boolean) =>
      f.shots.push({ x: q.x, y: q.y, vx, vy, t: 0, heavy, seed: chance(f) });
  if (q.kind === 'censer') {
    const n = Math.round(3 * H.shots),
      v = 104 * H.speed;
    for (let i = 0; i < n; i++) {
      const b = a + (i - (n - 1) / 2) * 0.26;
      add(cos(b) * v, sin(b) * v, false);
    }
    f.events.push({ kind: 'censerFire', x: q.x, y: q.y });
  } else {
    // Thrown in a bow: so that it comes down on where he is now.
    const n = Math.round(2 * H.shots),
      t = clamp(d / 150, 0.7, 1.25);
    for (let i = 0; i < n; i++) {
      const T = t + i * 0.22;
      add(dx / T, dy / T + (FALL * T) / 2, true);
    }
    f.events.push({ kind: 'mawFire', x: q.x, y: q.y });
  }
}

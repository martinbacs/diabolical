// The last fight, inside its chest, as rules only: no drawing, no clock, no randomness.
// He runs on the inside of a wheel of ribs. Its heart hangs in the middle, and something lives in it: it comes down to him, watches him, and every blow is made by its own body.
// x is the distance along the ground, any number: it repeats after one round. y is the height above it. X, Y are the picture's axes with the middle of the wheel at 0,0.
// What sets this fight apart: the place is its body. It hangs in two dozen vessels, and each ends in an open mouth in the floor. When it squeezes, a lump runs down every one of them, seen all the way, and two beats later their mouths spit.
// It can always be hurt, and whoever only shoots at its face wins. But it drinks through a few of the vessels at a time. Shoot those through (or have it bite one off itself) and it falls down open, and for a short while every shot goes deep.
// Then it shakes, closes, and drives new ones into the floor. So cutting is a choice: leave its face alone for a moment, and get it back many times over. What a phase adds is in PHASES: at first nothing, then what is left bleeds all the harder, then they grow back while he works.
// The one he cuts first runs dry and never comes back: that place stays quiet for as long as the phase lasts, so it matters where he begins. The more are cut on one side, the further the others pull it over to theirs.
import sheet from '../audio/tracks.json';
import { LEVELS, clamp, ease, harm, touches, type Event, type Level, type Target } from '../combat';
import { CHEST } from './shape';
const { sin, cos, PI, abs, hypot, atan2, max, min, sign, floor } = Math;
const { R } = CHEST;
export const BEAT = 60 / sheet.tracks.boss.bpm;
/** Once round. */
export const ROUND = 2 * PI * R;
const mod = (v: number, m: number) => ((v % m) + m) % m;
/** The short way from b to a, with its sign. */
export const way = (a: number, b: number) => mod(a - b + ROUND / 2, ROUND) - ROUND / 2;
/** From the ground's x, y to the picture's X, Y. */
export const plane = (x: number, y: number): [number, number] => [sin(x / R) * (R - y), -cos(x / R) * (R - y)];
/** And back. */
export const ground = (X: number, Y: number): [number, number] => [atan2(X, -Y) * R, R - hypot(X, Y)];
/** The direction from the middle to a place on the ground, as an angle. */
export const facing = (x: number) => x / R - PI / 2;
/** Where he comes down when he is thrown across. */
export const across = (x: number) => x + ROUND / 2;
/** The floor is made of plates, and every other one can stab. */
export const PLATES = 48,
  PLATE = ROUND / PLATES;
/** Its face: how high it hangs, its size, and where mouth and eyes are, from its middle. */
export const FACE = {
  high: 142,
  k: 0.45,
  mouth: { y: -25, r: 19 },
  eyes: { x: 20, y: 7, r: 14 },
  brow: { y: 34, r: 30 },
};

/** wave: a hand slams the floor and blood runs out both ways. pulse: it squeezes, again and again, and does nothing else. jet: it hunts him with an artery's jet, straight down. clench: it tightens its ribs. spear: its hands stab at him in turn. souls: it screams, and what it has eaten flies out. bite: the whole face comes down. fount: it climbs to the middle and squirts burning blood all round, in arms that wander along the floor. */
export type Attack = 'pulse' | 'wave' | 'jet' | 'clench' | 'spear' | 'souls' | 'bite' | 'fount';
/** Seconds of build-up at Normal. */
export const WARN: Record<Attack, number> = {
  pulse: 2 * BEAT,
  wave: 0.95,
  jet: 1.25,
  clench: 1,
  spear: 0.95,
  souls: 0.85,
  bite: 1.25,
  fount: 1.9,
};
export const WAVE = { speed: 165, life: 2.7, r: 8, high: 13, /** half the width of the hand */ hand: 40, far: 150 };
/** The jet: how far behind him it starts, half its width, and its speed along the floor: quicker than a man runs, slower than he sprints. */
export const JET = { from: 185, r: 9, speed: { normal: 114, hard: 120, nightmare: 122 } as Record<Level, number> };
/** The stabbing plates: how high, and how long they stay out. */
export const CLENCH = {
  high: 56,
  out: 0.3,
  /** seconds that the points show before */
  show: 0.62,
};
export const SPEAR = { r: 13, lock: 0.42, stay: 0.4, gap: 1.5 * BEAT };
/** Its vessels. n: how many, evenly round the wheel. knot: how high the soft place is where one can be shot through, r its size, hp in damage. scar: how much of that is left each time it has grown back. run: beats that a lump needs to get down. reach: how far from him their mouths still spit. */
export const VESSELS = {
  n: 24,
  knot: 66,
  r: 15,
  hp: 8,
  scar: 0.72,
  run: 2,
  reach: 520,
  /** He never has to run after one: when he is so far from it, it drinks through one that is so near instead */
  far: 270,
  near: 225,
};
/** What a mouth in the floor spits: how fast up and how it falls, and how fast sideways. Every second time the drops go between those of the last, and wider. */
export const SPIT = { up: 232, fall: 330, r: 4.5, apart: [44, 56], n: [3, 4] };
/** One fan, as speeds sideways. more: how many vessels are cut already, when what is left has to take their blood as well. */
export const fan = (n: number, more = 0) => {
  const m = SPIT.n[n % 2] + 2 * more;
  return Array.from({ length: m }, (_, i) => (i - (m - 1) / 2) * SPIT.apart[n % 2]);
};
/** A vessel that is cut while a lump is on its way down it, from: how far down at least (1 is the floor). It can't get out, so it goes back up, and bursts in its throat after so many seconds: harm in damage. */
export const BACK = { from: 0.2, to: 0.86, up: 0.32, harm: 22 };
/** Before the first change it drinks the whole room, seconds. */
export const GULP = 4.2;
/** Open: how much more every shot does. */
export const OPEN = { power: 2.5, low: 106 };
/** It shakes: beats that it lasts. Blood flies off it, and one after the other the new vessels strike the floor: first and gap in beats, r how far beside its mouth one still hurts, high how far up. */
export const ROUSE = { beats: 3.5, rain: 0.35, n: 9, first: 1.5, gap: 0.5, r: 13, high: 90 };
/** Beats between two squeezes that go on under everything else, by phase. 0: only when that is all it does. */
export const PUMP = [0, 4, 4];
/** What it screams out: a wall of small ones too close to slip through everywhere, so he shoots himself a hole. The next one flies through the gaps of the last. */
export const SOULS = {
  r: 7.5,
  speed: { normal: 100, hard: 110, nightmare: 120 } as Record<Level, number>,
  n: 13,
  apart: 0.28,
  gap: 2 * BEAT,
};
/** Its face on the floor: half its width, how high it is, how long it is stuck, and when it stops following him. */
export const BITE = { r: 40, high: 104, stuck: 1.35, lock: 0.7, low: 46, rear: 172 };
/** Its burning blood. high: how far up it climbs. gap: beats between two volleys. arms: how many drops one has round the whole wheel, by phase. step: how much further along the floor the next one lands, back: how much beside its old places it comes back. turn: after so many volleys the arms wander the other way. In between two arms he stands still, then he steps from one gap into the next. */
export const FOUNT = {
  high: 172,
  gap: 0.5,
  arms: [12, 15, 18],
  step: 44,
  back: 22,
  turn: 8,
  r: 4.5,
  reach: 600,
  speed: { normal: 122, hard: 134, nightmare: 144 } as Record<Level, number>,
  /** seconds it stays up there when it is empty */
  rest: 0.8,
};
/** Volley k: how far along the floor its drops are shifted, and which way the arms wander. */
export const sweep = (k: number): [number, number] => {
  const { turn: n, step, back } = FOUNT,
    i = k % (2 * n);
  return i < n ? [i * step, 1] : [(2 * n - 1 - i) * step + back, -1];
};
export interface Cue {
  at: number;
  kind: Attack;
  /** beats it lasts, or how many times it strikes */
  long?: number;
  /** from the second time round on */
  twist?: true;
}
/** One pattern: beats, and what comes on which. twist: how many beats longer it is from the second time round. */
export interface Bar {
  name: string;
  beats: number;
  twist?: number;
  cues: Cue[];
}
const cue = (at: number, kind: Attack, long?: number): Cue => ({ at, kind, long }),
  then = (at: number, kind: Attack, long?: number): Cue => ({ at, kind, long, twist: true });
/** First its hands and its pulse, each alone. Then the pulse never stops again, and its voice and its jaws come on top. At last the floor itself. */
/** veins: how many vessels it drinks through at a time. open: beats that it hangs open. press: what is left bleeds harder for each one that is cut. back: beats until one that is cut has grown back, while it is closed. */
export const PHASES: {
  name: string;
  hp: number;
  veins: number;
  open: number;
  press?: true;
  back?: number;
  bars: Bar[];
}[] = [
  // Its hand, its blood, and its hunger.
  {
    name: 'It Wakes',
    hp: 170,
    veins: 2,
    open: 10,
    bars: [
      { name: 'Fist', beats: 8, twist: 3, cues: [cue(4, 'wave'), then(8, 'pulse', 1)] },
      { name: 'Fount', beats: 14, cues: [cue(4, 'fount', 5)] },
      { name: 'Pulse', beats: 9, twist: 2, cues: [cue(4, 'pulse', 3), then(10, 'pulse', 1)] },
      { name: 'Claws', beats: 9, twist: 3, cues: [cue(4, 'spear'), then(9, 'pulse', 1)] },
      { name: 'Hunger', beats: 13, cues: [cue(4, 'jet', 8), cue(6, 'pulse', 3)] },
    ],
  },
  // Its voice, and its jaws.
  {
    name: 'It Comes Out',
    hp: 200,
    veins: 3,
    open: 10,
    press: true,
    bars: [
      { name: 'Choir', beats: 11, twist: 2, cues: [cue(4, 'souls', 3), then(10, 'souls', 1)] },
      { name: 'Jaws', beats: 13, twist: 5, cues: [cue(4, 'bite'), cue(9, 'bite'), then(14, 'bite')] },
      { name: 'Fount', beats: 18, cues: [cue(4, 'fount', 9)] },
      { name: 'Choir and Claws', beats: 13, cues: [cue(4, 'spear'), cue(8, 'souls', 2)] },
    ],
  },
  // The place itself is its body, and all of it wants him dead.
  {
    name: 'It Will Not Stop',
    hp: 250,
    veins: 3,
    open: 9,
    back: 17,
    bars: [
      { name: 'The Clench', beats: 13, twist: 2, cues: [cue(4, 'clench', 4), then(13, 'bite')] },
      { name: 'Fount', beats: 21, cues: [cue(4, 'fount', 12), then(8, 'clench', 2)] },
      { name: 'Song of the Ribs', beats: 14, cues: [cue(4, 'clench', 4), cue(7, 'souls', 2), then(12, 'souls', 1)] },
      { name: 'No Rest', beats: 22, cues: [cue(4, 'jet', 11), cue(10, 'wave'), cue(19, 'bite')] },
    ],
  },
];
/** One attack on its way. t: seconds since it began; it strikes at warn. x: where it lands. n: how often it has struck. */
export interface Act {
  kind: Attack;
  t: number;
  warn: number;
  n: number;
  done: boolean;
  x: number;
  dir: number;
  long: number;
  hit: boolean;
}
/** One of the dead it screams out, in the picture. */
export interface Soul {
  X: number;
  Y: number;
  vx: number;
  vy: number;
  t: number;
}
/** A burning drop. */
export interface Flame {
  X: number;
  Y: number;
  vx: number;
  vy: number;
  id: number;
  gone?: boolean;
}
/** One vessel. x: where its mouth is. grown: 1 whole, 0 just cut. hurt: jumps up when it is hit. live: it drinks through this one. dry: cut first, and gone for good. cuts: how often it was shot through; at: when it was last. plant: seconds until it strikes the floor. */
export interface Vessel {
  x: number;
  hp: number;
  grown: number;
  hurt: number;
  live: boolean;
  dry: boolean;
  cuts: number;
  at: number;
  plant: number | null;
}
/** Blood spat out of the floor, along the ground and above it. */
export interface Drop {
  x: number;
  y: number;
  vx: number;
  vy: number;
  id: number;
}
/** A hand that stabs. hand: -1 its left on the picture, 1 the right. */
export interface Spear {
  x: number;
  t: number;
  warn: number;
  hand: number;
}
export interface Fight {
  t: number;
  level: Level;
  phase: number;
  hp: number;
  full: number;
  won: boolean;
  events: Event[];
  /** Where its face is: along the ground, and how high. */
  x: number;
  y: number;
  /** How hard mouth and eyes burn, 0..1. It shows what is about to strike. */
  heat: [number, number];
  /** 0..1, jumps up with each beat. */
  thump: number;
  attacks: Act[];
  waves: { x: number; dir: number; t: number }[];
  spears: Spear[];
  souls: Soul[];
  /** Its burning blood, in the picture too. */
  flames: Flame[];
  vessels: Vessel[];
  /** Squeezes on their way down the vessels, seconds each. n: which fan. */
  pumps: { t: number; n: number }[];
  drops: Drop[];
  /** Lumps on their way back up. k: how far down they were. */
  backs: { v: number; k: number; t: number }[];
  /** It chokes on its own blood, 1 to 0. */
  choke: number;
  /** How many squeezes there have been, in this pattern and in all. */
  flow: number;
  squeezed: number;
  born: number;
  /** Seconds since a phase ended, while he is thrown across. Null in the fight. The zone calls land(). */
  change: number | null;
  /** Seconds until it begins; it wakes, or finds him, in this time. */
  wait: number;
  bar: number;
  clock: number;
  cued: number;
  /** How many times it has been through all its patterns. */
  round: number;
  /** Seconds that it still hangs open. */
  open: number;
  /** Seconds that it still shakes. */
  rouse: number;
  /** Openings so far, in this phase. */
  opened: number;
  turn: number;
  hits: number;
  /** How far the music is into its beat. */
  pulse: number | null;
  held: number;
  /** Plays one bar for ever, for testing. */
  solo: number;
  ticks: number;
  /** Seconds the picture has stood still, which the pattern has to catch up with. */
  late: number;
}
const whole = (): Vessel[] =>
  Array.from({ length: VESSELS.n }, (_, i) => ({
    x: ((i + 0.5) * ROUND) / VESSELS.n,
    hp: VESSELS.hp,
    grown: 1,
    hurt: 0,
    live: false,
    dry: false,
    cuts: 0,
    at: 0,
    plant: null,
  }));
/** The vessels nearest to him that are not dry are the ones it drinks through next. Those that hang loose it drives into the floor, one after the other. */
function drink(f: Fight, x: number) {
  const near = f.vessels
    .filter(v => !v.dry)
    .sort((a, b) => abs(way(a.x, x)) - abs(way(b.x, x)))
    .slice(0, PHASES[f.phase].veins);
  let n = 0;
  for (const v of f.vessels) {
    v.live = near.includes(v);
    if (v.grown >= 1) v.hp = hardy(v);
    else if (v.live) {
      v.grown = 0;
      v.plant = (ROUSE.first + ROUSE.gap * n++) * BEAT;
    }
  }
}
/** What it takes to cut it: less each time. */
const hardy = (v: Vessel) => VESSELS.hp * max(0.5, VESSELS.scar ** v.cuts);
/** How many of those it drinks through are cut. */
export const loose = (f: Fight) => f.vessels.filter(v => v.live && v.grown < 1 && v.plant === null).length;
/** Closed, what hits its face does what a shot does, and no more. */
export const shut = (f: Fight) => f.open <= 0;
/** Seconds before its end at which it opens its eyes, and roars. */
export const WAKE = 3.9,
  OPENS = 2.2,
  ROARS = 1.5;
/** wake: it still hangs in the middle, dead to look at. */
export const begin = (level: Level = 'normal', phase = 0, solo = -1, wake = false): Fight => {
  const f: Fight = {
    t: 0,
    level,
    phase,
    hp: PHASES[phase].hp,
    full: PHASES[phase].hp,
    won: false,
    events: [],
    x: 0,
    y: wake ? R : FACE.high,
    heat: [0, 0],
    thump: 0,
    attacks: [],
    waves: [],
    spears: [],
    souls: [],
    flames: [],
    vessels: whole(),
    pumps: [],
    drops: [],
    backs: [],
    choke: 0,
    flow: 0,
    squeezed: 0,
    born: 0,
    change: null,
    wait: wake ? WAKE : 1.4,
    bar: -1,
    clock: 0,
    cued: 0,
    round: 0,
    open: 0,
    rouse: 0,
    opened: 0,
    turn: 1,
    hits: 0,
    pulse: null,
    held: 0,
    solo,
    ticks: 0,
    late: 0,
  };
  drink(f, 0);
  return f;
};
const say = (f: Fight, kind: string, x = 0, y = 0) => {
  f.events.push({ kind, x, y });
};
type Rules = typeof LEVELS.normal;
/** Before the first bar of the first phase: 0 dead, 1 awake. */
export const awake = (f: Fight) => (f.phase || f.bar >= 0 ? 1 : ease((OPENS - f.wait) / 0.5));
/** A place on its face, in the picture. */
export const onFace = (f: Fight, dx: number, dy: number): [number, number] => {
  const [X, Y] = plane(f.x, f.y),
    a = f.x / R;
  return [X + cos(a) * dx - sin(a) * dy, Y + sin(a) * dx + cos(a) * dy];
};
export const plateOf = (x: number) => mod(floor(x / PLATE), PLATES);
/** 0..1: how far the plates that stab next are out; which ones. */
export function clench(a: Act): { odd: number; out: number; hurts: boolean } | null {
  const gap = 2 * BEAT,
    i = max(0, Math.ceil((a.t - a.warn - CLENCH.out) / gap));
  if (i >= a.long) return null;
  const u = a.t - a.warn - i * gap;
  if (u < -CLENCH.show) return null;
  return {
    odd: (a.x + i) % 2,
    out:
      u < 0
        ? 0.16 * ease((u + CLENCH.show) / 0.25)
        : u < 0.05
          ? 0.16 + (0.84 * u) / 0.05
          : 1 - ease((u - CLENCH.out + 0.1) / 0.1),
    hurts: u >= 0 && u < CLENCH.out - 0.06,
  };
}
/** How high a stabbing hand is over the floor, 0 is in it: it follows him, pulls back, and drops. */
export const poised = (s: { t: number; warn: number }) => {
  const u = s.t - s.warn;
  return u < -0.12
    ? 96 + 26 * ease((u + SPEAR.lock) / 0.3)
    : u < 0
      ? 122 * (1 - ((u + 0.12) / 0.12) ** 2)
      : 120 * ease((u - SPEAR.stay) / 0.35);
};
/** The same for the hand that slams. */
export const slam = (a: Act) => {
  const u = a.t - a.warn;
  return u < -0.13
    ? 104 + 50 * ease((u + 0.5) / 0.3)
    : u < 0
      ? 154 * (1 - ((u + 0.13) / 0.13) ** 2)
      : 120 * ease((u - 0.45) / 0.4);
};

/** What each build-up is called in the sound list. */
const CUES: Record<Attack, string> = {
  pulse: 'pump',
  wave: 'warnWave',
  jet: 'warnJet',
  clench: 'warnClench',
  spear: 'warnSpear',
  souls: 'warnSouls',
  bite: 'warnJaws',
  fount: 'warnJet',
};
function strike(f: Fight, c: Cue, h: Target, L: Rules) {
  f.turn = -f.turn;
  const a: Act = {
    kind: c.kind,
    t: 0,
    warn: WARN[c.kind] * L.warn,
    n: 0,
    done: false,
    x: h.x,
    dir: f.turn,
    long: c.kind === 'clench' || c.kind === 'souls' || c.kind === 'pulse' ? c.long! : (c.long ?? 0) * BEAT,
    hit: false,
  };
  // The hand comes down beside him, never on him. While it hunts him, in his way.
  if (c.kind === 'wave') {
    const j = f.attacks.find(q => q.kind === 'jet');
    if (j) a.dir = j.dir;
    a.x = h.x + a.dir * (j ? WAVE.far + RUNS * a.warn : WAVE.far);
  }
  if (c.kind === 'clench') a.x = plateOf(h.x) % 2;
  if (c.kind === 'jet') {
    a.dir = way(h.x, f.x) < 0 ? -1 : 1;
    a.x = h.x - a.dir * JET.from;
  }
  f.attacks.push(a);
  say(f, CUES[c.kind], h.x);
}
/** How fast he flees, for the hand that wants to be there first. */
const RUNS = 105;
function squeeze(f: Fight) {
  f.pumps.push({ t: 0, n: f.squeezed++ });
  f.thump = 1;
  say(f, 'pump', f.x, f.y);
}
const RUN: Record<Attack, (f: Fight, a: Act, L: Rules, h: Target, dt: number) => void> = {
  // It clenches like a fist, and all it has runs down its vessels. The lumps are on their way while it builds up: they arrive on the beat.
  pulse(f, a) {
    if (a.n < a.long && a.t >= a.warn - VESSELS.run * BEAT + a.n * 2 * BEAT) {
      a.n++;
      squeeze(f);
    }
    a.done = a.n >= a.long && a.t > a.warn + (a.long - 1) * 2 * BEAT + 0.8;
  },
  // Its hand slams the floor, and a wave of its blood runs out both ways. Jump.
  wave(f, a, L, h) {
    const u = a.t - a.warn,
      rings = f.attacks.some(q => q.kind === 'jet') ? 1 : min(2, L.rings);
    if (u >= a.n * BEAT && a.n < rings) {
      a.n++;
      for (const dir of [-1, 1]) f.waves.push({ x: a.x, dir, t: 0 });
      say(f, 'wave', a.x);
      f.thump = 1;
    }
    if (u >= -0.03 && u < 0.12 && abs(way(h.x, a.x)) < WAVE.hand + 5) h.blow(a.x, 'Its fist');
    a.done = u > 0.9;
  },
  // It swings round behind him, its throat fills, and it chases him with a pillar of blood. Nothing passes over it: run with it, or dash through.
  jet(f, a, _L, h, dt) {
    const u = a.t - a.warn;
    if (u < 0) {
      if (u < -0.5) a.x = h.x - a.dir * JET.from;
      return;
    }
    if (!a.hit) {
      a.hit = true;
      say(f, 'jet', a.x);
    }
    if (u < a.long) {
      a.x += a.dir * JET.speed[f.level] * dt;
      if (abs(way(h.x, a.x)) < JET.r + 5) h.blow(h.x - a.dir, 'Its artery');
    }
    a.done = u > a.long + 0.3;
  },
  // It tightens on the beat, and its ribs with it: every other plate of the floor, then the ones between.
  clench(f, a, _L, h) {
    const c = clench(a),
      i = floor((a.t - a.warn) / (2 * BEAT));
    if (a.t >= a.warn && i >= a.n && i < a.long) {
      a.n = i + 1;
      say(f, 'clench', h.x);
      f.thump = 1;
    }
    if (c?.hurts && plateOf(h.x) % 2 === c.odd && h.y < CLENCH.high) h.blow(h.x - h.vx, 'Stabbing ribs');
    a.done = a.t > a.warn + (a.long - 1) * 2 * BEAT + CLENCH.out + 0.1;
  },
  // Its hands stab in turn, each at where he stands.
  spear(f, a, L, h) {
    const n = 2 + L.slams;
    if (a.t >= a.n * SPEAR.gap * L.warn && a.n < n) {
      a.n++;
      f.spears.push({ x: h.x, t: 0, warn: a.warn, hand: a.n % 2 ? a.dir : -a.dir });
      if (a.n > 1) say(f, 'warnSpear', h.x);
    }
    a.done = a.n >= n && !f.spears.length;
  },
  // It holds still and screams. One fan at him, the next through the gaps.
  souls(f, a, _L, h) {
    const u = a.t - a.warn;
    if (u >= a.n * SOULS.gap && a.n < a.long) {
      const [X, Y] = onFace(f, 0, FACE.mouth.y),
        [hx, hy] = plane(h.x, 20),
        at = atan2(hy - Y, hx - X),
        v = SOULS.speed[f.level];
      for (let i = 0; i < SOULS.n; i++) {
        const g = at + (i - (SOULS.n - 1) / 2 + (a.n % 2 ? 0.5 : 0)) * SOULS.apart;
        f.souls.push({ X, Y, vx: cos(g) * v, vy: sin(g) * v, t: 0 });
      }
      a.n++;
      say(f, 'souls', h.x);
      f.thump = 1;
    }
    a.done = u > (a.long - 1) * SOULS.gap + 0.5;
  },
  // It rears up over him, hangs there, and comes down with all it is. Then its teeth are stuck in the floor. In the end blood breaks out where it hits.
  bite(f, a, _L, h) {
    const u = a.t - a.warn;
    if (u < -BITE.lock) a.x = h.x;
    if (u >= 0 && !a.hit) {
      a.hit = true;
      say(f, 'jaws', a.x);
      f.thump = 1;
      if (f.phase === 2) for (const dir of [-1, 1]) f.waves.push({ x: a.x + dir * 32, dir, t: 0 });
      /* It bites off whatever is under it, its own veins too. */ for (const v of f.vessels)
        if (whole1(v) && abs(way(v.x, a.x)) < BITE.r + 6) cut(f, v);
    }
    if (u >= -0.05 && u < BITE.stuck && abs(way(h.x, a.x)) < BITE.r + 5 && h.y < BITE.high) h.blow(a.x, 'Its jaws');
    a.done = u > BITE.stuck + 0.55;
  },
  // It pulls itself up to the middle, swells, and squirts all it has: volley after volley, each landing a little further along than the last, until it turns round.
  fount(f, a) {
    const u = a.t - a.warn,
      all = Math.round(a.long / BEAT / FOUNT.gap);
    while (a.n < all && u >= a.n * FOUNT.gap * BEAT) {
      if (!a.n) {
        a.hit = true;
        say(f, 'jet', a.x);
      }
      const [X, Y] = onFace(f, 0, FACE.mouth.y),
        [d] = sweep(a.n),
        apart = ROUND / FOUNT.arms[f.phase],
        v = FOUNT.speed[f.level];
      for (let i = 0; i < FOUNT.arms[f.phase]; i++) {
        const x = a.x + (i + 0.5) * apart + a.dir * d;
        if (abs(way(x, f.x)) > FOUNT.reach) continue;
        const [px, py] = plane(x, 0),
          l = hypot(px - X, py - Y);
        f.flames.push({ X, Y, vx: ((px - X) / l) * v, vy: ((py - Y) / l) * v, id: ++f.born });
      }
      a.n++;
      f.thump = max(f.thump, 0.6);
    }
    if (a.hit && u >= a.long) {
      a.hit = false;
      say(f, 'jetEnd', a.x);
    }
    a.done = u > a.long + FOUNT.rest;
  },
};
/** It can be shot through. */
const whole1 = (v: Vessel) => v.live && v.grown >= 1;
function cut(f: Fight, v: Vessel) {
  v.grown = 0;
  v.hurt = 0;
  v.cuts++;
  v.at = f.t;
  say(f, 'vesselCut', v.x, VESSELS.knot);
  const i = f.vessels.indexOf(v),
    on = f.pumps.find(p => {
      const k = p.t / (VESSELS.run * BEAT);
      return k > BACK.from && k < BACK.to;
    });
  if (on) f.backs.push({ v: i, k: on.t / (VESSELS.run * BEAT), t: 0 });
}
/** A nuke: it tears through the vessel nearest to him. */
export function shock(f: Fight, x: number) {
  f.souls = [];
  f.drops = [];
  f.flames = [];
  const v = f.vessels.filter(whole1).sort((a, b) => abs(way(a.x, x)) - abs(way(b.x, x)))[0];
  if (v && f.bar >= 0 && shut(f)) cut(f, v);
}
/** Nothing feeds it any more: all it was about to do falls apart, and it hangs there. */
function fall(f: Fight, x: number) {
  const first = f.vessels.filter(v => v.live).sort((a, b) => a.at - b.at)[0];
  first.dry = true;
  hush(f, x, []);
  f.waves = [];
  f.spears = [];
  f.souls = [];
  f.drops = [];
  f.flames = [];
  f.pumps = [];
  f.open = PHASES[f.phase].open * BEAT;
  f.opened++;
  f.thump = 1;
  say(f, 'spent', f.x, f.y);
}
/** What can be hurt now, in the picture: X, Y, radius, and what it is: 0 its mouth, 1 its eyes and brow, 2 a vessel that it drinks through. */
export const targets = (f: Fight): [number, number, number, number][] => {
  if (f.change !== null || f.won || (f.bar < 0 && shut(f))) return [];
  const { mouth: m, eyes: e, brow: b } = FACE;
  return [
    ...(f.bar >= 0 && shut(f)
      ? f.vessels
          .filter(whole1)
          .map((v): [number, number, number, number] => [...plane(v.x, VESSELS.knot), VESSELS.r, 2])
      : []),
    [...onFace(f, 0, m.y), m.r, 0],
    ...[-1, 1].map((d): [number, number, number, number] => [...onFace(f, d * e.x, e.y), e.r, 1]),
    [...onFace(f, 0, b.y), b.r, 1],
  ];
};
/** How long a pattern is now, in beats. */
const beats = (f: Fight, b: Bar) => b.beats + (f.round ? (b.twist ?? 0) : 0);
function play(f: Fight, h: Target, L: Rules, dt: number) {
  const { bars } = PHASES[f.phase],
    now = bars[f.bar];
  if (f.open > 0) {
    if ((f.open -= dt) > 0) return;
    f.open = 0;
    f.rouse = ROUSE.beats * BEAT;
    f.clock = 1e9;
    f.thump = 1;
    say(f, 'spentEnd', f.x, f.y);
    say(f, 'heartRoar', f.x, f.y);
    drink(f, h.x);
  }
  if (!now || f.clock >= (beats(f, now) + (f.clock > 1e8 ? 0 : L.pause)) * BEAT) {
    if (!now && (f.wait -= dt) > 0) return;
    if (f.pulse !== null && f.pulse > 0.12 && f.pulse < 0.97 && (f.held += dt) < BEAT) return;
    f.held = 0;
    if (f.solo >= 0) f.bar = f.solo;
    else if (++f.bar >= bars.length) {
      f.bar = 0;
      f.round++;
    }
    f.clock = f.cued = f.flow = 0;
  }
  const soon = min(f.late, dt * 0.3);
  f.late -= soon;
  f.clock += dt + soon;
  {
    const every = PUMP[f.phase];
    if (every && f.clock >= (f.flow * every + 0.01) * BEAT && f.clock < (beats(f, bars[f.bar]) - 1) * BEAT) {
      f.flow++;
      /* What it squirts from above it can't send down. */ if (!f.attacks.some(a => a.kind === 'fount')) squeeze(f);
    }
  }
  bars[f.bar].cues.forEach((c, i) => {
    if ((f.cued >> i) & 1 || (c.twist && !f.round) || f.clock < c.at * BEAT - WARN[c.kind] * L.warn) return;
    f.cued |= 1 << i;
    strike(f, c, h, L);
  });
}
/** The artery roars until it is empty. */
function hush(f: Fight, x: number, left: Act[]) {
  const pours = (a: Act) => (a.kind === 'jet' || a.kind === 'fount') && a.hit;
  if (f.attacks.some(pours) && !left.some(pours)) say(f, 'jetEnd', x);
  f.attacks = left;
}
/** Those that still hold pull it over to their side. */
const tug = (f: Fight, x: number) => {
  const on = f.vessels.filter(whole1);
  return on.length && loose(f) ? clamp((on.reduce((n, v) => n + way(v.x, x), 0) / on.length) * 0.4, -60, 60) : 0;
};
/** It drinks where he is: what he has run away from it lets go, for one that is near him, and that one is as far gone. */
function follow(f: Fight, x: number) {
  for (const v of f.vessels)
    if (whole1(v) && abs(way(v.x, x)) > VESSELS.far) {
      const to = f.vessels
        .filter(o => !o.live && !o.dry && o.grown >= 1 && abs(way(o.x, x)) < VESSELS.near)
        .sort((a, b) => abs(way(a.x, x)) - abs(way(b.x, x)))[0];
      if (!to) return;
      to.live = true;
      to.hp = min(hardy(to), v.hp);
      v.live = false;
    }
}
/** Where its face goes. Its hands work on their own; its mouth has one job at a time. */
function hover(f: Fight, h: Target, dt: number) {
  const of = (k: Attack) => f.attacks.find(a => a.kind === k),
    go = (x: number, y: number, k: number) => {
      f.x += way(x, f.x) * min(1, dt * k);
      f.y += (y - f.y) * min(1, dt * k);
    },
    bite = of('bite'),
    jet = of('jet'),
    fount = of('fount');
  if (f.bar < 0) {
    const d = f.phase ? 1 : ease((WAKE - 0.3 - f.wait) / 1.3);
    if (f.phase || f.wait < WAKE - 0.3)
      go(h.x * +!!f.phase + f.x * +!f.phase, f.phase ? FACE.high : R + (FACE.high + 14 - R) * d, f.phase ? 4 : 9);
    return;
  }
  if (f.open > 0) return go(f.x, OPEN.low + 3 * sin(f.t * 23) * f.thump, 5);
  if (f.rouse > 0) return go(f.x + 18 * sin(f.t * 31), FACE.high + 14 * sin(f.t * 43), 14 * min(1, f.rouse));
  if (fount) {
    const u = fount.t - fount.warn;
    return go(
      h.x + clamp(way(f.x, h.x), -60, 60),
      FOUNT.high + 7 * sin(f.t * 2.3),
      u < 0 ? 1.2 + 3 * ease(fount.t / 0.8) : 3,
    );
  }
  if (bite && !(jet && jet.t < jet.warn + jet.long)) {
    const u = bite.t - bite.warn;
    if (u < -0.13) go(bite.x, BITE.rear, u < -BITE.lock ? 6 : 16);
    else if (u < BITE.stuck) {
      f.x = bite.x;
      f.y = BITE.rear + (BITE.low - BITE.rear) * clamp((u + 0.13) / 0.13, 0, 1) ** 2;
    } else go(bite.x, FACE.high, 6);
    return;
  }
  if (jet && jet.t < jet.warn + jet.long) {
    if (jet.t >= jet.warn - 0.12) {
      f.x = jet.x;
      f.y += (FACE.high - 8 - f.y) * min(1, dt * 6);
    } else go(jet.x, FACE.high + 10, 7);
    return;
  }
  if (of('souls')) return go(f.x, FACE.high + 6, 2.5);
  go(h.x + 50 * sin(f.t * 0.8) + tug(f, h.x), FACE.high + 9 * sin(f.t * 1.9), 2.4);
}
/** One step. He has already moved. */
export function step(f: Fight, h: Target, dt: number) {
  f.events = [];
  f.t += dt;
  f.thump = max(0, f.thump - dt * 3.2);
  for (let i = 0; i < 2; i++) f.heat[i] = max(0, f.heat[i] - dt * 4);
  if (f.won) return;
  if (f.change !== null) {
    if (f.change < 0) {
      /* It pulls itself up to the middle of everything it is tied to, and drops back in front of him when it is full. */ const t =
          f.change + GULP,
        k = dt * (t < GULP - 0.95 ? 2.4 * ease(t / 0.9) : 7);
      f.y += ((t < GULP - 0.95 ? R - 8 : FACE.high + 8) - f.y) * min(1, k);
      f.x += way(h.x, f.x) * min(1, dt * 2);
      f.choke = max(0, f.choke - dt);
    }
    const was = f.change;
    f.change += dt;
    if (was < 0 && f.change >= 0) say(f, 'heartBreak', h.x, 60);
    return;
  }
  const L = LEVELS[f.level],
    near = (x: number, w: number) => abs(way(h.x, x)) < w + 5,
    was = f.wait;
  play(f, h, L, dt);
  hover(f, h, dt);
  if (f.bar < 0) {
    const now = (at: number) => was > at && f.wait <= at;
    if (!f.phase && now(OPENS)) say(f, 'eyeOpen', f.x, f.y);
    if (now(f.phase ? 0.75 : ROARS)) {
      say(f, 'heartRoar', f.x, f.y);
      f.thump = 1;
    }
  }
  // It beats by itself, too: quicker the worse it gets.
  f.ticks += dt;
  if (f.ticks > BEAT * (f.phase === 2 ? 1 : 2)) {
    f.ticks = 0;
    f.thump = max(f.thump, 0.45);
    say(f, 'giantHeart', h.x);
  }
  for (const a of [...f.attacks]) {
    a.t += dt;
    RUN[a.kind](f, a, L, h, dt);
  }
  hush(
    f,
    h.x,
    f.attacks.filter(a => !a.done),
  );
  if (f.open > 0) f.heat = [1, 1];
  // It shakes: its blood flies off it, and the new vessels whip down.
  if (f.rouse > 0) {
    const was = ROUSE.beats * BEAT - f.rouse,
      now = was + dt;
    f.rouse = max(0, f.rouse - dt);
    if (was < ROUSE.rain && now >= ROUSE.rain) {
      for (let i = 0; i < ROUSE.n; i++)
        f.drops.push({ x: f.x, y: f.y - 20, vx: (i - (ROUSE.n - 1) / 2) * 42, vy: 60 + 16 * (i % 2), id: ++f.born });
      f.thump = 1;
    }
  }
  for (const v of f.vessels)
    if (v.plant !== null) {
      v.plant -= dt;
      if (v.plant > 0) continue;
      v.plant = null;
      v.grown = 1;
      v.hp = hardy(v);
      say(f, 'spear', v.x);
      say(f, 'vesselGrow', v.x, VESSELS.knot);
      if (near(v.x, ROUSE.r) && h.y < ROUSE.high) h.blow(v.x, 'Its vein');
    }
  // What it uses burns: its mouth when it spits, breathes or screams, its eyes when it strikes with its hands, or lies there with its teeth in the floor.
  for (const a of f.attacks) {
    if (a.kind === 'fount' && a.t > a.warn && !a.hit) continue;
    const k = ease(a.t / (a.warn * 0.8)),
      i = a.kind === 'wave' || a.kind === 'pulse' || a.kind === 'spear' || a.kind === 'bite' ? 1 : 0;
    f.heat[i] = max(f.heat[i], k);
  }
  for (const w of f.waves) {
    w.t += dt;
    w.x += w.dir * WAVE.speed * dt;
    if (near(w.x, WAVE.r) && h.y < WAVE.high) h.blow(w.x, 'Wave of blood');
  }
  f.waves = f.waves.filter(w => w.t < WAVE.life);
  for (const s of f.spears) {
    const was = s.t - s.warn;
    s.t += dt;
    const u = s.t - s.warn;
    if (u < -SPEAR.lock) s.x = h.x;
    if (was < 0 && u >= 0) {
      say(f, 'spear', s.x);
      f.thump = 0.7;
    }
    if (u >= -0.03 && u < 0.1 && near(s.x, SPEAR.r)) h.blow(s.x, 'Its claws');
  }
  f.spears = f.spears.filter(s => s.t < s.warn + SPEAR.stay + 0.35);
  for (const p of f.pumps) {
    p.t += dt;
    if (p.t < VESSELS.run * BEAT) continue;
    p.t = 1e9;
    for (const v of f.vessels)
      if (whole1(v) && abs(way(v.x, h.x)) < VESSELS.reach) {
        for (const vx of fan(p.n, PHASES[f.phase].press ? loose(f) : 0))
          f.drops.push({ x: v.x, y: 2, vx, vy: SPIT.up - abs(vx) * 0.12, id: ++f.born });
        say(f, 'vesselSpit', v.x);
      }
  }
  f.pumps = f.pumps.filter(p => p.t < 1e8);
  for (const q of f.drops) {
    q.vy -= SPIT.fall * dt;
    q.x += q.vx * dt;
    q.y += q.vy * dt;
    if (touches(h, h.x + way(q.x, h.x), q.y, SPIT.r - 1)) h.blow(q.x, 'Spat blood');
  }
  f.drops = f.drops.filter(q => q.y > 0 || q.vy > 0);
  for (const v of f.vessels) {
    v.hurt = max(0, v.hurt - dt * 6);
    const back = PHASES[f.phase].back;
    if (back && v.live && v.grown < 1 && v.plant === null && shut(f) && (v.grown += dt / (back * BEAT)) >= 1) {
      v.grown = 1;
      v.hp = hardy(v);
      say(f, 'vesselGrow', v.x, VESSELS.knot);
    }
  }
  if (f.bar >= 0 && shut(f) && f.rouse <= 0) follow(f, h.x);
  f.choke = max(0, f.choke - dt * 0.9);
  for (const b of f.backs)
    if ((b.t += dt) >= BACK.up) {
      f.hp -= BACK.harm;
      f.choke = 1;
      f.thump = 1;
      f.heat = [1, 1];
      say(f, 'clotBurst', ...ground(...onFace(f, 0, FACE.mouth.y)));
    }
  f.backs = f.backs.filter(b => b.t < BACK.up);
  for (const s of f.souls) {
    s.t += dt;
    s.X += s.vx * dt;
    s.Y += s.vy * dt;
    const [x, y] = ground(s.X, s.Y);
    if (touches(h, h.x + way(x, h.x), y, SOULS.r - 2)) h.blow(x, 'Screaming dead');
    if (y < 4) {
      s.t = 99;
      say(f, 'soulLand', x, 2);
    }
  }
  f.souls = f.souls.filter(s => s.t < 6);
  for (const s of f.flames) {
    s.X += s.vx * dt;
    s.Y += s.vy * dt;
    const [x, y] = ground(s.X, s.Y);
    if (touches(h, h.x + way(x, h.x), y, FOUNT.r - 1)) h.blow(x, 'Flaming blood');
    if (y < 2) {
      s.gone = true;
      if (abs(way(x, h.x)) < 230) say(f, 'soulLand', x, /* Only heard: no sparks round his feet. */ 0);
    }
  }
  f.flames = f.flames.filter(s => !s.gone);
  const deep = !shut(f),
    face = targets(f).filter(t => t[3] < 2);
  for (const b of h.shots)
    if (!b.dead) {
      const [X, Y] = plane(b.x, b.y),
        wide = b.wide ?? 0;
      for (const s of f.souls)
        if (hypot(X - s.X, Y - s.Y) < SOULS.r + 3 + wide) {
          b.dead = true;
          s.t = 99;
          say(f, 'clotPop', b.x, b.y);
          break;
        }
      if (!b.dead)
        for (const q of f.drops)
          if (hypot(way(b.x, q.x), b.y - q.y) < SPIT.r + 2 + wide) {
            b.dead = true;
            q.y = -9;
            q.vy = -1;
            say(f, 'clotHit', b.x, b.y);
            break;
          }
      if (!b.dead)
        for (const s of f.flames)
          if (hypot(X - s.X, Y - s.Y) < FOUNT.r + 2.5 + wide) {
            b.dead = s.gone = true;
            say(f, 'clotHit', b.x, b.y);
            break;
          }
      if (!b.dead && f.bar >= 0 && !deep)
        for (const v of f.vessels)
          if (whole1(v) && hypot(way(b.x, v.x), b.y - VESSELS.knot) < VESSELS.r + wide) {
            b.dead = true;
            v.hurt = 1;
            if ((v.hp -= harm(h, b)) <= 0) cut(f, v);
            else say(f, 'clotHit', b.x, b.y);
            break;
          }
      if (b.dead) continue;
      for (const [vx, vy, vr, i] of face)
        if (hypot(X - vx, Y - vy) < vr + wide) {
          b.dead = true;
          f.hits++;
          f.hp -= harm(h, b) * (deep ? OPEN.power : 1);
          if (deep) f.heat[i] = 1;
          f.events.push({ kind: 'hit', x: b.x, y: b.y, vx: b.vx, vy: b.vy, deep });
          break;
        }
      if (f.hp <= 0) break;
    }
  f.souls = f.souls.filter(s => s.t < 6);
  f.flames = f.flames.filter(s => !s.gone);
  if (f.hp <= 0) tear(f, h);
  else if (f.solo < 0 && f.bar >= 0 && shut(f) && f.vessels.every(v => !v.live || (v.grown < 1 && v.plant === null)))
    fall(f, h.x);
}
function tear(f: Fight, h: Target) {
  f.hp = 0;
  f.backs = [];
  hush(f, h.x, []);
  f.waves = [];
  f.spears = [];
  f.souls = [];
  f.drops = [];
  f.flames = [];
  f.pumps = [];
  f.heat = [0, 0];
  f.open = f.rouse = 0;
  f.thump = 1;
  if (f.phase === 2) {
    f.won = true;
    say(f, 'heartDie', h.x, 60);
  } else if (f.phase) {
    f.change = 0;
    say(f, 'heartBreak', h.x, 60);
  } else f.change = -GULP;
}
/** It has drunk, and hangs in front of him again. */
export const full = (f: Fight) => {
  f.change = -0.001;
  f.y = FACE.high + 8;
  f.choke = 0;
};
/** He has come down on the other side, at x, and it comes after him: the next phase. */
export function land(f: Fight, x: number) {
  f.phase++;
  f.hp = f.full = PHASES[f.phase].hp;
  f.change = null;
  f.bar = -1;
  f.round = 0;
  f.open = f.rouse = f.opened = 0;
  f.wait = 1.5;
  f.x = x;
  f.y = 520;
  f.vessels = whole();
  drink(f, x);
  f.events.push({ kind: 'phase', x: f.phase, y: 0 });
}

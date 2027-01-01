// The fight at the head, face to face, as rules only: no drawing, no clock, no randomness. x is the distance along the halo; the fight takes six pieces of it, three on each side of 0.
// Its face hangs beside him in his own plane, now left, now right, and its hands grip the halo. All that hurts comes at him from its mouth, its fingers, or the hole where its eye was.
// What sets this fight apart: he takes it to pieces, and it takes his ground to pieces, and both last. Every piece of the halo has one finger that reaches it. A finger that has struck is stuck in the bone, and can be shot off;
// then that piece is out of its reach for good. In the last part its mouth bites off the piece where he stood, so he chooses which ground he loses: the safe one, or one under a living finger. A gap also stops the flood.
// Once it has stood up it also drags the halo round: the ground goes towards its mouth or away from it with him on it, and every hole goes along. So where it has bitten comes back later, somewhere else.
import sheet from '../audio/tracks.json';
import { LEVELS, clamp, ease, harm, touches, type Event, type Level, type Target } from '../combat';
import { missed } from '../clear';
import { RING, TILE, TILES } from './shape';
export const ROUND = 2 * Math.PI * RING,
  BEAT = 60 / sheet.tracks.boss.bpm;
/** Pieces that were missing long before, far round where he never comes. */
export const GAPS: number[] = [8, 14, 20, 26, 32, 38, 44];
/** Pieces that broke when it heaved itself up, counted like Fight.gone: just beyond his ground on either side, so that the first drag brings one of them in. */
const TORN = [7, TILES - 2];
const mod = (v: number, m: number) => ((v % m) + m) % m;
/** The short way round from b to a, with its sign. */
export const way = (a: number, b: number) => mod(a - b + ROUND / 2, ROUND) - ROUND / 2;
/** The pieces he fights on, from the left, and the middle of each. */
export const LANES = 6,
  middle = (i: number) => (i - (LANES - 1) / 2) * TILE,
  laneOf = (x: number) => clamp(Math.floor(x / TILE + LANES / 2), 0, LANES - 1);
/** Neither he nor what hunts him gets further out than this. */
export const EDGE = (LANES / 2) * TILE - 7;
/** The number of a piece all round the halo. */
export const piece = (i: number) => mod(i - LANES / 2, TILES);

export type Attack = 'stab' | 'roll' | 'chord' | 'spit' | 'wave' | 'clutch' | 'bite' | 'turn';
/** Seconds of build-up at Normal. */
export const WARN: Record<Attack, number> = {
  stab: 1.05,
  roll: 1.05,
  chord: 1.15,
  spit: 0.7,
  wave: 0.95,
  clutch: 1.05,
  bite: 1.6,
  turn: 1.15,
};
/** It hooks its hand over the halo and drags it. from: how far out it takes hold, and mid: the same when it goes away from its mouth, so that the hand never hides the eye. pieces: how far. beats: how long that takes. ramp: seconds until it is up to speed, and to stop; in between about 72 a second, a good deal slower than he runs. */
export const TURN = { from: 150, mid: 5, pieces: 2, beats: 4.5, ramp: 0.35 };
/** A finger. r: half as wide as it hurts. lock: from here on it doesn't move sideways any more. drop: seconds it falls. hurts: seconds it hurts after landing. stuck: beats it is stuck. hp: what it takes to shoot it off. reach: how far from the middle of its piece it strikes. gap: beats between two blows. */
export const STAB = {
  r: 15,
  lock: 0.55,
  drop: 0.16,
  hurts: 0.1,
  stuck: 3,
  lift: 0.45,
  hp: 20,
  reach: 30,
  gap: 2,
  roll: 0.5,
  chord: 2.5,
  high: 122,
};
/** What it spits straight at him. every: beats between two. */
export const SPIT = {
  speed: { normal: 215, hard: 240, nightmare: 262 } as Record<Level, number>,
  r: 6,
  /* from its mouth */ every: 0.5,
  x: 150,
  y: 60,
};
/** What it brings up runs along the halo to the other side, low enough to leap. */
export const WAVE = {
  speed: { normal: 200, hard: 218, nightmare: 236 } as Record<Level, number>,
  long: 34,
  high: 21,
  every: 2,
};
/** The mouth. reach: the furthest piece from its side that it gets, counted from 0. lock: seconds before the blow from which the place is settled. stuck: beats its teeth are stuck. most: pieces it bites off. harm: what a shot into it does. */
export const BITE = { reach: 3, lock: 1, hurts: 0.12, stuck: 4, most: 3, harm: 3, r: 30 };
/** Its burst eye. The hand on that side closes over it (in ready seconds) and squeezes, and molten blood shoots out, once every so many beats. fly: seconds until a clot comes down. r: how large. land: how far to either side it splashes. burn: seconds it burns there. low: a leap clears that. hold: what a shot does through the fingers. open: beats the eye lies bare afterwards, and shots do more by harm. */
export const CLUTCH = {
  every: 2,
  fly: 1.1,
  fall: 520,
  r: 10,
  land: 15,
  burn: 0.6,
  low: 9,
  hold: 0.5,
  open: 3,
  harm: 2,
  r0: 30,
};
/** Seconds it takes the face to sink and come up on the other side. */
export const CROSS = 1.3;

export interface Cue {
  at: number;
  kind: Attack;
  /** how often it comes in a row */
  times?: number;
  /** the halo is pushed away from its mouth, and what it has bitten comes back */
  away?: boolean;
}
export interface Bar {
  name: string;
  beats: number;
  cues: Cue[];
  /** The same pattern the next time it comes, with more in it. */
  twist: Cue[];
  /** beats of that */
  long: number;
  /** Afterwards the face goes over to the other side. */
  cross?: boolean;
}
const cue = (at: number, kind: Attack, times = 1): Cue => ({ at, kind, times }),
  back = (at: number): Cue => ({ at, kind: 'turn', away: true });
/** Full health is for one rifle, 18 a second (see MIGHT in weapons.ts): 10 to 13 seconds a part if every shot hits. The fight must not drag. */
export const PHASES: { name: string; hp: number; bars: Bar[] }[] = [
  // One finger at a time, then all of them in turn, then half of them at once.
  {
    name: 'Its Fingers',
    hp: 190,
    bars: [
      {
        name: 'One Finger',
        beats: 11,
        cues: [cue(3, 'stab', 2), cue(9, 'wave')],
        twist: [cue(3, 'stab', 3), cue(8, 'wave', 2)],
        long: 12,
      },
      {
        name: 'Drumming',
        beats: 11,
        cues: [cue(3, 'roll'), cue(9, 'spit')],
        twist: [cue(3, 'roll'), cue(7, 'spit'), cue(10, 'roll')],
        long: 14,
        cross: true,
      },
      {
        name: 'Both Hands',
        beats: 11,
        cues: [cue(3, 'chord', 2), cue(10, 'wave')],
        twist: [cue(3, 'chord', 3), cue(9, 'wave'), cue(12, 'stab')],
        long: 14,
      },
    ],
  },
  // Its eye has burst. It holds its hand over the hole, and what it presses out rains on him. It has only the fingers he left it: the fewer they are, the barer the wound, and the more blood gets through.
  {
    name: 'Half Blind',
    hp: 190,
    bars: [
      {
        name: 'Holding Its Eye',
        beats: 10,
        cues: [cue(3, 'stab'), cue(5, 'clutch', 2)],
        twist: [cue(3, 'stab', 2), cue(6, 'clutch', 3)],
        long: 13,
      },
      {
        name: 'Groping',
        beats: 11,
        cues: [cue(3, 'roll'), cue(9, 'clutch')],
        twist: [cue(3, 'roll'), cue(8, 'clutch', 2)],
        long: 13,
      },
      {
        name: 'Weeping',
        beats: 11,
        cues: [cue(3, 'clutch', 2), cue(8, 'wave')],
        twist: [cue(3, 'clutch', 3), cue(6, 'stab'), cue(10, 'wave')],
        long: 13,
      },
    ],
  },
  // It eats the ground from under him.
  {
    name: 'It Eats',
    hp: 230,
    bars: [
      {
        name: 'Dragged In',
        beats: 14,
        cues: [cue(3, 'turn'), cue(6, 'stab'), cue(9, 'bite')],
        twist: [cue(3, 'turn'), cue(4, 'stab', 2), cue(9, 'bite'), cue(11, 'stab')],
        long: 14,
      },
      {
        name: 'Chewing',
        beats: 16,
        cues: [back(3), cue(5, 'spit'), cue(9, 'bite'), cue(14, 'wave')],
        twist: [cue(3, 'wave'), back(4), cue(7, 'stab'), cue(11, 'bite'), cue(13, 'stab'), cue(16, 'spit', 2)],
        long: 18,
        cross: true,
      },
      {
        name: 'Everything',
        beats: 20,
        cues: [cue(3, 'roll'), cue(5, 'turn'), cue(11, 'bite'), back(16), cue(17, 'wave', 2)],
        twist: [cue(3, 'chord', 2), cue(5, 'turn'), cue(11, 'bite'), cue(13, 'stab'), back(16), cue(17, 'wave', 2)],
        long: 21,
        cross: true,
      },
    ],
  },
];
/** Is the pattern being played with its twist? On Nightmare always. */
export const twisted = (f: Fight) => f.level === 'nightmare' || f.round > PHASES[f.phase].bars.length;

/** One attack on its way. t: seconds since it began; it strikes at warn. n: how many blows so far, of times. x: where. dir: which way. */
export interface Act {
  kind: Attack;
  t: number;
  warn: number;
  n: number;
  times: number;
  done: boolean;
  x: number;
  dir: number;
  lane: number;
  hit: boolean;
  ground: number;
}
/** One finger, over one piece of the halo. on: it is striking; t runs, and it lands at warn. aimed: it goes for him, otherwise for the middle of its piece. cut: seconds since it was shot off, 0 as long as it is whole. */
export interface Finger {
  hp: number;
  on: boolean;
  t: number;
  warn: number;
  x: number;
  aimed: boolean;
  hit: boolean;
  hurt: number;
  cut: number;
  /** How far it lies over the burst eye, 0..1, and where that is. */
  hold: number;
  at: [number, number];
}
export interface Spit {
  x: number;
  y: number;
  vx: number;
  vy: number;
  id: number;
  dead?: boolean;
}
export interface Wave {
  x: number;
  dir: number;
  t: number;
  id: number;
  /** it ran into a gap */
  dead?: boolean;
}
/** What it presses out of its eye, in an arc to x = to. */
export interface Clot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  to: number;
  id: number;
  dead?: boolean;
}
/** Where one burst, still burning. */
export interface Burn {
  x: number;
  t: number;
}
export interface Fight {
  t: number;
  level: Level;
  hp: number;
  /** Full health in this phase. */
  full: number;
  phase: number;
  won: boolean;
  events: Event[];
  /** Which side its face is on, and how far it has sunk on its way over, 0..1. */
  side: number;
  crossing: number;
  sunk: number;
  jaw: number;
  /** pulled back before it bites or spews, 0..1 */
  rear: number;
  /** Where the front of its mouth is while it bites, 0 at home, 1 at the place. */
  lunge: number;
  /** The place it goes for. */
  mouth: number;
  flinch: number;
  /** How bright its eyes burn. */
  heat: number;
  fingers: Finger[];
  attacks: Act[];
  spits: Spit[];
  waves: Wave[];
  clots: Clot[];
  burns: Burn[];
  /** How hard it squeezes its eye, 0..1. */
  squeeze: number;
  /** Seconds the eye still lies bare. */
  bare: number;
  /** Which pieces it has bitten off, all round the halo: 0 to 5 are the ones he stood on at the start. See missing(). */
  gone: boolean[];
  /** How far the halo has been dragged round, to the right; the same in whole pieces, where it is or is on its way to; and how far it went in this step. */
  turn: number;
  shift: number;
  slide: number;
  born: number;
  /** Where the eye that is turned to him is seen on his plane now, set by the zone before each step. Null: worked out here. */
  eye: [number, number] | null;
  /** The same for the hole where the other one was. */
  wound: [number, number] | null;
  /** Seconds left of the pause between two phases. */
  change: number;
  wait: number;
  bar: number;
  clock: number;
  cued: number;
  cues: Cue[];
  long: number;
  round: number;
  hits: number;
  over: boolean;
  rest: number;
  /** Seconds the picture has stood still, which the bar has to catch up with. */
  late: number;
  /** How far the music is into its beat, 0..1. A bar waits for the beat. */
  pulse: number | null;
  held: number;
  /** Plays one bar for ever, for testing. */
  solo: number;
}
const whole = (): Finger => ({
  hp: STAB.hp,
  on: false,
  t: 0,
  warn: 1,
  x: 0,
  aimed: false,
  hit: false,
  hurt: 0,
  cut: 0,
  hold: 0,
  at: [0, 0],
});
export const begin = (level: Level = 'normal', phase = 0, solo = -1): Fight => ({
  t: 0,
  level,
  hp: PHASES[phase].hp,
  full: PHASES[phase].hp,
  phase,
  won: false,
  events: [],
  side: -1,
  crossing: 0,
  sunk: 0,
  jaw: 0,
  rear: 0,
  lunge: 0,
  mouth: 0,
  flinch: 0,
  heat: 0,
  fingers: Array.from({ length: LANES }, whole),
  attacks: [],
  spits: [],
  waves: [],
  clots: [],
  burns: [],
  squeeze: 0,
  bare: 0,
  gone: Array.from({ length: TILES }, (_, i) => phase === 2 && TORN.includes(i)),
  turn: 0,
  shift: 0,
  slide: 0,
  born: 0,
  eye: null,
  wound: null,
  change: 0,
  wait: 1.5,
  bar: -1,
  clock: 0,
  cued: 0,
  cues: [],
  long: 0,
  round: 0,
  hits: 0,
  over: false,
  rest: 0,
  late: 0,
  pulse: null,
  held: 0,
  solo,
});
/** Which piece of the halo lies, or is about to come to lie, in a lane. */
export const ring = (f: Fight, lane: number) => mod(lane - f.shift, TILES);
/** Is there no ground in that lane? */
export const missing = (f: Fight, lane: number) => hollow(f, ring(f, lane));
const hollow = (f: Fight, i: number) => f.gone[i] || GAPS.includes(piece(i));
/** The ground under him: the halo as it lies now, without what it has bitten off. */
export const floorAt = (f: Fight, x: number): number =>
  hollow(f, mod(Math.floor((x - f.turn) / TILE + LANES / 2), TILES)) ? -Infinity : 0;
/** Where he is put back after a fall: the nearest piece that is left. */
export const firm = (f: Fight, x: number) =>
  [...Array(LANES).keys()]
    .map(i => middle(i) + f.turn - f.shift * TILE)
    .filter(m => floorAt(f, m) === 0 && Math.abs(m) < EDGE)
    .sort((a, b) => Math.abs(a - x) - Math.abs(b - x))[0];
/** The ground takes along whoever stands on it. In the air it passes under him. */
export function carry(f: Fight, h: { x: number; grounded: boolean }) {
  if (f.slide && h.grounded) h.x = clamp(h.x + f.slide, -EDGE, EDGE);
}
/** Where a finger's nail is: x, and how high above the halo. At rest they hang beyond the edge, three on each side. */
export function nail(f: Fight, i: number): [number, number] {
  const q = f.fingers[i],
    s = i < 3 ? -1 : 1,
    slot = i < 3 ? i : 5 - i,
    rx = s * (EDGE + 12 + 17 * (2 - slot)),
    ry = 12 + 5 * Math.sin(f.t * 1.3 + i * 1.7);
  if (!q.on) return [rx, ry];
  const u = q.t - q.warn,
    off = u - STAB.stuck * BEAT;
  if (off > 0) {
    const k = ease(off / STAB.lift);
    return [q.x + (rx - q.x) * k, ry * k + 90 * Math.sin(Math.PI * k)];
  }
  if (u >= 0) return [q.x, 0];
  const rise = ease(q.t / Math.max(0.3, q.warn * 0.55)),
    up = STAB.high + 22 * ease((u + 0.5) / 0.3);
  if (u > -STAB.drop) {
    const k = (u + STAB.drop) / STAB.drop;
    return [q.x, up * (1 - k * k)];
  }
  return [rx + (q.x - rx) * rise, ry + (up - ry) * rise + 40 * Math.sin(Math.PI * rise)];
}
/** Is it stuck in the bone, where he can shoot it off? */
export const stuck = (q: Finger) => q.on && q.hit && q.t - q.warn < STAB.stuck * BEAT;
/** Where its burst eye is. */
export const hole = (f: Fight): [number, number] => f.wound ?? [f.side * 84, 83];
/** The fingers that can lie over it: the three on the side of its face. */
export const hand = (f: Fight) => (f.side < 0 ? [0, 1, 2] : [5, 4, 3]);
/** Are its teeth stuck? */
export const biting = (f: Fight) => f.attacks.find(a => a.kind === 'bite' && a.hit && a.t - a.warn < BITE.stuck * BEAT);
/** The front of its mouth, where it is now. */
export const lips = (f: Fight) => {
  const home = f.side * (EDGE + 28);
  return home + (f.mouth - home) * f.lunge;
};

const say = (f: Fight, kind: string, x = 0, y = 0) => {
  f.events.push({ kind, x, y });
};
type Rules = typeof LEVELS.normal;
const lead = (k: Attack, L: Rules) => WARN[k] * (k === 'bite' ? Math.max(0.85, L.warn) : L.warn);
/** Raises a finger, unless it is gone or busy. */
function raise(f: Fight, i: number, warn: number, aimed: boolean) {
  const q = f.fingers[i];
  if (q.cut || q.on || q.hold > 0.1 || missing(f, i)) return false;
  q.on = true;
  q.at = [0, 0];
  q.t = 0;
  q.warn = warn;
  q.aimed = aimed;
  q.hit = false;
  q.x = middle(i);
  say(f, 'warnStab', middle(i));
  return true;
}
function spit(f: Fight, h: Target) {
  const x = f.side * SPIT.x,
    y = SPIT.y,
    tx = h.x,
    ty = h.y + 20,
    d = Math.hypot(tx - x, ty - y) || 1,
    v = SPIT.speed[f.level];
  f.spits.push({ x, y, vx: ((tx - x) / d) * v, vy: ((ty - y) / d) * v, id: ++f.born });
  say(f, 'spitOut', x, y);
  f.jaw = 1;
}
const beside = (h: Target, x: number, r: number) => Math.abs(h.x - x) < r + 5;
const RUN: Record<Attack, (f: Fight, a: Act, L: Rules, h: Target, dt: number) => void> = {
  // The finger that reaches him. Where that one is gone, it spits.
  stab(f, a, L, h) {
    if (a.t >= a.n * STAB.gap * BEAT && a.n < a.times) {
      a.n++;
      if (!raise(f, laneOf(h.x), WARN.stab * L.warn, true)) {
        f.rear = Math.max(f.rear, 0.5);
        spit(f, h);
      }
    }
    a.done = a.n >= a.times && a.t > a.warn + (a.n - 1) * STAB.gap * BEAT + STAB.hurts;
  },
  // All of them, one after the other, from one side to the other, each to where he is on its own piece.
  roll(f, a, L) {
    while (a.n < LANES && a.t >= a.n * STAB.roll * BEAT) {
      raise(f, a.dir > 0 ? a.n : LANES - 1 - a.n, WARN.roll * L.warn, true);
      a.n++;
    }
    a.done = a.n >= LANES && a.t > a.warn + LANES * STAB.roll * BEAT;
  },
  // Every other one, then the ones between.
  chord(f, a, L) {
    if (a.n < a.times && a.t >= a.n * STAB.chord * BEAT) {
      for (let i = (a.n + (a.dir > 0 ? 0 : 1)) % 2; i < LANES; i += 2) raise(f, i, WARN.chord * L.warn, false);
      a.n++;
    }
    a.done = a.n >= a.times && a.t > a.warn + (a.n - 1) * STAB.chord * BEAT + STAB.hurts;
  },
  // Three clods, each to where he is.
  spit(f, a, L, h) {
    const all = L.spit * a.times,
      u = a.t - a.warn;
    if (u < 0) {
      f.jaw = Math.max(f.jaw, 0.8 * ease(a.t / a.warn));
      f.rear = Math.max(f.rear, 0.6 * ease(a.t / a.warn));
    }
    if (u >= a.n * SPIT.every * BEAT && a.n < all) {
      a.n++;
      spit(f, h);
    }
    a.done = a.n >= all;
  },
  // It retches, and what comes up runs along the halo.
  wave(f, a) {
    const u = a.t - a.warn;
    if (u < 0) {
      f.jaw = Math.max(f.jaw, ease(a.t / a.warn));
      f.rear = Math.max(f.rear, ease(a.t / a.warn));
    }
    if (u >= a.n * WAVE.every * BEAT && a.n < a.times) {
      a.n++;
      f.jaw = 1;
      f.waves.push({ x: f.side * (EDGE + 8), dir: -f.side, t: 0, id: ++f.born });
      say(f, 'waveOut', f.side * EDGE);
    }
    a.done = a.n >= a.times;
  },
  // Its hand over the hole, it squeezes. The blood comes down on every other piece from where he stands, so there is room beside each, and one piece more for every finger that is missing.
  clutch(f, a, L, h) {
    const u = a.t - a.warn,
      all = hand(f),
      last = (a.times - 1) * CLUTCH.every * BEAT,
      k = u < last + 0.35 ? ease(a.t / (a.warn * 0.75)) : 1 - ease((u - last - 0.35) / 0.4);
    for (const i of all) {
      const q = f.fingers[i];
      if (q.cut || q.on) q.hold = 0;
      else {
        q.hold = k;
        q.at = hole(f);
      }
    }
    const next = a.n * CLUTCH.every * BEAT - u;
    if (a.n < a.times) f.squeeze = Math.max(f.squeeze, ease(1 - next / 0.5));
    f.rear = Math.max(f.rear, 0.5 * f.squeeze);
    if (a.n < a.times && next <= 0) {
      a.n++;
      const [x, y] = hole(f),
        own = laneOf(h.x),
        T = CLUTCH.fly * Math.max(0.85, L.warn),
        many = 2 + +all.some(i => f.fingers[i].cut > 0);
      [...Array(LANES).keys()]
        .filter(i => (i - own) % 2 === 0 && !missing(f, i))
        .sort((p, q) => Math.abs(p - own) - Math.abs(q - own))
        .slice(0, many)
        .forEach(i => {
          const to = i === own ? clamp(h.x, middle(i) - 16, middle(i) + 16) : middle(i);
          f.clots.push({ x, y, vx: (to - x) / T, vy: (CLUTCH.fall * T) / 2 - y / T, to, id: ++f.born });
        });
      say(f, 'spurt', x, y);
      f.flinch = 1;
    }
    a.done = u > last + 0.75;
    if (a.done) {
      f.bare = CLUTCH.open * BEAT;
      for (const i of all) f.fingers[i].hold = 0;
    }
  },
  // It draws back, opens, and lunges along the halo to where he stands. Then its teeth are stuck in the bone, and he can shoot down its throat until it tears the piece off.
  bite(f, a, _L, h) {
    const u = a.t - a.warn,
      S = f.side,
      count = (x: number) => (S < 0 ? laneOf(x) : LANES - 1 - laneOf(x)),
      back = (n: number) => (S < 0 ? n : LANES - 1 - n);
    if (u < -BITE.lock) {
      let n = Math.min(BITE.reach, count(h.x));
      while (n > 0 && missing(f, back(n))) n--;
      while (n < BITE.reach && missing(f, back(n))) n++;
      a.lane = back(n);
      a.x = middle(a.lane) - S * (TILE / 2 - 4);
      f.mouth = a.x;
    }
    if (u < 0) {
      const k = ease(a.t / (a.warn * 0.7));
      f.rear = k * (1 - ease((u + 0.14) / 0.14));
      f.jaw = k;
      f.lunge = u > -0.14 ? ((u + 0.14) / 0.14) ** 2 : 0;
      f.heat = Math.max(f.heat, k);
      return;
    }
    if (!a.hit) {
      a.hit = true;
      f.lunge = 1;
      f.jaw = 0.45;
      say(f, 'biteDown', a.x);
    }
    if (u < BITE.hurts && (h.x - a.x) * S > -5) h.blow(a.x, 'Its teeth');
    const off = u - BITE.stuck * BEAT;
    if (off < 0) {
      f.lunge = 1;
      f.jaw = Math.max(f.jaw, 0.42 + 0.05 * Math.sin(a.t * 21));
      return;
    }
    if (!a.n) {
      a.n = 1;
      const i = a.lane;
      if (
        [...Array(LANES).keys()].filter(q => missing(f, q)).length < BITE.most &&
        ![-1, 0, 1].some(d => missing(f, i + d))
      ) {
        f.gone[ring(f, i)] = true;
        f.fingers[i].on = false;
        say(f, 'bitOff', middle(i));
      } else say(f, 'letGo', a.x);
    }
    f.lunge = 1 - ease(off / 0.5);
    a.done = off > 0.5;
  },
  // Its hand comes over the halo from behind, hooks its nails in, and drags the ground across to the other side: towards its mouth, or away from it. Where the hand lands tells which way. All that stands, sticks or runs on it goes along.
  turn(f, a) {
    const u = a.t - a.warn,
      T = TURN.beats * BEAT,
      gone = (v: number) => {
        // The same speed all the way, but for the start and the stop.
        const r = TURN.ramp,
          q = clamp(v, 0, T),
          up = Math.min(q, r),
          down = Math.max(0, q - T + r);
        return ((up * up) / 2 / r + Math.max(0, q - r) - (down * down) / 2 / r) / (T - r);
      };
    a.x = -a.dir * (a.dir === f.side ? TURN.from : TURN.mid) + (a.hit ? f.turn - a.ground : 0);
    if (u < 0) return;
    if (!a.hit) {
      a.hit = true;
      a.ground = f.turn;
      f.shift += a.dir * TURN.pieces;
      say(f, 'dragOn', a.x);
    }
    const to = a.ground + a.dir * TURN.pieces * TILE * gone(u);
    f.slide += to - f.turn;
    f.turn = to;
    if (u >= T && !a.n) {
      a.n = 1;
      f.turn = f.shift * TILE;
      say(f, 'dragOff', a.x);
    }
    a.done = u > T + 0.5;
  },
};
/** What a shot can hurt now: x, y on his plane, radius, what it is, and how much more a shot does. Fingers are hurt all along, see step(). */
export function targets(f: Fight): [number, number, number, string, number][] {
  const out: [number, number, number, string, number][] = [];
  if (f.change > 0 || f.won) return out;
  const held = f.fingers.some(q => q.hold > 0.6);
  if (biting(f)) out.push([lips(f) + f.side * 34, 40, BITE.r, 'maw', BITE.harm]);
  else if (f.phase === 1) {
    const [x, y] = hole(f);
    out.push([x, y, CLUTCH.r0, 'wound', held ? CLUTCH.hold : f.bare > 0 ? CLUTCH.harm : 1]);
  } else if (f.sunk < 0.15 && f.lunge < 0.05) {
    const [x, y] = f.eye ?? [f.side * (f.phase ? 118 : 72), f.phase ? 134 : 126];
    out.push([x, y, f.phase ? 29 : 23, 'eye', 1]);
  }
  f.fingers.forEach((q, i) => {
    if (stuck(q)) out.push([q.x, 70, STAB.r, `finger ${i}`, 1]);
  });
  return out;
}
function play(f: Fight, h: Target, L: Rules, dt: number) {
  if (f.bar < 0 || f.clock >= f.long * BEAT) {
    if (f.bar < 0) {
      if ((f.wait -= dt) > 0) return;
    } else {
      if (!f.over) {
        if ((f.attacks.length || f.fingers.some(q => q.on && !q.hit)) && f.clock < (f.long + 5) * BEAT) {
          f.clock += dt;
          return;
        }
        f.over = true;
        f.rest = L.pause * BEAT;
        if (PHASES[f.phase].bars[f.bar].cross) {
          f.rest = Math.max(f.rest, CROSS + 0.25);
          f.crossing = CROSS;
          say(f, 'cross', f.side * EDGE);
        }
      }
      if (f.rest > 0) {
        f.rest -= dt;
        return;
      }
    }
    if (f.pulse !== null && f.pulse > 0.12 && f.pulse < 0.97 && (f.held += dt) < BEAT) return;
    f.held = 0;
    const bars = PHASES[f.phase].bars;
    f.round++;
    f.bar = f.solo >= 0 ? f.solo : (f.bar + 1) % bars.length;
    const b = bars[f.bar],
      t = twisted(f);
    f.cues = t ? b.twist : b.cues;
    f.long = t ? b.long : b.beats;
    f.clock = f.cued = 0;
    f.over = false;
  }
  const soon = Math.min(f.late, dt * 0.3);
  f.late -= soon;
  f.clock += dt + soon;
  f.cues.forEach((c, i) => {
    if ((f.cued >> i) & 1 || f.clock < c.at * BEAT - lead(c.kind, L)) return;
    f.cued |= 1 << i;
    f.attacks.push({
      kind: c.kind,
      t: 0,
      warn: lead(c.kind, L),
      n: 0,
      times: c.times ?? 1,
      done: false,
      x: h.x,
      dir: c.kind === 'turn' ? (c.away ? -f.side : f.side) : (f.round + i) % 2 ? 1 : -1,
      lane: 0,
      hit: false,
      ground: 0,
    });
    if (c.kind !== 'stab' && c.kind !== 'roll' && c.kind !== 'chord')
      say(f, 'warn' + c.kind[0].toUpperCase() + c.kind.slice(1), f.side * EDGE);
  });
}
/** One step. He has already moved. */
export function step(f: Fight, h: Target, dt: number) {
  f.events = [];
  if (f.won) return;
  f.t += dt;
  const L = LEVELS[f.level],
    cool = dt * 3;
  f.flinch = Math.max(0, f.flinch - dt * 5);
  f.jaw = Math.max(0, f.jaw - cool);
  f.rear = Math.max(0, f.rear - cool);
  f.heat = Math.max(0, f.heat - cool);
  f.squeeze = Math.max(0, f.squeeze - cool);
  f.bare = Math.max(0, f.bare - dt);
  if (f.crossing > 0) {
    const was = f.crossing;
    f.crossing = Math.max(0, was - dt);
    const k = 1 - f.crossing / CROSS;
    if (was > CROSS / 2 && f.crossing <= CROSS / 2) f.side = -f.side;
    f.sunk = k < 0.5 ? ease(k * 2) : 1 - ease(k * 2 - 1);
  }
  if (f.change > 0) {
    f.change -= dt;
  } else play(f, h, L, dt);
  f.slide = 0;
  for (const a of [...f.attacks]) {
    a.t += dt;
    RUN[a.kind](f, a, L, h, dt);
  }
  f.attacks = f.attacks.filter(a => !a.done);
  if (f.slide) {
    for (const q of f.fingers) if (stuck(q)) q.x += f.slide;
    for (const q of [...f.waves, ...f.burns]) q.x += f.slide;
  }
  f.fingers.forEach((q, i) => {
    q.hurt = Math.max(0, q.hurt - dt * 6);
    if (q.cut) {
      q.cut += dt;
      return;
    }
    if (!q.on) return;
    const was = q.t - q.warn,
      u = (q.t += dt) - q.warn;
    if (q.aimed && u < -STAB.lock) {
      const to = clamp(h.x, middle(i) - STAB.reach, middle(i) + STAB.reach);
      q.x += clamp(to - q.x, -260 * dt, 260 * dt);
    }
    if (u >= 0 && !q.hit) {
      q.hit = true;
      say(f, 'stab', q.x);
    }
    if (u >= 0 && u < STAB.hurts && beside(h, q.x, STAB.r)) h.blow(q.x, 'Finger');
    if (was < STAB.hurts && u >= STAB.hurts) {
      const near = missed([q.x], STAB.r + 5, x => x - h.x);
      if (near !== null && h.y < 60) say(f, 'close', q.x);
    }
    if (u > STAB.stuck * BEAT + STAB.lift) q.on = false;
  });
  for (const s of f.clots) {
    s.vy -= CLUTCH.fall * dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    if (touches(h, s.x, s.y, CLUTCH.r - 2)) {
      h.blow(s.x, 'Blood from its eye');
      s.dead = true;
    }
    if (s.y < 3 && s.vy < 0 && !s.dead) {
      s.dead = true;
      if (floorAt(f, s.x) === 0) {
        if (beside(h, s.x, CLUTCH.land) && h.y < CLUTCH.low) h.blow(s.x, 'Blood from its eye');
        f.burns.push({ x: s.x, t: 0 });
        say(f, 'spitLand', s.x);
      }
    }
  }
  for (const b of f.burns) {
    b.t += dt;
    if (beside(h, b.x, CLUTCH.land * (1 - (0.5 * b.t) / CLUTCH.burn)) && h.y < CLUTCH.low) h.blow(b.x, 'Burning blood');
  }
  f.burns = f.burns.filter(b => b.t < CLUTCH.burn);
  for (const s of f.spits) {
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    if (touches(h, s.x, s.y, SPIT.r - 1)) {
      h.blow(s.x, 'Spat blood');
      s.dead = true;
    }
    if (s.y < 2 && floorAt(f, s.x) === 0) {
      s.dead = true;
      say(f, 'spitLand', s.x);
    }
    if (Math.abs(s.x) > EDGE + 160 || s.y < -90) s.dead = true;
  }
  for (const w of f.waves) {
    w.t += dt;
    w.x += w.dir * WAVE.speed[f.level] * dt;
    const back = (w.x - h.x) * w.dir;
    if (back > -5 && back < WAVE.long + 5 && h.y < WAVE.high && h.y > -8) h.blow(w.x, 'What it brings up');
    if (floorAt(f, w.x) !== 0) {
      w.dead = true;
      say(f, 'waveFall', w.x);
    }
    if (Math.abs(w.x) > EDGE + 190) w.dead = true;
  }
  // What he hits: first what flies at him, then what is stuck, then it.
  const open = targets(f);
  for (const b of h.shots) {
    if (b.dead) continue;
    const wide = b.wide ?? 0;
    for (const s of f.spits)
      if (!s.dead && Math.hypot(b.x - s.x, b.y - s.y) < SPIT.r + 4 + wide) {
        b.dead = s.dead = true;
        say(f, 'clotPop', s.x, s.y);
        break;
      }
    for (const s of f.clots)
      if (!s.dead && Math.hypot(b.x - s.x, b.y - s.y) < CLUTCH.r + 5 + wide) {
        b.dead = s.dead = true;
        say(f, 'clotPop', s.x, s.y);
        break;
      }
    if (b.dead) continue;
    const i = f.fingers.findIndex(
      q =>
        stuck(q) &&
        Math.abs(b.x - q.x - Math.max(0, b.y - 60) * 0.12 * (f.fingers.indexOf(q) < 3 ? -1 : 1)) < STAB.r + wide &&
        b.y > 0 &&
        b.y < 168,
    );
    if (i >= 0) {
      const q = f.fingers[i],
        by = harm(h, b);
      b.dead = true;
      q.hurt = 1;
      q.hp -= by;
      say(f, 'fingerHit', b.x, b.y);
      if (q.hp <= 0) {
        q.cut = 0.001;
        q.on = false;
        say(f, 'cut', q.x, 70);
      }
      if (wound(f, by)) return;
      continue;
    }
    for (const [x, y, r, what, more] of open)
      if (!what.startsWith('finger') && Math.hypot(b.x - x, b.y - y) < r + wide) {
        b.dead = true;
        f.hits++;
        f.flinch = Math.min(1, f.flinch + 0.3 * more * Math.min(1, b.power ?? 1));
        {
          /* Through its fingers: the lowest one takes it too. */ const q =
            what === 'wound'
              ? hand(f)
                  .map(i => f.fingers[i])
                  .filter(q => q.hold > 0.6 && !q.cut)
                  .pop()
              : undefined;
          if (q) {
            q.hurt = 1;
            q.hp -= harm(h, b);
            if (q.hp <= 0) {
              q.cut = 0.001;
              say(f, 'cut', x, y);
            }
          }
        }
        f.events.push({ kind: 'hit', x: b.x, y: b.y, vx: b.vx, vy: b.vy, deep: more > 1 });
        if (wound(f, harm(h, b) * more)) return;
        break;
      }
  }
  f.spits = f.spits.filter(s => !s.dead);
  f.waves = f.waves.filter(w => !w.dead);
  f.clots = f.clots.filter(s => !s.dead);
}
/** Hurts it. True when that ended a phase. */
export function wound(f: Fight, by: number): boolean {
  if (f.won || f.change > 0 || (f.hp -= by) > 0) return false;
  f.hp = 0;
  f.attacks = [];
  f.spits = [];
  f.waves = [];
  f.clots = [];
  f.burns = [];
  f.squeeze = f.bare = 0;
  f.lunge = f.crossing = f.sunk = 0;
  f.heat = 0;
  f.jaw = 1;
  for (const q of f.fingers) {
    q.on = false;
    q.hold = 0;
  }
  say(f, 'break', f.side * EDGE, 150);
  if (f.phase === PHASES.length - 1) {
    f.won = true;
    say(f, 'bossDie', 0, 100);
    return true;
  }
  f.phase++;
  if (f.phase === 2) for (const i of TORN) f.gone[i] = true;
  f.full = f.hp = PHASES[f.phase].hp;
  f.bar = -1;
  f.rest = 0;
  f.over = false;
  f.round = 0;
  f.change = f.phase === 2 ? 3 : 2.4;
  f.wait = 0.4;
  say(f, 'phase', f.phase);
  return true;
}

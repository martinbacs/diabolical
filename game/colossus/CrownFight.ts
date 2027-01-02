// The fight at the head, face to face, as rules only: no drawing, no clock, no randomness. x is the distance along the halo; the fight takes six pieces of it, three on each side of 0.
// Its face hangs beside him in his own plane, now left, now right, and its hands grip the halo. All that hurts comes at him from its mouth, its fingers, or the hole where its eye was.
// What sets this fight apart: he takes it to pieces, and it takes his ground to pieces, and both last. Every piece of the halo has one finger that reaches it. A finger that has struck is stuck in the bone, and can be shot off;
// then that piece is out of its reach for good.
// Two fights live here side by side until one is picked. Today's: its mouth bites off the piece where he stood, and its hand drags the halo a little way round (PHASES). The trial (TRIAL, Fight.trial): no bite, but its great claw and a halo that goes on turning.
// The trial: its great claw plays with him, and where it means it, it breaks the bone: so he chooses which ground he loses. The halo is one ring of bone, and a blow breaks it in the same place all the way round (LOBE).
// In the last part it wrenches the halo round and it goes on turning by itself. Then the holes he has made come back to him again and again, in the order he made them, and the claw comes up through them.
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
/** In the trial the halo breaks like a struck bell: what one blow breaks falls out at every thirteenth piece, four times round. So his own holes come back every time a quarter of it has gone past. */
export const LOBE = 13;
/** Pieces that were missing long before, one in each quarter, half way between his ground and the next. */
const QUARTERS: number[] = [6, 19, 32, 45];
export const gaps = (f: { trial: boolean } | null) => (f?.trial ? QUARTERS : GAPS);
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

export type Attack =
  'stab' | 'roll' | 'chord' | 'spit' | 'wave' | 'clutch' | 'bite' | 'turn' | 'impale' | 'wrench' | 'thrust' | 'spear';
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
  impale: 1.1,
  wrench: 1.5,
  thrust: 1,
  spear: 1.15,
};
/** It hooks its hand over the halo and drags it. from: how far out it takes hold, and mid: the same when it goes away from its mouth, so that the hand never hides the eye. pieces: how far. beats: how long that takes. ramp: seconds until it is up to speed, and to stop; in between about 72 a second, a good deal slower than he runs. */
export const TURN = { from: 150, mid: 5, pieces: 2, beats: 4.5, ramp: 0.35 };
/** It hooks its hand over the halo and wrenches it round. from: how far out it takes hold. hush: beats it holds the ring quite still before it pulls. haul: seconds until it turns at full speed. speed: a good deal slower than he runs. */
export const WRENCH = {
  from: 150,
  hush: 1,
  haul: 1.3,
  speed: { normal: 78, hard: 86, nightmare: 94 } as Record<Level, number>,
};
/** While the halo turns it lets its blood run out over the edge that everything is carried to. wide: how much of his ground that takes. high: how high it burns. grow: seconds until it burns. So he can't stand still and let the holes come. */
export const MOAT = { wide: 46, high: 46, grow: 1.6 };
/** Its great claw: one finger three times as thick as the others. It hangs over him and plays (every tease a beat long), is drawn back high, and only then it means it.
 *  r: half as wide as it hurts, its nail at the height of his body. wide: half as wide as it can be hit, further up. lock: from here on it stands still over its place. stuck: beats it is stuck, and every shot into it does more (harm). again: beats to the next blow when it strikes twice. most: pieces it breaks, and until: how many of them before the last part. */
export const CLAW = {
  come: 0.7,
  hover: 92,
  high: 150,
  lock: 0.5,
  drop: 0.11,
  hurts: 0.1,
  r: 13,
  wide: 20,
  stuck: 3,
  again: 2,
  pluck: 0.24,
  lift: 0.5,
  harm: 2,
  most: 3,
  until: 2,
};
/** How it plays before it means it: how far beside him, and how near to the ground its point comes. */
const TEASES: [number, number][][] = [
  [[0, 56]],
  [
    [-44, 2],
    [40, 2],
  ],
  [[0, 50]],
  [
    [42, 2],
    [0, 54],
  ],
];
/** The same claw from below, through a hole in the turning halo. Its point peeps out of the hole and sinks again, and then it shoots up. peep: how far out. top: how high it reaches. up, hold, down: seconds. */
export const THRUST = { peep: 22, deep: -30, top: 132, up: 0.09, hold: 0.3, down: 0.34, r: 17 };
/** The same claw from the side, along the halo, at the height of his chest: he lies down under it, or leaps it. y, r: where. long: how much of it is that low. go, hold, back: seconds. */
export const SPEAR = { y: 32, r: 9, long: 190, go: 0.3, hold: 0.08, back: 0.4, far: 175 };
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
/** The same fight with its great claw and the turning halo. Its first part is the same. */
export const TRIAL: typeof PHASES = [
  PHASES[0],
  // Its eye has burst. It holds its hand over the hole, and what it presses out rains on him. It has only the fingers he left it: the fewer they are, the barer the wound, and the more blood gets through.
  {
    name: 'Half Blind',
    hp: 190,
    bars: [
      {
        name: 'Playing With Him',
        beats: 12,
        cues: [cue(5, 'impale'), cue(10, 'clutch')],
        twist: [cue(5, 'impale', 2), cue(12, 'clutch', 2)],
        long: 15,
      },
      {
        name: 'Holding Its Eye',
        beats: 10,
        cues: [cue(3, 'stab'), cue(5, 'clutch', 2)],
        twist: [cue(3, 'stab', 2), cue(6, 'clutch', 3)],
        long: 13,
      },
      {
        name: 'Weeping',
        beats: 14,
        cues: [cue(3, 'clutch', 2), cue(9, 'impale')],
        twist: [cue(3, 'clutch', 3), cue(12, 'impale'), cue(16, 'wave')],
        long: 18,
      },
    ],
  },
  // It breaks what is left of his ground, and then it sets the halo turning.
  {
    name: 'The Wheel',
    hp: 340,
    bars: [
      // Once, or twice: see play().
      {
        name: 'Run Through',
        beats: 9,
        cues: [cue(5, 'impale')],
        twist: [cue(5, 'impale', 2)],
        long: 11,
      },
      {
        name: 'It Turns',
        beats: 21,
        cues: [cue(4, 'wrench'), cue(14, 'thrust'), cue(19, 'thrust')],
        twist: [cue(4, 'thrust'), cue(8, 'spear'), cue(12, 'thrust'), cue(15, 'spit')],
        long: 18,
      },
      {
        name: 'From Below',
        beats: 15,
        cues: [cue(4, 'thrust'), cue(9, 'spear'), cue(14, 'thrust')],
        twist: [cue(4, 'thrust'), cue(7, 'thrust'), cue(11, 'spear'), cue(15, 'thrust')],
        long: 16,
      },
      {
        name: 'The Other Way',
        beats: 19,
        cues: [cue(4, 'wrench'), cue(13, 'spear'), cue(18, 'thrust')],
        twist: [cue(4, 'wrench'), cue(11, 'thrust'), cue(14, 'spear'), cue(18, 'thrust')],
        long: 19,
      },
    ],
  },
];
export const phases = (f: { trial: boolean }) => (f.trial ? TRIAL : PHASES);
/** Is the pattern being played with its twist? On Nightmare always. */
export const twisted = (f: Fight) => f.level === 'nightmare' || f.round > phases(f)[f.phase].bars.length;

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
  /** How its claw plays first: how far beside him, how near the ground. */
  plays: [number, number][];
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
  /** With its great claw and the turning halo. */
  trial: boolean;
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
  /** Which pieces it has broken, all round the halo: 0 to 5 are the ones he stood on at the start. See missing(). */
  gone: boolean[];
  /** How far the halo has turned, to the right; how fast it turns now; how fast it is going to; and how far it went in this step. */
  turn: number;
  /** The same in whole pieces, where it is or is on its way to. Not in the trial. */
  shift: number;
  spin: number;
  goal: number;
  slide: number;
  /** How much its blood covers the edge, 0..1; it hurts at 1. */
  moat: number;
  /** How many times its claw has played with him. */
  played: number;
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
export const begin = (level: Level = 'normal', phase = 0, solo = -1, trial = false): Fight => ({
  trial,
  t: 0,
  level,
  hp: (trial ? TRIAL : PHASES)[phase].hp,
  full: (trial ? TRIAL : PHASES)[phase].hp,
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
  gone: Array.from({ length: TILES }, (_, i) => !trial && phase === 2 && TORN.includes(i)),
  turn: 0,
  shift: 0,
  spin: 0,
  goal: 0,
  slide: 0,
  moat: 0,
  played: 0,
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
const hollow = (f: Fight, i: number) => f.gone[i] || gaps(f).includes(piece(i));
/** Which piece of the halo lies, or is about to come to lie, in a lane. */
export const ring = (f: Fight, lane: number) => mod(lane - f.shift, TILES);
/** Is there no ground in that lane? In the trial only while the halo stands still. */
export const missing = (f: Fight, lane: number) => hollow(f, ring(f, lane));
/** Which piece lies at x now. */
export const under = (f: Fight, x: number) => mod(Math.floor((x - f.turn) / TILE + LANES / 2), TILES);
/** Where the middle of a piece is now. */
export const lies = (f: Fight, i: number) => way(middle(i) + f.turn, 0);
/** The ground under him: the halo as it lies now, without what is broken. */
export const floorAt = (f: Fight, x: number): number => (hollow(f, under(f, x)) ? -Infinity : 0);
/** Where he is put back after a fall: the nearest piece that is left. */
export const firm = (f: Fight, x: number) =>
  f.gone
    .map((_, i) => lies(f, i))
    .filter(m => Math.abs(m) < EDGE && floorAt(f, m) === 0 && !(f.moat && m * f.side > EDGE - MOAT.wide - 20))
    .sort((a, b) => Math.abs(a - x) - Math.abs(b - x))[0];
/** The holes that are in the picture or about to be. */
export const holes = (f: Fight) =>
  f.gone.flatMap((_, i) => (hollow(f, i) && Math.abs(lies(f, i)) < EDGE + 150 ? [i] : []));
/** The piece that breaks when its claw comes down at x: the nearest that has whole ones on both sides, or -1. */
const breaks = (f: Fight, x: number) => {
  const own = [...Array(LANES).keys()];
  if (own.filter(i => missing(f, i)).length >= (f.phase < 2 ? CLAW.until : CLAW.most)) return -1;
  return (
    own
      .filter(i => ![-1, 0, 1].some(d => missing(f, i + d)))
      .sort((a, b) => Math.abs(middle(a) - x) - Math.abs(middle(b) - x))[0] ?? -1
  );
};
/** The piece that is cracked through and about to fall, or -1, and how long it has been. */
export const cracked = (f: Fight): [number, number] => {
  const a = f.attacks.find(a => a.kind === 'impale' && a.hit && a.lane >= 0);
  return a ? [a.lane, a.t - struck(a)] : [-1, 0];
};
/** When the last blow of its claw lands, in seconds of the attack. */
const struck = (a: Act) => a.warn + (a.times - 1) * CLAW.again * BEAT;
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
/** Is its great claw stuck in the bone, where it can be hurt? */
export const nailed = (f: Fight) =>
  f.attacks.find(a => a.kind === 'impale' && a.hit && a.t - struck(a) < CLAW.stuck * BEAT);
/** How near the claw is to meaning it, 0..1: it burns only then. */
export function burning(a: Act): number {
  const u = a.t - a.warn - Math.min(a.n, a.times - 1) * (a.kind === 'impale' ? CLAW.again * BEAT : 0);
  return u < 0 ? ease((u + 0.62) / 0.25) : 1 - ease((u - 0.25) / 0.3);
}
/** The time of the last blow that has landed. */
const blow = (a: Act) => a.warn + (a.n - 1) * CLAW.again * BEAT;
/** One of its games: 0 to 1 and back to 0 within a beat. */
const dip = (v: number) => ease((v - 0.25) / 0.16) * (1 - ease((v - 0.5) / 0.3));
/** Which game it plays, and how far into it. */
const game = (a: Act): [[number, number], number] | null => {
  const v = (a.t - CLAW.come) / BEAT,
    p = a.plays[Math.floor(v)];
  return v >= 0 && p ? [p, dip(v % 1)] : null;
};
/** Where the point of its great claw is: x, and how high. Null when it is not there. */
export function point(f: Fight, a: Act): [number, number] | null {
  const u = a.t - a.warn;
  if (a.kind === 'impale') {
    const g = game(a),
      C = CLAW,
      next = a.warn + a.n * C.again * BEAT,
      w = a.t - next;
    if (a.n < a.times) {
      const come = a.n ? 0 : 1 - ease(a.t / C.come),
        since = a.n ? a.t - blow(a) - C.pluck : 9,
        rest = a.n ? C.high * ease(since / 0.3) : C.hover + (C.high - C.hover) * ease((w + C.lock + 0.12) / 0.3),
        y = (rest + 240 * come) * (1 - clamp((w + C.drop) / C.drop, 0, 1) ** 2);
      return [a.x + (g ? g[0][0] * g[1] : 0), g ? y + (g[0][1] - y) * g[1] : y];
    }
    const off = a.t - struck(a) - C.stuck * BEAT;
    return [a.x, off < 0 ? 0 : 400 * ease(off / C.lift) ** 1.4];
  }
  if (a.kind === 'thrust') {
    if (a.lane < 0) return null;
    const T = THRUST,
      g = game(a),
      k = u < 0 ? 0 : u < T.up ? ease(u / T.up) : 1 - ease((u - T.up - T.hold) / T.down),
      low = T.deep - 60 * (1 - ease(a.t / CLAW.come)) - 30 * ease((u + 0.5) / 0.3);
    return [lies(f, a.lane), u < 0 ? low + (g ? (g[0][1] - low) * g[1] : 0) : T.deep - 30 + (T.top - T.deep + 30) * k];
  }
  if (a.kind === 'spear') {
    const S = SPEAR,
      g = game(a),
      home = EDGE - 30 + 130 * (1 - ease(a.t / CLAW.come)) + 28 * ease((u + 0.5) / 0.3),
      k = u < 0 ? 0 : u < S.go ? (u / S.go) ** 1.3 : 1 - ease((u - S.go - S.hold) / S.back),
      far = home - (g ? 44 * g[1] : 0);
    return [-a.dir * (far + (-S.far - far) * k), S.y];
  }
  return null;
}
const say = (f: Fight, kind: string, x = 0, y = 0) => {
  f.events.push({ kind, x, y });
};
type Rules = typeof LEVELS.normal;
const /** From the first sign of an attack to its blow. Its claw plays first, whole beats, and it always keeps time. */
  lead = (k: Attack, L: Rules, plays = 0) => WARN[k] * (k === 'bite' ? Math.max(0.85, L.warn) : L.warn) + plays * BEAT;
/** How its claw plays the next time. From below it only peeps, from the side it only feels its way. */
const tease = (f: Fight, k: Attack): [number, number][] => {
  const n = f.played;
  return k === 'impale'
    ? TEASES[n % TEASES.length]
    : k === 'thrust'
      ? Array.from({ length: 1 + (n % 2) }, () => [0, THRUST.peep])
      : k === 'spear'
        ? [[0, 0]]
        : [];
};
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
  // Its great claw. It plays with him, is drawn back high, and comes down where he stood. The bone cracks round it, and when it is pulled out the piece falls, here and at the same place in every quarter of the halo.
  impale(f, a, _L, h, dt) {
    const C = CLAW,
      w = a.t - a.warn - a.n * C.again * BEAT;
    if (a.n < a.times) {
      const since = a.n ? a.t - blow(a) : 9;
      if (w < -C.lock && since > C.pluck) a.x += clamp(clamp(h.x, -EDGE + 8, EDGE - 8) - a.x, -330 * dt, 330 * dt);
      if (!a.n) {
        /* The tap of its nail on the bone. */ const was = (a.t - dt - C.come) / BEAT,
          v = (a.t - C.come) / BEAT,
          i = Math.floor(v);
        if (a.plays[i]?.[1] < 10 && was - i < 0.42 && v - i >= 0.42) say(f, 'tap', a.x + a.plays[i][0]);
      }
      if (w >= 0) {
        a.n++;
        say(f, 'impale', a.x);
        if (a.n === a.times) {
          a.hit = true;
          a.lane = breaks(f, a.x);
        }
      }
    }
    if (!a.n) return;
    const u = a.t - blow(a);
    if (u < C.hurts && beside(h, a.x, C.r)) h.blow(a.x, 'Its great claw');
    if (u >= C.hurts && u - dt < C.hurts) {
      const near = missed([a.x], C.r + 5, x => x - h.x);
      if (near !== null && h.y < 60) say(f, 'close', a.x);
    }
    const off = a.t - struck(a) - C.stuck * BEAT;
    if (a.hit && off >= 0 && a.lane >= 0) {
      for (let i = a.lane; i < a.lane + TILES; i += LOBE) f.gone[i % TILES] = true;
      say(f, 'breakOff', middle(a.lane));
      a.lane = -1;
    }
    a.done = a.hit && off > C.lift;
  },
  // Its hand comes over the halo from behind, hooks its nails in and holds it quite still. Then it pulls, and the halo goes on turning by itself. All that stands on it goes along.
  wrench(f, a) {
    const W = WRENCH,
      u = a.t - a.warn,
      v = u - W.hush * BEAT;
    if (u < 0) {
      a.x = -a.dir * W.from;
      return;
    }
    if (!a.hit) {
      a.hit = true;
      /* It wants him in its mouth: when it turns the other way, its face goes over there first. */
      if (a.dir !== f.side) {
        f.crossing = CROSS;
        say(f, 'cross', f.side * EDGE);
      }
      f.goal = 0;
      say(f, 'seize', a.x);
    }
    if (v >= 0 && !a.n) {
      a.n = 1;
      f.goal = a.dir * W.speed[f.level];
      say(f, 'wrench', a.x);
    }
    a.x += f.slide;
    a.done = v > W.haul + 0.5;
  },
  // Up through a hole, the one that will be nearest to him. It peeps out first.
  thrust(f, a, _L, h) {
    const T = THRUST,
      u = a.t - a.warn;
    if (a.lane < 0) {
      if (a.t < 0) return;
      /* One he can see from the first moment to the last. Is there none, it waits a beat and looks again. */
      const at = (i: number) => lies(f, i) + f.spin * (a.warn - a.t),
        hole = holes(f)
          .filter(i => Math.abs(lies(f, i)) < EDGE && Math.abs(at(i)) < EDGE - 10 && at(i) * f.side < EDGE - MOAT.wide)
          .sort((p, q) => Math.abs(at(p) - h.x) - Math.abs(at(q) - h.x))[0];
      if (hole !== undefined) a.lane = hole;
      else if (a.n < 4) {
        a.n++;
        a.t -= BEAT;
      } else a.done = true;
      return;
    }
    const x = lies(f, a.lane);
    a.x = x;
    if (u >= 0 && !a.hit) {
      a.hit = true;
      say(f, 'thrust', x);
    }
    if (u >= 0 && u < T.up + T.hold && beside(h, x, T.r) && h.y < point(f, a)![1]) h.blow(x, 'Its claw from below');
    a.done = u > T.up + T.hold + T.down;
  },
  // Along the halo from the side its face is not on.
  spear(f, a, _L, h) {
    const S = SPEAR,
      u = a.t - a.warn;
    a.x = point(f, a)![0];
    if (u < 0) return;
    if (!a.hit) {
      a.hit = true;
      say(f, 'spear', a.x);
    }
    if (u < S.go + S.hold) {
      const x = a.dir > 0 ? clamp(h.x, a.x - S.long, a.x) : clamp(h.x, a.x, a.x + S.long);
      if (touches(h, x, S.y, S.r)) h.blow(x, 'Its claw from the side');
    }
    a.done = u > S.go + S.hold + S.back;
  },
};
/** What a shot can hurt now: x, y on his plane, radius, what it is, and how much more a shot does. Fingers are hurt all along, see step(). */
export function targets(f: Fight): [number, number, number, string, number][] {
  const out: [number, number, number, string, number][] = [];
  if (f.change > 0 || f.won) return out;
  const held = f.fingers.some(q => q.hold > 0.6);
  const n = nailed(f);
  if (n) out.push([n.x, 84, CLAW.wide, 'claw', CLAW.harm]);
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
        if (phases(f)[f.phase].bars[f.bar].cross) {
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
    const bars = phases(f)[f.phase].bars;
    f.round++;
    f.bar = f.solo >= 0 ? f.solo : (f.bar + 1) % bars.length;
    /* The last part of the trial: first its claw once more, twice if he has lost no ground yet, and never again once the halo turns. */
    if (f.trial && f.phase === 2 && f.solo < 0 && f.bar < 2)
      f.bar = f.goal || breaks(f, 0) < 0 || (f.round > 1 && f.gone.filter(g => g).length > TILES / LOBE) ? 1 : 0;
    const b = bars[f.bar],
      /* It has to set the halo turning once before that bar can have more in it. */
      t = twisted(f) && (b !== TRIAL[2].bars[1] || !!f.goal);
    f.cues = t ? b.twist : b.cues;
    f.long = t ? b.long : b.beats;
    f.clock = f.cued = 0;
    f.over = false;
  }
  const soon = Math.min(f.late, dt * 0.3);
  f.late -= soon;
  f.clock += dt + soon;
  f.cues.forEach((c, i) => {
    if ((f.cued >> i) & 1) return;
    const plays = tease(f, c.kind),
      warn = lead(c.kind, L, plays.length);
    if (f.clock < c.at * BEAT - warn) return;
    f.cued |= 1 << i;
    if (plays.length) f.played++;
    f.attacks.push({
      kind: c.kind,
      t: 0,
      warn,
      plays,
      n: 0,
      times: c.times ?? 1,
      done: false,
      x: h.x,
      /* The first time towards its mouth, and then the other way each time. From the side it is not on. */
      dir:
        c.kind === 'wrench'
          ? f.goal
            ? -Math.sign(f.goal)
            : f.side
          : c.kind === 'spear'
            ? f.side
            : c.kind === 'turn'
              ? c.away
                ? -f.side
                : f.side
              : (f.round + i) % 2
                ? 1
                : -1,
      lane: c.kind === 'bite' ? 0 : -1,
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
  if (f.trial) {
    const held = f.attacks.some(a => a.kind === 'wrench' && a.hit && !a.n),
      v = WRENCH.speed[f.level],
      most = (held ? v / 0.12 : v / WRENCH.haul) * dt;
    f.spin += clamp(f.goal - f.spin, -most, most);
    f.slide = f.spin * dt;
    f.turn = mod(f.turn + f.slide, ROUND);
    const runs = f.goal !== 0 && f.change <= 0;
    f.moat = clamp(f.moat + (runs ? dt / MOAT.grow : -dt / 0.4), 0, 1);
    if (runs) f.jaw = Math.max(f.jaw, 0.55 * f.moat);
    if (f.moat >= 1 && h.x * f.side > EDGE - MOAT.wide && h.y < MOAT.high)
      h.blow(f.side * EDGE, 'Blood from its mouth');
  }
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
    const n = nailed(f);
    if (n && b.y > 0 && b.y < 190 && Math.abs(b.x - n.x) < CLAW.wide + wide) {
      b.dead = true;
      f.hits++;
      f.flinch = Math.min(1, f.flinch + 0.4 * Math.min(1, b.power ?? 1));
      f.events.push({ kind: 'hit', x: b.x, y: b.y, vx: b.vx, vy: b.vy, deep: true });
      if (wound(f, harm(h, b) * CLAW.harm)) return;
      continue;
    }
    for (const [x, y, r, what, more] of open)
      if (!what.startsWith('finger') && what !== 'claw' && Math.hypot(b.x - x, b.y - y) < r + wide) {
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
  f.goal = 0;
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
  if (f.phase === 2 && !f.trial) for (const i of TORN) f.gone[i] = true;
  f.full = f.hp = phases(f)[f.phase].hp;
  f.bar = -1;
  f.rest = 0;
  f.over = false;
  f.round = 0;
  f.change = f.phase === 2 ? 3 : 2.4;
  f.wait = 0.4;
  say(f, 'phase', f.phase);
  return true;
}

// The horde under the cloth: rules only, no drawing, no clock. Seen from above: x to the right, z towards the player of the game, up is height over the cloth.
// The one rule: in the field they are waves, many, and only grow more; as flesh they can die, and every death sends out a ring that settles the waves near it and hurts what is flesh.
// What he can do about it: a dash through them, or a ridge, leaves them unsettled for a moment. Then they cannot strike and everything hurts them twice, so one shot can take the whole pack.
// Where they come from: knots. They pour out creatures until he breaks them, and a broken knot sends a ridge outwards. Two knots at once cancel each other's waves along dark bands, and nothing takes shape there.
// What hurts him, and nothing else: a gnaw while it leaps, a ram while it charges, a stilt's bolts, and the crest of the storm. Each shows it in rose, before and while it can.
import { SHOW, lasts } from './Gaze';
import { LEVELS, type Event, type Level } from '../combat';
import type { Shot } from '../weapons';
const { hypot, max, min, abs, floor, sin, cos, atan2, PI, imul } = Math;
export type Kind = 'gnaw' | 'stilt' | 'ram' | 'knot' | 'cow' | 'king' | 'shade' | 'reaper' | 'hunter' | 'spitter';
export interface Foe {
  /** A hole took it: nothing of it is left to lie about. */
  lost?: boolean;
  id: number;
  kind: Kind;
  x: number;
  z: number;
  vx: number;
  vz: number;
  /** under: a dent. rise: tearing its way up. up: flesh. */
  state: 'under' | 'rise' | 'up';
  /** seconds in this state; under 0 it waits */
  t: number;
  hp: number;
  /** seconds until it is two */
  split: number;
  act: 'walk' | 'coil' | 'strike' | 'rest';
  at: number;
  dx: number;
  dz: number;
  /** just hit */
  flash: number;
  seed: number;
  /** seconds left unsettled: it cannot strike, and is hurt twice */
  daze: number;
  /** what the reaper is about to do, and how many times it has */
  way?: 'slash' | 'pounce' | 'call';
  turn?: number;
  /** a crawler that comes from afar: it crouches, its tail bends back, and it shoots forward */
  long?: boolean;
  /** A hunter under the field: 1 it goes down, 2 it races at him as a swelling in the points, 3 it has stopped and swells, 4 it bursts up. */
  dive?: number;
  /** how often it has already leapt without finding its feet */
  again?: number;
  /** a hunter that has left the circle and comes for him */
  out?: boolean;
  /** The blow that hit it last: which way it throws the body, and how hard, units a second. */
  blow?: [number, number];
}
export interface Bolt {
  x: number;
  z: number;
  vx: number;
  vz: number;
  t: number;
  /** What a spitter spat: where it comes down, and after how long. Until then it is over their heads. */
  to?: [number, number];
  falls?: number;
}
export interface Ring {
  x: number;
  z: number;
  t: number;
  reach: number;
  harm: number;
  met: Set<number>;
  /** how many deaths led here */
  link: number;
}
/** A line of cloth standing up and running over the field: everything where x*nx + z*nz = d. */
export interface Crest {
  nx: number;
  nz: number;
  d: number;
  end: number;
  hit: boolean;
  /** Or a ring of it, running outwards from here; d is how far. */
  from?: [number, number];
  /** It runs home again: d grows smaller, and at 0 it is gone. */
  back?: boolean;
  /** It stands still. */
  still?: boolean;
  /** It rises only while it runs, and can't hurt before it has come this far. */
  quiet?: number;
  /** It is theirs and leaves them alone, and it runs out: over its last stretch it sinks, and can't hurt any more. */
  theirs?: boolean;
}
/** How far a place is ahead of a ridge; below 0 it has passed. */
export const ahead = (c: Crest, x: number, z: number) =>
  c.from ? hypot(x - c.from[0], z - c.from[1]) - c.d : x * c.nx + z * c.nz - c.d;
/** A hole pulls everything that comes near: from `reach` times its own width, up to `most` units a second at its edge. He runs at 116, so he can always walk out of it, and a dash or a jump carries him over. What stands within `falls` of its middle is gone. */
export const PULL = { reach: 6, most: 105, falls: 0.85 };
/** A hole in the field: how wide, and how deep. */
export interface Spire {
  x: number;
  z: number;
  r: number;
  high: number;
}
/** He, as the rules see him. */
export interface Prey {
  x: number;
  z: number;
  /** where he is going, units a second */
  vx: number;
  vz: number;
  up: number;
  /** he is in the middle of a dash */
  dash?: boolean;
  dead: boolean;
  blow(x: number, z: number, what: string): boolean;
  shots: Shot[];
}
/** r: how wide its body is. slow: under the cloth, fast: on top of it, units a second. rise: seconds it needs to tear through by itself. A hit does it in a third. */
export const KINDS: Record<
  Kind,
  {
    hp: number;
    r: number;
    slow: number;
    fast: number;
    rise: number;
    split: number;
    ring: number;
  }
> = {
  gnaw: { hp: 0.75, r: 6, slow: 52, fast: 96, rise: 0.5, split: 7, ring: 36 },
  stilt: { hp: 2.5, r: 7, slow: 40, fast: 34, rise: 0.7, split: 1e9, ring: 48 },
  shade: { hp: 1.1, r: 7, slow: 46, fast: 94, rise: 0.55, split: 11, ring: 38 },
  /* the one that takes a while: worth it, for its death clears everything round it */ ram: {
    hp: 48,
    r: 14,
    slow: 74,
    fast: 26,
    rise: 0.8,
    split: 1e9,
    ring: 118,
  },
  cow: { hp: 4.5, r: 12, slow: 34, fast: 50, rise: 0.5, split: 1e9, ring: 46 },
  king: { hp: 130, r: 19, slow: 30, fast: 42, rise: 0.6, split: 1e9, ring: 130 },
  reaper: { hp: 130, r: 17, slow: 0, fast: 50, rise: 1.5, split: 1e9, ring: 130 },
  hunter: { hp: 9, r: 11, slow: 92, fast: 64, rise: 0.8, split: 1e9, ring: 50 },
  spitter: {
    hp: 7,
    r: 10,
    slow: 92,
    fast: 52,
    rise: 0.8,
    split: 1e9,
    ring: 50,
  },
  knot: { hp: 16, r: 13, slow: 0, fast: 0, rise: 1.1, split: 1e9, ring: 60 },
};
/** What a blow does to bodies. hits: how hard a shot pushes one that lives. throws: how hard it throws one that dies. Whoever stands behind it, within `far`, is hit by the body: shoved as hard as `shoves` says and out of step for `reels` seconds, so a crowd opens where he shoots into it. through: a shot that has killed flies on with what is left of it, if that is more than this. */
export const IMPACT = {
  hits: {
    gnaw: 95,
    shade: 95,
    stilt: 40,
    cow: 62,
    hunter: 46,
    spitter: 30,
    ram: 8,
    king: 0,
    reaper: 0,
    knot: 0,
  } as Record<Kind, number>,
  throws: {
    gnaw: 210,
    shade: 230,
    stilt: 130,
    cow: 165,
    hunter: 185,
    spitter: 150,
    ram: 40,
    king: 50,
    reaper: 50,
    knot: 0,
  } as Record<Kind, number>,
  far: 40,
  shoves: {
    gnaw: 210,
    shade: 210,
    stilt: 60,
    cow: 120,
    hunter: 80,
    spitter: 50,
    ram: 0,
    king: 0,
    reaper: 0,
    knot: 0,
  } as Record<Kind, number>,
  reels: 0.32,
  through: 0.4,
};
/** What a shot meets of a creature, as it is drawn: rounded rods from its legs to its head, for each end how far towards where it looks, how high, and how thick, in the picture's units for one of size 1. Measured on the drawn body in every pose. Only the tips of legs, horns and blades stand outside. */
type Rod = [number, number, number, number, number, number];
export const RODS: Partial<Record<Kind, Partial<Record<'is' | 'coil' | 'strike' | 'deep' | 'burst', Rod[]>>>> = {
  shade: { is: [[0, 10, 18, -1, 21, 14]] },
  cow: { is: [[0, 9, 13, 4, 36, 16]], coil: [[0, 9, 13, -2, 38, 16]], strike: [[0, 11, 16, 3, 24, 16]] },
  king: { is: [[0, 8, 12, 2, 42, 16]], coil: [[0, 8, 13, 0, 42, 18]], strike: [[0, 9, 14, 3, 31, 19]] },
  reaper: {
    is: [
      [1, 15, 23, 5, 54, 12],
      [-19, 26, 8, -18, 66, 9],
      [24, 18, 9, 24, 32, 8],
    ],
  },
  hunter: {
    is: [[0, 16, 18, 2, 32, 17]],
    coil: [[0, 14, 19, 2, 26, 17]],
    strike: [[0, 14, 14, 0, 58, 18]],
    deep: [[0, 10, 11, 9, 17, 12]],
    burst: [[0, 15, 15, 0, 72, 18]],
  },
  spitter: {
    is: [[0, 15, 19, 4, 42, 13]],
    coil: [
      [0, 14, 19, -2, 34, 12],
      [4, 18, 9, 24, 18, 9],
    ],
    strike: [
      [0, 14, 19, -2, 34, 12],
      [4, 18, 9, 26, 18, 9],
    ],
  },
};
/** How high his shots fly over the field. */
export const FLIES = 9;
/** One ladder for the whole act. He is 41 high. The crawlers are half of that, nothing in the hunt is taller than he is but what leads a part, and the spider is the biggest of all. */
export const SIZES: Record<Kind, number> = {
  gnaw: 0.85,
  stilt: 0.82,
  shade: 0.56,
  ram: 0.84,
  cow: 0.7,
  king: 1.08,
  reaper: 0.9,
  hunter: 0.74,
  spitter: 0.76,
  knot: 0.85,
};
/** daze: seconds. wake: how near his dash must pass. every: seconds between two creatures from a knot. long: the wave of a knot, and so how wide its bands are. */
export const DAZE = { dash: 1.15, ridge: 1.1, wake: 27, twice: 2 },
  KNOT = { every: 1.25, long: 92, most: 60 };
export const RING_SPEED = 236,
  RING_HARM = 0.5,
  /** A crawler stings at him, slower and longer than a gnaw leaps. */
  GRIP = {
    near: 54,
    coil: 0.5,
    speed: 205,
    lasts: 0.3,
    rest: 0.8,
  },
  /** Or it charges, from between `near` and `far`. settles: seconds before in which its way is fixed. once, more: how many at a time, at the start of the hunt and later. every: seconds between two of them, so that he can answer each. waits: seconds on its feet before it may. */
  RUSH = {
    near: 84,
    far: 172,
    coil: 0.62,
    settles: 0.16,
    speed: 345,
    lasts: 0.52,
    rest: 0.9,
    once: 2,
    more: 4,
    every: 0.42,
    waits: 0.35,
  },
  LEAP = { near: 58, coil: 0.36, speed: 262, lasts: 0.27, rest: 0.55 },
  CHARGE = {
    coil: 0.75,
    speed: 285,
    lasts: 1,
    rest: 1.5,
    /** What every shot is multiplied by while it stands there spent, its back burst open. */
    open: 2,
  },
  /** Nothing begins an attack from outside the picture, which shows at least 150 down and 280 to the sides. */
  SPIT = {
    near: 155,
    coil: 0.6,
    speed: 120,
    rest: 2.3,
  },
  CREST = { speed: 150, half: 9, high: 13 };
/** The herd walks, all in one step, and nothing hurries it. near: how close it comes before it lifts the blade. coil: how long the blade is up. reach, wide: how far in front of it and how far aside the blade comes down. The king's blow lands as much farther away (king) and is as much wider (broad), so close to his feet he can't reach. */
export const CLEAVE = {
  near: 28,
  coil: 0.6,
  lasts: 0.16,
  rest: 1.05,
  reach: 12,
  wide: 11,
  steps: 10,
  king: 2.1,
  broad: 1.6,
};
/** How far apart two of the herd stay, in their own widths, so that each can be told from the next. */
const ROOM = 1.45;
/** How fast it steps into its blow: no farther than until he is under the blade, so that it never walks through him. */
const steps = (f: Foe, p: Prey, dt: number, reach: number, most: number) =>
  max(0, min(most, ((p.x - f.x) * f.dx + (p.z - f.z) * f.dz - reach) / dt));
/** Whether a blow that comes down at c from f reaches him: there, or nearer, right at its feet. */
const under = (f: Foe, c: { x: number; z: number; r: number }, p: Prey) =>
  hypot(c.x - p.x, c.z - p.z) < c.r || hypot((c.x + f.x) / 2 - p.x, (c.z + f.z) / 2 - p.z) < c.r;
/** Where a blade comes down, and how wide. It strikes with a step forward, and while it still lifts the blade this is where that step ends. */
export const cleaves = (f: Foe) => {
  const k = f.kind === 'king' ? CLEAVE.king : 1,
    d = (CLEAVE.reach + (f.act === 'coil' ? CLEAVE.steps : 0)) * k;
  return { x: f.x + f.dx * d, z: f.z + f.dz * d, r: CLEAVE.wide * (k > 1 ? CLEAVE.broad : 1) };
};
/** What the crawlers grow into. slash: both blades come down in front of it. pounce: it throws itself along a line, from afar. call: every third time it draws the field in, lets a ridge run out of it, and crawlers climb up round it. near: from how close. coil: how long it shows it. reach, wide: where the blades come down, and how far aside they cut. shut: how little a shot does while the light in its chest is covered; whatever it does uncovers it. */
export const REAP = {
  slash: { near: 58, coil: 0.8, lasts: 0.18, rest: 1.15, reach: 27, wide: 18, steps: 12 },
  pounce: { near: 200, coil: 0.9, lasts: 0.55, rest: 1.25, speed: 290, wide: 15 },
  call: { near: 200, coil: 1.7, lasts: 0.2, rest: 1, brood: 5 },
  waits: 1,
  settles: 0.3,
  shut: 0.35,
};
/** The pack in the mouth. It walks round him, far: how wide the circle is, and wide: how much wider some walk. out: how fast one runs that leaves the circle, near: from where it crouches. settles: seconds before the jump in which its way is fixed. reach, broad: how far in front of it the blade cuts, and how far aside. waits: seconds in the circle before one goes again. torn: how much more a shot does while its chest is open. at once: how many may be out. */
export const PACK = {
  far: 104,
  wide: 46,
  out: 165,
  near: 76,
  coil: 0.58,
  settles: 0.13,
  lasts: 0.38,
  speed: 365,
  /** it goes on creeping while it crouches */
  creeps: 74,
  rest: 1.05,
  reach: 9,
  broad: 14,
  waits: 0.7,
  torn: 2,
  apart: 50,
  once: 2,
  more: 3,
  /** half of them jump at where he will be, so many seconds on; whoever turns is gone by then */
  leads: 0.42,
  /** It misses, turns on the spot and throws itself once more, after so many seconds. */
  turns: 0.36,
};
/** Every few times one goes, it goes under. sinks: seconds until it is gone. speed, lasts: how fast it races at him down there and how long at most; he sprints at 172. bends: how quickly it turns after him. ahead: it makes for where he will be so many seconds on. near: from here on its place is settled. swells: seconds the field stands up over it before it breaks. wide, high: how far round it that hurts, and how high he must be. */
export const BURROW = {
  from: 5,
  every: 3,
  sinks: 0.42,
  speed: 222,
  lasts: 1.9,
  bends: 7,
  ahead: 0.32,
  near: 15,
  swells: 0.4,
  wide: 20,
  high: 30,
  bursts: 0.2,
  rest: 1.35,
  /** How much a shot does to it down there. */
  deep: 0.5,
};
/** The second kind in the mouth. It keeps away from him, plants its feet, fills its sack while the light climbs its neck (coil), and spits to where he is going. flies: seconds in the air. wide, high: where it comes down. Out of that place a ridge runs as far as `ring`. from: nothing of the ridge hurts nearer than this. most: how many of them at once. */
export const SPEW = {
  far: 142,
  low: 104,
  near: 190,
  coil: 0.95,
  settles: 0.12,
  flies: 0.7,
  lasts: 0.34,
  rest: 2.1,
  wide: 13,
  high: 20,
  ring: 150,
  from: 17,
  most: 3,
};
/** The field itself heaves: its points draw together in one place (draws), and a ridge runs out from there over everything. first, slow, quick: seconds into the part, and between two of them at its start and its end. two: from how far into the part two come at once. near, far: how far from him. */
export const HEAVE = {
  draws: 0.85,
  first: 3.5,
  slow: 4.6,
  quick: 3,
  two: 0.25,
  near: 95,
  far: 215,
  ends: 330,
};
/** Two ridges reach him together, so that one jump is enough, or so far apart that he is back on his feet: seconds. Anything between has no way through. */
export const APART = { same: 0.3, next: 0.95 };
/** Its chest opens as it jumps, and stays open until it has found its feet. */
export const gaping = (f: Foe) =>
  (f.kind === 'spitter' && f.state === 'up' && f.act === 'coil') ||
  (f.kind === 'hunter' && f.state === 'up' && (f.act === 'strike' || (f.act === 'rest' && !f.daze)));
/** Where its blade is. */
export const rakes = (f: Foe) => ({
  x: f.x + f.dx * PACK.reach,
  z: f.z + f.dz * PACK.reach,
  r: PACK.broad,
});
/** Which way it is drawn, 1 or -1: where it strikes, or else towards him. */
export const faces = (f: Foe, x: number) =>
  f.dive ||
  f.act === 'coil' ||
  f.act === 'strike' ||
  (f.act === 'rest' && (f.kind === 'hunter' || f.kind === 'spitter'))
    ? f.dx < 0
      ? -1
      : 1
    : x < f.x
      ? -1
      : 1;
/** What of it can be hit in this step. */
export const rods = (f: Foe): Rod[] | null => {
  const t = RODS[f.kind];
  if (!t || f.state === 'under') return null;
  const q =
      (f.dive
        ? f.dive > 3
          ? t.burst
          : f.dive > 1
            ? t.deep
            : t.is
        : f.act === 'coil'
          ? t.coil
          : f.act === 'strike' || (f.kind === 'hunter' && gaping(f))
            ? t.strike
            : t.is) ?? t.is!,
    s = SIZES[f.kind],
    // While it is still climbing out of the ground, only so much of it.
    k = f.state === 'up' ? 1 : min(1, 0.35 + (max(0, f.t) * f.at) / KINDS[f.kind].rise);
  return q.map(([a, b, c, d, e, g]) => [a * s, b * k * s, c * s, d * s, max(b * k, e * k) * s, g * s]);
};
/** Whether the light in its chest lies open. */
export const bare = (f: Foe) => f.kind !== 'reaper' || (f.state === 'up' && f.act !== 'walk');
/** Where its blades cut: in front of it, or all of it while it flies. */
export const cuts = (f: Foe) =>
  f.way === 'pounce'
    ? { x: f.x, z: f.z, r: REAP.pounce.wide }
    : {
        x: f.x + f.dx * (REAP.slash.reach + (f.act === 'coil' ? REAP.slash.steps : 0)),
        z: f.z + f.dz * (REAP.slash.reach + (f.act === 'coil' ? REAP.slash.steps : 0)),
        r: REAP.slash.wide,
      };
/** Seconds between two parts in which nothing comes: the ring that runs out from him takes what is there, and the eye has the field to itself. */
export const pause = (q: Part) => lasts(q.shows);
/** What difficulty changes: how many leap at once, how many bolts, how many come. */
const HARD: Record<Level, { leaps: number; bolts: number; more: number }> = {
  normal: { leaps: 7, bolts: 3, more: 1.35 },
  hard: { leaps: 7, bolts: 5, more: 1.6 },
  nightmare: { leaps: 9, bolts: 5, more: 1.9 },
};
/** The hunt grows with every second he is in it. fast: how much quicker they run at the end, on top and under the cloth. coil: how much less they wait before a leap. chase: how much quicker they come under the cloth while they are far behind him, so that running away is no rest. leaps: how many more may leap at once. */
export const HUNT = { fast: 0.8, under: 1.7, chase: 1.5, coil: 0.3, leaps: 14 };
/** How far from him a crawler climbs out of the field: each at its own distance, so a wave is seen coming, and farther away as the hunt goes on. */
export const RISES = { near: 84, more: 84, late: 50 };
/** What ends it: everything there is comes at once and does not stop, and only a nuke can. swells: seconds of quiet before. every: seconds between two rings of them, and how many in each. after: seconds of stillness when it is over. mercy: seconds after which a nuke goes off by itself, so that nobody is ever stuck in it. */
export const FLOOD = { mercy: 20, swells: lasts([SHOW.all]), every: 2.1, ring: 70, leaps: 6, after: 1.3 };
/** Two minutes, in parts. Dying takes him back to the start of a part. at: seconds into it. from: radians, or all around. */
export interface Wave {
  at: number;
  kind: Kind;
  n: number;
  from?: number;
  /** the shape they come in, so that he can read it under the cloth and make a plan. wall: a broad front. spear: a narrow column. jaws: two walls from opposite sides. ring: all around, with one way out. */
  form?: 'wall' | 'spear' | 'jaws' | 'ring';
  /** how far from him it starts, if not from outside the picture */
  off?: number;
}
export interface Part {
  name: string;
  /** What the field turns into, see themes.glsl. */
  theme: number;
  /** What looks out of the eye before it, one after the other: see Gaze.ts. */
  shows: number[];
  /** What comes in packs between the waves, how many of it there should be at least, and how many come at once. */
  small: Kind;
  need: number;
  pack: number;
  /** Half the height of what one sees. */
  sees: number;
  /** What the field does in the pause: tide, something beneath, storm, flood. */
  mood: number[];
  /** How far hell shines through. */
  hell: number;
  lasts: number;
  cap: number;
  waves: Wave[];
  crests?: number[];
  /** The field heaves by itself, see HEAVE. */
  heaves?: boolean;
  /** Another kind among the packs: never fewer than this while the hunt is on. */
  other?: Kind;
}
const small = (k: Kind) => k === 'gnaw' || k === 'shade';
/** The run. Every part has its own mobs, and grows towards the one that leads them. */
export const PARTS: Part[] = [
  {
    name: 'The eye',
    theme: 0,
    shows: [SHOW.crawler],
    small: 'shade',
    need: 34,
    pack: 9,
    sees: 160,
    mood: [0, 0, 0, 0],
    hell: 0.34,
    lasts: 39,
    cap: 90,
    crests: [17],
    waves: [
      { at: 0.3, kind: 'shade', n: 8, from: 0, off: 200 },
      { at: 2.8, kind: 'shade', n: 12, from: 2.6, form: 'wall' },
      { at: 6, kind: 'shade', n: 18, from: -0.6, form: 'spear' },
      { at: 10, kind: 'shade', n: 28, from: 0, form: 'jaws' },
      { at: 15, kind: 'shade', n: 26, from: 2.2, form: 'wall' },
      { at: 19.5, kind: 'reaper', n: 1, from: 0.5 },
      { at: 24, kind: 'shade', n: 26, from: 0, form: 'jaws' },
      { at: 28.5, kind: 'shade', n: 28, from: -1.2, form: 'spear' },
      { at: 32.5, kind: 'shade', n: 44, from: 1.4, form: 'ring' },
    ],
  },
  {
    name: 'The pasture',
    theme: 3,
    shows: [SHOW.skull],
    small: 'cow',
    need: 24,
    pack: 5,
    sees: 176,
    mood: [0.25, 1, 0, 0],
    hell: 0.64,
    lasts: 38,
    cap: 150,
    crests: [],
    waves: [
      { at: 0.2, kind: 'cow', n: 8, from: 0, form: 'wall' },
      { at: 3.5, kind: 'cow', n: 11, from: 2.9, form: 'wall' },
      { at: 7.5, kind: 'cow', n: 14, from: 0.9, form: 'jaws' },
      { at: 12, kind: 'cow', n: 16, from: 2.2, form: 'wall' },
      { at: 18, kind: 'king', n: 1, from: -0.3 },
      { at: 18.5, kind: 'cow', n: 9, from: -0.3, form: 'wall' },
      { at: 24, kind: 'cow', n: 16, from: 1.9, form: 'jaws' },
      { at: 30.5, kind: 'cow', n: 22, from: 1.2, form: 'ring' },
    ],
  },
  {
    name: 'The mouth',
    theme: 4,
    shows: [SHOW.teeth, SHOW.split],
    small: 'hunter',
    need: 9,
    pack: 3,
    sees: 180,
    mood: [0.35, 0, 1, 0],
    hell: 0.82,
    lasts: 34,
    cap: 30,
    crests: [],
    heaves: true,
    other: 'spitter',
    waves: [
      { at: 0.6, kind: 'hunter', n: 6, from: 0 },
      { at: 1.6, kind: 'spitter', n: 1, from: 2.9 },
      { at: 5, kind: 'hunter', n: 5, from: 2.4 },
      { at: 9.5, kind: 'hunter', n: 6, from: 0.6, form: 'jaws' },
      { at: 11, kind: 'spitter', n: 2, from: -0.5, form: 'jaws' },
      { at: 15.5, kind: 'hunter', n: 7, from: -1, form: 'ring' },
      { at: 21, kind: 'hunter', n: 6, from: 1.4, form: 'jaws' },
      { at: 22, kind: 'spitter', n: 2, from: 0.2, form: 'jaws' },
      { at: 26.5, kind: 'hunter', n: 9, from: 2.2, form: 'ring' },
    ],
  },
];
/** Out of the run, and kept: the figures of the choir are loved, and wait for mobs that fit them. Put one back into PARTS and it plays. */
export const SHELF: Part[] = [
  {
    name: 'The choir',
    theme: 2,
    shows: [SHOW.itself],
    small: 'gnaw',
    need: 58,
    pack: 13,
    sees: 168,
    mood: [1, 0, 0, 0],
    hell: 0.5,
    lasts: 30,
    cap: 170,
    crests: [16, 26],
    waves: [
      { at: 4, kind: 'knot', n: 1, from: -0.5 },
      { at: 1.5, kind: 'stilt', n: 1, from: 0 },
      { at: 6, kind: 'gnaw', n: 48, from: 3.1, form: 'wall' },
      { at: 13, kind: 'stilt', n: 2, from: -0.8, form: 'jaws' },
      { at: 14.5, kind: 'gnaw', n: 46, from: 1.6, form: 'spear' },
      { at: 21, kind: 'gnaw', n: 76, form: 'ring', from: 0.8 },
      { at: 24.5, kind: 'stilt', n: 3, form: 'ring', from: 2 },
    ],
  },
];
/** After so many deaths in a row, one out of the other, a ring only wakes. */
const LINKS = 6;
/** The packs between the waves. first: seconds he has to himself in the very first part. slow, quick: seconds between two looks whether there are enough, at the start of a part and once it is `full` seconds old. */
const PRESS = { first: 3, slow: 1.1, quick: 0.6, full: 14 };
export const MOST = 420,
  FAR = 400;
/** What each splinter of a cone does to one that leads a part, next to what it does to others. */
const SPLINTERS = 0.65;
/** How far behind its feet, seen from him, the head of the tallest lies on the field. */
const REACH = 72;
const CELL = 24,
  BLOCK = 190;
/** A ram that has charged and stands there. */
export const spent = (f: Foe) => f.kind === 'ram' && f.state === 'up' && f.act === 'rest';
export class Horde {
  /** The run it plays. */
  parts = PARTS;
  get now() {
    return this.parts[this.part];
  }
  foes: Foe[] = [];
  /** How steeply one looks down on them, in radians. */
  slant = 0.95;
  bolts: Bolt[] = [];
  rings: Ring[] = [];
  crests: Crest[] = [];
  events: Event[] = [];
  /** Bodies that came apart in this step. */
  fallen: Foe[] = [];
  part = 0;
  clock = 0;
  /** all parts are over */
  done = false;
  /** Seconds into the flood that only a nuke ends; below 0 it has not begun. */
  flood = -1;
  private stilled = -1;
  private rings3 = 0;
  kills = 0;
  /** deaths in the chain that runs now, and the longest */
  chain = 0;
  best = 0;
  private fade = 0;
  private id = 1;
  private s: number;
  private grid = new Map<number, Foe[]>();
  private hard;
  private met = { at: 0, crest: 0 };
  private rocks = new Map<number, Spire | null>();
  private warn;
  private pack = 0;
  /** Seconds until the next crawler may charge. */
  private rushed = 0;
  private packs = 0;
  /** Where the field is drawing together, and since when. */
  heaves: { x: number; z: number; t: number }[] = [];
  /** Seconds since the hunt began, when ridges will reach him, and when the field heaves next. */
  private age = 0;
  private due: number[] = [];
  private next = HEAVE.first;
  /** How many of the pack have gone at him in this part. */
  private gone = 0;
  constructor(
    readonly level: Level = 'normal',
    private seed = 1,
  ) {
    this.s = seed >>> 0 || 1;
    this.hard = HARD[level];
    this.warn = LEVELS[level].warn;
  }
  /** Seconds since his nuke, while nothing moves any more. */
  get still() {
    return this.stilled;
  }
  private chance() {
    let t = (this.s = (this.s + 0x6d2b79f5) | 0);
    t = imul(t ^ (t >>> 15), t | 1);
    t ^= t + imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  /** Whether so many seconds of a part have passed since the last step. */
  begin(part: number) {
    this.part = part;
    this.clock = 0;
    this.met = { at: 0, crest: 0 };
    this.foes = [];
    this.bolts = [];
    this.rings = [];
    this.crests = [];
    this.done = false;
    this.chain = 0;
    this.flood = this.stilled = -1;
    this.rings3 = 0;
    this.calm();
  }
  private calm() {
    this.heaves = [];
    this.due = [];
    this.next = HEAVE.first;
    this.gone = 0;
  }
  /** Whether a ridge that reaches him in so many seconds leaves him a way past those already coming. */
  private fits(s: number, alone = false) {
    return this.due.every(q => {
      const a = abs(q - this.age - s);
      return (!alone && a < APART.same) || a > APART.next;
    });
  }
  /** 0..1: how far the hunt has come. */
  get heat() {
    const q = this.now;
    return min(1, (this.part + max(0, min(1, this.clock / q.lasts))) / this.parts.length);
  }
  /** He set it off. In the flood it takes them all, and then it is quiet. */
  nuke() {
    if (this.flood < FLOOD.swells || this.stilled >= 0) return;
    this.stilled = 0;
    for (const f of [...this.foes]) this.hurt(f, 99);
    this.bolts = [];
    this.crests = [];
  }
  get storm() {
    return this.part === this.parts.length - 1;
  }
  /** What pours them out. */
  get knots() {
    return this.foes.filter(f => f.kind === 'knot');
  }
  /** 0 where the waves of two knots cancel, 1 where they add up. With one knot, or none, 1 everywhere. */
  bright(x: number, z: number, k = this.knots) {
    if (k.length < 2) return 1;
    const q = cos((PI * (hypot(x - k[0].x, z - k[0].z) - hypot(x - k[1].x, z - k[1].z))) / KNOT.long);
    return q * q;
  }
  /** A ridge from outside: a line that comes from one side of a point, or a ring outwards from it. */
  ridge(x: number, z: number, way?: number) {
    if (way === undefined) this.crests.push({ nx: 1, nz: 0, d: 6, end: 380, hit: false, from: [x, z] });
    else {
      const nx = cos(way),
        nz = sin(way),
        h = x * nx + z * nz;
      this.crests.push({ nx, nz, d: h - 340, end: h + 360, hit: false });
    }
  }
  /** It loses its hold on being one thing. */
  daze(f: Foe, s: number) {
    if (f.kind === 'king' || f.kind === 'reaper' || f.kind === 'ram' || f.kind === 'knot' || f.hp <= 0) return;
    if (f.dive) return;
    if (f.state === 'under') this.wake(f, 0, true);
    f.daze = max(f.daze, s);
    if (f.state === 'up') {
      f.act = 'rest';
      f.at = max(f.at, s);
    }
  }
  /** He dashes: everything he goes through. Returns how many are new to it. */
  rush(x: number, z: number) {
    let n = 0;
    this.near(x, z, DAZE.wake + 8, f => {
      if (
        f.daze < DAZE.dash - 0.4 &&
        f.kind !== 'ram' &&
        f.kind !== 'knot' &&
        f.kind !== 'reaper' &&
        hypot(f.x - x, f.z - z) < DAZE.wake
      ) {
        this.daze(f, DAZE.dash);
        n++;
      }
    });
    return n;
  }
  private say(kind: string, x: number, z: number, level?: number) {
    this.events.push({ kind, x, y: z, level });
  }
  /** Holes in the field. Waves go round them, bodies fall in; shots, bolts and a ram that runs into one are gone. */
  /** Holes in the field. Out of the hunt since they tear its figures apart; the rules for them still work. */
  holes = false;
  private rock(i: number, j: number): Spire | null {
    if (!this.holes) return null;
    const key = (i + 5000) * 10007 + j + 5000;
    let q = this.rocks.get(key);
    if (q === undefined) {
      let h = imul(i * 374761393 + j * 668265263 + this.seed * 97, 1274126177);
      h ^= h >>> 13;
      const f = (n: number) => {
        h = imul(h ^ (h >>> 15), 2246822519);
        return ((h >>> 0) / 4294967296) * n;
      };
      f(1);
      const on = f(1) < 0.42,
        r = 8 + f(4),
        x = (i + 0.2 + f(0.6)) * BLOCK,
        z = (j + 0.2 + f(0.6)) * BLOCK;
      q = on && hypot(x, z) > 90 ? { x, z, r, high: 46 + f(26) } : null;
      this.rocks.set(key, q);
    }
    return q;
  }
  spires(x: number, z: number, reach: number): Spire[] {
    const o: Spire[] = [];
    for (let i = floor((x - reach) / BLOCK); i <= floor((x + reach) / BLOCK); i++)
      for (let j = floor((z - reach) / BLOCK); j <= floor((z + reach) / BLOCK); j++) {
        const q = this.rock(i, j);
        if (q) o.push(q);
      }
    return o;
  }
  /** Where the holes draw something that stands here, units a second. */
  pull(x: number, z: number): [number, number] {
    let a = 0,
      b = 0;
    for (const s of this.spires(x, z, 12 * PULL.reach)) {
      const X = s.x - x,
        Z = s.z - z,
        d = hypot(X, Z) || 1,
        R = s.r * PULL.reach;
      if (d < R) {
        const k = (PULL.most * min(1, (1 - d / R) / (1 - 1 / PULL.reach)) ** 3) / d;
        a += X * k;
        b += Z * k;
      }
    }
    return [a, b];
  }
  /** The hole that something here falls into. */
  mouth(x: number, z: number) {
    return this.spires(x, z, 14).find(s => hypot(s.x - x, s.z - z) < s.r * PULL.falls) ?? null;
  }
  /** Closes the holes that would pull within so far of a place. */
  mend(x: number, z: number, r: number) {
    for (const s of this.spires(x, z, r + 80))
      if (hypot(s.x - x, s.z - z) < r + s.r * PULL.reach)
        for (const [k, q] of this.rocks) if (q === s) this.rocks.set(k, null);
  }
  /** It falls in. That sends out no ring: a hole gives nothing back. */
  private swallow(f: Foe) {
    f.lost = true;
    f.hp = 0;
    this.kills++;
    this.fallen.push(f);
    this.say('holeTake', f.x, f.z, small(f.kind) ? 0.5 : 1);
  }
  /** Moves a body that is still a wave round the holes. True if it stood in one. */
  clear(b: { x: number; z: number }, r: number): boolean {
    let hit = false;
    for (const s of this.spires(b.x, b.z, 40)) {
      const X = b.x - s.x,
        Z = b.z - s.z,
        d = hypot(X, Z) || 1,
        m = s.r + r;
      if (d < m) {
        b.x = s.x + (X / d) * m;
        b.z = s.z + (Z / d) * m;
        hit = true;
      }
    }
    return hit;
  }
  add(kind: Kind, x: number, z: number): Foe {
    const k = KINDS[kind],
      f: Foe = {
        id: this.id++,
        kind,
        x,
        z,
        vx: 0,
        vz: 0,
        state: 'under',
        t: 0,
        hp: k.hp,
        split: k.split * (0.7 + 0.6 * this.chance()),
        act: 'walk',
        at: 0,
        dx: 0,
        dz: 0,
        flash: 0,
        seed: this.chance(),
        daze: 0,
      };
    this.foes.push(f);
    return f;
  }
  private spawn(w: Wave, p: Prey) {
    if (w.kind === 'cow' || w.kind === 'king') return this.drove(w, p);
    if (w.kind === 'reaper') {
      /* It grows out of the field where he can see it. */ const a = w.from ?? 0;
      this.wake(this.add('reaper', p.x + cos(a) * 135, p.z + sin(a) * 90));
      return;
    }
    if (w.kind === 'knot') {
      const a = w.from ?? 0;
      for (let i = 0; i < w.n; i++) {
        const f = this.add('knot', p.x + cos(a + i * PI) * 185, p.z + sin(a + i * PI) * 122);
        this.clear(f, 26);
        this.wake(f, i * 0.25);
      }
      return;
    }
    const n = small(w.kind) || w.kind === 'hunter' ? Math.round(w.n * this.hard.more) : w.n,
      from = w.from ?? this.chance() * 2 * PI,
      form = w.form ?? 'wall',
      D = w.off ?? 290,
      gap = w.kind === 'gnaw' ? 15 : small(w.kind) ? 24 : w.kind === 'hunter' ? 42 : 60;
    for (let i = 0; i < n && this.foes.length < MOST; i++) {
      let x: number, z: number;
      const j = () => (this.chance() - 0.5) * 7;
      if (form === 'ring') {
        const a = from + 0.55 + ((i + 0.5) / n) * (2 * PI - 1.1),
          d = D + (i % 3) * 16;
        x = cos(a) * d;
        z = sin(a) * d;
      } else {
        const side = form === 'jaws' && i % 2 ? PI : 0,
          a = from + side,
          m = form === 'jaws' ? Math.ceil(n / 2) : n,
          q = form === 'jaws' ? i >> 1 : i,
          row = form === 'spear' ? 2 : max(1, min(m, 14)),
          deep = floor(q / row),
          at = ((q % row) - (min(row, m) - 1) / 2) * gap,
          d = D + deep * 17;
        x = cos(a) * d - sin(a) * at;
        z = sin(a) * d + cos(a) * at;
      }
      this.add(w.kind, p.x + x + j(), p.z + z * 0.85 + j());
    }
    if (w.kind === 'ram' || n > 20) this.say(w.kind === 'ram' ? 'ramUnder' : 'flood', p.x, p.z);
  }
  /** They don't hide: they come walking out of the dark, in loose ranks. */
  private drove(w: Wave, p: Prey) {
    const from = w.from ?? this.chance() * 2 * PI,
      n = w.kind === 'king' ? w.n : Math.round(w.n * this.hard.more);
    for (let i = 0; i < n && this.foes.length < MOST; i++) {
      const ring = w.form === 'ring',
        a = ring ? from + 0.5 + ((i + 0.5) / n) * (2 * PI - 1) : from + (w.form === 'jaws' && i % 2 ? PI : 0),
        m = ring ? 1 : w.form === 'jaws' ? Math.ceil(n / 2) : n,
        q = ring ? 0 : w.form === 'jaws' ? i >> 1 : i,
        row = min(m, 6),
        at = ((q % row) - (row - 1) / 2) * 34,
        d = 318 + floor(q / row) * 36 + this.chance() * 14,
        j = () => (this.chance() - 0.5) * 22,
        f = this.add(w.kind, p.x + cos(a) * d - sin(a) * at + j(), p.z + sin(a) * d * 0.92 + cos(a) * at + j());
      f.state = 'up';
      f.at = 0;
    }
    this.say(w.kind === 'king' ? 'kingCome' : 'herd', p.x + cos(from) * 200, p.z + sin(from) * 200);
  }
  wake(f: Foe, wait = 0, quick = false) {
    if (f.state !== 'under') return;
    f.state = 'rise';
    f.t = -wait;
    f.at = quick ? 3 : 1;
    if (!small(f.kind))
      this.say(
        f.kind === 'ram'
          ? 'ramWake'
          : f.kind === 'knot'
            ? 'knotWake'
            : f.kind === 'reaper'
              ? 'reaperCome'
              : f.kind === 'hunter'
                ? 'hunterWake'
                : 'stiltWake',
        f.x,
        f.z,
      );
  }
  hurt(f: Foe, harm: number, link = 0) {
    if (f.hp <= 0) return;
    if (!bare(f)) harm *= REAP.shut;
    if (gaping(f)) harm *= PACK.torn;
    if (f.dive === 2) harm *= BURROW.deep;
    f.hp -= f.daze > 0 ? harm * DAZE.twice : spent(f) ? harm * CHARGE.open : harm;
    f.flash = max(f.flash, 0.5);
    if (f.state === 'under') this.wake(f, 0, true);
    if (f.hp <= 0) this.kill(f, link);
  }
  /** It was hit from there: the way its body goes. */
  private struck(f: Foe, x: number, z: number, k = 1) {
    const d = hypot(x, z) || 1,
      v = IMPACT.throws[f.kind] * k;
    f.blow = [(x / d) * v, (z / d) * v];
  }
  /** A body is thrown into those behind it. */
  private topple(f: Foe) {
    if (!f.blow) return;
    const v = hypot(...f.blow) || 1,
      ux = f.blow[0] / v,
      uz = f.blow[1] / v;
    this.near(f.x, f.z, IMPACT.far, g => {
      const X = g.x - f.x,
        Z = g.z - f.z,
        d = hypot(X, Z) || 1,
        ahead = (X * ux + Z * uz) / d;
      if (g === f || g.hp <= 0 || g.state !== 'up' || g.act === 'strike' || d > IMPACT.far || ahead < 0.25) return;
      const push = IMPACT.shoves[g.kind] * ahead * (1 - (0.6 * d) / IMPACT.far);
      // Half the way of the blow, half aside, so that they part.
      g.vx += (ux + X / d) * 0.6 * push;
      g.vz += (uz + Z / d) * 0.6 * push;
      if (push && g.act === 'walk') {
        g.act = 'rest';
        g.at = IMPACT.reels;
      }
    });
  }
  private kill(f: Foe, link: number) {
    this.kills++;
    this.chain++;
    this.fallen.push(f);
    this.best = max(this.best, this.chain);
    this.fade = 0.8;
    const k = KINDS[f.kind];
    this.ring(
      f.x,
      f.z,
      max(k.ring * 0.5, k.ring - link * 3),
      f.kind === 'ram' || f.kind === 'king' || f.kind === 'reaper'
        ? 3
        : link >= LINKS
          ? 0
          : RING_HARM * (1 - link * 0.12),
      link + 1,
    );
    if (f.kind === 'knot') this.ridge(f.x, f.z);
    this.say(
      f.kind === 'ram'
        ? 'ramDie'
        : f.kind === 'cow'
          ? 'cowDie'
          : f.kind === 'king'
            ? 'kingDie'
            : f.kind === 'reaper'
              ? 'reaperDie'
              : f.kind === 'knot'
                ? 'knotDie'
                : f.kind === 'hunter' || f.kind === 'spitter'
                  ? 'hunterDie'
                  : 'enemyDie',
      f.x,
      f.z,
      small(f.kind) ? 0.55 : 1,
    );
  }
  ring(x: number, z: number, reach: number, harm: number, link = 0) {
    this.rings.push({ x, z, t: 0, reach, harm, met: new Set(), link });
  }
  /** A missile burst, or a nuke. */
  blast(x: number, z: number, r: number, harm: number) {
    for (const f of [...this.foes])
      if (hypot(f.x - x, f.z - z) < r + KINDS[f.kind].r) {
        this.struck(f, f.x - x, f.z - z, 1.25);
        this.hurt(f, harm);
      }
    this.ring(x, z, r + 30, 0);
  }
  /** How far a shot is from what one sees of a creature, under 0 inside. Shots fly low and the creatures stand high above the field, which one sees at a slant: so both are laid into the picture, and a shot hits what it is over there. */
  gap(f: Foe, x: number, z: number, high: number, him: number): number {
    const all = rods(f);
    if (!all) return hypot(f.x - x, f.z - z) - KINDS[f.kind].r;
    const X = (x - f.x) * faces(f, him),
      Y = high * cos(this.slant) - (z - f.z) * sin(this.slant);
    let least = 1e9;
    for (const t of all) {
      const a = t[3] - t[0],
        b = t[4] - t[1],
        u = max(0, min(1, ((X - t[0]) * a + (Y - t[1]) * b) / (a * a + b * b || 1)));
      least = min(least, hypot(X - t[0] - a * u, Y - t[1] - b * u) - t[2] - (t[5] - t[2]) * u);
    }
    return least;
  }
  /** The first creature a shot has met on its way through this step. */
  private meets(s: Shot & { high?: number }, dt: number, him: number): Foe | null {
    const w = (s.wide ?? 0) + 2,
      n = max(1, Math.ceil((hypot(s.vx, s.vy) * dt) / 5));
    for (let i = n - 1; i >= 0; i--) {
      const x = s.x - (s.vx * dt * i) / n,
        z = s.y - (s.vy * dt * i) / n,
        R = 36 + w;
      let hit: Foe | null = null,
        best = w;
      // The tall ones stand nearer to the eye than the place one sees them over.
      for (let a = floor((x - R) / CELL); a <= floor((x + R) / CELL); a++)
        for (let b = floor((z - R) / CELL); b <= floor((z + R + REACH) / CELL); b++)
          for (const f of this.grid.get(a * 65536 + b) ?? []) {
            if (f.hp <= 0) continue;
            const d = this.gap(f, x, z, s.high ?? FLIES, him);
            if (d < best) {
              best = d;
              hit = f;
            }
          }
      if (hit) return hit;
    }
    return null;
  }
  private near(x: number, z: number, r: number, each: (f: Foe) => void) {
    for (let i = floor((x - r) / CELL); i <= floor((x + r) / CELL); i++)
      for (let j = floor((z - r) / CELL); j <= floor((z + r) / CELL); j++) {
        const l = this.grid.get(i * 65536 + j);
        if (l) for (const f of l) each(f);
      }
  }
  step(dt: number, p: Prey, live: boolean) {
    this.fade -= dt;
    this.rushed -= dt;
    if (this.fade <= 0) this.chain = 0;
    if (live) this.direct(dt, p);
    this.grid.clear();
    for (const f of this.foes) {
      const k = floor(f.x / CELL) * 65536 + floor(f.z / CELL),
        l = this.grid.get(k);
      if (l) l.push(f);
      else this.grid.set(k, [f]);
    }
    for (const s of p.shots) {
      if (s.dead) continue;
      const hit = this.meets(s, dt, p.x);
      if (hit) {
        const f = hit,
          was = f.state;
        // A cone of splinters finds its whole body at once.
        const power = (s.power ?? 1) * (s.gun?.tight && (f.kind === 'reaper' || f.kind === 'king') ? SPLINTERS : 1),
          had = f.hp;
        this.struck(f, s.vx, s.vy);
        this.hurt(f, power);
        if (f.hp <= 0) this.topple(f);
        // What is left of a shot that has killed flies on.
        if (f.hp <= 0 && power - had > IMPACT.through) s.power = power - had;
        else s.dead = true;
        const L = hypot(s.vx, s.vy) || 1,
          push = IMPACT.hits[f.kind];
        if (f.act !== 'strike') {
          const k = min(1, (s.gun?.gap ?? 1) * 12); // what fires faster pushes less each time
          f.vx += (s.vx / L) * push * k;
          f.vz += (s.vy / L) * push * k;
        }
        this.say('hit', s.x, s.y);
        if (was === 'under') {
          this.say('tear', f.x, f.z);
          this.near(f.x, f.z, 26, g => {
            if (g !== f && hypot(g.x - f.x, g.z - f.z) < 26) this.wake(g, 0.08 + 0.12 * this.chance());
          });
        }
      } else if (s.gun?.id !== 'flame')
        for (const r of this.spires(s.x, s.y, 20))
          if (hypot(s.x - r.x, s.y - r.z) < r.r * 0.8) {
            s.dead = true;
            this.say('stone', s.x, s.y);
            break;
          }
    }
    for (const r of this.rings) {
      r.t += dt;
      const R = min(r.reach, r.t * RING_SPEED);
      this.near(r.x, r.z, R, f => {
        if (f.hp <= 0 || r.met.has(f.id) || hypot(f.x - r.x, f.z - r.z) > R) return;
        r.met.add(f.id);
        if (f.state === 'under') this.wake(f, 0.05 * this.chance());
        else if (r.harm && f.state === 'up') {
          this.struck(f, f.x - r.x, f.z - r.z, 0.6);
          this.hurt(f, r.harm, r.link);
        }
      });
    }
    this.rings = this.rings.filter(r => r.t * RING_SPEED < r.reach);
    for (const c of this.crests) this.roll(c, dt, p);
    if (live) this.heave(dt, p);
    this.crests = this.crests.filter(c => (c.back ? c.d > 0 : c.d < c.end));
    let leaps = 0;
    for (const f of this.foes) if (small(f.kind) && (f.act === 'coil' || f.act === 'strike')) leaps++;
    const under = this.foes.length,
      knots = this.knots;
    if (live) for (const k of knots) this.pour(k, dt, p);
    for (const f of [...this.foes]) {
      if (f.hp <= 0) continue;
      f.flash = max(0, f.flash - dt * 4.5);
      f.t += dt;
      if (f.state === 'up') f.daze = max(0, f.daze - dt);
      const X = p.x - f.x,
        Z = p.z - f.z,
        d = hypot(X, Z) || 1,
        k = KINDS[f.kind];
      // Some run to where he is, some to where he is going, and some around him. So running in a circle leads into them.
      const lead = f.kind === 'ram' ? 0.5 : f.seed < 0.4 ? 0 : f.seed < 0.75 ? min(1.2, d / 110) : min(1.7, d / 80),
        ax = X + p.vx * lead,
        az = Z + p.vz * lead,
        A = hypot(ax, az) || 1,
        ux = ax / A,
        uz = az / A;
      if (f.state === 'under') {
        this.creep(f, dt, d, ux, uz, live, under);
        if (
          d <
            (f.kind === 'stilt'
              ? 112
              : f.kind === 'ram'
                ? 105
                : f.kind === 'hunter' || f.kind === 'spitter'
                  ? 185
                  : f.kind === 'shade'
                    ? RISES.near + RISES.more * f.seed + RISES.late * this.heat
                    : 46 + 50 * this.heat) &&
          live &&
          this.bright(f.x, f.z, knots) > 0.3
        )
          this.wake(f);
      } else if (f.state === 'rise') {
        f.vx = f.vz = 0;
        if (f.t * f.at > k.rise) {
          f.state = 'up';
          f.t = 0;
          f.act = f.daze ? 'rest' : 'walk';
          f.at = f.daze || (small(f.kind) ? 0 : 0.25);
        }
      } else if (f.kind !== 'knot') leaps += this.live(f, dt, p, d, ux, uz, live, leaps);
      f.x += f.vx * dt;
      f.z += f.vz * dt;
      if (f.act !== 'strike' && f.kind !== 'knot' && !((f.dive ?? 0) > 1)) {
        const r = k.r;
        this.near(f.x, f.z, r + (f.kind === 'hunter' ? 44 : f.kind === 'cow' ? 24 : 14), g => {
          if (g === f || (g.state === 'under') !== (f.state === 'under')) return;
          const a = f.x - g.x,
            b = f.z - g.z,
            D = hypot(a, b) || 0.01,
            m =
              (r + KINDS[g.kind].r) *
              (f.kind === 'cow' && g.kind === 'cow' ? ROOM * (0.8 + 0.2 * (f.seed + g.seed)) : 0.95);
          if (D < m) {
            const q = ((m - D) / D) * 0.22;
            f.x += a * q;
            f.z += b * q;
          } else if (f.kind === 'hunter' && g.kind === 'hunter' && f.act === 'walk' && !f.out && D < PACK.apart) {
            /* They keep their distance, so that each can be told from the next. */ const q =
              ((PACK.apart - D) / D) * 2.2 * dt;
            f.x += a * q;
            f.z += b * q;
          }
        });
      }
      if (f.state !== 'up' || f.kind === 'knot') this.clear(f, k.r * 0.6);
      else {
        const [a, b] = this.pull(f.x, f.z),
          q = f.kind === 'ram' ? 0.45 : 1;
        f.x += a * q * dt;
        f.z += b * q * dt;
        if (this.mouth(f.x, f.z)) {
          if (f.kind === 'ram') this.say('ramCrash', f.x, f.z);
          this.swallow(f);
          continue;
        }
      }
      if (d > FAR + 120 && f.kind === 'knot') {
        /* left behind */ f.hp = 0;
        continue;
      }
      if (d > FAR + 120) {
        const a = atan2(Z, X) + (this.chance() - 0.5);
        f.x = p.x + cos(a) * FAR * 0.85;
        f.z = p.z + sin(a) * FAR * 0.8;
        if (f.kind !== 'cow' && f.kind !== 'king' && f.kind !== 'reaper' && f.state !== 'under') {
          f.state = 'under';
          f.hp = k.hp;
          f.t = 0;
        }
      }
    }
    this.foes = this.foes.filter(f => f.hp > 0);
    for (const b of this.bolts) {
      b.t += dt;
      if (b.to) {
        b.x += b.vx * dt;
        b.z += b.vz * dt;
        if (b.t < b.falls!) continue;
        b.t = 99;
        if (hypot(b.x - p.x, b.z - p.z) < SPEW.wide && p.up < SPEW.high) p.blow(b.x, b.z, "A spitter's shot");
        this.crests.push({
          nx: 1,
          nz: 0,
          d: 4,
          end: SPEW.ring,
          hit: false,
          from: [b.x, b.z],
          quiet: SPEW.from,
          theirs: true,
        });
        this.say('spitLand', b.x, b.z, 0.6);
        continue;
      }
      {
        const [X, Z] = this.pull(b.x, b.z);
        b.vx += X * 2.5 * dt;
        b.vz += Z * 2.5 * dt;
      }
      b.x += b.vx * dt;
      b.z += b.vz * dt;
      if (hypot(b.x - p.x, b.z - p.z) < 9 && p.up < 24 && p.blow(b.x, b.z, "A stilt's spit")) b.t = 99;
      for (const r of this.spires(b.x, b.z, 20)) if (hypot(b.x - r.x, b.z - r.z) < r.r * 0.8) b.t = 99;
    }
    this.bolts = this.bolts.filter(b => b.t < 3.4);
  }
  /** Between the waves there is never nobody: small packs, in turn from where he is going, from behind him and from the sides. */
  private press(dt: number, p: Prey) {
    const need = this.now.need * this.hard.more;
    if ((this.part === 0 && this.clock < PRESS.first) || (this.pack -= dt) > 0) return;
    this.pack = PRESS.slow - (PRESS.slow - PRESS.quick) * min(1, this.clock / PRESS.full);
    if (this.foes.length >= need) return;
    const go = hypot(p.vx, p.vz) > 30 ? atan2(p.vz, p.vx) : this.chance() * 2 * PI,
      a = go + [0, PI, 1.6, -1.6][this.packs++ % 4] + (this.chance() - 0.5) * 0.7;
    const other = this.now.other;
    if (other && this.clock > 8 && this.foes.filter(f => f.kind === other).length < 1 + floor(1.5 * this.heat)) {
      this.spawn({ at: 0, kind: other, n: 1, from: a }, p);
      return;
    }
    this.spawn({ at: 0, kind: this.now.small, n: this.now.pack, from: a, form: this.packs % 3 ? 'spear' : 'wall' }, p);
  }
  private direct(dt: number, p: Prey) {
    if (this.stilled >= 0) {
      if ((this.stilled += dt) > FLOOD.after) this.done = true;
      return;
    }
    if (this.flood >= 0) {
      this.flood += dt;
      if (this.flood > FLOOD.swells + this.rings3 * FLOOD.every)
        this.spawn({ at: 0, kind: 'shade', n: FLOOD.ring, from: this.rings3++ * 2.4, form: 'ring' }, p);
      return;
    }
    const q = this.now;
    if (this.clock < 0) {
      this.clock = min(0, this.clock + dt);
      return;
    }
    this.press(dt, p);
    this.clock += dt;
    while (this.met.at < q.waves.length && q.waves[this.met.at].at <= this.clock) this.spawn(q.waves[this.met.at++], p);
    while (q.crests && this.met.crest < q.crests.length && q.crests[this.met.crest] <= this.clock) {
      const a = this.met.crest++ * 2.4 + 0.3 + this.part;
      this.ridge(p.x, p.z, a);
      this.say('crest', p.x - cos(a) * 240, p.z - sin(a) * 240);
    }
    if (this.clock > q.lasts) {
      if (this.part < this.parts.length - 1) {
        this.part++;
        this.clock = -pause(this.now);
        this.met = { at: 0, crest: 0 };
        for (const f of this.foes) if (f.state === 'up') this.fallen.push(f);
        this.sink();
        this.say('checkpoint', p.x, p.z);
      } else {
        for (const f of this.foes) if (f.state === 'up') this.fallen.push(f);
        this.sink();
        this.flood = 0;
        this.say('flood', p.x, p.z);
      }
    }
  }
  /** The field draws together somewhere near him and sends a ridge out from there, more often as the part goes on, and then from two sides at once. */
  private heave(dt: number, p: Prey) {
    this.age += dt;
    this.due = this.due.filter(t => t > this.age - APART.next);
    for (const h of this.heaves)
      if ((h.t += dt) >= HEAVE.draws) {
        this.crests.push({
          nx: 1,
          nz: 0,
          d: 4,
          end: HEAVE.ends,
          hit: false,
          from: [h.x, h.z],
          quiet: SPEW.from,
          theirs: true,
        });
        this.say('crest', h.x, h.z);
      }
    this.heaves = this.heaves.filter(h => h.t < HEAVE.draws);
    const q = this.now;
    if (!q.heaves || this.flood >= 0 || this.clock < 0 || this.clock > q.lasts - 2 || this.clock < this.next) return;
    const k = this.clock / q.lasts,
      a = this.chance() * 2 * PI,
      put = (way: number): boolean => {
        for (let i = 0; i < 8; i++) {
          // No farther up or down than he can see.
          const d = HEAVE.near + (HEAVE.far - HEAVE.near) * this.chance(),
            x = cos(way) * d,
            z = sin(way) * d * 0.62,
            s = HEAVE.draws + hypot(x, z) / CREST.speed;
          if (!this.fits(s)) continue;
          this.heaves.push({ x: p.x + x, z: p.z + z, t: 0 });
          this.due.push(this.age + s);
          this.say('heave', p.x + x, p.z + z, 0.7);
          return true;
        }
        return false;
      };
    if (!put(a)) {
      this.next = this.clock + 0.3;
      return;
    }
    if (k > HEAVE.two && this.chance() < 0.4 + 0.5 * k) put(a + PI * (0.6 + 0.8 * this.chance()));
    this.next = this.clock + (HEAVE.slow + (HEAVE.quick - HEAVE.slow) * k) * (0.75 + 0.5 * this.chance());
  }
  private roll(c: Crest, dt: number, p: Prey) {
    if (!c.still) c.d += (c.back ? -1 : 1) * CREST.speed * dt;
    if (
      abs(ahead(c, p.x, p.z)) < CREST.half &&
      p.up < CREST.high &&
      !c.hit &&
      (c.back || c.d > (c.quiet ?? 0)) &&
      !(c.theirs && c.d > c.end - 30)
    )
      c.hit = p.blow(
        p.x - (c.from ? p.x - c.from[0] : c.nx * 10),
        p.z - (c.from ? p.z - c.from[1] : c.nz * 10),
        'The crest',
      );
    if (c.theirs) return;
    for (const f of this.foes) {
      const o = ahead(c, f.x, f.z);
      if (o > -5 && o < 6) this.daze(f, DAZE.ridge);
    }
  }
  /** A knot sends one after another towards him. */
  private pour(f: Foe, dt: number, p: Prey) {
    if (f.state !== 'up' || (f.at -= dt) > 0) return;
    f.at = (KNOT.every * (0.8 + 0.4 * this.chance())) / this.hard.more;
    if (this.foes.length > KNOT.most + 50 * this.part) return;
    const a = atan2(p.z - f.z, p.x - f.x) + (this.chance() - 0.5) * 1.6,
      g = this.add('gnaw', f.x + cos(a) * 20, f.z + sin(a) * 20);
    g.vx = cos(a) * 150;
    g.vz = sin(a) * 150;
    this.say('pour', f.x, f.z, 0.5);
  }
  private creep(f: Foe, dt: number, d: number, ux: number, uz: number, live: boolean, all: number) {
    const k = KINDS[f.kind],
      sway = sin(f.t * (f.kind === 'ram' ? 1.1 : 2.3) + f.seed * 40) * (f.kind === 'ram' ? 0.8 : 0.55),
      v =
        k.slow *
        (0.8 + 0.4 * f.seed) *
        (live ? 1 + HUNT.under * this.heat + HUNT.chase * max(0, min(1, (d - 130) / 110)) : 0.2),
      go = 3 * dt;
    f.vx += ((ux - uz * sway) * v - f.vx) * go;
    f.vz += ((uz + ux * sway) * v - f.vz) * go;
    if ((f.split -= dt) < 0) {
      f.split = k.split * (0.8 + 0.5 * this.chance());
      if (live && all < this.now.cap * this.hard.more && d < 250) {
        const a = this.chance() * 2 * PI,
          g = this.add(f.kind, f.x + cos(a) * 5, f.z + sin(a) * 5);
        g.vx = cos(a) * 60;
        g.vz = sin(a) * 60;
        f.vx = -g.vx;
        f.vz = -g.vz;
      }
    }
  }
  /** What a small one or a ram does when it goes. */
  private way(f: Foe) {
    return f.kind === 'ram' ? CHARGE : f.long ? RUSH : f.kind === 'shade' ? GRIP : LEAP;
  }
  /** Whether one more may charge now. */
  private rushes(f: Foe) {
    if (this.rushed > 0) return false;
    let n = 0;
    for (const g of this.foes) if (g.long && (g.act === 'coil' || g.act === 'strike')) n++;
    if (n >= RUSH.once + Math.round(RUSH.more * this.heat)) return false;
    this.rushed = RUSH.every * (0.7 + 0.6 * f.seed);
    return true;
  }
  /** What it does on top of the cloth. Returns 1 when it begins to coil for a leap. */
  private live(f: Foe, dt: number, p: Prey, d: number, ux: number, uz: number, live: boolean, leaps: number): number {
    f.at -= dt;
    const k = KINDS[f.kind],
      to = (vx: number, vz: number, r: number) => {
        const q = min(1, r * dt);
        f.vx += (vx - f.vx) * q;
        f.vz += (vz - f.vz) * q;
      },
      act = (a: Foe['act'], s: number) => {
        f.act = a;
        f.at = s;
      };
    if (f.kind === 'cow' || f.kind === 'king') return this.butcher(f, dt, p, d, ux, uz, live, to, act);
    if (f.kind === 'hunter') return f.dive ? this.dive(f, dt, p, to, act) : this.hunt(f, dt, p, d, live, to, act);
    if (f.kind === 'spitter') return this.spew(f, dt, p, d, live, to, act);
    if (f.kind === 'reaper') return this.reap(f, dt, p, d, live, to, act);
    if (f.act === 'walk') {
      const want =
          f.kind === 'stilt' ? (d > SPIT.near * 0.8 ? 1 : d < 70 ? -1 : 0) : small(f.kind) && d < 30 ? -0.4 : 1,
        sway = 0.35 * sin(f.t * 3 + f.seed * 30),
        v = k.fast * (0.85 + 0.3 * f.seed) * want * (small(f.kind) ? 1 + HUNT.fast * this.heat : 1),
        [a, b] = this.pull(f.x, f.z);
      /* It knows the holes, and keeps off them while it can. */ to(
        (ux - uz * sway) * v - a * 2.2 - b * 0.8,
        (uz + ux * sway) * v - b * 2.2 + a * 0.8,
        7,
      );
      if (live && f.at <= 0 && !p.dead) {
        const own = f.kind === 'shade' ? GRIP : LEAP;
        if (
          small(f.kind) &&
          d < own.near &&
          leaps < this.hard.leaps + HUNT.leaps * this.heat + (this.flood > 0 ? FLOOD.leaps : 0)
        ) {
          f.long = false;
          act('coil', own.coil * this.warn * (1 - HUNT.coil * this.heat));
          this.say('coil', f.x, f.z, 0.5);
          return 1;
        }
        if (f.kind === 'shade' && d > RUSH.near && d < RUSH.far && f.t > RUSH.waits && this.rushes(f)) {
          f.long = true;
          act('coil', RUSH.coil * this.warn);
          this.say('coil', f.x, f.z, 0.9);
          return 1;
        }
        if (f.kind === 'stilt' && d < SPIT.near) {
          act('coil', SPIT.coil * this.warn);
          this.say('stiltDraw', f.x, f.z);
        }
        if (f.kind === 'ram' && d < 165) {
          act('coil', CHARGE.coil * this.warn);
          this.say('ramDraw', f.x, f.z);
        }
      }
    } else if (f.act === 'coil') {
      // It fixes on him until shortly before it goes. Then the way is settled, and he can leave it.
      to(0, 0, 12);
      if (f.at > (f.kind === 'ram' ? 0.28 : f.long ? RUSH.settles : 0.1) || (!f.dx && !f.dz)) {
        const q = f.kind === 'ram' ? 0.3 : f.kind === 'stilt' ? (d / SPIT.speed) * 0.55 : 0.2,
          X = p.x + p.vx * q - f.x,
          Z = p.z + p.vz * q - f.z,
          D = hypot(X, Z) || 1;
        f.dx = X / D;
        f.dz = Z / D;
      }
      if (f.at <= 0) {
        if (f.kind === 'stilt') {
          const n = this.hard.bolts,
            a = atan2(f.dz, f.dx);
          for (let i = 0; i < n; i++) {
            const b = a + (i - (n - 1) / 2) * 0.3;
            this.bolts.push({
              x: f.x + cos(b) * 8,
              z: f.z + sin(b) * 8,
              vx: cos(b) * SPIT.speed,
              vz: sin(b) * SPIT.speed,
              t: 0,
            });
          }
          this.say('stiltSpit', f.x, f.z);
          act('walk', SPIT.rest);
        } else {
          const q = this.way(f);
          act('strike', q.lasts * (small(f.kind) && !f.long ? 1 + 0.35 * this.heat : 1));
          this.say(f.kind === 'ram' ? 'ramCharge' : f.kind === 'shade' ? 'shadeGrip' : 'leap', f.x, f.z, 0.6);
        }
      }
    } else if (f.act === 'strike') {
      const q = this.way(f);
      f.vx = f.dx * q.speed;
      f.vz = f.dz * q.speed;
      if (hypot(f.x - p.x, f.z - p.z) < k.r * 0.8 + 6 && p.up < (f.kind === 'ram' ? 20 : 15))
        p.blow(f.x, f.z, f.kind === 'ram' ? 'A ram' : f.kind === 'shade' ? 'A crawler' : 'A gnaw');
      // A ram stops for nothing. What stands in its way dies.
      if (f.kind === 'ram')
        this.near(f.x, f.z, 26, g => {
          if (g !== f && g.kind !== 'ram' && hypot(g.x - f.x, g.z - f.z) < 22) this.hurt(g, 9);
        });
      if (f.at <= 0) act('rest', q.rest * (small(f.kind) ? 1 - 0.4 * this.heat : 1));
    } else {
      to(0, 0, 8);
      if (f.at <= 0) act('walk', small(f.kind) ? 0.3 : 0.8);
    }
    return 0;
  }
  /** One of the herd: it walks up to him, lifts the blade, looks where he goes until shortly before the blow, and strikes the ground there. Beside it or behind it he is safe. */
  private butcher(
    f: Foe,
    dt: number,
    p: Prey,
    d: number,
    ux: number,
    uz: number,
    live: boolean,
    to: (vx: number, vz: number, r: number) => void,
    act: (a: Foe['act'], s: number) => void,
  ): number {
    const big = f.kind === 'king' ? CLEAVE.king : 1,
      name = f.kind === 'king' ? 'king' : 'cow';
    if (f.act === 'walk') {
      /* Nobody sees them hurry. Beyond the edge of the light they do, so there is no walking away from them. */ const v =
          KINDS[f.kind].fast *
          (f.kind === 'king' ? 1 : 0.78 + 0.44 * f.seed) *
          (1 + 2.6 * max(0, min(1, (d - 150) / 60))),
        [a, b] = this.pull(f.x, f.z);
      to(ux * v - a * 2.2 - b * 0.8, uz * v - b * 2.2 + a * 0.8, 5);
      if (live && f.at <= 0 && !p.dead && d < CLEAVE.near * big + 4) {
        act('coil', CLEAVE.coil * this.warn * (big > 1 ? 1.6 : 1));
        f.dx = ux;
        f.dz = uz;
        this.say(name + 'Draw', f.x, f.z);
      }
    } else if (f.act === 'coil') {
      to(0, 0, 10);
      if (f.at > (big > 1 ? 0.4 : 0.24)) {
        const X = p.x + p.vx * 0.1 - f.x,
          Z = p.z + p.vz * 0.1 - f.z,
          D = hypot(X, Z) || 1,
          q = min(1, dt * 9);
        f.dx += (X / D - f.dx) * q;
        f.dz += (Z / D - f.dz) * q;
        const L = hypot(f.dx, f.dz) || 1;
        f.dx /= L;
        f.dz /= L;
      }
      if (f.at <= 0) {
        act('strike', CLEAVE.lasts);
        const c = cleaves(f);
        this.say(name + 'Chop', c.x, c.z);
        if (big > 1) this.ridge(c.x, c.z);
        this.near(c.x, c.z, c.r + 8, g => {
          if (g !== f && small(g.kind) && g.state === 'up' && hypot(g.x - c.x, g.z - c.z) < c.r) this.hurt(g, 9);
        });
      }
    } else if (f.act === 'strike') {
      const v = steps(f, p, dt, CLEAVE.reach * big, (CLEAVE.steps * big) / CLEAVE.lasts);
      f.vx = f.dx * v;
      f.vz = f.dz * v;
      const c = cleaves(f);
      if (under(f, c, p) && p.up < 22)
        p.blow(f.x, f.z, f.kind === 'king' ? 'The one that leads the herd' : 'A butcher');
      if (f.at <= 0) act('rest', CLEAVE.rest * (big > 1 ? 1.3 : 1));
    } else {
      to(0, 0, 8);
      if (f.at <= 0) act('walk', 0.2);
    }
    return 0;
  }
  /** The pack walks round him, all the same way, so that he always has most of them in sight. Never more than a few leave the circle: one runs in, crouches, looks where he goes until shortly before it jumps, and throws itself along that line with its chest torn open. Aside of the line, or over it, he is safe, and then it stands there open. */
  private hunt(
    f: Foe,
    dt: number,
    p: Prey,
    d: number,
    live: boolean,
    to: (vx: number, vz: number, r: number) => void,
    act: (a: Foe['act'], s: number) => void,
  ): number {
    const X = p.x - f.x,
      Z = p.z - f.z,
      D = d || 1,
      ux = X / D,
      uz = Z / D,
      k = KINDS.hunter;
    if (f.act === 'walk') {
      if (!live || p.dead) f.out = false;
      if (f.out) {
        const v = PACK.out * (1 + 0.25 * this.heat);
        to(ux * v, uz * v, 6);
        if (d < PACK.near) {
          f.out = false;
          act('coil', PACK.coil * this.warn);
          f.dx = ux;
          f.dz = uz;
          this.say('hunterDraw', f.x, f.z);
        }
        return 0;
      }
      const far = PACK.far + PACK.wide * f.seed,
        off = max(-1, min(1, (d - far) / 30)),
        late = max(0, min(1, (d - 200) / 60)),
        round = k.fast * (0.9 + 0.25 * f.seed) * (1 - 0.8 * late),
        in1 = off * (88 + 150 * late);
      to(ux * in1 - uz * round + p.vx * 0.45 * (1 - late), uz * in1 + ux * round + p.vz * 0.45 * (1 - late), 5);
      if (live && !p.dead && f.at <= 0 && d < far + 45) {
        let n = 0;
        for (const g of this.foes) if (g.kind === 'hunter' && (g.out || g.act === 'coil' || g.act === 'strike')) n++;
        if (n < PACK.once + Math.round(PACK.more * max(0, this.clock / this.now.lasts))) {
          f.again = 0;
          const down = this.foes.filter(g => g.dive).length;
          if (++this.gone % BURROW.every || this.clock < BURROW.from || down > this.clock / this.now.lasts)
            f.out = true;
          else {
            f.dive = 1;
            act('coil', BURROW.sinks);
            this.say('hunterDive', f.x, f.z);
          }
        } else f.at = 0.15 + 0.5 * this.chance();
      }
    } else if (f.act === 'coil') {
      const v = d > 50 && f.at > PACK.settles ? PACK.creeps : 0;
      to(ux * v, uz * v, 12);
      if (f.at > PACK.settles) {
        const q = min(1, dt * 10),
          lead = f.seed < 0.5 ? PACK.leads : 0.1,
          ax = X + p.vx * lead,
          az = Z + p.vz * lead,
          A = hypot(ax, az) || 1;
        f.dx += (ax / A - f.dx) * q;
        f.dz += (az / A - f.dz) * q;
        const L = hypot(f.dx, f.dz) || 1;
        f.dx /= L;
        f.dz /= L;
      }
      if (f.at <= 0) {
        act('strike', PACK.lasts);
        this.say('hunterLeap', f.x, f.z);
      }
    } else if (f.act === 'strike') {
      f.vx = f.dx * PACK.speed;
      f.vz = f.dz * PACK.speed;
      const c = rakes(f);
      if (hypot(c.x - p.x, c.z - p.z) < c.r && p.up < 16) p.blow(f.x, f.z, 'A hunter');
      if (f.at <= 0) {
        if (!f.again && !p.dead && d < 170) {
          f.again = 1;
          act('coil', PACK.turns * this.warn);
          this.say('hunterDraw', f.x, f.z);
        } else act('rest', PACK.rest);
      }
    } else {
      to(0, 0, 9);
      if (f.at <= 0) act('walk', PACK.waits * (0.5 + this.chance()));
    }
    return 0;
  }
  /** It goes under the field and comes at him there, where he sees no more of it than how the points stand up over its back. Then it stops, the field swells, and it breaks out. Whoever has left that place by then, or dashes through it, is safe, and it stands there open. */
  private dive(
    f: Foe,
    dt: number,
    p: Prey,
    to: (vx: number, vz: number, r: number) => void,
    act: (a: Foe['act'], s: number) => void,
  ): number {
    if (f.dive === 1) {
      to(0, 0, 14);
      if (f.at <= 0) {
        f.dive = 2;
        act('coil', BURROW.lasts);
      }
    } else if (f.dive === 2) {
      const X = p.x + p.vx * BURROW.ahead - f.x,
        Z = p.z + p.vz * BURROW.ahead - f.z,
        D = hypot(X, Z) || 1;
      to((X / D) * BURROW.speed, (Z / D) * BURROW.speed, BURROW.bends);
      f.dx = X / D;
      f.dz = Z / D;
      if (D < BURROW.near || f.at <= 0) {
        f.dive = 3;
        act('coil', BURROW.swells * this.warn);
        this.say('hunterSwell', f.x, f.z);
      }
    } else if (f.dive === 3) {
      to(0, 0, 30);
      if (f.at <= 0) {
        f.dive = 4;
        act('strike', BURROW.bursts);
        this.say('hunterBurst', f.x, f.z);
      }
    } else {
      f.vx = f.vz = 0;
      if (hypot(f.x - p.x, f.z - p.z) < BURROW.wide && p.up < BURROW.high) p.blow(f.x, f.z, 'A hunter from below');
      if (f.at <= 0) {
        f.dive = 0;
        act('rest', BURROW.rest);
      }
    }
    return 0;
  }
  /** It keeps its distance, always inside the picture, and stands still only to spit. What it spits comes down where he is going, and a ridge runs out from there. */
  private spew(
    f: Foe,
    dt: number,
    p: Prey,
    d: number,
    live: boolean,
    to: (vx: number, vz: number, r: number) => void,
    act: (a: Foe['act'], s: number) => void,
  ): number {
    void dt;
    const X = p.x - f.x,
      Z = p.z - f.z,
      D = d || 1,
      ux = X / D,
      uz = Z / D;
    if (f.act === 'walk') {
      const far = SPEW.far * abs(ux) + SPEW.low * abs(uz),
        off = max(-1, min(1, (d - far) / 26)),
        late = max(0, min(1, (d - 190) / 60)),
        v = KINDS.spitter.fast,
        side = (f.seed < 0.5 ? -1 : 1) * 0.55 * v;
      to(ux * off * (v + 190 * late) - uz * side, uz * off * (v + 190 * late) + ux * side, 5);
      if (live && !p.dead && f.at <= 0 && d < SPEW.near && d > 46) {
        const s = SPEW.coil * this.warn + SPEW.flies + SPEW.from / CREST.speed;
        if (this.fits(s, true)) {
          this.due.push(this.age + s);
          act('coil', SPEW.coil * this.warn);
          f.dx = ux;
          f.dz = uz;
          this.say('stiltDraw', f.x, f.z);
        } else f.at = 0.15;
      }
    } else if (f.act === 'coil') {
      to(0, 0, 12);
      if (f.at > SPEW.settles) {
        f.dx = ux;
        f.dz = uz;
      }
      if (f.at <= 0) {
        const k = SPEW.flies * (f.seed < 0.5 ? 0.9 : 0.45),
          tx = p.x + p.vx * k,
          tz = p.z + p.vz * k,
          x = f.x + f.dx * 22,
          z = f.z + f.dz * 12;
        this.bolts.push({
          x,
          z,
          vx: (tx - x) / SPEW.flies,
          vz: (tz - z) / SPEW.flies,
          t: 0,
          to: [tx, tz],
          falls: SPEW.flies,
        });
        act('strike', SPEW.lasts);
        this.say('stiltSpit', f.x, f.z);
      }
    } else {
      to(0, 0, 9);
      if (f.at <= 0) {
        if (f.act === 'strike') act('rest', 0.3);
        else act('walk', SPEW.rest * (0.8 + 0.5 * this.chance()) * (1 - 0.3 * this.heat));
      }
    }
    return 0;
  }
  /** It walks up to him and cuts, or jumps at him from afar, and every third time it calls. It settles on a way before it goes, and so he can leave it. */
  private reap(
    f: Foe,
    dt: number,
    p: Prey,
    d: number,
    live: boolean,
    to: (vx: number, vz: number, r: number) => void,
    act: (a: Foe['act'], s: number) => void,
  ): number {
    const X = p.x - f.x,
      Z = p.z - f.z,
      D = d || 1,
      way = f.way ?? 'slash',
      q = REAP[way];
    if (f.act === 'walk') {
      const v = d < 34 ? 0 : KINDS.reaper.fast * (1 + 2.2 * max(0, min(1, (d - 190) / 60)));
      to((X / D) * v, (Z / D) * v, 5);
      if (live && !p.dead && f.at <= 0) {
        const n = f.turn ?? 0,
          next =
            n % 3 === 2 && d < REAP.call.near
              ? 'call'
              : d < REAP.slash.near
                ? 'slash'
                : f.at < -REAP.waits && d < REAP.pounce.near
                  ? 'pounce'
                  : null;
        if (next) {
          f.way = next;
          f.turn = n + 1;
          f.dx = X / D;
          f.dz = Z / D;
          act('coil', REAP[next].coil * this.warn);
          this.say(next === 'call' ? 'reaperCall' : 'reaperDraw', f.x, f.z);
        }
      }
    } else if (f.act === 'coil') {
      to(0, 0, 10);
      if (f.at > REAP.settles && way !== 'call') {
        const k = min(1, dt * 9),
          ax = X + p.vx * 0.12,
          az = Z + p.vz * 0.12,
          A = hypot(ax, az) || 1;
        f.dx += (ax / A - f.dx) * k;
        f.dz += (az / A - f.dz) * k;
        const L = hypot(f.dx, f.dz) || 1;
        f.dx /= L;
        f.dz /= L;
      }
      if (f.at <= 0) {
        act('strike', q.lasts);
        this.say(way === 'call' ? 'reaperCry' : way === 'pounce' ? 'reaperLeap' : 'reaperCut', f.x, f.z);
        if (way === 'call') {
          this.ridge(f.x, f.z);
          for (let i = 0; i < REAP.call.brood && this.foes.length < MOST; i++) {
            const a = atan2(Z, X) + PI + (i - (REAP.call.brood - 1) / 2) * 0.75;
            this.wake(this.add('shade', f.x + cos(a) * 46, f.z + sin(a) * 46), i * 0.1);
          }
        }
      }
    } else if (f.act === 'strike') {
      if (way === 'pounce') {
        f.vx = f.dx * REAP.pounce.speed;
        f.vz = f.dz * REAP.pounce.speed;
      } else {
        const v = way === 'slash' ? steps(f, p, dt, REAP.slash.reach, REAP.slash.steps / REAP.slash.lasts) : 0;
        f.vx = f.dx * v;
        f.vz = f.dz * v;
      }
      if (way !== 'call') {
        const c = cuts(f);
        if (under(f, c, p) && p.up < 22) p.blow(f.x, f.z, 'What the crawlers grow into');
      }
      if (f.at <= 0) act('rest', q.rest);
    } else {
      to(0, 0, 9);
      if (f.at <= 0) act('walk', 0.35);
    }
    return 0;
  }
  /** Everything goes back down. */
  sink() {
    this.foes = [];
    this.bolts = [];
    this.crests = [];
    this.rings = [];
    this.calm();
  }
  /** Pushes them off him, after he was hit. */
  shove(x: number, z: number, r: number) {
    for (const f of this.foes) {
      const X = f.x - x,
        Z = f.z - z,
        d = hypot(X, Z) || 1;
      if (
        d < r &&
        f.kind !== 'ram' &&
        f.kind !== 'king' &&
        f.kind !== 'reaper' &&
        f.kind !== 'knot' &&
        f.state === 'up'
      ) {
        f.x += (X / d) * (r - d) * 0.6;
        f.z += (Z / d) * (r - d) * 0.6;
        f.dive = 0;
        f.act = 'rest';
        f.at = 0.5;
      }
    }
  }
}

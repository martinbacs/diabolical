// The spider that ends the level seen from above: rules only, no drawing, no clock but its own. Same plane as Horde.ts: x to the right, z towards the player of the game.
// It is fast, it falls into the waves and rises somewhere else, and it turns time back: the ridge that ran away from it comes home, and so does every blow its blades have left in the floor, the last one first.
// So he chooses with his feet where the floor will strike later. What hurts: its two blades while it darts, a leg that comes down, its rising, the ridge, and what rises out of a hole. Touching it never does.
// Three forms, for the three parts of time. What it has done: the holes and the ridge come back. What it does: it stands still, and the whole floor whirls and burns round it, all but a few eddies he has to ride, see pool.ts.
// What it will do: it hunts. From far away it rages at its own web: strands tear loose across the field, and its ridge runs over all of it. Then it is gone, and everything is still. One strand trembles towards him from where it lies, and it lunges, once. Whoever waits and dashes when it breaks out is past it, and it runs rings round him, each closer and shorter than the last, and springs at him again. Some of those springs it breaks off: then its blades stay dark. Only blades that burn come through. When its run is over and it has missed, it hangs in its own web, open; whoever dashes before, it feels, and it comes when his dash is over.
// In between it climbs into its web out of his reach and plays the field like a harp: see DANCE.
import { POOL, Pool } from './pool';
import { LEVELS, type Event, type Level } from '../../combat';
import type { Shot } from '../../weapons';
import type { Hull } from './hull';
import type { Crest, Horde, Prey } from '../Horde';
import { BIRTH, HOLDS, torn as opened } from './birth';
const { hypot, max, min, sin, cos, atan2 } = Math;
export type Act =
  | 'come'
  | 'watch'
  | 'dart'
  | 'stab'
  | 'sink'
  | 'rise'
  | 'turn'
  | 'root'
  | 'whirl'
  | 'reel'
  | 'rage'
  | 'hide'
  | 'lunge'
  | 'stalk'
  | 'feint'
  | 'play'
  | 'change'
  | 'dead';
/** Timed with one rifle, 18 a second, see MIGHT in weapons.ts. */
export const PHASES = [
  { name: 'What It Has Done', hp: 190 },
  { name: 'What It Does', hp: 330 },
  { name: 'What It Will Do', hp: 225 },
];
/** Seconds and units. set: so long before a blow its place is settled, and he can leave it. */
export const DART = { wind: 0.5, set: 0.2, speed: 440, past: 82, r: 17, ahead: 20 },
  STAB = { beat: 0.5, wind: 0.62, set: 0.27, r: 11, high: 34, reach: 96, stays: 0.3 },
  DIVE = { sinks: 0.45, swims: 1.25, set: 0.42, speed: 300, r: 27, hurts: 0.15, lands: 0.36 },
  TURN = { far: 290, holds: 0.4, quiet: 40, every: 0.17, open: 1.7 },
  HOLE = { comes: 0.4, hurts: 0.16, goes: 0.35, r: 11, most: 9 };
export const REEL = 2.5,
  YOUNG = {
    hp: 2,
    r: 7,
    rises: 0.5,
    speed: 122,
    near: 54,
    coil: 0.36,
    leap: 255,
    lasts: 0.26,
    rest: 0.7,
    most: 7,
    high: 15,
  };
/** x, z: how far from him it stands while it rages. beat: seconds between two things it does, quicker the more it bleeds. */
export const RAGE = { x: 168, z: 86, speed: 340, beat: 1.5, after: 1.2 },
  /** A strand that tears loose. shows: so long it only trembles. */
  RIP = {
    shows: 1.05,
    hurts: 0.24,
    fades: 0.35,
    r: 10,
    high: 13,
    long: 420,
  },
  /** still: seconds in which nothing happens, never the same twice. feels: in the last of them one strand trembles. wary: so soon after it is gone his steps give him away. */
  HIDE = { sinks: 0.45, still: [1.9, 2.6, 1.5, 2.2, 1.3], feels: 0.85, wary: 0.35, far: 235 },
  /** rears: it breaks out and can be seen before it comes, but not when his dash has called it. r: too wide to walk out of. caught: so long it hangs there when it missed him, bit: when it did not. */
  LUNGE = { rears: 0.2, speed: 450, heard: 540, r: 36, past: 100, leads: 0.4, caught: 3.4, bit: 1 };
/** It runs round him before it springs. r: how near; lasts: how long, run by run; goes: how fast it gets round. rears: so long its blades burn before it comes, seen from near. late: when his dash calls it from so near, it waits for the end of it. */
export const STALK = {
    r: [158, 136, 118, 106],
    lasts: [1.25, 1.05, 0.85, 0.7],
    goes: 270,
    rears: 0.42,
    late: 0.24,
    wary: 0.3,
  },
  /** A spring it breaks off. */
  FEINT = { out: 0.16, far: 48, holds: 0.3 };
/** How the whirlpool comes to be, in beats of the music: it goes quiet, it lifts every leg and drives them all into the floor at once. The web under his feet begins to wind and swirls open round him, then others all over it, and all of it runs round her, faster and faster, until it is the whirlpool and catches fire. Nothing hurts either of them before. The second is for who has seen it. */
export const ROOT = [
  { rises: 1.2, slams: 3, opens: 3.5, others: 5, ends: 7 },
  { rises: 0.3, slams: 1, opens: 1.1, others: 1.5, ends: 3 },
];
/** What follows the first blow out of the dark, hunt by hunt; after the last it begins again at the second. */
export const HUNTS: ('strike' | 'feint')[][] = [
  ['strike'],
  ['feint', 'strike'],
  ['strike', 'feint', 'strike'],
  ['feint', 'feint', 'strike', 'strike'],
];
/** The field as a harp. Its strands lie side by side over everything, wide apart, and every third one sounds together: three notes. A strand that is going to snap trembles wider and wider, as wide as it will strike; so the lane that lies still is where he has to be. shows: beats it trembles. hurts: seconds. climbs: beats before the first. high: too high to jump. way: how the first strands run, radians; the others cross them. open: seconds it lies there afterwards, worn out. beat: seconds, where no music says otherwise. */
/** on: false takes the dance out of the game. */
export const DANCE = {
  on: true,
  /** between two strands */
  wide: 48,
  /** as far as its glow reaches */
  half: 18.5,
  high: 90,
  /** in beats, at least and at most; between them it begins when the last one snaps, so that there is mostly one picture at a time */
  least: 1.5,
  shows: 3,
  hurts: 0.15,
  climbs: 4,
  way: 0.42,
  beat: 0.6,
  open: 4.2,
  far: 150,
  up: 66,
};
/** [beat, which strands: 0 the first, 1 those across, notes that snap]. One strand of three, then two, so that one lane is left, which moves on by one each time; then faster; then across, by turns; then both at once. */
export type Note = [number, 0 | 1, number[]];
export const SCORE: Note[] = [
  [0, 0, [0]],
  [3, 0, [1]],
  [5, 0, [0, 1]],
  [7, 0, [1, 2]],
  [9, 0, [2, 0]],
  [11, 0, [0, 1]],
  [12, 0, [1, 2]],
  [13, 0, [2, 0]],
  [16, 1, [0, 1]],
  [18, 0, [1, 2]],
  [20, 1, [1, 2]],
  [21, 0, [2, 0]],
  [24, 0, [0, 1]],
  [24, 1, [0, 1]],
  [26, 0, [1, 2]],
  [26, 1, [0, 1]],
  [28, 0, [2, 0]],
  [28, 1, [1, 2]],
];
/** While she plays she screams for her young, and they tear their way up through the web all round him, one after the other like a wave going round. They dance as well: on every beat a step nearer, always over strands that are not going to snap. So the lane he needs next has one of them in it, unless he shoots it. None in the first rounds, while he learns the dance.
 * calls: [beat, how many]. after: beats from the scream to the first. apart: beats between two. from: how far from him. rises: seconds to climb through. heals: so long the hole stays. step: how much nearer with each beat. */
export const CRAWL = {
  calls: [
    [6, 4],
    [13.5, 5],
    [21, 6],
  ],
  after: 1.2,
  apart: 0.3,
  from: 146,
  rises: 0.75,
  heals: 1.7,
  step: 25,
  most: 8,
  hp: 3,
};
/** So many beats before it snaps a note begins to tighten. */
export const lead = (at: number) =>
  max(DANCE.least, min(DANCE.shows, ...SCORE.filter(q => q[0] < at).map(q => at - q[0])));
/** What it does while it rages, round by round; after the last it begins again at the second. */
export const FITS: ('rip' | 'ring' | 'two')[][] = [
  ['rip', 'rip', 'ring'],
  ['ring', 'rip', 'two', 'ring'],
  ['two', 'ring', 'two', 'rip'],
];
const PLACES = [
    [1, -0.7],
    [-1, -0.5],
    [0.35, -1],
    [-1, 0.35],
    [1, 0.2],
  ],
  FROM = [2.5, -0.45, 1.1, 3.9, -1.5];
/** A strand of its web. yaw: the way it runs from x, z. rip: it tears after a while; feel: it only tells where it is; snare: it hangs in it. */
export interface Strand {
  kind: 'rip' | 'feel' | 'snare';
  x: number;
  z: number;
  yaw: number;
  long: number;
  t: number;
  met: boolean;
}
/** Between its forms, in seconds. back: so long time drags it back the way it came, pulls: so many steps of it. blow: then it is something else. The first time all it has been runs back into it. The second time it digs its feet in and locks itself in its iron; snaps: the iron breaks, and then all of it. */
export const CHANGES = [
  { back: 1.3, pulls: 185, snaps: [] as number[], blow: 1.5, lasts: 3.3 },
  { back: 0.7, pulls: 62, snaps: [1.25, 1.65], blow: 2.25, lasts: 4.5 },
];
/** Steps back at which a self of its own still stands. */
const GATHER = [45, 90, 135, 180];
/** The order it does things in, form by form, never by chance. After the last line it begins again at the second. */
export const ORDER: Act[][][] = [
  [
    ['dart', 'dart', 'stab', 'sink'],
    ['stab', 'dart', 'dart', 'dart', 'sink'],
    ['dart', 'stab', 'dart', 'stab', 'sink'],
  ],
  [['dart', 'root']],
  [['rage']],
];
export interface Young {
  x: number;
  z: number;
  vx: number;
  vz: number;
  yaw: number;
  hp: number;
  act: 'rise' | 'run' | 'coil' | 'leap' | 'rest';
  t: number;
  flash: number;
  dx: number;
  dz: number;
  met: boolean;
  /** It came while she played: where it stands on this beat. */
  on?: [number, number];
  /** The eddy it sits on. */
  seat?: number;
}
/** t under 0: the leg is in the air, it lands at 0. */
export interface Stab {
  leg: number;
  x: number;
  z: number;
  t: number;
  lead: number;
  met: boolean;
  /** The eddy it will close: the whirlpool leads it. */
  seat?: number;
}
/** Where a leg went through the floor. t: seconds since it began to come back up, under 0 it waits; null: it sleeps. */
export interface Hole {
  x: number;
  z: number;
  t: number | null;
  met: boolean;
  /** It sleeps again after this blow. */
  again?: boolean;
}
export class Spider {
  x = 0;
  z = 0;
  yaw = 0;
  act: Act = 'come';
  t = 0;
  hp: number;
  young: Young[] = [];
  strands: Strand[] = [];
  private hunts = 0;
  /** What is left of this hunt, and how often it has run round him. */
  private plan: ('strike' | 'feint')[] = [];
  private runs = 0;
  /** So long it runs round him this time. */
  private spell = 0;
  /** The middle of its harp, and how far its tune is, in beats. */
  harp: [number, number] = [0, 0];
  beats = 0;
  private played = false;
  /** How far the music is into its beat, 0..1, or nothing. */
  tune: number | null = null;
  /** Dances so far. */
  dances = 0;
  /** His own dash has called it. */
  private called = false;
  private gathered = 0;
  private breath = REEL;
  private path: [number, number, number][] = [];
  /** Darts since this form began: from the second round on every other goes where he is going, so running on is no answer. */
  private darts = 0;
  flash = 0;
  events: Event[] = [];
  stabs: Stab[] = [];
  holes: Hole[] = [];
  ridge: Crest | null = null;
  /** times it has come to the end of a line */
  round = 0;
  /** Where it goes or comes up. */
  to: [number, number] = [0, 0];
  from: [number, number] = [0, 0];
  /** Its place is settled. */
  set = false;
  /** How fast it moves, for its legs. */
  vx = 0;
  vz = 0;
  private line = 0;
  private next = 0;
  private rest = 0.8;
  private side = 1;
  private met = false;
  private done = 0;
  private warn: number;
  private echo = 0;
  constructor(
    level: Level = 'normal',
    x = 0,
    z = 0,
    public phase = 0,
  ) {
    this.x = x;
    this.z = z;
    this.hp = this.full;
    this.round = phase ? 1 : 0;
    this.warn = LEVELS[level].warn;
  }
  /** It grows quicker each time round, up to a point. */
  get haste() {
    return this.phase === 2 ? 1 - 0.25 * (1 - this.share) : max(0.76, 1 - this.round * 0.12);
  }
  /** 0..1: how far gone it is in the last form. */
  get rage() {
    return this.phase === 2 && !this.won && this.act !== 'change' ? 0.45 + 0.55 * (1 - this.share) : 0;
  }
  get full() {
    return PHASES[this.phase].hp;
  }
  get share() {
    return max(0, this.hp / this.full);
  }
  get won() {
    return this.act === 'dead';
  }
  /** Time runs backwards. */
  get back() {
    return !!this.ridge?.back;
  }
  /** It is a body, and shots reach it. */
  get solid() {
    return (
      this.act !== 'come' &&
      this.act !== 'dead' &&
      this.act !== 'change' &&
      this.act !== 'play' &&
      !((this.act === 'sink' || this.act === 'hide') && this.t > DIVE.sinks * 0.6) &&
      !(this.act === 'rise' && this.t < 0)
    );
  }
  /** Its back stands open while it holds time. */
  get open() {
    return (
      (this.act === 'turn' &&
        (!this.ridge || this.ridge.still || (!!this.ridge.back && this.ridge.d > TURN.far * 0.45))) ||
      this.act === 'reel'
    );
  }
  /** The point between its two blades while it darts. */
  get point(): [number, number] {
    return [this.x + sin(this.yaw) * DART.ahead, this.z + cos(this.yaw) * DART.ahead];
  }
  get darting() {
    return (this.act === 'dart' && this.t >= 0) || (this.act === 'lunge' && this.t >= 0);
  }
  /** It is nowhere to be seen. */
  get hidden() {
    return this.act === 'hide' && this.t > HIDE.sinks;
  }
  /** The change it is in, or the next one. */
  get shift() {
    return CHANGES[min(CHANGES.length - 1, this.act === 'change' && this.done ? this.phase - 1 : this.phase)];
  }
  /** Seconds since the blow that makes it something else; under 0 it is still to come. */
  get born() {
    return this.t - this.shift.blow;
  }
  /** It has locked itself in, and holds. */
  get locked() {
    return this.act === 'change' && this.phase === 1 && !this.done && this.t > this.shift.back;
  }
  /** How many steps back time has dragged it. The second time it fights that: two steps back, one forward. */
  private get drawn() {
    const c = this.shift,
      k = min(1, this.t / c.back);
    return min(
      this.path.length - 1,
      Math.floor(c.pulls * max(0, this.phase ? k + 0.22 * sin(k * 15) * (1 - k) : k ** 1.7)),
    );
  }
  /** What it has been, standing along its way until it is drawn through them. */
  get pasts(): [number, number, number][] {
    return this.act === 'change' && !this.phase && !this.done
      ? GATHER.filter(i => i > this.drawn && i < this.path.length).map(i => this.path[i])
      : [];
  }
  private say(kind: string, x = this.x, z = this.z, level?: number) {
    this.events.push({ kind, x, y: z, level });
  }
  private go(a: Act, t = 0) {
    this.act = a;
    this.t = t;
    this.set = this.met = false;
    this.done = 0;
  }
  /** Seconds since the great eye has given it over, while it tears its way out of it; under 0 before that; null: it comes out of the waves. */
  birth: number | null = null;
  private born0 = -1;
  /** 0..1: how far the slit of the eye is torn. */
  get torn() {
    return this.birth === null ? 0 : opened(this.birth);
  }
  private emerge() {
    const u = this.birth!,
      was = this.born0;
    this.born0 = u;
    for (const [i, at] of BIRTH.hits.entries())
      if (was < at && u >= at)
        this.say('spiderGrip', this.x + (i < 4 ? 20 : -20), this.z + HOLDS[i % 4], i % 4 ? 0.7 : 1);
    if (was < BIRTH.out && u >= BIRTH.out) this.say('spiderBurst');
    if (was < BIRTH.lands && u >= BIRTH.lands) this.say('spiderLand');
  }
  /** Its coming is over. */
  begin() {
    this.go('watch');
    this.rest = 0.7;
  }
  /** He has just died: what he still has in the air can't end a form, so it never falls and then stands there again. */
  private spared = false;
  /** Asked when it would die for good. True: the blow is on its way, and fall() is told when it lands. by: the shot, if it was one. */
  holds: ((by: Shot | null) => boolean) | null = null;
  private waits = false;
  hurt(n: number, by: Shot | null = null) {
    if (!this.solid || this.shut || this.waits || this.hp <= 0) return;
    this.hp -= n * (this.open ? TURN.open : 1);
    this.flash = max(this.flash, 0.5);
    if (this.spared) this.hp = max(0.5, this.hp);
    if (this.hp > 0) return;
    if (this.phase === PHASES.length - 1 && this.holds?.(by)) {
      this.waits = true;
      this.hp = 0.001;
      return;
    }
    this.fall();
  }
  /** This form is over. */
  fall() {
    this.waits = false;
    this.hp = 0;
    this.stabs = [];
    this.holes = [];
    this.strands = [];
    for (const y of this.young) this.say('youngDie', y.x, y.z);
    this.young = [];
    if (this.ridge) {
      this.ridge.back = true;
      this.ridge.d = -1;
      this.ridge = null;
    }
    const last = this.phase === PHASES.length - 1;
    this.go(last ? 'dead' : 'change');
    this.say(last ? 'spiderDie' : 'spiderFall');
  }
  /** It takes its share from every form alike; while it is closed only its young burn. */
  nuke() {
    for (const y of this.young) this.slay(y, 99);
    this.hurt((this.full * 0.15) / (this.open ? TURN.open : 1));
  }
  private slay(y: Young, n: number) {
    if (y.hp <= 0) return;
    y.hp -= n;
    y.flash = max(y.flash, 0.5);
    if (y.hp > 0) return;
    this.say('youngDie', y.x, y.z);
  }
  blast(x: number, z: number, r: number, harm: number) {
    const through = this.solid ? (this.hull?.near(x, z, r) ?? +(hypot(this.x - x, this.z - z) < r + 18)) : 0;
    if (through) this.hurt(harm * through);
    for (const y of [...this.young]) if (hypot(y.x - x, y.z - z) < r + YOUNG.r) this.slay(y, harm);
  }
  /** All of her as she is seen, in this step. Without a picture, the circles below. */
  hull: Hull | null = null;
  /** How much of a shot gets through to her, 0 when it goes past. */
  private meets(s: Shot, w: number, dt: number) {
    if (!this.solid) return 0;
    return this.hull?.meets(s, w, dt) ?? +this.targets.some(([x, z, r]) => hypot(s.x - x, s.y - z) < r + w);
  }
  /** Circles for its body, its head and the sack behind it, where it stands. */
  get targets(): [number, number, number][] {
    if (!this.solid) return [];
    const a = sin(this.yaw),
      b = cos(this.yaw);
    return [
      [this.x, this.z, 16],
      [this.x + a * 19, this.z + b * 19, 11],
      [this.x - a * 27, this.z - b * 27, 19],
    ];
  }
  private face(p: { x: number; z: number }, dt: number, quick = 9) {
    const a = atan2(p.x - this.x, p.z - this.z) - this.yaw;
    this.yaw += atan2(sin(a), cos(a)) * min(1, dt * quick);
  }
  private walk(x: number, z: number, v: number, dt: number) {
    const X = x - this.x,
      Z = z - this.z,
      d = hypot(X, Z) || 1,
      q = min(v, d * 7) / d,
      k = min(1, dt * 11);
    this.vx += (X * q - this.vx) * k;
    this.vz += (Z * q - this.vz) * k;
    this.x += this.vx * dt;
    this.z += this.vz * dt;
  }
  private choose() {
    if (this.phase === 2 && DANCE.on && this.hunts % 2 && !this.played) {
      this.climb();
      return;
    }
    const all = ORDER[this.phase],
      line = all[this.line],
      a = line[this.next++];
    if (this.next >= line.length) {
      this.next = 0;
      this.line = this.line + 1 < all.length ? this.line + 1 : min(1, all.length - 1);
    }
    this.go(a);
    if (a === 'dart') {
      this.darts++;
      this.t = -DART.wind * this.warn * this.haste;
      this.say('spiderDraw');
    }
    if (a === 'sink') this.say('spiderSink');
    if (a === 'rage') {
      this.played = false;
      this.leave();
    }
  }
  step(dt: number, p: Prey, H: Horde) {
    this.spared = p.dead;
    this.t += dt;
    this.flash = max(0, this.flash - dt * 5);
    if (this.pool && this.act !== 'whirl' && this.act !== 'root') this.loose += dt;
    const live = !p.dead;
    for (const s of this.waits ? [] : p.shots) {
      if (s.dead) continue;
      const w = (s.wide ?? 0) + 2;
      const y = this.young.find(y => hypot(s.x - y.x, s.y - y.z) < YOUNG.r + w + 1);
      if (y) {
        s.dead = true;
        this.say('hit', s.x, s.y);
        this.slay(y, s.power ?? 1);
        continue;
      }
      const through = this.meets(s, w, dt);
      if (through) {
        s.dead = true;
        if (this.shut) {
          this.say('stone', s.x, s.y);
          continue;
        }
        this.hurt((s.power ?? 1) * through, s);
        if (this.waits) break;
        this.say('hit', s.x, s.y);
      }
    }
    const a = this.act;
    if (a === 'watch') this.watch(dt, p);
    else if (a === 'dart') this.dart(dt, p);
    else if (a === 'stab') this.stab(dt, p);
    else if (a === 'sink' || a === 'rise') this.dive(dt, p, H);
    else if (a === 'turn') this.turn(dt, p);
    else if (a === 'come') {
      if (this.birth === null || this.birth > BIRTH.lands) this.face(p, dt, 4);
      else this.yaw = 0;
      if (this.birth !== null) this.emerge();
    } else if (a === 'root') this.digs(dt, p);
    else if (a === 'whirl') this.whirl(dt, p);
    else if (a === 'rage') this.rave(dt, p, H);
    else if (a === 'hide') this.hide(dt, p);
    else if (a === 'lunge') this.lunge(dt, p);
    else if (a === 'stalk') this.stalk(dt, p);
    else if (a === 'feint') this.feint(dt);
    else if (a === 'play') this.play(dt, p);
    else if (a === 'reel') {
      this.vx = this.vz = 0;
      if (this.fell) {
        const k = min(1, this.t / 0.4);
        this.z = this.from[1] + 62 * k * k;
        if (k === 1) {
          this.fell = false;
          this.say('spiderLand');
        }
      }
      if (this.t > this.breath) {
        this.go('watch');
        this.rest = 0.5;
      }
    } else if (a === 'change') this.change(dt);
    else {
      this.vx = this.vz = 0;
    }
    if (this.act !== 'turn') this.home();
    if (this.solid) {
      this.path.unshift([this.x, this.z, this.yaw]);
      if (this.path.length > 190) this.path.pop();
    }
    this.brood(dt, p);
    for (const r of this.rifts) r.t += dt;
    this.rifts = this.rifts.filter(r => r.t < CRAWL.heals);
    this.rip(dt, p);
    for (const s of this.stabs) {
      const was = s.t;
      s.t += dt;
      if (s.t < -STAB.set && s.seat === undefined) {
        const k = min(1, dt * 14),
          X = p.x + p.vx * s.lead - this.x,
          Z = p.z + p.vz * s.lead - this.z,
          d = hypot(X, Z) || 1,
          q = min(1, STAB.reach / d);
        s.x += (this.x + X * q - s.x) * k;
        s.z += (this.z + Z * q - s.z) * k;
      }
      if (was < 0 && s.t >= 0) {
        this.say('spiderStab', s.x, s.z);
        if (s.seat === undefined) this.holes.push({ x: s.x, z: s.z, t: null, met: false });
        if (this.holes.length > HOLE.most) this.holes.shift();
      }
      if (s.t >= 0 && s.t < 0.09 && live && !s.met && p.up < STAB.high && hypot(p.x - s.x, p.z - s.z) < STAB.r)
        s.met = p.blow(s.x, s.z, 'Its leg');
    }
    this.stabs = this.stabs.filter(s => s.t < STAB.stays);
    for (const h of this.holes) {
      if (h.t === null) continue;
      const was = h.t;
      h.t += dt;
      if (was < 0 && h.t >= 0) this.say('spiderStir', h.x, h.z, 0.6);
      if (was < HOLE.comes && h.t >= HOLE.comes) this.say('spiderSpike', h.x, h.z);
      if (spike(h) === 1 && live && !h.met && p.up < STAB.high && hypot(p.x - h.x, p.z - h.z) < HOLE.r)
        h.met = p.blow(h.x, h.z, 'What its leg left behind');
    }
    for (const h of this.holes)
      if (h.again && h.t !== null && h.t >= HOLE.comes + HOLE.hurts + HOLE.goes) {
        h.t = null;
        h.again = h.met = false;
      }
    this.holes = this.holes.filter(h => h.t === null || h.t < HOLE.comes + HOLE.hurts + HOLE.goes);
  }
  /** Runs round him, never still, and looks for its moment. */
  private watch(dt: number, p: Prey) {
    if (this.phase === 2) {
      this.choose();
      return;
    }
    const a = atan2(this.z - p.z, this.x - p.x) + this.side * 0.75;
    this.walk(p.x + cos(a) * 96, p.z + sin(a) * 82, hypot(p.x - this.x, p.z - this.z) > 130 ? 300 : 215, dt);
    this.face(p, dt);
    if (this.t > this.rest && !p.dead && hypot(p.x - this.x, p.z - this.z) < 125) {
      this.rest = max(0.26, 0.55 - this.round * 0.12);
      this.side = -this.side;
      this.choose();
    }
  }
  /** It crouches, then its two blades go through where he was going, and it stands on his other side. */
  private dart(dt: number, p: Prey) {
    if (this.t < 0) {
      this.walk(this.x, this.z, 0, dt);
      if (this.t < -DART.set * this.warn) {
        const q = (this.phase || this.round) && this.darts % 2 ? 0.42 : 0.16;
        this.face({ x: p.x + p.vx * q, z: p.z + p.vz * q }, dt, 14);
      } else if (!this.set) {
        this.set = true;
        const d = min(205, max(125, hypot(p.x - this.x, p.z - this.z) + DART.past));
        this.from = [this.x, this.z];
        this.to = [this.x + sin(this.yaw) * d, this.z + cos(this.yaw) * d];
      }
      return;
    }
    if (!this.done) {
      this.done = 1;
      this.say('spiderDart');
    }
    const [x, z] = this.to,
      L = hypot(x - this.from[0], z - this.from[1]),
      gone = hypot(this.x - this.from[0], this.z - this.from[1]),
      v = DART.speed;
    this.vx = ((x - this.from[0]) / L) * v;
    this.vz = ((z - this.from[1]) / L) * v;
    this.x += this.vx * dt;
    this.z += this.vz * dt;
    const [a, b] = this.point;
    if (!this.met && !p.dead && hypot(p.x - a, p.z - b) < DART.r) this.met = p.blow(this.x, this.z, 'Its two blades');
    if (gone + v * dt >= L) {
      this.vx *= 0.2;
      this.vz *= 0.2;
      this.go('watch');
    }
  }
  /** One leg after the other, on the beat. From the second round every other one comes down where he is going. */
  private stab(dt: number, p: Prey) {
    const many = 4 + min(2, this.round);
    this.face(p, dt, 6);
    const X = this.x - p.x,
      Z = this.z - p.z,
      d = hypot(X, Z) || 1;
    this.walk(p.x + (X / d) * 66, p.z + (Z / d) * 62, 105, dt);
    if (this.done < many && this.t > this.done * STAB.beat * this.haste) {
      const i = this.done++;
      this.stabs.push({
        leg: [0, 4, 1, 5][i % 4],
        x: this.x + sin(this.yaw) * 50,
        z: this.z + cos(this.yaw) * 50,
        t: -STAB.wind * this.warn * this.haste,
        lead: this.round && i % 2 ? 0.3 : 0,
        met: false,
      });
      this.say('spiderLift', this.x, this.z, 0.6);
    }
    if (this.done >= many && !this.stabs.length) this.go('watch');
  }
  private brood(dt: number, p: Prey) {
    for (const y of this.young) {
      y.t += dt;
      y.flash = max(0, y.flash - dt * 5);
      const X = p.x - y.x,
        Z = p.z - y.z,
        d = hypot(X, Z) || 1,
        to = (vx: number, vz: number, q: number) => {
          const k = min(1, dt * q);
          y.vx += (vx - y.vx) * k;
          y.vz += (vz - y.vz) * k;
        },
        go = (a: Young['act']) => {
          y.act = a;
          y.t = 0;
        },
        turn = (a: number, q: number) => {
          const e = a - y.yaw;
          y.yaw += atan2(sin(e), cos(e)) * min(1, dt * q);
        };
      if (y.act === 'rise') {
        if (y.t > (y.on ? CRAWL.rises : YOUNG.rises)) go('run');
      } else if (y.act === 'run' && y.on && this.act === 'play') {
        // A quick step on the beat, then it stands still and looks at him.
        to((y.on[0] - y.x) * 11, (y.on[1] - y.z) * 11, 30);
        turn(atan2(X, Z), 12);
        if (d < YOUNG.near && !p.dead) {
          go('coil');
          this.say('youngCoil', y.x, y.z, 0.6);
        }
      } else if (y.act === 'run' && y.seat !== undefined) {
        // It rides its eddy and waits for him.
        if (d < YOUNG.near && y.t > 0.25 && !p.dead) {
          go('coil');
          this.say('youngCoil', y.x, y.z, 0.6);
        }
      } else if (y.act === 'run') {
        const w = 0.5 * sin(y.t * 5 + y.x),
          a = atan2(X, Z) + w;
        turn(a, 10);
        to(sin(a) * YOUNG.speed, cos(a) * YOUNG.speed, 9);
        if (d < YOUNG.near && y.t > 0.25 && !p.dead) {
          go('coil');
          this.say('youngCoil', y.x, y.z, 0.6);
        }
      } else if (y.act === 'coil') {
        to(0, 0, 14);
        if (y.t < (YOUNG.coil - 0.12) * this.warn) {
          const a = X + p.vx * 0.2,
            b = Z + p.vz * 0.2,
            l = hypot(a, b) || 1;
          y.dx = a / l;
          y.dz = b / l;
          turn(atan2(a, b), 18);
        }
        if (y.t > YOUNG.coil * this.warn) {
          go('leap');
          y.seat = undefined;
          y.met = false;
          this.say('youngLeap', y.x, y.z, 0.6);
        }
      } else if (y.act === 'leap') {
        y.vx = y.dx * YOUNG.leap;
        y.vz = y.dz * YOUNG.leap;
        if (!y.met && !p.dead && p.up < YOUNG.high && d < 11) {
          y.met = p.blow(y.x, y.z, 'Its young');
          if (y.met) this.say('youngBite', y.x, y.z);
        }
        if (y.t > YOUNG.lasts) go('rest');
      } else {
        to(0, 0, 9);
        if (y.t > YOUNG.rest) go('run');
      }
      y.x += y.vx * dt;
      y.z += y.vz * dt;
      if (y.act !== 'leap')
        for (const q of this.young)
          if (q !== y) {
            const a = y.x - q.x,
              b = y.z - q.z,
              D = hypot(a, b) || 1;
            if (D < 15) {
              y.x += (a / D) * (15 - D) * 0.2;
              y.z += (b / D) * (15 - D) * 0.2;
            }
          }
    }
    this.young = this.young.filter(y => y.hp > 0);
  }
  private leave() {
    const [a, b] = PLACES[this.hunts % PLACES.length];
    this.to = [a * RAGE.x, b * RAGE.z];
    this.from = [0, 0];
    this.say('spiderRear');
  }
  /** It gets away from him, to the edge of what he sees, and tears at its web from there. */
  private rave(dt: number, p: Prey, H: Horde) {
    const f = FITS[this.hunts < FITS.length ? this.hunts : 1 + ((this.hunts - 1) % (FITS.length - 1))],
      beat = RAGE.beat * this.haste;
    if (!this.set) {
      this.set = true;
      this.from = [p.x, p.z];
    }
    if (hypot(this.from[0] - p.x, this.from[1] - p.z) > 190 && !this.strands.length && !H.crests.length)
      this.from = [p.x, p.z];
    this.walk(this.from[0] + this.to[0], this.from[1] + this.to[1], RAGE.speed, dt);
    this.face(p, dt, 8);
    if (
      !this.done &&
      this.t > 1 &&
      this.t < 2 &&
      hypot(this.from[0] + this.to[0] - this.x, this.from[1] + this.to[1] - this.z) > 26
    )
      this.t -= dt * 0.8;
    if (this.done < f.length && this.t > 1 + this.done * beat) {
      const k = f[this.done++];
      if (k === 'ring') {
        H.ridge(this.x, this.z);
        this.say('spiderLand');
      } else {
        const a = atan2(p.x - this.x, p.z - this.z);
        for (const e of k === 'two' ? [0, this.done % 2 ? 0.42 : -0.42] : [0])
          this.strands.push({
            kind: 'rip',
            x: this.x + sin(a) * 20,
            z: this.z + cos(a) * 20,
            yaw: a + e,
            long: RIP.long,
            t: 0,
            met: false,
          });
        this.say('spiderStrand');
      }
    }
    if (this.t > 1 + (f.length - 1) * beat + RIP.shows + RAGE.after) {
      this.go('hide');
      this.say('spiderSink');
    }
  }
  /** Gone. It lies out there and feels for him in its web: a dash tells it where he will stand. */
  private hide(dt: number, p: Prey) {
    this.vx = this.vz = 0;
    if (this.t < HIDE.sinks) return;
    const a = FROM[this.hunts % FROM.length],
      end = HIDE.sinks + HIDE.still[this.hunts % HIDE.still.length] * (this.haste * 0.5 + 0.5);
    this.x = p.x + cos(a) * HIDE.far;
    this.z = p.z + sin(a) * HIDE.far * 0.8;
    this.yaw = atan2(p.x - this.x, p.z - this.z);
    void dt;
    if (this.t > end - HIDE.feels) {
      let q = this.strands.find(q => q.kind === 'feel');
      if (!q) {
        this.strands.push((q = { kind: 'feel', x: 0, z: 0, yaw: 0, long: 0, t: 0, met: false }));
        this.say('spiderFeel');
      }
      q.x = this.x;
      q.z = this.z;
      q.yaw = this.yaw;
      q.long = hypot(p.x - this.x, p.z - this.z);
    }
    if (p.dead || (this.t < end && !(p.dash && this.t > HIDE.sinks + HIDE.wary))) return;
    this.called = !!p.dash;
    this.plan = [...HUNTS[this.hunts < HUNTS.length ? this.hunts : 1 + ((this.hunts - 1) % (HUNTS.length - 1))]];
    this.runs = 0;
    this.strands = this.strands.filter(q => q.kind === 'rip');
    this.go('lunge', this.called ? 0 : -LUNGE.rears);
    this.aim(p);
    this.say('spiderLunge');
  }
  /** Where he will be if he just goes on. */
  private aim(p: Prey) {
    const k = this.called ? 0 : LUNGE.leads,
      X = p.x + p.vx * k - this.x,
      Z = p.z + p.vz * k - this.z,
      l = hypot(X, Z) || 1;
    this.yaw = atan2(X, Z);
    this.from = [this.x, this.z];
    this.to = [this.x + (X / l) * (l + LUNGE.past), this.z + (Z / l) * (l + LUNGE.past)];
  }
  /** Once, straight, and right through him. Missing him costs it dearly. */
  private lunge(dt: number, p: Prey) {
    if (this.t < 0) {
      this.vx = this.vz = 0;
      this.aim(p);
      return;
    }
    const v = this.called ? LUNGE.heard : LUNGE.speed,
      L = hypot(this.to[0] - this.from[0], this.to[1] - this.from[1]);
    this.vx = sin(this.yaw) * v;
    this.vz = cos(this.yaw) * v;
    this.x += this.vx * dt;
    this.z += this.vz * dt;
    if (!this.met && !p.dead && hypot(p.x - this.x, p.z - this.z) < LUNGE.r)
      this.met = p.blow(this.x, this.z, 'Its lunge');
    if (this.t * v < L) return;
    const hit = this.met;
    if (!hit && this.plan.length) {
      this.prowl();
      return;
    }
    this.hunts++;
    this.round++;
    this.breath = hit ? LUNGE.bit : LUNGE.caught;
    this.go('reel');
    if (hit) return;
    this.say('spiderTorn');
    for (const e of [0.5, 1.7, 2.7])
      this.strands.push({
        kind: 'snare',
        x: this.x - sin(this.yaw + e) * 130,
        z: this.z - cos(this.yaw + e) * 130,
        yaw: this.yaw + e,
        long: 260,
        t: 0,
        met: false,
      });
  }
  /** Round him, half in the dark, nearer and shorter each time. */
  private prowl(short = 1) {
    const n = min(this.runs++, STALK.r.length - 1);
    this.side = -this.side;
    this.spell = STALK.lasts[n] * (0.6 + 0.4 * this.haste) * short;
    this.go('stalk');
    this.say('spiderProwl');
  }
  private stalk(dt: number, p: Prey) {
    const n = min(this.runs - 1, STALK.r.length - 1),
      R = STALK.r[n],
      a = atan2(this.z - p.z, this.x - p.x) + ((this.side * STALK.goes) / R) * 0.22,
      d = hypot(p.x - this.x, p.z - this.z);
    this.walk(
      p.x + cos(a) * R,
      p.z + sin(a) * R * (sin(a) > 0 ? 0.7 : 0.88),
      STALK.goes * (d > R * 1.5 ? 1.25 : 1),
      dt,
    );
    this.face(p, dt, 12);
    if (p.dead) return;
    // He loses his nerve and dashes: it has been waiting for that.
    if (p.dash && this.t > STALK.wary) {
      this.called = true;
      this.go('lunge', -STALK.late);
      this.aim(p);
      this.say('spiderLunge');
      return;
    }
    if (this.t < this.spell || d > R * 1.3) return;
    const next = this.plan.shift();
    if (next === 'feint') {
      this.face(p, 1, 99);
      this.from = [this.x, this.z];
      this.to = [this.x + sin(this.yaw) * FEINT.far, this.z + cos(this.yaw) * FEINT.far];
      this.go('feint');
      this.say('spiderFeint');
      return;
    }
    this.called = false;
    this.go('lunge', -STALK.rears * this.warn);
    this.aim(p);
    this.say('spiderLunge');
  }
  /** It springs and stops dead. Its blades never burn. */
  private feint(dt: number) {
    const k = min(1, this.t / FEINT.out),
      q = 1 - (1 - k) ** 2,
      x = this.from[0] + (this.to[0] - this.from[0]) * q,
      z = this.from[1] + (this.to[1] - this.from[1]) * q;
    this.vx = (x - this.x) / dt;
    this.vz = (z - this.z) / dt;
    this.x = x;
    this.z = z;
    if (this.t > FEINT.out + FEINT.holds) this.prowl(0.55);
  }
  climb() {
    this.played = true;
    this.go('play');
    this.beats = -DANCE.climbs;
    this.dances++;
    this.say('spiderClimb');
  }
  /** The music leads; without any it counts for itself. */
  private count(dt: number) {
    let b = this.beats + dt / DANCE.beat;
    if (this.tune !== null) {
      const e = ((((this.tune - b) % 1) + 2.5) % 1) - 0.5;
      b += max((-dt / DANCE.beat) * 0.8, min(dt / DANCE.beat, e * min(1, dt * 8)));
    }
    this.beats = b;
  }
  pool: Pool | null = null;
  /** Seconds since the whirlpool lost its hold. */
  private loose = 0;
  /** What is left of it, 0..1, for the eye. */
  get still() {
    return min(1, this.loose / 1.1);
  }
  /** He has seen how the whirlpool comes to be. */
  known = false;
  /** From when it goes quiet until the whirlpool burns. */
  get dawns() {
    return this.act === 'root' || (this.act === 'whirl' && this.beats < POOL.lit);
  }
  get roots() {
    return ROOT[+this.known];
  }
  /** It lets nothing through while it digs itself in. */
  get shut() {
    return this.act === 'root';
  }
  /** How far the web has run round her: slowly at first, then faster and faster. */
  get wound() {
    const r = this.roots,
      b = this.act === 'whirl' ? r.ends + this.beats - POOL.torn : this.beats;
    return b > r.ends + 2 ? 0 : 0.001 + max(0, (b - r.others) / (r.ends + 2 - r.others)) ** 1.5;
  }
  private digs(dt: number, p: Prey) {
    const r = this.roots;
    if (!this.set) {
      this.set = true;
      this.pool = null;
      this.loose = 0;
      this.holes = [];
      this.beats = this.tune ?? 0;
      this.say('hushed');
      this.say('spiderShut', this.x, this.z, 0.6);
    }
    const was = this.beats;
    this.count(dt);
    const b = this.beats,
      at = (t: number) => was < t && b >= t,
      X = this.x - p.x,
      Z = this.z - p.z,
      d = hypot(X, Z) || 1;
    // Slowly to where it will stand: so far from him that he is on its near ring.
    if (b < r.rises) this.walk(p.x + (X / d) * POOL.near, p.z + (Z / d) * POOL.near * 0.9, 70, dt);
    else this.walk(this.x, this.z, 0, dt);
    if (b < r.slams) this.face(p, dt, 3);
    if (at(r.rises)) this.say('spiderRear');
    if (at(r.slams)) {
      this.pool = new Pool(this.x, this.z, atan2(-X, -Z));
      this.say('spiderStomp');
      this.say('spiderGrip');
    }
    this.pool?.unfold((b - r.opens) / (r.others - r.opens + 0.3), (b - r.others) / (r.ends - r.others));
    if (at(r.opens)) this.say('spiderHeave', this.x, this.z, 0.8);
    for (let n = 1; n < 8; n++)
      if (at(r.others + (n - 1) * 0.1 * (r.ends - r.others) + 0.1))
        this.say('spiderGrip', this.x, this.z, 0.25 + 0.05 * n);
    // Until it opens, the place goes where he goes.
    if (b < r.opens) this.pool?.under(p.x, p.z, POOL.torn);
    if (b >= r.ends && this.pool) {
      this.pool.open = [];
      this.go('whirl');
      this.beats = POOL.torn;
    }
  }
  /** It stands low in the middle and stabs, until this form is over. */
  private whirl(dt: number, p: Prey) {
    if (!this.set) {
      this.set = true;
      this.pool ??= new Pool(this.x, this.z, atan2(p.x - this.x, p.z - this.z));
      this.beats = POOL.torn;
      this.loose = 0;
    }
    const s = this.pool!,
      was = this.beats;
    this.count(dt);
    const b = this.beats,
      had = s.aims[0],
      to: [number, number] = had ? s.at(had.i, had.b) : [p.x, p.z],
      X = to[0] - s.x,
      Z = to[1] - s.z,
      d = hypot(X, Z) || 1,
      // It leans to where it wants to strike, heavy and low.
      q = had ? max(6, d - STAB.reach) : 8;
    this.walk(s.x + (X / d) * q, s.z + (Z / d) * q, b < 0 ? 150 : 85, dt);
    this.face({ x: to[0], z: to[1] }, dt, had ? 7 : 2.2);
    if (was < POOL.lit && b >= POOL.lit) {
      this.known = true;
      this.say('spiderTears');
      this.say('spiderStomp');
    }
    const now = s.step(b, p.x, p.z, this.share);
    if (now.lifts) this.say('spiderLift', this.x, this.z, 0.7);
    for (const a of s.aims) {
      const t = (a.b - b) * POOL.beat;
      let l = this.stabs.find(l => l.seat === a.i && l.t < 0);
      if (!l) {
        l = { leg: this.done++ % 2 ? 4 : 0, x: this.x, z: this.z, t: 0, lead: 0, met: false, seat: a.i };
        this.stabs.push(l);
      }
      [l.x, l.z] = s.at(a.i, a.b);
      // step() carries it on; here it is set to the beat.
      l.t = -max(t, 0) - dt;
    }
    if (s.due('turns', was, b)) this.say('spiderStomp');
    if (s.due('rings', was, b)) this.say('spiderStomp', this.x, this.z, 0.55);
    if (s.due('young', was, b)) this.hatch(p, b);
    for (const y of this.young) {
      if (y.seat === undefined) continue;
      [y.x, y.z] = s.at(y.seat, b);
      y.vx = y.vz = 0;
      y.yaw = atan2(p.x - y.x, p.z - y.z);
      if (s.wide(y.seat, b) < 8) this.slay(y, 99);
    }
    const h = p.dead ? 0 : s.hurts(p.x, p.z, b);
    if (h && p.up < h) p.blow(p.x, p.z, h > POOL.low ? 'The ring' : 'The burning floor');
  }
  /** One of her young climbs out on the eddy that comes nearest to him next. */
  private hatch(p: Prey, b: number) {
    const s = this.pool!,
      mine = s.on(p.x, p.z, b);
    if (this.young.length > 2) return;
    let best = 1e9,
      seat = -1;
    for (let i = 0; i < s.eddies.length; i++) {
      if (i === mine || s.wide(i, b + 1) < 15 || s.aims.some(a => a.i === i) || this.young.some(y => y.seat === i))
        continue;
      const [x, z] = s.at(i, b + 2),
        d = hypot(p.x - x, p.z - z);
      if (d < best) [best, seat] = [d, i];
    }
    if (seat < 0) return;
    const [x, z] = s.at(seat, b);
    this.young.push({
      x,
      z,
      vx: 0,
      vz: 0,
      yaw: 0,
      hp: CRAWL.hp,
      act: 'rise',
      t: 0,
      flash: 0,
      dx: 0,
      dz: 0,
      met: false,
      seat,
    });
    this.say('youngRise', x, z, 0.6);
  }
  /** It hangs over the far edge of what he sees and plucks. The music leads; without any it counts for itself. */
  private play(dt: number, p: Prey) {
    if (!this.set) {
      this.set = true;
      this.harp = [p.x, p.z];
      this.from = [this.x, this.z];
    }
    const was = this.beats;
    this.count(dt);
    const b = this.beats;
    const k = min(1, this.t / 0.9),
      q = k * k * (3 - 2 * k),
      x = p.x + (this.harp[0] - p.x) * 0.5,
      z = p.z + (this.harp[1] - p.z) * 0.5 - DANCE.far;
    if (k < 1) {
      this.x = this.from[0] + (x - this.from[0]) * q;
      this.z = this.from[1] + (z - this.from[1]) * q;
    } else {
      const g = min(1, dt * 2.5);
      this.x += (x - this.x) * g;
      this.z += (z - this.z) * g;
    }
    this.vx = this.vz = 0;
    this.face(p, dt, 6);
    for (const [at, , n] of SCORE) {
      if (was < at - lead(at) && b >= at - lead(at)) this.say('harpTighten', p.x, p.z, 0.5 + 0.25 * n.length);
      if (was < at && b >= at) {
        this.say('harpSnap', p.x, p.z, 0.6 + 0.2 * n.length);
        this.met = false;
      }
    }
    for (const [at, n] of CRAWL.calls) {
      if (was < at && b >= at) {
        this.cried = 0;
        this.say('spiderCall');
      }
      for (let i = 0; i < n; i++) {
        const c = at + CRAWL.after + i * CRAWL.apart;
        if (was < c && b >= c && this.young.length < CRAWL.most) this.send(p, i, n, at);
      }
    }
    this.cried += dt;
    if (Math.floor(was) !== Math.floor(b)) for (const y of this.young) if (y.act === 'run') y.on = this.perch(p, y);
    if (!this.met && !p.dead && p.up < DANCE.high && this.snaps(p.x, p.z))
      this.met = p.blow(p.x, p.z, 'A strand it plays');
    if (b > SCORE[SCORE.length - 1][0] + 1.5) {
      this.from = [this.x, this.z];
      this.breath = DANCE.open;
      // What is left of her young hangs on her strands, and is torn with them.
      for (const y of this.young) this.slay(y, 99);
      this.go('reel');
      this.fell = true;
      this.say('spiderTorn');
    }
  }
  /** A place so far from him that will lie still for the next beats, as near as possible to where it is. */
  private perch(p: Prey, y: { x: number; z: number }, r = max(0, hypot(p.x - y.x, p.z - y.z) - CRAWL.step)) {
    const a = atan2(y.x - p.x, y.z - p.z);
    let best = 1e9,
      to: [number, number] = [y.x, y.z];
    for (let i = -6; i <= 6; i++)
      for (const q of [0, 14, -14]) {
        const x = p.x + sin(a + i * 0.13) * (r + q),
          z = p.z + cos(a + i * 0.13) * (r + q),
          v = Math.abs(i) * 4 + Math.abs(q) * 0.4 + (this.snaps(x, z, 2.2) ? 200 : 0);
        if (v < best) {
          best = v;
          to = [x, z];
        }
      }
    return to;
  }
  /** Seconds since she screamed for them. */
  cried = 99;
  /** Where they have torn her web open. t: seconds since. */
  rifts: { x: number; z: number; t: number }[] = [];
  private send(p: Prey, i: number, n: number, at: number) {
    // All round him, only not where she hangs herself.
    const a = (at % 2 ? 1 : -1) * (((i + 0.5) / n) * 2 - 1) * 2.5,
      [x, z] = this.perch(p, { x: p.x + sin(a) * 9, z: p.z + cos(a) * 9 }, CRAWL.from);
    this.young.push({
      x,
      z,
      vx: 0,
      vz: 0,
      yaw: a + Math.PI,
      hp: CRAWL.hp,
      act: 'rise',
      t: 0,
      flash: 0,
      dx: 0,
      dz: 0,
      met: false,
      on: [x, z],
    });
    this.rifts.push({ x, z, t: 0 });
    this.say('youngRise', x, z, 0.6);
  }
  /** It has fallen out of its web. */
  fell = false;
  /** Which of the three notes a place belongs to, for the first strands or for those across, and how far it is from that strand. */
  note(x: number, z: number, way: 0 | 1): [number, number] {
    const a = DANCE.way + (way * Math.PI) / 2,
      s = ((x - this.harp[0]) * cos(a) - (z - this.harp[1]) * sin(a)) / DANCE.wide,
      i = Math.round(s);
    return [((i % 3) + 3) % 3, (s - i) * DANCE.wide];
  }
  /** How tight each note is, 0..1, and how hard it strikes: the first three, then those across. 1 in the second place hurts. ahead: seconds from now. */
  get keys(): [number, number][] {
    const o: [number, number][] = Array.from({ length: 6 }, () => [0, 0]);
    if (this.act !== 'play') return o;
    for (const [at, way, n] of SCORE) {
      const u = at - this.beats;
      const long = lead(at);
      if (u > long || u < -0.9) continue;
      for (const k of n) {
        const q = o[way * 3 + k];
        if (u > 0) q[0] = max(q[0], 1 - u / long);
        else {
          const t = -u * DANCE.beat;
          q[1] = max(q[1], t < DANCE.hurts ? 1 : 0.3 * max(0, 1 - (t - DANCE.hurts) / 0.16));
        }
      }
    }
    return o;
  }
  /** A strand strikes here within so many beats, or right now. */
  snaps(x: number, z: number, within = 0) {
    if (this.act !== 'play') return false;
    const N = [this.note(x, z, 0), this.note(x, z, 1)];
    return SCORE.some(([at, way, n]) => {
      const u = at - this.beats;
      return (
        u <= within &&
        -u * DANCE.beat < DANCE.hurts &&
        n.includes(N[way][0]) &&
        (Math.abs(N[way][1]) < DANCE.half ||
          /* between two that burn there is light too */ n.includes((N[way][0] + Math.sign(N[way][1]) + 3) % 3))
      );
    });
  }
  private rip(dt: number, p: Prey) {
    for (const q of this.strands) {
      const was = q.t;
      q.t += dt;
      if (q.kind !== 'rip') continue;
      if (was < RIP.shows && q.t >= RIP.shows) this.say('spiderRip', q.x + sin(q.yaw) * 150, q.z + cos(q.yaw) * 150);
      if (torn(q) < 1 || q.met || p.dead || p.up > RIP.high) continue;
      const X = p.x - q.x,
        Z = p.z - q.z,
        u = X * sin(q.yaw) + Z * cos(q.yaw);
      if (u > 0 && u < q.long && Math.abs(X * cos(q.yaw) - Z * sin(q.yaw)) < RIP.r)
        q.met = p.blow(p.x, p.z, 'A strand of its web');
    }
    this.strands = this.strands.filter(q =>
      q.kind === 'rip'
        ? q.t < RIP.shows + RIP.hurts + RIP.fades
        : q.kind === 'feel'
          ? this.act === 'hide'
          : this.act === 'reel',
    );
  }
  /** Time takes it back the way it came. Then it stands there as something else. */
  private change(dt: number) {
    this.vx = this.vz = 0;
    const t = this.t,
      c = this.shift,
      past = (at: number) => t >= at && t - dt < at;
    if (t < c.back) {
      const q = this.path[this.drawn];
      if (q) [this.x, this.z, this.yaw] = q;
      for (const i of GATHER)
        if (!this.phase && this.drawn >= i) {
          if (i > this.gathered) {
            this.gathered = i;
            this.say('spiderGather');
          }
        }
    }
    if (c.snaps.length && past(c.back)) this.say('spiderLock');
    for (const at of c.snaps) if (past(at)) this.say('spiderSnap');
    if (t > c.blow && !this.done) {
      this.done = 1;
      this.phase++;
      this.line = this.next = 0;
      this.round = 1;
      this.path = [];
      this.gathered = 0;
      this.say('spiderForm');
      if (c.snaps.length) this.say('spiderRage');
    }
    if (this.done) this.hp = this.full * min(1, max(0.02, (t - c.blow) / 1.1));
    if (t > c.lasts) {
      this.hp = this.full;
      this.go('watch');
      this.rest = 0.5;
    }
  }
  /** It falls into the waves. A ripple runs to him, stands still, and it comes up out of it. */
  private dive(dt: number, p: Prey, H: Horde) {
    if (this.act === 'sink') {
      this.vx = this.vz = 0;
      if (this.t > DIVE.sinks) {
        this.to = [this.x, this.z];
        this.go('rise', -DIVE.swims);
        this.say('spiderSwim');
      }
      return;
    }
    if (this.t < -DIVE.set * this.warn) {
      const X = p.x + p.vx * 0.22 - this.x,
        Z = p.z + p.vz * 0.22 - this.z,
        d = hypot(X, Z) || 1,
        v = min(DIVE.speed, d * 9);
      this.x += (X / d) * v * dt;
      this.z += (Z / d) * v * dt;
      this.face(p, dt);
      return;
    }
    if (this.t < 0) return;
    if (!this.done) {
      this.done = 1;
      this.say('spiderRise');
    }
    if (this.t < DIVE.hurts && !this.met && !p.dead && hypot(p.x - this.x, p.z - this.z) < DIVE.r)
      this.met = p.blow(this.x, this.z, 'Its rising');
    if (this.t > DIVE.lands) {
      H.ridge(this.x, this.z);
      this.ridge = H.crests[H.crests.length - 1];
      this.ridge.quiet = TURN.quiet;
      this.say('spiderLand');
      this.go('turn');
      this.echo = 0;
    }
  }
  /** The ridge runs out, stands, and comes home. While it holds time its back is open. */
  private turn(dt: number, p: Prey) {
    const c = this.ridge!;
    this.vx = this.vz = 0;
    this.face(p, dt, 3);
    if (!c.back) {
      if (c.d > TURN.far && !c.still) {
        c.still = true;
        this.echo = 0;
        this.say('spiderTurn');
      }
      if (c.still && (this.echo += dt) > TURN.holds) {
        c.still = false;
        c.back = true;
        c.hit = false;
        if (this.round)
          [...this.holes].reverse().forEach((h, i) => {
            h.again = false;
            h.t = -i * TURN.every;
            h.met = false;
          });
      }
      return;
    }
    this.home();
  }
  /** The ridge is home again. In the last form it has run on meanwhile. */
  private home() {
    const c = this.ridge;
    if (!c || !c.back || c.d >= 14) return false;
    c.d = -1;
    this.ridge = null;
    this.round++;
    if (this.act === 'turn') {
      this.go('watch');
      this.rest = 0.9;
    }
    return true;
  }
}
/** 1: this strand tears and hurts. Under it: how far it has come to that, or how much of it is left. */
export const torn = (q: Strand) =>
  q.t < RIP.shows
    ? (0.6 * q.t) / RIP.shows
    : q.t < RIP.shows + RIP.hurts
      ? 1
      : max(0, 0.9 * (1 - (q.t - RIP.shows - RIP.hurts) / RIP.fades));
/** 0 it lies still, up to 1: it hurts, and back. */
export const spike = (h: Hole) => {
  if (h.t === null || h.t < 0) return 0;
  const t = h.t;
  return t < HOLE.comes
    ? 0.32 * min(1, (t / HOLE.comes) * 1.6)
    : t < HOLE.comes + HOLE.hurts
      ? 1
      : max(0, 0.9 * (1 - (t - HOLE.comes - HOLE.hurts) / HOLE.goes));
};

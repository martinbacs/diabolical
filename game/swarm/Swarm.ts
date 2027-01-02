// Under the cloth, as a World: seen from above, he runs in every direction. Moves him and the camera, and draws; the rules of the horde are in Horde.ts, the cloth in Cloth.ts.
import { POOL } from './boss/pool';
import { Arsenal, type Field, type Thing } from '../Arsenal';
import { FINDS, loosen, NUKE, ripen, seek, type Shot as Pulse } from '../weapons';
import { bombLook, blaze, blazeLights, drawKit, glow, kitLights } from '../player/shots';
import type { World } from '../../engine/core/Stage';
import type { Look } from '../../engine/renderer/settings';
import type { Frame, Light, Piece, Sky } from '../../engine/renderer/Renderer';
import { MOST_IMPS, type Stir } from '../../engine/renderer/Fabric';
import { CROSS, doubles, leaves, sinks, storm, sways } from './Crossing';
import { Slow, last, type Last } from './slow';
import { ROUNDS } from '../player/sheet';
import { DAWN, END, Gaze, SHOW, SLOWLY, lasts } from './Gaze';
import { Camera, T as TAN, type V3 } from '../colossus/space';
import { LEVELS, clamp, ease, type Event, type Level } from '../combat';
import { MENDS, mend } from '../life';
import { Halt } from '../halt';
import { FAIR, type Cheats } from '../admin/cheats';
import { colours } from '../Encounter';
import { lin } from '../levels/themes';
import { Marks } from '../Marks';
import { Hero, SHOULDER, type Keys } from '../player/Hero';
import { Limbs } from '../player/Limbs';
import { Spurt, chunk, drop, type Chunk } from '../Remains';
import {
  CHARGE,
  CLEAVE,
  FLOOD,
  Horde,
  spent,
  KINDS,
  SIZES,
  GRIP,
  RUSH,
  REAP,
  BURROW,
  HEAVE,
  SPEW,
  PACK,
  bare,
  PARTS,
  PULL,
  type Spire,
  type Foe,
  type Kind,
  type Prey,
} from './Horde';
import { CELL, Cloth, NX, NZ, type Ripple } from './Cloth';
import { DANCE, LUNGE, RIP, torn, DIVE, PHASES, Spider } from './boss/Spider';
import { Hull, rods } from './boss/hull';
import { Body, FILES } from './boss/body';
import { BIRTH } from './boss/birth';
import { FALL, Fall } from './boss/fall';
export const NAME = 'The Weaver of Hours',
  SKIES: Sky[] = ['unseen', 'cloth'];
const { sin, cos, abs, min, max, hypot, atan2, PI, floor } = Math;
/** How he moves up here, units a second. gain: how quickly he is at full speed; stop: how quickly he stands. Both a few steps: what he asks for happens now. */
/** Shift held in the air: so much faster, how quickly it comes and goes, and the share of his breath it takes, a second. Less than a jump from a sprint, and for who sees too late that he falls short. */
export const SURGE = { speed: 30, in: 7, out: 5, costs: 0.85 };
export const PACE = { run: 116, sprint: 172, gain: 1900, stop: 2300, turn: 3000, dash: 1.32 };
/** The act's own colour of danger. */
export const DANGER = '#ff2458';
const BLACK = [0, 0, 0] as [number, number, number];
/** From the last wave to the last picture. */
export const FINALE = 6.4;
/** Where the spider's checkpoint is, how long it takes to come, the first time and after a death, and how much one sees. */
export const LAIR = PARTS.length,
  COMES = [5.6, 1.5],
  SIGHT = { fight: 172, show: 196, near: 112 };
/** A horde makes the same sound many times at once. Seconds before it may be heard again. */
const EVERY: Record<string, number> = {
  hit: 0.05,
  enemyDie: 0.055,
  tear: 0.07,
  coil: 0.12,
  leap: 0.09,
  stiltDraw: 0.1,
  stiltSpit: 0.06,
  stiltWake: 0.1,
  stone: 0.08,
};
const ARRIVE = 0.7,
  TARGET = 9;
// How much one sees: 108 shows him as large as in act 1. From above it is easier to dodge, so this act may be seen from farther away than the others.
/** The two angles he can be seen from: how far the camera looks down, in radians. */
export const ANGLES = {
  low: 0.95,
  high: 1.24,
};
/** What the field does in the flood, and when there is nobody: tide, something beneath, storm, flood. */
const ALL = [0, 0, 0.25, 1],
  STILL = [0, 0, 0, 0];
/** Half of something slain: thrown, falling, lying, sunk. x is counted from where it stood, towards the right of the picture; z moves with it. */
interface Half {
  c: Chunk;
  kind: Kind;
  x: number;
  z: number;
  vz: number;
  /** 1 its upper half with the head, 2 what it stood on. */
  side: 1 | 2;
  /** Which way it looked, how it stood in its step, and what its kind needs to be drawn. */
  way: number;
  run: number;
  own: number;
  big: number;
  /** Seconds it lies before the field takes it. */
  lies: number;
}
/** How tall each is drawn, in its own units: the same numbers as tall() in imp.glsl. */
const TALL: Record<Kind, number> = {
  gnaw: 22,
  stilt: 42,
  ram: 30,
  knot: 44,
  cow: 60,
  king: 60,
  shade: 30,
  reaper: 78,
  hunter: 42,
  spitter: 42,
};
/** At most so many halves at once: they die by the hundred. Beyond that the floor takes the oldest at once. And so many spurts of small ones. */
const HALVES = 130,
  GOUTS = 12,
  GROUND = () => 0;
/** What lies on the floor in this act is taken back by it: after so many seconds, a small one sooner, it falls apart into points of the field within `melts`, flat on the ground, and is field again. */
export const TAKEN = { small: 0.8, big: 1.3, melts: 1 };
/** What is left of a body that was not slain but dissolves: its points of light flying apart. */
interface Husk {
  kind: Kind;
  x: number;
  z: number;
  vx: number;
  vz: number;
  t: number;
  life: number;
  run: number;
}
const small = (k: Kind) => k === 'gnaw' || k === 'shade';
const CODE: Record<Kind, number> = {
  gnaw: 0,
  stilt: 1,
  ram: 2,
  knot: 7,
  cow: 8,
  king: 8,
  shade: 9,
  reaper: 10,
  hunter: 14,
  spitter: 15,
};
/** How much the field dances to the music. 0 not at all, 1 as it was made, 2 twice as much. */
export const DANCING = 1;
/** What the field becomes in the last flood: every eye in it opens. */
/** How wide and how hard what happens pushes the field away. */
const SHOVE: Record<string, [number, number]> = {
  ramDie: [70, 260],
  ramCrash: [55, 200],
  ramWake: [45, 130],
  stiltWake: [28, 90],
  knotWake: [45, 130],
  knotDie: [95, 300],
  tear: [18, 80],
  nukeLand: [190, 340],
  hurt: [50, 190],
  spiderStab: [30, 170],
  spiderSpike: [26, 150],
  spiderLand: [95, 300],
  spiderRise: [70, 260],
  spiderStomp: [60, 220],
  spiderGone: [170, 340],
  spiderLock: [90, -160],
  spiderLunge: [120, 380],
  spiderRip: [60, 200],
  spiderGather: [60, -190],
  spiderSnap: [70, 240],
  spiderForm: [230, 400],
};
interface Mote {
  x: number;
  z: number;
  y: number;
  vx: number;
  vz: number;
  vy: number;
  t: number;
  life: number;
  size: number;
}
export class Swarm implements World {
  time = 0;
  /** 1..0: the white he comes through from act 2. Over before the first of them can reach him. */
  white = 0;
  /** 0..1: it is gone, and everything holds its breath. */
  private hush = 0;
  pointer: [number, number] | null = null;
  onHit: (x: number, y: number, cold?: 1 | 2 | 3 | 4) => void = () => {};
  readonly places = ['hide'];
  readonly meshes = FILES;
  readonly skies = SKIES;
  hero = new Hero();
  readonly kit: Arsenal;
  private field: Field;
  private halt = new Halt();
  health: number;
  deaths = 0;
  seconds = 0;
  heard: Event[] = [];
  still = false;
  cheats: Cheats = FAIR;
  spider: Spider | null = null;
  readonly body = new Body();
  private coming = 0;
  private comes = COMES[0];
  readonly horde: Horde;
  readonly cloth: Cloth;
  /** Tests only: leaves the cloth alone, which no rule needs. */
  blind = false;
  /** Where he stands. */
  x = 0;
  z = 0;
  private vx = 0;
  private vz = 0;
  private way: [number, number] = [1, 0];
  private dashed: [number, number] | null = null;
  /** What he fired, on the plane: y is z. */
  shots: Pulse[] = [];
  since = 0;
  /** Seconds since the last wave ended. */
  ending = 0;
  checkpoint = 0;
  readonly camera = new Camera();
  private eye: [number, number] = [0, 0];
  private half = 96;
  private pitch = ANGLES.low;
  /** Seen more from straight above. */
  steep = false;
  private lacks = 0;
  /** The field: see Field. */
  private mood = [0, 0, 0, 0];
  private lull = 0.6;
  private tide = 0;
  private mid: [number, number] = [0, 0];
  private ring = [0, 0, 9, 0];
  private blow3 = [0, 0, -1];
  private glow = 1;
  /** Where he went: x, z, when, how hard. */
  private trod: number[][] = [];
  private husks: Husk[] = [];
  private halves: Half[] = [];
  /** Blood of the big ones, each from where it stood. */
  private gouts: { s: Spurt; x: number; z: number }[] = [];
  private foeLimbs = new Limbs();
  private rushed = 0;
  private wait = 0;
  private dark = 0;
  private hurt = 0;
  private jolt = 0;
  private kick: [number, number] = [0, 0];
  /** For the boss: put them in anew each step. */
  waves: Ripple[] = [];
  private storm = 0;
  /** How far hell shines through the floor: more with every part. The boss may turn it all the way up. */
  hell = 0.3;
  private limbs = new Limbs();
  private none = new Limbs();
  private marks = new Marks(256);
  private motes: Mote[] = [];
  /** What moves the field and is over in a moment. Only for the eye. */
  private stirs: (Stir & { t: number })[] = [];
  /** Not before then does a falling body stop the picture again. */
  private thud = 0;
  /** The hole he fell into, and for how long. */
  private fell: { s: Spire; t: number } | null = null;
  /** Seconds he has stood in its mouth. */
  private edge = 0;
  /** How far he has sped up in this jump, 0..1. */
  private surge = 0;
  /** He has seen her tear the floor: the next time it goes quickly. */
  private rooted = false;
  /** Where he last stood out of reach of them all. */
  private safe: [number, number] = [0, 0];
  private imps = new Float32Array(MOST_IMPS * 12);
  private prey: Prey;
  private was = { ground: true, stride: 0, dash: false, winded: false };
  private quiet: Record<string, number> = {};
  private rnd = 7;
  constructor(
    readonly level: Level = 'normal',
    seed = 1,
    checkpoint = 0,
  ) {
    this.health = this.max;
    const h = this.hero,
      me = this;
    this.horde = new Horde(level, seed);
    this.cloth = new Cloth(0, 0);
    this.kit = new Arsenal(h, seed);
    this.field = {
      hero: h,
      get events() {
        return me.horde.events;
      },
      floor: (_x, y) => y - 3,
      get drops() {
        return !me.ending && !me.spider;
      },
      rain: true,
      get live() {
        return !me.ending && me.since > ARRIVE;
      },
      blast: (x, y, r, harm) => {
        me.horde.blast(x, y, r, harm);
        me.spider?.blast(x, y, r, harm);
      },
      nuke: () => {
        me.jolt = 7;
        me.spider?.nuke();
        me.horde.nuke();
        me.horde.blast(me.x, me.z, NUKE.speed, NUKE.small);
      },
    };
    this.prey = {
      get x() {
        return me.x;
      },
      get z() {
        return me.z;
      },
      get vx() {
        return me.vx;
      },
      get vz() {
        return me.vz;
      },
      get up() {
        return h.y;
      },
      get dash() {
        return h.state === 'dash' || h.state === 'slide';
      },
      get dead() {
        return me.dying;
      },
      get shots() {
        return me.shots;
      },
      blow: (x, z, what) => me.blow(x, z, what),
    };
    h.floor = () => 0;
    h.bounds = [-1e9, 1e9];
    this.restart(checkpoint, checkpoint === 0);
  }
  get max() {
    return LEVELS[this.level].lives;
  }
  get dying() {
    return this.hero.state === 'dead';
  }
  get boss() {
    const s = this.spider;
    return s && s.act !== 'come' ? { name: NAME, phase: PHASES[s.phase].name, share: s.share, index: s.phase } : null;
  }
  /** What the flood asks of him, in words, until he has done it. Without it nobody could know. */
  get call() {
    const H = this.horde;
    return H.flood < FLOOD.swells + 0.6 || H.done || this.spider || this.dying || this.kit.bomb !== null
      ? null
      : this.kit.nukes > 0
        ? 'Too many. Press G to set off your nuke'
        : 'Too many. Run to the nuke and take it';
  }
  /** For testing, for now: how far the hunt has come. */
  get progress() {
    const H = this.horde;
    if (this.spider || this.ending || H.done) return null;
    return H.flood >= 0
      ? { name: 'The last flood', phase: 'only a nuke ends it', share: 1 }
      : { name: `Part ${H.part + 1} of ${H.parts.length}`, phase: H.now.name, share: Math.round(H.heat * 200) / 200 };
  }
  get finished() {
    return this.ending > FINALE;
  }
  get grand() {
    return this.ending > 0;
  }
  get ear() {
    return this.x;
  }
  /** It has begun in earnest: the other music. */
  get loud() {
    return (this.horde.part > 0 || this.horde.clock > 10) && !this.ending;
  }
  private restart(n: number, first = false) {
    this.checkpoint = n;
    if (n < LAIR) this.blow3 = [0, 0, -1];
    this.horde.begin(min(n, PARTS.length - 1));
    this.flooded = false;
    this.gaze.close();
    this.opened = !first;
    // The very first time the field is empty, and the eye takes its time. The first of them climb up as it shuts.
    if (!n && first) this.horde.clock = 1.4 - DAWN.quiet - SLOWLY - lasts(this.horde.now.shows);
    this.spider = null;
    this.ending = 0;
    this.waves = [];
    const h = this.hero;
    if (!first) [this.x, this.z] = this.safe;
    this.fell = null;
    this.stirs = [];
    h.rise(0, 0);
    h.grounded = true;
    h.shots = [];
    this.shots = [];
    this.vx = this.vz = 0;
    this.health = this.max;
    this.since = 0;
    this.eye = [this.x, this.z];
    this.half = first ? 74 : (PARTS[n]?.sees ?? SIGHT.fight);
    this.dark = 1;
    this.motes = [];
    this.husks = [];
    this.halves = [];
    this.gouts = [];
    this.storm = 0;
    if (n >= LAIR) {
      this.horde.done = true;
      this.summon(this.deaths ? COMES[1] : COMES[0], min(n - LAIR, PHASES.length - 1));
      if (!this.kit.drops.length && !this.hero.weapons[1])
        this.kit.leave(FINDS[Math.floor(this.chance() * FINDS.length)], this.x - 34, this.z + 6);
    } else this.supply();
    this.look();
  }
  /** What the waves of the horde do to the field. Each part has its own, they grow with it, and each begins with a ring that runs out from him. */
  /** What the field is now and what it was before: which theme, from where, seconds since. */
  themes: [number[], number[]] = [
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ];
  /** How hard hooves shake the ground. */
  beat = 0;
  /** The eye that sends them. */
  gaze = new Gaze();
  /** What bends the picture: where, seconds since, how hard. */
  private shocks: {
    x: number;
    z: number;
    t: number;
    push: number;
  }[] = [];
  /** The blow that ends her, held: time almost stands still. */
  private slow: Slow | null = null;
  get slowed() {
    return !!this.slow?.on;
  }
  /** Her coming, on its own clock, or nothing if it is another way. */
  private get cross() {
    return this.spider?.act === 'come' && this.spider.birth !== null ? this.coming : -1;
  }
  /** She tears her way out through the eye. Off, she comes out of the waves, as she did before. */
  erupts = true;
  /** Nothing has happened here yet, or it is only just coming up. */
  private get empty() {
    return !this.opened || this.gaze.dawns > 0;
  }
  /** It has come to the first part, and to the flood. */
  private opened = false;
  private flooded = false;
  private wake(shows: number[], rage: number, slowly = false) {
    this.opened = true;
    this.gaze.open(this.x, this.z, shows, rage, slowly);
    if (!slowly) this.jolt = max(this.jolt, 3 + 5 * rage);
  }
  private stare(dt: number) {
    this.shocks = this.shocks.filter(q => (q.t += dt) < 0.9);
    const g = this.gaze;
    if (this.spider?.act === 'come' && this.spider.birth !== null)
      g.end(this.coming, this.spider.x, this.spider.z, this.spider.torn, this.body.grips);
    else if (this.spider || this.ending) g.close();
    else if (this.horde.still >= 0 && this.erupts) g.hit(this.x, this.z);
    g.step(dt, this.x, this.z, Math.exp(-((this.bar * 4) % 1) * 5));
    for (const e of g.events) {
      this.say(e.kind, e.level);
      if (e.kind === 'eyeCrack') this.jolt = max(this.jolt, 2.5);
    }
    if (g.dawns && !this.still) this.jolt = max(this.jolt, 0.9 * g.dawns * (1 - g.dawns) * 4);
    g.events.length = 0;
  }
  turn(k: number) {
    const e = this.gaze;
    this.themes = [[k, e.t < 0 ? this.x : e.x, e.t < 0 ? this.z : e.z, 0], this.themes[0]];
  }
  /** How much of the figure one sees: all of it in the pause, a faint trace while they fight. */
  trace = 1;
  private tremble(dt: number) {
    this.dance(dt);
    {
      const T = this.themes[0][3],
        goal = this.horde.clock < 0 || T < 2.2 ? 1 : this.themes[0][0] === 3 ? 0.4 : 0.2;
      this.trace += (goal - this.trace) * min(1, dt * (goal > this.trace ? 3 : 1.3));
    }
    if ((this.told -= dt) < 0) this.bar = (this.bar + dt / 2.4) % 1e5;
    for (const t of this.themes) t[3] += dt;
    const [now] = this.themes,
      want = this.spider || this.ending ? 0 : this.gaze.holds ? 0 : this.horde.flood >= 0 ? 0 : this.horde.now.theme,
      T = now[3];
    if (now[0] !== want && (this.horde.part || this.horde.flood >= 0 || (this.opened && this.since > 2.4)))
      this.turn(want);
    // The herd walks in one step, on the beat of the music, and the ground answers. In the pause it is heard from far off.
    const b = this.bar * 4,
      hit = Math.exp(-(b % 1) * 3.2),
      herd = this.horde.foes.some(f => f.kind === 'cow' || f.kind === 'king'),
      near = now[0] !== 3 ? 0 : this.horde.clock < 0 ? min(1, T / 2.8) : herd ? 0.55 : 0;
    this.beat = near * hit;
    if (!this.still && !this.spider) this.jolt = max(this.jolt, this.beat * (this.horde.clock < 0 ? 2 : 0.8));
    // The choir: every two bars of the tune have a figure of their own. While it begins it runs through them faster.
    const sings = now[0] === 2 && T < 3.8,
      f = sings ? floor(b) % 8 : floor((this.bar + 12) / 2) % 8;
    if (f !== this.tune[0]) this.tune = [f, this.tune[0], 0, 0];
    this.tune[2] += dt;
    let s = 9;
    const at = (this.bar % 1) * 16;
    for (const q of [0, 4, 8, 12] /* the song's drum */) if (at >= q) s = min(s, (at - q) * 0.15);
    this.tune[3] = Math.exp(-s * 6.5) * (this.still ? 0.4 : 1);
  }
  /** Which bar of the tune is heard now. The page says so; without sound it counts for itself. */
  bar = 0;
  private told = 0;
  tune = [0, 0, 9, 0];
  hear(
    bar: number,
    /** how much of it is playing in this beat, 0..1 */
    loud = 1,
    /** how hard the bass is played now, 0..1 */
    low?: number,
  ) {
    this.low = low ?? null;
    this.bar = bar;
    this.told = 0.2;
    this.loudness = loud;
  }
  private loudness = 1;
  private low: number | null = null;
  /** How far the bass makes her web swell, -1..1. Only a little while her strands burn: there light means harm. */
  private bass = 0;
  private swell(dt: number) {
    const s = this.spider,
      v = this.told > 0 && this.low !== null ? this.low : 0.5 - 0.35 * Math.cos((this.bar * 4 - 0.2) * 2 * PI),
      much = !s || this.still || this.ending || s.act === 'change' ? 0 : s.act === 'play' ? 0.35 : 1;
    this.bass += ((v * 2 - 1) * much - this.bass) * min(1, dt * 16);
  }
  /** What the field does to the music: a soft wave from him on every kick, and the long waves breathe with the bar. Nobody has to read anything in it, so it steps back for whatever does want to be read. */
  kicks: [number, number, number, number][] = [];
  breath = 1;
  private struck = -1;
  private groove = 0;
  private dance(dt: number) {
    const H = this.horde,
      s = this.spider,
      n = floor(this.bar * 4),
      goal =
        this.still ||
        this.ending ||
        String(s?.act) === 'play' /* her dance has the beat to itself */ ||
        s?.act === 'change' ||
        s?.act === 'root' ||
        s?.act === 'come'
          ? 0
          : s
            ? 0.3
            : H.crests.length || this.empty
              ? 0.2
              : H.clock < 0 || this.since < 3 || (H.flood >= 0 && H.flood < FLOOD.swells)
                ? 0.85
                : 0.5;
    this.swell(dt);
    this.groove += (goal - this.groove) * min(1, dt * (goal < this.groove ? 5 : 2));
    for (const k of this.kicks) k[2] += dt;
    if (this.kicks[0]?.[2] > 1.5) this.kicks.shift();
    if (n !== this.struck) {
      this.struck = n;
      const k = DANCING * this.groove * this.loudness;
      if (k > 0.02) {
        this.kicks.push([this.x, this.z, 0, k]);
        if (this.kicks.length > 4) this.kicks.shift();
      }
    }
    const b = 1 + 0.2 * DANCING * this.groove * (0.35 + 0.65 * this.loudness) * sin(this.bar * 2 * PI);
    this.breath += (b - this.breath) * min(1, dt * 5);
  }
  /** Sample, not in the waves yet: what the field makes of itself. who: 0 a ghost, 1 the Gathered, 2 the choirmaster, 3 what the mouth could not keep. */
  shades: {
    who: number;
    x: number;
    z: number;
    t: number;
    rise: number;
    act: number;
    hot: number;
    fall: number;
    flash: number;
    pull: number;
    big: number;
    left: boolean;
  }[] = [];
  private pulls() {
    const H = this.horde;
    const o = new Array(48).fill(0);
    const near = this.horde.foes
      .filter(
        f =>
          (f.kind === 'shade' || f.kind === 'reaper' || f.kind === 'hunter' || f.kind === 'spitter') &&
          f.state !== 'under' &&
          f.t >= 0 &&
          hypot(f.x - this.x, f.z - this.z) < 190,
      )
      .sort((a, b) => +(b.kind === 'reaper') - +(a.kind === 'reaper'))
      .slice(0, 12 - min(12, this.shades.length));
    near.forEach((f, n) => {
      const i = (n + this.shades.length) * 4;
      o[i] = f.x;
      o[i + 1] = f.z;
      o[i + 2] =
        f.kind !== 'reaper'
          ? 48
          : f.way === 'call' && f.act === 'coil'
            ? 95 + 75 * ease(1 - max(0, f.at) / (REAP.call.coil * LEVELS[this.level].warn))
            : 95;
      o[i + 3] = 0.8 * (f.state === 'up' ? 1 : min(1, (f.t * f.at) / KINDS[f.kind].rise));
    });
    this.shades.slice(0, 12).forEach((q, i) => {
      o[i * 4] = q.x;
      o[i * 4 + 1] = q.z;
      o[i * 4 + 2] = (q.who ? 95 : 46) * q.big * (1 + q.pull);
      o[i * 4 + 3] = min(1, q.rise * 1.2) * (1 - q.fall);
    });
    // Where the field draws together before a ridge runs out of it.
    H.heaves.slice(0, 3).forEach((h, i) => {
      const k = h.t / HEAVE.draws;
      o.splice((11 - i) * 4, 4, h.x, h.z, 30 + 70 * ease(k), 1.3 * ease(min(1, k * 1.5)));
    });
    return o;
  }
  private feet() {
    const o: number[][] = [];
    if (this.themes[0][0] !== 3) return o;
    for (const f of this.horde.foes)
      if (f.state === 'up' && hypot(f.x - this.x, f.z - this.z) < 420)
        o.push([f.x, f.z, f.kind === 'king' ? 21 : f.kind === 'cow' ? 13 : 8, small(f.kind) ? 0.5 : 1]);
    if (this.hero.y < 3 && !this.fell) o.push([this.x, this.z, 9, 0.6]);
    return o;
  }
  private weather(dt: number) {
    const H = this.horde,
      e = this.ending,
      flood = H.flood >= 0 && !H.done,
      goal = this.spider || e || H.done ? STILL : flood ? ALL : H.now.mood,
      slow = this.still ? 0.4 : 1,
      /* While there is a horde to look at, the field holds still. It plays between two parts, and in the breath before the flood. */ free =
        this.spider || e
          ? 0.2
          : this.empty
            ? 0.3
            : H.clock < 0 || (flood && H.flood < FLOOD.swells)
              ? 1
              : flood
                ? 0.16
                : 0,
      q = min(1, dt * (free === 1 ? 2.2 : 1.1));
    this.lull += (1 - free - this.lull) * q;
    this.mood = this.mood.map((m, i) => m + (goal[i] * free - m) * q);
    this.tide += dt * (1 - 0.65 * this.lull) * slow;
    const m = min(1, dt * 1.6);
    this.mid = [this.mid[0] + (this.x - this.mid[0]) * m, this.mid[1] + (this.z - this.mid[1]) * m];
    this.ring = [this.ring[0], this.ring[1], this.ring[2] + dt, this.ring[3]];
    this.glow +=
      ((this.spider && this.spider.act !== 'come' ? (this.spider.act === 'whirl' ? 0.2 : 0.42) : 0.85) - this.glow) *
      min(1, dt * (this.spider?.act === 'whirl' ? 2 : 0.8));
  }
  /** At the start of a part a weapon he doesn't hold lies near him; before the storm a nuke as well. */
  private supply() {
    const has = (g: string) => this.hero.weapons.some(q => q?.id === g),
      free = FINDS.filter(g => !has(g)),
      put = (w: Thing, a: number) => {
        const q = { x: this.x + cos(a) * 52, z: this.z + sin(a) * 40 };
        this.horde.clear(q, 14);
        this.kit.leave(w, q.x, q.z, false, true);
      };
    if (free.length) put(free[Math.floor(this.chance() * free.length)], this.chance() * 6.28);
    if (this.horde.storm && !this.kit.drops.some(d => d.what === 'nuke')) put('nuke', this.chance() * 6.28);
  }
  /** Only a nuke ends the flood. Who has none finds one lying there, a dash or two away, until he has it. */
  private need(dt: number) {
    const H = this.horde;
    if (H.flood > FLOOD.mercy && !H.done && !this.dying && !this.spider) this.kit.force(H.events);
    if (
      H.flood < 1 ||
      this.dying ||
      this.kit.nukes ||
      this.kit.bomb !== null ||
      this.kit.drops.some(d => d.what === 'nuke' && hypot(d.x - this.x, d.y - this.z) < 130)
    ) {
      this.lacks = 0;
      return;
    }
    if ((this.lacks += dt) < 0.5) return;
    const a = this.chance() * 6.28,
      q = { x: this.x + cos(a) * 72, z: this.z + sin(a) * 56 };
    H.clear(q, 20);
    this.kit.leave('nuke', q.x, q.z, false, true);
    this.lacks = 0;
  }
  /** The waves settle, and then two of them begin to add up. */
  private summon(comes: number, phase = 0) {
    this.horde.sink();
    this.horde.mend(this.x, this.z, 95);
    this.comes = comes;
    this.coming = 0;
    this.slow = null;
    this.spider = new Spider(this.level, this.x, this.z - 74, phase);
    this.spider.holds = by => this.holds(by);
    if (this.erupts && !phase && comes > 2) {
      this.comes = CROSS.stands;
      this.spider.birth = -END.hands;
      this.spider.z = this.z - 104;
    }
    this.checkpoint = LAIR + phase;
    this.health = this.max;
    this.say('hushed');
  }
  private say(kind: string, level?: number) {
    this.horde.events.push({ kind, x: this.x, y: this.z, level });
  }
  private chance() {
    this.rnd = (this.rnd * 16807) % 2147483647;
    return this.rnd / 2147483647;
  }
  /** The shot that ends her has met her, or something else has: then he fires a last one. True: wait with it. */
  private holds(by: Pulse | null) {
    if (this.still || this.slow || this.dying || this.kit.bomb !== null) return false;
    const s = this.spider!,
      shot = { ...last(), ...(by ?? {}), dead: false } as Last,
      hit: [number, number] = by ? [by.x, by.y] : [s.x, s.z],
      d = hypot(hit[0] - this.x, hit[1] - this.z) || 1,
      v = by ? hypot(by.vx, by.vy) : 420;
    // It hangs on a straight line from his gun to where it has met her.
    shot.vx = ((hit[0] - this.x) / d) * v;
    shot.vy = ((hit[1] - this.z) / d) * v;
    shot.tail = undefined;
    this.slow = new Slow({ x: this.x, z: this.z }, { x: s.x, z: s.z }, shot, hit, this.hero.y);
    this.hero.dir = this.slow.side;
    this.shots = [...this.shots.filter(q => q !== by && !q.dead), shot];
    this.say('webStill');
    return true;
  }
  /** Time goes on, and it hits. */
  private struckDown() {
    this.shots = this.shots.filter(s => s !== this.slow!.shot);
    this.spider!.fall();
    this.glow = 1;
    this.shocks.push({ x: this.spider!.x, z: this.spider!.z, t: 0, push: 12 });
  }
  private blow(x: number, z: number, what: string) {
    const h = this.hero;
    if (this.ending || this.dying || this.slowed || !h.hit(h.x + (x - this.x), this.cheats.immune)) return false;
    this.cheats.struck?.(what, this.x, this.z);
    const X = this.x - x,
      Z = this.z - z,
      d = hypot(X, Z) || 1;
    this.vx = (X / d) * 190;
    this.vz = (Z / d) * 190;
    if (!this.cheats.immune) this.health--;
    this.hurt = 1;
    this.jolt = 7;
    this.halt.hold(5);
    this.say('hurt');
    this.horde.shove(this.x, this.z, 62);
    this.cloth.drum(this.x, this.z, 9, 3);
    if (this.health <= 0) {
      h.die();
      this.wait = 0;
      this.deaths++;
      this.say('death');
    }
    return true;
  }
  /** The camera. He is a little below the middle, and it leans to where he aims. */
  private look() {
    let p: V3 = [this.eye[0], 0, this.eye[1]],
      shot = { half: this.half, x: 0, y: 0, yaw: 0, pitch: this.pitch, roll: this.still ? 0 : sways(this.cross) };
    if (this.slowed) ({ p, shot } = this.slow!.shoot(shot, this.eye, this.hero.y * 0.7));
    this.camera.aim({ p, t: [1, 0, 0], u: [0, 1, 0], n: [0, 0, 1] }, shot, 16 / 9);
  }
  /** For admin mode. */
  place(x: number, y: number): [number, number] {
    const p = this.see(this.x + x, this.z, y);
    return [p.x, p.y];
  }
  /** For admin mode: where a point of the field is on the stage. */
  lay(x: number, z: number): [number, number] {
    const p = this.see(x, z);
    return [p.x, p.y];
  }
  see(x: number, z: number, y = 0) {
    return this.camera.see([x, y, z]);
  }
  /** The point at a height over the cloth that lies under a point of the stage. */
  under([x, y]: [number, number], high = TARGET): [number, number] {
    const c = this.camera,
      k = TAN / 108,
      d = [0, 1, 2].map(i => -c.back[i] + c.right[i] * x * k + c.up[i] * (y - 108) * k),
      t = (high - c.eye[1]) / min(-0.02, d[1]);
    return [c.eye[0] + d[0] * t, c.eye[2] + d[2] * t];
  }
  aim(p: [number, number]): [number, number] {
    const f = this.see(this.x, this.z, this.hero.y);
    return [(p[0] - f.x) / f.k, (p[1] - f.y) / f.k - SHOULDER];
  }
  step(dt: number, keys: Keys, _half: number) {
    const go = this.halt.pass(keys);
    if (!go) return;
    keys = go;
    const real = dt;
    if (this.slowed) {
      if (this.dying) this.slow!.r = Infinity;
      dt = this.slow!.step(dt, keys);
      keys = { aim: keys.aim };
      if (!this.slow!.on) this.struckDown();
    }
    const h = this.hero,
      H = this.horde,
      arriving = this.since < ARRIVE;
    if (this.cheats.breath) h.stamina = 1;
    this.time += dt;
    this.since += dt;
    if (!this.ending) this.seconds += dt;
    if (arriving || this.ending > 4.8) keys = {};
    this.move(dt, keys);
    this.fly(dt);
    H.slant = this.pitch;
    if (this.slowed) this.slow!.place();
    H.step(dt, this.prey, !this.dying && !arriving && !this.ending && !this.spider);
    if (H.part > this.checkpoint && !this.spider) {
      this.checkpoint = H.part;
      this.health = mend(this, MENDS.parts[H.part]);
      this.supply();
      this.ring = [this.x, this.z, 0, 1];
      this.wake(H.now.shows, H.part / H.parts.length);
    }
    if (!this.opened && !this.checkpoint && this.since > DAWN.quiet) this.wake(H.now.shows, 0, true);
    if (H.flood >= 0 && !this.flooded) {
      this.flooded = true;
      this.wake([SHOW.all], 1);
    }
    this.need(dt);
    this.weather(dt);
    this.stare(dt);
    this.tremble(dt);
    if (H.done && !this.spider) this.summon(COMES[0]);
    if (this.spider) this.weave(dt, this.spider);
    if (this.spider?.won && !this.ending && !this.dying) {
      this.ending = dt;
      H.sink();
      this.halt.hold(16);
      this.jolt = 11;
    } else if (this.ending) this.end(dt);
    // The kit speaks of x and y. Here that is the plane.
    const [hx, hy] = [h.x, h.y];
    h.x = this.x;
    h.y = this.z;
    h.shots = this.shots;
    this.kit.step(dt, keys, this.field);
    h.x = hx;
    h.y = hy;
    h.shots = [];
    this.hurt = max(0, this.hurt - dt * 3);
    this.jolt *= 1 - 7 * dt;
    this.kick[0] *= 1 - 14 * dt;
    this.kick[1] *= 1 - 14 * dt;
    this.dark = max(0, this.dark - dt * 1.3);
    this.white = max(0, this.white - dt / 1.4);
    this.storm +=
      ((H.storm && !this.spider ? (H.clock < 0 ? 0.8 : 0) : this.spider ? 0.1 : 0) - this.storm) * min(1, dt * 1.2);
    for (const f of H.fallen) {
      if (f.hp <= 0 && !f.lost) {
        this.tear(f);
        continue;
      }
      const X = f.x - this.x,
        Z = f.z - this.z,
        d = hypot(X, Z) || 1;
      if (this.husks.length < 140)
        this.husks.push({
          kind: f.kind,
          x: f.x,
          z: f.z,
          vx: f.vx * 0.5 + (X / d) * 45,
          vz: f.vz * 0.5 + (Z / d) * 45,
          t: 0,
          life:
            f.kind === 'reaper'
              ? 1.5
              : f.kind === 'shade' || f.kind === 'hunter' || f.kind === 'spitter'
                ? 0.8
                : small(f.kind)
                  ? 0.42
                  : 0.7,
          run: f.seed,
        });
    }
    H.fallen.length = 0;
    for (const e of H.events) this.react(e);
    this.steps(dt);
    for (const k in this.quiet) this.quiet[k] -= dt;
    for (const e of H.events) {
      const gap = EVERY[e.kind] ?? 0;
      if (this.quiet[e.kind] > 0) continue;
      this.quiet[e.kind] = gap;
      this.heard.push(e);
    }
    H.events.length = 0;
    if (this.heard.length > 260) this.heard.splice(0, 130);
    for (const q of this.stirs) q.t += dt;
    this.stirs = this.stirs.filter(q => q.t < 0.1);
    for (const q of this.halves) {
      const [X, Z] = this.horde.pull(q.x + q.c.x, q.z);
      if (q.c.still < 0) q.z += q.vz * dt;
      q.x += X * 0.5 * dt;
      q.z += Z * 0.5 * dt;
    }
    this.halves = this.halves.filter(q => {
      const was = q.c.still;
      drop(q.c, dt, GROUND);
      // The field gives way for a moment where a big one goes back into it.
      if (q.side === 1 && !small(q.kind) && was < q.lies + 0.5 && q.c.still >= q.lies + 0.5)
        this.cloth.drum(q.x + q.c.x, q.z, 1.6, 2);
      return q.c.still < q.lies + TAKEN.melts;
    });
    for (const g of this.gouts) g.s.step(dt, GROUND);
    this.gouts = this.gouts.filter(g => g.s.n);
    for (const q of this.husks) {
      q.t += dt;
      const [X, Z] = this.horde.pull(q.x, q.z);
      q.vx += X * 8 * dt;
      q.vz += Z * 8 * dt;
      q.x += q.vx * dt;
      q.z += q.vz * dt;
      q.vx *= 1 - 3 * dt;
      q.vz *= 1 - 3 * dt;
    }
    this.husks = this.husks.filter(q => q.t < q.life);
    for (const m of this.motes) {
      m.t += dt;
      m.x += m.vx * dt;
      m.z += m.vz * dt;
      m.y += m.vy * dt;
      m.vy -= 150 * dt;
      if (m.y < 0) {
        m.y = 0;
        m.vy = 0;
        m.vx *= 0.9;
        m.vz *= 0.9;
      }
    }
    this.motes = this.motes.filter(m => m.t < m.life);
    const turning = this.spider?.act === 'change';
    const w = this.spider,
      dim = w?.hidden ? 1 : w?.act === 'root' ? (w.beats < w.roots.slams ? 0.9 : 0.5) : 0;
    this.hush += (dim - this.hush) * min(1, dt * (dim > this.hush ? 5 : 14));
    this.hell +=
      ((turning && this.spider!.born < 0 ? 0 : this.ending ? 1 : H.flood >= 0 ? 0.82 : H.now.hell) - this.hell) *
      min(1, dt * (turning ? 5 : 0.8));
    this.follow(real);
    if (!this.blind)
      this.cloth.step(this.eye[0], this.eye[1] - 8, {
        foes: H.foes,
        feet: this.feet(),
        spires: H.spires(this.x, this.z, 380),
        crests: H.crests,
        rings: H.rings,
        waves: H.heaves.length
          ? [
              ...this.waves,
              ...H.heaves.map(h => {
                const k = h.t / HEAVE.draws;
                return { x: h.x, z: h.z, r: 78 - 30 * k, much: 1.5 * ease(min(1, k * 1.6)), long: 24, turn: h.t * 15 };
              }),
            ]
          : this.waves,
        pulses: this.burst?.[3]
          ? [{ x: this.burst[0], z: this.burst[1], d: this.burst[2], k: 1.3 * this.burst[3] }]
          : [],
        storm: this.storm,
        time: this.time,
      });
    if (this.dying && (this.wait += dt) > 1.6) {
      this.heard.push({ kind: 'respawn', x: this.x, y: 0 });
      this.kit.lose();
      this.restart(this.checkpoint);
    }
  }
  /** For testing: it begins with its dance. */
  straight = false;
  /** Her whirlpool, for the eye, and what comes before it. Until it tears its time stands still. */
  private get pool() {
    const s = this.spider;
    if (!s?.pool || s.still >= 1) return undefined;
    return s.pool.show(s.act === 'root' ? POOL.torn : s.beats, s.still);
  }
  private get wring(): [number, number, number] | undefined {
    const s = this.spider;
    if (!s?.pool) return undefined;
    if (s.act === 'whirl')
      return s.beats < 7 ? [s.wound, min(s.pool.over(s.beats), 1 - ease((s.beats - 5) / 2)), 0] : undefined;
    // Where the legs go through, the whole web lights up once.
    return s.act === 'root' ? [s.wound, 0, 0.9 * Math.exp(-2.5 * (s.beats - s.roots.slams))] : undefined;
  }
  /** The harp it plays, for the eye. */
  private get harp() {
    const s = this.spider;
    if (!s || (s.act !== 'play' && !(s.act === 'reel' && s.beats > 9 && s.t < 0.7))) return undefined;
    const on = s.act === 'play' ? ease(s.t / 1.6) : 1 - ease(s.t / 0.7);
    return { lane: [...s.harp, DANCE.way, on], keys: s.keys.flat().map((v, i) => (i % 2 && this.still ? v * 0.6 : v)) };
  }
  /** Its strands, for the eye: where they run, and for each how bright, how hot, how far it trembles. */
  private get web() {
    const S = (this.spider?.strands ?? []).slice(-4);
    return S.length
      ? {
          strands: S.flatMap(q => [q.x, q.z, q.x + sin(q.yaw) * q.long, q.z + cos(q.yaw) * q.long]),
          taut: S.flatMap(q => {
            const k = torn(q);
            return q.kind === 'rip'
              ? [
                  k < 1 && q.t < RIP.shows ? 0.25 + 0.9 * k : k,
                  k === 1 ? 1 : q.t > RIP.shows ? 0.5 * k : 0,
                  1.5 + 5 * k,
                  0,
                ]
              : q.kind === 'feel'
                ? [0.25 + 0.75 * min(1, q.t / 0.5), 0, 2 + 7 * min(1, q.t / 0.8), 0]
                : [0.8 * min(1, 3.4 - q.t), 0, 2.5, 0];
          }),
        }
      : {};
  }
  /** The light between two of its forms: x, z, how far it has run, how bright. The second burns longer. */
  private get burst(): [number, number, number, number] | null {
    const s = this.spider;
    if (!s || s.act !== 'change') return null;
    const u = s.born,
      long = s.shift.snaps.length ? 2 : 1.3;
    return [
      s.x,
      s.z,
      u < 0 ? 1 : 60 + 420 * (1 - Math.exp(-u * 3.2)),
      u < 0 ? 0 : (1 - ease(u / long)) * (long > 1.5 ? 0.58 : 0.46) * (this.still ? 0.3 : 1),
    ];
  }
  /** What gets out of its iron: more with every crack, and in the last moment nothing at all. */
  private get leak() {
    const s = this.spider;
    if (!s?.locked) return 0;
    const c = s.shift,
      n = c.snaps.filter(t => s.t > t).length,
      last = c.snaps[n - 1] ?? 9;
    return n && s.born < -0.13
      ? ([0, 0.42, 0.8][n] + 0.5 * Math.exp(-(s.t - last) * 9)) *
          (this.still ? 0.35 : 0.85 + 0.15 * sin(this.time * 57))
      : 0;
  }
  private move(dt: number, k: Keys) {
    const h = this.hero,
      X = (k.right ? 1 : 0) - (k.left ? 1 : 0),
      Z = (k.down ? 1 : 0) - (k.up ? 1 : 0),
      L = hypot(X, Z),
      go = L > 0,
      free = h.state === 'free',
      was = h.state,
      both = !!k.strike && !!k.strike2 && !!h.weapons[1];
    if (go) this.way = [X / L, Z / L];
    // His body knows only left and right, so the way he goes is kept here and he is told to run.
    const f = this.see(this.x, this.z, h.y),
      aim = k.aim ?? ([this.way[0] * 60, -this.way[1] * 42 - 8] as [number, number]),
      side = go ? X || h.dir : 0;
    h.x = 0;
    h.hooks = null;
    h.prey = [
      ...this.horde.foes.filter(q => q.state !== 'under').map(q => [q.x, q.z]),
      ...(this.spider?.young.map(q => [q.x, q.z]) ?? []),
      ...(this.spider?.solid ? [this.spider.hull?.heart ?? this.spider.targets[0]] : []).map(q => [q[0], q[1]]),
    ] as typeof h.prey;
    h.update(dt, { ...k, up: false, down: false, claw: false, aim, right: side > 0, left: side < 0 }, 1e6, this.time);
    if ((h.state === 'slide' || h.state === 'dash') && was !== h.state) {
      this.dashed = go ? this.way : [h.dir, 0];
      this.motes.push(...Array.from({ length: 7 }, () => this.mote(this.x, this.z, 60)));
    }
    const ease = (goalX: number, goalZ: number, r: number) => {
      const a = goalX - this.vx,
        b = goalZ - this.vz,
        d = hypot(a, b),
        q = d > r * dt ? (r * dt) / d : 1;
      this.vx += a * q;
      this.vz += b * q;
    };
    if (h.state === 'slide' || h.state === 'dash') {
      const v = abs(h.vx) * PACE.dash;
      this.vx = this.dashed![0] * v;
      this.vz = this.dashed![1] * v;
    } else if (free) {
      const on = !h.grounded && !h.swift && go && !!k.sprint && h.strain(dt, SURGE.costs);
      if (on && !this.surge) this.motes.push(...Array.from({ length: 4 }, () => this.mote(this.x, this.z, 45)));
      this.surge = h.grounded ? 0 : clamp(this.surge + dt * (on ? SURGE.in : -SURGE.out), 0, 1);
      const v =
          both && h.grounded
            ? 0
            : h.sprinting || (h.swift && !h.grounded)
              ? PACE.sprint
              : PACE.run + SURGE.speed * this.surge * this.surge * (3 - 2 * this.surge),
        turning = X * this.vx + Z * this.vz < 0;
      ease(go ? (X / L) * v : 0, go ? (Z / L) * v : 0, !go ? PACE.stop : turning ? PACE.turn : PACE.gain);
    } else ease(0, 0, 420);
    this.x += this.vx * dt;
    this.z += this.vz * dt;
    this.drag(dt);
    // His dash runs through them and leaves them unsettled behind him.
    if (h.state === 'slide' || h.state === 'dash') {
      const n = this.horde.rush(this.x, this.z);
      if (n) {
        this.rushed += n;
        this.say('rush', min(1, 0.4 + n * 0.12));
        this.jolt = max(this.jolt, 1.6);
        this.cloth.drum(this.x, this.z, 3, 2.6);
      }
    } else this.rushed = 0;
    // What left the gun in this step goes to the point on the cloth that lies under the pointer.
    if (h.shots.length) {
      const to = this.under([f.x + aim[0] * f.k, f.y + (aim[1] + SHOULDER) * f.k]),
        turn = h.shots.map(s => atan2(s.vy, s.vx)),
        mid =
          turn.length > 1
            ? atan2(
                turn.reduce((q, a) => q + sin(a), 0),
                turn.reduce((q, a) => q + cos(a), 0),
              )
            : turn[0];
      let a = atan2(to[1] - this.z, to[0] - this.x);
      if (hypot(to[0] - this.x, to[1] - this.z) < 5) a = atan2(this.way[1], this.way[0]);
      h.shots.forEach(loosen); // small things come from everywhere here: each shot of a cone must fell one, however near
      h.shots.forEach((s, i) => {
        const v = hypot(s.vx, s.vy) * 1.15,
          b = a + atan2(sin(turn[i] - mid), cos(turn[i] - mid)),
          g = clamp(s.y - h.y, 8, 40);
        this.shots.push({
          ...s,
          x: this.x + cos(b) * 13,
          y: this.z + sin(b) * 13,
          vx: cos(b) * v,
          vy: sin(b) * v,
          tail: s.tail ? [] : undefined,
          high: g,
        } as Pulse);
      });
      const kick = min(1, h.shots[0].gun!.gap * 12); // what fires faster pushes less each time
      this.kick[0] -= cos(a) * 0.9 * kick;
      this.kick[1] -= sin(a) * 0.7 * kick;
      h.shots = [];
    }
  }
  /** The holes draw him in, less in the air. A dash goes over them, and no blow may throw him into one. */
  private drag(dt: number) {
    const h = this.hero,
      H = this.horde;
    if (this.fell) {
      const q = this.fell,
        k = min(1, dt * 7);
      q.t += dt;
      this.x += (q.s.x - this.x) * k;
      this.z += (q.s.z - this.z) * k;
      this.vx = this.vz = 0;
      return;
    }
    if (this.dying || this.ending) return;
    /* Nothing takes him while it changes its form. */ if (this.spider?.act === 'change') {
      if (H.mouth(this.x, this.z)) H.clear(this, 2);
      this.edge = 0;
      return;
    }
    const dash = h.state === 'dash' || h.state === 'slide',
      [a, b] = H.pull(this.x, this.z);
    if (!a && !b) {
      if (!this.spider || hypot(this.x - this.spider.x, this.z - this.spider.z) > 60) this.safe = [this.x, this.z];
      return;
    }
    if (!dash) {
      const k = h.grounded ? 1 : 0.45;
      this.x += a * k * dt;
      this.z += b * k * dt;
    }
    const s = H.mouth(this.x, this.z);
    if (!s || dash || h.y > 8) {
      this.edge = 0;
      return;
    }
    /* A moment on the lip, to dash or jump out of it. */ if ((this.edge += dt) < 0.16) return;
    if (this.hurt > 0 || this.cheats.immune) {
      H.clear(this, 2);
      return;
    }
    this.fell = { s, t: 0 };
    this.health = 0;
    this.hurt = 1;
    this.cheats.struck?.('A hole', this.x, this.z);
    h.die();
    this.wait = 0;
    this.deaths++;
    this.say('holeFall');
    this.say('death');
  }
  /** Something pushes the field: outwards, or along. */
  private stir(x: number, z: number, r: number, push: number, vx = 0, vz = 0) {
    this.stirs.unshift({ x, z, r, push, vx, vz, t: 0 });
    if (this.stirs.length > 20) this.stirs.pop();
  }
  /** All that moves it now: first what goes through it, then what has just struck. */
  private moving(): Stir[] {
    const o: Stir[] = [],
      h = this.hero,
      v = hypot(this.vx, this.vz),
      dash = h.state === 'dash' || h.state === 'slide',
      put = (x: number, z: number, vx: number, vz: number, r: number) => {
        if (o.length < 18) o.push({ x, z, vx, vz, r, push: 0 });
      };
    if (v > 20 && !this.fell)
      put(this.x, this.z, this.vx * (dash ? 0.8 : 0.4), this.vz * (dash ? 0.8 : 0.4), dash ? 20 : 11);
    const s = this.spider;
    if (s && hypot(s.vx, s.vz) > 30) put(s.x, s.z, s.vx * 0.5, s.vz * 0.5, 30);
    for (const f of this.horde.foes)
      if (f.kind === 'ram' && f.act === 'strike' && f.state === 'up') put(f.x, f.z, f.vx * 0.5, f.vz * 0.5, 26);
      else if (f.dive === 2) put(f.x, f.z, f.vx * 0.55, f.vz * 0.55, 17);
    if (this.spider)
      for (const q of this.shots)
        if (hypot(q.x - this.x, q.y - this.z) < 230) put(q.x, q.y, q.vx * 0.17, q.vy * 0.17, 8);
    for (const b of this.horde.bolts) put(b.x, b.z, b.vx * 0.6, b.vz * 0.6, 9);
    return [...this.stirs, ...o].slice(0, 32);
  }
  private blaze = blaze();
  private fly(dt: number) {
    const prey = this.hero.prey;
    glow(this.blaze, this.shots, this.x, this.z, dt);
    this.shots = this.shots.filter(s => !s.dead);
    for (const s of this.shots) {
      const g = s.gun as (Pulse['gun'] & object) | undefined,
        q = s as Pulse & { high: number };
      s.t += dt;
      seek(s, prey, dt);
      if (s.tail) {
        s.tail.unshift([s.x, s.y]);
        if (s.tail.length > 9) s.tail.pop();
      }
      if (!s.tail) {
        const [X, Z] = this.horde.pull(s.x, s.y),
          v = hypot(s.vx, s.vy),
          a = s.vx + X * 9 * dt,
          b = s.vy + Z * 9 * dt,
          L = hypot(a, b) || 1;
        s.vx = (a / L) * v;
        s.vy = (b / L) * v;
      }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      q.high += (TARGET - q.high) * min(1, dt * 9);
      ripen(s, dt);
    }
    this.shots = this.shots.filter(s => !(s.dead && s.burst) && abs(s.x - this.x) < 320 && abs(s.y - this.z) < 260);
  }
  private mote(x: number, z: number, v = 90): Mote {
    const a = this.chance() * 2 * PI,
      q = v * (0.3 + this.chance());
    return {
      x,
      z,
      y: 4 + 8 * this.chance(),
      vx: cos(a) * q,
      vz: sin(a) * q,
      vy: 30 + 70 * this.chance(),
      t: 0,
      life: 0.35 + 0.5 * this.chance(),
      size: 0.8 + 0.7 * this.chance(),
    };
  }
  /** What dies by a shot is torn in two across the middle. The upper half with the skull is thrown, the lower falls where it stood. */
  private tear(f: Foe) {
    const little = small(f.kind),
      size = SIZES[f.kind],
      high = TALL[f.kind] * size,
      /* Along the blow that killed it. Without one, away from him. */ [X, Z] = f.blow ?? [f.x - this.x, f.z - this.z],
      d = hypot(X, Z) || 1,
      away = Math.sign(X) || 1,
      some = (i: number) => ((f.seed * 17.3 + i * 0.37) % 1) - 0.5;
    for (let i = 0; i < this.halves.length - HALVES; i++) {
      const q = this.halves[i];
      q.lies = min(q.lies, max(0, q.c.still));
    }
    for (const side of [1, 2] as const) {
      const up = side === 1;
      this.halves.push({
        kind: f.kind,
        x: f.x,
        z: f.z,
        vz: (Z / d) * (up ? 105 : 22) + f.vz * 0.3,
        side,
        way: this.x < f.x ? -1 : 1,
        run: f.seed,
        own:
          f.kind === 'king' ? 1 : f.kind === 'shade' ? 0.8 : f.kind === 'hunter' || f.kind === 'spitter' ? f.seed : 0,
        big: size,
        lies: (little ? TAKEN.small : TAKEN.big) * (1 + 0.4 * some(4)),
        c: chunk({
          x: 0,
          y: high * (up ? 0.72 : 0.26),
          tilt: up ? PI / 2 : 0,
          long: high * (up ? 0.3 : 0.24),
          thick: high * (up ? 0.17 : 0.15),
          late: up ? 0 : little ? 0.05 : 0.16,
          lie: 1e9,
          vx: (X / d) * (up ? 135 : 22) * (1 + some(1) * 0.5) + f.vx * 0.25,
          vy: (up ? 120 : 34) * (1 + some(2) * 0.5),
          spin: -away * (up ? 8 : 2) * (1 + some(3) * 0.6),
        }),
      });
    }
    if (!little || this.gouts.length < GOUTS) {
      const s = new Spurt();
      s.add(0, high * 0.5, PI / 2 - (X / d) * 0.9, little ? 1 : 2, little ? 120 : 165, little ? 1.4 : 2.1, f.seed * 50);
      this.gouts.push({ s, x: f.x, z: f.z });
    }
  }
  private react(e: Event) {
    const k = e.kind,
      at = (cold?: 1 | 2, high = 9) => {
        const p = this.see(e.x, e.y, high);
        this.onHit(p.x, p.y, cold);
      },
      burst = (n: number, v?: number) => {
        for (let i = 0; i < n && this.motes.length < 420; i++) this.motes.push(this.mote(e.x, e.y, v));
      };
    if (k === 'hit' && this.kit.sparks()) {
      at(1);
      if (this.spider) {
        this.stir(e.x, e.y, 13, 75);
        this.cloth.drum(e.x, e.y, 1.8, 1.8);
      }
    }
    const wide = SHOVE[k];
    if (wide) this.stir(e.x, e.y, ...wide);
    if (k === 'holeTake') this.stir(e.x, e.y, 30, -150);
    if (k === 'tear') this.cloth.tear(e.x, e.y, 13);
    if (k === 'spitLand') {
      burst(7, 90);
      this.cloth.drum(e.x, e.y, 9, 2.2);
      this.jolt = max(this.jolt, 2);
    }
    if (k === 'hunterBurst') {
      burst(9, 120);
      this.cloth.tear(e.x, e.y, 26);
      this.cloth.drum(e.x, e.y, 9, 3);
      this.jolt = max(this.jolt, 3);
    }
    if (k === 'enemyDie' || k === 'hunterDie' || k === 'ramDie' || k === 'knotDie') {
      this.hero.stamina = min(1, this.hero.stamina + 0.02);
    }
    if (k === 'knotDie') {
      burst(60, 210);
      this.cloth.drum(e.x, e.y, 20, 5);
      this.jolt = 9;
      this.halt.hold(7);
      const has = (g: string) => this.hero.weapons.some(q => q?.id === g) || this.kit.drops.some(d => d.what === g),
        free = FINDS.filter(g => !has(g));
      if (free.length) this.kit.leave(free[Math.floor(this.chance() * free.length)], e.x, e.y);
    }
    if (k === 'reaperDie' || k === 'kingDie') {
      /* Who led them leaves a weapon behind. */ burst(60, 200);
      this.cloth.drum(e.x, e.y, 20, 5);
      this.jolt = 9;
      this.halt.hold(8);
      const free = FINDS.filter(
        g => !this.hero.weapons.some(q => q?.id === g) && !this.kit.drops.some(d => d.what === g),
      );
      if (free.length) this.kit.leave(free[Math.floor(this.chance() * free.length)], e.x, e.y);
    }
    if (k === 'enemyDie') {
      burst(2);
      /* They die by the hundred: one of them shakes neither the field nor the picture. */ if (this.horde.chain === 14)
        this.halt.hold(3);
    }
    /* A heavy one that falls stops everything for a blink, so that the hand feels it. Seldom enough that he never stutters. */
    if ((k === 'cowDie' || k === 'hunterDie') && this.time > this.thud) {
      this.thud = this.time + 0.5;
      this.halt.hold(2);
    }
    if (k === 'ramDie') {
      burst(46, 190);
      this.cloth.tear(e.x, e.y, 34);
      this.cloth.drum(e.x, e.y, 16, 4);
      this.jolt = 7;
      this.halt.hold(6);
    }
    if (k === 'ramWake' || k === 'stiltWake') {
      burst(9);
      this.cloth.tear(e.x, e.y, k === 'ramWake' ? 24 : 14);
    }
    if (k === 'nukeLand') {
      this.halt.hold(NUKE.hold);
      this.ring = [this.x, this.z, 0, 1.6];
    }
    if (k === 'spiderStab' || k === 'spiderSpike') {
      burst(5, 70);
      this.cloth.tear(e.x, e.y, 9);
      this.cloth.drum(e.x, e.y, 5, 2);
      this.jolt = max(this.jolt, 2.2);
    }
    if (k === 'youngDie') {
      burst(5);
      this.cloth.tear(e.x, e.y, 10);
      this.hero.stamina = min(1, this.hero.stamina + 0.05);
    }
    if (k === 'youngRise') {
      burst(3, 60);
      this.cloth.tear(e.x, e.y, 9);
    }
    if (k === 'spiderCall') {
      this.jolt = max(this.jolt, 3.5);
      this.cloth.drum(e.x, e.y, 16, 5);
    }
    if (k === 'spiderStomp') {
      this.jolt = max(this.jolt, 4.5);
      this.cloth.drum(e.x, e.y, 14, 4);
      this.cloth.tear(e.x, e.y, 26);
    }
    if (k === 'spiderHeave') {
      this.jolt = max(this.jolt, 2 + 3 * (e.level ?? 1));
      this.cloth.drum(e.x, e.y, -9, 9);
    }
    if (k === 'spiderTears') {
      this.halt.hold(8);
      this.jolt = 13;
      this.glow = 0.9;
      this.cloth.drum(e.x, e.y, 16, 7);
      this.shocks.push({ x: e.x, z: e.y, t: 0, push: 12 });
    }
    if (k === 'spiderTorn') {
      this.halt.hold(7);
      this.jolt = 9;
    }
    if (k === 'spiderFall') {
      this.halt.hold(9);
      this.jolt = 4;
    }
    if (k === 'spiderGather') this.jolt = max(this.jolt, 2);
    if (k === 'spiderSnap') {
      this.halt.hold(5);
      this.jolt = 7;
      this.cloth.drum(e.x, e.y, 11, 3);
    }
    if (k === 'spiderForm') {
      this.halt.hold(11);
      this.jolt = 14;
      this.cloth.drum(e.x, e.y, 24, 5);
    }
    if (k === 'spiderLunge') {
      burst(20, 150);
      this.cloth.tear(e.x, e.y, 30);
      this.jolt = 11;
    }
    if (k === 'spiderRip') this.jolt = max(this.jolt, 3);
    if (k === 'spiderDart') this.jolt = max(this.jolt, 2.5);
    if (k === 'spiderRise') {
      burst(20, 150);
      this.cloth.tear(e.x, e.y, 30);
      this.jolt = 5;
    }
    if (k === 'spiderLand') {
      this.cloth.drum(e.x, e.y, 15, 4);
      this.jolt = 8;
      this.halt.hold(4);
    }
    if (k === 'ramCharge') this.jolt = max(this.jolt, 2);
    if (k === 'stone') at(1, 14);
  }
  /** The field gives way where he goes. */
  private tread(much: number) {
    this.trod.push([this.x, this.z, this.time, much]);
    if (this.trod.length > 18) this.trod.shift();
  }
  private steps(dt: number) {
    const h = this.hero,
      w = this.was,
      v = hypot(this.vx, this.vz);
    if (w.ground && !h.grounded && h.vy > 200) this.say('jump');
    if (!w.ground && h.grounded) {
      this.say('land');
      this.cloth.drum(this.x, this.z, 5, 2.6);
      this.stir(this.x, this.z, 30, 125);
      this.tread(2);
    }
    if (h.grounded && v > 40) {
      w.stride += v * dt;
      if (w.stride > 27) {
        w.stride = 0;
        this.say('step');
        this.cloth.drum(this.x, this.z, 1.1, 1.8);
        this.stir(this.x, this.z, 12, 34);
      }
    }
    const dash = h.state === 'dash' || h.state === 'slide',
      last = this.trod[this.trod.length - 1];
    if (v > 20 && h.y < 12 && (!last || hypot(last[0] - this.x, last[1] - this.z) > 12))
      this.tread(dash ? 1.5 : min(1, 0.35 + v / 200));
    if (dash && !w.dash) this.say('dash');
    if (h.winded && !w.winded) this.say('winded');
    w.dash = dash;
    w.winded = h.winded;
    w.ground = h.grounded;
  }
  private follow(dt: number) {
    const p = this.pointer,
      lean = p && !this.ending ? [clamp(p[0] * 0.13, -26, 26), clamp((108 - p[1]) * 0.16, -17, 17)] : [0, 0],
      part = this.horde.part,
      e = this.ending,
      w = this.spider,
      show = !!w && w.act === 'come' && this.coming < this.comes - 0.7,
      born = w && w.act === 'come' && w.birth !== null && w.birth > -1.3 ? w.birth : null,
      digs = w?.act === 'root' && !w.known ? ease(w.beats / w.roots.slams) : 0,
      turns = w?.act === 'change' && w.t < w.shift.lasts - 0.6,
      wait = turns
        ? [(w.x - this.x) * 0.75, (w.z - this.z) * 0.75 - (w.born > 0 && w.shift.snaps.length ? 34 : 0)]
        : born !== null
          ? [(w!.x - this.x) * 0.8, (w!.z - this.z) * 0.7 - (born > BIRTH.out ? 34 : 24)]
          : w && !e
            ? [
                clamp((w.x - this.x) * (0.2 + 0.3 * digs), -24 - 60 * digs, 24 + 60 * digs),
                clamp((w.z - this.z) * (0.2 + 0.3 * digs), -18 - 50 * digs, 14 + 50 * digs),
              ]
            : [0, 0],
      want = e
        ? SIGHT.fight + (SIGHT.show - SIGHT.fight) * ease((e - 0.3) / 2.4)
        : turns
          ? w.shift.snaps.length
            ? w.born < 0
              ? SIGHT.near - 18 * ease(w.t / w.shift.blow)
              : SIGHT.near + 40
            : SIGHT.near
          : born !== null
            ? born < BIRTH.out
              ? 142 - 14 * ease(born / BIRTH.out)
              : 168 + 30 * sinks(this.cross)
            : w
              ? show || (w.act === 'whirl' && w.beats < POOL.lit)
                ? SIGHT.show
                : SIGHT.fight - 34 * digs
              : this.since < 0.5 && !this.deaths && !this.checkpoint
                ? 124
                : this.gaze.holds
                  ? 172
                  : this.horde.flood >= 0
                    ? 180
                    : this.horde.parts[part].sees;
    const X = this.x + lean[0] + wait[0] + this.vx * 0.09,
      Z = this.z + lean[1] + wait[1] + this.vz * 0.07 - 9 - (this.gaze.holds ? 30 : 0),
      q = min(1, dt * 7);
    this.eye[0] += (X - this.eye[0]) * q;
    this.eye[1] += (Z - this.eye[1]) * q;
    this.half +=
      (want - this.half) *
      min(1, dt * (e ? 3 : turns ? (w!.born < 0 ? 3 : 7) : w?.act === 'whirl' && w.beats < 3 ? 6 : 1.4));
    this.pitch +=
      ((e ? 1.12 : turns ? 0.74 : this.steep ? ANGLES.high : ANGLES.low) - this.pitch) *
      min(1, dt * (e ? 1.2 : turns ? 2.6 : 3));
    this.look();
  }
  /** The spider, its body, and its waves in the field: flat light, and only where they tell him something. */
  private weave(dt: number, s: Spider) {
    const T = this.time,
      w: Ripple[] = (this.waves = []);
    if (s.act === 'come') {
      const was = this.coming;
      this.coming += dt;
      if (s.birth !== null) {
        s.birth = this.coming - END.hands;
        if (was < END.out && this.coming >= END.out) {
          this.blow3 = [s.x, s.z, -1];
          this.cloth.drum(s.x, s.z, -12, 12);
          this.stir(s.x, s.z, 120, 320);
          this.shocks.push({ x: s.x, z: s.z, t: 0, push: 11 });
        }
        if (was < CROSS.tears && this.coming >= CROSS.tears) this.say('webStorm');
        if (was < CROSS.locks && this.coming >= CROSS.locks) {
          /* It is tight everywhere at once. */ this.blow3[2] = this.time - 4.6;
          this.glow = 1.1;
          this.jolt = 9;
          this.shocks.push({ x: this.x, z: this.z, t: 0, push: 8 });
          this.say('webLock');
        }
      }
      if (was === 0 && s.birth === null) this.say('spiderCome');
      if (s.birth === null && was < this.comes * 0.55 && this.coming >= this.comes * 0.55) {
        this.say('spiderWake');
        this.jolt = 9;
        if (this.blow3[2] < 0) {
          this.blow3 = [s.x, s.z, this.time];
          this.cloth.drum(s.x, s.z, -12, 12);
          this.stir(s.x, s.z, 120, 320);
        }
      }
      if (this.coming < (s.birth === null ? this.comes * 0.34 : END.shuts)) {
        s.x = this.x;
        s.z = this.z - (s.birth === null ? 74 : 104);
      }
      if (this.coming > this.comes) {
        s.begin();
        s.birth = null;
      }
    }
    if (this.rooted) s.known = true;
    s.tune = this.told > 0 ? (this.bar * 4) % 1 : null;
    s.step(dt, this.prey, this.horde);
    if (this.straight && s.solid && !s.dances) s.climb();
    for (const e of s.events) {
      this.horde.events.push(e);
      if (e.kind === 'spiderGrip' || e.kind === 'spiderBurst')
        this.jolt = max(this.jolt, e.kind === 'spiderBurst' ? 13 : 5);
      if (e.kind === 'spiderTears') this.rooted = true;
      if (e.kind === 'spiderForm') {
        this.checkpoint = LAIR + s.phase;
        this.hell = 1;
      }
    }
    s.events.length = 0;
    const k = this.coming / this.comes,
      snaps = s.act === 'change' && s.shift.snaps.length > 0,
      u = s.act === 'change' ? s.born : 9,
      swim = s.act === 'rise' && s.t < 0,
      form =
        u < 0
          ? snaps
            ? 1
            : 1 - 0.4 * ease(s.t / s.shift.back)
          : this.ending
            ? this.ending < FALL.gone
              ? 1
              : 0
            : s.act === 'come'
              ? ease((k - 0.3) / 0.6)
              : s.act === 'sink' || s.act === 'hide'
                ? 1 - ease(s.t / DIVE.sinks)
                : s.act === 'lunge'
                  ? min(1, 0.5 + (s.t + LUNGE.rears) * 6)
                  : s.act === 'rise'
                    ? s.t < 0
                      ? 0
                      : min(1, 0.5 + s.t * 5)
                    : 1;
    // It is drawn together and goes dark, then it is there, larger than it can stay, black against its own light.
    const jerk = snaps ? s.shift.snaps.reduce((m, t) => m + (s.t > t ? Math.exp(-(s.t - t) * 11) : 0), 0) : 0;
    this.body.pop =
      u < 0
        ? snaps
          ? 1 - 0.16 * ease((s.t - s.shift.back) / 0.25) + 0.09 * jerk
          : 1 - 0.2 * ease(s.t / s.shift.back)
        : u < 2
          ? 1 + 0.3 * Math.exp(-u * 5) * cos(u * 9)
          : 1;
    if (u < 0 && !snaps)
      w.push({
        x: s.x,
        z: s.z,
        r: 210,
        much: 0.75 * ease(s.t / 0.5) * (1 - ease(s.t / s.shift.blow) * 0.8),
        long: 46,
        turn: T * 26,
      });
    // Free of it, it screams: on its hind legs, black against what comes out of it.
    if (snaps && u >= 0 && u < 1.75) this.body.play('scream', min(1, u / 0.7));
    else if (s.act !== 'dead') this.body.play(null);
    this.body.step(dt, s, form * 1.02);
    s.hull = s.solid ? new Hull(rods(this.body.bones(s)), this.camera.eye, this.camera.back[1], TARGET) : null;
    for (const [x, z] of this.body.falls) this.cloth.drum(x, z, 1.8, 1.6);
    for (const h of s.holes) this.cloth.tear(h.x, h.z, 7);
    if (s.act === 'dart') {
      const near = s.t < 0;
      if (!near) this.cloth.drum(s.x, s.z, 2.4, 2);
    }
    if (s.act === 'come') {
      const m =
        s.birth === null
          ? 0.85 * ease(k / 0.3) * (1 - ease((k - 0.75) / 0.25))
          : 0.34 * s.torn * (1 - ease((s.birth - 1.4) / 0.3));
      for (const e of [-1, 1])
        w.push({ x: s.x + e * 26, z: s.z + e * 10, r: 150, much: m, long: 27, turn: T * (6 + e) });
    }
    if (s.act === 'sink') w.push({ x: s.x, z: s.z, r: 66, much: 1.1 * ease(s.t / DIVE.sinks), long: 21, turn: T * 15 });
    if (swim) {
      const near = ease(1 + s.t / 0.42);
      w.push({
        x: s.x,
        z: s.z,
        r: 66 - 28 * near,
        much: 1 + 0.5 * near,
        long: 21 - 6 * near,
        turn: T * (15 + 6 * near),
      });
    }
    if (this.ending) {
      const e = this.ending,
        m = ease((e - 1) / 0.6) * (1 - ease((e - 3) / 1.6));
      for (const q of [-1, 1])
        w.push({ x: s.x + q * 20, z: s.z, r: 190, much: 0.9 * m, long: 30, turn: -T * (11 + q) });
    }
  }
  /** What held it together lets go: it stands, it shakes, and it falls apart into the waves it was made of. */
  private end(dt: number) {
    const e = (this.ending += dt),
      was = e - dt,
      at = (t: number, kind: string) => {
        if (was < t && e >= t) {
          this.horde.events.push({ kind, x: this.spider!.x, y: this.spider!.z });
          return true;
        }
        return false;
      };
    this.jolt = max(this.jolt, e < 1.3 ? 2.5 + 2 * e : 0);
    at(0.35, 'spiderCrack');
    at(0.8, 'spiderCrack');
    if (at(1.3, 'spiderGone')) {
      this.jolt = 12;
      this.cloth.drum(this.spider!.x, this.spider!.z, 26, 5);
    }
  }
  frame(look: Look, half: number): Frame {
    const f = this.scene(look, half);
    if (this.spider || this.horde.part > 1) f.soon = ROUNDS;
    if (!this.slowed) return f;
    /* Time stands still: him from all sides, everything else as it hangs. */
    const q = this.slow!.picture,
      at = this.see(this.x, this.z, this.hero.y),
      beast = f.fabric!.beast,
      d = f.limbs.data;
    const [X, Z] = this.slow!.off;
    if (beast && X * X + Z * Z > 0.01) {
      /* Copies: her pose may be kept for the next picture. */
      const off = <T extends { model: Float32Array }>(b: T): T => {
        const model = new Float32Array(b.model);
        model[12] += X;
        model[14] += Z;
        return { ...b, model };
      };
      beast.bones = beast.bones.map(off);
      beast.ghosts = beast.ghosts.map(g => ({ ...g, bones: g.bones.map(off) }));
      beast.at[0] += X;
      beast.at[2] += Z;
    }
    if (q.before)
      for (let i = 0; i < f.limbs.n * 12; i += 12) {
        d[i + 2] += 50;
        d[i + 6] += 50;
      }
    f.sprites = [
      {
        sheet: ROUNDS,
        or: f.sprites,
        frame: q.frame,
        x: at.x,
        y: at.y,
        z: 44,
        scale: 1.05 * at.k,
        mirror: this.slow!.side,
        glow: f.sprites[0]?.glow ?? 0.8,
      },
    ];
    f.shake = f.shake!.map(v => v * q.shakes) as [number, number];
    return f;
  }
  /** How far something lies before the lens. */
  private deep(x: number, y: number, z: number) {
    const { eye: e, back: b } = this.camera;
    return (e[0] - x) * b[0] + (e[1] - y) * b[1] + (e[2] - z) * b[2];
  }
  private scene(look: Look, _half: number): Frame {
    const C = colours('unseen'),
      t = this.time,
      h = this.hero,
      cam = this.camera,
      m = this.marks,
      H = this.horde,
      hot = lin(DANGER),
      ice = lin('#59e6ff');
    m.clear();
    this.none.n = 0;
    void look;
    // He is drawn round his own feet, and what he fired where it is seen from here, in his measure.
    const sunk = this.fell ? min(1, this.fell.t / 0.9) : 0,
      foot = this.see(this.x, this.z, -26 * sunk),
      K = foot.k * (1 - 0.93 * sunk * sunk),
      flat = (x: number, z: number, y: number): [number, number] => {
        const p = this.see(x, z, y);
        return [(p.x - foot.x) / K, (p.y - foot.y) / K];
      };
    h.x = 0;
    const slowed = this.slowed,
      shots = (slowed ? this.shots.filter(s => this.deep(s.x, 20, s.y) > 19) : this.shots).map(s => {
        const y = (s as Pulse & { high: number }).high,
          a = flat(s.x, s.y, y),
          b = flat(s.x + s.vx * 0.02, s.y + s.vy * 0.02, y);
        return {
          ...s,
          x: a[0],
          y: a[1],
          vx: (b[0] - a[0]) * 50,
          vy: (b[1] - a[1]) * 50,
          tail: s.tail?.map(q => flat(q[0], q[1], y)),
        };
      });
    const kit = {
      drops: (slowed ? [] : this.kit.drops).map(d => {
        const [x, y] = flat(d.x, d.y, 0);
        return { ...d, x, y };
      }),
      bursts: this.kit.bursts.map(b => {
        const [x, y] = flat(b.x, b.y, 9);
        return { ...b, x, y };
      }),
      bomb: this.kit.bomb,
      at: flat(...this.kit.at, 0),
    } as unknown as Arsenal;
    h.shots = shots;
    h.build(this.limbs, 0, 0);
    h.shots = [];
    this.foeLimbs.n = 0;
    for (const g of this.gouts) {
      const p = this.see(g.x, g.z);
      if (abs(p.x) < 250) g.s.draw(this.foeLimbs, p.x, p.y);
    }
    drawKit(kit, this.limbs, m, shots, 0, 0, t);
    const sprites = h.sprites(t, 0, 0),
      l: Light[] = [],
      put = (x: number, y: number, z: number, range: number, color: number[], k: number, air: number) => {
        if (l.length < 8) l.push({ at: [foot.x + x * K, foot.y + y * K, z], range: range * K, color, k, air });
      };
    put(h.dir * 8, h.y + 34, 60, 90, ice, 2.6 + 0.35 * h.heat, 0.05);
    put(-40, h.y + 90, 50, 200, lin('#b8a8ff'), 1.5, 0.02);
    for (const [x, y, range, k, air] of blazeLights(this.blaze, this.x, this.z))
      put(...flat(x, y, 18), 46, range, ice, k, air * 0.4);
    for (const [x, y, range, k, air] of kitLights(kit, h)) put(x, y, 60, range, ice, k, air * 0.4);
    const d = this.limbs.data;
    for (let i = 0; i < this.limbs.n * 12; i += 4) {
      if (i % 12 === 8) continue;
      d[i] = foot.x + d[i] * K;
      d[i + 1] = foot.y + d[i + 1] * K;
      d[i + 3] *= K;
    }
    for (let i = 0, a = m.data; i < m.n * 8; i += 8) {
      a[i + 1] = foot.x + a[i + 1] * K;
      a[i + 2] = foot.y + a[i + 2] * K;
      a[i + 3] *= K;
    }
    for (const s of sprites) {
      s.x = foot.x + s.x * K;
      s.y = foot.y + s.y * K;
      s.scale *= K;
    }
    const j = this.still ? 0 : this.jolt,
      focus = this.see(this.x, this.z, 22),
      [n, behind, under] = this.crowd(),
      s = this.spider,
      back = cam.back,
      eye = cam.eye;
    const shocks = this.still
      ? []
      : this.shocks.map(q => {
          const p = this.see(q.x, q.z);
          return { x: p.x, y: p.y, radius: 8 + 330 * (1 - Math.exp(-q.t * 2.6)), push: q.push * (1 - q.t / 0.9) ** 2 };
        });
    return {
      waves: shocks,
      fabric: {
        data: this.cloth.data,
        nx: NX,
        nz: NZ,
        at: [this.cloth.ox, this.cloth.oz, CELL],
        pv: cam.pv,
        back: [...cam.back],
        hero: [this.x, this.z],
        stirs: this.moving(),
        holes: H.spires(this.x, this.z, 300)
          .sort((a, b) => hypot(a.x - this.x, a.z - this.z) - hypot(b.x - this.x, b.z - this.z))
          .slice(0, 8)
          .map(s => [s.x, s.z, s.r * PULL.reach, s.r]),
        storm: this.storm,
        field: {
          web: [this.blow3[0], this.blow3[1], this.blow3[2] < 0 ? 0 : this.time - this.blow3[2] + 0.001, this.glow],
          bass: this.bass,
          mood: this.mood,
          mid: [...this.mid, this.tide],
          ring: this.ring,
          eye: [...cam.eye],
          steps: Array.from({ length: 18 }, (_, i) => this.trod[this.trod.length - 1 - i] ?? [0, 0, 0, 0]).flatMap(
            ([x, z, t, k]) => [x, z, this.time - t, k],
          ),
          lull: this.lull,
          themes: this.themes,
          worn: this.cloth.worn,
          tune: this.tune,
          beat: this.beat,
          trace: this.trace,
          kicks: this.kicks.flat(),
          breath: this.breath,
          leave:
            this.cross >= 0
              ? this.coming >= CROSS.locks
                ? 2
                : leaves(this.cross)
              : this.spider && this.blow3[2] >= 0 && this.time - this.blow3[2] > 1.6
                ? 2
                : 0,
          storm: storm(this.cross),
          gaze: this.gaze.picture(this.still),
          ghosts: this.pulls(),
        },
        hell: this.hell * (1 - 0.8 * this.hush),
        hush: this.hush,
        harp: this.harp,
        rifts: this.spider?.rifts
          .slice(-8)
          .flatMap(r => [r.x, r.z, ease(r.t / 0.14) * (1 - ease((r.t - 0.8) / 0.9)), (r.x * 0.37) % 7]),
        wring: this.wring,
        pool: this.pool,
        ...this.web,
        burst: this.burst ?? undefined,
        feet: s?.act === 'change' ? this.body.soles : undefined,
        leak: this.leak,
        ember: s?.act === 'change' && s.shift.snaps.length ? 1 : 0,
        rose: hot,
        imps: this.imps,
        n,
        behind,
        under,
        beast:
          s && this.body.form > 0.02
            ? {
                bones: [
                  ...(this.body.fallen(s, this.ending) ?? this.body.bones(s)),
                  ...this.body.young(s),
                  ...(s.act === 'change' && s.shift.snaps.length ? this.body.husk(s, s.born) : []),
                ],
                ghosts: [...this.body.pasts(s), ...this.body.ghosts(s), ...this.body.doubles(s, doubles(this.cross))],
                wild: (s.phase / 2 + s.rage * (0.5 + 0.5 * sin(this.time * 9)) * 0.7) * this.body.fire,
                raw: this.body.raw,
                shut: max(this.body.clench, 0.8 * (1 - min(1, this.body.fire)), Fall.cold(this.ending)),
                black:
                  s.act === 'stalk'
                    ? 0.5 * ease(s.t / 0.25)
                    : s.act === 'feint'
                      ? 0.5 * (1 - ease(s.t / 0.1))
                      : s.act === 'change' && s.born >= 0
                        ? 1 - ease((s.born - (s.shift.snaps.length ? 1.1 : 0.35)) / 0.8)
                        : 0,
                at: [s.x, this.body.up, s.z],
                eye: [...eye],
                hole: this.ending > FALL.gives ? [1e5, 1e5, 0.01, 1] : this.body.hole(s),
                near: -((this.x - eye[0]) * back[0] - eye[1] * back[1] + (this.z - eye[2]) * back[2]),
                form: this.body.form,
                gape: this.body.gape,
                flash: s.flash,
                look: [clamp(sin(atan2(this.x - s.x, this.z - s.z) - s.yaw) * 0.3, -0.3, 0.3), 0],
              }
            : null,
      },
      marks: m,
      ...bombLook(
        this.kit,
        { x: this.x, y: this.z - 24 },
        (x, z) => {
          const p = this.see(x, z, 14);
          return [p.x, p.y];
        },
        this.still,
      ),
      time: t,
      cam: 0,
      ground: -9999,
      pieces: [] as Piece[],
      limbs: this.limbs,
      foes: this.foeLimbs,
      sprites,
      lights: l,
      colours: {
        ...C,
        win: [0, 160],
        smoke: BLACK,
        hazeIn: BLACK,
        hazeOut: BLACK,
        veinA: BLACK,
        veinB: BLACK,
        dust: C.dust.map((v: number, i: number) => (i % 3 > 1 ? 0.034 : 0.028)) as typeof C.dust,
      },
      hurt: min(1, this.hurt),
      beat: 0,
      focus: [focus.x, focus.y],
      calm: 0,
      fade:
        this.white > 0
          ? -ease(this.white)
          : clamp(
              max(
                ease(this.dark),
                this.dying ? ease((this.wait - 1.1) / 0.5) : 0,
                this.ending ? ease((this.ending - 5.2) / 1) : 0,
              ),
              0,
              1,
            ),
      shake: [
        sin(t * 91) * j * 0.7 + (this.still ? 0 : this.kick[0]),
        cos(t * 73) * j * 0.5 - (this.still ? 0 : this.kick[1]),
      ],
      scene: {
        meshes: [],
        pv: cam.pv,
        turn: [...cam.right, ...cam.up, ...cam.back],
        eye: cam.eye,
        far: cam.far,
        unit: 108 / (cam.far * TAN),
        lens: TAN,
        sun: [0, 0.2, -0.98] as V3,
        sunSize: 0.2,
        fog: [-150, -420],
        eyes: new Array(9).fill(0),
        unseen: { gaze: [this.x, 20, this.z], reach: 44, open: 0, dark: 1 },
      },
    };
  }
  /** Everything that stands on the cloth, the farthest first. Returns how many, and how many of them are behind him. */
  private crowd(): [number, number, number] {
    const o = this.imps,
      H = this.horde,
      t = this.time;
    let n = 0;
    const put = (x: number, z: number, y: number, kind: number, a: number[], b: number[], big = 1) => {
        const p = this.see(x, z, y);
        if (n >= MOST_IMPS || abs(p.x) > 250 || p.y < -60 || p.y > 240) return;
        o.set([p.x, p.y, p.k * big, kind, ...a, ...b], n++ * 12);
      },
      near = this.see(this.x, this.z).k;
    const e = this.ending,
      w = this.spider;
    const shade = (x: number, z: number, r: number, k: number) => put(x, z, 0.5, 5, [k, 0, 1, 0], [0, 0, r, r * 0.62]);
    if (w && this.body.form > 0.1) {
      const k = this.body.form * (1 - Fall.sunk(e)),
        up = max(0, this.body.high);
      if (!(w.birth! < 1.5 && w.birth !== null)) shade(w.x, w.z, (27 - up * 0.2) * k, 0.8);
      shade(w.x - sin(w.yaw) * 30, w.z - cos(w.yaw) * 30, 24 * k, 0.7);
    }
    if (w) for (const y of w.young) if (y.act !== 'rise') shade(y.x, y.z, 9, 0.7);
    const under = n;
    if (!this.fell) shade(this.x, this.z, 10 - min(4, this.hero.y * 0.05), 0.8);
    for (const f of H.foes)
      if (f.state === 'up' && !((f.dive ?? 0) === 2 || f.dive === 3)) shade(f.x, f.z, KINDS[f.kind].r * 1.15, 0.75);
    // Before it is anything, a wave near him already shows what it wants to be: a ghost of a few points, there and gone again.
    if (!e)
      for (const f of H.foes)
        if (f.state === 'under' && f.kind !== 'knot') {
          const near1 = 1 - (hypot(f.x - this.x, f.z - this.z) - 40) / (small(f.kind) ? 48 : 95);
          if (near1 > 0)
            put(
              f.x,
              f.z,
              0,
              CODE[f.kind],
              [f.seed, 0, 0.22 + 0.3 * min(1, near1) * (0.85 + 0.15 * sin(t * 8 + f.seed * 40)), 0],
              [0, 0, 0, 0],
              SIZES[f.kind],
            );
        }
    /* The slain lie under everything that still stands. */
    for (const { c, ...q } of this.halves)
      put(
        q.x + c.x,
        q.z,
        c.y - c.sunk,
        (q.kind === 'cow' || q.kind === 'king' ? 8 + q.run * 0.4 : CODE[q.kind]) + 32 * q.side,
        /* They stay as bright as the living until they have landed, and only go cold lying there. */
        [
          q.run,
          c.still < 0 ? 0 : min(1, c.still * 2.5) + clamp((c.still - q.lies) / TAKEN.melts, 0, 0.99),
          0,
          max(0, 1 - c.t * 9),
        ],
        [q.way, c.a, c.still >= 0 ? (c.sunk - c.y + c.base) / q.big : -999, q.own],
        q.big,
      );
    const all = H.foes.filter(f => f.state !== 'under' && f.t >= 0).sort((a, b) => a.z - b.z);
    let behind = -1;
    void near;
    /* The more crawlers there are, the darker each: a hundred of them are a dark mass with lights in it, and he still stands out. */ const crowd =
      1 - 0.62 * clamp((all.filter(f => f.kind === 'shade').length - 22) / 110, 0, 1);
    for (const f of all) {
      if (behind < 0 && f.z > this.z) behind = n;
      const k = KINDS[f.kind],
        rise = f.state === 'up' ? 1 : min(1, (f.t * f.at) / k.rise),
        full = f.act === 'coil' ? 1 - max(0, f.at) / (small(f.kind) ? 0.34 : f.kind === 'ram' ? 0.75 : 0.6) : 0,
        strike = f.act === 'strike',
        hop = strike && small(f.kind) ? sin(clamp(1 - f.at / 0.27, 0, 1) * PI) * 9 : 0,
        act = strike ? 1 : ease(full * 1.6),
        run =
          f.state === 'up' && f.act !== 'coil'
            ? f.t * (small(f.kind) ? 2.6 : f.kind === 'ram' ? (strike ? 3.4 : 1.1) : 0.9) + f.seed
            : f.seed,
        shake = f.act === 'coil' && f.kind !== 'gnaw' ? sin(t * 70) * 0.8 * full : 0;
      const loose = f.daze > 0 && f.state === 'up' ? min(1, f.daze * 3) * (0.24 + 0.07 * sin(t * 23 + f.seed * 40)) : 0,
        toss = f.daze > 0.75 ? sin(((f.daze - 0.75) / 0.55) * PI) * 9 : 0;
      if (f.kind === 'cow' || f.kind === 'king') {
        const big = f.kind === 'king',
          wait = CLEAVE.coil * LEVELS[this.level].warn * (big ? 1.6 : 1),
          lift = f.act === 'coil' ? 1 - max(0, f.at) / wait : 0,
          blade =
            f.act === 'coil'
              ? -ease(lift * 2.2)
              : strike
                ? 1 - 2 * (f.at / CLEAVE.lasts) ** 2
                : f.act === 'rest'
                  ? ease(min(1, f.at * 2.2))
                  : 0,
          walks = hypot(f.vx, f.vz) > 6;
        put(
          f.x,
          f.z,
          0,
          8 + f.seed * 0.4,
          [
            walks ? (this.bar * 2) % 1 : 0.25,
            act,
            f.flash > 2 ? 1 : 1 - (f.daze > 0 ? 0.2 : 0),
            f.flash * (big ? 0.35 : 0.8),
          ],
          [
            f.act === 'coil' || strike ? (f.dx < 0 ? -1 : 1) : this.x < f.x ? -1 : 1,
            strike ? 1 : f.act === 'coil' ? 0.25 + 0.75 * lift : 0,
            blade,
            big ? 1 : 0,
          ],
          SIZES[f.kind],
        );
        continue;
      }
      if (f.kind === 'reaper') {
        const way = f.way ?? 'slash',
          q = REAP[way],
          lift = f.act === 'coil' ? 1 - max(0, f.at) / (q.coil * LEVELS[this.level].warn) : 0,
          arms =
            f.act === 'coil'
              ? 0.62 * ease(min(1, lift * 2.4))
              : way === 'call'
                ? f.act === 'walk'
                  ? 0
                  : 0.62 * (strike ? 1 : clamp(f.at * 3, 0, 1))
                : strike || (f.act === 'rest' && f.at > 0.3)
                  ? 1
                  : f.act === 'rest'
                    ? 0.2
                    : 0,
          held = f.act === 'coil' || strike;
        put(
          f.x,
          f.z,
          strike && way === 'pounce' ? 9 * sin(PI * clamp(f.at / q.lasts, 0, 1)) : 0,
          CODE.reaper,
          [f.t * 0.55 + f.seed, arms, rise, f.flash * (bare(f) ? 0.45 : 0.12)],
          [
            (held ? f.dx : this.x - f.x) < 0 ? -1 : 1,
            way === 'call' ? 0 : strike ? 1 : f.act === 'coil' ? max(0, lift - 0.35) * 1.3 : 0,
            0,
            bare(f) ? 1 : 0.12,
          ],
          SIZES.reaper,
        );
        continue;
      }
      if (f.kind === 'spitter') {
        const held = f.act !== 'walk',
          lift = f.act === 'coil' ? 1 - max(0, f.at) / (SPEW.coil * LEVELS[this.level].warn) : 0,
          // It fills for most of the time; only at the very end the neck snaps forward.
          pose =
            f.act === 'coil'
              ? 0.05 + 0.7 * ease(min(1, lift * 1.7))
              : strike
                ? 1
                : f.act === 'rest'
                  ? 0.6 * (f.at / 0.3)
                  : 0;
        put(
          f.x + (f.act === 'coil' ? sin(t * 60) * 0.5 * lift : 0),
          f.z,
          max(0, toss),
          CODE.spitter,
          [
            f.t * 0.9 + f.seed,
            pose,
            rise - (f.daze > 0 && f.state === 'up' ? min(1, f.daze * 3) * 0.2 : 0),
            f.flash * 0.5,
          ],
          [(held ? f.dx : this.x - f.x) < 0 ? -1 : 1, f.act === 'coil' ? lift : strike ? 1 : 0, 0, f.seed],
          SIZES.spitter,
        );
        continue;
      }
      if (f.kind === 'hunter' && f.dive) {
        // Under the field only the splinters of its back and the ridge of its skull cut through. Where it stops it rises, its edges turning to the colour of what hurts, and then it is out.
        const u =
            f.dive === 1
              ? 1 - max(0, f.at) / BURROW.sinks
              : f.dive === 2
                ? 1
                : f.dive === 3
                  ? 1 - 0.28 * ease(1 - max(0, f.at) / BURROW.swells)
                  : 0,
          deep = 33 * ease(u),
          heat = f.dive === 3 ? 1 - max(0, f.at) / BURROW.swells : f.dive === 4 ? 1 : 0;
        put(
          f.x + (f.dive === 3 ? sin(t * 75) * 1.1 * heat : 0),
          f.z,
          f.dive === 4 ? 13 * sin(PI * 0.5 * clamp(1 - f.at / BURROW.bursts, 0, 1)) : -deep * SIZES.hunter,
          CODE.hunter,
          [f.t * 2.2 + f.seed, f.dive === 4 ? 1 : f.dive === 1 ? 0.3 * sin(PI * u) : 0, 1, f.flash * 0.5],
          [f.dx < 0 ? -1 : 1, heat, -deep, f.seed],
          SIZES.hunter,
        );
        continue;
      }
      if (f.kind === 'hunter') {
        const held = f.act === 'coil' || f.act === 'strike' || f.act === 'rest',
          lift = f.act === 'coil' ? 1 - max(0, f.at) / (PACK.coil * LEVELS[this.level].warn) : 0,
          gone = 1 - f.at / PACK.lasts,
          open =
            f.act === 'coil'
              ? 0.49 * ease(min(1, lift * 2))
              : strike
                ? min(1, 0.5 + gone * 2.2)
                : f.act === 'rest' && !f.daze
                  ? f.at > 0.3
                    ? 1
                    : 0.5 + f.at * 1.6
                  : 0;
        put(
          f.x,
          f.z,
          strike ? 7 * sin(PI * clamp(gone, 0, 1)) : max(0, toss),
          CODE.hunter,
          [
            f.t * (f.out ? 1.9 : 1) + f.seed,
            open,
            rise - (f.daze > 0 && f.state === 'up' ? min(1, f.daze * 3) * 0.2 : 0),
            f.flash * 0.5,
          ],
          [
            (held ? f.dx : this.x - f.x) < 0 ? -1 : 1,
            strike ? 1 : f.act === 'coil' ? max(0, lift - 0.3) * 1.4 : 0,
            0,
            f.seed,
          ],
          SIZES.hunter,
        );
        continue;
      }
      if (f.kind === 'shade') {
        const q = f.long ? RUSH : GRIP,
          up =
            f.act === 'coil'
              ? 1 - max(0, f.at) / (q.coil * LEVELS[this.level].warn)
              : strike
                ? 1
                : f.act === 'rest'
                  ? max(0, 1 - (q.rest - f.at) * 3.5)
                  : 0;
        put(
          f.x,
          f.z,
          0,
          CODE[f.kind],
          [
            f.t * 0.5 + f.seed,
            ease(up),
            rise - (f.daze > 0 && f.state === 'up' ? min(1, f.daze * 3) * (0.3 + 0.1 * sin(t * 23 + f.seed * 40)) : 0),
            f.flash * 0.7,
          ],
          [
            this.x < f.x ? -1 : 1,
            strike ? 1 : f.act === 'coil' ? max(0, up - 0.45) * 1.2 : 0,
            0,
            crowd * (0.62 + 0.38 * f.seed),
          ],
          SIZES.shade,
        );
        continue;
      }
      if (f.kind === 'knot') {
        put(f.x, f.z, 0, 7, [(t * 0.3) % 1, 1 - f.hp / k.hp, rise, f.flash], [0, 0, 0, 0], SIZES.knot);
        continue;
      }
      put(
        f.x + shake,
        f.z,
        hop + max(0, toss),
        CODE[f.kind],
        [run % 1, act, min(1, rise) - loose, f.flash],
        [
          0,
          act,
          strike ? 1 : f.act === 'coil' ? full * 0.7 : 0,
          spent(f) ? min(1, (CHARGE.rest - f.at) * 7, f.at * 5) : 0,
        ],
        SIZES[f.kind],
      );
    }
    for (const q of [...this.shades].sort((a, b) => a.z - b.z)) {
      if (behind < 0 && q.z > this.z) behind = n;
      put(q.x, q.z, 0, 9 + q.who, [q.t, q.act, q.rise, q.flash], [q.left ? -1 : 1, q.hot, q.fall, 1], q.big);
    }
    if (behind < 0) behind = n;
    for (const q of this.husks)
      if (q.kind === 'shade' || q.kind === 'reaper' || q.kind === 'hunter' || q.kind === 'spitter')
        put(
          q.x,
          q.z,
          0,
          CODE[q.kind],
          [q.run, 0, 1, max(0, 1 - q.t * 9)],
          [1, 0, min(1, q.t / q.life), 1],
          SIZES[q.kind],
        );
      else
        put(
          q.x,
          q.z,
          2 + 26 * q.t,
          CODE[q.kind],
          [q.run, 0, 0.82 - (0.8 * q.t) / q.life, max(0, 1 - q.t * 9)],
          [q.kind === 'cow' || q.kind === 'king' ? 1 : 0, 0, 0, q.kind === 'king' ? 1 : 0],
          SIZES[q.kind],
        );
    for (const b of H.bolts) {
      if (b.to) {
        // In the air: it leaves the mouth, and falls on him. Its shadow runs along the ground to where it comes down.
        const k = b.t / b.falls!,
          y = 20 * (1 - k) + 46 * sin(PI * k) + 4 * k,
          k2 = k + 0.04,
          y2 = 20 * (1 - k2) + 46 * sin(PI * k2) + 4 * k2,
          p = this.see(b.x, b.z, y),
          q = this.see(b.x + b.vx * 0.04 * b.falls!, b.z + b.vz * 0.04 * b.falls!, y2);
        put(b.x, b.z, 0.5, 5, [0.9, 0, 1, 0], [0, 0, 9 - 3 * sin(PI * k), 5.5 - 2 * sin(PI * k)]);
        put(b.x, b.z, y, 3, [1, 0, 1, 0], [atan2(q.y - p.y, q.x - p.x), 1, 0, 0], 1.7);
        continue;
      }
      const p = this.see(b.x, b.z, 12),
        q = this.see(b.x + b.vx * 0.05, b.z + b.vz * 0.05, 12);
      put(b.x, b.z, 0.5, 5, [0.5, 0, 1, 0], [0, 0, 5, 3]);
      put(b.x, b.z, 12, 3, [0, 0, 1, 0], [atan2(q.y - p.y, q.x - p.x), 1, 0, 0]);
    }
    for (const q of this.motes)
      put(q.x, q.z, q.y, 4, [1 - q.t / q.life, 0, 1, 0], [atan2(q.vy - q.vz * 0.7, q.vx), 0, 0, 0]);
    return [n, behind, under];
  }
}
export const parts = PARTS;

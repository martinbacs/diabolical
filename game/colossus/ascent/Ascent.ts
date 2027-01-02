// The ascent: the giant tips its arm to shake him off, and he climbs it while its free hand stabs at him. Act 2's road (Climb.ts) leads into it, and it ends on the halo.
// Rules are in rules.ts. This joins them to the hero, moves the camera and draws. Colossus.ts holds it while it plays; it can also run on its own (tests/pages/ascent.html).
import type { World } from '../../../engine/core/Stage';
import type { Mesh } from '../../../engine/renderer/Deep';
import type { Frame, Light, Piece, Sky } from '../../../engine/renderer/Renderer';
import type { Look } from '../../../engine/renderer/settings';
import { Arsenal, type Field } from '../../Arsenal';
import { Blood, flattenBlood } from '../../Blood';
import { colours } from '../../Encounter';
import { Marks } from '../../Marks';
import { FAIR, type Cheats } from '../../admin/cheats';
import { Clear } from '../../clear';
import { LEVELS, clamp, ease, type Event, type Level, type Target } from '../../combat';
import { ARM } from './carvings';
import { Halt } from '../../halt';
import { THEMES, lin } from '../../levels/themes';
import { Hero, SHOULDER, type Keys } from '../../player/Hero';
import { Limbs } from '../../player/Limbs';
import { bombLook, drawKit, kitLights } from '../../player/shots';
import * as Giant from '../giant';
import { GAPS } from '../CrownFight';
import { Camera, add, between, mixShot, onArm, type Pose, type Shot, type Spot, type V3 } from '../space';
import { MENDS, mend } from '../../life';
import { BATS, Flank, OFF } from './Flank';
import { drawBat } from './beasts';
import * as Grasp from './Grasp';
import { reach as hand } from './Reach';
import { sac, scythe, type Held } from './Scythe';
import { SNAP, remains, shot as snapShot, snapping } from './Snap';
import { BAT, bat, flutter, type Bat } from './Bats';
import { type Nail, Ascent as Rules, BONE, COMB, NAIL, POUR, RAGE, RIP, WAVE, calls, out, stuck } from './rules';
import { Skip } from '../../skip';
import { AGAIN, END as SUMMIT, FLANK, FOOT, HALF, PACE, RESTS, ROUND, TEMPERS, TOP } from './shape';
const { sin, cos, max, min, abs, PI } = Math;
export const FILES: Record<string, string> = {
  ...Giant.FILES,
  ...Object.fromEntries(
    Object.entries(
      import.meta.glob<string>('../../../assets/ascent/*.bin', {
        eager: true,
        query: '?url',
        import: 'default',
      }),
    ).map(([p, u]) => [p.split('/').pop()!.replace('.bin', ''), u]),
  ),
};
/** Where what happens has a sound by another name. */
export const SOUND: Record<string, string> = {
  nailDraw: 'handRise',
  nailIn: 'fingerStab',
  boneBreak: 'boneOut',
  chip: 'boneChip',
  hold: 'climbHold',
  catch: 'climbCatch',
  flex: 'armFlex',
  handNear: 'warnHand',
  beckon: 'bone',
  handGone: 'clawLeave',
  feint: 'clawMiss',
  over: 'close',
  pressed: 'vesselSpit',
  palmFall: 'handSlap',
  squeeze: 'bone',
  giantHurt: 'giantRoar',
  fling: 'throw',
  nailDrag: 'handScrape',
  strain: 'palmTear',
  crack: 'boneOut',
  snapped: 'fingerCut',
  roar: 'giantRoar',
  skid: 'bone',
  pour: 'vesselSpit',
  spatter: 'vesselSpit',
  shaken: 'clawMiss',
  enraged: 'giantRoar',
  tipOver: 'worldTurn',
  digIn: 'clawBite',
  reached: 'landHalo',
  deep: 'clawBite',
  rage: 'giantRoar',
  batOut: 'vesselSpit',
};
/** Heard only by the picture. */
const MUTE = new Set(['nailCome', 'close']);
/** Where the skin is in the picture when the arm is seen from the side. */
const WALL = -ROUND;
/** How the arm is held before and while he climbs. */
const REST: Pose = { fore: 0, elbow: 0.82 };
export const UP: Pose = { fore: PI / 2, elbow: -0.5 };
/** From the road on the ridge to the middle of its side, and out to the skin he holds on to. */
const SIDE = 150,
  FRONT = 190;
/** When, in seconds: it begins to tip, he loses his footing and falls back along all of the arm that he has run, goes over its edge, digs in, can play. */
export const TIP = { from: 0.9, fall: 1.55, slide: 3.1, dig: 4.3, end: 5.6 };
/** Where he stands on the road when it tips, where its camera is and what it shows. */
export interface Road {
  x: number;
  cam: number;
  shot: Shot;
  dir: number;
}
/** In so many seconds the picture of the road becomes the picture of the climb. */
const ROAD = 1.3;
const NEAR: Shot = { half: 124, x: 0, y: 52, yaw: 0, pitch: -0.07, roll: 0 },
  FAR: Shot = { half: 2500, x: 1250, y: 500, yaw: 0, pitch: 0, roll: 0 };
/** The side of the arm: he is right of the middle, because what comes at him comes from the left. */
const SIDE_SHOT: Shot = {
  half: 124,
  x: -64,
  y: 52,
  yaw: 0,
  pitch: -0.05,
  roll: 0,
};
/** The twist, in seconds: it winds up, it throws itself round, he can play. */
export const TWIST = { wind: 0.5, go: 1.15, round: 2.05, end: 3.3 };
/** The way a nail points back to the hand: to the right, a little up and towards us. And how the finger lies. */
/** How the finger that gets stuck is turned: its tip to the left and into the wall. */
const PROFILE: [V3, V3, V3] = [
  [-0.8, 0, -0.6],
  [0, 1, 0],
  [0.6, 0, -0.8],
];
const BACK: V3 = [0.36, 0.17, 0.92],
  S: V3 = [0.62, 0.26, 0.74],
  X: V3 = (() => {
    const d = S[0] + 0.25 * S[1],
      v: V3 = [1 - S[0] * d, 0.25 - S[1] * d, -S[2] * d],
      l = Math.hypot(...v);
    return [v[0] / l, v[1] / l, v[2] / l];
  })(),
  Z: V3 = [X[1] * S[2] - X[2] * S[1], X[2] * S[0] - X[0] * S[2], X[0] * S[1] - X[1] * S[0]],
  SIZE = 0.85;
/** The skin curves away from him towards both edges of the arm: how deep it lies there and how far it has turned. */
const round = (x: number): [number, number, number] => {
  const a = abs(x);
  return a < 90 ? [x, 0, 0] : a < 130 ? [x, -9, 0.3 * Math.sign(x)] : [149 * Math.sign(x), -38, 1 * Math.sign(x)];
};
/** So many burst out of it while the arm turns. */
const SWARM = 14;
/** The wound that it tore in its rage, against any other. */
const BIG = 1.9;
type Scene = 'tip' | 'climb' | 'twist' | 'snap' | 'top' | 'won';
/** The end: how many seconds into it its parts begin, see Grasp.ts. */
const END = Grasp.AT.end;
/** The last resting point of the whole climb. */
const LASTS = RESTS.length + TEMPERS - 1;
/** So much of what he climbs he also rises past what lies behind: it is the same forearm twice. */
const PASSES = 1 - AGAIN / SUMMIT,
  /** While the claw lives he comes ever nearer to this height on the giant, and never gets there. */
  ALMOST = SUMMIT - 520,
  /** And about here the arm turns. */
  TURNED = FLANK * PACE;
export class Ascent implements World {
  time = 0;
  pointer: [number, number] | null = null;
  onHit: (x: number, y: number, cold?: 1 | 2 | 3 | 4) => void = () => {};
  readonly places = ARM;
  readonly meshes = FILES;
  readonly skies: Sky[] = ['storm'];
  readonly hero = new Hero();
  readonly kit: Arsenal;
  cheats: Cheats = FAIR;
  still = false;
  health: number;
  deaths = 0;
  seconds = 0;
  heard: Event[] = [];
  readonly boss = null;
  scene: Scene = 'climb';
  since = 0;
  rules: Rules;
  /** The second half, once the arm has twisted. */
  flank: Flank | null = null;
  /** How far the arm has twisted, in radians, and how far from the plane of the front he is for it. */
  private twist = 0;
  private plane = 0;
  readonly camera = new Camera();
  private shot: Shot = NEAR;
  private cam: [number, number] = [0, 0];
  private pose: Pose = UP;
  /** The world place of 0,0 on the skin, and its axes. */
  private o: V3 = [0, 0, 0];
  private ax: [V3, V3, V3] = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ];
  /** How deep behind the skin's plane he is: only while he slides over the edge of the arm. */
  private deep = 0;
  private events: Event[] = [];
  private field: Field;
  private target: Target;
  private halt = new Halt();
  private clear = new Clear();
  private limbs = new Limbs();
  private foeLimbs = new Limbs();
  private marks = new Marks(300);
  private gore = new Blood();
  private gouges: { x: number; y: number; a: number; t: number }[] = [];
  private stepped = 0;
  private hand = 0;
  private raked = 0;
  /** Made anew for every scene. */
  private skip = new Skip();
  private heldOn: [number, number] = [0, 0];
  private dark = 1;
  private hurt = 0;
  private jolt = 0;
  private wait = 0;
  private road: Road | null = null;
  /** How far up the arm from the foot of the climb he still is while he falls back along it. */
  private far = 0;
  constructor(
    readonly level: Level = 'normal',
    from: {
      rest?: number;
      film?: boolean;
      seed?: number;
      end?: boolean;
      road?: Road;
    } = {},
  ) {
    this.health = this.max;
    const h = this.hero,
      w = this;
    this.rules = new Rules(level, min(from.rest ?? 0, RESTS.length - 1));
    this.kit = new Arsenal(h, from.seed);
    h.sight = 300;
    h.claws = true;
    h.bounds = [-HALF - 34, HALF + 34];
    this.field = {
      hero: h,
      events: this.events,
      floor: (x, y) => this.rules.floor(x, y),
      drops: false,
      get live() {
        return w.scene === 'climb';
      },
      blast: () => {},
      nuke: () => {
        this.jolt = 6;
        for (const n of this.rules.nails) n.t = max(n.t, n.warn + stuck(n));
        this.rules.waves = [];
      },
    };
    this.target = {
      get x() {
        return h.x;
      },
      get y() {
        return h.y;
      },
      get vx() {
        return h.vx;
      },
      get box() {
        return h.box;
      },
      get shots() {
        return h.shots;
      },
      blow: (x, what) => this.blow(x, what),
      get power() {
        return w.cheats.power;
      },
    };
    if (from.film) {
      this.scene = 'tip';
      h.flung = false;
      this.cam = [0, 0];
      if (from.road) {
        this.road = from.road;
        this.dark = 0;
        h.dir = from.road.dir;
      }
      this.slide(0, {});
      /* That step pressed nothing, and must not count as letting go. */
      this.skip = new Skip();
      this.follow(0);
    } else this.hang(from.end ? LASTS : (from.rest ?? 0));
    if (from.end) {
      this.flank!.mode = 'dead';
      this.flank!.goal = h.y + 400;
      this.rise = SUMMIT;
      h.y = this.summit - 39;
      this.cam[1] = h.y;
    }
    this.look();
  }
  get max() {
    return LEVELS[this.level].lives;
  }
  get dying() {
    return this.hero.state === 'dead';
  }
  get finished() {
    return this.scene === 'won';
  }
  get ending() {
    return this.scene === 'top' || this.scene === 'won';
  }
  get song(): 'zone' | null {
    return this.scene === 'climb' || this.scene === 'snap' ? 'zone' : null;
  }
  get checkpoint() {
    return this.flank ? RESTS.length + this.flank.rest : this.rules.rest;
  }
  get ear() {
    return this.hero.x;
  }
  soft(): [number, number, number][] {
    const f = this.flank;
    if (this.scene !== 'climb') return [];
    const j = f?.joint;
    return f
      ? [
          ...(j ? [j] : []),
          ...f.bats.filter(q => q.mode !== 'burst').map((q): [number, number, number] => [q.x, q.y, 12]),
        ].map(([x, y, r]) => [x + WALL, y, r])
      : this.rules.gape
        ? [this.rules.gape]
        : [];
  }
  aim(p: [number, number]): [number, number] {
    const h = this.hero,
      q = this.flatAt(p);
    return [q[0] - h.x, q[1] - h.y - SHOULDER];
  }
  place(x: number, y: number): [number, number] {
    const q = this.show(x, y);
    return [q.x, q.y];
  }
  /** A point on the skin, in the world. */
  private on(x: number, y: number, z = 0): V3 {
    return add(add(add(this.o, this.ax[0], x), this.ax[1], y), this.ax[2], z + this.plane);
  }
  /** The same for what grows on the arm and turns with it: x across its front, z out of its skin. */
  private skin(x: number, y: number, z = 0): V3 {
    const [P, N] = this.turned();
    return add(add(add(add(this.o, this.ax[1], y), this.ax[2], -ROUND), P, x), N, z + ROUND);
  }
  private turned(): [V3, V3] {
    const c = cos(this.twist),
      n = sin(this.twist),
      [P, , N] = this.ax;
    return [add([P[0] * c, P[1] * c, P[2] * c], N, n), add([N[0] * c, N[1] * c, N[2] * c], P, -n)];
  }
  private show(x: number, y: number, z = 0) {
    return this.camera.see(this.on(x, y, z));
  }
  private flatAt([px, py]: [number, number]): [number, number] {
    let x = this.cam[0],
      y = this.cam[1] + 50;
    for (let i = 0; i < 6; i++) {
      const s = this.show(x, y);
      if (s.k <= 0) break;
      x += (px - s.x) / s.k;
      y += (py - s.y) / s.k;
    }
    return [x, y];
  }
  private say(kind: string, x = this.hero.x, y = this.hero.y + 20) {
    this.events.push({ kind, x, y });
  }
  /** He hangs by his claws, at a rest. */
  private hang(rest: number) {
    const h = this.hero,
      far = rest - RESTS.length,
      side = far >= 0,
      /* On the side there is no lost ground: he goes on where he last held on. */
      y = side ? (this.flank ? this.heldOn[1] : this.landing) : RESTS[rest] + (rest ? 14 : 0);
    this.scene = 'climb';
    this.since = 0;
    if (side) {
      if (this.flank) this.flank.again(y);
      else {
        this.flank = new Flank(this.level, far, this.wound[1]);
        this.flank.takes(this.freed.filter(f => f.id < BATS[far]));
        this.freed = [];
      }
      this.rules.nails = [];
      this.rules.waves = [];
      this.twist = PI / 2;
      this.plane = -ROUND;
      h.bounds = [WALL - 420, WALL - OFF];
      this.leapt = false;
      /* only when he begins here */
      if (!this.rise) this.rise = TURNED;
      h.grip = (x, y) => (this.flank!.soft(x - WALL, y) ? 'wall' : null);
      h.floor = () => -Infinity;
    } else {
      /* In the air he never catches hold of a ridge that is just rolling by under him. */
      h.grip = (x, y) => (this.rules.soft(x, y) && (h.on || !this.rules.ridge(y)) ? 'wall' : null);
      h.floor = this.rules.floor;
    }
    h.side = side ? 1 : 0;
    /* He hangs there looking over his shoulder, out at what comes. */
    if (side) h.dir = -1;
    h.flung = false;
    h.shots = [];
    h.rise(side ? WALL - OFF : 0, y);
    h.grounded = false;
    h.on = 'wall';
    h.safe = 1;
    this.heldOn = [h.x, y];
    this.pose = UP;
    this.deep = 0;
    this.cam = [h.x * (side ? 1 : 0.45), y];
    this.shot = side ? SIDE_SHOT : NEAR;
  }
  private blow(from: number, what = 'Something') {
    if (this.scene !== 'climb' || !this.hero.hit(from, this.cheats.immune)) return false;
    this.lose(what);
    return true;
  }
  private lose(what: string) {
    this.cheats.struck?.(what, this.hero.x, this.hero.y);
    if (!this.cheats.immune) this.health--;
    this.hurt = 1;
    this.jolt = 5;
    this.say('hurt');
    if (this.health <= 0) {
      this.hero.die();
      this.wait = 0;
      this.deaths++;
      this.say('death');
    }
  }
  step(dt: number, keys: Keys, half: number) {
    const go = this.halt.pass(keys);
    if (!go) return;
    keys = go;
    if (this.cheats.breath) this.hero.stamina = 1;
    this.events.length = 0;
    this.time += dt;
    this.since += dt;
    if (this.scene !== 'won') this.seconds += dt;
    const h = this.hero,
      r = this.rules;
    this.hurt = max(0, this.hurt - dt * 3);
    this.jolt *= 1 - 6 * dt;
    this.dark = max(0, this.dark - dt * 1.4);
    this.clear.step(dt);
    /* What he shoots at is where it is seen. */
    const open = this.rules.nails.find(n => n.soft && n.struck);
    if (open) {
      const q = this.camera.see(sac(this.stuck(open.x, open.y, out(open), 1)));
      this.rules.sac = this.flatAt([q.x, q.y]);
    }
    h.prey = this.soft();
    if (this.scene === 'tip') this.slide(dt, keys);
    else {
      /* Falling along the skin he catches hold by himself, unless he wants down. */
      const falls =
        !this.leapt && !h.on && !h.grounded && h.vy < -60 && h.state === 'free' && (!!this.flank || !keys.down);
      if (this.scene === 'climb') {
        h.update(
          dt,
          this.flank ? this.outward(keys, falls) : falls ? { ...keys, up: true } : keys,
          max(half, 300),
          this.time,
        );
        if (this.flank) this.aside(dt, keys);
        else this.ahead(dt, keys);
      } else if (this.scene === 'twist') this.twisting(dt, keys);
      else if (this.scene === 'snap') this.snapped(dt, keys);
      else if (this.scene === 'top') this.grasped(dt, keys);
      if (this.scene === 'climb') this.kit.step(dt, keys, this.field);
    }
    for (const g of this.gouges) g.t += dt;
    this.follow(dt);
    this.look();
    for (const e of this.events) this.react(e);
    for (const e of this.events) if (!MUTE.has(e.kind)) this.heard.push(e);
    if (this.heard.length > 200) this.heard.splice(0, 100);
    if (this.dying && (this.wait += dt) > 1.3) {
      this.kit.lose();
      this.kit.clear();
      this.health = this.max;
      r.again();
      this.hang(this.checkpoint);
      this.dark = 1;
      this.say('respawn');
      this.heard.push(...this.events.splice(0));
    }
  }
  /** The first half, on the front of the arm. */
  private ahead(dt: number, keys: Keys) {
    const h = this.hero,
      r = this.rules;
    if (!h.on && h.vy > 0) this.bump(r.roof(h.x, h.y));
    r.step(dt, this.target, !!keys.up && h.on === 'wall', !this.dying, this.events, h.on === 'wall');
    /* The whole arm trembles while a muscle rolls. */
    if (r.waves.some(v => v.t > 0 && !v.spent)) this.jolt = max(this.jolt, 0.9);
    this.cling(dt);
    if (r.done) {
      this.scene = 'twist';
      this.since = 0;
      this.across = h.x;
      this.skip = new Skip();
      h.shots = [];
      const w = r.wounds.find(w => w.big);
      r.wounds = w ? [w] : [];
      this.wound = [w?.x ?? h.x, w?.y ?? h.y + 60];
      this.landing = h.y + 26;
      this.say('giantGroan');
    }
  }
  /** The second half, on its side. The rules count x from the skin. */
  private aside(dt: number, keys: Keys) {
    const h = this.hero,
      f = this.flank!;
    if (h.on === 'wall') {
      this.leapt = false;
      h.x += (WALL - OFF - h.x) * min(1, dt * 14);
      h.dir = -1;
    } else if (this.leapt) {
      /* He has let go, and there is nothing out there. Only his own steering can bring him back. */
      if (h.y < this.heldOn[1] - 170 && !this.dying) {
        this.health = 1;
        h.safe = 0;
        this.lose('Jumped off the arm');
      }
    } else if (!this.dying) {
      /* Struck off it, he hangs on by himself. */
      h.vx = 0;
      h.x = WALL - OFF - 18 * clamp(h.vy / 200, 0, 1);
    }
    const n = this.events.length,
      shots = h.shots;
    h.x -= WALL;
    for (const s of shots) s.x -= WALL;
    f.step(dt, this.target, !this.dying, this.events);
    h.x += WALL;
    for (const s of shots) s.x += WALL;
    for (const e of this.events.slice(n)) e.x += WALL;
    this.cling(dt);
    if (f.snap) {
      this.scene = 'snap';
      this.since = 0;
      this.skip = new Skip();
      this.halt.hold(5);
      this.jolt = max(this.jolt, 4);
      if (f.snap.stuck) this.since = SNAP.in;
      else this.say('nailDraw');
      return;
    }
    if (f.done) {
      this.scene = 'top';
      this.since = 0;
      h.shots = [];
      h.vx = h.vy = 0;
      this.say('reached');
      this.skip = new Skip();
    }
  }
  /** What he can do on the side: he aims out into the air, or up and down along the arm, never into it, and a leap carries him away from it. */
  private outward(keys: Keys, falls: boolean): Keys {
    const h = this.hero,
      k: Keys = falls ? { ...keys, up: true, down: false } : { ...keys },
      held = h.on === 'wall';
    if (k.aim) {
      const [x, y] = k.aim;
      if (abs(y) > 14) this.along = Math.sign(y);
      /* not nearer to the wall than his rifle is when it points straight along it */
      if (x > -22) k.aim = [-22, this.along * max(60, abs(y))];
    }
    if (held) {
      k.right = k.left = false;
      if (k.jump && !this.pressed) {
        this.leapt = true;
        k.left = true;
      }
    } else if (this.leapt) {
      if (!k.right) k.left = true;
      else if (h.x > WALL - 38) k.up = true;
    }
    this.pressed = !!keys.jump;
    return k;
  }
  /** He has jumped off the side of the arm. Which way along the skin he last aimed. */
  private leapt = false;
  private along = 1;
  private pressed = false;
  /** The finger that had enough is snapped off. He only watches, nothing can touch him, and no try ever shows it again. Holding jump skips it. */
  private snapped(dt: number, keys: Keys) {
    const h = this.hero,
      f = this.flank!,
      s = f.snap!,
      now = (at: number) => this.since >= at && this.since - dt < at;
    if (this.skip.step(dt, keys)) this.since = max(this.since, SNAP.end);
    h.shots = h.shots.filter(q => !q.dead && q.x < WALL);
    h.vx = 0;
    h.update(dt, h.on ? { aim: [-120, 40] } : { up: true }, 300, this.time);
    h.x += (WALL - OFF - h.x) * min(1, dt * 14);
    this.cling(dt);
    f.idle(dt);
    const t = this.since,
      [kx, ky] = this.gives;
    if (now(SNAP.in) && !s.stuck) {
      this.say('nailIn', WALL - 4, s.y);
      f.holes.push({ y: s.y, t: 0, id: s.i + 40 });
      this.jolt = 8;
      this.halt.hold(4);
    }
    if (now(SNAP.pull)) this.say('strain', kx, ky);
    if (t > SNAP.pull && t < SNAP.off) this.jolt = max(this.jolt, 0.8 + 0.9 * ease((t - SNAP.pull) / 1));
    if (now(SNAP.crack)) {
      this.say('crack', kx, ky);
      this.jolt = 5;
      this.halt.hold(4);
    }
    if (now(SNAP.off)) {
      this.say('snapped', kx, ky);
      this.jolt = 11;
      this.halt.hold(8);
    }
    if (now(SNAP.roar)) this.say('roar', kx, ky);
    if (t >= SNAP.end) {
      f.broken(h.y);
      this.from = [this.cam[1], this.rise];
      this.scene = 'climb';
      this.since = 0;
      h.safe = max(h.safe, 0.6);
    }
  }
  /** Where the knuckle gives, in the last picture. */
  private gives: [number, number] = [WALL - 200, 0];
  private bump(top: number) {
    const h = this.hero;
    if (h.y <= top) return;
    h.y = top;
    h.vy = 0;
    this.say('skid', h.x, h.y + 38);
  }
  /** The arm winds up and throws itself round to shake him off. He hangs on, and when it stops he is on its side. Holding jump skips it, and dying never brings it back. */
  private twisting(dt: number, keys: Keys) {
    const h = this.hero,
      T = TWIST,
      now = (at: number) => this.since >= at && this.since - dt < at;
    if (this.skip.step(dt, keys) && this.since < T.round) this.since = T.round;
    const t = this.since,
      go = clamp((t - T.go) / (T.round - T.go), 0, 1),
      over = t > T.round ? 0.1 * Math.exp(-5 * (t - T.round)) * sin(11 * (t - T.round)) : 0;
    if (now(T.wind)) this.say('flex');
    if (now(T.go)) {
      this.say('tipOver');
      this.jolt = 7;
    }
    if (now(T.round)) {
      this.say('catch');
      this.jolt = 9;
      this.halt.hold(4);
    }
    this.twist = -0.2 * ease((t - T.wind) / 0.55) * (1 - go) + (PI / 2) * go * go * (3 - 2 * go) + over;
    const c = cos(this.twist),
      n = sin(this.twist);
    h.grip = () => 'wall';
    h.vx = h.vy = 0;
    h.on = 'wall';
    h.bounds = [-400, 400];
    h.update(dt, {}, 300, this.time);
    const front = this.across * (1 - go);
    h.x = front * c - (ROUND + OFF * go) * n;
    this.plane = -ROUND + ROUND * c + front * n;
    h.side = this.twist > 0.75 ? 1 : 0;
    h.y += (this.landing - h.y) * min(1, dt * (t > T.go ? 2.2 : 0));
    if (t > T.go && t < T.round && (this.raked += 90 * dt) > 7) {
      this.raked = 0;
      for (const s of [-1, 1]) this.gouge(front + s * 6, h.y + 33, 0.5 * s);
    }
    this.swarm(dt, go);
    if (t >= T.end) {
      const shot = this.shot,
        cam = this.cam;
      this.hang(RESTS.length);
      this.health = mend(this, MENDS.side);
      this.shot = shot;
      this.cam = cam;
      h.safe = 0;
    }
  }
  /** The claw is pulled out of the wound, and what lived in there comes after it: a whole swarm, and the first of them stay. Nothing of it can touch him yet. */
  private swarm(dt: number, go: number) {
    const h = this.hero,
      t = this.since,
      from = TWIST.wind + 0.15,
      [n] = this.rules.nails;
    if (n) n.t += dt;
    if (n && n.t - n.warn > stuck(n) + n.lift) this.rules.nails = [];
    const at = h.x + OFF * go;
    for (let i = 0; i < SWARM; i++) {
      const when = from + i * 0.06;
      if (t < when || t - dt >= when) continue;
      if (!i) this.say('batOut', this.wound[0], this.wound[1]);
      const b = bat(i, i % BAT.at.length, this.wound[1]);
      b.x = this.wound[0] - at;
      if (i >= BATS[0]) {
        /* to all sides, and never seen again */
        const a = i * 2.4;
        b.vx = 560 * cos(a);
        b.vy = 430 * sin(a) + 160;
      }
      this.freed.push(b);
    }
    for (const b of this.freed) {
      flutter(b, this.target, this.level, dt, [], [], false, true);
      if (b.id >= BATS[0]) {
        b.mode = 'burst';
        b.vx *= 1 + 2.4 * dt;
        b.vy *= 1 + 2.4 * dt;
        if (b.t > 2.2) b.gone = true;
      }
    }
    this.freed = this.freed.filter(b => !b.gone);
  }
  /** Where on the front he hung when the arm began to twist, how high he is when it stops, and the wound that made it. */
  private across = 0;
  private landing = FLANK;
  private wound: [number, number] = [0, FLANK + 62];
  /** What has burst out of it while the arm turns. */
  private freed: Bat[] = [];
  /** His hands leave marks, and a fall that nobody stops ends where he last held on. */
  private cling(dt: number) {
    const h = this.hero;
    if (h.on === 'wall') {
      this.heldOn = [h.x, h.y];
      if (h.caught.t <= dt * 1.5 && h.caught.v > 90) {
        this.say('catch');
        this.jolt = max(this.jolt, min(5, h.caught.v / 80));
      }
      /* While his claws still rake down, all of them leave their marks. */
      if (h.caught.t < 0.5 && h.vy < -50 && (this.raked += -h.vy * dt) > 7) {
        this.raked = 0;
        for (const s of [-1, 1]) this.gouge(this.onSkin + s * 6, h.y + 33, 0.03 * s);
      }
      const d = Math.hypot(h.vx, h.vy) * dt;
      if ((this.stepped += d) > 13) {
        this.stepped = 0;
        this.hand = 1 - this.hand;
        this.gouge(this.onSkin + (this.hand ? 6 : -6), h.y + 33 + 3 * this.hand, 0.25 * (this.hand ? 1 : -1));
        this.say('hold');
      }
    } else if (!this.dying && !this.leapt && h.y < this.heldOn[1] - 210) {
      h.safe = 0;
      this.lose('Lost his grip');
      if (this.health > 0) {
        h.rise(this.heldOn[0], this.heldOn[1]);
        h.grounded = false;
        h.on = 'wall';
      }
    }
  }
  /** Where he is across the skin. */
  private get onSkin() {
    return this.flank ? 0 : this.hero.x;
  }
  private gouge(x: number, y: number, a: number) {
    this.gouges.push({ x, y, a, t: 0 });
    if (this.gouges.length > 90) this.gouges.shift();
  }
  /** How much of the way back he has fallen, after this share of the time. */
  private onSkinOf(f: number) {
    return f * f * (1.9 - 0.9 * f);
  }
  /** The arm tips, he loses his footing, slides over its edge and digs his claws in. Holding jump skips it. */
  private slide(dt: number, keys: Keys) {
    const h = this.hero,
      t = this.since,
      now = (at: number) => t >= at && t - dt < at;
    if (this.skip.step(dt, keys) && t < TIP.dig) this.since = TIP.dig;
    if (now(0.25)) this.say('giantGroan');
    if (now(TIP.from)) {
      this.say('tipOver');
      this.jolt = 5;
    }
    const k = ease((this.since - TIP.from) / (TIP.slide + 0.2 - TIP.from));
    this.pose = {
      fore: REST.fore + (UP.fore - REST.fore) * k,
      elbow: REST.elbow + (UP.elbow - REST.elbow) * k,
    };
    const u = ease((this.since - TIP.slide) / (TIP.dig - TIP.slide)),
      a = (PI / 2) * (1 - u);
    /* He falls faster and faster, and the steeper it gets the less there is to hold on to. */
    const f = clamp((this.since - TIP.fall) / (TIP.slide - TIP.fall), 0, 1),
      s = this.onSkinOf(f);
    this.far = this.road ? (this.road.x - FOOT - 160 * PASSES) * (1 - s) : 0;
    h.flung = this.since > (this.road ? TIP.fall : TIP.slide - 0.5) && this.since < TIP.dig;
    if (this.far && f > 0 && (this.raked += dt) > 0.17) {
      this.raked = 0;
      this.say('hold');
    }
    h.x = -SIDE * sin(a);
    this.deep = -FRONT * (1 - cos(a));
    h.y = 160 - 130 * u - 30 * ease((this.since - TIP.dig) / 0.5);
    if (!h.flung && this.since < TIP.dig) h.grounded = true;
    h.floor = () => h.y;
    if (h.flung) h.update(dt, {}, 300, this.time);
    if (this.since >= TIP.dig && this.since - dt < TIP.dig) {
      this.say('digIn');
      this.say('rubble');
      this.jolt = 9;
      this.halt.hold(5);
    }
    if (this.since >= TIP.dig) {
      h.flung = false;
      h.grounded = false;
      h.on = 'wall';
      if (this.since < TIP.dig + 0.5) for (const s of [-1, 1]) this.gouge(h.x + s * 6, h.y + 34, 0.02 * s);
    }
    if (this.since >= TIP.end) {
      const s = this.shot,
        c = this.cam;
      this.hang(0);
      this.shot = s;
      this.cam = c;
      h.safe = 0;
    }
  }
  /** The end of the climb. Holding jump skips to the throw. */
  private grasped(dt: number, keys: Keys) {
    const h = this.hero,
      A = Grasp.AT,
      now = (at: number) => this.since >= at && this.since - dt < at;
    if (this.skip.step(dt, keys) && this.since < A.open) this.since = A.open;
    const t = this.since;
    for (const [at, kind] of Grasp.SOUNDS) if (now(at)) this.say(kind);
    if (t < A.shut) {
      /* He gets up, and looks for what has gone quiet. */
      h.update(dt, t > A.rise + 1.1 ? { aim: [-50, 120] } : {}, 300, this.time);
      if (t >= A.fall) this.jolt = max(this.jolt, 1.5);
    } else if (t < A.open) {
      if (now(A.shut) || !this.gripped) {
        this.gripped = true;
        this.twist = this.plane = 0;
        h.side = 0;
        h.x = 0;
        h.bounds = [-40, 40];
        h.grip = () => 'wall';
        h.floor = () => -Infinity;
        h.grounded = false;
        h.on = 'wall';
        h.vx = h.vy = 0;
        this.gouges = [];
        this.jolt = 12;
        this.halt.hold(9);
      }
      const u = t - A.shut;
      h.update(dt, u > 0.5 && u < 1.5 ? { left: sin(u * 9) > 0.2, right: sin(u * 9) < -0.2 } : {}, 300, this.time);
      h.x = clamp(h.x, -8, 8);
      h.y = -23 - Grasp.rake(t);
      if (now(A.dig)) {
        this.jolt = 6;
        this.halt.hold(4);
      }
      if (t > A.dig && t < A.burst && (this.raked += 60 * dt) > 3) {
        this.raked = 0;
        for (const s of [-1, 1]) this.gouge(h.x + s * 16, h.y + 33, 0);
      }
      if (now(A.burst)) {
        this.jolt = 9;
        this.halt.hold(6);
      }
    } else if (t < A.land) {
      if (!h.flung) this.jolt = 9;
      h.flung = true;
      h.grip = null;
      h.x = 0;
      h.y = -24 * (1 - ease((t - A.land + 0.5) / 0.5));
      h.update(dt, {}, 300, this.time);
      h.y = -24 * (1 - ease((t - A.land + 0.5) / 0.5));
    } else {
      if (h.flung) {
        h.flung = false;
        h.floor = () => 0;
        h.rise(0, 0);
        h.grounded = true;
        this.jolt = 7;
      }
      h.update(dt, {}, 300, this.time);
      if (t > END) this.scene = 'won';
    }
  }
  private gripped = false;
  /** Where its fist is when it opens: the throw starts there. */
  fist: Spot = { p: [0, 0, 0], t: [1, 0, 0], u: [0, 1, 0], n: [0, 0, 1] };
  private follow(dt: number) {
    const h = this.hero,
      t = this.since;
    if (this.scene === 'top' || this.scene === 'won') {
      this.cam[0] += ((t < Grasp.AT.shut ? h.x : 0) - this.cam[0]) * min(1, dt * 4);
      this.cam[1] += (this.summit - this.cam[1]) * min(1, dt * 3);
      this.shot = Grasp.shot(this.scene === 'won' ? END : t, SIDE_SHOT, this.still);
      return;
    }
    if (this.scene === 'tip') {
      this.cam = [h.x, h.y];
      const a: Shot = this.road ? { ...this.road.shot, yaw: 0, pitch: 0, x: 0 } : { ...NEAR, half: 96, y: 34 };
      this.shot =
        t < TIP.dig
          ? mixShot(
              a,
              FAR,
              ease((t - (this.road ? 0.5 : 0.7)) / 1.1) *
                (1 - ease((t - TIP.slide + 0.2) / (TIP.dig - TIP.slide + 0.1))),
            )
          : mixShot(a, NEAR, ease((t - TIP.dig - 0.3) / 1));
      if (this.shot.half > 140) {
        /* On the way out and in he keeps his place in the picture. */
        const k = (this.shot.half - 140) / (FAR.half - 140);
        this.shot.x = FAR.x * k;
        this.shot.y = 43 + (FAR.y - 43) * k;
      }
      return;
    }
    if (this.scene === 'snap') {
      this.cam[0] += (h.x - this.cam[0]) * min(1, dt * 6);
      this.cam[1] += (h.y - this.cam[1]) * min(1, dt * 4);
      this.shot = mixShot(
        this.shot,
        snapShot(t, SIDE_SHOT, this.flank!.snap!.y - h.y - 23, this.still),
        min(1, dt * 12),
      );
      return;
    }
    if (this.scene === 'twist' || this.flank) {
      /* For the twist the picture steps back, so that the whole arm is seen turning, and comes close again before he can play. */
      const out = this.scene === 'twist' ? ease((t - 0.4) / 0.7) * (1 - ease((t - TWIST.round - 0.15) / 1)) : 0,
        k = this.scene === 'twist' ? ease((t - TWIST.go) / 1.3) : 1;
      this.cam[0] += (h.x * (0.45 + 0.55 * k) - this.cam[0]) * min(1, dt * 6);
      const y0 = this.cam[1];
      /* When he has jumped off, the picture stays where he was. */
      const f = this.flank,
        /* It turns a little towards the claw, so that both are always in it. */
        both = f && !f.dead && f.mode !== 'come' ? clamp((f.y - h.y - 23) * 0.5, -62, 50) : 0;
      this.beside += (both - this.beside) * min(1, dt * 2.5);
      if (!this.leapt) this.cam[1] += (h.y + this.beside - this.cam[1]) * min(1, dt * (h.on ? 4 : 2.4));
      if (this.scene !== 'twist') this.climbs(this.cam[1] - y0);
      const to = mixShot(mixShot(NEAR, SIDE_SHOT, k), { half: 330, x: 0, y: 40, yaw: 0, pitch: -0.05, roll: 0 }, out);
      this.shot = mixShot(this.shot, to, min(1, dt * (this.scene === 'twist' ? 9 : 3)));
      return;
    }
    const k = min(1, dt * 4);
    this.cam[0] += (h.x * 0.45 - this.cam[0]) * k;
    this.cam[1] += (h.y - this.cam[1]) * min(1, dt * (h.on ? 4 : 2.4));
    const sway: Shot = {
      ...NEAR,
      yaw: this.still ? 0 : 0.05 * sin(this.time * 0.23) - h.x * 0.0005,
    };
    this.shot = mixShot(this.shot, sway, min(1, dt * 3));
  }
  /** Where the climb ends, in the height that he counts. */
  private get summit() {
    const g = this.flank?.goal ?? Infinity;
    return g < Infinity ? g : SUMMIT;
  }
  private beside = 0;
  /** How high up on the giant he is, for what lies behind him. */
  private rise = 0;
  /** His height and that one, when the claw was broken. */
  private from: [number, number] = [0, TURNED];
  /** The side of the arm has no end as long as the claw lives: what lies behind sinks ever more slowly. After that it comes out right at the top. */
  private climbs(d: number) {
    const f = this.flank;
    if (!f) return;
    if (f.goal < Infinity) {
      const [y, r] = this.from;
      this.rise = r + (SUMMIT - r) * clamp((this.cam[1] - y) / (f.goal - y), 0, 1);
    } else if (!f.snap)
      this.rise = max(TOP - 300, this.rise + d * (d > 0 ? clamp((ALMOST - this.rise) / (ALMOST - TURNED), 0, 1) : 0.5));
  }
  private look() {
    /* The second half is the same forearm again, so what lies behind him passes by half as fast, and the end is where its hand can reach. */
    if (!this.flank) this.rise = this.cam[1] * PACE;
    else if (this.scene === 'top' || this.scene === 'won') this.climbs(0);
    const q = onArm(FOOT - this.cam[1] + this.rise * PASSES + this.far, this.pose);
    this.ax = [[-q.u[0], -q.u[1], 0], q.t, [0, 0, 1]];
    this.o = add(add(q.p, q.u, -SIDE), q.n, FRONT);
    if (this.ending && (this.since >= Grasp.AT.shut || this.scene === 'won')) {
      /* In its hand, and then through the air: the picture follows him, and he stays in its middle. */
      const s = Grasp.spot(this.scene === 'won' ? END : this.since, this.fist);
      this.o = s.p;
      this.ax = [s.t, s.u, s.n];
      this.camera.aim(s, this.shot, 16 / 9);
      return;
    }
    this.fist = {
      p: this.on(0, this.summit + Grasp.HIGH, Grasp.OUT),
      t: [1, 0, 0],
      u: [0, 1, 0],
      n: [0, 0, 1],
    };
    const at: Spot = {
      p: this.on(this.cam[0], this.cam[1], this.deep),
      t: [1, 0, 0],
      u: [0, 1, 0],
      n: [0, 0, 1],
    };
    if (this.scene === 'tip' && this.road && this.since < ROAD) {
      /* It takes over the picture of the road, without a cut. */
      const k = ease(this.since / ROAD);
      this.camera.aim(between(onArm(this.road.cam, this.pose), at, k), mixShot(this.road.shot, this.shot, k), 16 / 9);
      return;
    }
    this.camera.aim(at, this.shot, 16 / 9);
  }
  private react(e: Event) {
    const k = e.kind,
      puff = (x: number, y: number, c?: 1 | 2 | 3 | 4) => {
        const p = this.show(x, y);
        if (p.k > 0.3) this.onHit(p.x, p.y, c);
      };
    if (k === 'hit') puff(e.x, e.y, 1);
    if (k === 'skid') puff(e.x + 5, e.y);
    if (k === 'enemyDie') {
      this.jolt = max(this.jolt, 1.6);
      for (let i = 0; i < 5; i++) puff(e.x + 7 * cos(i * 1.3), e.y + 7 * sin(i * 1.3), i % 2 ? 1 : 3);
    }
    if (k === 'shaken' || k === 'spatter') puff(e.x, e.y, 3);
    if (k === 'enraged') {
      this.jolt = max(this.jolt, 8);
      this.halt.hold(6);
      for (let i = 0; i < 7; i++) puff(e.x + 14 * cos(i), e.y + 14 * sin(i), 3);
    }
    if (k === 'hurt') puff(e.x, e.y);
    if (k === 'nailIn') {
      /* What lands far away is not felt as much. */
      this.jolt = max(this.jolt, Math.hypot(e.x - this.hero.x, e.y - this.hero.y - 26) > 80 ? 1.2 : 4);
      for (const a of [0, 2, 4]) puff(e.x + 9 * cos(a), e.y + 9 * sin(a), 3);
    }
    if (k === 'boneBreak') {
      this.jolt = max(this.jolt, 7);
      this.halt.hold(3);
      for (let i = 0; i < 6; i++) puff(e.x + 22 * cos(i), e.y + 22 * sin(i), i % 2 ? undefined : 4);
    }
    if (k === 'chip') puff(e.x, e.y, e.x % 2 > 1 ? 4 : undefined);
    if (k === 'over') {
      this.clear.near = 1;
      for (const s of [-16, 0, 16]) puff(e.x + s, e.y + 4, 4);
    }
    if (k === 'pressed') for (const s of [-5, 5]) puff(e.x + s, e.y, 3);
    if (k === 'crack' || k === 'snapped') for (let i = 0; i < 6; i++) puff(e.x + 10 * cos(i), e.y + 10 * sin(i), 3);
    if (k === 'digIn') for (const s of [-8, 0, 8]) puff(e.x + s, this.hero.y + 34);
    if (k === 'close') {
      this.clear.near = 1;
      const a = Math.atan2(this.hero.y + 23 - e.y, this.hero.x - e.x);
      for (let i = 0; i < 3; i++) puff(e.x + cos(a) * (17 + 8 * i), e.y + sin(a) * (17 + 8 * i), 4);
    }
  }
  /** One finger, its point at a place on the skin, pulled out by up. */
  /** The finger that gets stuck: it comes in from the side, so that its jaws and what is between them can be seen. */
  private stuck(x: number, y: number, up: number, open: number): Held {
    const t = this.time,
      pain = this.rules.pain;
    return {
      p: add(this.on(x, y), BACK, up),
      axes: PROFILE,
      size: SIZE * 0.9,
      open,
      lean: -0.38 + 0.03 * open * sin(t * 11),
      ...(open
        ? {
            flesh: pain > 0.4 ? 1 + 0.5 * pain : 0.95 + 0.1 * sin(t * 12),
            swell: 0.25 + 0.08 * sin(t * 12) - 0.12 * pain,
          }
        : {}),
    };
  }
  private finger(x: number, y: number, up: number, comb = false, k = 1): Mesh[] {
    /* The comb comes down from above, each finger over the lane it will plough. */
    return comb
      ? scythe({
          p: add(this.on(x, y), [0, 0.7, 0.714], up),
          lean: 0.45,
          open: 0,
          axes: [
            [0, -0.456, -0.89],
            [0, 0.89, -0.456],
            [1, 0, 0],
          ],
          size: SIZE * 0.8,
        })
      : scythe({
          /* It is pulled out more towards us than to its side, so that its point stays over what it means to hit. */
          p: add(this.on(x, y), BACK, up),
          lean: 0.55,
          open: 0,
          axes: [[-S[0], -S[1], -S[2]], X, [-Z[0], -Z[1], -Z[2]]],
          size: SIZE * 0.9 * k,
        });
  }
  frame(look: Look, _half: number): Frame {
    const T = THEMES.giant,
      C = colours('giant'),
      t = this.time,
      at = Math.floor(t * look.animFps) / look.animFps,
      h = this.hero,
      r = this.rules,
      cam = this.camera,
      m = this.marks,
      F = this.foeLimbs,
      G = this.gore,
      l: Light[] = [],
      meshes: Mesh[] = [],
      fire = lin(T.blood!),
      flick = 0.85 + 0.15 * sin(t * 9) * sin(t * 5.3),
      wide = this.shot.half > 330,
      reach = this.shot.half * 1.5;
    m.clear();
    G.clear();
    F.n = 0;
    this.clear.begin();
    const g = h.build(this.limbs, 0, 0);
    drawKit(this.kit, this.limbs, m, h.shots, 0, 0, at);
    const sprites = h.sprites(t, 0, 0),
      win = Giant.sunAt(cam),
      tipped = this.scene === 'tip' ? 0 : 1,
      end = this.ending ? (this.scene === 'won' ? END : this.since) : -1,
      held = end >= Grasp.AT.shut && end < Grasp.AT.open,
      thrown = end >= Grasp.AT.open ? ease((end - Grasp.AT.open) / 2) : 0,
      pain = Grasp.pain(end),
      dusk = Grasp.dusk(end);
    meshes.push(
      Giant.body(0.8),
      ...Giant.head({
        yaw: -0.75 * (1 - thrown),
        pitch: 0.3 * (1 - thrown) + 0.03 * sin(t * 0.45) - 0.2 * pain,
        roll: 0,
        jaw: 0.1 + 0.25 * (1 - tipped) + 0.85 * pain + 0.3 * thrown,
        eyes: [1, 1, 1],
        time: t,
      }),
      ...Giant.OTHERS,
    );
    // Near, its side is the one that was made for climbing; the ribs that stand round the whole arm would hang in front of him.
    const arm = Giant.arm(this.pose),
      flies = end >= Grasp.AT.open;
    if (flies) meshes.push(...Giant.halo(i => GAPS.includes(i)));
    meshes.push(
      ...(wide ||
      (end >= 0 && this.shot.half > 134) ||
      end >= Grasp.AT.shut ||
      (this.scene === 'tip' && this.since < TIP.slide + 0.3)
        ? arm
        : arm.slice(1)),
    );
    /* What lies on the skin rides on the muscle that rolls under it. */
    const waves = r.waves.filter(v => v.t > 0),
      swell = (i: number) => waves[i]?.y ?? 1e5,
      high = WAVE.high * ease((waves[0]?.t ?? 0) / 0.2),
      lift = (y: number) => high * waves.reduce((a, v) => a + Math.exp(-(((y - v.y) / 11) ** 2)), 0);
    const own = (mesh: string, x: number, y: number, z = 0, a = 0, k = 1, more: Partial<Mesh> = {}, turn = 0): Mesh => {
      const c = cos(a) * k,
        s = sin(a) * k,
        [P0, N0] = this.turned(),
        Q = this.ax[1],
        ct = cos(turn),
        st = sin(turn),
        P = add([P0[0] * ct, P0[1] * ct, P0[2] * ct], N0, -st),
        N = add([N0[0] * ct, N0[1] * ct, N0[2] * ct], P0, st);
      return {
        mesh,
        model: Giant.place(
          this.skin(x, y, z + (mesh === 'sleeve' ? 0 : lift(y))),
          add([P[0] * c, P[1] * c, P[2] * c], Q, s),
          add([Q[0] * c, Q[1] * c, Q[2] * c], P, -s),
          [N[0] * k, N[1] * k, N[2] * k],
        ),
        ...more,
      };
    };
    if (end >= Grasp.AT.rise) meshes.push(...Grasp.hand(end, this.fist, this.on(h.x, this.summit)));
    if (held) meshes.push(own('sleeve', 0, -560, 0, 0.12, 1.25, { tile: 190 }));
    else if (!flies && (this.scene !== 'tip' || this.since > TIP.slide))
      for (
        let i = this.flank ? Math.floor((this.cam[1] - reach) / AGAIN) - 1 : 0, up = i * AGAIN;
        i < 99 && up < this.cam[1] + reach + 200;
        up = ++i * AGAIN
      )
        if (abs(this.cam[1] - up - TOP / 2) < TOP / 2 + reach + 200)
          meshes.push(
            own('sleeve', 0, up, 0, 0, 1, {
              tile: 190,
              bend: [5, swell(0), swell(1), high],
            }),
          );
    const near = (y: number) => abs(y - this.cam[1] - 50) < reach;
    for (const p of r.plates) {
      if (held || flies || (this.scene === 'tip' && this.since < TIP.slide) || !near(p.y)) continue;
      const [x, z, turn] = round(p.x),
        /* no two lie quite alike */
        o = sin(p.x * 1.7 + p.y),
        y = p.y + 3.5 * sin(p.x * 2.3 + p.y * 0.7);
      if (p.off >= 0) meshes.push(own('socket', x, y, z + 1, o, min(1, 0.6 + p.off * 4), { tile: 60 }, turn));
      if (p.off > 1.6) continue;
      const u = max(0, p.off);
      meshes.push(
        own(
          p.hp < BONE * 0.6 ? 'scute-x' : ['scute-a', 'scute-b', 'scute-c'][p.look],
          x + 50 * u * sin(p.x * 3 + p.y) + 1.6 * p.hit * sin(t * 95 + p.x),
          y + 60 * u - 420 * u * u,
          z + 130 * min(u, 0.5),
          0.07 * o + u * 4 * sin(p.x + p.y * 7),
          1.04 + 0.05 * o,
          { tile: 260, pale: 0.3 },
          turn,
        ),
      );
    }
    const f = this.flank;
    if (f && !held && !flies) {
      for (const o of f.holes)
        if (near(o.y))
          meshes.push(own('pock', 0, o.y, 6, o.id * 2.1, min(1, 0.5 + o.t * 4) * (o.big ? BIG : 0.9), { tile: 60 }));
    }
    if (!wide && !held && !flies)
      for (const w of r.wounds) {
        /* The shallow ones of its rage close soon, so that the wall he looks at stays calm. */
        const shuts = w.shut ? 2.4 : 28;
        if (w.dry || (w.t > shuts + 1.8 && !w.big) || !near(w.y)) continue;
        meshes.push(
          own('pock', w.x, w.y, 7, w.id * 2.1, min(1, 0.5 + w.t * 4) * (w.big ? BIG : 1 - ease((w.t - shuts) / 2)), {
            tile: 60,
          }),
        );
        /* As the arm turns away the stream tears off. */
        const p = abs(this.twist) < 0.24 ? r.pour(w) : null;
        if (p) {
          const n = max(1, Math.ceil((p[1] - p[0]) / 42));
          for (let i = 0; i < n; i++) {
            const a = p[1] + ((p[0] - p[1]) * i) / n,
              b = p[1] + ((p[0] - p[1]) * (i + 1)) / n,
              off = (y: number) => 1.6 * sin(y * 0.11 + w.id);
            G.stream(w.x + off(a), a, w.x + off(b), b, POUR.r * (i === n - 1 ? 0.8 : 1), 0.5, w.id);
          }
          G.drop(w.x, p[0], 0, -POUR.speed, POUR.r + 2, w.id);
          if (l.length < 2) {
            const q = this.show(w.x, (p[0] + p[1]) / 2);
            l.push({
              at: [q.x, q.y, 60],
              range: 90,
              color: fire,
              k: 1.7 * flick,
              air: 0.1,
            });
          }
        }
      }
    if (held) Grasp.bleed(G, end, h.x);
    // The marks of his own claws.
    if (!wide && !flies && !this.twist)
      for (const g of this.gouges)
        if (held || near(g.y))
          for (const d of [-3, 0, 3])
            F.part([g.x + d, g.y + 3, 1], 0.6, [g.x + d + 6 * sin(g.a), g.y - 5 + abs(d), 1], 0.25, 7);
    // The hand.
    const shades: { n: Nail; near: number }[] = [];
    for (const n of r.nails) {
      if (n.t < 0) continue;
      const u = n.t - n.warn,
        up = out(n),
        /* It trembles before it strikes, and strains before it tears. */
        shake =
          (u > -n.lock && u < -0.09 ? (n.last ? 1.8 : 0.9) * sin(t * 70) : 0) +
          (n.rip && u > 0 && !n.torn ? 2.4 * ease(u / 0.2) * sin(t * 55) - 7 * n.rip * ease(u / RIP.wait) : 0),
        /* While it only hovers, it sways. */
        sways = n.hold && u < -n.lock ? 5 * sin(t * 9) * ease((u + n.lock + n.hold) / 0.2) : 0,
        gapes = n.soft && u > 0 ? ease(u / 0.15) * (1 - ease((u - n.stuck + 0.1) / 0.3)) : 0,
        calm = n.t > 0 && u < -n.lock && !n.wild && !n.call ? 3 * sin(t * 3 + n.i) : 0,
        [x, y] = [n.x + shake + sways, n.y + calm * 0.5],
        f =
          n.soft || n.call
            ? scythe(this.stuck(x, y, up + calm, gapes))
            : this.finger(x, y, up + calm, n.above, n.last ? RAGE.last.size : 1),
        live =
          u < NAIL.hurts ||
          (n.drag >= 0 && u > COMB.after - 0.25 && n.drag < COMB.far) ||
          (!!n.rip && n.torn < 2 * RIP.edge);
      /* Only as it is drawn back does its point begin to burn. */
      if (live)
        this.clear.threat(
          (n.show ? 0.3 : calls(n) ? 0.2 : 1) *
            ease(n.t / 0.5) *
            (0.28 + 0.5 * ease((u + n.lock) / (n.call ? min(0.3, n.lock * 0.5) : 0.3))),
          ...f,
        );
      meshes.push(...f);
      if (u < NAIL.hurts) shades.push({ n, near: ease((u + n.lock) / 0.3) * (n.show ? 0.45 : 1) });
      if (n.rip && n.torn && u < stuck(n))
        G.stream(n.x - n.rip * min(n.torn, 90), n.y, n.x - n.rip * 5, n.y, 2.2, 0.2, n.i);
      if (n.drag > 0) G.stream(n.x, n.y + min(n.drag, 120), n.x, n.y + 6, 2.2, 0.2, n.i);
    }
    /* Where it has tapped: a dent, with an ember in it that waits. */
    for (const n of r.nails)
      if (n.call)
        n.call.marks.forEach((q, i) => {
          if (i >= n.call!.told || n.t >= q.hit) return;
          const near = clamp((n.t - q.tap) / (q.hit - q.tap), 0, 1);
          meshes.push(own('pock', q.x, q.y, 5, i * 2.1, 0.34, { tile: 60 }));
          G.drop(q.x, q.y, 0, 0, 1.7 + 1.9 * near, i);
        });
    let claw: V3 | null = null;
    const beside = (x: number, y: number, z = 0) => this.on(x + WALL, y, z);
    if (f && !held && !flies) {
      const g = this.scene === 'climb' ? hand(f, t, beside) : null;
      if (g) {
        if (g.threat) this.clear.threat(g.threat, ...g.f);
        meshes.push(...g.f);
      }
      for (const o of f.spoils) if (near(o.y)) meshes.push(...remains(o.y, beside));
      if (f.snap) {
        const q = snapping(f.snap, this.since, beside, G, WALL);
        meshes.push(...q.meshes);
        this.gives = q.at;
        const at = this.show(...this.gives);
        if (q.glow > 0.02)
          l.push({
            at: [at.x, at.y, 40],
            range: 150,
            color: fire,
            k: 2.2 * q.glow * flick,
            air: 0.3,
          });
      }
    }
    const pieces: Piece[] = [];
    if (!wide && !held && !flies) {
      for (const q of f?.bats ?? this.freed) {
        const { swell, mouth } = drawBat(
          q,
          t,
          this.level,
          pieces,
          f ? WALL : h.x + OFF * clamp((this.since - TWIST.go) / (TWIST.round - TWIST.go), 0, 1),
        );
        if (swell) G.drop(mouth[0], mouth[1], 20, 0, 1 + 3 * swell, q.id);
      }
      for (const q of f?.spits ?? []) {
        G.drop(q.x + WALL, q.y, q.vx, q.vy, BAT.r + 0.6, q.id);
        if (l.length < 2) {
          const at = this.show(q.x + WALL, q.y);
          l.push({
            at: [at.x, at.y, 50],
            range: 60,
            color: fire,
            k: 1.4 * flick,
            air: 0.12,
          });
        }
      }
    }
    for (const q of pieces) {
      const at = this.show(q.x, q.y);
      q.x = at.x;
      q.y = at.y;
      q.scale *= at.k;
      q.z *= at.k;
    }
    if (shades.length) {
      /* Only what hurts throws a shadow: the point of a nail, where it will land and no wider than it strikes. While it watches him there is hardly any, and as it is drawn back the dark gathers under it and gets an edge. The rest of the hand throws none. */
      const sure = shades.reduce((a, q) => (q.near > a.near ? q : a)),
        dark = (q: { near: number }) => 0.16 + 0.74 * q.near,
        at = shades.slice(-4).map(({ n, near }) => [...this.on(n.x, n.y), dark({ near })]);
      /* A nail is longer than it is wide. */
      if (at.length < 4) {
        const { n } = sure;
        at.push([...this.on(n.x + (n.above ? 0 : 9), n.y + (n.above ? 9 : 3)), 0.5 * dark(sure)]);
      }
      this.clear.casts = {
        at: [...at.flat(), ...Array((4 - at.length) * 4).fill(0)],
        reach: sure.n.r * (1.5 - 0.5 * sure.near),
        up: [0, 0, 1],
        light: 0.15 + 0.45 * sure.near,
      };
    }
    this.clear.dim(meshes, ['sleeve', 'scute-a', 'scute-b', 'scute-c', 'scute-x', 'pock', 'socket']);
    // Light: the sun's from behind, a pale one from in front so that skin and bone can be told apart, and the hand's own.
    l.push(
      {
        at: [clamp(win[0], -190, 190), clamp(win[1], 40, 260), -200],
        range: 640,
        color: lin(T.key),
        k: 2.4 * dusk,
        air: 0.0001,
      },
      {
        at: [-210, 215, 85],
        range: 430,
        color: lin(T.key),
        k: 0.9 * dusk,
        air: 0.0001,
      },
      {
        at: [240, 40, 60],
        range: 380,
        color: lin(T.fill),
        k: 1.5 * (0.35 + 0.65 * dusk),
        air: 0.02,
      },
    );
    const k0 = 108 / this.shot.half;
    if (!wide) {
      const q = this.show(h.x - 40, h.y + 90);
      l.push({
        at: [q.x, q.y, 150],
        range: 340,
        color: lin('#ffdcc4'),
        k: 2.3 * dusk,
        air: 0.005,
      });
      const n = r.nails.find(n => n.t > 0 && n.t - n.warn < NAIL.hurts);
      if (n) {
        const p = this.show(n.x + 40, n.y + 20);
        l.push({
          at: [p.x, p.y, 130],
          range: 150,
          color: lin('#ffdcb8'),
          k: 0.3 * ease(n.t / 0.5),
          air: 0.01,
        });
      }
    }
    if (held) {
      const [x, y, k] = Grasp.glow(end);
      const q = this.show(x + h.x, y);
      l.push({
        at: [q.x, q.y, 40],
        range: 150,
        color: fire,
        k: k * flick,
        air: 0.25,
      });
    }
    for (const L of [this.limbs, F]) {
      const d = L.data;
      for (let i = 0; i < L.n * 12; i += 4) {
        if (i % 12 === 8) continue;
        const q = this.show(d[i], d[i + 1], this.deep);
        d[i] = q.x;
        d[i + 1] = q.y;
        d[i + 2] *= q.k;
        d[i + 3] *= q.k;
      }
    }
    const a = m.data;
    for (let i = 0; i < m.n * 8; i += 8) {
      const q = this.show(a[i + 1], a[i + 2]);
      if (a[i] === 3) {
        const e = this.show(a[i + 4], a[i + 5]);
        a[i + 4] = e.x;
        a[i + 5] = e.y;
      }
      a[i + 1] = q.x;
      a[i + 2] = q.y;
      a[i + 3] *= q.k;
    }
    flattenBlood(
      G,
      (x, y) => this.show(x, y),
      () => 0,
    );
    for (const s of sprites) {
      const q = this.show(s.x, s.y, this.deep);
      s.x = q.x;
      s.y = q.y;
      s.scale *= q.k;
      s.z *= min(1.4, q.k);
    }
    const eye = this.show(g.slit[0] + h.dir * 9, g.slit[1], this.deep);
    l.unshift(
      ...kitLights(this.kit, h).map(([x, y, range, k, air]): Light => {
        const q = this.show(x, y);
        return {
          at: [q.x, q.y, 60],
          range: range * max(0.5, k0),
          color: lin('#59e6ff'),
          k,
          air,
        };
      }),
      {
        at: [eye.x, eye.y, 66],
        range: max(30, (62 + 40 * this.clear.near) * k0),
        color: lin('#59e6ff'),
        k: (0.8 + h.fire * 1.5 + 5 * this.clear.near ** 2) * (k0 < 0.2 ? 2.4 : 1),
        air: k0 < 0.2 ? 1.2 : 0.18,
      },
    );
    if (l.length > 8) l.length = 8;
    const j = this.still ? 0 : this.jolt,
      focus = this.show(h.x, h.y + 24, this.deep);
    return {
      soft: this.soft().map(([x, y, q]) => {
        const p = this.show(x, y);
        return [p.x, p.y, q * p.k];
      }),
      marks: m,
      blood: G,
      ...bombLook(this.kit, h, (x, y) => this.place(x, y), this.still),
      time: t,
      cam: 0,
      ground: -9999,
      pieces,
      limbs: this.limbs,
      foes: F,
      sprites,
      lights: l,
      colours: { ...C, win },
      hurt: min(1, this.hurt),
      beat: 0,
      focus: [focus.x, focus.y],
      calm: 0.12,
      ash: 1,
      scene: { casts: this.clear.casts, ...Giant.scene(cam, meshes) },
      fade: clamp(
        max(ease(this.dark), this.dying ? ease((this.wait - 1.05) / 0.2) : 0, end >= 0 ? Grasp.fade(end) : 0),
        0,
        1,
      ),
      shake: [sin(t * 91) * j, cos(t * 73) * j * 0.6],
    };
  }
}

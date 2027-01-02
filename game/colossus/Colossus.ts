// The second zone, The One Who Kneels: joins the climb, the throw, the fight round its head and the fall, and moves the camera. Rules are in Climb, CrownFight and Fall.
import { Skip } from '../skip';
import type { Blaze } from '../../engine/renderer/Blazes';
import type { Frame, Light, Piece, Sky } from '../../engine/renderer/Renderer';
import type { Mesh } from '../../engine/renderer/Deep';
import { Arsenal, type Field } from '../Arsenal';
import { Clear, missed } from '../clear';
import { Face } from './Face';
import { NUKE, nuked } from '../weapons';
import { bombLook, drawKit, kitLights, shotLights } from '../player/shots';
import type { Look } from '../../engine/renderer/settings';
import type { World } from '../../engine/core/Stage';
import type { Sprite } from '../../engine/renderer/Sprites';
import { colours } from '../Encounter';
import { THEMES, lin } from '../levels/themes';
import { Limbs } from '../player/Limbs';
import { Hero, SHOULDER, type Keys } from '../player/Hero';
import { Marks } from '../Marks';
import { Blood, flattenBlood } from '../Blood';
import { Halt } from '../halt';
import { Omen } from '../omens';
import { FAIR, type Cheats } from '../admin/cheats';
import { LEVELS, clamp, ease, type Event, type Level, type Target } from '../combat';
import { KEPT, MENDS, caught, mend } from '../life';
import { heart, scorch, type Yard } from '../enemies/Brood';
import { bleed, menace } from './vermin/draw';
import { Keeper } from './vermin/bodies';
import { Flock } from './vermin/wings';
import { isBat } from './vermin/Flock';
import { putter } from '../enemies/draw';
import { ARM } from './ascent/carvings';
import { drawRing } from '../player/claw';
import * as Up from './Climb';
import * as Crown from './CrownFight';
import * as Down from './Fall';
import { blazing } from './blazing';
import { Dead } from './dead';
import * as Giant from './giant';
import * as Heart from './Heart';
import * as Depths from './Depths';
import * as Beyond from './Beyond';
import * as Tip from './Tip';
import * as Turns from './Turns';
import * as Stands from './Stands';
import * as Cast from './Cast';
import { Ascent, FILES, SOUND, UP as TIPPED } from './ascent/Ascent';
import { AT as GRASP } from './ascent/Grasp';
import { HALO_Y, RING, HANGS, THROAT, TILE, TILES, WOUNDS } from './shape';
import {
  CROWN_SHOT,
  Camera,
  HEAD,
  T as TAN,
  add,
  between,
  fit,
  lift,
  mixShot,
  onArm,
  onHalo,
  type Shot,
  type Spot,
  type V3,
  unit,
} from './space';
import { mate, rope } from './vermin/Stars';
import { gullet, winding } from './throat';
/** What burns in the giant, where it is open to the air. */
const MOLTEN = [1.6, 0.34, 0.05];
/** Great blows make everything stand still for a few steps, so that they are felt. */
const HALT: Record<string, number> = {
  handSlap: 3,
  fingerCut: 6,
  biteDown: 7,
  throw: 3,
  spear: 3,
  jaws: 6,
  hurt: 7,
  slump: 9,
  spent: 9,
  eyeBurst: 16,
  blind: 16,
  stands: 16,
  drink: 16,
  giantDie: 24,
  heartDie: 26,
  nukeLand: NUKE.hold,
};
/** How large its hand is when it drags the halo round. */
const HOOK = 0.38;
/** The giant's hand with its fingers spread and thin, as wide as what they hurt. */
const spread = (hand: Mesh[]) => {
  hand[0].bend = [4, 1.2, 0.62, 0];
  return hand;
};
/** The storm round the black sun, and the inside of the giant. */
export const SKIES: Sky[] = ['storm', 'throat'];
export type Scene =
  | 'climb'
  | /** the arm has tipped, and he climbs it: see ascent/ */ 'ascent'
  | 'throw'
  | 'crown'
  | 'swallow'
  | 'fall'
  | 'land'
  | 'chest'
  | 'blast'
  | 'won'
  | /** out of the bursting church */ 'cast';
/** For starting anywhere: a checkpoint of the climb, an eye phase of the fight, the fall, a phase of the last fight, or its end. */
export interface From {
  /** From Up.CHECKPOINTS.length on they are the resting points of the ascent. */
  checkpoint?: number;
  /** Where the arm tips, or where its hand falls on him at the top of the climb. */
  arm?: 'tips' | 'ends';
  /** The stretch in store instead of the climb: it raises its arm under him, and he fights on it. */
  raised?: boolean;
  crown?: number;
  /** The fight at the head with its great claw and the turning halo, which is being tried out. */
  trial?: boolean;
  fall?: boolean;
  heart?: number;
  seed?: number;
  blast?: boolean;
  /** Thrown out of the first zone. skip: he is nearly down already. */
  cast?: 'whole' | 'skip';
}
const ASP = 16 / 9,
  THROW = 4.2,
  SWALLOW = 5,
  DEEP: Shot = { half: 150, x: 0, y: 0, yaw: 0, pitch: 0, roll: 0 },
  HOLE: Spot = { p: [0, 0, 0], t: [1, 0, 0], u: [0, 1, 0], n: [0, 0, 1] };
const CLOSE = Cast.CLOSE,
  WALK: Shot = { half: 122, x: 24, y: 70, yaw: -0.08, pitch: 0.06, roll: 0 },
  VAST: Shot = { half: 3300, x: 1500, y: 900, yaw: 0, pitch: 0, roll: 0 },
  SWAT: Shot = { half: 132, x: 0, y: 84, yaw: -0.1, pitch: 0.08, roll: 0 },
  TURN: Shot = { half: 128, x: 0, y: 82, yaw: 0.1, pitch: 0.06, roll: 0 },
  OVER: Shot = { half: 2700, x: 900, y: -900, yaw: 0, pitch: 0, roll: 0 },
  RUN: Shot = { half: 132, x: -24, y: 78, yaw: 0.26, pitch: 0.1, roll: 0 },
  RING_SHOT: Shot = { ...CROWN_SHOT, x: 0, yaw: 0, pitch: 0, roll: 0 };
export class Colossus implements World {
  time = 0;
  /** What burns in the heart's chest and lights it. Empty everywhere else. */
  private blaze: Blaze[] = [];
  pointer: [number, number] | null = null;
  onHit: (x: number, y: number, /** 1 and 2: his own shots. 3: its blood. */ cold?: 1 | 2 | 3 | 4) => void = () => {};
  readonly places = ARM;
  readonly meshes = FILES;
  readonly skies = SKIES;
  hero = new Hero();
  /** His weapons, nukes, and what enemies leave behind. */
  kit: Arsenal;
  /** While he climbs the tipped arm, this plays. It has a hero and a kit of its own, which are then the ones here too. */
  ascent: Ascent | null = null;
  private own: { hero: Hero; kit: Arsenal };
  /** What the road cost him, before the climb. */
  private before = { seconds: 0, deaths: 0 };
  private raised: boolean;
  private field: Field;
  scene: Scene = 'climb';
  health: number;
  deaths = 0;
  seconds = 0;
  heard: Event[] = [];
  still = false;
  /** Admin mode. */
  cheats: Cheats = FAIR;
  climb: Up.Climb;
  fight: Crown.Fight | null = null;
  fall: Down.Fall | null = null;
  heart: Heart.Fight | null = null;
  /** Seconds since its second form was beaten and it began to stand up, or null while it still kneels: Stands.ts. */
  tall: number | null = null;
  /** Where the fight's camera was when that began, and what it looked at. */
  private left: [V3, V3] = [HEAD, HEAD];
  checkpoint = 0;
  /** Seconds in this scene. */
  since = 0;
  private wait = 0;
  private dark = 1;
  private hurt = 0;
  private jolt = 0;
  /** What he shoots at glows a little as long as he hits it, instead of flaring up with every shot. */
  private stung = 0;
  private sore = 0;
  private born = 0;
  private readonly trial: boolean;
  private flat = 0;
  readonly camera = new Camera();
  private shot: Shot = CLOSE;
  private camS = 0;
  private spot: Spot = HOLE;
  private air: Spot | null = null;
  private from: Spot = HOLE;
  private dropped = 0;
  private halt = new Halt();
  /** What changes the whole picture for a moment. */
  readonly omen = new Omen();
  private events: Event[] = [];
  private yard!: Yard;
  private target: Target;
  private was = { ground: true, stride: 0, dash: false, winded: false };
  private keeper = new Keeper();
  private dead = new Dead();
  private flock = new Flock();
  private straight = new Depths.Straight();
  private skip = new Skip();
  private thrown = 0;
  /** Which x `air` stands for: between the heart's forms it follows him from where he stood, and from the moment he leaves the ground that is 0. */
  private base = 0;
  private limbs = new Limbs();
  private foeLimbs = new Limbs();
  private marks = new Marks(700);
  private gore = new Blood();
  constructor(
    readonly level: Level = 'normal',
    from: From = {},
  ) {
    this.trial = !!from.trial;
    this.health = LEVELS[level].lives;
    const h = this.hero,
      me = this;
    h.bounds = [-1e9, 1e9];
    this.kit = new Arsenal(h, from.seed);
    this.own = { hero: h, kit: this.kit };
    this.raised = !!from.raised;
    this.field = {
      hero: h,
      events: this.events,
      floor: x => (this.scene === 'climb' ? Up.floorAt(x) : 0),
      get drops() {
        return me.scene === 'climb' && me.climb.part !== 'reveal';
      },
      get live() {
        return (
          (me.scene === 'climb' && me.climb.part !== 'reveal') ||
          (me.scene === 'crown' && !me.fight!.won && me.fight!.change <= 0) ||
          me.scene === 'fall' ||
          (me.scene === 'chest' && !me.heart!.won && me.heart!.change === null)
        );
      },
      blast: (x, y, r, harm) => {
        if (me.scene === 'climb') scorch(me.yard, x, y, r, harm * me.cheats.power);
      },
      nuke: () => me.nuke(),
    };
    this.target = {
      feet: h,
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
      blow: (x, what) => me.blow(x, what),
      get power() {
        return me.cheats.power;
      },
    };
    this.climb = new Up.Climb(level, 0, this.raised);
    if (from.cast) this.hurl(from.cast === 'skip' ? Cast.SKIPPED : 0);
    else if (from.blast) this.burst();
    else if (from.heart !== undefined) this.open(from.heart);
    else if (from.fall) this.plunge();
    else if (from.crown !== undefined) this.enter(from.crown);
    else if (from.arm) this.tips(from.arm === 'ends' ? { end: true } : undefined);
    else this.restart(from.checkpoint ?? 0);
  }
  get max() {
    return LEVELS[this.level].lives;
  }
  get dying() {
    return this.hero.state === 'dead';
  }
  get finished() {
    return this.scene === 'won' && this.since > 1.2;
  }
  get foes() {
    return this.yard.foes;
  }
  get bolts() {
    return this.yard.bolts;
  }
  get locked() {
    return this.climb.locked;
  }
  /** Which track belongs here. */
  get song(): 'zone' | 'boss' | null {
    if (this.ascent) return this.ascent.song;
    const tip = Tip.at(this.heart);
    if (this.scene === 'chest' && tip !== null && tip < Tip.AT.end - 0.6) return null;
    if (this.rising) return null;
    return this.scene === 'crown' ||
      this.scene === 'fall' ||
      this.scene === 'land' ||
      (this.scene === 'chest' && !this.heart?.won)
      ? 'boss'
      : this.scene === 'climb' && this.climb.part !== 'reveal'
        ? 'zone'
        : null;
  }
  get boss() {
    const q = this.heart;
    if (q && this.scene === 'chest')
      return {
        name: 'What Lived in Its Heart',
        phase: q.won ? 'Dead' : Heart.PHASES[q.phase].name,
        share: q.hp / q.full,
        index: q.phase,
      };
    const f = this.fight;
    return f && this.scene === 'crown'
      ? {
          name: 'The One Who Kneels',
          phase: f.won ? 'Sated' : Crown.phases(f)[f.phase].name,
          share: f.won ? 0 : f.hp / f.full,
          index: f.phase,
        }
      : null;
  }
  /** It stands up now, and the fight waits. */
  get rising() {
    return this.scene === 'crown' && this.tall !== null && this.tall < Stands.DONE;
  }
  get grand() {
    return this.rising || !['climb', 'crown', 'fall', 'chest'].includes(this.scene);
  }
  /** Where sound is heard from. */
  get ear() {
    return this.hero.x;
  }
  aim(p: [number, number]): [number, number] {
    const h = this.hero;
    if (this.ascent) return this.ascent.aim(p);
    if (this.scene === 'fall') {
      const k = DEEP.half / 108;
      return [p[0] * k - h.x, (p[1] - 108) * k - h.y];
    }
    if (this.scene === 'crown') {
      /* The halo is round, and his shots follow it: aim at the place on the round road, not on a flat plane through him, or far shots pass beside what he points at. */ const [
        x,
        y,
      ] = this.flatAt(p);
      return [x - h.x, y - h.y - SHOULDER];
    }
    const [x, y] = this.camera.pick(p, this.at(h.x));
    return [x, y - h.y - SHOULDER];
  }
  private say(kind: string, x: number, y = 0) {
    this.events.push({ kind, x, y });
  }
  /** Where a point of the road is on the stage. */
  place(x: number, y: number): [number, number] {
    if (this.ascent) return this.ascent.place(x, y);
    const p = this.scene === 'fall' ? this.camera.see([x, y, 0]) : this.show(x, y);
    return [p.x, p.y];
  }
  /** Where on the halo the camera is. */
  get eye() {
    return this.camS;
  }
  private blow(from: number, what = 'Something') {
    if (
      this.scene === 'throw' ||
      this.scene === 'swallow' ||
      this.scene === 'land' ||
      this.scene === 'won' ||
      this.scene === 'blast' ||
      this.scene === 'cast' ||
      (this.scene === 'chest' && (this.heart!.won || this.heart!.change !== null)) ||
      (this.fight?.won && this.scene === 'crown') ||
      !this.hero.hit(from, this.cheats.immune)
    )
      return false;
    this.lose(what);
    return true;
  }
  /** In the two great fights he is back sooner. */
  private get quick() {
    return this.scene === 'crown' || this.scene === 'chest';
  }
  private lose(what: string) {
    this.cheats.struck?.(what, this.hero.x, this.hero.y);
    if (!this.cheats.immune) this.health--;
    this.hurt = 1;
    this.jolt = 5;
    this.say('hurt', this.hero.x, this.hero.y + 16);
    if (this.health <= 0) {
      this.hero.die();
      this.omen.start('last', this.quick ? 1 : 1.5);
      this.wait = 0;
      this.deaths++;
      this.say('death', this.hero.x, this.hero.y + 16);
      this.say('last', this.hero.x, this.hero.y + 16);
    }
  }
  private nuke() {
    this.jolt = 6;
    const h = this.hero,
      e = this.scene;
    if (e === 'climb') {
      scorch(this.yard, h.x, h.y + 60, 330, NUKE.small * this.cheats.power, true);
      this.yard.bolts = [];
    } else if (e === 'fall') {
      Down.blast(this.fall!);
      this.events.push(...this.fall!.events);
    } else if (e === 'chest') {
      const f = this.heart!;
      f.hp = nuked(f.hp, f.full);
      Heart.shock(f, h.x);
      this.hurt = 1;
    } else if (e === 'crown') {
      const f = this.fight!;
      f.hp = nuked(f.hp, f.full);
      f.flinch = 1;
      f.spits = [];
      f.waves = [];
      f.clots = [];
      this.hurt = 1;
    }
  }
  /** What a seeker can go after. */
  private prey(): number[][] {
    const h = this.hero;
    return this.scene === 'climb'
      ? (this.yard.foes.map(heart).filter(o => o?.[3]) as number[][])
      : this.scene === 'crown'
        ? Crown.targets(this.fight!).map(([x, y, r]) => [x, y, r])
        : this.scene === 'chest'
          ? Heart.targets(this.heart!).map(([X, Y, r]) => {
              const [x, y] = Heart.ground(X, Y);
              return [h.x + Heart.way(x, h.x), y, r];
            })
          : [];
  }
  /** The same in the picture, for the outline. A finger that is stuck can be hurt all along. */
  private soft() {
    const f = this.fight,
      all = this.prey();
    if (this.scene === 'crown' && f)
      f.fingers.forEach((q, i) => {
        if (Crown.stuck(q))
          for (const y of [14, 42, 98, 126, 154])
            all.push([q.x + Math.max(0, y - 60) * 0.12 * (i < 3 ? -1 : 1), y, Crown.STAB.r]);
      });
    return all.map(([x, y, r]) => {
      const p = this.show(x, y);
      return [p.x, p.y, r * p.k];
    });
  }
  private fresh(scene: Scene) {
    const h = this.hero;
    this.omen.stop();
    this.kit.clear();
    this.scene = scene;
    this.since = 0;
    this.air = null;
    this.base = 0;
    h.shots = [];
    h.flung = false;
    h.falling = null;
    h.gust = 0;
    h.sight = scene === 'crown' ? 460 : scene === 'chest' ? 360 : 300;
    h.hooks = scene === 'climb' && this.rings.length ? this.rings : null;
    h.carry = null;
    this.keeper.clear();
    this.flock.clear();
    this.yard = {
      foes: [],
      bolts: [],
      events: this.events,
      level: this.level,
      floor: x => Up.floorAt(x),
      next: () => this.born++,
    };
  }
  /** The ring over the raised arm, for the hook claw: both are in store. */
  private get rings() {
    return this.raised && this.climb.claw ? HOOKS : [];
  }
  /** The arm tips, and he climbs. Without a place to begin he comes from the road: then the picture goes on from what it showed, and he keeps what he carries. */
  private tips(at?: { rest?: number; end?: boolean }) {
    if (!at && this.hero.x < Up.TOP) {
      this.restart(Up.CHECKPOINTS.length - 1);
      this.hero.x = this.camS = Up.TOP;
    }
    const h = this.hero,
      a = new Ascent(this.level, {
        ...at,
        film: !at,
        seed: Math.round(this.time * 60) + 1,
        road: at ? undefined : { x: h.x, cam: this.camS, shot: this.shot, dir: h.dir },
      });
    a.time = this.time;
    a.kit.load(this.kit.save());
    a.hero.stamina = h.stamina;
    if (!at) a.health = mend(this, MENDS.climb);
    this.fresh('ascent');
    this.ascent = a;
    this.before = { seconds: this.seconds, deaths: this.deaths };
    this.hero = a.hero;
    this.kit = a.kit;
    this.health = a.health;
    this.checkpoint = Up.CHECKPOINTS.length + a.checkpoint;
  }
  /** Everything about the climb is its own. Here it is only passed on, until its hand has thrown him onto the halo. */
  private ascend(dt: number, keys: Keys, half: number) {
    const a = this.ascent!;
    a.cheats = this.cheats;
    a.still = this.still;
    a.onHit = this.onHit;
    a.pointer = this.pointer;
    a.health = this.health;
    a.step(dt, keys, half);
    this.seconds = this.before.seconds + a.seconds;
    this.deaths = this.before.deaths + a.deaths;
    this.time = a.time;
    this.since = a.since;
    this.health = a.health;
    this.checkpoint = Up.CHECKPOINTS.length + a.checkpoint;
    for (const e of a.heard) this.heard.push({ ...e, kind: SOUND[e.kind] ?? e.kind });
    a.heard.length = 0;
    if (a.ending && a.since >= GRASP.land) {
      const { hero, kit } = this.own;
      kit.load(a.kit.save());
      hero.stamina = a.hero.stamina;
      hero.winded = a.hero.winded;
      hero.dir = a.hero.dir;
      hero.state = 'free';
      this.ascent = null;
      this.hero = hero;
      this.kit = kit;
      hero.rise(0, 0);
      hero.grounded = true;
      this.camS = 0;
      this.shot = RING_SHOT;
      this.jolt = 7;
      this.dark = 0;
      this.climb.pose = TIPPED;
      this.enter(0, true);
    }
  }
  private restart(checkpoint: number) {
    if (!this.raised && checkpoint >= Up.CHECKPOINTS.length) {
      this.tips({ rest: checkpoint - Up.CHECKPOINTS.length });
      return;
    }
    const h = this.hero,
      x = (this.raised ? Up.RAISED : Up.CHECKPOINTS)[checkpoint];
    this.checkpoint = checkpoint;
    this.fresh('climb');
    this.fight = null;
    this.tall = null;
    // Whoever has seen the arm rise finds it risen, and the hand does not wipe over him a second time.
    const past = this.raised && checkpoint === 2 ? this.climb : null;
    this.climb = new Up.Climb(this.level, checkpoint, this.raised);
    if (past) this.climb.again(past);
    h.floor = a => Up.floorAt(a);
    h.rise(x, 0);
    h.grounded = true;
    h.dir = 1;
    this.health = this.max;
    this.dark = 1;
    this.camS = x;
    this.shot = this.want();
    this.look();
  }
  /** Onto the halo. */
  private enter(phase: number, keep = false) {
    const h = this.hero;
    this.fresh('crown');
    this.fight = Crown.begin(this.level, phase, -1, this.trial);
    this.tall = phase === 2 ? Stands.DONE : null;
    this.heard.push({ kind: 'crown', x: phase, y: 0 });
    {
      const f = this.fight;
      this.face = new Face();
      this.face.step(f, 0);
      h.floor = x => Crown.floorAt(f, x);
    }
    this.health = this.max;
    if (!keep) {
      h.rise(0, 0);
      h.grounded = true;
      this.camS = 0;
      this.shot = RING_SHOT;
      this.dark = 1;
    }
    this.kit.lay(34, 0);
    this.look();
  }
  private plunge(t = 0) {
    const h = this.hero;
    this.fresh('fall');
    this.fight = null;
    this.fall = Down.begin(this.level, t);
    h.rise(0, 0);
    h.safe = 1.5;
    h.grounded = false;
    h.falling = { r: Down.ROOM };
    this.health = this.max;
    this.dark = 1;
    this.look();
  }
  /** Into the chest: a phase of the last fight. wake: he has only just come down, and it still seems dead. */
  private open(phase: number, wake = false) {
    const h = this.hero;
    this.fresh('chest');
    this.fight = null;
    this.heart = Heart.begin(this.level, phase, -1, wake);
    this.heard.push({ kind: 'crown', x: phase, y: 0 });
    h.floor = () => 0;
    this.health = this.max;
    if (!wake) this.dark = 1;
    h.rise(0, 0);
    h.grounded = true;
    this.kit.lay(34, 0);
    this.camS = this.thrown = 0;
    this.shot = Depths.SHOT;
    this.look();
  }
  /** Out through the roof of the church, which bursts under him, and down on the wrist. */
  private hurl(t: number) {
    const h = this.hero;
    this.fresh('cast');
    this.fight = null;
    this.since = t;
    h.x = h.y = 0;
    h.flung = true;
    h.grounded = false;
    this.skip = new Skip();
    this.dark = 0;
    this.look();
  }
  /** Outside again: it bursts. */
  private burst() {
    this.fresh('blast');
    this.fight = null;
    const h = this.hero;
    h.x = h.y = 0;
    h.flung = true;
    h.grounded = false;
    this.skip = new Skip();
    this.dark = 0;
    this.look();
  }
  /** The place on the giant that a point of the flat road stands for. */
  private at(s: number): Spot {
    return this.scene === 'climb'
      ? onArm(s, this.climb.pose)
      : this.scene === 'crown'
        ? onHalo(s)
        : this.scene === 'chest' && !this.air
          ? Depths.inside(s)
          : this.scene === 'throw' ||
              this.scene === 'swallow' ||
              this.scene === 'land' ||
              this.scene === 'chest' ||
              this.scene === 'blast' ||
              this.scene === 'cast'
            ? this.air
              ? { ...this.air, p: add(this.air.p, this.air.t, s - this.base) }
              : this.spot
            : HOLE;
  }
  /** What the camera wants to see now. */
  private want(): Shot {
    const c = this.climb;
    switch (c.part) {
      case 'offering':
        return mixShot(CLOSE, WALK, ease((this.hero.x - 260) / 330));
      case 'reveal': {
        const t = c.reveal,
          k = ease(t / 3.5) * (1 - ease((t - Up.REVEAL.hold) / (Up.REVEAL.end - Up.REVEAL.hold)));
        return mixShot(WALK, VAST, k);
      }
      case 'swat':
        /* It steps back only when the hand is already on its way: before that nothing gives it away. */ return c.slap
          ? SWAT
          : WALK;
      case 'turning': {
        const t = c.turn;
        return t < 0 ? TURN : mixShot(TURN, OVER, ease(t / 1.9) * (1 - ease((t - 3.4) / 1.9)));
      }
      default:
        return c.rake === null ? TURN : RUN;
    }
  }
  private look() {
    const e = this.scene,
      t = this.since;
    if (e === 'climb') this.spot = onArm(this.camS, this.climb.pose);
    else if (e === 'crown') {
      this.spot = onHalo(this.camS);
      if (this.rising) return this.film();
    } else if (e === 'won') return;
    else if (e === 'fall') {
      this.spot = HOLE;
      this.shot = DEEP;
    } else if (e === 'cast') {
      const q = Cast.view(t);
      this.spot = q.spot;
      this.shot = q.shot;
      this.air = Cast.flung(t);
    } else if (e === 'blast') {
      const q = Beyond.view(t);
      this.spot = q.spot;
      this.shot = q.shot;
      this.air = Beyond.flung(t);
    } else if (e === 'land') {
      const q = Depths.fallIn(t),
        h = this.hero;
      h.falling = q.deep ? { r: 0 } : null;
      h.flung = !q.deep;
      if (q.deep) h.x = h.y = 0;
      this.air = this.spot = q.spot;
      this.shot = q.shot;
    } else if (e === 'chest') {
      const f = this.heart!;
      if (f.change !== null) {
        const q =
          f.change < 0
            ? Depths.gulping(this.thrown, f, this.still)
            : f.phase
              ? Tip.course(this.thrown, f.change, Depths.SHOT, this.still)
              : Depths.across(this.thrown, f.change);
        this.air = this.spot = q.spot;
        this.shot = q.shot;
      } else {
        this.air = null;
        this.spot = Depths.inside(this.camS);
      }
      this.camera.aim(
        this.spot,
        {
          ...this.shot,
          half: this.shot.half * (1 - 0.022 * f.thump),
          roll: this.still || f.phase < 2 ? 0 : 0.05 * Math.sin(this.time * 1.1),
        },
        ASP,
      );
      return;
    } else if (e === 'throw') {
      // one slow turn around him, past the whole of its face
      const k = ease(t / THROW),
        a = this.from,
        b = onHalo(0),
        q = between(a, b, k),
        up = Math.sin(Math.PI * Math.min(1, t / THROW));
      q.p = add(add(q.p, [0, 1, 0], 520 * up), [0, 0, 1], 1250 * up);
      this.air = this.spot = q;
      const s = mixShot(
        mixShot(RUN, { ...VAST, half: 380, x: 0, y: 40 }, ease(t / 1.1)),
        RING_SHOT,
        ease((t - THROW + 1.3) / 1.3),
      );
      this.shot = {
        ...s,
        yaw: this.still ? s.yaw * (1 - k) : s.yaw * (1 - k) - Math.PI * 2 * ease((t - 0.25) / (THROW - 0.5)),
        pitch: s.pitch + 0.32 * up,
      };
    } else {
      const k = ease((t - 1.1) / (SWALLOW - 1.5)),
        m = this.maw(),
        b: Spot = { ...this.from, p: m };
      const q = between(this.from, b, k);
      q.p = add(q.p, [0, 1, 0], 330 * Math.sin(Math.PI * k) * (1 - k * 0.4));
      this.air = this.spot = q;
      this.shot = mixShot(
        mixShot(RING_SHOT, { half: 640, x: 0, y: 40, yaw: 0, pitch: 1.05, roll: 0 }, ease((t - 0.9) / 1.7)),
        { half: 270, x: 0, y: 20, yaw: 0, pitch: 1.2, roll: 0 },
        ease((t - 2.7) / 2),
      );
    }
    this.camera.aim(
      this.spot,
      e === 'crown'
        ? {
            ...this.shot,
            half: this.shot.half * this.fit * (1 - 0.13 * Turns.held(this.omen.at('blind'))),
          }
        : this.shot,
      ASP,
    );
  }
  /** What is seen while it stands up: from the fight's camera into the scene, and back into the fight. */
  private film() {
    const t = this.tall!,
      v = Stands.view(t, this.hero.x, this.still);
    let w = v;
    if (t < 2) w = Stands.blend(...this.left, v, ease((t - 0.15) / 1.9));
    else if (t > Stands.END) {
      const c = this.camera;
      c.aim(this.spot, { ...RING_SHOT, half: RING_SHOT.half * this.fit }, ASP);
      const eye: V3 = [...c.eye],
        aim = add(c.eye, c.back, -c.far);
      w = Stands.blend(eye, aim, v, 1 - ease((t - Stands.END) / (Stands.DONE - Stands.END)));
    }
    this.shot = { ...RING_SHOT, half: w.shot.half };
    this.camera.aim(w.spot, w.shot, ASP);
    if (t > Stands.END) this.shot = RING_SHOT;
  }
  /** How the head is held. */
  private head(): Giant.Head {
    const f = this.fight,
      t = this.time,
      sway = Math.sin(t * 0.45) * 0.03;
    if (this.scene === 'crown' || this.scene === 'swallow') {
      const u = this.scene === 'swallow' ? ease(this.since / 1.6) : 0,
        eye = (i: number) => ((this.tall !== null && i < 2) || (i === this.face.burst && f!.phase > 0) ? -1 : 0.5);
      return {
        yaw: 0,
        pitch: 0.1 + sway - 1.15 * u,
        roll: 0.1 * Math.sin(t * 0.7) * (1 - u),
        jaw: Math.max(u, 0.4),
        eyes: [eye(0), eye(1), eye(2)],
        time: t,
      };
    }
    const r = this.climb.reveal,
      open = (i: number) => (r < 0 ? 0 : ease((r - Up.REVEAL.eyes[i]) / 0.35)),
      roar = r < 0 ? 0 : ease((r - Up.REVEAL.roar) / 0.4) * (1 - ease((r - Up.REVEAL.hold) / 1.2)),
      thrown = this.scene === 'throw' ? ease(this.since / 2) : 0;
    return {
      yaw: -0.75 * ease((r - 3.4) / 1.6) * (1 - thrown),
      pitch: 0.28 * ease((r - 3.4) / 1.6) * (1 - thrown) - 0.22 * roar + sway,
      roll: 0,
      jaw: 0.05 + 0.95 * roar + 0.35 * thrown,
      eyes: [open(0), open(1), open(2)],
      time: t,
    };
  }
  /** The point of the flat road that is seen in the same place as a point of the world. */
  private seen(p: V3): [number, number] {
    const q = this.camera.see(p);
    return this.flatAt([q.x, q.y]);
  }
  /** The point of the flat road under a point of the stage. */
  private flatAt([px, py]: [number, number]): [number, number] {
    let x = this.camS,
      y = 100;
    for (let i = 0; i < 9; i++) {
      const s = this.show(x, y);
      if (s.k <= 0) break;
      x += (px - s.x) / s.k;
      y += (py - s.y) / s.k;
    }
    return [x, y];
  }

  /** The middle of the open mouth, in the world. */
  private maw(): V3 {
    return Giant.onHead(this.head(), [0, -150, 260]);
  }

  /** A narrow window must not hide what fights him. */
  private fit = 1;
  step(dt: number, keys: Keys, half: number) {
    if (this.ascent) {
      this.ascend(dt, keys, half);
      return;
    }
    this.fit = fit(half);
    this.omen.step(dt);
    this.hero.whole = !!this.omen.kind;
    if (this.omen.past('blind', Turns.BLIND)) this.jolt = 12;
    const go = this.halt.pass(keys);
    if (!go) return;
    keys = go;
    if (this.cheats.breath) this.hero.stamina = 1;
    this.events.length = 0;
    if (this.rising) keys = this.stand(dt, keys);
    else if (this.tall !== null) this.tall += dt;
    this.time += dt;
    this.since += dt;
    if (this.scene !== 'won') this.seconds += dt;
    const h = this.hero,
      c = this.climb,
      e = this.scene;
    if (e === 'climb') h.bounds = c.bounds;
    else h.bounds = e === 'crown' ? [-Crown.EDGE, Crown.EDGE] : [-1e9, 1e9];
    if (e === 'climb')
      h.gust =
        c.locked && c.turn > 0 && c.turn < Up.ARENA.turn
          ? -30 * Math.sin((c.turn / Up.ARENA.turn) * Math.PI)
          : (this.yard.pull ?? 0);
    h.prey = this.prey();
    h.update(dt, e === 'won' || e === 'blast' || e === 'cast' ? {} : keys, Math.max(half, 300), this.time);
    this.hurt = Math.max(0, this.hurt - dt * 3);
    this.stung = Math.max(0, this.stung - dt);
    this.sore += ((this.stung > 0 ? 0.11 : 0) - this.sore) * Math.min(1, dt * 8);
    this.clear.step(dt);
    this.hush += (+(e === 'climb' && this.yard.foes.length > 0) * 0.5 - this.hush) * Math.min(1, dt * 1.5);
    this.jolt *= 1 - 6 * dt;
    if (this.scene === 'climb') {
      this.keeper.step(this.yard.foes, dt, this.hurt);
      this.flock.step(this.yard.foes, dt);
    }
    this.dark = Math.max(0, this.dark - dt * 1.4);
    if (e === 'climb') {
      this.rise(dt);
      if (this.ascent) return;
    } else if (e === 'crown') this.ring(dt);
    else if (e === 'throw') {
      h.x = 0;
      h.y = -24 * (1 - ease((this.since - THROW + 0.5) / 0.5));
      if (this.since >= THROW) {
        h.flung = false;
        h.rise(0, 0);
        h.grounded = true;
        this.camS = 0;
        this.shot = RING_SHOT;
        this.enter(0, true);
        this.say('landHalo', 0);
        this.jolt = 7;
      }
    } else if (e === 'swallow') this.gulp(dt);
    else if (e === 'land') {
      h.x = 0;
      h.y = h.flung ? -24 * (1 - ease((this.since - Depths.FALL_IN + 0.4) / 0.4)) : 0;
      if (this.since >= Depths.FALL_IN) {
        h.falling = null;
        h.flung = false;
        this.open(0, true);
        this.say('slam', 0);
        this.jolt = 10;
      }
    } else if (e === 'chest') this.beat(dt, keys);
    else if (e === 'fall') this.drop(dt, keys);
    else if (e === 'blast') this.tear(dt, keys);
    else if (e === 'cast') this.tumble(dt, keys);
    this.kit.step(dt, keys, this.field);
    this.steps(dt);
    this.follow(dt);
    this.look();
    for (const q of this.events) this.react(q);
    this.heard.push(...this.events);
    if (this.heard.length > 200) this.heard.splice(0, 100);
    if (this.dying && (this.wait += dt) > (this.quick ? 1.1 : 1.7)) {
      this.say('respawn', h.x);
      this.heard.push({ kind: 'respawn', x: h.x, y: 0 });
      this.kit.lose();
      if (this.scene === 'chest') this.open(this.heart!.phase);
      else if (this.fall && this.scene === 'fall') this.plunge(caught(this.fall.t));
      else if (this.fight) this.enter(this.fight.phase);
      else this.restart(this.checkpoint);
    }
  }
  private steps(dt: number) {
    const h = this.hero,
      w = this.was;
    if (h.clawed)
      this.say({ throw: 'clawThrow', bite: 'clawBite', miss: 'clawMiss', leave: 'clawLeave' }[h.clawed], h.x, h.y + 24);
    if (w.ground && !h.grounded && h.vy > 200) this.say('jump', h.x, h.y);
    if (!w.ground && h.grounded) this.say('land', h.x, h.y);
    if (h.grounded && Math.abs(h.vx) > 40) {
      w.stride += Math.abs(h.vx) * dt;
      if (w.stride > 25) {
        w.stride = 0;
        this.say('step', h.x, h.y);
      }
    }
    if (h.state === 'dash' && !w.dash) this.say('dash', h.x, h.y);
    if (h.winded && !w.winded) this.say('winded', h.x, h.y);
    w.dash = h.state === 'dash';
    w.winded = h.winded;
    w.ground = h.grounded;
  }
  private follow(dt: number) {
    const h = this.hero;
    if (this.scene === 'climb') {
      const c = this.climb,
        goal = c.locked ? Up.ARENA.x + (h.x - Up.ARENA.x) * 0.18 : h.x + (c.part === 'reveal' ? 0 : h.dir * 14);
      this.camS += (goal - this.camS) * Math.min(1, dt * 4);
      const w = this.want(),
        k = c.part === 'reveal' || (c.locked && c.turn > 0 && c.turn < 5.4) ? 0.35 : Math.min(1, dt * 1.9);
      this.shot = mixShot(this.shot, w, k);
    } else if (this.scene === 'chest' && this.heart!.change === null) {
      const f = this.heart!;
      /* Between him and it, so that both are seen. */ this.camS +=
        (h.x + clamp(Heart.way(f.x, h.x), -150, 150) * 0.4 - this.camS) * Math.min(1, dt * 4);
      this.shot = mixShot(this.shot, Depths.SHOT, Math.min(1, dt * 3));
    } else if (this.scene === 'crown') {
      /* His ground is one picture wide: it hardly moves. */ this.camS +=
        (h.x * 0.12 - this.camS) * Math.min(1, dt * 4);
      this.shot = mixShot(this.shot, RING_SHOT, Math.min(1, dt * 3));
    }
  }
  private pit(back: (x: number) => number) {
    const h = this.hero;
    if (h.y > -75 || this.dying) return;
    h.safe = 0;
    this.lose('Fell off');
    if (this.health > 0) {
      h.rise(back(h.x), 34);
      h.grounded = false;
    }
  }
  private rise(dt: number) {
    const c = this.climb,
      h = this.hero,
      part = c.part;
    c.step(dt, this.target, this.yard, !this.dying);
    this.pit(x => c.out(x));
    if ((c.part !== part || c.part === 'scraping') && !this.dying) {
      const i =
        c.part === 'swat'
          ? 1
          : c.part === 'turning'
            ? 2
            : c.part === 'scraping'
              ? this.raised || h.x > Up.CHECKPOINTS[3]
                ? 3
                : 2
              : 0;
      if (i > this.checkpoint && (this.raised || KEPT.arm.includes(i))) {
        this.checkpoint = i;
        if (i > 1) this.say('checkpoint', h.x);
      }
    }
    if (c.rake !== null) this.jolt = Math.max(this.jolt, 1.1);
    if (c.locked && c.turn > 0 && c.turn < Up.ARENA.turn) this.jolt = Math.max(this.jolt, 0.8);
    if (c.done && !this.raised) this.tips();
    else if (c.done && this.scene === 'climb') {
      this.from = onArm(h.x, c.pose);
      this.fresh('throw');
      this.checkpoint = 4;
      h.flung = true;
      h.x = h.y = 0;
      this.say('throw', 0);
      this.say('giantGroan', 0);
      this.jolt = 9;
    }
  }
  private ring(dt: number) {
    const f = this.fight!,
      h = this.hero;
    if (this.dying) return;
    if (this.rising) {
      for (const [at, kind] of Stands.SOUNDS) if (this.tall! >= at && this.tall! - dt < at) this.say(kind, h.x);
      if (h.y < -75) h.rise(Crown.firm(f, h.x), 34);
      this.jolt = 0;
      /* The rules go on just before its head is back beside him. */ if (this.tall! < Stands.END) return;
      f.change = Stands.DONE - this.tall!;
    }
    const phase = f.phase;
    f.eye = this.seen(this.face.eye(f));
    {
      const w = this.face.hole(f);
      f.wound = w && this.seen(w);
    }
    Crown.step(f, this.target, dt);
    Crown.carry(f, h);
    if (f.slide) {
      for (const d of this.kit.drops)
        if (d.y < 14 && Crown.floorAt(f, d.x) === 0) {
          /* Never into its blood, where he could not fetch it. */
          const most = Crown.EDGE - (f.trial ? Crown.MOAT.wide + 12 : 0);
          d.x = clamp(d.x + f.slide, f.side < 0 ? -most : -Crown.EDGE, f.side > 0 ? most : Crown.EDGE);
        }
      this.jolt = Math.max(this.jolt, f.trial ? 0.25 : 0.5);
    }
    this.face.step(f, dt);
    if (f.phase === 1 && phase === 0) this.omen.start('blind');
    if (f.phase === 2 && phase === 1) this.raise();
    for (const e of f.events)
      if (e.kind !== 'phase' || !this.rising)
        this.events.push({
          ...e,
          kind:
            e.kind === 'break' && f.phase !== phase ? (f.phase === 1 ? 'blind' : 'stands') : (NAMES[e.kind] ?? e.kind),
        });
    if (!f.won) this.pit((x: number) => Crown.firm(f, x));
    if (f.won && (this.wait = f.won && this.since > 0 ? this.wait + dt : 0) > 1.5) {
      this.wait = 0;
      this.from = onHalo(h.x);
      this.flat = h.x;
      const g = this.fight;
      this.fresh('swallow');
      this.fight = g;
      this.dropped = 0;
      this.say('haloBreak', h.x);
    }
  }
  /** Its second form is beaten. */
  private raise() {
    const c = this.camera;
    this.tall = 0;
    this.left = [[...c.eye], add(c.eye, c.back, -c.far)];
    this.skip = new Skip();
    this.hero.shots = [];
  }
  /** It stands up. He can do nothing but watch, or hold jump to have it over. Returns what he may still do. */
  private stand(dt: number, keys: Keys): Keys {
    this.tall! += dt;
    /* the last form is named once it is beside him */ if (!this.rising)
      this.events.push({ kind: 'phase', x: 2, y: 0 });
    if (this.skip.step(dt, keys) && this.tall! < Stands.SKIPPED) {
      this.tall = Stands.SKIPPED;
      this.dark = 1;
      this.say('standLook', this.hero.x);
    }
    this.hero.shots = [];
    return {};
  }
  /** The last fight. Between its parts it seizes him and throws him across the wheel. */
  private beat(dt: number, keys: Keys) {
    const f = this.heart!,
      h = this.hero;
    if (this.dying) return;
    this.straight.step(h.shots, h.x, dt);
    const was = f.change;
    /* Jump held down, and it has drunk. */ if (was === null) this.skip = new Skip();
    else if (was < 0 && this.skip.step(dt, keys)) Heart.full(f);
    Heart.step(f, this.target, dt);
    this.events.push(
      ...f.events
        .filter(e => e.kind !== 'heartBreak' || !f.phase)
        .map(e => (e.kind === 'heartBreak' ? { ...e, kind: 'drink' } : e)),
    );
    for (const e of f.events) {
      const wide =
          e.kind === 'spear'
            ? Heart.SPEAR.r + 5
            : e.kind === 'wave'
              ? Heart.WAVE.hand + 5
              : e.kind === 'jaws'
                ? Heart.BITE.r + 5
                : 0,
        by = wide ? missed([e.x], wide, x => Heart.way(x, h.x)) : null;
      if (by !== null) this.say('close', h.x + by);
    }
    if (f.change !== null && f.phase) this.tip(f, was, dt, keys);
    else if (f.change !== null) {
      if (was === null || was < 0) this.thrown = h.x;
      if (f.change >= 0 && (was === null || was < 0)) this.omen.start('drink');
      if (f.change < 0) this.jolt = Math.max(this.jolt, 0.6 + 2.2 * ease(1 + f.change / Heart.GULP));
      h.shots = [];
      const up = f.change > Depths.HANG;
      if (f.change > 0.55 && (was ?? 0) <= 0.55) this.jolt = 12;
      if (up && !h.flung) {
        h.flung = true;
        this.say('throw', h.x);
      }
      if (up) {
        h.x = 0;
        h.y = -24 * (1 - ease((f.change - Depths.HANG - Depths.ACROSS + 0.4) / 0.4));
      }
      if (f.change > Depths.HANG + Depths.ACROSS) {
        const x = Heart.across(this.thrown);
        Heart.land(f, x);
        this.events.push(...f.events);
        h.flung = false;
        h.rise(x, 0);
        h.grounded = true;
        this.camS = x;
        this.shot = Depths.SHOT;
        this.air = null;
        this.say('landHalo', x);
        this.jolt = 7;
      }
    }
    this.base = f.change === null || h.x === 0 ? 0 : this.thrown;
    if (f.won && (this.wait += dt) > 2.4) {
      this.wait = 0;
      this.burst();
    }
  }
  /** The giant falls with him inside, see Tip.ts. */
  private tip(f: Heart.Fight, was: number | null, dt: number, keys: Keys) {
    let t0 = was ?? -1;
    const h = this.hero,
      now = (at: number) => t0 < at && f.change! >= at;
    if (was === null) {
      this.thrown = h.x;
      this.skip = new Skip();
    }
    if (this.skip.step(dt, keys) && f.change! < Tip.AT.blow - 0.02) t0 = f.change = Tip.AT.blow - 0.02;
    const t = f.change!;
    h.shots = [];
    f.x = this.thrown;
    f.y = Tip.hang(t);
    for (const at of Tip.AT.beats)
      if (now(at)) {
        f.thump = 1;
        this.jolt = at < 1 ? 8 : 4;
        this.say('pump', h.x);
      }
    if (now(Tip.AT.lean)) this.say('giantFall', h.x);
    if (t > Tip.AT.lean && t < Tip.AT.loose) this.jolt = Math.max(this.jolt, 1.4 * ease((t - Tip.AT.lean) / 0.3));
    if (t >= Tip.AT.loose && t < Tip.AT.blow) {
      h.flung = true;
      h.x = h.y = 0;
    }
    if (now(Tip.AT.blow)) {
      h.flung = false;
      h.rise(0, 0);
      h.safe = 0; // Nothing can hurt him, so he doesn't flicker.
      h.grounded = true;
      this.jolt = 26;
      this.say('giantCrash', 0);
    }
    if (t >= Tip.AT.blow) h.x = h.y = 0;
    if (now(Tip.AT.wakes)) this.say('eyeOpen', 0);
    if (now(Tip.AT.rights + 0.45)) this.say('heartRoar', 0);
    if (t < Tip.AT.end) return;
    const x = Heart.across(this.thrown),
      high = 2 * Depths.HIGH - f.y;
    Heart.land(f, x);
    this.events.push(...f.events);
    f.y = high;
    f.wait = 0.6;
    f.choke = 0;
    this.thrown = x;
    h.x = x;
    h.y = 0;
    this.camS = x;
    this.shot = Depths.SHOT;
    this.air = null;
  }
  /** It cracks, bursts, and all of it falls into the black sun, he last, through its pupil: dark, one dot of light, white, silence. Holding jump goes to the white at once. */
  private tear(dt: number, keys: Keys) {
    const t = this.since,
      h = this.hero,
      now = (at: number) => t >= at && t - dt < at;
    h.x = h.y = 0;
    h.shots = [];
    for (const at of Beyond.CRACKS)
      if (now(at)) {
        this.say('blastCrack', 0);
        this.jolt = 5 + 3 * at;
      }
    if (now(BLAST_LEAD)) this.say('blast', 0);
    if (now(Beyond.BURST)) this.jolt = 26;
    if (now(Beyond.HOLD)) this.say('sunPull', 0);
    if (t > Beyond.HOLD) this.jolt = Math.max(this.jolt, 1.6 * ease((t - Beyond.HOLD) / 2.5));
    if (this.skip.step(dt, keys) && t < Beyond.WHITE) this.since = Beyond.WHITE;
    if (now(Beyond.END + 0.05)) this.say('sunOut', 0);
    if (this.since >= Beyond.WHITE + 0.3) {
      this.scene = 'won';
      this.since = 0;
      h.flung = false;
    }
  }
  /** He flies, and lands where the climb begins. Holding jump takes him down at once. */
  private tumble(dt: number, keys: Keys) {
    const t = this.since,
      h = this.hero;
    h.x = 0;
    h.y = -24 * (1 - ease((t - Cast.LAND + 0.35) / 0.35));
    h.shots = [];
    for (const [at, kind, jolt] of Cast.SOUNDS)
      if (t >= at && t - dt < at) {
        this.say(kind, 0);
        this.jolt = Math.max(this.jolt, jolt);
      }
    if (this.skip.step(dt, keys) && t < Cast.SKIPPED) this.since = Cast.SKIPPED;
    if (this.since >= Cast.LAND) {
      this.restart(0);
      this.dark = 0;
      this.shot = CLOSE;
      this.look();
      h.safe = 0;
      this.say('landHalo', h.x);
      this.say('dust', h.x);
      this.say('rubble', h.x);
      this.jolt = 9;
      this.halt.hold(5);
    }
  }
  /** The halo goes to pieces and he drops into its mouth. */
  private gulp(dt: number) {
    const h = this.hero,
      t = this.since;
    void dt;
    h.flung = t > 1.1;
    h.x = 0;
    if (t < 1.1) {
      h.floor = () => 0;
      h.y = 0;
      h.grounded = true;
    } else h.y = -24;
    const n = Math.floor(t * 5);
    if (n > this.dropped && t < 3) {
      this.dropped = n;
      this.say('rubble', 0);
      this.jolt = Math.max(this.jolt, 5);
    }
    if (t > 3.4 && t - dt <= 3.4) this.say('swallow', 0);
    this.dark = ease((t - SWALLOW + 1.3) / 0.8) + dt * 1.4;
    if (t >= SWALLOW) this.plunge();
  }
  private drop(dt: number, keys: Keys) {
    const h = this.hero,
      f = this.fall!;
    if (this.dying) {
      f.t += dt * 0.4;
      return;
    }
    for (const q of h.fired) Down.shoot(f, q.x, q.y, this.sight(keys, !!q.gun.turn), q.gun);
    const me = this;
    Down.step(
      f,
      {
        get x() {
          return h.x;
        },
        get y() {
          return h.y;
        },
        get vx() {
          return h.vx;
        },
        get vy() {
          return h.vy;
        },
        blow: (x, what) => me.blow(x, what),
        power: this.cheats.power,
      },
      dt,
    );
    this.events.push(...f.events);
    h.falling = { r: Down.ROOM };
    /* The air shakes him, harder the faster he goes. */ this.jolt = Math.max(
      this.jolt,
      0.35 + 0.5 * (f.t / Down.LONG),
    );
    if (f.done) {
      this.fresh('land');
      this.jolt = 5;
      this.dark = 0.9;
    }
  }
  /** What he aims at far below: whatever the pointer covers. Without a mouse, the nearest thing that has to be shot. */
  private sight(keys: Keys, finds = false): Down.Spot {
    const f = this.fall!,
      h = this.hero,
      E = DEEP.half / TAN;
    if (!keys.aim || finds) return Down.nearest(f, h.x, h.y);
    const X = keys.aim[0] + h.x,
      Y = keys.aim[1] + h.y;
    return Down.pointed(f, z => [(X * (E + z)) / E, (Y * (E + z)) / E]);
  }
  /** A flat point on the stage. */
  private show(x: number, y: number, z = 0) {
    return this.camera.see(lift(this.at(x), y, z));
  }
  /** Where in the throat something happened: at the gate he shoots at, or at himself. */
  private deepAt(x: number, y: number, kind: string): V3 {
    const f = this.fall!,
      far = Down.travel(f.t),
      q = kind === 'hurt' ? null : f.gates.find(q => q.at > far && q.parts),
      z = q ? q.at - far - 20 : 0,
      [a, b] = winding(far, z);
    return [x + a, y + b, -z];
  }
  private react(e: Event) {
    const k = e.kind,
      puff = (x: number, y: number) => {
        const p = this.scene === 'fall' ? this.camera.see(this.deepAt(x, y, k)) : this.show(x, y);
        if (p.k > (this.scene === 'fall' ? 0.05 : 0.3))
          this.onHit(
            p.x,
            p.y,
            k === 'hit' || k === 'blocked'
              ? e.deep
                ? 2
                : 1
              : k === 'weepLand' ||
                  k === 'soulLand' ||
                  k === 'vesselSpit' ||
                  k === 'vesselCut' ||
                  k === 'jaws' ||
                  k.startsWith('clot')
                ? 3
                : undefined,
          );
      };
    if ((this.scene === 'crown' || this.scene === 'chest') && HALT[k]) {
      const q = this.fight ?? this.heart;
      this.halt.hold(HALT[k]);
      if (q) q.late = Math.min(0.4, q.late + HALT[k] / 60);
    }
    if ((k === 'hit' && this.kit.sparks()) || k === 'bone' || k === 'spark' || k === 'weepLand' || k === 'clotHit')
      puff(e.x, e.y + 2);
    if (k === 'vesselSpit') puff(e.x, 6);
    if (k === 'ropeSlap') puff(e.x, e.y);
    if (k === 'vesselCut') for (let i = 0; i < 4; i++) puff(e.x, e.y - i * 14);
    if (k === 'clotPop' || k === 'clotBurst') {
      puff(e.x, e.y);
      puff(e.x, e.y + 6);
    }
    if (k === 'knotBurst' || k === 'fangBreak')
      for (let i = 0; i < 4; i++) puff(e.x + Math.sin(i * 2.4) * 16, e.y + Math.cos(i * 2.4) * 16);
    if (k === 'caulTear') {
      this.jolt = 6;
      for (let i = 0; i < 12; i++) puff(Math.sin(i * 2.4) * 14 * i, Math.cos(i * 2.4) * 14 * i);
    }
    if (k === 'cocoon' || k === 'hurt') {
      puff(e.x, e.y);
      puff(e.x, e.y);
    }
    if (k === 'dust') {
      puff(e.x - 18, 3);
      puff(e.x + 18, 3);
    }
    if (k === 'close') {
      this.clear.near = 1;
      const s = Math.sign(this.hero.x - e.x) || 1;
      for (let i = 0; i < 3; i++) puff(e.x + s * (16 + i * 11), 3 + i * 5);
    }
    if (k === 'fingerStab') {
      puff(e.x - 12, 3);
      puff(e.x + 12, 3);
      this.jolt = Math.max(this.jolt, 4);
    }
    if (k === 'fingerCut') {
      this.jolt = 7;
      for (let i = 0; i < 6; i++) this.gorePuff(e.x, 50 + i * 9);
    }
    if (k === 'tap') puff(e.x, 2);
    if (k === 'biteDown') {
      this.jolt = 11;
      for (let i = -2; i <= 2; i++) puff(e.x + i * 13, 4);
    }
    if (k === 'biteOff') {
      this.jolt = 9;
      for (let i = -2; i <= 2; i++) puff(e.x + i * 15, -4);
    }
    if (k === 'demonLand') {
      this.jolt = Math.max(this.jolt, 4);
      puff(e.x - 14, 3);
      puff(e.x + 14, 3);
    }
    if (k === 'nukeLand') this.halt.hold(NUKE.hold);
    if (k === 'rocketBoom') {
      this.jolt = Math.max(this.jolt, this.kit.thud);
      const p = this.show(e.x, e.y);
      if (p.k > 0.3) for (let i = 0; i < 3; i++) this.onHit(p.x + i * 5 - 5, p.y, 1);
    }
    if (k === 'heartRoar' || k === 'drink' || k === 'blind') this.jolt = 9;
    if (k === 'jaws') {
      this.jolt = 14;
      for (let i = -4; i <= 4; i++) puff(e.x + i * 14, 4);
    }
    if (k === 'wave') this.jolt = Math.max(this.jolt, 6);
    if (k === 'soulLand' && e.y > 0) puff(e.x, 4);
    if (k === 'clench' || k === 'jet') this.jolt = Math.max(this.jolt, 4);
    if (k === 'spear') this.jolt = 5;
    if (k === 'heartDie') {
      this.jolt = 14;
      this.hurt = 1;
      for (let i = 0; i < 14; i++) puff(e.x + Math.sin(i * 2.4) * 60, e.y + 40 + Math.cos(i * 3.1) * 50);
    }
    if (k === 'handSlap') this.jolt = 10;
    if (k === 'slump' || k === 'spent') this.jolt = Math.max(this.jolt, 8);
    if (k === 'giantRoar') this.jolt = 7;
    if (k === 'haloBreak') this.jolt = 12;
    if (k === 'gullet') this.jolt = 3;
    if (k === 'hit' && this.fight) this.stung = 0.15;
  }

  /** What a nail leaves where it drags: dust and smoke, and now and then a spark. */
  private scratched = 0;
  private scratch(x: number) {
    if (this.time < this.scratched) return;
    this.scratched = this.time + 0.09;
    const p = this.show(x, 2);
    if (p.k > 0.3) this.onHit(p.x, p.y, Math.random() < 0.12 ? 3 : 4);
  }
  /** A splash of its blood. */
  private gorePuff(x: number, y: number) {
    const p = this.show(x, y);
    if (p.k > 0.3) this.onHit(p.x, p.y, 3);
  }

  frame(look: Look, half: number): Frame {
    if (this.ascent) return this.ascent.frame(look, half);
    this.blaze.length = 0;
    const T = THEMES.giant,
      C = colours('giant'),
      t = this.time,
      at = Math.floor(t * look.animFps) / look.animFps,
      h = this.hero,
      cam = this.camera,
      m = this.marks,
      F = this.foeLimbs,
      l: Light[] = [],
      c = lin,
      flick = 0.85 + 0.15 * Math.sin(t * 9) * Math.sin(t * 5.3),
      pieces: Piece[] = [],
      put = putter(pieces),
      end = this.scene === 'won' || this.last,
      fell = this.scene === 'fall',
      deep = this.scene === 'land' || this.scene === 'chest',
      out = this.scene === 'blast' && !end,
      k0 = 108 / this.shot.half;
    m.clear();
    this.gore.clear();
    F.n = 0;
    this.clear.begin();
    const g = h.build(this.limbs, 0, 0);
    if (!fell && !end && !out && this.scene !== 'cast') drawKit(this.kit, this.limbs, m, h.shots, 0, 0, at);
    const tipping = this.scene === 'chest' ? Tip.at(this.heart) : null,
      sprites = h.sprites(t, 0, 0),
      meshes: Mesh[] = [];
    let win: [number, number];
    if (end) {
      win = [0, 9999];
      sprites.length = 0;
      this.limbs.n = 0;
      if (this.last) Beyond.last(this.since, this.limbs, l);
    } else if (fell) win = this.under(l, m, put, meshes, sprites, flick);
    else if (out) {
      win = this.outside(l, m, meshes, sprites);
    } else if (this.scene === 'cast') {
      win = this.above(l, m, meshes, sprites);
    } else {
      if (deep) {
        win = [0, 9999];
        this.wheel(l, meshes, flick);
      } else {
        win = Giant.sunAt(cam, this.sunUp?.at);
        const beat = Math.max(0, Math.sin(t * 2.2)) ** 6;
        if (this.tall === null)
          meshes.push(
            Giant.body(0.7 + 0.5 * beat),
            ...Giant.arm(this.climb.pose),
            ...this.dead.others(this.scene === 'climb' && this.climb.part !== 'reveal' ? h.x / 3200 : 0),
          );
        else meshes.push(...Stands.giant(this.tall, this.scene === 'crown' && !this.rising));
        meshes.push(...this.behind(Giant.head(this.head(), 0.6 + 0.4 * beat)));
        if (this.tall !== null) for (const q of meshes) if (q.mesh === 'skull') q.mesh = 'skull-bare';
        if (this.scene === 'climb') this.dead.stir(meshes, t, h.x, this.at(h.x).p);
        const lit = this.scene === 'climb' ? 0.55 : 1;
        l.push(
          {
            at: [clamp(win[0], -190, 190), clamp(win[1], 40, 260), -200],
            range: 640,
            color: c(T.key),
            k: 2.4,
            air: 0.0001,
          },
          { at: [-210, 215, 85], range: 430, color: c(T.key), k: 1.1 * lit, air: 0.0001 },
          { at: [240, 40, -10], range: 360, color: c(T.fill), k: 1.9, air: 0.04 },
        );
        if (this.scene === 'climb') this.arm(l, m, F, meshes, flick, pieces);
        else if (this.scene === 'crown') this.crown(l, m, F, meshes, flick);
        else this.between(l, meshes, m, flick);
      }
      this.clear.dim(
        meshes,
        deep
          ? ['chest', 'fiend', 'shade', 'riven', 'maw', 'hooks', 'ball', 'lid', 'cage']
          : ['halo', 'arm', 'palm', 'grip'],
      );
      this.flatten(pieces, F, m);
      flattenBlood(
        this.gore,
        (x, y) => this.show(x, y),
        x => cam.lean(this.at(x)),
      );
      this.flatten([], this.limbs, null);
      for (const s of sprites) {
        const q = this.show(s.x, s.y),
          sp = this.at(s.x);
        s.x = q.x;
        s.y = q.y;
        s.scale *= q.k;
        s.z *= Math.min(1.4, q.k);
        s.angle = (s.angle ?? 0) + cam.lean(sp) + (tipping === null ? 0 : Tip.tumble(tipping, this.still));
      }
      const eye = this.show(g.slit[0] + h.dir * 9, g.slit[1]);
      l.splice(3, 0, {
        at: [eye.x, eye.y, 66],
        range: Math.max(30, (62 + 40 * this.clear.near) * k0),
        color: c('#59e6ff'),
        k: (0.8 + h.heat * 0.55 + 5 * this.clear.near ** 2) * (k0 < 0.2 ? 2.4 : 1),
        air: k0 < 0.2 ? 1.2 : 0.18,
      });
      for (const [x, y, range, k, air] of shotLights(h)) {
        const q = this.show(x, y);
        l.splice(4, 0, { at: [q.x, q.y, 58], range: range * Math.max(0.5, k0), color: c('#59e6ff'), k, air });
      }
    }
    const j = this.still ? 0 : this.jolt,
      focus = out || this.scene === 'cast' ? this.show(0, 0) : fell ? cam.see([h.x, h.y, 0]) : this.show(h.x, h.y + 24);
    l.unshift(
      ...kitLights(this.kit, h).map(([x, y, range, k, air]): Light => {
        const q = fell ? cam.see([x, y, 0]) : this.show(x, y);
        return { at: [q.x, q.y, 60], range: range * Math.max(0.5, k0), color: c('#59e6ff'), k, air };
      }),
    );
    if (this.rising) this.glow(l, win);
    if (l.length > 8) l.length = 8;
    const hot = lin(T.blood ?? T.fire);
    return {
      ...(this.scene === 'chest'
        ? { blaze: this.blaze, dim: 0.38 * Math.min(1, this.blaze.reduce((a, b) => a + b.k, 0) / 2), him: 0.5 }
        : {}),
      soft: this.soft(),
      marks: m,
      blood: this.gore,
      ...this.turned(hot, [focus.x, focus.y], l),
      ...bombLook(this.kit, h, (x, y) => this.place(x, y), this.still),
      ...(this.scene === 'cast' ? Cast.around(this.since) : {}),
      time: t,
      cam: 0,
      ground: -9999,
      pieces,
      limbs: this.limbs,
      foes: F,
      sprites,
      lights: l,
      colours: { ...C, win },
      hurt: Math.min(1, Math.max(this.hurt, this.sore)),
      beat: 0,
      focus: [focus.x, focus.y],
      calm: 0.12,
      ash: 1,
      scene: {
        casts: this.clear.casts,
        ...Giant.scene(
          cam,
          meshes,
          end
            ? 4
            : out
              ? Beyond.swell(this.since)
              : this.scene === 'cast'
                ? Cast.swell(this.since)
                : (this.sunUp?.size ?? 0.15),
          fell || deep,
        ),
        ...(this.scene === 'chest' && this.heart && (this.heart.phase > 1 || (Tip.at(this.heart) ?? 0) >= Tip.AT.blow)
          ? { sunSize: 0.066, sun: this.sky() }
          : {}),
        /* Under 0 tells abyss.glsl that he falls: the sun is then where the throat leads, far below the last ring that is drawn. */
        ...(fell ? { sun: this.bottom(), sunSize: -1 } : {}),
        ...(out ? { look: Beyond.look(this.since) } : {}),
        ...(this.sunUp ? { sun: this.sunUp.at, fog: Stands.fog(this.tall!) } : {}),
      },
      fade:
        this.white() > 0
          ? -this.white()
          : clamp(
              Math.max(
                ease(this.dark),
                this.rising && this.still ? Stands.dip(this.tall!) : 0,
                this.dying ? ease((this.wait - (this.quick ? 0.88 : 1.45)) / 0.2) : 0,
              ),
              0,
              1,
            ),
      shake: [Math.sin(t * 91) * j, Math.cos(t * 73) * j * 0.6],
    };
  }
  /** Where the throat disappears from sight, seen from him. */
  private bottom(): V3 {
    const far = 4100,
      [a, b] = winding(Down.travel(this.fall!.t), far),
      e = this.camera.eye;
    return unit([a - e[0], b - e[1], -far - e[2]]);
  }
  /** The light while it stands up: the sun behind everything, its heart, its eye, and he. At the end the fight's own comes back. */
  private glow(l: Light[], win: [number, number]) {
    const t = this.tall!,
      T = THEMES.giant,
      cam = this.camera,
      back = ease((t - Stands.END) / (Stands.DONE - Stands.END)),
      c = cam.see([0, 3180, 500]),
      heat = Stands.heart(t),
      own: Light[] = [];
    if (c.k > 0 && heat > 0.12 && back < 1)
      own.push({
        at: [c.x, c.y, 30],
        range: Math.max(20, 1500 * c.k),
        color: lin(T.fire),
        k: 2.6 * (heat - 0.1) * (1 - back),
        air: 0.1 * heat,
      });
    if (back > 0) {
      l.splice(0, l.length, ...l.filter(q => q.k > 0.01).slice(0, 8 - own.length), ...own);
      return;
    }
    const quiet = 1 - 0.55 * ease(t / 0.4) * (1 - ease((t - Stands.BLOW) / 0.6)),
      key = lin(T.key),
      he = cam.see(add(onHalo(this.hero.x).p, [0, 1, 0], 26)),
      size = Math.min(1, he.k),
      e = cam.see(Stands.brow(t)),
      near = clamp(e.k * 4, 0, 1),
      eye = Stands.pose(t).eyes[2];
    own.unshift(
      {
        at: [clamp(win[0], -190, 190), clamp(win[1], 40, 260), -200],
        range: 640,
        color: key,
        k: 2.4 * quiet,
        air: 0.0001,
      },
      { at: [-210, 215, 85], range: 430, color: key, k: 0.8 * quiet, air: 0.0001 },
      { at: [240, 40, -10], range: 360, color: lin(T.fill), k: 1.9 * quiet, air: 0.03 },
    );
    if (he.k > 0)
      own.push({
        at: [he.x, he.y, 62],
        range: Math.max(6, 62 * size),
        color: lin('#59e6ff'),
        k: 1.6 + 0.6 * (1 - size),
        air: 0.2 + 0.35 * (1 - size),
      });
    if (eye > 0.1 && e.k > 0)
      own.push({
        at: [e.x, e.y, e.z + 40],
        range: Math.max(9, 420 * e.k),
        color: lin(T.fire),
        k: (2.4 - 1.9 * near) * eye,
        air: (0.5 - 0.46 * near) * eye,
      });
    l.splice(0, l.length, ...own);
  }
  /** Where the sun stands and how large, once it has begun to stand up. */
  private get sunUp() {
    return this.tall !== null && (this.scene === 'crown' || this.scene === 'swallow') ? Stands.sun(this.tall) : null;
  }
  /** What the head or the heart becomes between its phases, or his death. */
  private turned(hot: number[], he: [number, number], _l: Light[]): Pick<Frame, 'omen'> {
    const o = this.omen,
      B = o.at('blind'),
      D = o.at('drink'),
      f = this.fight,
      q = this.heart,
      on = (p: V3): [number, number] => {
        const s = this.camera.see(p);
        return [s.x, s.y];
      };
    if (B !== null && f) {
      const at = on(this.face.hole(f) ?? this.face.eye(f)),
        foot = this.show(this.hero.x, 0);
      return { omen: { kind: 'blind', at, hot: MOLTEN, ...Turns.blind(B, at, [foot.x, foot.y], f.side, this.still) } };
    }
    if (D !== null && q) {
      const p = this.camera.see([...Heart.plane(q.x, q.y), 0]);
      return {
        omen: { kind: 'drink', at: [p.x, p.y], hot: [1.5, 0.2, 0.12], ...Turns.drink(D, p.k, this.still) },
      };
    }
    return o.dress(he, hot, this.still);
  }
  /** How white the picture is: when its heart gives out, when it bursts, and at the way out, where it stays. */
  private white() {
    const t = this.since;
    return this.scene === 'won'
      ? 1
      : this.scene === 'chest' && this.heart!.won
        ? ease((this.wait - 2.05) / 0.35)
        : this.scene === 'cast'
          ? Cast.flash(t)
          : this.scene === 'blast'
            ? t >= Beyond.WHITE
              ? ease((t - Beyond.WHITE) / 0.16)
              : Math.max(t < 0.5 ? 1 - ease(t / 0.5) : 0, Beyond.flash(t)) * (this.still ? 0.6 : 1)
            : 0;
  }
  private outside(l: Light[], m: Marks, meshes: Mesh[], sprites: Sprite[]): [number, number] {
    const t = this.since,
      cam = this.camera,
      win = Giant.sunAt(cam),
      T = THEMES.giant,
      c = lin;
    this.limbs.n = 0;
    meshes.push(...Beyond.blast(t, this.climb.pose));
    l.push(
      {
        at: [clamp(win[0], -190, 190), clamp(win[1], 40, 260), -200],
        range: 640,
        color: c(T.key),
        k: 2.6,
        air: 0.0001,
      },
      { at: [-210, 215, 85], range: 430, color: c(T.key), k: 1.2, air: 0.0001 },
      { at: [240, 40, 10], range: 360, color: c(T.fill), k: 2, air: 0.04 },
    );
    Beyond.blaze(t, cam, m, l);
    if (t < Beyond.BURST) sprites.length = 0;
    else {
      for (const s of sprites) {
        const q = this.show(s.x, s.y);
        s.x = q.x;
        s.y = q.y;
        s.scale *= q.k;
        s.z = 60;
        s.angle = (s.angle ?? 0) + (t - Beyond.BURST) * 1.1;
      }
      Beyond.spark(t, cam, this.limbs, l);
      if (sprites[0] && sprites[0].scale < 0.03) sprites.length = 0;
    }
    return win;
  }
  /** On the way out of the church. */
  private above(l: Light[], m: Marks, meshes: Mesh[], sprites: Sprite[]): [number, number] {
    const t = this.since,
      cam = this.camera,
      win = Giant.sunAt(cam),
      T = THEMES.giant;
    this.limbs.n = 0;
    meshes.push(...Cast.stage(t, this.climb.pose));
    l.push(
      {
        at: [clamp(win[0], -190, 190), clamp(win[1], 40, 260), -200],
        range: 640,
        color: lin(T.key),
        k: 2.6,
        air: 0.0001,
      },
      { at: [-210, 215, 85], range: 430, color: lin(T.key), k: 0.7, air: 0.0001 },
      {
        at: [240, 40, -10],
        range: 360,
        color: lin(T.fill),
        k: 1.9 + 2.6 * clamp(3 - 2 * Math.abs(t - Cast.SHUT), 0, 1),
        air: 0.04,
      },
    );
    Cast.blaze(t, cam, m, l);
    for (const s of sprites) {
      const q = this.show(s.x, s.y);
      s.x = q.x;
      s.y = q.y;
      s.scale *= q.k;
      s.z = 60;
      s.angle = (s.angle ?? 0) + Cast.spin(t);
    }
    Cast.spark(t, cam, this.limbs, l);
    return win;
  }
  /** The moment between the pupil and the white: nothing but a dot. */
  private get last() {
    return this.scene === 'blast' && this.since >= Beyond.END;
  }
  /** What can hurt, and whether it missed: game/clear.ts. */
  private clear = new Clear();
  /** The far giant steps back while creatures are about. */
  private hush = 0;
  /** From the flat road to the picture: moves, leans and sizes everything drawn on it. */
  private flatten(pieces: Piece[], limbs: Limbs, m: Marks | null) {
    const cam = this.camera;
    for (const p of pieces) {
      const q = this.show(p.x, p.y);
      p.angle += cam.lean(this.at(p.x));
      p.x = q.x;
      p.y = q.y;
      p.scale *= q.k;
      p.z *= q.k;
    }
    const d = limbs.data;
    for (let i = 0; i < limbs.n * 12; i += 4) {
      if (i % 12 === 8) continue;
      const q = this.show(d[i], d[i + 1]);
      d[i] = q.x;
      d[i + 1] = q.y;
      d[i + 2] *= q.k;
      d[i + 3] *= q.k;
    }
    if (m)
      for (let i = 0; i < m.n * 8; i += 8) {
        const a = m.data,
          kind = a[i],
          q = this.show(a[i + 1], a[i + 2]),
          lean = cam.lean(this.at(a[i + 1]));
        if (kind === 3) {
          const e = this.show(a[i + 4], a[i + 5]);
          a[i + 4] = e.x;
          a[i + 5] = e.y;
        } else if (kind === 1 || kind === 7) a[i + 4] += lean;
        else {
          a[i + 6] = lean;
          if (kind === 4) a[i + 4] *= q.k;
        }
        a[i + 1] = q.x;
        a[i + 2] = q.y;
        a[i + 3] *= q.k;
      }
  }
  /** The fire in a wound: embers far down, a glow that climbs to the brim, and then it stands over the road. The same fire as the furnace at the end of act 1, because it is the same place. */
  private fire(a: number, b: number, l: Light[], m: Marks, flick: number, reach: number) {
    const x = (a + b) / 2;
    if (Math.abs(x - this.camS) > reach) return;
    const w = Up.FIRES.find(f => f.a >= a && f.b <= b),
      n = Math.round((b - a) / 15),
      over = w ? this.climb.blaze(w) : -1,
      hot = ease((over + 1) / 0.6),
      top = (k: number) => (k > 0 ? Up.FIRE.high : 42) * k;
    for (let i = 0; i < n; i++) {
      const at = a + 15 + ((b - a - 30) * i) / (n - 1),
        k = w && at > w.a - 1 && at < w.b + 1 ? over : -1;
      m.fire(at, -66, 13, 66 + top(k) + 7 * Math.sin(this.time * 7 + i * 2.3), a + i * 4.1);
    }
    const q = this.show(x, Math.min(0, top(over)) - 4);
    l.push({
      at: [q.x, q.y, 50],
      range: (95 + 75 * hot) * q.k,
      color: lin(THEMES.ossuary.fire),
      k: (0.7 + 2.6 * hot) * flick,
      air: 0.15 + 0.25 * hot,
    });
  }
  private arm(l: Light[], m: Marks, F: Limbs, meshes: Mesh[], flick: number, pieces: Piece[]) {
    const c = this.climb,
      h = this.hero,
      t = this.time,
      G = this.gore,
      fire = lin(THEMES.giant.blood!),
      wide = this.shot.half > 600,
      reach = this.shot.half * 2.1;
    if (!wide) {
      for (const [a, b] of WOUNDS) this.fire(a, b, l, m, flick, reach);
      const V = blazing(c.tide, h.x);
      if (V) {
        const q = this.show(V.x, V.y);
        m.face.set([q.x, q.y, V.size * q.k, V.show, V.tilt + this.camera.lean(this.at(V.x)), V.scream]);
      }
    }
    if (!wide) {
      meshes.push(...this.keeper.draw(x => this.at(x), [h.x, h.y], t, this.level));
      bleed(this.yard.foes, G, t, this.level);
      this.keeper.bleed(F);
      this.flock.draw(pieces, G, t, this.level);
      // The rope's light runs over the ground before the rope is there.
      for (const f of this.yard.foes) {
        const m = f.kind === 'twin' && mate(f, this.yard.foes);
        if (!m || f.x > m.x || f.mode !== 'walk') continue;
        const { falls } = rope(f, m);
        for (const x of [-0.5, 0, 0.5]) {
          const q = this.show((f.x + m.x) / 2 + (x * (m.x - f.x)) / 2, 3);
          if (falls > 0.05 && Math.abs(q.x) < 240)
            l.push({ at: [q.x, q.y, 22], range: (30 + 40 * falls) * q.k, color: fire, k: 6 * falls * falls, air: 0 });
        }
      }
      for (const f of [...this.yard.foes].sort((a, b) => Math.abs(a.x - h.x) - Math.abs(b.x - h.x))) {
        const o = heart(f);
        if (!o || l.length > 6) continue;
        /* The flesh of the big one never shines: its light falls on the skull above it. */ const big =
            f.kind === 'glutton',
          q = this.show(o[0] + f.dir * (big ? 5 : 8), o[1] + (big ? 26 : 4));
        if (Math.abs(q.x) < 220)
          l.push({
            at: [q.x, q.y, 62],
            range: (big ? 58 : 105) * q.k,
            color: lin(menace(f) > 0.5 && !big ? '#ffb060' : '#fff2e0'),
            k: big
              ? 1.6
              : /* a black rag, and only its throat burns */ isBat(f.kind)
                ? 0.9 + f.pain * 1.5 + 2 * menace(f) * flick
                : 2.9 + f.pain * 1.5 + 1.8 * menace(f) * flick,
            air: big ? 0.01 : 0.03 + 0.09 * menace(f),
          });
      }
    }
    if (!wide)
      for (const q of this.rings)
        if (Math.abs(q.x - this.camS) < reach)
          drawRing(
            F,
            q.x,
            q.y,
            t,
            h.aimed === q.id ? 1 : 0,
            h.on === 'rope' && h.claw?.id === q.id ? clamp((h.x - q.x) / 160, -0.6, 0.6) : 0,
          );
    for (const [i, b] of this.yard.bolts.entries())
      if (b.what === 'Coal from the wound') m.coal(b.x, b.y, b.r + 1.5, 0, b.r);
      else if (b.y > -26) G.drop(b.x, b.y, b.vx, b.vy, b.r + 1.5, i);
    const K = Up.HAND,
      s = c.slap;
    if (s) {
      const up = Up.reach(s.t, s.warn),
        low = clamp(1 - up / 420, 0, 1);
      const hand = spread(Giant.slap(this.at(s.x), up + 78 * K, Up.BACK, 0.9, false, false, K)),
        here = ease(s.t / 0.45) * (1 - ease((s.t - s.warn - Up.SWAT.down) / 0.5));
      meshes.push(...hand);
      this.clear.threat(here, hand[0]);
      this.clear.shade(
        Up.FINGERTIPS.map(f => this.at(s.x + f).p),
        up,
        Up.WIDE,
        here,
        this.at(s.x).u,
      );
      const f = Up.FINGERTIPS.map(f => s.x + f).sort((a, b) => Math.abs(a - h.x) - Math.abs(b - h.x))[0],
        q = this.show(f, 10);
      if (q.k > 0.1 && low > 0)
        l.push({
          at: [clamp(q.x, -230, 230), q.y, 40],
          range: (40 + 60 * low) * q.k,
          color: fire,
          k: 1.4 * low * low * flick,
          air: 0.06 * low,
        });
    }
    if (c.wipe) {
      const w = c.wipe,
        moving = w.t > w.warn,
        hand = spread(
          Giant.slap(
            this.at(w.x + Up.WIPE.wide / 2),
            Up.wiped(w) - 90 * K + (moving ? 4 * Math.sin(w.x * 0.09) : 0),
            0,
            0,
            true,
            false,
            K,
          ),
        );
      meshes.push(...hand);
      this.clear.threat(ease(w.t / 0.5), hand[0]);
      /* He only scratches himself. The hand is what hurts, so it has the light, and behind its nails the skin glows faintly and goes out. */ if (
        w.landed
      ) {
        if (moving) this.scratch(w.x + 10 + Up.WIPE.wide * Math.random());
        G.scar(w.x + Up.WIPE.wide - 10, Math.min(w.x + Up.WIPE.wide + 230, HANGS[0] + Up.WIPE.ahead + Up.WIPE.wide), 1);
      }
      const q = this.show(w.x, 50);
      if (q.k > 0.1)
        l.push({
          at: [clamp(q.x - 50, -230, 230), q.y + 20, 110],
          range: 170 * q.k,
          color: lin('#ffdcb8'),
          k: 1.6 * ease(w.t / 0.5),
          air: 0.01,
        });
    }
    this.clear.quiet = Math.max(this.clear.quiet, this.hush);
    if (c.off)
      meshes.push(
        ...spread(
          Giant.slap(
            this.at(c.off.x - Up.RAKE.reach),
            66 * K + 620 * ease(c.off.t / Up.RAKE.off),
            Up.BACK,
            0.9,
            false,
            false,
            K,
          ),
        ),
      );
    if (c.rake !== null) {
      const x = c.rake - Up.RAKE.reach,
        n = c.raked,
        hand = spread(
          Giant.slap(
            this.at(x),
            66 * K + 7 * Math.sin(n * 0.11),
            Up.BACK,
            0.9 + 0.05 * Math.sin(n * 0.05),
            false,
            false,
            K,
          ),
        );
      meshes.push(...hand);
      this.clear.threat(1, hand[0]);
      this.scratch(c.rake - 10 - 90 * Math.random());
      G.scar(x - 260, x - 30, -1);
      const q = this.show(c.rake, 50);
      if (q.k > 0.1)
        l.push({
          at: [clamp(q.x + 50, -230, 230), q.y + 20, 110],
          range: 170 * q.k,
          color: lin('#ffdcb8'),
          k: 1.6,
          air: 0.01,
        });
    }
  }
  /** Its face, its fingers and what lives in its eye. */
  private face = new Face();
  /** The whole head, behind the halo. It sinks when the fight begins, to come up beside him, and rises again to swallow him. */
  private behind(head: Mesh[]): Mesh[] {
    const down =
      this.scene === 'crown'
        ? ease(this.fight!.t / 1)
        : this.scene === 'swallow'
          ? 1 - ease((this.since - 0.1) / 1.1)
          : 0;
    if (down >= 1) return [];
    if (down > 0)
      for (const m of head) {
        m.model = [...(m.model as number[])];
        (m.model as number[])[13] -= 1100 * down;
      }
    return head;
  }
  /** The face follows the great moment that plays. */
  private turnFace() {
    const F = this.face;
    F.blind = this.omen.at('blind');
    F.beaten = this.rising ? this.tall : null;
  }
  /** A piece that is cracked through shakes, in every quarter of the halo, and hangs lower and lower before it falls. */
  private crack(f: Crown.Fight) {
    const [i, u] = Crown.cracked(f);
    if (i < 0) return undefined;
    const sag = 3 + 8 * ease(u / 1.5) + 2 * Math.sin(this.time * 47) * ease(u / 0.8);
    return (n: number) => ((((n + Crown.LANES / 2 - i) % Crown.LOBE) + Crown.LOBE) % Crown.LOBE ? 0 : sag);
  }
  private crown(l: Light[], _m: Marks, _F: Limbs, meshes: Mesh[], flick: number) {
    const f = this.fight!,
      h = this.hero,
      t = this.time,
      sick = lin(THEMES.giant.blood!),
      g = this.gore,
      away = (i: number) => Crown.gaps(f).includes(i) || f.gone[(i + Crown.LANES / 2) % TILES];
    this.turnFace();
    meshes.push(...Giant.halo(away, this.crack(f), f.turn));
    // The hand that drags or wrenches the halo round. It reaches over from behind, so that it never hides him, and it does not hurt him.
    for (const a of f.attacks)
      if (a.kind === 'wrench' || a.kind === 'turn') {
        const u = a.t - a.warn,
          T = a.kind === 'turn' ? Crown.TURN.beats * Crown.BEAT : Crown.WRENCH.hush * Crown.BEAT + Crown.WRENCH.haul,
          come = ease(a.t / (a.warn - 0.12)),
          grip = ease((u + 0.12) / 0.12) * (1 - ease((u - T) / 0.15)),
          off = ease((u - T) / 0.5),
          away = 1 - come + off;
        meshes.push(
          ...spread(
            Giant.slap(this.at(a.x), 30 - 34 * grip - 260 * away, 42 + 200 * away, 0.5, a.dir < 0, false, HOOK),
          ),
        );
      }
    const was = new Set(l),
      body = this.face.draw(f, this.clear, g, f.won ? this.wait : 0);
    meshes.push(...body);
    {
      // It is cracked through: its blood runs out of both joints already.
      const [i, u] = Crown.cracked(f);
      if (i >= 0)
        for (const e of [-1, 1])
          for (let d = 0; d < 3; d++) {
            const k = (t * 1.5 + d / 3 + e * 0.13) % 1;
            if (u > 0.5 * k)
              g.drop(Crown.lies(f, i) + (e * TILE) / 2, -4 - 130 * k * k, 0, -60 - 200 * k, 3.4, d * 2 + e + 40);
          }
    }
    // The nail of its great claw lights what is round it when it means it, also from down in a hole.
    for (const a of f.attacks) {
      const p = Crown.point(f, a),
        hot = Crown.burning(a);
      if (!p || hot < 0.05 || l.length > 7) continue;
      const q = this.show(clamp(p[0], -215, 215), a.kind === 'thrust' ? Math.max(p[1], -4) : p[1] + 8);
      l.push({ at: [q.x, q.y, 62], range: 105, color: sick, k: 2.1 * hot * flick, air: 0.22 * hot });
    }
    // Where it has broken, blood drips from both ends.
    f.gone.forEach((q, n) => {
      const mid = Crown.lies(f, n);
      if (q && Math.abs(mid) < 300)
        for (const e of [-1, 1])
          for (let d = 0; d < 2; d++) {
            const u = (t * 0.8 + d * 0.5 + n * 0.3 + e * 0.13) % 1;
            g.drop(mid + e * (TILE / 2 + 1), -14 - 150 * u * u, 0, -60 - 200 * u, 3.2, n * 4 + d * 2 + e);
          }
    });
    // Cold light from in front: on its face, and on what goes for him.
    const S = f.side,
      m = this.seen(this.face.mouth(f)),
      q0 = this.show(m[0], m[1]),
      cold = lin('#ecd8cc'),
      up = 1 - f.sunk;
    l.unshift({
      at: [clamp(q0.x - S * 60, -230, 230), q0.y + 70, 150],
      range: 330,
      color: cold,
      k: 2.7 * up * ease((f.t - 0.5) / 1),
      air: 0.02,
    });
    if (f.jaw > 0.25)
      l.push({
        at: [q0.x, q0.y, 40],
        range: 90 + 60 * f.jaw,
        color: sick,
        k: 2.2 * f.jaw * flick * up,
        air: 0.14 * f.jaw,
      });
    const on = this.show(h.x * 0.6 - S * 60, 120);
    l.push({ at: [on.x, on.y + 40, 130], range: 250, color: cold, k: 2.5, air: 0.02 });
    {
      const w = this.face.hole(f);
      if (w && up > 0.1) {
        const p = this.seen(w),
          q = this.show(p[0], p[1]);
        l.push({
          at: [clamp(q.x, -230, 230), q.y, 70],
          range: 130,
          color: sick,
          k: (0.8 + 1.4 * f.jaw + 0.6 * f.squeeze + (f.bare > 0 ? 1.2 : 0)) * flick * up,
          air: 0.16,
        });
      }
    }
    for (const w of f.waves) {
      const k = Math.min(1, w.t * 6);
      g.pool(
        w.x - (w.dir > 0 ? 100 : 16),
        w.x + (w.dir > 0 ? 16 : 100),
        -3,
        x => {
          const d = (w.x - x) * w.dir;
          return (d < 6 ? 0 : 21 * Math.max(0, 1 - d / 92) ** 1.4 - (6 * d) / 92) * k;
        },
        6,
        true,
      );
      g.wave(w.x - w.dir * 16, -4, 20, 27 * k, w.dir, w.id);
      const q = this.show(w.x, 12);
      if (l.length < 7) l.push({ at: [q.x, q.y, 62], range: 80, color: sick, k: 1.7 * flick, air: 0.2 });
      /* It falls out of its mouth into the wave. */ if (w.t < 0.55)
        g.stream(m[0], m[1] - 10, w.x, 8, 15 * (1 - w.t * 1.5), 1, 3);
    }
    // Its blood runs out of its mouth over the edge, and burns where there is ground.
    if (f.moat > 0) {
      const k = f.moat,
        W = Crown.MOAT.wide,
        x1 = S * (Crown.EDGE - W * 0.45),
        ends = [S * (Crown.EDGE - W + 4), S * (Crown.EDGE + 60)].sort((a, b) => a - b);
      g.pool(ends[0], ends[1], -3, x => (Crown.floorAt(f, x) ? 0 : 9 * k), 6, true);
      for (let i = 0; i < 4; i++) {
        const x = S * (Crown.EDGE - W + 9 + i * 17);
        if (Crown.floorAt(f, x) === 0) g.spout(x, -3, 10, k * (34 + 9 * Math.sin(t * 7 + i * 2.3)), i);
      }
      const q = this.show(x1, 18);
      l.splice(3, 0, { at: [q.x, q.y, 62], range: 120, color: sick, k: 1.9 * k * flick, air: 0.2 });
    }
    for (const s of f.spits) g.drop(s.x, s.y, s.vx, s.vy, Crown.SPIT.r + 2, s.id);
    // What it presses out of its eye: a jet at the hole, clots with their shadows where they will land, and the fire they leave.
    for (const s of f.clots) {
      g.drop(s.x, s.y, s.vx, s.vy, Crown.CLUTCH.r + 2, s.id);
      this.clear.quiet = Math.max(this.clear.quiet, 0.7);
      if (s.y < 190 && s.vy < 0) this.clear.shade([this.at(s.to).p], s.y, Crown.CLUTCH.land + 5, 0.9);
      if (l.length < 7) {
        const q = this.show(s.x, s.y);
        l.push({ at: [q.x, q.y, 62], range: 70, color: sick, k: 1.3 * flick, air: 0.12 });
      }
    }
    for (const b of f.burns) {
      const k = 1 - b.t / Crown.CLUTCH.burn,
        w = Crown.CLUTCH.land + 4;
      g.burst(b.x, -2, w, 13, 1 - k, b.x);
      if (l.length < 7) {
        const q = this.show(b.x, 8);
        l.push({ at: [q.x, q.y, 62], range: 70, color: sick, k: 1.4 * k * flick, air: 0.1 });
      }
    }
    if (this.rising)
      for (const q of l) if (!was.has(q)) q.k *= ease((this.tall! - Stands.END) / (Stands.DONE - Stands.END));
  }
  private between(l: Light[], meshes: Mesh[], m: Marks, flick: number) {
    const fire = lin(THEMES.giant.fire),
      t = this.since,
      p = this.camera.see(this.maw());
    void m;
    if (p.k > 0 && this.scene === 'swallow')
      l.push({
        at: [clamp(p.x, -200, 200), clamp(p.y, 0, 216), 40],
        range: 260,
        color: fire,
        k: 5 * ease(t / 1.4) * flick,
        air: 0.6,
      });
    if (this.scene === 'throw') meshes.push(...Giant.halo(i => Crown.GAPS.includes(i)));
    else {
      const turn = this.fight?.turn ?? 0,
        mine = ((Math.floor((this.flat - turn) / TILE) % TILES) + TILES) % TILES,
        bitten = this.fight?.gone.flatMap((q, i) => (q ? [Crown.piece(i)] : [])) ?? [];
      meshes.push(
        ...Giant.halo(
          i => Crown.gaps(this.fight).includes(i) || bitten.includes(i),
          i => {
            const far = Math.abs(((i - mine + TILES * 1.5) % TILES) - TILES / 2),
              u = Math.max(0, t - Math.max(0.95, 0) + (far > 0 ? Math.min(0.85, 0.035 * far) : 0));
            return 900 * u * u;
          },
          turn,
        ),
      );
    }
  }
  /** Where the black sun stands, seen through the torn wall of the chest. */
  private sky(): V3 {
    const f = this.heart!;
    return Tip.sun(f, f.phase > 1 ? this.thrown : Heart.across(this.thrown), this.camera.eye);
  }
  private wheel(l: Light[], meshes: Mesh[], flick: number) {
    const f = this.scene === 'land' ? null : this.heart,
      h = this.hero,
      t = this.time,
      torn = f?.won ? ease(this.wait / 2.2) : 0;
    l.push(...Depths.glowing(this.camera, f, torn, this.still));
    meshes.push(
      ...Depths.chest(f, t, h.x, torn, f ? -1 : this.air!.p[2], this.clear, this.omen.at('drink'), this.thrown),
    );
    if (f?.attacks.some(a => a.t > a.warn * 0.4)) this.clear.quiet = Math.max(this.clear.quiet, 0.7);
    if (this.clear.casts) this.clear.casts.light *= 0.4;
    if (f && f.change === null) Depths.bleeding(f, h.x, this.gore, l, (x, y) => this.show(x, y), t, flick);
    if (f && !torn)
      Depths.sunlit(
        f,
        this.blaze,
        this.camera.see(add(this.camera.eye, this.sky(), 1e5)),
        Math.min(1, Depths.SHOT.half / this.shot.half),
        this.still,
      );
    if (f && f.change === null && !torn)
      Depths.burning(f, h.x, this.blaze, (x, y) => this.show(x, y), this.still ? 0.9 : flick);
  }
  private under(
    l: Light[],
    m: Marks,
    put: ReturnType<typeof putter>,
    meshes: Mesh[],
    sprites: Sprite[],
    flick: number,
  ): [number, number] {
    const f = this.fall!,
      h = this.hero,
      T = THEMES.giant,
      far = Down.travel(f.t),
      cam = this.camera,
      fire = lin(T.blood!),
      cy = lin('#59e6ff'),
      at = (x: number, y: number, z: number) => {
        const [a, b] = winding(far, z);
        return cam.see([x + a, y + b, -z]);
      };
    meshes.push(...gullet(far, f.gates, this.time));
    this.limbs.n = 0;
    // No lines in the air: the user found them too much. The walls and what comes towards him carry the speed.
    const me = cam.see([h.x, h.y, 0]),
      end = at(0, 0, 2600);
    for (const s of sprites) {
      const q = cam.see([s.x, s.y, 0]);
      s.x = q.x;
      s.y = q.y;
      s.scale *= q.k;
    }
    l.push(
      { at: [end.x, end.y, -160], range: 420, color: fire, k: 1.25 + 2.4 * f.heat, air: 0.05 + 0.2 * f.heat },
      { at: [-150, 215, 90], range: 330, color: lin('#8a5cff'), k: 2.2, air: 0.0001 },
      { at: [170, 10, 80], range: 330, color: lin('#ff4a3a'), k: 1.8, air: 0.0001 },
      { at: [me.x, me.y, 60], range: 84, color: cy, k: 1.3 + h.heat * 0.4, air: 0.42 },
    );
    // The furnace far down throws its light back up over whatever he comes to next: that is how the next thing stands out from the walls.
    const g = f.gates.find(g => g.at > far + 30);
    if (g && g.at - far < 2400) {
      const z = g.at - far,
        [u, v] = Down.middle(g),
        o = at(u, v, z);
      l.push({
        at: [o.x, o.y, -170 * Math.log(1 + z / 170) + 30 + 50 * o.k],
        range: 50 + 380 * o.k,
        color: lin('#ffa070'),
        k: 3.6 * ease((2400 - z) / 900),
        air: 0.0001,
      });
    }
    // The nearest thing that must be shot open burns: the light shows where.
    const q = Down.shut(f);
    if (q?.kind === 'caul' || q?.kind === 'clots') {
      const [x, y] = Down.marks(q)[0],
        p = at(x, y, q.at - far - 60);
      l.push({
        at: [p.x, p.y, Math.max(-150, 50 - (q.at - far) * 0.1)],
        range: 50 + 130 * p.k,
        color: fire,
        k: 3 * flick,
        air: 0.3,
      });
    }
    for (const d of f.darts) {
      const [x, y] = Down.where(f, d),
        b = Math.max(0, d.z - 150),
        [X, Y] = Down.where(f, d, b),
        p = cam.see([x, y, -d.z]),
        q = cam.see([X, Y, -b]);
      this.limbs.part([p.x, p.y, 58], Math.max(0.5, 3 * p.k), [q.x, q.y, 58], Math.max(0.3, 1.2 * q.k), 6, 0, 1);
    }
    const d0 = f.darts[f.darts.length - 1];
    if (d0) {
      const p = cam.see([...Down.where(f, d0), -d0.z]);
      l.push({ at: [p.x, p.y, 58], range: 40 + 60 * p.k, color: cy, k: 1.8, air: 0.35 });
    }
    return [end.x, end.y];
  }
}
/** What the fight's events are called in the sound list. The giant sounds bigger than the Saint. */
/** Its sound cracks at once and lands a moment later. */
const BLAST_LEAD = Beyond.BURST - 0.12;
/** The iron rings on the climb, for his claw. */
const HOOKS = [{ id: 1, x: HANGS[0], y: HANGS[1] }];
const NAMES: Record<string, string> = {
  slam: 'handSlap',
  lie: 'handSlap',
  wipe: 'handScrape',
  fling: 'throw',
  warnWipe: 'handRise',
  break: 'eyeBurst',
  bossDie: 'giantDie',
  stab: 'fingerStab',
  cut: 'fingerCut',
  bitOff: 'biteOff',
  warnStab: 'warnSlap',
  fingerHit: 'bone',
  warnSpit: 'warnRetch',
  warnWave: 'warnRetch',
  spitOut: 'retch',
  waveOut: 'retch',
  spitLand: 'weepLand',
  waveFall: 'weepLand',
  warnBite: 'warnSpew',
  letGo: 'rubble',
  cross: 'giantGroan',
  warnClutch: 'handRise',
  warnTurn: 'handRise',
  dragOn: 'handScrape',
  dragOff: 'rubble',
  warnWrench: 'handRise',
  warnImpale: 'warnSlap',
  warnThrust: 'warnSlap',
  warnSpear: 'warnSlap',
  tap: 'bone',
  impale: 'biteDown',
  thrust: 'fingerStab',
  breakOff: 'biteOff',
  seize: 'handSlap',
  wrench: 'handScrape',
  spurt: 'retch',
};

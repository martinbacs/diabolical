// One playable run: the Procession, its enemies, the gate, and the Pelvic Saint. Fixed steps; drawing only reads it.
import type { Stir } from '../engine/renderer/Air';
import type { Blaze } from '../engine/renderer/Blazes';
import type { Frame, Light, Piece } from '../engine/renderer/Renderer';
import { Arsenal, type Field } from './Arsenal';
import { NUKE, nuked } from './weapons';
import { bombLook, drawKit, kitLights, shotLights } from './player/shots';
import type { Look } from '../engine/renderer/settings';
import type { Sprite } from '../engine/renderer/Sprites';
import type { World } from '../engine/core/Stage';
import { colours } from './Encounter';
import { THEMES, lin } from './levels/themes';
import { Limbs } from './player/Limbs';
import { Hero, SHOULDER, type Keys } from './player/Hero';
import { Marks } from './Marks';
import { visage } from './zone/visage';
import { Haunt } from './zone/haunt';
import { Halt } from './halt';
import { BLOW, Omen } from './omens';
import { Clear, missed } from './clear';
import { BLOW as BUILT, DARK, LASTS as TAKES, TEARS, Tearing } from './bosses/Tearing';
import { FAIR, type Cheats } from './admin/cheats';
import { LEVELS, clamp, ease, touches, type Event, type Level, type Target } from './combat';
import { KEPT, MENDS, mend } from './life';
import * as Zone from './zone/level';
import {
  BEARER,
  SPITTER,
  flier,
  hatch,
  chaser,
  heart,
  live,
  scorch,
  type Bolt,
  type Foe,
  type Yard,
} from './enemies/Brood';
import { arm, drawFoe, heat, putter } from './enemies/draw';
import { Carcasses } from './enemies/carcass';
import { BROOD } from './enemies/carvings';
import * as Lungs from './zone/lungs';
import * as Saint from './bosses/SaintFight';
import { SAINT as BONES, drawForm, formAt, poseSaint, type Doing } from './bosses/PelvicSaint';
import { Flesh, keyOf, partsAt } from './bosses/Flesh';
import { Ruin } from './bosses/Ruin';
import { LastShot } from './bosses/LastShot';
import { Fist } from './bosses/Fist';
/** Great blows make everything stand still for a few steps, so that they are felt. */
const HALT: Record<string, number> = {
  slam: 3,
  bite: 5,
  weight: 6,
  hurt: 7,
  slump: 9,
  break: 16,
  bossDie: 26,
  nukeLand: NUKE.hold,
};
type Slam = {
  x: number;
  at: number;
  t: number;
  hx: number;
  hy: number;
  hit: boolean;
  /** part of the chase over the bridge: which blow, and the lung it lands on, if any */
  nth?: number;
  lung?: number;
};
export class Run implements World {
  time = 0;
  pointer: [number, number] | null = null;
  onHit: (x: number, y: number, cold?: 1 | 2 | 3 | 4) => void = () => {};
  readonly ground = 42;
  static readonly PLACES = [
    'choir',
    'columns',
    'slab',
    'gate',
    ...Object.keys(BROOD),
    ...Object.keys(BONES),
    'ossuary',
  ];
  readonly places = Run.PLACES;
  hero = new Hero();
  /** His weapons, nukes, and what enemies leave behind. */
  readonly kit: Arsenal;
  private field: Field;
  scene: 'road' | 'gate' | 'saint' | 'won' = 'road';
  health: number;
  checkpoint = 0;
  deaths = 0;
  seconds = 0;
  cam = 192;
  fight: Saint.Fight | null = null;
  /** Since the last frame drew: for sound. */
  heard: Event[] = [];
  get grand() {
    return !!this.last || this.scene === 'gate' || this.scene === 'won';
  }
  /** No shaking or flashing. */
  still = false;
  /** Admin mode. */
  cheats: Cheats = FAIR;
  /** He tears his own hall down for his last body, and it stays that way. */
  private tearing: Tearing | null = null;
  private events: Event[] = [];
  private yard: Yard;
  private coming = [...Zone.SPAWNS];
  private ambush: { at: number; wave: number; pause: number; into: number; later: Zone.Spawn[] } | null = null;
  private fought = 0;
  private rain = 0;
  coals: { x: number; y: number; t: number; fly: number; from: [number, number] }[] = [];
  fires: { x: number; t: number }[] = [];
  slam: Slam | null = null;
  private slams = 0;
  /** What has been shot off the Saint. */
  readonly flesh = new Flesh();
  /** What each phase has broken off him, whether or not shots leave wounds. */
  private scars = new Flesh();
  /** Great blows still running through the picture. */
  private waves: {
    x: number;
    y: number;
    t: number;
    k: number;
  }[] = [];
  private fps = 15;
  /** What changes the whole picture for a moment. */
  readonly omen = new Omen();
  /** The killing hit, while the picture is about nothing else. */
  last: LastShot | null = null;
  /** What is left of the Saint. */
  ruin: Ruin | null = null;
  /** What comes for him when the Saint is gone. */
  grasp: Fist | null = null;
  /** The next place is loaded; set by the page. */
  ready = true;
  private struckAt: Event = { kind: 'hit', x: 0, y: Saint.HEART[1] };
  private born = 0;
  private safe = Zone.START;
  private dark = 1;
  private wait = 0;
  private jolt = 0;
  /** What he shoots at glows a little as long as he hits it, instead of flaring up with every shot. */
  private stung = 0;
  private sore = 0;
  private halt = new Halt();
  /** What can hurt, and whether it missed: game/clear.ts. */
  private clear = new Clear();
  private rise = 0;
  private hurt = 0;
  private was = { shots: 0, ground: true, stride: 0, dash: false, winded: false };
  lungs = Zone.LUNGS.map(Lungs.rest);
  private chase = -1;
  private struck = 0;
  /** where it last let go */
  private fist: [number, number] | null = null;
  /** lungs whose birds have come */
  private flown = new Set<number>();
  /** The birds over the furnace have been sent: -1 not yet, otherwise in which of its breaths the last one. */
  private flock = -1;
  /** the one from behind has come */
  private chased = false;
  /** birds still up in the dark */
  private due: { at: number; foe: Foe }[] = [];
  /** seconds since something last struck him */
  private knocked = 9;
  private awake = Lungs.rest();
  private limbs = new Limbs();
  private foeLimbs = new Limbs();
  /** What lies about of the slain, and who was there a step ago. */
  private fallen = new Carcasses();
  private had: Foe[] = [];
  private marks = new Marks(400);
  private segs = new Float32Array(16);
  private target: Target;
  constructor(
    readonly level: Level = 'normal',
    from: { checkpoint?: number; saint?: boolean; phase?: number; seed?: number } = {},
  ) {
    this.health = LEVELS[level].lives;
    const h = this.hero,
      run = this;
    this.kit = new Arsenal(h, from.seed);
    this.field = {
      hero: h,
      events: this.events,
      floor: (x, y) => (this.fight ? 0 : Zone.floorAt(x, y, this.time)),
      get drops() {
        return run.scene === 'road';
      },
      get live() {
        return run.scene === 'road' || (run.scene === 'saint' && !run.fight!.won && run.fight!.change <= 0);
      },
      blast: (x, y, r, harm) => {
        if (!run.fight) scorch(run.yard, x, y, r, harm * run.cheats.power);
      },
      nuke: () => run.nuke(),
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
      blow: (x, what) => run.blow(x, what),
      get power() {
        return run.cheats.power;
      },
    };
    this.yard = {
      foes: [],
      bolts: [],
      events: this.events,
      level,
      floor: (x, y) => Zone.floorAt(x, y, this.time),
      next: () => this.born++,
    };
    this.restart(from.checkpoint ?? 0);
    if (from.saint) {
      for (let i = 0; i < (from.phase ?? 0); i++) {
        this.flesh.part(i);
        this.scars.part(i);
      }
      this.flesh.keep();
      this.scars.keep();
      this.enter(from.phase ?? 0);
    }
  }
  /** How far everything that can't hurt has stepped back. */
  private quiet = 0;
  private loud = 0;
  /** The Saint has gone under, and the hall with him. */
  get finished() {
    return this.scene === 'won' && (this.grasp ? this.grasp.over : this.wait > 4.5);
  }
  get max() {
    return LEVELS[this.level].lives;
  }
  get boss() {
    const f = this.fight;
    return (
      f && {
        name: 'The Pelvic Saint',
        phase: f.won ? 'Emptied' : Saint.PHASES[f.phase].name,
        share: f.won ? 0 : Math.max(0, f.hp) / Saint.PHASES[f.phase].hp,
        index: f.phase,
      }
    );
  }
  get foes(): readonly Foe[] {
    return this.yard.foes;
  }
  get bolts(): readonly Bolt[] {
    return this.yard.bolts;
  }
  get dying() {
    return this.hero.state === 'dead';
  }
  get locked() {
    return !!this.ambush;
  }
  aim([x, y]: [number, number]): [number, number] {
    const at = this.scene === 'road' || this.scene === 'gate' ? this.cam : 0;
    return [x + at - this.hero.x, y - this.ground - this.hero.y - SHOULDER];
  }
  /** Where a point of the road is on the stage. */
  place(x: number, y: number): [number, number] {
    return [x - (this.scene === 'road' || this.scene === 'gate' ? this.cam : 0), this.ground + y];
  }
  private say(kind: string, x: number, y = 0) {
    this.events.push({ kind, x, y });
  }
  private blow(from: number, what = 'Something') {
    if (this.scene === 'gate' || this.scene === 'won' || this.fight?.won || !this.hero.hit(from, this.cheats.immune))
      return false;
    this.knocked = 0;
    this.lose(what);
    return true;
  }
  private lose(what: string) {
    this.cheats.struck?.(what, this.hero.x, this.hero.y);
    if (!this.cheats.immune) this.health--;
    this.hurt = 1;
    this.jolt = 5;
    this.say('hurt', this.hero.x, this.hero.y + 16);
    if (this.health <= 0) {
      this.hero.die();
      this.omen.start('last', this.fight ? 1.02 : 1.5);
      this.say('last', this.hero.x);
      this.wait = 0;
      this.deaths++;
      this.say('death', this.hero.x, this.hero.y + 16);
    }
  }
  private restart(checkpoint: number) {
    const x = Zone.CHECKPOINTS[checkpoint],
      y = this.yard,
      h = this.hero;
    this.omen.stop();
    this.checkpoint = checkpoint;
    this.scene = 'road';
    this.fight = null;
    this.health = this.max;
    this.ambush = null;
    this.fought = Zone.AMBUSHES.filter(a => a.x < x).length;
    this.slam = null;
    this.slams = Zone.HANDS.filter(a => a < x).length;
    this.coals = [];
    this.fires = [];
    this.calm();
    y.foes = [];
    this.had = [];
    this.fallen.clear();
    y.bolts = [];
    this.coming = Zone.SPAWNS.filter(s => s.x > x + 60);
    h.hooks = null;
    h.floor = (a, b) => Zone.floorAt(a, b, this.time);
    h.shots = [];
    h.rise(x, 0);
    h.grounded = true;
    h.dir = 1;
    this.safe = x;
    this.cam = clamp(x + 60, Zone.START + 152, Zone.END - 192);
    this.dark = 1;
  }
  private nuke() {
    this.jolt = 6;
    this.onHit(this.hero.x - (this.fight ? 0 : this.cam), this.ground + this.hero.y + 24, 2);
    const f = this.fight;
    if (f) {
      f.hp = nuked(f.hp, Saint.PHASES[f.phase].hp);
      f.bolts = [];
      f.coals = [];
      f.clean = false;
      this.hurt = 1;
      this.say('hit', ...Saint.HEART);
      return;
    }
    scorch(this.yard, this.cam, 90, 225, NUKE.small * this.cheats.power, true);
    this.yard.bolts = [];
    this.coals = [];
  }
  private calm() {
    this.lungs = Zone.LUNGS.map(Lungs.rest);
    this.chase = -1;
    this.struck = 0;
    this.fist = null;
    this.flown.clear();
    this.flock = -1;
    this.chased = false;
    this.due = [];
    if (this.slam?.nth !== undefined) this.slam = null;
  }
  private enter(phase: number, again = false) {
    const h = this.hero;
    this.kit.clear();
    this.last = this.ruin = null;
    this.grasp = null;
    this.ended = false;
    this.flesh.back();
    this.scars.back();
    this.waves = [];
    this.scene = 'saint';
    this.fight = Saint.begin(this.level, phase);
    this.tearing = phase === 2 ? Tearing.done() : null;
    this.fight.wait = again ? 1.5 : 3.2;
    this.health = this.max;
    this.rise = again ? 0.7 : 0;
    h.floor = () => 0;
    h.hooks = null;
    h.shots = [];
    h.rise(-150, 0);
    h.grounded = true;
    h.dir = 1;
    this.dark = 1;
    this.kit.lay(-48, 0);
    this.say('bossRise', 0);
    if (again) this.omen.stop();
    else {
      this.omen.start('kindle');
      this.say('kindle', 0);
    }
  }

  step(dt: number, keys: Keys, half: number) {
    this.omen.step(dt);
    if (this.fight && this.omen.past('split', BLOW)) this.burst(this.fight.phase - 1);
    const last = this.last;
    if (last) {
      const heard = last.step(dt, keys);
      this.heard.push(...heard);
      if (last.still) return;
      if (this.fight?.last) {
        this.events.length = 0;
        this.fell(this.fight);
        this.heard.push(...this.events);
        this.halt.free();
      }
      if (last.over) this.last = null;
      else if (!last.runs()) return;
    }
    const go = this.halt.pass(keys);
    if (!go) return;
    keys = go;
    if (this.cheats.breath) this.hero.stamina = 1;
    this.events.length = 0;
    this.tear(dt);
    this.time += dt;
    if (this.scene !== 'won') this.seconds += dt;
    const h = this.hero,
      T = this.target,
      road = this.scene === 'road' || this.scene === 'gate';
    const held = this.ambush ? Zone.AMBUSHES[this.ambush.at].x : 0;
    h.bounds = road ? (held ? [held - 178, held + 178] : [Zone.START - 28, Zone.END - 80]) : [-176, 176];
    h.prey = this.fight ? Saint.targets(this.fight) : (this.yard.foes.map(heart).filter(o => o?.[3]) as number[][]);
    h.update(dt, this.scene === 'gate' ? { right: true } : this.grasp?.grips ? {} : keys, half, this.time);
    if (this.grasp && !this.grasp.over) this.crush(dt, keys);
    this.hurt = Math.max(0, this.hurt - dt * 3);
    this.stung = Math.max(0, this.stung - dt);
    this.sore += ((this.stung > 0 ? 0.16 : 0) - this.sore) * Math.min(1, dt * 8);
    this.clear.step(dt);
    this.quiet += (this.loud - this.quiet) * Math.min(1, dt * 7);
    this.jolt *= 1 - 7 * dt;
    this.dark = Math.max(0, this.dark - dt * 1.4);
    for (const w of this.waves) w.t += dt;
    this.waves = this.waves.filter(w => w.t < 1.1);
    if (road) {
      this.walk(dt, T);
      for (const f of this.had) if (f.slain) this.fallen.add(f, h.x, this.time, this.level);
      this.had = [...this.yard.foes];
      this.fallen.step(dt, this.yard.floor);
    } else {
      this.stand(dt, T);
      this.flesh.step(dt, this.ground);
      this.scars.step(dt, this.ground);
      this.fallen.blood.step(dt, () => 0);
      for (const [x, k] of this.ruin?.step(dt) ?? []) {
        this.jolt = Math.max(this.jolt, 8 * k);
        this.gusts.push([x, this.time, 1.5 * k]);
        this.events.push({ kind: 'boneLand', x, y: 0, level: 0.4 + 0.6 * k });
      }
    }
    if (h.clawed)
      this.say({ throw: 'clawThrow', bite: 'clawBite', miss: 'clawMiss', leave: 'clawLeave' }[h.clawed], h.x, h.y + 24);
    const w = this.was;
    this.kit.step(dt, keys, this.field);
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
    for (const e of this.events) this.react(e);
    if (this.fight?.last && this.dying) this.fell(this.fight); /* they killed each other */
    else if (this.fight?.last && !this.last) {
      const p = this.pose(this.time),
        skull = p.pose.find(q => q.piece === 'skull')!;
      this.last = new LastShot([h.x, this.ground + h.y + 24], this.struckAt, this.ground, p.core, [skull.x, skull.y]);
      this.ended = true;
    }
    this.heard.push(...this.events);
    if (this.heard.length > 200) this.heard.splice(0, 100);
    if (this.dying && (this.wait += dt) > (this.fight ? 1.15 : 1.7)) {
      this.dark = 1;
      this.say('respawn', h.x);
      this.heard.push({ kind: 'respawn', x: h.x, y: 0 });
      this.kit.lose();
      if (this.fight) this.enter(this.fight.phase, true);
      else this.restart(this.checkpoint);
    }
  }
  /** Sends a ring through the picture. k is about 1 for a blow that shakes the whole hall. */
  private shock(x: number, y: number, k: number, late = 0) {
    if (!this.still) this.waves.push({ x, y: this.ground + y, t: -late, k });
  }
  /** The bones he loses with this phase fly off, and the hall shakes with it. */
  private burst(phase: number) {
    const b = this.body();
    this.flesh.part(phase, b);
    this.scars.part(phase, b);
    this.flesh.keep();
    this.scars.keep();
    this.shock(0, 90, 1.15);
    this.jolt = 11;
  }
  // Blood, dust and shaking.
  private react(e: Event) {
    const G = this.ground,
      k = e.kind;
    {
      const half = k === 'slam' ? 25 : k === 'bite' ? Saint.SKULL.half + 5 : k === 'coalLand' ? 14 : 0;
      if (half) this.close(e.x, half);
    }
    if (k === 'hit') this.struckAt = { ...e };
    const cold = k === 'hit' ? (e.deep ? 2 : 1) : undefined;
    if (!this.fight && k === 'nukeLand') this.halt.hold(NUKE.hold);
    if (this.fight && HALT[k]) {
      this.halt.hold(HALT[k]);
      this.fight.late = Math.min(0.4, this.fight.late + HALT[k] / 60);
    }
    const part = k === 'hit' && this.fight && partsAt(this.fight, e.x, e.y);
    const shown = k !== 'hit' || this.kit.sparks();
    if (shown && part) {
      const p = part,
        at = this.flesh.tear(this.body(), p.keys, e, e.x, G + e.y, [p.x, G + p.y], this.cheats.power);
      this.onHit(...(this.cheats.torn ? at : ([e.x, G + e.y + 2] as const)), cold);
    } else if ((shown && k === 'hit') || k === 'spark' || k === 'coalLand' || k === 'land-')
      this.onHit(e.x, G + e.y + 2, cold);
    /* A death has no sparks: it has pieces. */
    if (k === 'cocoon' || k === 'hurt') {
      this.onHit(e.x, G + e.y);
      this.onHit(e.x, G + e.y);
    }
    if (k === 'rocketBoom') {
      this.jolt = Math.max(this.jolt, this.kit.thud);
      for (let i = 0; i < 3; i++) this.onHit(e.x + i * 5 - 5, G + e.y, 1);
    }
    if (k === 'hit' && this.fight) this.stung = 0.15;
    if (this.fight) {
      if (k === 'slam') this.shock(e.x, 0, 0.45);
      if (k === 'bite') this.shock(e.x, 8, 0.85);
      if (k === 'weight') this.shock(0, 0, 1.1);
      if (k === 'break' && this.fight.phase === 2) {
        this.tearing = new Tearing();
        this.fight.change = TAKES;
        e.kind = 'tearing';
      } else if (k === 'break') {
        this.omen.start('split');
        e.kind = 'split'; /* it has a sound of its own, that waits for the bones */
      }
      if (k === 'bossDie') {
        this.shock(0, 90, 1.3);
        this.shock(0, 70, 1, 0.22);
        this.shock(0, 50, 0.8, 0.5);
        this.ruin = new Ruin(
          this.body().map(p => ({ ...p, char: this.charOf(p), wound: this.flesh.wounds[keyOf(p)] })),
          formAt(this.fight.phase),
          this.ground,
          this.pose(this.time).core,
          !!this.tearing,
        );
      }
    } else if (k === 'slam') this.shock(e.x - this.cam, 0, 0.5);
    /* What lives bleeds where it is hit, and nothing else flies. */
    if (k === 'hit')
      this.fallen.blood.add(
        e.x,
        e.y,
        Math.PI / 2 + (Math.sign(this.hero.x - e.x) || 1) * 0.7,
        1,
        90,
        0.8,
        e.x + this.time * 7,
      );
    {
      const g =
        k === 'slam' ? 1 : k === 'bite' || k === 'slump' ? 1.4 : k === 'weight' ? 1.6 : k === 'coalLand' ? 0.5 : 0;
      if (g && this.fight) this.gusts.push([e.x, this.time, g]);
    }
    if (k === 'slam') {
      this.jolt = 5;
      this.onHit(e.x - 12, G + 3);
      this.onHit(e.x + 12, G + 3);
    }
    /* dust trickles where the roof is about to give */ if (k === 'crumble') {
      for (const d of [-5, 0, 5]) this.onHit(e.x + d, G + e.y, 4);
      this.say('rubble', e.x, e.y);
    }
    if (k === 'bite') {
      this.jolt = 7;
      this.onHit(e.x - 45, G + 3);
      this.onHit(e.x + 45, G + 3);
    }
    if (k === 'weight') {
      this.jolt = 11;
      for (let i = -5; i <= 5; i++) this.onHit(i * 33, G + 3);
    }
    if (k === 'tide') this.jolt = 3;
    if (k === 'slump') this.jolt = 8;
    if (k === 'bossDie') {
      this.jolt = 9;
    }
    if (k === 'vent') for (const d of [-7, 7]) this.onHit(e.x + d, G + 4);
    if (k === 'enemyDie') this.jolt = Math.max(this.jolt, 0.7);
  }
  /** A blow came down here. When it missed him by a hair his armour glints, and the dust goes past him. */
  private close(x: number, half: number) {
    const h = this.hero,
      q = missed([x], half, a => a - h.x);
    if (q === null || this.dying || this.hurt > 0.6) return;
    this.clear.near = 1;
    const s = Math.sign(h.x - x),
      ox = this.fight ? 0 : this.cam;
    for (let i = 0; i < 3; i++) this.onHit(x + s * (half + i * 9) - ox, this.ground + 2 + i * 4, 4);
    this.say('close', h.x, h.y + 20);
  }
  private walk(dt: number, T: Target) {
    const h = this.hero,
      y = this.yard,
      L = LEVELS[this.level],
      see = this.cam + 214;
    const spawn = (s: Zone.Spawn) => y.foes.push(hatch(this.born++, s, h.x));
    // The camera leads a little, and stands still in an ambush.
    const goal = this.ambush
      ? Zone.AMBUSHES[this.ambush.at].x
      : h.x +
        (this.chase >= 0 && h.x < Zone.CHASE.at.at(-1)! ? 84 /* he has to see what comes to meet him */ : h.dir * 26);
    this.cam += (clamp(goal, Zone.START + 152, Zone.END - 192) - this.cam) * Math.min(1, dt * 3.2);
    this.coming = this.coming.filter(s => {
      if (Math.max(s.x, s.out ?? s.x) > see) return true;
      spawn(s.behind ? { ...s, x: this.cam - 214 } : s);
      return false;
    });
    const next = Zone.AMBUSHES[this.fought];
    if (!this.ambush && next && h.x > next.x - 70 && !this.dying) {
      this.ambush = { at: this.fought, wave: 0, pause: 0.7, into: 0, later: [] };
      this.say('warn', next.x);
    }
    if (this.ambush) {
      const a = this.ambush,
        here = y.foes.filter(f => f.x > this.cam - 260 && f.x < this.cam + 260).length;
      a.into += dt;
      if (!here && a.later.length) a.into = Math.max(a.into, a.later[0].late!);
      while (a.later.length && a.into >= a.later[0].late! && y.foes.length < Zone.CROWD) spawn(a.later.shift()!);
      if (!a.later.length && here <= (next.left[a.wave] ?? 0) && (a.pause -= dt) <= 0) {
        const wave = next.waves[a.wave++];
        a.pause = 0.5;
        a.into = 0;
        if (wave) a.later = wave.map(s => ({ ...s, late: s.late ?? 0 })).sort((p, q) => p.late - q.late);
        else {
          this.ambush = null;
          this.fought++;
          this.health = mend(this, MENDS.ambush);
          this.say('clear', h.x);
        }
      }
    }
    Zone.CHECKPOINTS.forEach((x, i) => {
      if (i > this.checkpoint && KEPT.procession.includes(i) && h.x > x && h.y > -20 && !this.dying) {
        this.checkpoint = i;
        this.say('checkpoint', x);
      }
    });
    for (const f of [...y.foes]) if (!f.gone) live(f, T, y, dt);
    y.foes = y.foes.filter(f => !f.gone && f.x > this.cam - 420);
    for (const b of y.bolts) {
      b.vy -= (b.g ?? 0) * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (touches(T, b.x, b.y, b.r)) {
        b.dead = true;
        T.blow(b.x, b.what ?? 'Throat spit');
      } else if (b.y < 1 && Zone.floorAt(b.x, 1, this.time) === 0) {
        b.dead = true;
        if (b.g) {
          this.fires.push({ x: b.x, t: 0 });
          this.say('coalLand', b.x);
        } else this.say('spark', b.x, 1);
      }
    }
    y.bolts = y.bolts.filter(b => !b.dead && Math.abs(b.x - this.cam) < 230 && b.y > -50 && b.y < 210);
    // Coals from the choir. They lead the hero slightly, so standing still and running blindly are both wrong.
    if (Zone.RAINS.some(r => h.x > r.from && h.x < r.to) && !this.dying) {
      if ((this.rain -= dt) <= 0) {
        this.rain = 0.85 * (0.4 + 0.6 * L.warn);
        const x = h.x + h.vx * 0.35;
        if (Zone.floorAt(x, 1, this.time) === 0) {
          this.coals.push({
            x,
            y: 0,
            t: 0,
            fly: 1.25 * Math.max(0.85, L.warn),
            from: [this.cam + (this.born % 2 ? 80 : -60), 78],
          });
          this.born++;
          this.say('coal', x);
        }
      }
    }
    for (const c of this.coals) {
      c.t += dt;
      if (c.t >= c.fly) {
        if (Math.abs(h.x - c.x) < 14 && h.y < 20) T.blow(c.x, 'Falling coal');
        this.fires.push({ x: c.x, t: 0 });
        this.say('coalLand', c.x);
      }
    }
    this.coals = this.coals.filter(c => c.t < c.fly);
    for (const f of this.fires) {
      f.t += dt;
      if (f.t > 0.1 && Math.abs(h.x - f.x) < 11 && h.y < 7) T.blow(f.x, 'Fire on the floor');
    }
    this.fires = this.fires.filter(f => f.t < 0.9);
    for (const x of Zone.VENTS) {
      const c = this.vent(x);
      if (c >= 1.6 && c - dt < 1.6 && Math.abs(x - this.cam) < 230) this.say('vent', x);
      if (Math.abs(h.x - x) < Zone.FLARE.half && h.y < Zone.FLARE.hurts * Zone.flare(c) - 2) T.blow(x, 'Fire vent');
    }
    Lungs.breathe(Zone.LUNGS, this.lungs, this.time, dt, h, T, !this.dying, (k, x, b) => this.say(k, x, b));
    Zone.LUNGS.forEach((l, i) => {
      const s = this.lungs[i];
      if (s.ash > 0.1 && s.ash - dt <= 0.1)
        for (const f of y.foes)
          if (!f.gone && !f.depth && Math.abs(f.x - l.x) < 24 && f.y < 100) {
            f.pain = 1;
            if ((f.hp -= 4) <= 0) {
              f.gone = f.slain = true;
              this.say('enemyDie', f.x, f.y + 12);
            }
          }
    });
    // Birds. They wait until he stands on the lung they belong to.
    this.knocked += dt;
    for (const f of Zone.FLIGHTS)
      if (!this.flown.has(f.lung) && this.lungs[f.lung].dent === 1) {
        this.flown.add(f.lung);
        const x = Zone.LUNGS[f.lung].x;
        this.say('enemyDive', x + 160, 100);
        for (const b of f.birds)
          this.due.push({
            at: this.time + b.late,
            foe: flier(this.born++, x + f.ahead, b.low, x - 20, x + (f.level ? f.ahead : 125), f.speed),
          });
      }
    {
      const Q = Zone.FLOCK,
        within = ([a, b]: number[]) => h.grounded && h.y > 20 && h.x > a && h.x < b,
        breath = Math.floor((this.time - Q.again) / Zone.FURNACE.every),
        send = (late: number) =>
          this.due.push({
            at: this.time + late,
            foe: flier(this.born++, this.cam + Q.ahead, Q.low, Zone.FURNACE.a - 60, this.cam + Q.ahead, Q.speed),
          });
      if (!this.chased && within(Q.top)) {
        const B = Q.back;
        this.chased = true;
        this.flock = Math.max(this.flock, breath);
        this.due.push({
          at: this.time,
          foe: chaser(this.born++, this.cam - B.behind, B.low, B.climb, Q.low, B.speed),
        });
        this.say('enemyDive', this.cam - 160, 100);
      } else if (
        this.flock < 0
          ? within(Q.on)
          : this.flock < breath && within(Q.top) && !y.foes.some(f => f.mode === 'swoop' && f.vx > 0)
      ) {
        if (this.flock < 0) Q.late.forEach(send);
        else send(0);
        this.flock = breath;
        this.say('enemyDive', this.cam + 160, 100);
      }
    }
    this.due = this.due.filter(d => {
      if (d.at > this.time) return true;
      y.foes.push(d.foe);
      return false;
    });
    // The furnace under the last pit.
    if (h.x > Zone.FURNACE.a + 6 && h.x < Zone.FURNACE.b - 6 && h.y < Zone.FURNACE.high * Zone.furnace(this.time))
      T.blow(h.x, 'The furnace');
    {
      const F = Zone.FURNACE,
        at = F.every - F.burn,
        c = this.time % F.every,
        X = clamp(h.x, F.a, F.b);
      if (Math.abs(X - h.x) < 230) {
        if (c >= at - F.swell && c - dt < at - F.swell) this.say('warnTide', X);
        if (c >= at && c - dt < at) this.say('vent', X);
      }
    }
    // Along the bridge the hand comes after him. Crushed lungs stay flat until he has to start again.
    const C = Zone.CHASE,
      row = C.at[0];
    /* on Normal there is a little more time */ const start = C.start + (this.level === 'normal' ? C.mercy : 0);
    if (this.chase < 0 && !this.dying && h.x > row - 30 && h.x < row + 200 && !h.grounded) this.chase = 0;
    else if (this.chase >= 0) {
      this.chase += dt;
      const i = this.struck;
      if (i < C.at.length && !this.slam && this.chase > start + i * C.every - C.warn) {
        this.struck++;
        const x = C.at[i],
          lung = Zone.LUNGS.findIndex(l => l.x === x);
        this.slam = {
          x,
          at: start + i * C.every - this.chase,
          t: 0,
          hx: this.fist?.[0] ?? x - 90,
          hy: this.fist?.[1] ?? 190,
          hit: false,
          nth: i,
          lung: lung < 0 ? undefined : lung,
        };
        this.say('warnHand', x);
      }
    }
    if (this.chase >= 0)
      Zone.LUNGS.forEach((l, i) => {
        if (l.x >= row) this.lungs[i].fear = Math.min(1, this.lungs[i].fear + dt * 6);
      });
    // The Saint's own hand.
    if (!this.slam && this.slams < Zone.HANDS.length && h.x > Zone.HANDS[this.slams] && !this.dying) {
      this.slams++;
      this.slam = { x: h.x, at: 0.95 * L.warn, t: 0, hx: h.x + 60, hy: 190, hit: false };
      this.say('warnHand', h.x);
    }
    const s = this.slam;
    if (s) {
      s.t += dt;
      const u = s.t - s.at;
      const low = s.nth === undefined ? 8 : s.lung === undefined ? 4 : -4;
      if (u < -0.27 && s.nth === undefined) s.x = h.x + h.vx * 0.12;
      if (u < 0) {
        s.hx += (s.x - s.hx) * 0.2;
        s.hy += (104 - s.hy) * 0.14;
      } else if (u < 0.2) {
        s.hx = s.x;
        s.hy = Math.max(low, s.hy - (104 / 0.12) * dt);
        if (Math.abs(h.x - s.hx) < 25 && h.y < s.hy + 14)
          T.blow(s.hx, s.nth === undefined ? 'Hand from above' : 'Hand on the bridge');
        if (s.hy === low && !s.hit) {
          s.hit = true;
          this.say('slam', s.hx);
          if (s.lung !== undefined) {
            this.lungs[s.lung].flat = 0;
            this.say('lungCrushed', s.hx);
          }
        }
      } else if (u > 1) s.hy += (230 - s.hy) * 0.07;
      if (u > (s.nth === undefined || s.nth === C.at.length - 1 ? 1.9 : 0.26)) {
        this.fist = s.nth === undefined ? null : [s.hx, s.hy];
        this.slam = null;
      }
    }
    if (h.grounded && Zone.floorAt(h.x, 0, this.time) === 0 && !(h.x > row && h.x < C.at.at(-1)!)) this.safe = h.x;
    if (h.y < -75 && !this.dying) {
      h.safe = 0;
      if (this.checkpoint || this.safe > Zone.CHECKPOINTS[1]) {
        /* knocked into it: that has cost enough */ if (this.knocked > 1.8) this.lose('Fell into a pit');
        else this.jolt = 3;
      } else {
        this.jolt = 3;
        this.dark = 0.8;
        this.say('respawn', h.x);
      }
      /* the first pits only give him back */ if (this.health > 0) {
        const [a, b] = Zone.SEGMENTS.find(([a, b]) => this.safe > a && this.safe < b)!;
        h.rise(clamp(this.safe, a + 22, b - 48), 30);
        h.grounded = false;
        this.calm();
      }
    }
    if (this.scene === 'road' && h.x > Zone.GATE - 10 && !this.dying) {
      this.scene = 'gate';
      this.wait = 0;
      this.say('gate', Zone.GATE);
    }
    if (this.scene === 'gate') {
      this.dark = Math.min(1, (this.wait += dt) / 0.9 + dt * 1.4);
      if (this.wait > 1.5) this.enter(0);
    }
  }
  vent = (x: number) => (this.time + (x + 2700) * 0.37) % 2.7;
  private stand(dt: number, T: Target) {
    const f = this.fight!;
    this.cam = 0;
    this.rise = Math.min(1, this.rise + dt / 2.4);
    if (this.dying) {
      f.attacks = f.attacks.filter(a => a.kind !== 'bite');
      return;
    }
    const phase = f.phase;
    Saint.step(f, T, dt, !this.still && !this.dying);
    this.events.push(...f.events);
    if (f.phase !== phase) this.say('phase', f.phase);
    if (f.won) {
      if (this.scene !== 'won') this.wait = 0;
      this.scene = 'won';
      this.wait += dt;
      if (this.wait > 2.3 && !this.grasp && !this.still) this.grasp = new Fist();
    }
  }

  /** The hall is closed on. He slides, and is taken. */
  private crush(dt: number, keys: Keys) {
    const q = this.grasp!,
      h = this.hero;
    q.ready = this.ready;
    h.x = clamp(h.x - q.slide * dt, -176, 176);
    if (q.grips && !h.flung) {
      h.flung = true;
      h.shots = [];
      this.kit.clear();
    }
    this.events.push(...q.step(dt, keys, h, this.ground));
    for (const e of this.events)
      if (e.kind === 'rubble' || e.kind === 'blastCrack')
        for (let i = 0; i < 5; i++)
          this.onHit(-150 + 75 * i + 20 * Math.sin(this.time * 9 + i), 190 + 9 * Math.sin(i * 2.4));
  }

  /** Two halves around one windpipe. They spread as they fill. */
  private lung(
    X: number,
    top: number,
    full: number,
    dent: number,
    dead: number,
    shake: number,
    put: ReturnType<typeof putter>,
  ) {
    const S = 29 * (0.84 + 0.2 * full) * (1 - 0.1 * dent),
      a = 0.07 - 0.16 * full - 0.6 * dead + shake;
    for (const d of [-1, 1]) put('lobe', X + d * dead * 5, top - S - 5 * dent - 12 * dead, d * a, 34 + d * 0.2, d, S);
  }

  /** One piece of his hall after the other, then the dark, then the new body. */
  private tear(dt: number) {
    const q = this.tearing;
    if (!q || q.over) return;
    q.step(dt);
    TEARS.forEach((a, i) => {
      if (!q.past(a.at)) return;
      this.jolt = Math.max(this.jolt, 3 + 0.45 * i);
      this.gusts.push([a.x, this.time, 0.5]);
      this.hurt = Math.max(this.hurt, 0.25);
    });
    if (q.past(DARK)) {
      this.omen.start('split');
      this.say('split', 0);
    }
  }
  /** How the Saint stands at a moment of his animation. */
  private pose(at: number) {
    const f = this.fight!,
      h = this.hero,
      G = this.ground,
      t = this.time,
      find = (k: Saint.Attack) => f.attacks.find(a => a.kind === k),
      bite = find('bite'),
      spit = find('spit'),
      sweep = find('sweep'),
      offer = find('offering'),
      grip = (d: number) =>
        f.attacks.find(a => (a.kind === 'hand' || a.kind === 'toll' || a.kind === 'tide') && a.side === d),
      done = f.won ? Math.min(1, this.wait / 4) : 0,
      sunk = Math.max(1 - ease(this.rise), ease(done * 1.2));
    const hands: Doing['hands'] = {};
    for (const d of [-1, 1]) {
      const a = sweep ?? grip(d);
      hands[d] = { ...f.hands[d], front: a ? ease(a.t / 0.4) : 0 };
      if (offer) {
        const since =
            offer.t - (offer.n ? offer.warn + (offer.n - 1) * (offer.every ?? 4) * Saint.BEAT + Saint.OFFER.lasts : 0),
          k = ease(since / 0.4);
        hands[d].front =
          offer.n >= offer.times!
            ? d === Math.sign(offer.x)
              ? 1 - k
              : 0
            : d === Math.sign(offer.x)
              ? k
              : offer.n
                ? 1 - k
                : 0;
        hands[d].y += 2 * Math.sin(at * 3 + d);
      } else if (!a) {
        hands[d].x += Math.sin(at * 0.7 + d) * 5;
        hands[d].y += Math.sin(at * 0.9 + d * 2) * 5 - 14;
      }
      const low = Saint.slumped(f);
      if (low) {
        hands[d].x += (d * 88 - hands[d].x) * low;
        hands[d].y += (2 - hands[d].y) * low;
      }
    }
    if (this.tearing && !this.tearing.over)
      for (const d of [-1, 1]) [hands[d].x, hands[d].y] = this.tearing.hand(d, hands[d].x, hands[d].y);
    const act: Doing = {
      hands,
      sunk,
      lift: Saint.height(f),
      jaw:
        f.open > 0
          ? 0.95 * Saint.slumped(f) + 0.05 * Math.sin(t * 30)
          : f.change > 0 || f.won
            ? 0.85 + 0.15 * Math.sin(t * 40)
            : spit
              ? ease(spit.t / 0.4)
              : bite
                ? ease((bite.t - bite.warn + Saint.SKULL.still) / 0.12)
                : 0.12 + 0.12 * Math.sin(at * 0.55),
    };
    if (bite) {
      const u = bite.t - bite.warn,
        back = ease((u - Saint.lift(bite)) / 0.35),
        jaws = Saint.jaws(bite);
      act.bite = {
        x: bite.gap,
        rise: ease(bite.t / bite.warn / 0.6) * (1 - back),
        down: ease((u + 0.1) / 0.1) * (1 - back),
        open: jaws * (1 - back),
      };
    }
    return poseSaint(at, 0, G, 31, [h.x, G + h.y + 24], this.hurt, act);
  }
  private fell(f: Saint.Fight) {
    Saint.end(f);
    for (const e of f.events) {
      this.events.push(e);
      this.react(e);
    }
  }
  /** From the last hit on he shows everything that was done to him. */
  private ended = false;
  /** What goes through the air of the hall, and where it was in the last picture. */
  private air: Stir[] = [];
  private airAt = -1;
  private blaze: Blaze[] = [];
  /** How far his heart's light steps back because many shots cross the walls it lights, and when that was last worked out. */
  private hush = [0, 0];
  private haunt = new Haunt();
  /** Blows that drive the smoke along the floor: where, when, how hard. */
  private gusts: [number, number, number][] = [];
  private airWas: Record<string, [number, number]> = {};
  /** How far a part of him has burnt: see Form. */
  private charOf(q: { piece: string }, form = formAt(this.fight!.phase)) {
    return q.piece === 'skull' || q.piece === 'jaw' ? -form.pale : q.piece === 'fore' ? undefined : form.char;
  }
  private body() {
    return this.pose(Math.floor(this.time * this.fps) / this.fps).pose;
  }

  frame(look: Look, _half: number): Frame {
    let heartAt: [number, number] = [0, this.ground + Saint.HEART[1]];
    this.fps = look.animFps;
    const road = this.scene === 'road' || this.scene === 'gate',
      name = road ? 'procession' : 'ossuary',
      T = THEMES[name],
      C = colours(name),
      G = this.ground,
      t = this.time,
      at = Math.floor(t * look.animFps) / look.animFps,
      h = this.hero,
      ox = road ? -this.cam : 0,
      pieces: Piece[] = [],
      put = putter(pieces),
      keen = putter(pieces, 1),
      m = this.marks,
      F = this.foeLimbs,
      l: Light[] = [],
      c = lin;
    m.clear();
    F.n = 0;
    h.whole = !!this.omen.kind;
    const g = h.build(this.limbs, G, ox);
    drawKit(this.kit, this.limbs, m, h.shots, ox, G, at);
    const flick = 0.85 + 0.15 * Math.sin(t * 9) * Math.sin(t * 5.3);
    let beat = 0,
      segs = 0,
      quiet = road && this.yard.foes.some(f => !f.gone && Math.abs(f.x - this.cam) < 200) ? 0.6 : 0;
    const casts: number[] = [];
    const B = this.blaze,
      warm = c('#ffae78'),
      jitter = (n: number) => (this.still ? 0 : 1.6 * Math.sin(t * 11 + n) * Math.sin(t * 7.3 + n * 2));
    B.length = 0;
    const cy = '#59e6ff';
    l.push({
      at: [g.slit[0] + h.dir * 9, g.slit[1], 66],
      range: 62 + 40 * this.clear.near,
      color: c(cy),
      k: 0.7 + h.heat * 0.55 + 5 * this.clear.near ** 2,
      air: 0.16,
    });
    for (const [x, y, range, k, air] of shotLights(h)) l.push({ at: [x + ox, G + y, 58], range, color: c(cy), k, air });
    const shots = l.length - 1,
      sure: Light[] =
        []; /* What tells him where to stand or what strikes. The picture takes eight lights, and these are always among them. */
    if (road) {
      const drift = 40 * Math.sin(this.cam * 0.0016);
      C.win[0] = 30 - drift;
      l.push(
        { at: [C.win[0], C.win[1] + 20, -420], range: 640, color: c('#ff4a6c'), k: 5, air: 0.0001 },
        { at: [-190, 235, 85], range: 430, color: c(T.key), k: 3.4, air: 0.0001 },
        { at: [225, 70, -10], range: 340, color: c(T.fill), k: 2.8, air: 0.05 },
      );
      for (const [a, b] of Zone.SEGMENTS)
        if (b > this.cam - 240 && a < this.cam + 240) this.segs.set([a + ox, b + ox], segs++ * 2);
      Zone.SLABS.forEach((s, i) => {
        const x = s.x + ox,
          y = G + Zone.slabY(i, t);
        if (Math.abs(x) > 260) return;
        put('slab', x, y, Math.sin(at * 0.8 + i) * 0.008, 20, i % 2 ? 1 : -1, 33.5);
        for (const e of [-1, 1])
          for (const q of [0, 1])
            F.part(
              [x + e * (30 + q * 9), 232, 2 + q * 8],
              1.4 - q * 0.3,
              [x + e * (37 - q * 3), y + 4, 6 + q * 8],
              1.1,
              q ? 4 : 1,
              14,
            );
      });
      if (Zone.GATE + ox < 330) put('gate', Zone.GATE + ox, G - 1, 0, -18, 1, 36);
      // Vent fire lights the stone around it.
      for (const x of Zone.VENTS) {
        const k = this.vent(x),
          h = Zone.flare(k);
        if (h > 0 && Math.abs(x + ox) < 230)
          l.push({
            at: [x + ox, G + 10 + 18 * h, 62],
            range: 40 + 120 * h,
            color: c(T.fire),
            k: 2.9 * h * flick,
            air: 0.1 + 0.3 * h,
          });
      }
      const near = [...this.yard.foes].sort((a, b) => Math.abs(a.x - h.x) - Math.abs(b.x - h.x));
      for (const f of this.yard.foes) drawFoe(f, ox, G, at, this.level, keen, F);
      this.fallen.draw(pieces, F, ox, G);
      /* what ties her children to the matron */ for (const f of this.yard.foes)
        if (f.tied !== undefined) {
          const m = this.yard.foes.find(q => q.id === f.tied);
          if (m) {
            const a = [m.x + ox - m.dir * 3, G + m.y + 14] as const,
              b = [f.x + ox, G + f.y + 15] as const,
              low = Math.max(G + 2, Math.min(a[1], b[1]) - 9 + 2 * Math.sin(at * 5 + f.id)),
              x = (a[0] + b[0]) / 2;
            F.part([a[0], a[1], 36], 1.5, [x, low, 34], 1.1, 1, 9);
            F.part([x, low, 34], 1.1, [b[0], b[1], 36], 1.3, 1, 9);
          }
        }
      /* The light a creature carried goes out with it, slowly enough to see it fall. */
      for (const q of this.fallen.glows())
        if (l.length < 6 && Math.abs(q.x + ox) < 220)
          l.push({ at: [q.x + ox, G + q.y + 16, 66], range: 58, color: c('#ffe2c4'), k: 2.1 * q.k, air: 0.01 });
      // An enemy flares before it strikes.
      for (const f of near) {
        const o = heart(f);
        if (o && l.length < 7 && Math.abs(f.x + ox) < 220)
          l.push({
            at:
              f.kind === 'matron'
                ? [f.x + ox + f.dir * 24, G + f.y + 52, 62]
                : [o[0] + ox + f.dir * 8, G + o[1] + 4, 62],
            range: f.kind === 'bearer' ? 80 : f.kind === 'matron' ? 56 : 50 + 20 * heat(f),
            color: c(f.kind === 'bearer' ? '#ffd6a0' : heat(f) > 0.3 ? '#ff7a4a' : '#ffe2c4'),
            k: (f.kind === 'bearer' ? 2.2 : 0.7) * flick + f.pain * 2 + (f.kind === 'bearer' ? 1 : 1.8) * heat(f),
            air: 0.02 + 0.03 * heat(f),
          });
      }
      for (const b of this.yard.bolts)
        if (b.g) m.coal(b.x + ox, G + b.y, 5.6, 0, b.vx);
        else m.bolt(b.x + ox, G + b.y, b.vx, b.vy, 3.5);
      // The coal that swells under a moth before it spits.
      for (const f of this.yard.foes)
        if (f.mode === 'spew') {
          const k = ease(f.t / (SPITTER.rear * LEVELS[this.level].warn));
          m.coal(f.x + ox, G + f.y - SPITTER.belly, 1.5 + 3 * k, 0, 0);
        }
      for (const f of this.yard.foes)
        if (f.kind === 'bearer' && f.mode !== 'spent' && Math.abs(f.x + ox) < 230) {
          const long = BEARER.lean * LEVELS[this.level].warn,
            back = f.mode === 'lean' ? ease(f.t / (long * 0.7)) : 0;
          if (f.mode === 'lean' || f.t > 0.15)
            m.coal(f.x + ox - f.dir * (back * 9 - 3), G + f.y + BEARER.high - back * 4, 5.6 + 0.8 * back, 0, f.id);
        }
      // The furnace: a glow far down that climbs, and then stands over the road.
      {
        const Q = Zone.FURNACE;
        if (Q.b + ox > -210 && Q.a + ox < 210) {
          const k = Zone.furnace(t),
            top = k > 0 ? Q.high * k : 55 * k,
            hot = ease((k + 1) / 0.6),
            n = 13;
          for (let i = 0; i < n; i++) {
            const x = Q.a + 13 + ((Q.b - Q.a - 26) * i) / (n - 1) + ox;
            if (Math.abs(x) < 215)
              m.fire(x, G - 62, 16, Math.max(8, 62 + top + 8 * Math.sin(t * 7 + i * 2.3)), i * 4.1);
          }
          const V = visage(t);
          if (V) m.face.set([V.x + ox, G + V.y, V.size, V.show, V.tilt, V.scream]);
          l.push({
            at: [clamp(h.x + ox, Q.a + ox, Q.b + ox), G + Math.min(0, top) - 4, 60],
            range: 150 + 60 * hot,
            color: c(T.fire),
            k: (0.8 + 2.8 * hot) * flick,
            air: 0.25 + 0.3 * hot,
          });
        }
      }
      for (const k of this.coals) {
        const u = k.t / k.fly,
          e = u * u;
        m.coal(
          k.from[0] + (k.x - k.from[0]) * e + ox,
          G + k.from[1] * (1 - e) + Math.sin(u * Math.PI) * 74,
          9.5,
          1 - u,
          k.x,
        );
      }
      for (const x of Zone.VENTS)
        if (Math.abs(x + ox) < 230) {
          const k = this.vent(x),
            X = x + ox,
            hot = k < 1.6 ? 0.12 + 0.9 * ease((k - 0.9) / 0.7) : k < 2.4 ? 1 : 0.5;
          for (const q of [-15, -10, -5, 5, 10, 15])
            F.part([X + q * 0.9, G - 2, 46], 2.3, [X + q * 1.12, G + 4 + Math.abs(q) * 0.45, 46], 0.5, 3, 2);
          m.vent(X, G + 1, 11, hot, Zone.FLARE.tall * Zone.flare(k), x);
        }
      // Lungs: two halves around one windpipe. They spread as they fill, and pale light shows through when they are about to throw.
      Zone.LUNGS.forEach((q, i) => {
        const X = q.x + ox;
        if (Math.abs(X) > 250) return;
        const s = this.lungs[i],
          f = Lungs.swell(q, t, s),
          dead = s.flat >= 0 ? ease(s.flat / 0.1) : 0,
          hot =
            s.cough >= 0
              ? 1 - s.cough / Lungs.ASH.wait
              : s.ash >= 0
                ? 1
                : Math.min(1, Lungs.scorch(s) / Lungs.SCORCH.low),
          shake = hot * Math.sin(t * 60) * 0.03,
          Y = G + Lungs.top(q, t, s) - 29 * (0.84 + 0.2 * f) * (1 - 0.1 * s.dent) - 5 * s.dent - 12 * dead;
        this.lung(X, G + Lungs.top(q, t, s), f, s.dent, dead, shake, put);
        if (Zone.floorAt(q.x, 0, t) < 0)
          for (const [b, r, m] of [
            [0, 5, 1],
            [-12, 2.2, 4],
            [13, 2.6, 1],
          ])
            F.part([X + b * 0.6, Y + 2, 14], r, [X + b * 0.8, -8, 12], r * 1.2, m, 12);
        const w = dead ? 0 : Lungs.throwing(q, t, s) ? 1 : 0.25;
        if (l.length < 7 && Math.abs(X) < 220)
          l.push(
            hot
              ? { at: [X, G + Lungs.top(q, t, s), 60], range: 80, color: c(T.fire), k: 2.4 * hot * flick, air: 0.3 }
              : {
                  at: [X, G + Lungs.top(q, t, s) + 4, 74],
                  range: 100,
                  color: c('#d8b4ff'),
                  k: 1.5 + 2.4 * w * (0.4 + 0.6 * f),
                  air: 0.16 * w,
                },
          );
        const h2 = Lungs.ashes(s);
        if (h2 > 0.02) m.fire(X, G + Lungs.top(q, t, s) - 4, 11, Lungs.ASH.high * h2, q.x);
        const h3 = Lungs.scorch(s);
        if (h3 > 1)
          for (const k of [-1, 1, 0])
            m.fire(
              X + k * 17,
              G + Lungs.top(q, t, s) - 4 - Math.abs(k) * 3,
              11,
              (h3 + 8) * (k ? 0.85 : 1.1),
              q.x + k * 7,
            );
      });
      // Checkpoints: a candle grown from a finger. Unlit until he passes.
      Zone.CHECKPOINTS.forEach((x, i) => {
        if (!KEPT.procession.includes(i) || Math.abs(x + ox) > 230) return;
        const X = x + ox,
          lit = i <= this.checkpoint;
        F.part([X, G - 1, 20], 3.4, [X + 1, G + 9, 20], 2.1, 3, 3);
        F.part([X + 1, G + 9, 20], 2.2, [X - 0.5, G + 18, 20], 1.5, 3, 2);
        if (lit) {
          const w = Math.sin(at * 7 + i) * 0.9;
          F.part([X - 0.5, G + 19, 22], 1.7, [X - 0.5 + w, G + 25, 22], 0.3, 6, 0, 1.6);
          if (l.length < 7) l.push({ at: [X, G + 28, 60], range: 90, color: c(cy), k: 2.2 * flick, air: 0.5 });
        }
      });
      const s = this.slam;
      if (s) {
        const X = s.hx + ox,
          Y = G + s.hy + 22,
          S = 27;
        arm(put, X + 46, Y + 74, X, Y, S, 1, 36, ['upper', 'fore']);
        for (const q of [0, 1, 2])
          F.part(
            [X + 78 + q * 8, 236, 20 + q],
            3.4 - q * 0.6,
            [X + 46 + q * 3, Y + 74, 30 + q],
            2.6,
            q === 1 ? 1 : 4,
            9,
          );
      }
      // What lights the road: the furnace, the vents, the lungs that cough fire, the bearer's coal and those that fly, and the candles he has passed.
      {
        const burn = (x: number, y: number, k: number, reach: number, wide: number, color = warm) => {
          const end = 1 - ease((Math.abs(x) - 190) / 50);
          if (k * end > 0.01) B.push({ x: x + jitter(x), y: y + jitter(y), z: 50, reach, wide, color, k: k * end });
        };
        for (const x of Zone.VENTS) {
          const k = this.vent(x),
            up = Zone.flare(k);
          burn(
            x + ox,
            G + 10 + 22 * up,
            (0.18 * ease((k - 0.9) / 0.7) * (k < 2.4 ? 1 : 0) + 0.95 * up) * flick,
            130 + 130 * up,
            13,
          );
        }
        {
          const Q = Zone.FURNACE,
            k = Zone.furnace(t),
            top = k > 0 ? Q.high * k : 55 * k,
            hot = ease((k + 1) / 0.6);
          burn(clamp(h.x, Q.a + 30, Q.b - 30) + ox, G + Math.min(0, top) + 4, (0.25 + 0.95 * hot) * flick, 300, 30);
        }
        for (const f of this.yard.foes)
          if (f.kind === 'bearer' && f.mode !== 'spent')
            burn(
              f.x + ox,
              G + f.y + BEARER.high,
              0.75 * flick * ease(f.t / 0.2 + (f.mode === 'lean' ? 1 : 0.4)),
              210,
              12,
            );
        const o = this.coals[0];
        if (o) {
          const u = o.t / o.fly,
            e = u * u;
          burn(
            o.from[0] + (o.x - o.from[0]) * e + ox,
            G + o.from[1] * (1 - e) + Math.sin(u * Math.PI) * 74,
            0.8 * flick,
            200,
            13,
          );
        }
        Zone.LUNGS.forEach((q, i) => {
          const s = this.lungs[i],
            a = Math.max(Lungs.ashes(s), (0.7 * Lungs.scorch(s)) / Lungs.SCORCH.high);
          burn(q.x + ox, G + Lungs.top(q, t, s) + 12, 0.95 * a * flick, 230, 14);
        });
        Zone.CHECKPOINTS.forEach((x, i) => {
          if (KEPT.procession.includes(i) && i <= this.checkpoint) burn(x + ox, G + 27, 0.3 * flick, 120, 6, c(cy));
        });
      }
    } else {
      const f = this.fight!,
        find = (k: Saint.Attack) => f.attacks.find(a => a.kind === k),
        bite = find('bite'),
        spit = find('spit'),
        alms = find('alms'),
        lit = find('litany'),
        sweep = find('sweep'),
        tide = find('tide'),
        offer = find('offering'),
        grip = (d: number) =>
          f.attacks.find(a => (a.kind === 'hand' || a.kind === 'toll' || a.kind === 'tide') && a.side === d);
      const p = this.pose(at);
      heartAt = [p.core[0], p.core[1]];
      /* the second time it climbs through his throat, and it is his skull that splits */ if (
        f.phase === 2 &&
        this.omen.kind === 'split'
      ) {
        const k = this.omen.climb,
          s = p.pose.find(q => q.piece === 'skull')!;
        heartAt = [heartAt[0] + (s.x - heartAt[0]) * k, heartAt[1] + (s.y - 9 - heartAt[1]) * k];
      }
      {
        const q0 = this.tearing,
          w = this.cheats.torn || this.ended ? this.flesh : this.scars,
          form = formAt(f.phase, q0 && !q0.over ? q0.t - BUILT + 0.53 : f.change > 0 ? 2 - f.change : 9);
        for (const q of p.pose) q.char = this.charOf(q, form);
        if (!this.ruin) {
          /* his hands stay as they are: what they do has to be read */ if (f.phase || w === this.flesh) {
            w.dress(p.pose);
            w.draw(F);
          }
          drawForm(F, form, p.pose[0].x, p.pose[0].y, 31, t, !!q0);
          q0?.draw(p.pose[0].x, p.pose[0].y);
        }
        this.fallen.blood.draw(F, 0, G);
      }
      /* his heart is what his bones are built round, and the only soft thing on him */ if (!f.won)
        p.pose[0].quick = [0, -0.42, 4.6, 0.74 + 0.03 * p.beat + 0.1 * Saint.slumped(f)];
      beat = p.beat;
      if (this.ruin) this.ruin.draw(pieces, F);
      else pieces.push(...p.pose);
      for (const [a, b, x, y] of this.ruin ? [] : p.sinew)
        for (const q of [-1, 0, 1]) F.part([a + q * 5, b + q * 4, 10], 3, [x + q * 3, y, 14], 2, q ? 4 : 1, 8);
      // Whatever is beside him and can hurt has a hot edge; the rest of him and his hall step back. What comes down leaves its shadow on the floor, and what burns its glow.
      const keen = (n: string, k: number, lip: [number, number]) => {
          for (const q of p.pose)
            if (q.piece === n && k > 0) {
              q.keen = k;
              q.lip = lip;
            }
        },
        struck = (d: number) => sweep ?? grip(d),
        floor = G - 5;
      quiet = 0.45;
      const burns: Record<number, number> = {};
      for (const d of [-1, 1]) {
        const a = struck(d);
        if (!a) continue;
        const since = a.t - a.warn,
          last =
            a.kind === 'toll'
              ? (a.times! - 1) * (a.every ?? 4) * Saint.BEAT + 0.2
              : a.kind === 'sweep'
                ? LEVELS[this.level].sweep
                : a.kind === 'hand'
                  ? 0.2
                  : 9,
          on = ease(a.t / 0.3) * (1 - ease((since - last) / 0.3));
        /* it cools as soon as it can't hurt any more */ for (const q of p.pose)
          if (q.piece === 'fore' && q.mirror === -d && on > 0) {
            q.keen = on;
            q.lip = [-0.55, -1.3];
          }
        burns[d] = on;
        quiet = Math.max(quiet, on);
        if (a.kind === 'hand' || a.kind === 'toll') {
          const up = f.hands[d].y;
          casts.push(
            f.hands[d].x,
            floor,
            25 * (1.25 - 0.25 * clamp(1 - up / 98, 0, 1)),
            on * (0.6 + 0.4 * clamp(1 - (up - 8) / 130, 0, 1)),
          );
        }
      }
      if (bite) {
        const u = bite.t - bite.warn,
          on = ease(bite.t / bite.warn / 0.5) * (1 - ease((u - 0.12) / 0.4));
        keen('skull', on, [0.05, -1]);
        keen('jaw', on, [0.7, -0.5]);
        quiet = Math.max(quiet, on);
        casts.push(
          bite.gap,
          floor,
          Saint.SKULL.half + 5,
          on * (u < 0 ? 0.6 + 0.4 * ease((u + Saint.SKULL.still) / Saint.SKULL.still) : 1),
        );
      }
      for (const q of f.drops)
        if (q.t > 0 && casts.length < 16) casts.push(q.x, floor, 13, -1.5 * Math.min(1, q.t / 0.8));
      for (const o of f.coals)
        if (casts.length < 16) {
          const k = o.t / o.fly;
          casts.push(o.x * k, floor, 16, -1.5 * k);
          quiet = Math.max(quiet, 0.7);
        }
      if (f.bolts.length || f.waves.length || lit || spit || tide || offer) quiet = Math.max(quiet, 0.75);
      {
        // What moves the hall's air, for the look that lets it live. He, his shots, and whatever the Saint swings.
        const A = this.air,
          gone = t - this.airAt,
          on = (k: string, x: number, y: number, r: number, grab: number, clear = 0) => {
            const w = this.airWas[k],
              ok = w && gone > 0 && gone < 0.1,
              vx = ok ? (x - w[0]) / gone : 0,
              vy = ok ? (y - w[1]) / gone : 0,
              v = Math.hypot(vx, vy);
            if (gone !== 0) this.airWas[k] = [x, y];
            if (v > 12)
              A.push({
                x,
                y,
                vx: clamp(vx, -420, 420),
                vy: clamp(vy, -420, 420),
                r,
                grab: grab * Math.min(1, v / 110),
                clear,
              });
          };
        A.length = 0;
        const dash = h.state === 'dash' || h.state === 'slide';
        on('he', h.x, G + h.y + (h.state === 'slide' ? 9 : 23), dash ? 17 : 12, dash ? 0.9 : 0.4, dash ? 0.16 : 0.02);
        for (const d of [-1, 1]) on(`hand${d}`, f.hands[d].x, G + f.hands[d].y + 12, 25, 0.55);
        on('skull', p.mouth[0], p.mouth[1], 26, 0.55);
        for (const b of this.kit.bursts)
          if (b.t < 0.12) A.push({ x: b.x, y: G + b.y, vx: 0, vy: 0, r: 30, grab: 0, push: 5200, clear: 0.2 });
        for (const s of h.shots.slice(-14))
          A.push({
            x: s.x,
            y: G + s.y,
            vx: s.vx * 0.5,
            vy: s.vy * 0.5,
            r: s.gun?.id === 'flame' ? 10 : 6,
            grab: 0.6,
            clear: 0.34,
          });
        // A blow drives the dust out along the floor on both sides.
        this.gusts = this.gusts.filter(g => t - g[1] < 0.4 && t >= g[1]);
        for (const [x, t0, k] of this.gusts)
          for (const d of [-1, 1]) {
            const u = (t - t0) / 0.4,
              v = 330 * k * (1 - u);
            A.unshift({
              x: x + d * (14 + 90 * k * u * (2 - u)),
              y: G + 5 + 12 * u,
              vx: d * v,
              vy: 70 * k * (1 - u),
              r: 13 + 12 * u,
              grab: 0.85,
              clear: -0.16 * k * (1 - u),
            });
          }
        this.airAt = t;
      }
      C.win[0] = 0;
      const swell = (a?: Saint.Act) => (a ? ease(a.t / a.warn) : 0),
        hot = Math.max(swell(alms), swell(lit));
      const palm = (d: number, k: number): Light => ({
        at: [f.hands[d].x, G + f.hands[d].y + 16, 62],
        range: 105,
        color: c(T.fire),
        k: k * 3.6 * flick,
        air: 0.22,
      });
      // With every piece he tears out, the light of the hall goes too. In the end only his heart is left.
      const night = this.tearing?.bare ?? 0,
        dusk = 1 - 0.84 * night;
      for (const k of ['hazeIn', 'hazeOut', 'smoke', 'amb'] as const)
        if (night && C[k]) C[k] = C[k]!.map(v => v * (1 - 0.8 * night));
      const bare = Saint.slumped(f),
        core: Light =
          bare > 0.02
            ? {
                at: [p.core[0], p.core[1], 58],
                range: 190,
                color: c('#ffd9a8'),
                k: 4.6 * bare * (0.8 + 0.2 * Math.sin(t * 22)),
                air: 0.8,
              }
            : {
                at: [p.core[0] - 12, p.core[1] + 4, 48],
                range: 84 + 70 * night,
                color: c('#ffb184'),
                k:
                  1.5 *
                  (1.05 * flick + beat * 0.8 + this.hurt * 0.3 + hot * 1.4) *
                  (1 - 0.8 * swell(bite)) *
                  (1 - 0.5 * swell(tide)),
                air: 0.26,
              },
        maw: Light = {
          at: [p.mouth[0], p.mouth[1] + 4, 40],
          range: 85,
          color: c(T.fire),
          k: this.ruin ? 0 : (0.5 + p.jawOpen * 1.1 + swell(spit) * 2.6) * (1 - bare),
          air: 0.4,
        };
      // His parts can strike together, so each one that does has its own light. When both hands do, the light of the hero's shot gives way.
      const out = this.ruin?.light ?? 0,
        from = this.ruin?.heart ?? p.core;
      l.push(
        this.ruin
          ? {
              at: [from[0], from[1], -70],
              range: 300,
              color: c('#a0f9ff'),
              k: 9 * out * (1 + 0.6 * night),
              air: 0.7 * Math.min(1, out),
            }
          : core,
        bite
          ? {
              at: [bite.gap, G + (bite.t < bite.warn ? 96 : 40), 62],
              range: 130,
              color: c(T.fire),
              k:
                (1.1 * swell(bite) +
                  2 * ease((bite.t - bite.warn + Saint.SKULL.still) / 0.15) * (bite.t < bite.warn + 0.1 ? 1 : 0) +
                  2.6 * Saint.jaws(bite)) *
                  flick +
                this.hurt,
              air: 0.16,
            }
          : maw,
        { at: [0, C.win[1] + 40, -330], range: 640, color: c(T.key), k: 7 * dusk, air: 0.0001 },
        { at: [-190, 235, 85], range: 420, color: c(T.key), k: 3.1 * (1 - 0.68 * night), air: 0.0001 },
        { at: [215, 60, -10], range: 330, color: c(T.fill), k: 3.2 * dusk, air: 0.06 },
      );
      {
        // What lights the hall itself, for the look that lets its air live: the heart behind its ribs, the hand or the skull that is hot, and what burns on the floor.
        const strike = Math.max(burns[-1] ?? 0, burns[1] ?? 0),
          H = this.hush,
          held = offer && offer.n < offer.times! ? ease(offer.t / 0.5) : 0,
          full = Math.min(1, f.bolts.length / 8 + (f.fires.length + f.waves.length ? 0.45 : 0));
        H[0] += (full - H[0]) * (1 - Math.exp(-5 * Math.max(0, Math.min(0.1, t - H[1]))));
        H[1] = t;

        /* The light of the last shot leaves him, and his bones stand black against it. */
        if (this.ruin)
          B.push({
            x: from[0],
            y: from[1],
            z: -46,
            thin: true,
            reach: 420,
            wide: 20,
            color: c('#a0f9ff'),
            k: 4.5 * out * (1 + 0.9 * night),
          });
        else
          B.push({
            x: p.core[0] + jitter(1),
            y: p.core[1] + jitter(2),
            z: 12,
            thin: true,
            reach: 300,
            wide: 15,
            color: c(bare > 0.02 ? '#ffc98a' : '#ff8a4c'),
            k:
              bare > 0.02
                ? (0.8 + 1.3 * bare) * (1 - 0.8 * H[0])
                : (1.7 + 1.5 * beat + 0.5 * hot + 0.25 * this.hurt) *
                  flick *
                  (f.won ? 1 - ease((this.wait - 0.6) / 2) : 1) /* dead, he takes the light down with him */ *
                  (1 - 0.6 * strike) *
                  (1 - 0.7 * swell(bite)) *
                  (1 - 0.9 * held) *
                  (1 - 0.8 * H[0]) *
                  (1 + 0.9 * night + (this.still ? 0.3 : 1.2) * (this.tearing?.pull ?? 0)),
          });
        // The hand he holds out is the brightest thing in the hall, and lights the floor under it: there, and only there, is it safe.
        if (held)
          B.push({
            x: f.hands[Math.sign(offer!.x)].x,
            y: G + f.hands[Math.sign(offer!.x)].y + 6,
            z: 92,
            reach: 190,
            wide: 7,
            color: c('#ffe9cf'),
            k: 3 * held,
          });
        for (const d of [-1, 1])
          if (burns[d])
            B.push({
              x: f.hands[d].x + jitter(d),
              y: G + f.hands[d].y + 18 + jitter(d + 5),
              z: 58,
              reach: 330,
              wide: 24,
              color: warm,
              k: 1.25 * burns[d] * flick,
            });
        if (bite)
          B.push({
            x: p.mouth[0],
            y: p.mouth[1] + 8,
            z: 50,
            reach: 330,
            wide: 34,
            color: warm,
            k: 1.15 * swell(bite) * flick,
          });
        const o = f.coals[0],
          w = f.waves.find(q => q.fire),
          e = f.fires[0],
          r = f.drops.find(q => q.t > 0);
        if (tide && tide.t > tide.warn)
          B.push({ x: tide.x, y: G + 34, z: 50, reach: 300, wide: 26, color: warm, k: 1.1 * flick });
        else if (w)
          B.push({
            x: w.x,
            y: G + 14,
            z: 50,
            reach: 230,
            wide: 13,
            color: warm,
            k: 0.8 * flick * Math.min(1, w.t / 0.1),
          });
        else if (r) B.push({ x: r.x, y: G + Saint.fallen(r.t), z: 50, reach: 230, wide: 12, color: warm, k: flick });
        else if (o) {
          const k = o.t / o.fly;
          B.push({
            x: o.x * k,
            y: G + Saint.HEART[1] * (1 - k * k) + 209 * k * (1 - k) + 6 * k,
            z: 50,
            reach: 230,
            wide: 12,
            color: warm,
            k: flick * Math.min(1, k * 4),
          });
        } else if (e)
          B.push({ x: e.x, y: G + 12, z: 50, reach: 210, wide: 12, color: warm, k: flick * (1 - e.t / Saint.FIRE) });
        if (this.kit.bomb !== null) {
          const n = bombLook(this.kit, h, (x, y) => this.place(x, y), this.still).nuke;
          if (n && n.radius >= 0)
            B.push({ x: n.x, y: n.y, z: 50, reach: 420, wide: 20, color: c(cy), k: 2.6 * n.after });
        }
      }
      for (const d of [-1, 1]) {
        const k = swell(sweep ?? grip(d));
        if (k > 0.1) sure.push(palm(d, k));
      }
      // The hand he holds out shines pale: the one place under him that is not about to be crushed.
      if (offer && offer.n < offer.times!) {
        const d = Math.sign(offer.x);
        sure.push({
          at: [f.hands[d].x, G + f.hands[d].y + 2, 84],
          range: 130,
          color: c('#ffd9a8'),
          k: 5 * swell(offer) * flick,
          air: 0.7,
        });
      }
      // His lungs lie empty on the floor, on windpipes that run up into his ribs, and follow him when he slumps, lifts himself or sinks: without him they lie on the floor. When he draws breath it runs down through them, and they fill.
      f.lungs.forEach((q, i) => {
        const u = ease(f.rise),
          flat = f.flat[i] >= 0 ? ease(f.flat[i] / 0.1) : 0,
          d = Math.sign(q.x),
          top =
            G + (flat ? 6 : 17 + (Saint.lungTop(f, i) - 17) * u) + (flat ? 0 : (1 - u) * 2 * Math.sin(at * 1.5 + i)),
          dead = Math.max(flat, 0.45 * (1 - u));
        this.lung(q.x, top + 12 * dead, Lungs.swell(q, f.t, this.awake) * u, f.dents[i], dead, 0, put);
        let from: [number, number, number] = [q.x - d * 6, G + 7 + 9 * u, 22];
        for (let j = 1; j <= 9; j++) {
          const k = j / 9,
            to: [number, number, number] = [
              q.x - d * (6 + 70 * k) + (p.core[0] - Saint.HEART[0]) * k,
              Math.max(
                G + 3 + Math.sin(j * 2.1),
                G +
                  7 +
                  9 * u * (1 - k) +
                  30 * k * k +
                  1.5 * Math.sin(at * 1.3 + j) +
                  (p.core[1] - G - Saint.HEART[1]) * k * k,
              ),
              22 - 16 * k,
            ],
            gulp = u * Math.max(0, Math.sin((k * 2 + t * 3) * Math.PI)) * (flat ? 0 : 1.7);
          F.part(from, 2.6 + gulp, to, 2.5 + gulp, j % 2 ? 4 : 1, 5);
          from = to;
        }
        if (u > 0.02 && !flat && l.length < 8)
          l.push({
            at: [q.x, G + Saint.lungTop(f, i) + 4, 74],
            range: 100,
            color: c('#d8b4ff'),
            k: u * (Lungs.throwing(q, f.t, this.awake) ? 3.6 : 1.8),
            air: 0.16,
          });
      });
      // The wall of ash: tall at its front, ragged behind, with embers in it.
      if (tide && tide.t > tide.warn) {
        const W = Saint.TIDE,
          d = tide.side,
          n = 9;
        for (let i = n - 1; i >= 0; i--) {
          const u = i / (n - 1),
            x = tide.x + d * (u * 2 - 1) * (W.half - 9);
          if (Math.abs(x) < 215)
            m.fire(x, G - 3, 14, W.high * (1.02 - 0.3 * u + 0.1 * Math.sin(t * 8 + i * 2.1)), i * 3.7);
        }
        for (let i = 0; i < 16; i++) {
          const a = i * 2.399 + t * 3,
            x = tide.x + Math.cos(a) * W.half * 0.9 * (((i % 5) + 1) / 5),
            y = 10 + ((i * 17 + t * 60) % (W.high - 8));
          if (Math.abs(x) < 215) m.coal(x, G + y, 2.6, 0, i);
        }
      }
      // Where his weight lands, the floor bursts open from wall to wall. Only the hand holds it down.
      if (offer) {
        const n =
            offer.t >= offer.warn
              ? Math.min(offer.times! - 1, Math.floor((offer.t - offer.warn) / ((offer.every ?? 4) * Saint.BEAT)))
              : -1,
          v = offer.t - offer.warn - n * (offer.every ?? 4) * Saint.BEAT,
          safe = n % 2 ? -offer.side : offer.side;
        if (n >= 0 && v < 0.36)
          for (let i = 0; i < 17; i++) {
            const x = -184 + i * 23,
              high =
                120 *
                ease(v / 0.07) *
                (1 - ease((v - Saint.OFFER.lasts) / 0.12)) *
                (0.75 + 0.25 * Math.sin(i * 2.7 + 1));
            if (Math.abs(x - safe * Saint.OFFER.x) > Saint.OFFER.half + 8 && high > 3)
              m.fire(x, G - 3, 13, high, i * 5.3);
          }
      }
      // Dust runs off him while he hangs up there, everywhere but over the hand.
      if (offer && offer.n < offer.times!) {
        const u = swell(offer);
        for (let i = 0; i < 34; i++) {
          const x = ((i * 83.7) % 372) - 186;
          if (Math.abs(x - offer.x) < Saint.OFFER.half + 6) continue;
          const y = 1 - ((i * 0.381 + t * (0.55 + (i % 4) * 0.12)) % 1);
          F.part([x, G + 172 * y, 40], 0.5 + (0.5 * u * (i % 3)) / 2, [x, G + 172 * y + 1.5 + 2.5 * u, 40], 0.3, 1, i);
        }
      }
      // No marks on the floor. The Saint's light leaves its heart for whatever is about to strike, and that is also what can be hurt.
      for (const a of f.attacks) {
        // The next ring gathers around the heart before it flies, and the hole in it is already there.
        if (a.kind === 'litany' && a.open && a.rings!.length > a.n) {
          const since = a.n ? a.rings![a.n - 1].at : 0,
            u = ease((a.t - since) / (a.rings![a.n].at - since));
          for (let i = 0; i < 40; i++) {
            const g = (i / 40) * Math.PI * 2 - Math.PI,
              off = Math.abs(((g - a.open.angle + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
            if (off > a.open.wide)
              m.coal(
                Saint.HEART[0] + Math.cos(g) * (12 + 14 * u),
                G + Saint.HEART[1] + Math.sin(g) * (12 + 14 * u),
                1 + 2.2 * u,
                0,
              );
          }
        }
      }
      for (const o of f.coals) {
        const k = o.t / o.fly,
          e = k * k;
        m.coal(o.x * k, G + Saint.HEART[1] * (1 - e) + 95 * 2.2 * k * (1 - k) + 6 * k, 10, 1 - k, o.x);
      }
      // What his slams shake loose: a splinter of the roof with its own fire streaming up behind it. Before it lets go its crack glows.
      for (const q of f.drops) {
        const y = G + Saint.fallen(q.t) - (q.t < 0 ? 3 * ease(1 + q.t / Saint.RUBBLE.wait) : 0);
        if (q.t < -Saint.RUBBLE.wait) continue;
        for (let i = 0; i < 3; i++)
          F.part(
            [q.x + Math.sin(q.x + i * 2.1) * 4, y + 5 + i * 2, 50],
            2.6 - i * 0.5,
            [q.x + Math.sin(q.x * 3 + i * 1.7) * 3, y - 3 + i, 50],
            1,
            3,
            2,
          );
        m.coal(q.x, y, q.t < 0 ? 4 : 7, 0, 0);
      }
      for (const b of f.bolts) b.ring ? m.coal(b.x, G + b.y, 4, 0) : m.bolt(b.x, G + b.y, b.vx, b.vy, 4);
      for (const q of f.fires) m.fire(q.x, G - 2, 9, 25 * (1 - q.t / Saint.FIRE), q.x);
      for (const w of f.waves)
        if (w.fire)
          for (let i = 0; i < 3; i++)
            m.fire(w.x - w.d * i * 8, G - 2, 10 - i, (38 - i * 9) * Math.min(1, w.t / 0.1 + 0.3), i * 3 + w.d);
        else for (let i = 0; i < 3; i++) m.fire(w.x - w.d * i * 5, G - 2, 7, 26 - i * 6, i * 3 + w.d);
    }
    for (const f of this.fires) m.fire(f.x + ox, G - 2, 9, 25 * (1 - f.t / 0.9), f.x);
    let big = 0,
      danger = -1;
    for (let i = 0; i < m.n; i++)
      if (m.data[i * 8] < 2 && m.data[i * 8 + 3] > big) {
        big = m.data[i * 8 + 3];
        danger = i;
      }
    if (danger >= 0 && l.length + sure.length < 8)
      l.push({
        at: [m.data[danger * 8 + 1], m.data[danger * 8 + 2], 62],
        range: 70 + big * 6,
        color: c(T.fire),
        k: 1.6,
        air: 0.35,
      });
    const busy = !!this.fight?.attacks.some(a => a.kind !== 'spit' && a.kind !== 'alms' && a.kind !== 'litany'),
      j = this.still ? 0 : this.jolt;
    // His own shots are bright enough without lamps: theirs are the first to go.
    const own = l.splice(1, shots);
    own.unshift(
      ...kitLights(this.kit, h).map(([x, y, range, k, air]): Light => ({
        at: [x + ox, G + y, 60],
        range,
        color: c(cy),
        k,
        air,
      })),
    );
    this.loud = quiet;
    const haunted = road ? this.haunt.at(t, this.cam, h.x, h.dir) : null;
    const out: Frame = {
      soft: h.prey.map(([x, y, r]) => [...this.place(x, y), r]),
      marks: m,
      quiet: this.quiet,
      casts,
      ash: 1,
      ...bombLook(this.kit, h, (x, y) => this.place(x, y), this.still),
      ...this.omen.dress(
        this.omen.kind === 'last' ? [h.x + ox, G + h.y + 24 - 17 * ease(this.wait / 0.8)] : heartAt,
        C.fire,
        this.still,
        this.fight?.phase === 2,
      ),
      time: t,
      cam: 0,
      ground: G,
      pieces,
      limbs: this.limbs,
      foes: F,
      sprites: this.taken(h.sprites(t, G, ox)),
      lights: [...sure, ...l, ...own].slice(0, 8),
      colours: C,
      hurt: Math.min(1, Math.max(this.hurt, this.sore)),
      beat,
      focus: [h.x + ox, G + h.y + 24],
      fade: Math.min(
        1,
        Math.max(ease(this.dark), this.dying ? ease((this.wait - (this.fight ? 0.95 : 1.45)) / 0.2) : 0),
      ),
      air: road ? undefined : this.air,
      blaze: this.blaze,
      dim: road
        ? 0.36 *
          Math.min(
            1,
            this.blaze.reduce((a, b) => a + b.k, 0),
          )
        : 0.55 + 0.4 * (this.tearing?.bare ?? 0),
      torn: this.tearing ? { gone: this.tearing.torn, data: this.tearing.data, n: this.tearing.n } : undefined,
      calm: road ? 0 : busy ? 0.2 : 0.6,
      room: road ? 'choir' : 'ossuary',
      open: road ? 1 : 0.35,
      waves: !this.cheats.torn
        ? []
        : this.waves
            .filter(w => w.t >= 0)
            .map(w => {
              const u = w.t / 1.1;
              return {
                x: w.x,
                y: w.y,
                radius: 6 + 330 * w.t,
                push: 8.5 * w.k * (1 - u) ** 1.6 * Math.min(1, w.t / 0.05),
              };
            }),
      shake: [Math.sin(t * 91) * j, Math.cos(t * 73) * j * 0.6],
      ...(haunted
        ? {
            road: { x: this.cam, far: 'choir', near: 'columns', segs: this.segs, n: segs, stir: haunted.stir },
            ghost: haunted.ghost,
          }
        : {}),
    };
    return this.last
      ? this.last.dress(out)
      : this.grasp
        ? this.grasp.dress(out)
        : this.still
          ? out
          : this.omen.turned(out, h.x);
  }
  /** Drawn away into the wall he grows small, and in the last picture he is no longer in the hall. */
  private taken(s: Sprite[]): Sprite[] {
    const q = this.grasp;
    if (!q?.grips) return s;
    if (q.over) {
      this.limbs.n = 0;
      return [];
    }
    const k = q.size,
      x = this.hero.x,
      y = this.ground + this.hero.y + 24,
      d = this.limbs.data;
    for (const o of s) {
      o.x = x + (o.x - x) * k;
      o.y = y + (o.y - y) * k;
      o.scale *= k;
    }
    for (let i = 0; i < this.limbs.n * 12; i += 4) {
      if (i % 12 === 8) continue;
      d[i] = x + (d[i] - x) * k;
      d[i + 1] = y + (d[i + 1] - y) * k;
      d[i + 3] *= k;
    }
    return s;
  }
}

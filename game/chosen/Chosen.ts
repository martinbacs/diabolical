// Act 4, a first look: another world has picked him for its game, and it runs the same short level over and over.
// What it holds him by is the number at the top. Everything he was taught to want makes it larger: coins, kills, the post at the end. Shots at the number take it away again.
// Fixed steps; drawing only reads it. What it looks like is in draw.ts.
import type { World } from '../../engine/core/Stage';
import type { Look } from '../../engine/renderer/settings';
import type { Frame, Sky } from '../../engine/renderer/Renderer';
import { Arsenal, type Field } from '../Arsenal';
import { FAIR, type Cheats } from '../admin/cheats';
import { LEVELS, clamp, ease, harm, touches, type Event, type Level, type Target } from '../combat';
import { Halt } from '../halt';
import { Hero, SHOULDER, type Keys } from '../player/Hero';
import { NUKE } from '../weapons';
import { COINS, END, HALF_WAY, NESTS, POLE, START, STRUNG, T, onGround, pipeAt, solids, type Solid } from './level';
import * as Str from './Strung';
import * as Arm from './Reach';
import { Painter } from './draw';
/** What things are worth. lost: what one rifle shot's worth of harm takes off the number. */
export const WORTH = {
  welcome: 1000,
  coin: 100,
  kill: 200,
  eye: 200,
  brick: 50,
  post: 1000,
  lost: 22,
};
/** The number's own size, and where it hangs: beside the middle of the picture, over the ground. */
export const COUNT = { half: 41, tall: 12, x: 62, y: 148, low: 132 };
/** Its plunge: how long it shakes first, how fast it falls, how long it lies there. */
export const PLUNGE = {
  shake: 0.75,
  fall: 620,
  lies: 1.5,
};
/** The last steps: what is left of the number hangs from its cords and carries him. From the middle of the picture, and the height of its top. */
export const STEPS: [number, number][] = [
    [-96, 32],
    [-44, 66],
    [8, 100],
    [56, 130],
  ],
  WAY_OUT = { x: 92, y: 158 };
export const OUTSIDE = 12.5;
/** The sounds it borrows for now. */
export const SOUND: Record<string, string> = {
  count: 'bone',
  countFlee: 'ropeSwing',
  countBack: 'ropeSwing',
  countShake: 'clench',
  countLand: 'slam',
  countSpit: 'vesselSpit',
  countBreak: 'haloBreak',
  coin: 'select',
  coinLand: 'spark',
  eyeGive: 'eyeOpen',
  brickBreak: 'rubble',
  knock: 'stone',
  stomp: 'youngBite',
  strungPull: 'coil',
  strungFling: 'lashCrack',
  strungLand: 'boneLand',
  reachTell: 'scrabble',
  reachUp: 'handRise',
  reachStrike: 'fingerStab',
  post: 'smear',
  postBind: 'grab',
  lid: 'close',
  lap: 'worldTurn',
  outBreak: 'blastCrack',
  outPull: 'sunPull',
  outFace: 'weight',
  outSees: 'eyeOpen',
  outDark: 'sunOut',
};
export interface Coin {
  x: number;
  y: number;
  vx: number;
  vy: number;
  t: number;
  loose: boolean;
  r: number;
  seed: number;
}
export interface Nail {
  x: number;
  y: number;
  vx: number;
  vy: number;
}
export interface Counter {
  x: number;
  y: number;
  mode: 'hang' | 'hide' | 'shake' | 'fall' | 'lie' | 'rise';
  t: number;
  /** What the picture shows: it runs after the true number. */
  shown: number;
  pain: number;
  bank: number;
  drip: number;
  angry: number;
  spits: number;
  gap: number;
}
export interface Bit {
  x: number;
  y: number;
  vx: number;
  vy: number;
  a: number;
  va: number;
  t: number;
  seed: number;
  kind: number;
}
type Scene = 'play' | 'post' | 'zero' | 'out';
export class Chosen implements World {
  time = 0;
  pointer: [number, number] | null = null;
  onHit: (x: number, y: number, cold?: 1 | 2 | 3 | 4) => void = () => {};
  readonly ground = 42;
  readonly places = ['hide'];
  readonly meshes = {};
  readonly skies: Sky[] = ['chosen'];
  readonly hero = new Hero();
  readonly kit: Arsenal;
  cheats: Cheats = FAIR;
  still = false;
  health: number;
  deaths = 0;
  seconds = 0;
  heard: Event[] = [];
  readonly boss = null;
  cam = 192;
  /** Words for the page to show. */
  line: string | null = null;
  scene: Scene = 'play';
  /** Seconds in this scene. */
  t = 0;
  /** Which time he runs it: 0, 1, 2 and then it stays at 2. */
  run = 0;
  laps = 0;
  /** What it holds him by. */
  score = 0;
  solids: Solid[] = [];
  coins: Coin[] = [];
  strung: Str.Strung[] = [];
  reaches: Arm.Reach[] = [];
  nails: Nail[] = [];
  bits: Bit[] = [];
  counter: Counter = {
    x: 0,
    y: 0,
    mode: 'hang',
    t: 0,
    shown: 0,
    pain: 0,
    bank: 0,
    drip: 0,
    angry: 0,
    spits: 0,
    gap: 1,
  };
  /** Where he died, in this run and the ones before: he gets up there again, on a cord. */
  fallen: number[] = [];
  /** 1 closed, 0 open: the eye the picture is seen through. */
  lid = 1;
  hurt = 0;
  dark = 0;
  jolt = 0;
  wait = 0;
  /** The middle of the picture when the number ran out. */
  last = 0;
  /** How long the level had been falling apart when he left it. */
  gone = 0;
  private half = false;
  private events: Event[] = [];
  private halt = new Halt();
  private born = 0;
  private stream = 2;
  private safe = START;
  private field: Field;
  private target: Target;
  private was = { ground: true, stride: 0, dash: false };
  private roll: number;
  private coming: [number, number][] = [];
  private painter = new Painter();
  private knocked = 9;
  constructor(
    readonly level: Level = 'normal',
    seed = 1,
    from: { run?: number; score?: number; scene?: Scene } = {},
  ) {
    this.roll = seed;
    this.kit = new Arsenal(this.hero, seed);
    this.health = this.max;
    const h = this.hero,
      w = this;
    this.field = {
      hero: h,
      events: this.events,
      floor: (x, y) => this.floor(x, y),
      get drops() {
        return w.scene === 'play';
      },
      get live() {
        return w.scene === 'play';
      },
      blast: (x, y, r, k) => this.blast(x, y, r, k * this.cheats.power),
      nuke: () => {
        this.jolt = 6;
        this.nails = [];
        this.blast(this.cam, 90, 230, NUKE.small * 1.5 * this.cheats.power);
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
    this.run = from.run ?? 0;
    this.score = from.score ?? 0;
    this.begin(true);
    if (from.scene === 'zero') {
      h.x = 400;
      h.y = 0;
      this.cam = 400;
      this.score = 0;
      this.lid = 0;
      this.nothing();
    }
    if (from.scene === 'out') {
      h.x = this.cam + WAY_OUT.x;
      this.last = this.cam;
      this.gone = 5;
      this.scene = 'out';
      this.t = 0;
      this.lid = 0;
    }
  }
  get max() {
    return LEVELS[this.level].lives;
  }
  get dying() {
    return this.hero.state === 'dead';
  }
  get finished() {
    return this.scene === 'out' && this.t > OUTSIDE;
  }
  get ending() {
    return this.scene === 'out';
  }
  get checkpoint() {
    return this.run;
  }
  get ear() {
    return this.cam;
  }
  /** How rotten it is, 0..1. */
  get rot() {
    return [0, 0.5, 1][this.run];
  }
  aim([x, y]: [number, number]): [number, number] {
    return [x + this.cam - this.hero.x, y - this.ground - this.hero.y - SHOULDER];
  }
  place(x: number, y: number): [number, number] {
    return [x - this.cam, this.ground + y];
  }
  private say(kind: string, x = this.hero.x, y = 0, level?: number) {
    this.events.push({ kind, x, y, level });
  }
  private chance() {
    this.roll = (this.roll * 16807 + 11) % 2147483647;
    return this.roll / 2147483647;
  }
  /** The same level again, from the start or from half way. */
  private begin(first = false) {
    const h = this.hero;
    this.scene = 'play';
    this.t = 0;
    this.solids = solids();
    this.coins = COINS.map(([x, y], i) => ({ x, y, vx: 0, vy: 0, t: 0, loose: false, r: 6, seed: i * 0.37 }));
    this.nails = [];
    this.bits = [];
    this.reaches = NESTS.filter(n => n.from <= this.run).map(n => {
      const p = pipeAt(n.pipe);
      return Arm.reach(p.x, p.top, n.from);
    });
    const at = this.half ? HALF_WAY : START;
    this.coming = STRUNG.filter(([c, r]) => r <= this.run && c * T > at + 120);
    this.strung = this.fallen.filter(x => Math.abs(x - at) > 70).map(x => Str.strung(this.born++, x, true));
    this.stream = 3;
    const c = this.counter;
    Object.assign(c, {
      mode: 'hang',
      t: 0,
      pain: 0,
      bank: 0,
      drip: 0,
      angry: 0,
      spits: 0,
      gap: 1.2,
      shown: this.score,
    });
    h.bounds = null;
    h.floor = (x, y) => this.floor(x, y);
    h.shots = [];
    h.rise(at, first ? T : 90);
    h.safe = first ? 0 : 1;
    h.grounded = first;
    h.dir = 1;
    this.safe = at;
    this.cam = at + 90;
    c.x = this.cam + COUNT.x;
    c.y = this.high;
    this.lid = this.half ? 1 : 0.9;
    this.dark = 0;
    this.wait = 0;
    this.kit.clear();
  }
  /** Seconds since it all came apart, -1 before. */
  get apart() {
    return this.scene === 'zero' ? this.t : this.scene === 'out' ? this.gone + this.t : -1;
  }
  private get high() {
    return this.run > 1 ? COUNT.low : COUNT.y;
  }
  /** Highest top at or under a height. Solid things answer with their own top from a little below it, so nobody drops through them. */
  floor(x: number, y: number): number {
    if (this.scene === 'zero') {
      let top = 0;
      if (this.t > 2)
        STEPS.forEach(([sx, sy], i) => {
          const Y = this.step_(i);
          if (Math.abs(x - this.last - sx) < 17 && Y <= y + 8 && Y > top) top = Y;
          void sy;
        });
      return top;
    }
    let top = onGround(x) && y > -12 ? 0 : -Infinity;
    for (const s of this.solids) if (x >= s.x0 - 1 && x <= s.x1 + 1 && s.y1 <= y + 8 && s.y1 > top) top = s.y1;
    return top;
  }
  /** Where the top of a hanging step is now. */
  step_(i: number) {
    const k = ease((this.apart - 1.5 - i * 0.22) / 0.9);
    return STEPS[i][1] + 190 * (1 - k) + (k < 1 ? 0 : 1.2 * Math.sin(this.time * 1.7 + i * 2));
  }
  /** How high what stands on the ground is, for those who are carried over it. */
  private stands = (x: number) => {
    let top = 0;
    for (const s of this.solids)
      if (s.kind === 'pipe' || s.kind === 'stone') if (x > s.x0 - 3 && x < s.x1 + 3 && s.y1 > top) top = s.y1;
    return top;
  };
  private gain(n: number) {
    this.score = Math.min(99990, this.score + n);
  }
  private blow(from: number, what = 'Something') {
    if (this.scene !== 'play' || !this.hero.hit(from, this.cheats.immune)) return false;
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
      this.wait = 0;
      this.deaths++;
      this.say('death', this.hero.x, this.hero.y + 16);
      if (onGround(this.hero.x)) this.fallen = [...this.fallen, this.hero.x].slice(-3);
    }
  }
  private burst(x: number, y: number, n: number, kind: number, power = 90) {
    for (let i = 0; i < n && this.bits.length < 60; i++) {
      const a = this.chance() * 6.28,
        v = power * (0.35 + this.chance());
      this.bits.push({
        x: x + 5 * Math.cos(a),
        y: y + 5 * Math.sin(a),
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v + 70,
        a,
        va: (this.chance() - 0.5) * 12,
        t: 0,
        seed: this.chance(),
        kind,
      });
    }
  }
  private blast(x: number, y: number, r: number, k: number) {
    for (const s of this.strung) if (s.mode !== 'free' && Math.hypot(s.x - x, s.y + 20 - y) < r + 10) this.cut(s, k);
    for (const q of this.reaches) if (Arm.out(q) > 0.3 && Math.hypot(q.x - x, q.top + 40 - y) < r + 20) this.maul(q, k);
    for (const s of this.solids)
      if (s.kind === 'brick' && Math.hypot((s.x0 + s.x1) / 2 - x, (s.y0 + s.y1) / 2 - y) < r) this.chip(s, k);
    const c = this.counter;
    if (c.mode !== 'hide' && Math.hypot(c.x - x, c.y - y) < r + 20) this.take(k, c.x, c.y);
  }
  private cut(s: Str.Strung, k: number) {
    if (s.mode === 'free') return;
    s.pain = 1;
    if ((s.hp -= k) > 0) return;
    s.mode = 'free';
    s.t = 0;
    this.say('enemyDie', s.x, s.y + 20);
    this.gain(WORTH.kill);
  }
  private maul(q: Arm.Reach, k: number) {
    if (q.mode === 'torn' || q.mode === 'in') return;
    q.pain = 1;
    if ((q.hp -= k) > 0) return;
    q.mode = 'torn';
    q.t = 0;
    this.say('enemyDie', q.x, q.top + 30);
    this.burst(q.x, q.top + 24, 7, 1);
    this.gain(WORTH.kill);
  }
  private chip(s: Solid, k: number) {
    s.struck = 0;
    if (s.kind !== 'brick' || (s.hp -= k) > 0) return;
    this.solids = this.solids.filter(q => q !== s);
    this.burst((s.x0 + s.x1) / 2, (s.y0 + s.y1) / 2, 7, 0);
    this.say('brickBreak', s.x0 + 12, s.y0 + 12);
    this.gain(WORTH.brick);
  }
  /** An eye block is struck: it opens, and gives him what it thinks he wants. */
  private wake(s: Solid) {
    s.struck = 0;
    if (s.spent) return;
    s.spent = true;
    this.say('eyeGive', s.x0 + 12, s.y1);
    this.toss(s.x0 + 12, s.y1 + 8, 0, 190);
    this.toss(s.x0 + 12, s.y1 + 8, 40, 170);
  }
  private toss(x: number, y: number, vx: number, vy: number) {
    if (this.coins.length < 70) this.coins.push({ x, y, vx, vy, t: 0, loose: true, r: 6, seed: this.chance() });
  }
  /** Shots at the number. */
  private take(k: number, x: number, y: number) {
    const c = this.counter;
    if (this.scene !== 'play' || c.mode === 'hide') return;
    c.pain = 1;
    c.angry = 1.2;
    const n = Math.round((k * WORTH.lost) / 10) * 10 * (c.mode === 'lie' ? 2 : 1),
      least = this.run < 2 ? 100 : 0,
      before = this.score;
    this.score = Math.max(Math.min(least, before), before - n);
    const lost = before - this.score;
    c.bank += lost;
    c.drip += lost;
    this.say('count', x, y);
    // What it loses falls, and falls back to him if he lets it.
    while (c.drip >= 200) {
      c.drip -= 200;
      this.toss(x + (this.chance() - 0.5) * 26, c.y - 10, (this.chance() - 0.5) * 110, 40 + 40 * this.chance());
    }
    if (this.score <= 0) {
      this.nothing();
      return;
    }
    if (this.run < 2 && c.mode === 'hang' && (c.bank > [700, 1600][this.run] || this.score <= least)) {
      c.mode = 'hide';
      c.t = 0;
      c.bank = 0;
      this.say('countFlee', c.x, c.y);
    }
  }
  /** There is nothing left to hold him by. */
  private nothing() {
    const h = this.hero;
    this.scene = 'zero';
    this.t = 0;
    this.last = this.cam;
    this.counter.shown = 0;
    this.halt.hold(this.still ? 0 : 22);
    this.jolt = 12;
    this.nails = [];
    this.coins = [];
    for (const s of this.strung) {
      s.mode = 'free';
      s.t = -this.chance() * 0.5;
    }
    for (const q of this.reaches) {
      q.mode = 'torn';
      q.t = 0;
    }
    this.burst(this.counter.x, this.counter.y, 24, 2, 150);
    this.say('countBreak', this.counter.x, this.counter.y);
    this.line = 'It has nothing left to hold you by';
    /* Nothing can hurt him any more, so he doesn't flicker either. */ h.safe = 0;
  }
  step(dt: number, keys: Keys, half: number) {
    const go = this.halt.pass(keys);
    if (!go) return;
    keys = go;
    this.events.length = 0;
    this.time += dt;
    this.t += dt;
    if (this.scene === 'play') this.seconds += dt;
    const h = this.hero;
    this.hurt = Math.max(0, this.hurt - dt * 3);
    this.jolt *= 1 - 7 * dt;
    this.knocked += dt;
    if (this.cheats.breath) h.stamina = 1;
    if (this.scene === 'out') {
      const beat = (t: number, kind: string) => {
        if (this.t >= t && this.t - dt < t) this.say(kind, 0);
      };
      beat(0.1, 'outPull');
      beat(4.9, 'outFace');
      beat(8.3, 'outSees');
      beat(10.1, 'outDark');
      this.heard.push(...this.events);
      return;
    }
    /* The first thing there is to see is him, and the block under his feet. */ if (this.scene === 'play')
      this.lid = this.t < 0.6 && !this.half ? 0.9 : Math.max(0, this.lid - dt * 0.9);
    const before = h.y,
      tied = this.scene === 'post';
    this.walls(h);
    h.prey = this.soft().map(s => [s[0], s[1]]);
    h.update(dt, tied ? {} : keys, half, this.time);
    this.ceiling(h, before);
    if (tied) {
      h.vx = 0;
      h.x += (POLE - 7 - h.x) * Math.min(1, dt * 8);
      h.safe = 0;
    }
    this.follow(dt);
    for (const s of this.solids) {
      s.struck += dt;
      if (s.kind === 'eye')
        s.open += ((s.spent ? 1 : Math.abs(s.x0 + 12 - h.x) < 70 ? 0.55 : 0.08) - s.open) * Math.min(1, dt * 6);
    }
    for (const b of this.bits) {
      b.t += dt;
      b.vy -= 520 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.a += b.va * dt;
      if (b.y < 3 && b.vy < 0 && onGround(b.x)) {
        b.vy *= -0.32;
        b.vx *= 0.6;
        b.va *= 0.5;
        b.y = 3;
      }
    }
    this.bits = this.bits.filter(b => b.t < 1.6 && b.y > -60);
    this.shots();
    this.foes(dt);
    this.money(dt);
    this.number(dt);
    this.pins(dt);
    const w = this.was;
    this.kit.step(dt, keys, this.field);
    if (h.clawed)
      this.say({ throw: 'clawThrow', bite: 'clawBite', miss: 'clawMiss', leave: 'clawLeave' }[h.clawed], h.x, h.y + 24);
    if (w.ground && !h.grounded && h.vy > 200) this.say('jump', h.x, h.y);
    if (!w.ground && h.grounded) this.say('land', h.x, h.y);
    if (h.grounded && Math.abs(h.vx) > 40 && (w.stride += Math.abs(h.vx) * dt) > 25) {
      w.stride = 0;
      this.say('step', h.x, h.y);
    }
    if (h.state === 'dash' && !w.dash) this.say('dash', h.x, h.y);
    w.ground = h.grounded;
    w.dash = h.state === 'dash';
    if (this.scene === 'play') {
      if (h.grounded && onGround(h.x) && h.y < 2) this.safe = h.x;
      if (h.x > HALF_WAY) this.half = true;
      if (h.y < -75 && !this.dying) {
        h.safe = 0;
        if (this.knocked > 1.8) this.lose('Fell into a pit');
        if (this.health > 0) {
          h.rise(this.safe - Math.sign(h.vx || 1) * 14, 30);
          h.grounded = false;
        }
      }
      if (this.dying) {
        this.wait += dt;
        this.lid = ease((this.wait - 0.75) / 0.7);
        if (this.wait > 1.6) {
          this.health = this.max;
          this.kit.lose();
          this.say('respawn');
          this.begin();
        }
      } else if (h.x > POLE - 9) {
        this.scene = 'post';
        this.t = 0;
        h.shots = [];
        this.nails = [];
        this.say('post', POLE);
      }
    } else if (this.scene === 'post') {
      if (this.t > 0.5 && this.t - dt <= 0.5) this.say('postBind', POLE);
      for (let i = 0; i < 10; i++) {
        const at = 0.8 + i * 0.09;
        if (this.t >= at && this.t - dt < at) {
          this.gain(WORTH.post / 10);
          this.say('coin', POLE, 60);
        }
      }
      if (this.t > 1.75 && this.t - dt <= 1.75) this.say('lid', POLE);
      this.lid = ease((this.t - 1.7) / 0.8);
      if (this.t > 2.9) {
        this.half = false;
        this.run = Math.min(2, this.run + 1);
        this.laps++;
        this.health = this.max;
        this.begin(true);
        this.line = this.laps === 1 ? 'Again' : 'Again. Again';
        this.say('lap');
      }
    } else if (
      this.t > 2.6 &&
      h.y > WAY_OUT.y - 30 &&
      Math.hypot(h.x - this.last - WAY_OUT.x, h.y + 20 - WAY_OUT.y) < 40
    ) {
      this.gone = this.t;
      this.scene = 'out';
      this.t = 0;
      h.shots = [];
      this.cam = this.last;
      this.say('outBreak');
    }
    for (const e of this.events) this.react(e);
    this.heard.push(...this.events);
    if (this.heard.length > 200) this.heard.splice(0, 100);
  }
  /** The sides of what is solid. */
  private walls(h: Hero) {
    let lo = 14,
      hi = END - 20;
    if (this.scene === 'zero') {
      h.bounds = [this.last - 172, this.last + 172];
      return;
    }
    const foot = h.y + 5,
      head = h.y + (h.prone || h.state === 'slide' ? 14 : 36);
    for (const s of this.solids)
      if (s.y1 > foot + 4 && s.y0 < head) {
        const mid = (s.x0 + s.x1) / 2;
        if (h.x < mid) hi = Math.min(hi, s.x0 - 6);
        else lo = Math.max(lo, s.x1 + 6);
      }
    h.bounds = lo < hi ? [lo, hi] : [h.x, h.x];
  }
  /** He strikes his head, and whatever he struck answers. */
  private ceiling(h: Hero, before: number) {
    if (this.scene !== 'play' || h.y <= before) return;
    const tall = 38;
    let hit: Solid | null = null;
    for (const s of this.solids)
      if (
        h.x > s.x0 - 5 &&
        h.x < s.x1 + 5 &&
        before + tall <= s.y0 + 1 &&
        h.y + tall > s.y0 &&
        (!hit || Math.abs(h.x - (s.x0 + s.x1) / 2) < Math.abs(h.x - (hit.x0 + hit.x1) / 2))
      )
        hit = s;
    if (!hit) return;
    h.y = hit.y0 - tall;
    h.vy = Math.min(h.vy, -40);
    this.say('knock', hit.x0 + 12, hit.y0);
    for (const s of this.strung) if (Math.abs(s.x - (hit.x0 + 12)) < 16 && Math.abs(s.y - hit.y1) < 8) this.cut(s, 99);
    if (hit.kind === 'eye') this.wake(hit);
    else this.chip(hit, 7);
  }
  private follow(dt: number) {
    const h = this.hero,
      goal = this.scene === 'zero' ? this.last : clamp(h.x + h.dir * 22 + 14, 192, END - 192);
    this.cam += (goal - this.cam) * Math.min(1, dt * 3.4);
  }
  /** Everything a shot can hurt now: x, y, radius. */
  soft(): [number, number, number][] {
    if (this.scene !== 'play') return [];
    const c = this.counter,
      near = (x: number) => Math.abs(x - this.cam) < 215;
    return [
      ...(c.mode === 'hide' || c.y > 168
        ? []
        : ([
            [c.x - 24, c.y, 15],
            [c.x, c.y, 15],
            [c.x + 24, c.y, 15],
          ] as [number, number, number][])),
      ...this.strung.filter(s => s.mode !== 'free' && near(s.x)).map(Str.middle),
      ...this.reaches
        .filter(r => near(r.x) && r.mode !== 'torn' && Arm.out(r) > 0.25)
        .map(r => {
          const p = Arm.spine(r, this.time),
            [x, y] = p[p.length - 1];
          return [x, y, 12] as [number, number, number];
        }),
    ];
  }
  private shots() {
    const c = this.counter,
      P = this.cheats.power;
    for (const s of this.hero.shots) {
      if (s.dead) continue;
      const w = s.wide ?? 1,
        k = harm(s, { power: P }),
        hit = (x: number, y: number, cold: number) => {
          if (!s.gun?.life || s.gun.id === 'seeker') s.dead = true;
          this.events.push({ kind: 'hit', x, y, vx: s.vx, vy: s.vy, level: cold });
        };
      if (
        this.scene === 'play' &&
        c.mode !== 'hide' &&
        Math.abs(s.x - c.x) < COUNT.half + w &&
        Math.abs(s.y - c.y) < COUNT.tall + w
      ) {
        hit(s.x, s.y, 1);
        this.take(k, s.x, s.y);
        if (this.scene !== 'play') return;
        continue;
      }
      const foe = this.strung.find(
        q =>
          q.mode !== 'free' &&
          Math.abs(s.x - q.x) < 8 + w &&
          s.y > q.y - 2 &&
          s.y < q.y + (q.mode === 'heap' ? 18 : 40) + w,
      );
      if (foe) {
        hit(s.x, s.y, 1);
        this.cut(foe, k);
        continue;
      }
      const arm = this.reaches.find(
        q =>
          Arm.out(q) > 0.2 &&
          q.mode !== 'torn' &&
          Arm.spine(q, this.time).some(([x, y]) => Math.hypot(s.x - x, s.y - y) < 8 + w),
      );
      if (arm) {
        hit(s.x, s.y, 1);
        this.maul(arm, k);
        continue;
      }
      if (this.scene !== 'play') continue;
      const wall = this.solids.find(q => s.x > q.x0 && s.x < q.x1 && s.y > q.y0 && s.y < q.y1);
      if (wall) {
        s.dead = true;
        this.onHit(s.x - this.cam, this.ground + s.y, 1);
        if (wall.kind === 'eye') {
          if (!wall.spent) this.wake(wall);
        } else this.chip(wall, k);
      }
    }
  }
  private foes(dt: number) {
    const h = this.hero,
      T_ = this.target,
      learnt = this.run > 0,
      on = (x: number) => Math.abs(x - this.cam) < 225;
    if (this.scene === 'play') {
      this.coming = this.coming.filter(([c]) => {
        if (c * T > this.cam + 218) return true;
        this.strung.push(Str.strung(this.born++, c * T));
        return false;
      });
      // The last time it never stops sending them.
      if (this.run > 1 && !this.dying && (this.stream -= dt) <= 0) {
        this.stream = 3.4;
        if (this.strung.filter(s => s.mode !== 'free' && on(s.x)).length < 3)
          this.strung.push(Str.strung(this.born++, this.cam + 216));
      }
    }
    for (const s of this.strung) {
      if (!on(s.x) && s.x > this.cam) continue;
      Str.live(
        s,
        dt,
        h,
        this.stands,
        learnt &&
          !this.dying &&
          this.scene === 'play' &&
          !this.strung.some(q => q !== s && (q.mode === 'pull' || q.mode === 'fling')),
        k => this.say(k, s.x, s.y),
      );
      if (this.scene !== 'play' || s.mode === 'free' || this.dying) continue;
      if (
        h.vy < -30 &&
        !h.grounded &&
        Math.abs(h.x - s.x) < 15 &&
        h.y > s.y + (s.mode === 'heap' ? 6 : 22) &&
        h.y < s.y + (s.mode === 'heap' ? 24 : 46) &&
        h.state !== 'hurt'
      ) {
        h.bounce(h.sight && 235);
        this.say('stomp', s.x, s.y + 30);
        this.cut(s, 99);
        h.safe = Math.max(h.safe, 0.15);
        this.halt.hold(3);
        continue;
      }
      for (const [x, y, r] of Str.touch(s))
        if (touches(T_, x, y, r)) {
          T_.blow(x, s.mode === 'fling' ? 'A thrown puppet' : 'A strung one');
          break;
        }
    }
    this.strung = this.strung.filter(s => !s.gone && s.x > this.cam - 330);
    for (const r of this.reaches) {
      if (this.scene === 'zero') {
        r.t = Math.min(r.t, 1);
        continue;
      }
      Arm.live(r, dt, h, learnt, k => this.say(k, r.x, r.top));
      if (this.dying || Arm.out(r) < 0.35) continue;
      for (const [x, y] of Arm.spine(r, this.time).slice(1))
        if (touches(T_, x, y, 5)) {
          T_.blow(x, 'The arm in the pipe');
          break;
        }
    }
  }
  private money(dt: number) {
    const h = this.hero;
    if (this.scene !== 'play') return;
    for (const c of this.coins) {
      c.t += dt;
      if (c.loose) {
        c.vy = Math.max(-230, c.vy - 420 * dt);
        /* They have learnt to come to him. */ if (this.run > 1 && c.t > 1) c.vx += Math.sign(h.x - c.x) * 90 * dt;
        c.vx = clamp(c.vx, -60, 60);
        c.x += c.vx * dt;
        const f = this.floor(c.x, c.y);
        c.y += c.vy * dt;
        if (c.vy < 0 && c.y < f + 6) {
          c.y = f + 6;
          if (c.vy < -60) this.say('coinLand', c.x, c.y);
          c.vy *= -0.42;
          if (c.vy < 20) c.vy = 0;
          if (this.run < 2) c.vx *= 0.7;
        }
      }
    }
    this.coins = this.coins.filter(c => {
      if (!this.dying && (!c.loose || c.t > 0.28) && touches(this.target, c.x, c.y, c.r + 2)) {
        this.gain(WORTH.coin);
        this.say('coin', c.x, c.y);
        return false;
      }
      return c.y > -60 && (!c.loose || c.t < 6.5);
    });
  }
  /** The number: it follows him along the top, hides, spits, and the last time it comes down. */
  private number(dt: number) {
    const c = this.counter,
      h = this.hero;
    c.t += dt;
    c.pain = Math.max(0, c.pain - dt * 6);
    c.angry = Math.max(0, c.angry - dt);
    c.shown += (this.score - c.shown) * Math.min(1, dt * 9);
    if (Math.abs(c.shown - this.score) < 6) c.shown = this.score;
    const home = this.cam + COUNT.x + (this.run > 1 ? clamp(h.x - this.cam, -110, 50) * 0.6 : 0),
      go = (m: Counter['mode']) => {
        c.mode = m;
        c.t = 0;
      };
    if (this.laps === 0 && this.scene === 'play' && this.deaths === 0)
      for (let i = 0; i < 10; i++) {
        const at = 0.9 + i * 0.08;
        if (this.t >= at && this.t - dt < at) {
          this.gain(WORTH.welcome / 10);
          this.say('coin', c.x, c.y, 0.6);
        }
      }
    if (this.scene !== 'play') {
      if (this.scene === 'post') c.x += (home - c.x) * Math.min(1, dt * 3);
      return;
    }
    if (c.mode === 'hang') {
      c.x += (home - c.x) * Math.min(1, dt * (this.run > 1 ? 2.2 : 3.4));
      c.y += (this.high + 2 * Math.sin(this.time * 1.3) - c.y) * Math.min(1, dt * 5);
      if (this.dying || !this.run) return;
      if (c.angry > 0 || (this.run > 1 && this.t > 4)) {
        if ((c.gap -= dt) <= 0) {
          c.gap = this.run > 1 ? 1.5 : 1.7;
          if (this.run > 1 && c.spits >= 2) {
            c.spits = 0;
            go('shake');
            this.say('countShake', c.x, c.y);
            return;
          }
          c.spits++;
          this.spit(this.run > 1 ? 5 : 3);
        }
      } else c.gap = Math.max(c.gap, 0.5);
    } else if (c.mode === 'hide') {
      c.y += (250 - c.y) * Math.min(1, dt * 6);
      if (c.t > (this.score <= 100 ? 1e9 : this.run ? 4 : 5.5)) {
        go('hang');
        c.x = home;
        this.say('countBack', c.x, c.y);
      }
    } else if (c.mode === 'shake') {
      const k = c.t / PLUNGE.shake;
      if (k < 0.6) c.x += (h.x - c.x) * Math.min(1, dt * 7);
      c.y += (this.high + 12 * ease(k) - c.y) * Math.min(1, dt * 9);
      if (k >= 1) go('fall');
    } else if (c.mode === 'fall') {
      c.y -= PLUNGE.fall * dt;
      for (const s of [...this.solids])
        if (s.kind === 'brick' && s.x1 > c.x - COUNT.half && s.x0 < c.x + COUNT.half && s.y1 > c.y - COUNT.tall)
          this.chip(s, 99);
      let under = onGround(c.x) ? 0 : -14;
      for (const s of this.solids)
        if (s.x1 > c.x - COUNT.half + 6 && s.x0 < c.x + COUNT.half - 6 && s.y1 > under) under = s.y1;
      if (!this.dying) {
        const [x, y, a, b] = h.box;
        if (Math.abs(x - c.x) < COUNT.half + a - 2 && y - b < c.y + COUNT.tall && y + b > c.y - COUNT.tall)
          this.blow(c.x, 'The number comes down');
      }
      if (c.y <= under + COUNT.tall + 1) {
        c.y = under + COUNT.tall + 1;
        go('lie');
        this.jolt = 8;
        this.halt.hold(4);
        this.say('countLand', c.x, c.y);
        this.burst(c.x - 34, c.y - 8, 3, 0, 70);
        this.burst(c.x + 34, c.y - 8, 3, 0, 70);
      }
    } else if (c.mode === 'lie') {
      if (c.t > PLUNGE.lies) {
        go('rise');
        this.say('countBack', c.x, c.y);
      }
    } else {
      c.y += (this.high - c.y) * Math.min(1, dt * 3.5);
      if (c.t > 1) {
        go('hang');
        c.gap = 1.6;
      }
    }
  }
  private spit(n: number) {
    const c = this.counter,
      h = this.hero,
      a = Math.atan2(h.y + 16 - c.y + 8, h.x - c.x),
      v = this.run > 1 ? 132 : 118;
    for (let i = 0; i < n; i++) {
      const b = a + (i - (n - 1) / 2) * 0.24;
      this.nails.push({ x: c.x, y: c.y - 10, vx: Math.cos(b) * v, vy: Math.sin(b) * v });
    }
    this.say('countSpit', c.x, c.y);
  }
  private pins(dt: number) {
    this.nails = this.nails.filter(q => {
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      if (!this.dying && touches(this.target, q.x, q.y, 2.6)) {
        this.target.blow(q.x, 'A nail');
        return false;
      }
      if ((q.y < 1 && onGround(q.x)) || this.solids.some(s => q.x > s.x0 && q.x < s.x1 && q.y > s.y0 && q.y < s.y1)) {
        this.onHit(q.x - this.cam, this.ground + q.y, 4);
        return false;
      }
      return Math.abs(q.x - this.cam) < 230 && q.y > -50 && q.y < 200;
    });
  }
  private react(e: Event) {
    const X = e.x - this.cam,
      Y = this.ground + e.y;
    if (e.kind === 'hit') this.onHit(X, Y, 1);
    if (e.kind === 'enemyDie' || e.kind === 'hurt') this.onHit(X, Y, 4);
    if (e.kind === 'strungLand') {
      this.onHit(X, Y + 2, 4);
      this.jolt = Math.max(this.jolt, 1.5);
    }
    if (e.kind === 'rocketBoom') this.jolt = Math.max(this.jolt, this.kit.thud);
    if (e.kind === 'knock') this.jolt = Math.max(this.jolt, 1.2);
  }
  frame(look: Look, half: number): Frame {
    return this.painter.frame(this, look, half);
  }
}

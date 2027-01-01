// The rules of the third zone's first rooms: nothing is settled until it is looked at. No drawing, no clock; chance comes from a seed.
import { LEVELS, clamp, ease, harm, touches, type Event, type Level, type Target } from '../combat';
import { CHECKPOINTS, CHOIR, HALL, LOOK, SEA, SLABS, SOLID, STRIPE, WALLS, WATCH } from './shape';
import * as Last from './Watcher';
import { blades, chest, type Pose, type State } from './undecided';
import { pose as clock, step as tick, wake, weight, type Vigil } from './Vigil';
import { nuked } from '../weapons';
import { PACT, heart, pose as pair, step as bind, wed, type Vow } from './Vow';
import { core, deep, open, step as stir, wound, type Many } from './Many';
const { max, min, abs, hypot, sign, cos, PI, floor, exp } = Math;
/** Something that is only real while it is watched. solid 0..1; keep: seconds until it starts to forget itself. */
export interface Thing {
  solid: number;
  keep: number;
}
/** What the look rests on: a point on the road's plane. */
export type Gaze = [number, number] | null;
/** One of the places it might be in. p: how likely. high: it hangs above him there. seen: how long it has been looked at. */
export interface Spot {
  x: number;
  y: number;
  p: number;
  high: boolean;
  seen: number;
}
/** The Undecided: in three places at once, and none of them can hurt or be hurt. Looked at, it is in one. */
export interface Stray {
  id: number;
  state: State;
  t: number;
  spots: Spot[];
  x: number;
  y: number;
  vx: number;
  vy: number;
  dir: number;
  hp: number;
  pain: number;
  solid: number;
  unseen: number;
  aim: [number, number];
  high: boolean;
  gone?: boolean;
}
export const HP = 9,
  WAKE = 0.35,
  WIND = 0.6,
  LEAP = 0.46,
  OPEN = 1.15,
  HOLD = 1.35,
  FADE = 0.55,
  SETTLE = 0.12,
  G = 760,
  SHINE = [0.6, 0.25, 0.15];
/** The Choir: one fire through two openings. Unwatched, it goes through both, and lands in stripes. Watched at an opening, it has to choose, and lands under the two of them. */
export interface Choir {
  t: number;
  hp: number;
  full: number;
  volley: number;
  /** 0 waves, 1 it had to choose */
  told: number;
  shift: number;
  way: number;
  on: boolean;
  pain: number;
  over: number;
}
export const SONG = { rest: 1.5, call: 1.1, fly: 0.55, burn: 2.7, reach: 205, lump: 25, deep: 0.45 };
/** Where in its song it is: how open its throat is, and how much fire stands on the ground. */
export function song(c: Choir, warn = 1): { open: number; burn: number; fly: number } {
  const a = SONG.rest,
    b = a + SONG.call * warn,
    d = b + SONG.fly,
    e = d + SONG.burn,
    t = c.t;
  return c.over > 0
    ? { open: 1, burn: 0, fly: 0 }
    : {
        open: ease((t - a) / 0.3) * (1 - ease((t - e) / 0.3)),
        fly: clamp((t - b) / SONG.fly, 0, 1) * (t < e ? 1 : 0),
        burn: t < d ? 0 : t < e ? 1 : 1 - ease((t - e) / 0.25),
      };
}
/** How bright the stripes are at x: the sum of two waves, as behind two slits. */
export const stripes = (c: Choir, x: number) => {
  const d = x - CHOIR.x;
  return cos((PI * (d - c.shift)) / STRIPE) ** 2 * exp(-((d / 190) ** 4));
};
export const lumps = (x: number) =>
  max(0, 1 - (min(abs(x - CHOIR.x - CHOIR.gate), abs(x - CHOIR.x + CHOIR.gate)) / (SONG.lump * 1.5)) ** 2);
/** Fire on the ground at x, 0..1. Over SONG.deep it burns. */
export const fire = (c: Choir, x: number) =>
  abs(x - CHOIR.x) > SONG.reach ? 0 : stripes(c, x) * (1 - c.told) + lumps(x) * c.told;

export class Room {
  slabs: Thing[] = SLABS.map(() => ({ solid: 0, keep: 0 }));
  walls: Thing[] = WALLS.map(() => ({ solid: 1, keep: 0.8 }));
  strays: Stray[] = [];
  vigils: Vigil[] = [];
  vow: Vow | null = null;
  many: Many;
  choir: Choir = { t: 0, hp: 60, full: 60, volley: 0, told: 0, shift: 0, way: 1, on: false, pain: 0, over: 0 };
  /** What the hall does now, and how far it is. */
  hall: { wave: number; t: number; on: boolean; done: boolean } = {
    wave: 0,
    t: 0,
    on: false,
    done: false,
  };
  /** The hall's floor, when it forgets itself: which part, and since when. */
  rift: {
    a: number;
    b: number;
    t: number;
    thing: Thing;
  } | null = null;
  events: Event[] = [];
  /** How often he has made something real. The eyes along the road count. */
  looks = 0;
  /** How firmly he looks at something that can become real, 0..1. */
  held = 0;
  done = false;
  private met = [false, false];
  private ids = 0;
  private s: number;
  constructor(
    readonly level: Level,
    seed = 1,
  ) {
    this.s = seed >>> 0 || 1;
    this.many = deep(level);
    this.choir.hp = this.choir.full = { normal: 60, hard: 75, nightmare: 90 }[level];
  }
  /** 0..1, from the seed. */
  private chance() {
    let t = (this.s = (this.s + 0x6d2b79f5) | 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  private say(kind: string, x: number, y = 0) {
    this.events.push({ kind, x, y });
  }
  /** Starts at a checkpoint: what lies behind it is done. */
  skip(n: number) {
    this.met = [n > 0, n > 1];
    this.hall.done = n > 2;
    if (CHECKPOINTS[n] > SEA.b) this.many.over = 99;
    if (CHECKPOINTS[n] > CHOIR.b) {
      this.choir.on = true;
      this.choir.over = 9;
    }
  }
  /** The one who has been looking all along, once he stands in its hall. */
  watcher: Last.Fight | null = null;
  /** For admin mode: straight into one of its phases. */
  rouse(phase: number) {
    this.watcher = Last.begin(this.level, phase);
  }
  /** Between which points he is held. */
  get bounds(): [number, number] {
    return this.hall.on
      ? [HALL.a + 12, HALL.b - 12]
      : this.many.on && this.many.over < 2.6
        ? [SEA.a + 12, SEA.b - 12]
        : this.choir.on && !this.choir.over
          ? [CHOIR.a + 12, CHOIR.b - 12]
          : [this.watcher ? WATCH.x - WATCH.half + 8 : -380, WATCH.x + WATCH.half - 8];
  }
  floorAt(x: number, y = 0): number {
    if (x > WATCH.x - WATCH.half) return this.watcher ? Last.floorAt(this.watcher, x) : 0;
    const r = this.rift;
    if (r && r.t > 1.1 && x > r.a && x < r.b && r.thing.solid < 0.5) return -Infinity;
    for (const [a, b] of SOLID) if (x >= a && x <= b) return 0;
    for (let i = 0; i < SLABS.length; i++) {
      const [m, w, h] = SLABS[i];
      if (abs(x - m) <= w && this.slabs[i].solid >= 0.5 && y >= h - 7) return h;
    }
    return -Infinity;
  }
  /** The nearest firm ground behind him, for after a fall. */
  firm(x: number) {
    if (this.watcher) return Last.firm(this.watcher);
    let best = -60,
      d = 1e9;
    for (const [a, b] of SOLID)
      for (const p of [a + 26, b - 26]) {
        const u = p > x ? (p - x) * 2.5 : x - p;
        if (u < d) {
          d = u;
          best = p;
        }
      }
    const r = this.rift;
    if (r && x > r.a - 5 && x < r.b + 5) best = x - r.a < r.b - x ? r.a - 26 : r.b + 26;
    return best;
  }
  private watch(q: Thing, seen: boolean, dt: number, x: number, y: number) {
    const was = q.solid >= 0.5;
    if (seen) {
      q.solid = min(1, q.solid + dt / SETTLE);
      q.keep = HOLD;
      this.held = max(this.held, 1);
    } else if ((q.keep -= dt) < 0) q.solid = max(0, q.solid - dt / FADE);
    const now = q.solid >= 0.5;
    if (now && !was) {
      this.say('solid', x, y);
      this.looks++;
    }
    if (was && !now) this.say('smear', x, y);
  }
  add(x: number, near: number): Stray {
    const k = this.chance() < 0.5 ? [0, 1, 2] : this.chance() < 0.5 ? [1, 2, 0] : [2, 0, 1],
      at = [
        [x, 0, false],
        [x + (x > near ? 74 : -74), 0, false],
        [x - (x > near ? 40 : -40), 112, true],
      ] as const,
      f: Stray = {
        id: this.ids++,
        state: 'ghost',
        t: 0,
        spots: at.map(([sx, y, high], i) => ({ x: sx, y, high, p: SHINE[k[i]], seen: 0 })),
        x,
        y: 0,
        vx: 0,
        vy: 0,
        dir: x > near ? -1 : 1,
        hp: HP,
        pain: 0,
        solid: 0,
        unseen: 0,
        aim: [near, 0],
        high: false,
      };
    this.strays.push(f);
    this.say('enemyWake', x, 20);
    return f;
  }
  private real(f: Stray, s: Spot, h: Target) {
    f.state = 'wake';
    f.t = 0;
    f.x = s.x;
    f.y = s.y;
    f.vx = f.vy = 0;
    f.high = s.high;
    f.spots = [];
    f.solid = 0.3;
    f.unseen = 0;
    f.dir = sign(h.x - s.x) || 1;
    f.aim = [h.x, 0];
    this.looks++;
    this.say('collapse', f.x, f.y + 20);
  }
  private stray(f: Stray, h: Target, gaze: Gaze, dt: number) {
    const L = LEVELS[this.level],
      see = (x: number, y: number, r: number) => !!gaze && hypot(gaze[0] - x, gaze[1] - y - 20) < LOOK + r,
      go = (s: State) => {
        f.state = s;
        f.t = 0;
      };
    f.t += dt;
    f.pain = max(0, f.pain - dt * 6);
    if (f.state === 'ghost') {
      f.solid = max(0, f.solid - dt / FADE);
      let sum = 0;
      for (const s of f.spots) sum += s.p;
      for (const s of f.spots) {
        // the places drift towards him, and into each other
        const side = sign(s.x - h.x) || 1,
          v = (s.high ? 30 : 21) / L.warn;
        if (abs(s.x - h.x) > 3) s.x -= side * v * dt;
        const low = this.floorAt(s.x, 20);
        if (s.high) {
          if (f.t > 5) s.y = max(0, s.y - 16 * dt);
          else s.y += (112 + 6 * Math.sin(f.t * 1.7 + f.id) - s.y) * dt;
        } else s.y += ((low === -Infinity ? 6 : low) - s.y) * min(1, dt * 4);
        s.seen = see(s.x, s.y, 9) ? s.seen + dt : 0;
        if (s.seen) this.held = max(this.held, 0.7);
        if (abs(s.x - h.x) < 11 && h.y < s.y + 34 && h.y + 34 > s.y) {
          this.real(f, s, h);
          return;
        }
      }
      const s = f.spots.find(q => q.seen > SETTLE);
      if (s) {
        if (f.spots.length === 1 || this.chance() < s.p / sum) this.real(f, s, h);
        else {
          f.spots.splice(f.spots.indexOf(s), 1);
          this.say('smear', s.x, s.y + 20);
        }
      }
      f.x = f.spots[0]?.x ?? f.x;
      return;
    }
    const seen = see(f.x, f.y, 12);
    f.unseen = seen ? 0 : f.unseen + dt;
    if (seen) this.held = 1;
    if (f.state === 'dead') {
      f.solid = max(0, f.solid - dt / 0.7);
      if (f.t > 0.8) f.gone = true;
      return;
    }
    f.solid = min(1, f.solid + dt / 0.1);
    const under = this.floorAt(f.x, f.y);
    if (f.state === 'wake') {
      if (f.t > WAKE * L.warn) {
        go('wind');
        this.lock(f, h);
        this.say('enemyOpen', f.x, f.y + 20);
      }
    } else if (f.state === 'wind') {
      if (f.high) {
        f.x += clamp(f.aim[0] - f.x, -120 * dt, 120 * dt);
        f.y += 14 * dt;
      }
      if (f.t > WIND * L.warn) {
        go('leap');
        const T = LEAP;
        if (f.high) {
          f.vx = 0;
          f.vy = -120;
        } else {
          f.vx = (f.aim[0] - f.x) / T;
          f.vy = (G * T) / 2;
        }
        this.say('enemyDive', f.x, f.y);
      }
    } else if (f.state === 'leap') {
      f.vy -= G * dt;
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      if (this.cuts(f, h)) h.blow(f.x, 'The Undecided');
      if (f.vy < 0 && f.y <= under) {
        f.y = under;
        f.vx = f.vy = 0;
        go('down');
        this.say('boneLand', f.x);
      }
    } else if (f.state === 'down') {
      if (f.t > OPEN * L.rest + 0.35) {
        if (f.unseen > 0.9 && f.y > -5) this.scatter(f, h);
        else {
          f.high = false;
          go('wind');
          this.lock(f, h);
          this.say('enemyOpen', f.x, f.y + 20);
        }
      }
    }
    // Whoever makes it real over nothing has made it heavy, too.
    if (f.state !== 'leap' && !f.high && under === -Infinity) {
      f.vy -= G * dt;
      f.y += f.vy * dt;
    }
    if (f.y < -150) {
      f.gone = true;
      this.say('smear', f.x, -60);
      return;
    }
    const heart = chest(this.pose(f));
    for (const s of h.shots)
      if (!s.dead && hypot(s.x - heart[0], s.y - heart[1]) < 17 + (s.wide ?? 0)) {
        s.dead = true;
        f.hp -= harm(h, s) * (f.state === 'down' ? 1.5 : 1);
        f.pain = 1;
        this.say('hit', s.x, s.y);
        if (f.hp <= 0) {
          go('dead');
          this.say('enemyDie', f.x, f.y + 20);
          return;
        }
      }
  }
  /** How it holds itself now. The drawing and the rules read the same body, so it cuts where it is seen. */
  pose(f: Stray): Pose {
    const L = LEVELS[this.level],
      long = { ghost: 9, wake: WAKE * L.warn, wind: WIND * L.warn, leap: LEAP, down: OPEN * L.rest + 0.35, dead: 0.8 }[
        f.state
      ];
    return {
      x: f.x,
      y: f.y,
      dir: f.dir,
      state: f.state,
      k: min(1, f.t / long),
      aim: f.aim,
      pain: f.pain,
      solid: f.solid,
      time: f.t + f.id,
    };
  }
  /** For admin mode: where the leapers cut, and what can be shot. */
  edges(): [number, number, number, boolean][] {
    return this.strays
      .filter(f => f.state === 'leap' || f.state === 'wind')
      .flatMap(f => {
        const p = this.pose(f),
          soon = f.state === 'wind';
        return [
          [...chest(p), 8, soon],
          ...blades(p).flatMap(([a, b]) =>
            [0.45, 0.72, 1].map(k => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, 3, soon]),
          ),
        ] as [number, number, number, boolean][];
      });
  }
  soft(): [number, number, number][] {
    const c = this.choir,
      v = this.vow,
      out: [number, number, number][] = [];
    for (const f of this.strays) if (f.state !== 'ghost' && f.state !== 'dead') out.push([...chest(this.pose(f)), 17]);
    for (const q of this.vigils) if (!q.dead && q.run >= 0.5) out.push([...weight(clock(q)), 14]);
    if (v && !v.dead) for (const i of [0, 1]) if (v.ribs[i] >= 0.5) out.push([...heart(pair(v, this.level), i), 14]);
    if (this.many.on && !this.many.over && open(this.many, this.level) > 0.5)
      out.push([...core(this.many, this.level), 26]);
    if (c.on && !c.over && song(c, LEVELS[this.level].warn).open > 0.5) out.push([CHOIR.x, CHOIR.high, 24]);
    if (this.watcher) for (const [x, y, d] of Last.targets(this.watcher)) out.push([x, y, d]);
    return out;
  }
  private cuts(f: Stray, h: Target) {
    const p = this.pose(f);
    if (touches(h, ...chest(p), 8)) return true;
    for (const [a, b] of blades(p))
      for (const k of [0.45, 0.72, 1])
        if (touches(h, a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, 3)) return true;
    return false;
  }
  /** Where it will strike. Set when it winds up, never after. */
  private lock(f: Stray, h: Target) {
    f.dir = sign(h.x - f.x) || f.dir;
    f.aim = [f.high ? h.x : f.x + clamp(h.x - f.x, -190, 190), 0];
    if (!f.high && abs(f.aim[0] - f.x) < 30) f.aim[0] = f.x + f.dir * 30;
  }
  /** Nobody looked: it is in three places again. */
  private scatter(f: Stray, h: Target) {
    const y = f.y,
      x = f.x;
    f.state = 'ghost';
    f.t = 0;
    f.high = false;
    const side = this.chance() < 0.5 ? 1 : -1,
      k = floor(this.chance() * 3);
    f.spots = [
      [x, y, false],
      [h.x - (sign(x - h.x) || 1) * 105, 0, false],
      [h.x + side * 60, 112, true],
    ].map(([sx, sy, high], i) => ({ x: sx as number, y: sy as number, high: !!high, p: SHINE[(i + k) % 3], seen: 0 }));
    this.say('smear', x, y + 20);
  }
  /** A blast around a point. It settles nothing: what is still in several places stays unhurt. */
  scorch(x: number, y: number, r: number, harm: number, all = false) {
    const q = this.many;
    if (!all && q.on && !q.over && open(q, this.level) > 0.5) {
      const o = core(q, this.level),
        d = hypot(o[0] - x, o[1] - y);
      if (d < r + 26 && d >= 30) wound(q, harm, (k, a, b) => this.say(k, a, b), ...o);
    }
    for (const f of this.strays) {
      if (f.state === 'ghost' || f.state === 'dead') continue;
      const o = chest(this.pose(f)),
        d = hypot(o[0] - x, o[1] - y);
      if (d > r + 17 || (!all && d < 21)) continue;
      f.hp -= harm;
      f.pain = 1;
      this.say('hit', ...o);
      if (f.hp <= 0) {
        f.state = 'dead';
        f.t = 0;
        this.say('enemyDie', f.x, f.y + 20);
      }
    }
  }
  /** A nuke: everything real, whether it can be shot now or not. */
  nuke(x: number, harm: number) {
    this.scorch(x, 60, 330, harm, true);
    for (const v of this.vigils)
      if (!v.dead) {
        v.hp -= harm;
        v.pain = 1;
        if (v.hp <= 0) {
          v.dead = 0.001;
          this.say('enemyDie', ...weight(clock(v)));
        }
      }
    const q = this.many;
    if (q.on && !q.over) wound(q, q.hp - nuked(q.hp, q.full), (k, a, b) => this.say(k, a, b), q.x, 60);
    const v = this.vow,
      c = this.choir;
    if (v && !v.dead) {
      v.hp = nuked(v.hp, PACT.hp);
      v.pain = 1;
    }
    if (c.on && !c.over) {
      c.hp = nuked(c.hp, c.full);
      c.pain = 1;
      this.say('hit', CHOIR.x, CHOIR.high);
    }
    if (this.watcher) Last.blast(this.watcher);
  }
  step(dt: number, h: Target, gaze: Gaze, alive: boolean) {
    this.events.length = 0;
    this.held = 0;
    const near = (x: number, w: number, y0: number, y1: number) =>
      !!gaze && hypot(max(0, abs(gaze[0] - x) - w), max(0, y0 - gaze[1], gaze[1] - y1)) < LOOK;
    SLABS.forEach(([x, w, y], i) => this.watch(this.slabs[i], near(x, w - 6, y - 26, y + 4), dt, x, y));
    WALLS.forEach((x, i) => this.watch(this.walls[i], near(x, 6, 0, 190), dt, x, 60));
    for (const f of this.strays) this.stray(f, h, gaze, dt);
    this.strays = this.strays.filter(f => !f.gone && abs(f.x - h.x) < 620);
    for (const v of this.vigils) {
      tick(v, h, gaze, dt, this.level, (k, x, y) => this.say(k, x, y));
      if (v.watched) this.held = 1;
    }
    this.vigils = this.vigils.filter(v => !v.gone);
    if (this.vow) {
      const v = this.vow;
      bind(v, h, gaze, dt, this.level, (k, x, y) => this.say(k, x, y), [HALL.a + 40, HALL.b - 40]);
      if (v.early) this.held = 1;
      if (v.gone) this.vow = null;
    }
    if (!alive) return;
    if (!this.met[0] && h.x > 610) {
      this.met[0] = true;
      this.add(780, h.x);
    }
    if (!this.met[1] && h.x > 1230) {
      this.met[1] = true;
      this.add(1500, h.x);
    }
    this.crowd(dt, h);
    const q = this.many;
    if (!q.on && !q.over && h.x > SEA.wake) {
      q.on = true;
      q.t = 0;
      this.say('lock', h.x);
      this.say('manyWake', SEA.at);
    }
    const old = q.phase;
    stir(
      q,
      h,
      gaze,
      dt,
      this.level,
      (k, x, y) => this.say(k, x, y),
      () => this.chance(),
    );
    if (q.places.some(p => p.seen)) this.held = 1;
    if (old === 'build' && q.phase === 'gather' && q.pulled) this.looks++;
    this.sing(dt, h, near);
    this.watched(dt, h, gaze);
  }
  /** The last hall. */
  private watched(dt: number, h: Target, gaze: Gaze) {
    if (!this.watcher) {
      if (h.x < WATCH.at || !this.choir.over) return;
      this.watcher = Last.begin(this.level);
      this.strays = [];
      this.say('lock', h.x);
      this.say('stir', WATCH.x);
    }
    const w = this.watcher,
      was = w.won;
    Last.step(w, h, gaze, dt);
    if (w.held) this.held = 1;
    for (const e of w.events) {
      if (e.kind === 'collapse') this.looks++;
      this.events.push(e);
    }
    if (w.won && !was) this.done = true;
  }
  /** The hall: they come in numbers and places nobody can know beforehand, and once the floor forgets itself. */
  private crowd(dt: number, h: Target) {
    const q = this.hall;
    if (q.done) return;
    if (!q.on) {
      if (h.x > HALL.at) {
        q.on = true;
        q.t = 0;
        this.say('lock', h.x);
      }
      return;
    }
    q.t += dt;
    if (q.wave < 5 && q.t > (q.wave ? 1 : 0.5) && !this.strays.length && !this.vigils.length) {
      q.wave++;
      q.t = 0;
      if (q.wave === 5) {
        this.rift = null;
        this.vow = wed(this.chance() < 0.5 ? 0 : 1, clamp(h.x, HALL.a + 80, HALL.b - 80));
        this.say('enemyWake', h.x, 60);
        return;
      }
      const n = [1, 0, 2, 1][q.wave - 1];
      if (q.wave % 2 === 0) {
        const x = h.x > HALL.at ? h.x - 190 : h.x + 190;
        this.vigils.push(wake(this.ids++, x, h.x));
        this.say('enemyWake', x, 60);
      }
      let side = this.chance() < 0.5 ? 1 : -1;
      for (let i = 0; i < n; i++, side = -side)
        this.add(clamp(h.x + side * (120 + 70 * this.chance()), HALL.a + 30, HALL.b - 30), h.x);
      if (q.wave === 3) {
        const w = 60 + 25 * this.chance(),
          m = clamp(h.x + (this.chance() - 0.5) * 160, HALL.a + 110, HALL.b - 110);
        this.rift = { a: m - w, b: m + w, t: 0, thing: { solid: 1, keep: 1.3 } };
        this.say('smear', m);
      }
    }
    const r = this.rift;
    if (r) {
      r.t += dt;
      if (r.t > 11) this.rift = null;
      else this.watch(r.thing, this.eyeOn(r), dt, (r.a + r.b) / 2, 0);
    }
    if (q.wave === 5 && !this.vow && q.t > 1) {
      q.on = false;
      q.done = true;
      this.rift = null;
      this.say('clear', h.x);
    }
  }
  private gaze: Gaze = null;
  private eyeOn(r: { a: number; b: number }) {
    const g = this.gaze;
    return !!g && g[0] > r.a - LOOK && g[0] < r.b + LOOK && g[1] < LOOK;
  }
  /** Called before step, so that everything reads the same look. */
  look(g: Gaze) {
    this.gaze = g;
  }
  private sing(dt: number, h: Target, near: (x: number, w: number, y0: number, y1: number) => boolean) {
    const c = this.choir,
      L = LEVELS[this.level];
    c.pain = max(0, c.pain - dt * 6);
    if (c.over > 0) {
      c.over += dt;
      return;
    }
    if (!c.on) {
      if (h.x > CHOIR.at) {
        c.on = true;
        c.t = 0;
        this.say('lock', h.x);
        this.say('bossRise', CHOIR.x);
      }
      return;
    }
    const was = c.t,
      long = SONG.rest + SONG.call * L.warn + SONG.fly + SONG.burn + 0.3,
      hot = c.hp < c.full * 0.55;
    c.t += dt;
    if (was < SONG.rest && c.t >= SONG.rest) this.say('choirCall', CHOIR.x);
    const b = SONG.rest + SONG.call * L.warn;
    if (was < b && c.t >= b) this.say('choirFire', CHOIR.x);
    const e = b + SONG.fly + SONG.burn;
    if (was < e && c.t >= e) this.say('choirEnd', CHOIR.x);
    if (c.t > long) {
      c.t = hot ? 0.6 : 0;
      c.volley++;
      c.way = this.chance() < 0.5 ? -1 : 1;
      c.shift = (this.chance() - 0.5) * STRIPE;
      if (hot && c.volley % 2 && !this.strays.length) this.add(h.x + (h.x > CHOIR.x ? -170 : 170), h.x);
    }
    const seen =
        near(CHOIR.x - CHOIR.gate, 10, CHOIR.sill - 28, CHOIR.sill + 28) ||
        near(CHOIR.x + CHOIR.gate, 10, CHOIR.sill - 28, CHOIR.sill + 28),
      old = c.told;
    c.told = clamp(c.told + (seen ? dt / 0.2 : -dt / 0.8), 0, 1);
    if (seen) this.held = 1;
    if (old < 0.5 && c.told >= 0.5) {
      this.say('collapse', CHOIR.x, CHOIR.sill);
      this.looks++;
    }
    const s = song(c, L.warn);
    if (s.burn > 0.9) {
      c.shift += c.way * (hot ? 34 : 22) * dt * ease((c.t - b - SONG.fly - 0.5) / 0.5);
      if (h.y < 46 && fire(c, h.x) > SONG.deep && c.t > b + SONG.fly + 0.1) h.blow(h.x + c.way, 'The Choir');
    }
    if (s.open > 0.5)
      for (const q of h.shots)
        if (!q.dead && hypot(q.x - CHOIR.x, q.y - CHOIR.high) < 24 + (q.wide ?? 0)) {
          q.dead = true;
          c.hp -= harm(h, q);
          c.pain = 1;
          this.say('hit', q.x, q.y);
          if (c.hp <= 0) {
            c.over = 0.01;
            for (const f of this.strays) {
              f.state = 'dead';
              f.t = 0;
            }
            this.say('choirDie', CHOIR.x, CHOIR.high);
            return;
          }
        }
  }
}

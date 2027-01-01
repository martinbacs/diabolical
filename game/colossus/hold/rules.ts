// The hold, as rules only: no drawing, no clock, no chance. x along the halo, y above it, 0 under the middle of the hand (shape.ts).
// The giant holds its halo up with one hand, and four fingers carry all of its weight. He climbs them, and cuts the cord of each where it runs over the knuckle.
// The idea: a finger can't strike and hold at the same time. Whichever lifts to strike him leaves its weight to its neighbours, and then their cords stand out, and can be cut.
// Every cut changes the place for good. The finger is gone, the halo sags to the side nobody holds, and what the stump bleeds runs downhill. So which finger goes first decides how the rest is fought.
// And its own claw goes through anything: a nail that is lured onto a knuckle breaks its collar, and then the cord itself.
import { missed } from '../../clear';
import { LEVELS, clamp, ease, harm, touches, type Event, type Level, type Target } from '../../combat';
import { RING } from '../shape';
import { COLLAR, CORD, CORD_LOW, FEET, HIGH, KNUCKLE, LOW, REACH, SPLAY, STAND, TALL, WIDE, loose } from './shape';
const { sin, cos, abs, min, max, sign, hypot } = Math;
/** How high above his feet his claws hold on (Hero.cling). */
export const GRIP = 26;
/** A blow. It follows him, stands still `lock` seconds before it falls, strikes, is stuck, and goes back to hold again. hurts: how long the blow itself lasts. r: how far from its point. */
export const BLOW = {
  warn: 1.45,
  lock: 0.56,
  hurts: 0.1,
  stuck: 1.3,
  back: 0.55,
  r: 15,
  quick: 150,
};
/** Seconds the nail trembles in the bone before it comes loose: until then he can stay on it. */
export const SHAKE = 0.5;
/** How far beside its own place a finger reaches. */
export const SPAN = 132;
/** Shots it takes to cut a cord, and how much of it one of its own nails cuts. */
export const CUT = { hp: 24, last: 72, nail: 0.5, r: 12 };
/** How much steeper the halo hangs the further from the middle it is held. */
export const SAG = 0.16;
/** What a stump throws up, and what runs down the halo from it. rise: seconds in the air, where it can be seen coming. */
export const RUN = {
  rise: 0.75,
  speed: 95,
  slope: 420,
  long: 44,
  high: 13,
  lasts: 3.2,
  r: 9,
};
/** The other hand, that comes for him when only one finger is left: how many blows in a row, and how far apart. */
export const OTHER = { blows: 3, gap: 0.62, warn: 1.25, stuck: 0.5 };
export const REST = 1;
/** After a cut everything is still for so long. */
export const HUSH = 2.6;
export interface Finger {
  i: number;
  /** Where it holds. */
  x: number;
  hp: number;
  full: number;
  /** Whether the collar of bone is still whole, and seconds since it broke. */
  collar: boolean;
  broke: number;
  /** Seconds since it was cut, or -1. */
  off: number;
  /** Seconds since it began to lift, or -1 while it holds. */
  t: number;
  warn: number;
  struck: boolean;
  /** Where its nail goes. */
  tx: number;
  ty: number;
  /** Its blow comes again: how many more. */
  more: number;
  hurt: number;
  /** How tight its cord is drawn, 0..1. */
  pull: number;
}
/** A nail of the other hand. */
export interface Nail {
  x: number;
  y: number;
  t: number;
  warn: number;
  struck: boolean;
  i: number;
}
/** Blood from a stump. Under 0 it is still in the air. */
export interface Run {
  x: number;
  from: number;
  dir: number;
  t: number;
  id: number;
}
export class Hold {
  fingers: Finger[] = FEET.map((x, i) => ({
    i,
    x,
    hp: CUT.hp,
    full: CUT.hp,
    collar: true,
    broke: -1,
    off: -1,
    t: -1,
    warn: BLOW.warn,
    struck: false,
    tx: x,
    ty: 0,
    more: 0,
    hurt: 0,
    pull: 0,
  }));
  nails: Nail[] = [];
  runs: Run[] = [];
  /** How steep the halo hangs, and where it is held. */
  slope = 0;
  at = 0;
  private speed = 0;
  /** Seconds since the last finger let go, or -1. */
  loose = -1;
  /** Seconds since he first touched the hand, or -1: it does nothing before. */
  woken = -1;
  private t = 0;
  private wait = 1.2;
  private count = 0;
  private born = 0;
  constructor(
    readonly level: Level = 'normal',
    cut: number[] = [],
  ) {
    for (const i of cut) this.fingers[i].off = 99;
    this.settle();
  }
  /** A new try: what is cut stays cut, and what is broken stays broken. */
  again() {
    for (const f of this.fingers) {
      f.t = -1;
      f.more = 0;
      if (f.off < 0) f.hp = f.full;
    }
    this.nails = [];
    this.runs = [];
    this.wait = 1.6;
    this.settle();
  }
  private settle() {
    [this.slope, this.at] = this.rests();
    this.speed = 0;
    if (this.left.length === 1 && this.left[0].full !== CUT.last) this.left[0].hp = this.left[0].full = CUT.last;
  }
  get left() {
    return this.fingers.filter(f => f.off < 0);
  }
  get cuts() {
    return FEET.length - this.left.length;
  }
  /** Does it carry weight right now? */
  holds = (f: Finger) => f.off < 0 && (f.t < SHAKE || f.t > f.warn + BLOW.stuck + BLOW.back);
  /** How the halo would hang from the fingers that hold it: how steep, and round which place. One that is only lifted is missed a little. */
  private rests(): [number, number] {
    const all = this.left;
    if (!all.length) return [this.slope, this.at];
    let sum = 0,
      n = 0;
    for (const f of all) {
      const k = this.holds(f) ? 1 : 0.72;
      sum += f.x * k;
      n += k;
    }
    return [(sum / n / FEET[3]) * SAG, sum / n];
  }
  /** How high the halo is at a place. */
  top = (x: number) => this.slope * RING * (sin(x / RING) - sin(this.at / RING));
  /** How steep it is there. */
  steep = (x: number) => this.slope * cos(x / RING);
  /** Where the middle of a finger is at a height of its sculpture: they lean towards each other. */
  mid = (f: Finger, y: number) => f.x * (1 - SPLAY * (1 - loose(y)));
  /** From a height of the sculpture to one above the halo. */
  high = (f: Finger, y: number) => this.top(f.x) + y * TALL[f.i];
  /** Is there something for his claws? */
  soft = (x: number, y: number) =>
    this.fingers.some(
      f =>
        this.holds(f) &&
        y > this.top(f.x) + LOW &&
        y < this.high(f, HIGH) &&
        abs(x - this.mid(f, (y - this.top(f.x)) / TALL[f.i])) < WIDE,
    );
  /** What carries him. climbs: he is on a finger, and looks for the edge above him. */
  floor = (x: number, y: number, climbs = false) => {
    for (const f of this.fingers) {
      const top = this.high(f, KNUCKLE);
      if (this.holds(f) && abs(x - this.mid(f, KNUCKLE)) < STAND && y > top - (climbs ? 34 : 3)) return top;
    }
    const top = this.top(x);
    return abs(x) < REACH && y > top - 16 ? top : -Infinity;
  };
  /** Where a cord can be cut right now: over the collar, and in front too once that is broken. */
  cord(f: Finger): [number, number, number][] {
    if (f.off >= 0 || f.pull < 0.6) return [];
    const q: [number, number, number][] = [[this.mid(f, CORD[1]), this.high(f, CORD[1]), CUT.r]];
    if (!f.collar) q.push([this.mid(f, CORD_LOW[1]), this.high(f, CORD_LOW[1]), CUT.r + 3]);
    return q;
  }
  private lift(f: Finger, more = 0) {
    f.t = 0;
    f.warn = (BLOW.warn * LEVELS[this.level].warn + SHAKE) * (more < 0 ? 0.62 : 1);
    f.struck = false;
    f.more = max(0, more);
    f.tx = f.x;
    f.ty = this.top(f.x);
  }
  /** What a nail does to whatever it lands on. */
  private land(x: number, y: number, own: number, say: (k: string, x?: number, y?: number) => void) {
    const g = this.fingers.find(
      f => f.i !== own && this.holds(f) && abs(this.mid(f, y - this.top(f.x)) - x) < 24 && y > this.top(f.x) + 20,
    );
    if (!g) {
      say('nailIn', x, y);
      return;
    }
    if (y < this.high(g, 92)) {
      g.hurt = 1;
      say('nailFlesh', x, y);
    } else if (g.collar) {
      g.collar = false;
      g.broke = 0;
      say('collarBreak', this.mid(g, COLLAR.from), this.high(g, (COLLAR.from + COLLAR.to) / 2));
    } else {
      say('cordHit', this.mid(g, CORD[1]), this.high(g, CORD[1]));
      this.cut(g, g.full * CUT.nail, say);
    }
  }
  private cut(f: Finger, by: number, say: (k: string, x?: number, y?: number) => void) {
    f.hp -= by;
    f.hurt = 1;
    if (f.hp > 0 || f.off >= 0) return;
    f.off = 0;
    f.t = -1;
    say('cordCut', this.mid(f, CORD[1]), this.high(f, CORD[1]));
    /* The others let go of whatever they were doing, and take the weight. */
    for (const g of this.left)
      if (g.t >= 0 && g.t < g.warn + BLOW.stuck) {
        g.more = 0;
        g.struck = true;
        g.t = g.warn + BLOW.stuck;
      }
    this.nails = this.nails.filter(n => n.struck);
    this.wait = HUSH;
    this.count = 0;
    if (!this.left.length) this.loose = 0;
    else if (this.left.length === 1) this.left[0].hp = this.left[0].full = CUT.last;
  }
  step(dt: number, h: Target, alive: boolean, events: Event[]) {
    const say = (kind: string, x = h.x, y = h.y + 20) => events.push({ kind, x, y }),
      L = LEVELS[this.level];
    this.t += dt;
    for (const f of this.fingers) {
      if (f.off >= 0) f.off += dt;
      if (f.broke >= 0) f.broke += dt;
      f.hurt = max(0, f.hurt - dt * 4);
    }
    // The halo swings to where it hangs, and a little past it.
    if (this.loose < 0) {
      const [a, at] = this.rests();
      this.speed += ((a - this.slope) * 38 - this.speed * 5.2) * dt;
      this.slope += this.speed * dt;
      this.at += (at - this.at) * min(1, dt * 5);
    } else {
      this.loose += dt;
      return;
    }
    if (this.woken < 0) {
      if ((h.y > this.top(h.x) + 50 && h.feet?.on === 'wall') || this.t > 9) this.woken = 0;
      return;
    }
    this.woken += dt;
    // Cords: those beside a finger that has let go carry its weight.
    const lone = this.left.length === 1;
    for (const f of this.left) {
      const near = [-1, 1].some(s => {
          let n = f.i + s;
          while (this.fingers[n]?.off >= 0) n += s;
          const g = this.fingers[n];
          return !!g && !this.holds(g);
        }),
        /* the last one is strained when the giant leans on it to reach him */
        goal = this.holds(f) && (lone ? this.nails.length : near) ? 1 : 0;
      if (goal && f.pull < 0.6 && f.pull + dt * 3.4 >= 0.6)
        say('cordTaut', this.mid(f, CORD[1]), this.high(f, CORD[1]));
      f.pull = clamp(f.pull + (goal ? 3.4 : -3) * dt, 0, 1);
      for (const c of this.cord(f))
        for (const s of h.shots)
          if (!s.dead && f.off < 0 && hypot(s.x - c[0], s.y - c[1]) < c[2] + (s.wide ?? 0) + 3) {
            s.dead = true;
            say('hit', s.x, s.y);
            this.cut(f, harm(h, s), say);
          }
      // The collar keeps off whatever comes from below.
      const b = this.top(f.x);
      if (this.holds(f))
        for (const s of h.shots)
          if (
            !s.dead &&
            s.y > b + 4 &&
            s.y < this.high(f, f.collar ? COLLAR.to : COLLAR.from) &&
            abs(s.x - this.mid(f, (s.y - b) / TALL[f.i])) < COLLAR.half
          ) {
            s.dead = true;
            say(f.collar && s.y > this.high(f, COLLAR.from - 4) ? 'clank' : 'thud', s.x, s.y);
          }
    }
    if (this.loose >= 0) return;
    // The fingers that strike.
    for (const f of this.left) {
      if (f.t < 0) continue;
      const was = f.t - f.warn;
      f.t += dt;
      const u = f.t - f.warn;
      if (f.t - dt < SHAKE && f.t >= SHAKE) say('nailCome', f.x, this.top(f.x));
      if (f.t > SHAKE && u < -BLOW.lock) this.follow(f, h, dt, f.x);
      else if (u >= -BLOW.lock && was < -BLOW.lock) say('nailDraw', f.tx, f.ty);
      if (u >= 0 && !f.struck) {
        f.struck = true;
        this.strike(f.tx, f.ty, f.i, h, say);
        /* The blow drives the blood out of every stump. */
        for (const g of this.fingers.filter(g => g.off > HUSH).slice(0, 2)) this.spurt(g, say);
      }
      if (u >= 0 && u < BLOW.hurts && touches(h, f.tx, f.ty, BLOW.r)) h.blow(f.tx, 'A finger of the hand');
      if (u > BLOW.stuck * (f.more ? 0.42 : 1) && f.more) {
        const more = f.more - 1,
          [x, y] = [f.tx, f.ty];
        this.lift(f, -1);
        f.more = more;
        f.t = SHAKE;
        f.tx = x;
        f.ty = y;
        say('nailCome', f.x, this.top(f.x));
      }
      if (was < BLOW.stuck + BLOW.back && u >= BLOW.stuck + BLOW.back) {
        say('nailBack', f.x, this.top(f.x));
        f.t = -1;
      }
    }
    // The other hand.
    for (const n of this.nails) {
      const was = n.t - n.warn;
      n.t += dt;
      if (n.t < 0) continue;
      if (n.t - dt < 0) say('nailCome', n.x, n.y);
      const u = n.t - n.warn;
      if (u < -BLOW.lock) {
        const gy = this.aim(h) - n.y,
          gx = h.x - n.x,
          l = hypot(gx, gy) || 1,
          go = min(1, ((BLOW.quick + l * 3) * dt) / l);
        n.x += gx * go;
        n.y += gy * go;
      } else if (was < -BLOW.lock) say('nailDraw', n.x, n.y);
      if (u >= 0 && !n.struck) {
        n.struck = true;
        this.strike(n.x, n.y, -1, h, say);
      }
      if (u >= 0 && u < BLOW.hurts && touches(h, n.x, n.y, BLOW.r)) h.blow(n.x, 'The other hand');
    }
    this.nails = this.nails.filter(n => n.t < n.warn + OTHER.stuck + 0.6);
    // The blood: up from the stump, down on the halo, and away downhill.
    for (const r of this.runs) {
      const was = r.t;
      r.t += dt;
      if (was < 0 && r.t >= 0) {
        r.dir = abs(this.steep(r.x)) > 0.012 ? -sign(this.steep(r.x)) : sign(h.x - r.x) || 1;
        say('bloodLands', r.x, this.top(r.x));
      }
      if (r.t < 0) continue;
      r.x += r.dir * (RUN.speed + RUN.slope * abs(this.steep(r.x))) * dt;
      const [x, y, a, b] = h.box,
        mid = r.x - (r.dir * RUN.long) / 2,
        high = this.top(r.x) + RUN.high * this.heat(r);
      if (abs(x - mid) < RUN.long / 2 + a - 5 && y - b < high - 2 && y + b > this.top(r.x) - 6)
        h.blow(mid, 'Blood that runs down the halo');
    }
    this.runs = this.runs.filter(r => r.t < RUN.lasts && abs(r.x) < REACH + 20);
    // What comes next.
    const busy = this.left.some(f => f.t >= 0) || this.nails.length > 0;
    if (!busy && alive && (this.wait -= dt) <= 0) {
      const all = this.left,
        n = this.count++;
      if (lone) {
        /* Nobody is left to strike but the other hand, and it can't see that it is its own finger he hangs on. */
        this.nails = Array.from({ length: OTHER.blows }, (_, i) => ({
          i,
          x: h.x + 70,
          y: this.aim(h) + 40,
          t: -i * OTHER.gap,
          warn: OTHER.warn * L.warn,
          struck: false,
        }));
      } else {
        /* The nearest that he isn't on. Every third time the one he is on, when it has lost a finger: nowhere is safe for long. */
        const near = all.slice().sort((a, b) => abs(a.x - h.x) - abs(b.x - h.x)),
          on = near.find(f => abs(f.x - h.x) < STAND && h.y > this.top(f.x) + 8),
          own = this.cuts > 0 && n % 3 === 2 && on,
          f = own || near.filter(f => f !== on)[0];
        this.lift(f, this.cuts > 1 ? 1 : 0);
        say('nailShake', f.x, this.top(f.x));
      }
      this.wait = REST * (0.6 + 0.5 * L.rest);
    }
  }
  /** How high a nail goes for him: at the halo while he stands on it, at his body while he hangs, at the knuckle when he stands there. */
  private aim(h: Target) {
    const b = this.top(h.x);
    return h.y < b + 34 ? b : h.y + GRIP - 4;
  }
  private follow(f: Finger, h: Target, dt: number, x: number) {
    const gx = clamp(h.x, x - SPAN, x + SPAN) - f.tx,
      gy = this.aim(h) - f.ty,
      l = hypot(gx, gy) || 1,
      go = min(1, ((BLOW.quick + l * 3) * dt) / l);
    f.tx += gx * go;
    f.ty += gy * go;
  }
  private strike(x: number, y: number, own: number, h: Target, say: (k: string, x?: number, y?: number) => void) {
    this.speed += -sign(x - this.at) * 0.05;
    this.land(x, y, own, say);
    if (!touches(h, x, y, BLOW.r) && missed([hypot(x - h.x, y - h.y - 20)], BLOW.r + 6, v => v) !== null)
      say('close', x, y);
  }
  private spurt(f: Finger, say: (k: string, x?: number, y?: number) => void) {
    this.runs.push({
      x: f.x,
      from: f.x,
      dir: 0,
      t: -RUN.rise,
      id: this.born++,
    });
    say('pour', f.x, this.top(f.x) + 60);
  }
  /** How high a run still burns, 0..1. */
  heat = (r: Run) => ease(r.t / 0.15) * (1 - ease((r.t - RUN.lasts + 0.5) / 0.5));
}
/** How far a finger is lifted out of the bone, in radians about its joint, u seconds after the blow (under 0 before). */
export function raised(f: Finger): number {
  if (f.t < 0) return 0;
  const u = f.t - f.warn,
    /* out of the bone, up over him; then drawn back; then down */
    come = ease((f.t - SHAKE) / 0.55),
    draw = ease((u + BLOW.lock) / 0.34),
    fall = clamp((u + 0.08) / 0.08, 0, 1) ** 2;
  if (u < 0) return (0.2 * come + 0.14 * draw) * (1 - fall);
  const b = (u - BLOW.stuck) / BLOW.back;
  return b > 0 ? 0.34 * sin(clamp(b, 0, 1) * Math.PI) : 0;
}
/** How much of the way from its own place to where it strikes its nail is, 0..1. */
export const away = (f: Finger) => (f.t < 0 ? 0 : 1 - ease((f.t - f.warn - BLOW.stuck) / BLOW.back));

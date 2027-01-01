// The second half of the ascent, as rules only. The arm has twisted under him, and he climbs its side: seen from the side there is only up and down, and the open air to his left, where the hand comes from. x is 0 at the skin and negative out in the air, y goes on from the first half (shape.ts).
// Three things, each met alone first. A claw that stabs across at the height where he is. All of them in turn, every other one, so that he has to go from gap to gap on the beat. And the taunt: the hand holds back, the way up looks free, and a finger beckons. It strikes ahead of whoever comes running.
// It can be told from a hand that really gives up: that one closes and goes all the way out of the picture, and only then is there time to sprint. The first taunt always strikes too far ahead to hurt, so that it frightens before it costs anything.
import { LEVELS, clamp, ease, harm, touches, type Event, type Level, type Target } from '../../combat';
import { missed } from '../../clear';
import { BONE, type Piece } from './rules';
import { END, FLANK, SIDE_RESTS, SIDE_ROWS, TALL } from './shape';
/** How far out from the skin the middle of his body hangs. */
export const OFF = 17;
/** One claw that stabs across. hover: how far out its point waits; back: how far it is drawn back before the blow, for `lock` seconds, and no longer follows him. Until then it aims at where he will be if he goes on as he does, so that a steady climber climbs into it. then: later on a second claw comes so long after the first. */
export const LANCE = {
  warn: 1.4,
  lock: 0.8,
  then: 1.05,
  thrust: 0.09,
  hurts: 0.12,
  stuck: 0.95,
  lift: 0.5,
  hover: 118,
  back: 168,
  far: 330,
  r: 14,
};
/** Every other claw, and then the ones between. apart: from claw to claw. beat: seconds from one blow to the next. */
export const SAW = { apart: 48, beat: 0.98, times: 5, stuck: 0.3, lock: 0.42 };
/** The taunt. come: it hangs close, and then draws back to `out` as if it were leaving. lure: how long it beckons. bite: how far he may climb before it strikes. ahead: how far above him, and how much further the first time. leave: how long the way is really free after it has given up. */
export const TAUNT = {
  come: 0.95,
  lure: 2.5,
  bite: 30,
  ahead: 52,
  first: 24,
  warn: 0.42,
  stuck: 1.1,
  leave: 1.9,
  out: 176,
};
export const JOINT = { hp: 60, r: 13, out: 48, most: 2 };
export interface Lance {
  /** Which finger. */
  i: number;
  y: number;
  /** Seconds until the blow are counted up to warn. */
  t: number;
  warn: number;
  lock: number;
  stuck: number;
  /** It follows him until it is drawn back. */
  follows: boolean;
  struck: boolean;
  torn: number;
  /** Where its point was when it got its order, so that it never jumps. */
  from: number;
}
export type Act = 'lance' | 'saw' | 'taunt';
export const PLAN: { from: number; acts: Act[] }[] = [
  { from: FLANK + 120, acts: ['lance'] },
  { from: FLANK + 330, acts: ['taunt', 'lance'] },
  { from: SIDE_RESTS[1] + 90, acts: ['saw', 'taunt', 'lance'] },
  { from: SIDE_RESTS[2] + 60, acts: ['taunt', 'saw', 'lance'] },
];
export const pieces = (): Piece[] =>
  SIDE_ROWS.map((y, row) => ({ row, x: 0, y, off: -1, look: row % 3, hp: BONE, hit: 0 }));
/** How far out the point of a claw is, u seconds after its blow (before it, under 0). */
export function tip(n: Lance): number {
  const u = n.t - n.warn,
    L = LANCE;
  if (u < 0) {
    const come = ease(n.t / 0.5),
      wait = n.from + (L.hover - n.from) * come,
      back = wait + (L.back - wait) * ease((u + n.lock) / (n.lock * 0.6));
    return back * (1 - clamp((u + L.thrust) / L.thrust, 0, 1) ** 2);
  }
  return u < n.stuck ? 0 : L.far * ease((u - n.stuck) / L.lift) ** 1.4;
}
export class Flank {
  plates = pieces();
  claws: Lance[] = [];
  act: Act | null = null;
  /** Seconds into the taunt, or -1. fled: seconds since the hand really gave up, or -1. */
  lure = -1;
  fled = -1;
  /** Which finger beckons, and where the hand hangs. */
  beckons = 0;
  handY = FLANK;
  rest = 0;
  done = false;
  skids = false;
  hurt = [0, 0, 0, 0];
  taunts = 0;
  /** Holes that the claws have left. */
  holes: { y: number; t: number; id: number }[] = [];
  private from = 0;
  private wait = 1.2;
  private stage = -1;
  private next = 0;
  private count = 0;
  private skid = 0;
  private beats = 0;
  /** How fast he climbs, smoothed, and where he was. */
  private speed = 0;
  private was = NaN;
  private born = 0;
  constructor(
    readonly level: Level,
    /** What each finger still holds out, from the first half. */
    readonly hp: number[],
    rest = 0,
  ) {
    this.rest = rest;
    for (const p of this.plates) if (p.y < SIDE_RESTS[rest]) p.off = 99;
  }
  again() {
    this.claws = [];
    this.act = null;
    this.speed = 0;
    this.was = NaN;
    this.lure = this.fled = -1;
    this.wait = 1.5;
    this.hp.forEach((v, i) => v > 0 && (this.hp[i] = JOINT.hp));
  }
  get torn() {
    return this.hp.filter(v => v <= 0).length;
  }
  get sound() {
    return this.hp.flatMap((v, i) => (v > 0 ? [i] : []));
  }
  soft = (x: number, y: number) =>
    x > -40 && y > FLANK - 60 && y < END && !this.plates.some(p => p.off < 0 && Math.abs(y - p.y) < TALL / 2);
  roof(y: number): number {
    for (const p of this.plates) if (p.off < 0 && y + 38 > p.y - TALL / 2 && y + 20 < p.y) return p.y - TALL / 2 - 38;
    return Infinity;
  }
  joint(n: Lance): [number, number, number] | null {
    const u = n.t - n.warn;
    return n.struck && u < n.stuck && n.torn < 0 && this.torn < JOINT.most ? [-JOINT.out, n.y + 3, JOINT.r] : null;
  }
  private claw(i: number, y: number, more: Partial<Lance> = {}): Lance {
    return {
      i,
      y,
      t: 0,
      warn: LANCE.warn * LEVELS[this.level].warn,
      lock: LANCE.lock,
      stuck: LANCE.stuck,
      follows: false,
      struck: false,
      torn: -1,
      from: LANCE.far,
      ...more,
    };
  }
  private begin(h: Target) {
    const s = this.sound,
      c = this.count++,
      at = h.y + 23;
    this.handY = at;
    if (this.act === 'lance')
      for (let k = 0; k < (this.stage > 0 ? 2 : 1); k++)
        this.claws.push(this.claw(s[(c + k) % s.length], at, { follows: true, t: -k * LANCE.then }));
    if (this.act === 'saw') {
      this.beats = 0;
      /* The first blow passes on both sides of him, the second goes through where he hangs. */
      this.from = at - SAW.apart;
      this.row(0, h);
    }
    if (this.act === 'taunt') {
      this.lure = 0;
      this.from = h.y;
      this.beckons = s[s.length - 1];
    }
  }
  /** Every other finger of the hand. Where one is torn off there is a gap for good. */
  private row(k: number, h: Target) {
    const warn = k ? SAW.beat : 1.3,
      to = h.y + 23 + clamp(this.speed, -70, 70) * warn;
    /* Where they can strike is settled from the first blow on. The hand only moves along with him, two claws at a time, so that each keeps its turn. */
    this.from += 2 * SAW.apart * Math.round((to - this.from - 1.5 * SAW.apart) / (2 * SAW.apart));
    for (const i of this.sound)
      if (i % 2 === k % 2)
        this.claws.push(
          this.claw(i, this.from + i * SAW.apart, {
            warn,
            lock: SAW.lock,
            stuck: SAW.stuck,
          }),
        );
  }
  step(dt: number, h: Target, up: boolean, alive: boolean, events: Event[]) {
    const say = (kind: string, x = h.x, y = h.y + 20) => events.push({ kind, x, y }),
      L = LEVELS[this.level];
    for (const p of this.plates) {
      if (p.off >= 0) p.off += dt;
      p.hit = Math.max(0, p.hit - dt * 7);
    }
    for (const o of this.holes) o.t += dt;
    if (this.was === this.was)
      this.speed += (clamp((h.y - this.was) / dt, -100, 100) - this.speed) * Math.min(1, dt * 7);
    this.was = h.y;
    for (let i = 0; i < 4; i++) this.hurt[i] = Math.max(0, this.hurt[i] - dt * 5);
    this.skids = up && this.soft(0, h.y + 26) && !this.soft(0, h.y + 29) && h.y < END - 40;
    if (this.skids && (this.skid -= dt) <= 0) {
      this.skid = 0.24;
      say('skid', h.x + 8, h.y + 38);
    }
    while (this.rest < SIDE_RESTS.length - 1 && h.y > SIDE_RESTS[this.rest + 1] && alive) this.rest++;
    // The taunt.
    if (this.lure >= 0) {
      /* It keeps its place above him until it has settled, and only from there does it count how far he has come. */
      if (this.lure < TAUNT.come) this.from = h.y;
      this.handY += (h.y + 23 - this.handY) * Math.min(1, dt * 3);
      const was = this.lure;
      this.lure += dt;
      if (was === 0) say('handNear', h.x - 120);
      if (
        Math.floor((was - TAUNT.come) / 0.8) < Math.floor((this.lure - TAUNT.come) / 0.8) &&
        this.lure < TAUNT.lure + 0.3
      )
        say('beckon', h.x - 120, h.y + 80);
      /* It gives way before him, and always stays above. */
      if (h.y > this.from + TAUNT.bite && this.lure > TAUNT.come && alive) {
        const first = this.taunts++ === 0;
        this.claws.push(
          this.claw(this.beckons, h.y + 23 + TAUNT.ahead + (first ? TAUNT.first : 0), {
            warn: TAUNT.warn,
            lock: TAUNT.warn * 0.8,
            stuck: TAUNT.stuck,
            from: TAUNT.out,
          }),
        );
        say('nailDraw', h.x - 120, h.y + 90);
        this.lure = -1;
      } else if (this.lure > TAUNT.come + TAUNT.lure) {
        this.lure = -1;
        this.fled = 0;
        say('handGone', h.x - 160, h.y + 60);
      }
    }
    if (this.fled >= 0 && (this.fled += dt) > TAUNT.leave) this.fled = -1;
    // The claws.
    for (const n of this.claws) {
      const was = n.t - n.warn;
      n.t += dt;
      const u = n.t - n.warn;
      if (n.torn >= 0) n.torn += dt;
      if (n.follows && u < -n.lock) {
        const d = h.y + 23 + this.speed * (n.lock - 0.08) - n.y;
        n.y += clamp(d, -130 * dt, 130 * dt) * Math.min(1, 0.35 + Math.abs(d) / 12);
      }
      if (was < -n.lock && u >= -n.lock && this.act !== 'taunt') say('nailDraw', -LANCE.back, n.y);
      if (u >= 0 && !n.struck) {
        n.struck = true;
        const hit = this.plates.filter(p => p.off < 0 && Math.abs(p.y - n.y) < 50);
        for (const p of hit) p.off = 0;
        say(hit.length ? 'boneBreak' : 'nailIn', -4, n.y);
        this.holes.push({ y: n.y, t: 0, id: this.born++ });
        if (this.holes.length > 14) this.holes.shift();
        if (!touches(h, h.x, n.y, LANCE.r) && missed([n.y - h.y - 23], LANCE.r + 11, v => v) !== null)
          say('close', h.x, n.y);
      }
      if (u >= 0 && u < LANCE.hurts && n.torn < 0 && touches(h, h.x, n.y, LANCE.r))
        h.blow(h.x - 20, 'Claw from the side');
      const j = this.joint(n);
      if (j)
        for (const s of h.shots)
          if (!s.dead && Math.hypot(s.x - j[0], s.y - j[1]) < j[2] + (s.wide ?? 0) + 3) {
            s.dead = true;
            this.hp[n.i] -= harm(h, s);
            this.hurt[n.i] = 1;
            say('hit', s.x, s.y);
            if (this.hp[n.i] <= 0) {
              n.torn = 0;
              say('nailTorn', j[0], n.y);
              break;
            }
          }
    }
    for (const q of h.shots)
      if (!q.dead && q.x > -24) {
        for (const p of this.plates)
          if (p.off < 0 && Math.abs(q.y - p.y) < TALL / 2) {
            q.dead = true;
            p.hp -= harm(h, q);
            p.hit = 1;
            say('chip', q.x, q.y);
            if (p.hp <= 0) {
              p.off = 0;
              say('boneBreak', -6, p.y);
            }
            break;
          }
        /* The arm itself swallows them. */
        if (q.x > 4) q.dead = true;
      }
    if (this.act === 'saw' && this.beats < SAW.times - 1) {
      const last = this.claws.filter(n => n.torn < 0);
      if (last.every(n => n.struck)) this.row(++this.beats, h);
    }
    this.claws = this.claws.filter(n => n.t - n.warn < n.stuck + LANCE.lift && n.torn < 1.4);
    // What comes next.
    const busy = this.claws.length > 0 || this.lure >= 0 || this.fled >= 0;
    if (!busy) this.act = null;
    const stage = PLAN.reduce((a, p, i) => (h.y > p.from ? i : a), -1);
    if (stage > this.stage) {
      this.stage = stage;
      this.next = 0;
      this.wait = Math.max(this.wait, 1.1);
    }
    if (!this.act && this.stage >= 0 && alive && !this.done && h.y < END - 90 && (this.wait -= dt) <= 0) {
      const acts = PLAN[this.stage].acts;
      this.act = acts[this.next++ % acts.length];
      this.begin(h);
      this.wait = 0.5 * (0.6 + 0.5 * L.rest);
    }
    if (h.y >= END - 40 && alive && !this.done) {
      this.done = true;
      this.claws = [];
      this.lure = this.fled = -1;
    }
  }
}

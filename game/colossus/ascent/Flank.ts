// The second half of the ascent, as rules only. The arm has twisted under him and he climbs its side: seen from the side there is only up and down, and the open air to his left. x is 0 at the skin and negative out in the air, y goes on from the first half (shape.ts) and has no end: the arm ends only once the claw is dead.
// One finger of the giant's free hand hunts him here. It never leaves the picture, it follows him wherever he climbs, and the raw flesh between its jaws can always be hurt; twice as much while it hangs there spent.
// It plays with him first: it slides in close to his back and out again, slowly, and none of that touches him. What is meant can be told from it: it draws back further than it ever does in play, its jaws snap shut, and it goes quite still. Then it stabs at where he is going, and if it has missed it tears on through the skin after him, so that one step aside is not enough: he has to keep running, or to have gone the other way.
// Three tempers, each a resting point: patient, then it lies with quick stabs that stop short, then it strikes again and again. And each time it drives its point into the arm it opens the arm, and lava bats burst out of the hole (Bats.ts): dodging it has a price, and killing them in time buys calm.
import { LEVELS, clamp, ease, harm, touches, type Event, type Level, type Target } from '../../combat';
import { missed } from '../../clear';
import { from as held } from './Scythe';
import { BAT, bat, flutter, spit, type Bat, type Spit } from './Bats';
import { FLANK, SCYTHE } from './shape';
/** How far out from the skin the middle of his body hangs. */
export const OFF = 17;
/** wait: how far out its point hangs while it only watches. follow: how fast it can climb after him. */
export const PROWL = { wait: 104, lasts: 1.15, follow: 120 };
/** The slow game: in to `to`, held there, out again. */
export const TEASE = { in: 0.8, held: 0.34, out: 0.5, to: 45 };
/** The quick one. */
export const FAKE = {
  draw: 0.2,
  thrust: 0.07,
  held: 0.06,
  every: 0.46,
  back: 122,
  to: 47,
};
/** The blow that is meant. warn: from the first sign; lock: so long before it, it goes still and no longer follows. again: the same for a blow straight after another. */
export const STAB = {
  warn: 1.12,
  lock: 0.66,
  again: 0.86,
  lockAgain: 0.5,
  back: 138,
  thrust: 0.09,
  hurts: 0.12,
  stuck: 0.34,
  r: 14,
};
/** Then it tears on along the skin: how far, and how fast. He climbs 67, sprints 96, and sinks 91. */
export const REAP = { far: 84, speed: 118, r: 13 };
/** How long it hangs there, and comes out again. */
export const SPENT = { lasts: 1.35, last: 1.7, free: 0.55 };
/** Further than this it doesn't let him out of its reach: it wrenches itself loose. */
const FAR = 135;
/** What each temper stands: a second of rifle fire is 12. */
export const LIFE = [150, 190, 215],
  FLESH = { r: 25, spent: 2 };
/** What it does, temper by temper: how it plays, how often, how many blows follow, and whether they tear. */
export interface Turn {
  play: 'tease' | 'fake';
  n: number;
  blows: number;
  reaps: boolean;
}
const turn = (play: Turn['play'], n: number, blows = 1, reaps = true): Turn => ({ play, n, blows, reaps });
export const PLAN: Turn[][] = [
  [turn('tease', 2, 1, false), turn('tease', 1), turn('tease', 3), turn('tease', 2)],
  [turn('fake', 2), turn('tease', 1), turn('fake', 4), turn('fake', 1)],
  [turn('tease', 1, 2), turn('fake', 3, 2), turn('fake', 1, 3)],
];
/** How many bats a wound lets out, and how many there can be at once, temper by temper. */
export const BROOD = [1, 2, 2],
  BATS = [2, 3, 4];
/** Seconds from one bat to the next out of the same hole. */
const AFTER = 0.17;
/** Once it is dead there is so much left to climb, in peace. */
export const LEFT = 250;
export type Mode =
  'come' | 'prowl' | 'tease' | 'fake' | 'rear' | 'stuck' | 'reap' | 'spent' | 'free' | 'writhe' | 'dead';
export class Flank {
  mode: Mode = 'come';
  /** Seconds in this mode. */
  t = 0;
  /** Its point: how far out from the skin, and how high. */
  out = 260;
  y = FLANK + 120;
  lean = 0.06;
  open = 0.4;
  hp: number;
  /** Shaken by a shot, 1 falling to 0. */
  hurt = 0;
  /** It is being snapped off, until Ascent has shown it. */
  snap: {
    i: number;
    y: number;
    from: number;
    at: number;
    open: number;
    lean: number;
    stuck: boolean;
  } | null = null;
  /** Where what is left of it hangs in the arm for good. */
  spoils: { y: number }[] = [];
  /** Where the climb ends, once that is settled. */
  goal = Infinity;
  done = false;
  bats: Bat[] = [];
  /** A hole that still lets bats out: where, how many, and when the next one comes. */
  private nest = { y: 0, n: 0, t: 0 };
  /** Until a bat may spit again. */
  private turnOf = 0;
  spits: Spit[] = [];
  /** Holes that it has left, and the furrows it tore. */
  holes: { y: number; t: number; id: number; big?: boolean }[] = [];
  tears: { a: number; b: number; t: number }[] = [];
  /** Which of its turns this is, and how many blows are left of it. */
  count = 0;
  private blows = 0;
  private reaps = false;
  private way = 1;
  private torn = 0;
  private start = 0;
  /** How fast he climbs, smoothed, and where he was. */
  private speed = 0;
  private was = NaN;
  private born = 0;
  constructor(
    readonly level: Level,
    /** Its temper, 0 to 2. */
    public rest = 0,
    /** Where the first wound is, the one it tore in its rage. */
    wound = FLANK + 62,
  ) {
    this.hp = LIFE[rest];
    this.y = wound + 60;
    this.holes.push({ y: wound, t: 9, id: 0, big: true });
    this.opens(wound, BATS[rest]);
  }
  /** What has burst out while the arm turned is here already. */
  takes(bats: Bat[]) {
    if (!bats.length) return;
    this.bats = bats;
    this.born = bats.length + 1;
    this.nest.n = 0;
  }
  private opens(y: number, n: number) {
    this.nest = {
      y,
      n: Math.min(n, BATS[this.rest] - this.bats.length),
      t: 0.06,
    };
  }
  /** A new try at the same temper. */
  again(y: number) {
    Object.assign(this, {
      mode: 'come',
      t: 0,
      out: 260,
      y: y + 90,
      lean: 0.06,
      open: 0.4,
      hurt: 0,
      snap: null,
      bats: [],
      spits: [],
      count: 0,
      speed: 0,
      was: NaN,
      turnOf: 0,
    });
    this.nest.n = 0;
    this.hp = LIFE[this.rest];
  }
  get dead() {
    return this.mode === 'dead';
  }
  soft = (x: number, y: number) => x > -40 && y < this.goal;
  /** Where its raw flesh is. */
  get joint(): [number, number, number] | null {
    if (this.dead || this.mode === 'come') return null;
    const [x, y] = held(SCYTHE.gum, this.lean, this.open);
    return [5 - this.out + x, this.y + y, FLESH.r];
  }
  /** It hangs in the arm and can't get out at once. */
  get spent() {
    return this.mode === 'spent' || this.mode === 'stuck';
  }
  private get turn() {
    const p = PLAN[this.rest];
    return p[this.count % p.length];
  }
  /** From the first sign to the blow, and the still part of it. */
  get sign(): [number, number] {
    const k = LEVELS[this.level].warn,
      first = this.blows === this.turn.blows;
    return first ? [STAB.warn * k, STAB.lock * k] : [STAB.again * k, STAB.lockAgain * k];
  }
  private go(m: Mode) {
    this.mode = m;
    this.t = 0;
    this.start = this.out;
  }
  /** It climbs after him. */
  private follow(dt: number, to: number, quick = PROWL.follow, pull = 9) {
    const d = to - this.y;
    /* Whoever gets away from it has it after him all the faster: it never falls out of the picture. */
    quick = Math.max(quick, Math.abs(d) * 2.6);
    this.y += clamp(d * Math.min(1, dt * pull), -quick * dt, quick * dt);
  }
  /** How it holds itself. Its jaws never shut over the flesh, but for the moment before a blow. */
  private pose(dt: number, lean: number, open: number, k = 9) {
    const q = Math.min(1, dt * k);
    this.lean += (lean - this.lean) * q;
    this.open += (open - this.open) * q;
  }
  step(dt: number, h: Target, alive: boolean, events: Event[]) {
    const say = (kind: string, x = h.x, y = h.y + 20) => events.push({ kind, x, y }),
      L = LEVELS[this.level],
      at = h.y + 23;
    for (const o of this.holes) o.t += dt;
    for (const o of this.tears) o.t += dt;
    if (this.was === this.was)
      this.speed += (clamp((h.y - this.was) / dt, -130, 130) - this.speed) * Math.min(1, dt * 7);
    this.was = h.y;
    this.hurt = Math.max(0, this.hurt - dt * 5);
    this.air(dt, h, alive, events);
    for (const q of h.shots) if (!q.dead && q.x > 4) q.dead = true;
    if (this.dead) {
      if (h.y >= this.goal - 40 && alive) this.done = true;
      return;
    }
    const was = this.t,
      u = (this.t += dt),
      now = (q: number) => was < q && u >= q,
      look = clamp((at - this.y) / 260, -0.16, 0.16),
      breath = 0.05 * Math.sin(u * 3.1);
    if (this.mode === 'come') {
      if (was === 0) say('handNear', -140, this.y);
      this.out = 260 + (PROWL.wait - 260) * ease(u / 1.1);
      this.follow(dt, at);
      this.pose(dt, 0.02, 0.55);
      if (u > 1.1) this.go('prowl');
    } else if (this.mode === 'prowl') {
      /* It watches him, and its jaws work. */
      this.out += (PROWL.wait + 7 * Math.sin(u * 2.3) - this.out) * Math.min(1, dt * 5);
      this.follow(dt, at);
      const chew = Math.max(0, Math.sin(u * 17)) * (u % 1.9 > 1.35 ? 0.2 : 0);
      this.pose(dt, 0.04 + look + breath, 0.5 + breath - chew, 12);
      if (u > PROWL.lasts * (0.5 + 0.5 * L.rest) && alive) {
        this.blows = this.turn.blows;
        this.reaps = this.turn.reaps;
        this.go(this.turn.play);
        say('beckon', -120, this.y);
      }
    } else if (this.mode === 'tease') {
      const T = TEASE,
        long = T.in + T.held + T.out,
        v = u % long,
        near = ease(v / T.in) * (1 - ease((v - T.in - T.held) / T.out));
      if (Math.floor(u / long) >= this.turn.n) this.go('rear');
      else {
        this.out = PROWL.wait + (T.to - PROWL.wait) * near + 1.6 * Math.sin(u * 23) * near;
        this.follow(dt, at);
        this.pose(dt, 0.04 + look, 0.5 + 0.3 * near, 7);
        if (
          Math.floor(was / long) < Math.floor((u - T.in * 0.55) / long + 1) &&
          v - dt < T.in * 0.55 &&
          v >= T.in * 0.55
        )
          say('feint', -80, this.y);
      }
    } else if (this.mode === 'fake') {
      const F = FAKE,
        k = Math.floor(u / F.every),
        v = u - k * F.every,
        a = F.draw + F.thrust + F.held;
      if (k >= this.turn.n) this.go('rear');
      else {
        this.out =
          v < F.draw
            ? this.start + (F.back - this.start) * ease(v / (F.draw * 0.8))
            : v < a
              ? F.back + (F.to - F.back) * clamp((v - F.draw) / F.thrust, 0, 1) ** 2
              : F.to + (PROWL.wait - F.to) * ease((v - a) / (F.every - a));
        if (v + dt >= F.every) this.start = PROWL.wait;
        this.follow(dt, at, 150);
        this.pose(dt, 0.04 + look, v < F.draw ? 0.75 : 0.4, 20);
        if (v - dt < F.draw && v >= F.draw) say('feint', -60, this.y);
      }
    }
    if (this.mode === 'rear') this.rear(dt, h, at, now, say);
    else if (this.mode === 'stuck') {
      this.out = 0;
      /* Its blade lies as flat as it can, so that it is seen to miss whoever it misses. */
      this.pose(dt, 0.16, 0.7, 14);
      if (this.t < STAB.hurts && touches(h, h.x, this.y, STAB.r)) h.blow(h.x - 20, 'The claw');
      if (this.t > STAB.stuck) {
        this.blows--;
        if (this.reaps && !this.blows) {
          this.way = Math.sign(at - this.y) || 1;
          this.torn = 0;
          this.tears.push({ a: this.y, b: this.y, t: 0 });
          if (this.tears.length > 6) this.tears.shift();
          say('nailDrag', -4, this.y);
          this.go('reap');
        } else if (this.blows) this.go('rear');
        else this.go('spent');
      }
    } else if (this.mode === 'reap') {
      const d = Math.min(REAP.far - this.torn, REAP.speed * ease((this.t + 0.05) / 0.18) * dt),
        o = this.tears[this.tears.length - 1];
      this.torn += d;
      this.y += d * this.way;
      if (o) o.b = this.y;
      this.pose(dt, 0.1 + 0.16 * this.way, 0.7, 12);
      /* Its blade lies across the air in front of the skin, so nobody gets past it out there either. */
      for (const x of [h.x, h.x - 26]) if (touches(h, x, this.y, REAP.r)) h.blow(h.x - 20, 'The claw tore on');
      if (this.torn >= REAP.far - 0.01) this.go('spent');
    } else if (this.mode === 'spent') {
      const pulls = Math.max(0, Math.sin(this.t * 9)) * ease(this.t / 0.4);
      this.out = 0;
      this.pose(dt, 0.08 - 0.07 * pulls, 0.95, 9);
      if (this.t > (this.turn.blows > 1 ? SPENT.last : SPENT.lasts) || (this.t > 0.5 && Math.abs(at - this.y) > FAR)) {
        say('handGone', -60, this.y);
        this.count++;
        this.go('free');
      }
    } else if (this.mode === 'free') {
      this.out = PROWL.wait * ease(this.t / SPENT.free) ** 1.3;
      this.follow(dt, at);
      this.pose(dt, 0.1, 0.5, 8);
      if (this.t > SPENT.free) this.go('prowl');
    } else if (this.mode === 'writhe') {
      /* It has had enough of this, and comes back angrier. */
      this.out = this.start + (118 - this.start) * ease(this.t / 0.35);
      this.follow(dt, at, 60);
      this.lean = 0.06 + 0.3 * Math.sin(this.t * 13) * Math.exp(-1.6 * this.t);
      this.open = 0.6 + 0.4 * Math.abs(Math.sin(this.t * 19));
      if (this.t > 1.7) this.go('prowl');
    }
    this.shot(h, alive, events);
  }
  /** It draws back, snaps its jaws shut, and holds its breath. */
  private rear(
    dt: number,
    h: Target,
    at: number,
    now: (q: number) => boolean,
    say: (k: string, x?: number, y?: number) => void,
  ) {
    const [warn, lock] = this.sign,
      u = this.t - warn;
    if (u < -lock)
      /* Where he will be if he goes on as he does, and a little low: down is his quickest way out. */ this.follow(
        dt,
        at - 7 + this.speed * (lock + 0.1),
        190,
      );
    if (now(warn - lock)) say('nailDraw', -STAB.back, this.y);
    const back = this.start + (STAB.back - this.start) * ease(this.t / (warn - lock * 0.8));
    this.out = back * (1 - clamp((u + STAB.thrust) / STAB.thrust, 0, 1) ** 2);
    if (u < -lock) this.pose(dt, -0.1, 0.95, 10);
    else this.pose(dt, u > -0.14 ? 0.06 : -0.16, 0.16, 26);
    if (u < 0) return;
    this.out = 0;
    say('nailIn', -4, this.y);
    this.holes.push({ y: this.y, t: 0, id: this.born++ });
    this.opens(this.y, BROOD[this.rest]);
    if (this.holes.length > 14) this.holes.splice(1, 1);
    if (!touches(h, h.x, this.y, STAB.r) && missed([this.y - at], STAB.r + 11, v => v) !== null)
      say('close', h.x, this.y);
    this.go('stuck');
    if (touches(h, h.x, this.y, STAB.r)) h.blow(h.x - 20, 'The claw');
  }
  private shot(h: Target, alive: boolean, events: Event[]) {
    const j = this.joint;
    if (!j || !alive) return;
    for (const s of h.shots)
      if (!s.dead && Math.hypot(s.x - j[0], s.y - j[1]) < j[2] + (s.wide ?? 0) + 3) {
        s.dead = true;
        this.hurt = 1;
        events.push({ kind: 'hit', x: s.x, y: s.y, deep: this.spent });
        if (this.mode === 'writhe') continue;
        this.hp -= harm(h, s) * (this.spent ? FLESH.spent : 1);
        if (this.hp > 0) continue;
        if (this.rest < LIFE.length - 1) {
          this.hp = LIFE[++this.rest];
          this.count = 0;
          this.spits = [];
          events.push({ kind: 'enraged', x: j[0], y: j[1] });
          this.go('writhe');
        } else this.breaks(h, events);
        return;
      }
  }
  /** One last blow into the arm, and there it stays. */
  private breaks(h: Target, events: Event[]) {
    const stuck = this.spent || this.mode === 'reap';
    this.hp = 0;
    this.snap = {
      i: 3,
      from: this.y,
      at: 5 - this.out,
      open: this.open,
      lean: this.lean,
      stuck,
      y: stuck ? this.y : h.y + 23 + 62,
    };
    for (const f of this.bats) {
      f.gone = true;
      events.push({ kind: 'enemyDie', x: f.x, y: f.y });
    }
    this.bats = [];
    this.nest.n = 0;
    this.spits = [];
  }
  /** While it is snapped off nothing else happens. */
  idle(dt: number) {
    for (const o of this.holes) o.t += dt;
    for (const o of this.tears) o.t += dt;
  }
  /** It is off. From here the arm has an end. */
  broken(y: number) {
    if (!this.snap) return;
    this.spoils.push({ y: this.snap.y });
    this.snap = null;
    this.mode = 'dead';
    this.goal = y + LEFT + 40;
  }
  /** What flies out there. None of them spits while the claw is not there. */
  private air(dt: number, h: Target, alive: boolean, events: Event[]) {
    const o = this.nest;
    if (o.n > 0 && (o.t -= dt) <= 0) {
      const place = BAT.at.findIndex((_, i) => !this.bats.some(f => f.place === i));
      if (place >= 0) this.bats.push(bat(this.born++, place, o.y));
      events.push({ kind: 'batOut', x: -4, y: o.y });
      o.n = place < 0 ? 0 : o.n - 1;
      o.t = AFTER;
    }
    this.turnOf -= dt;
    const calm = this.dead || !alive || this.mode === 'come' || this.mode === 'writhe';
    for (const f of this.bats) {
      const was = f.mode;
      flutter(f, h, this.level, dt, this.spits, events, this.turnOf <= 0, calm);
      if (was === 'hover' && f.mode === 'swell') this.turnOf = BAT.turns * LEVELS[this.level].rest;
    }
    for (const s of this.spits) spit(s, h, dt, events);
    this.bats = this.bats.filter(f => !f.gone);
    this.spits = this.spits.filter(s => !s.dead);
  }
}

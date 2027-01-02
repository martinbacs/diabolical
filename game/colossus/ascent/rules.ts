// The ascent, as rules only: no drawing, no clock, no chance. x is across the arm, y up along it (shape.ts).
// The giant has tipped its arm to shake him off, and he hangs on by his own claws. Its free hand reaches in from the right and stabs at him with its nails.
// The idea: a stab that misses still changes the wall. In flesh it opens a wound that pours fire down the arm below it. In bone it breaks a way through at once, where his rifle needs a while.
// And the arm is alive: its muscles tense and roll down it to shake him off, and he has to let go and leap over them. Whatever wound they roll over is pressed out once more, so where he lets the claw strike matters again later.
import { missed } from '../../clear';
import { LEVELS, clamp, ease, harm, touches, type Event, type Level, type Target } from '../../combat';
import { CLIMBER, climber, crawl, thrown, type Climber, type Look } from './Vermin';
import { HALF, LEDGE, PIECE, RESTS, ROWS, TALL, TOP } from './shape';
/** How high above his feet his claws hold on (Hero.cling). */
export const GRIP = 26;
/** One nail. It follows him, stands still `lock` seconds before the blow and is drawn back, strikes, and is stuck for `stuck` seconds. hurts: how long the blow itself lasts. r: how far from its point. */
export const NAIL = { warn: 1.25, lock: 0.52, hurts: 0.1, stuck: 1.35, lift: 0.55, r: 15, quick: 125 };
/** What one piece of bone stands from his weapons: eight shots of the rifle. */
export const BONE = 18;
/** The muscle that rolls down the arm. from: how far above him it begins. r: half of how wide the ridge is, in the picture too (mesh.frag.glsl). chest: it has to get this far in under him to shake him off, so it never counts before it is seen to touch him. far: how far below him it runs out. apart: seconds between two of them; the calm skin between is more than three times as high as he is. */
export const WAVE = { from: 235, speed: 165, r: 7, chest: 5, far: 190, apart: 1.05, high: 24 };
/** How far from its point a nail breaks bone. */
const BREAKS = { x: 29, y: 36 };
/** Fire that runs out of a wound in the flesh: when it begins, how fast it runs, how long it pours, how long a stream gets, half its width. */
export const POUR = { after: 0.3, speed: 105, long: 190, lasts: 1.9, r: 6 };
/** The comb: all its claws dig in above him and are dragged down the arm. above: where, from his hands. apart: from claw to claw; he fits between two. */
export const COMB = { above: 98, apart: 70, after: 0.42, speed: 190, far: 245, r: 13 };
/** Between two nails that strike together. */
export const APART = 88;
export interface Piece {
  row: number;
  x: number;
  y: number;
  /** Seconds since it broke, or -1. */
  off: number;
  look: number;
  hp: number;
  /** Shaken by a shot, 1 falling to 0. */
  hit: number;
}
export interface Nail {
  /** Which finger, 0 the lowest. */
  i: number;
  x: number;
  y: number;
  /** Where it strikes, from where he is. */
  dx: number;
  dy: number;
  /** Seconds until the blow is counted from here: under 0 it has not come yet. */
  t: number;
  warn: number;
  struck: boolean;
  /** How far it has been dragged, or -1 if it is not that kind. */
  drag: number;
  bone: boolean;
}
export interface Wound {
  x: number;
  y: number;
  t: number;
  /** In bone it stays dry. */
  dry: boolean;
  id: number;
  /** When it last began to pour, and how long the stream gets. */
  from: number;
  long: number;
}
export interface Wave {
  y: number;
  t: number;
  /** He has been hit by it, or it has passed him. */
  spent: boolean;
}
export type Kind = 'one' | 'three' | 'comb' | 'wave' | 'waves' | 'press';
/** What it has learnt, by how high he is. Each is met alone before it is mixed with what came before. */
export const PLAN: { from: number; kinds: Kind[] }[] = [
  { from: 130, kinds: ['one'] },
  { from: 372, kinds: ['wave', 'one', 'press', 'three'] },
  { from: 772, kinds: ['comb', 'wave', 'three', 'press'] },
  { from: 1032, kinds: ['waves', 'comb', 'press', 'three'] },
];
/** What climbs about on the wall, by how high he is: how many at once, the seconds from one to the next, and who, in turn. Each new kind comes first where it is new. */
export const CLIMBERS: { from: number; most: number; every: number; who: Look[] }[] = [
  { from: 40, most: 1, every: 3.2, who: ['spine'] },
  { from: 372, most: 2, every: 3.6, who: ['reaper', 'spine'] },
  { from: 772, most: 2, every: 2.9, who: ['hanged', 'reaper'] },
  { from: 1032, most: 3, every: 2.6, who: ['spine', 'hanged', 'reaper'] },
];
/** How far behind the lower edge of a rock it hides. */
const LURK = 2;
/** Seconds between two attacks. */
export const REST = 0.6;
export const pieces = (): Piece[] =>
  ROWS.flatMap(([y, a, b], row) =>
    Array.from({ length: b - a + 1 }, (_, n) => ({
      row,
      x: (a + n) * PIECE,
      y,
      off: -1,
      look: (row * 2 + n * 5 + 30) % 3,
      hp: BONE,
      hit: 0,
    })),
  );
/** How far out of the skin a nail stands, u seconds after the blow (before it, under 0). It hangs over him, is drawn back, and falls. */
export function out(u: number, warn: number, stuck = NAIL.stuck): number {
  if (u < 0) {
    const come = 1 - ease((u + warn) / 0.7);
    return (
      46 + 260 * come + 50 * ease((u + NAIL.lock) / 0.34) - (96 + 260 * come) * clamp((u + 0.09) / 0.09, 0, 1) ** 2
    );
  }
  return u < stuck ? 0 : 340 * ease((u - stuck) / NAIL.lift) ** 1.5;
}
/** How long a nail stays in: one that is dragged comes out when it has been dragged all the way. */
export const stuck = (n: Nail) => (n.drag < 0 ? NAIL.stuck : COMB.after + COMB.far / COMB.speed + 0.1);
export class Ascent {
  plates = pieces();
  nails: Nail[] = [];
  climbers: Climber[] = [];
  private nest = 2.2;
  private bred = 0;
  /** Which row of CLIMBERS they come from, and how many have come from it. */
  private brood = -1;
  private turn = 0;
  wounds: Wound[] = [];
  waves: Wave[] = [];
  kind: Kind | null = null;
  /** The highest rest he has reached. */
  rest = 0;
  done = false;
  /** His claws scrape over bone. */
  skids = false;
  private wait = 1.4;
  private count = 0;
  private stage = -1;
  private next = 0;
  private born = 0;
  private skid = 0;
  constructor(
    readonly level: Level = 'normal',
    rest = 0,
  ) {
    this.rest = rest;
    /* What he had passed is open when he starts further up. */
    for (const p of this.plates) if (p.y < RESTS[rest] && Math.abs(p.x) < PIECE) p.off = 99;
  }
  /** A new try: what is broken stays broken. */
  again() {
    this.nails = [];
    this.climbers = [];
    this.nest = 2.4;
    this.waves = [];
    this.wounds = this.wounds.filter(w => w.t > w.from + 3);
    this.wait = 1.6;
    this.kind = null;
  }
  /** Does the skin take his claws here? */
  soft = (x: number, y: number) =>
    Math.abs(x) < HALF &&
    y > LEDGE &&
    y < TOP &&
    !this.plates.some(p => p.off < 0 && Math.abs(x - p.x) <= PIECE / 2 && Math.abs(y - p.y) < TALL / 2);
  /** A leap ends under bone: it juts out. How high he can get here, if a piece is right over him. */
  roof(x: number, y: number): number {
    for (const p of this.plates)
      if (p.off < 0 && Math.abs(x - p.x) < PIECE / 2 + 3 && y + 38 > p.y - TALL / 2 && y + 20 < p.y)
        return p.y - TALL / 2 - 38;
    return Infinity;
  }
  floor = (x: number, y: number) =>
    y >= TOP - 8 && Math.abs(x) < HALF + 30 ? TOP : Math.abs(x) < HALF + 24 && y > LEDGE - 10 ? LEDGE : -Infinity;
  /** The fire under a wound: from, to, or null while nothing runs. */
  pour(w: Wound): [number, number] | null {
    const u = w.t - w.from - POUR.after;
    if (w.dry || u <= 0) return null;
    const head = Math.min(u * POUR.speed, w.long),
      tail = Math.max(0, u - POUR.lasts) * POUR.speed;
    return tail < head ? [w.y - head, w.y - tail] : null;
  }
  private begin(kind: Kind, h: Target, warn: number) {
    const sound = [0, 1, 2, 3],
      c = this.count,
      nail = (i: number, dx: number, dy: number, drag = -1): Nail => ({
        i,
        x: h.x + dx,
        y: h.y + GRIP + dy,
        dx,
        dy,
        t: 0,
        warn,
        struck: false,
        drag,
        bone: false,
      });
    if (kind === 'wave' || kind === 'waves') return [];
    if (kind === 'comb') {
      /* One of them always comes down right over him, so he has to get between two. */
      const over = 1 + (c % 2);
      return sound.map(i => nail(i, (i - over) * COMB.apart, COMB.above, 0));
    }
    if (kind === 'one' || kind === 'press') return [nail(sound[c % sound.length], 0, 0)];
    /* Every other time the hand comes half a step higher, so that he hangs between two. */
    const shift = c % 2 ? 0.5 : 0,
      at = (i: number) => (i - 1 - shift) * APART;
    return sound.filter(i => shift || i < 3).map(i => nail(i, 0, at(i)));
  }
  /** Whether a climber is on top of this rock. */
  private carries(p: { x: number; y: number; off: number }, c: Climber) {
    const up = c.y - p.y;
    /* its points hang further down than it reaches up */
    return p.off < 0 && Math.abs(c.x - p.x) < PIECE / 2 + 9 && up > -TALL / 2 - 26 && up < TALL / 2 + 14;
  }
  /** It hides behind a rock that is just coming into the picture, where he has to pass, if there is one. */
  private lurk(c: Climber, h: Target) {
    const free = this.plates
      .map((p, i) => ({ p, i, far: Math.abs(p.x - h.x) }))
      .filter(
        ({ p, i, far }) =>
          p.off < 0 &&
          p.y > h.y + 130 &&
          p.y < h.y + 235 &&
          far < 100 &&
          Math.abs(p.x) < 100 &&
          !this.climbers.some(o => o.den === i),
      )
      .sort((a, b) => a.far - b.far);
    /* Not always the nearest one. */
    const q = free[Math.min(free.length - 1, c.id % 3)];
    if (!q) return;
    c.mode = 'lurk';
    c.den = q.i;
    c.x = q.p.x;
    c.y = q.p.y - TALL / 2 + LURK;
  }
  /** They come from above and from below in turn, and keep away while the whole hand is at work. What shakes him off shakes them off too. */
  private vermin(dt: number, h: Target, alive: boolean, events: Event[]) {
    const k = CLIMBERS.reduce((a, c, i) => (h.y > c.from ? i : a), -1),
      C = CLIMBERS[k],
      /* One that only waits leaves room for another, but there are never more than three. */
      most = this.climbers.some(c => c.mode === 'lurk') ? Math.min(3, C?.most + 1) : C?.most;
    if (k >= 0 && alive && !this.done && h.y < TOP - 120 && this.kind !== 'comb' && this.climbers.length < most)
      if ((this.nest -= dt) <= 0) {
        if (this.brood !== k) {
          this.brood = k;
          this.turn = 0;
        }
        const n = this.bred++,
          look = C.who[this.turn++ % C.who.length],
          down = look === 'hanged' || n % 3 !== 1 || h.y < 200;
        const c = climber(
          n,
          [-70, 84, 20, -104, 60, -24][n % 6],
          h.y + (down ? CLIMBER.above : CLIMBER.below),
          down,
          look,
        );
        if (down && look !== 'hanged') this.lurk(c, h);
        this.climbers.push(c);
        this.nest = C.every * LEVELS[this.level].rest;
      }
    for (const c of this.climbers) {
      if (c.mode === 'climb' || c.mode === 'coil' || c.mode === 'rest') {
        if (this.waves.some(v => v.t > 0 && Math.abs(v.y - c.y) < WAVE.r + 5)) thrown(c, events);
        for (const n of this.nails) {
          const u = n.t - n.warn;
          if (u >= 0 && u < stuck(n) && Math.hypot(n.x - c.x, n.y - c.y) < NAIL.r + 6)
            thrown(c, events, (c.x - n.x) * 6);
        }
        for (const w of this.wounds) {
          const p = this.pour(w);
          if (p && Math.abs(w.x - c.x) < POUR.r + 6 && c.y > p[0] && c.y < p[1]) thrown(c, events);
        }
      }
      /* A rock that is shot away takes along whoever hides behind it. */
      if (c.den !== undefined) {
        const den = this.plates[c.den];
        if (den.off >= 0 && (c.mode === 'lurk' || c.mode === 'coil')) thrown(c, events);
        if (!this.carries(den, c)) c.den = undefined;
      }
      crawl(c, this.climbers, h, this.level, dt, events);
      const on = this.plates.some((p, i) => i !== c.den && this.carries(p, c));
      c.high += clamp((on ? 1 : 0) - c.high, -7 * dt, 7 * dt);
    }
    this.climbers = this.climbers.filter(c => !c.gone);
  }
  step(dt: number, h: Target, up: boolean, alive: boolean, events: Event[], clings = true) {
    const say = (kind: string, x = h.x, y = h.y + 20) => events.push({ kind, x, y }),
      L = LEVELS[this.level];
    for (const p of this.plates) {
      if (p.off >= 0) p.off += dt;
      p.hit = Math.max(0, p.hit - dt * 7);
    }
    // Bone: his claws only scrape.
    this.skids =
      up &&
      Math.abs(h.x) < HALF &&
      h.y + GRIP < TOP - 4 &&
      this.soft(h.x, h.y + GRIP) &&
      !this.soft(h.x, h.y + GRIP + 3);
    if (this.skids && (this.skid -= dt) <= 0) {
      this.skid = 0.24;
      say('skid', h.x, h.y + 38);
    }
    while (this.rest < RESTS.length - 1 && h.y > RESTS[this.rest + 1] && alive) this.rest++;
    // The muscles of the arm.
    for (const v of this.waves) {
      const was = v.y;
      v.t += dt;
      if (v.t < 0) continue;
      v.y -= WAVE.speed * dt;
      for (const w of this.wounds)
        if (!w.dry && w.y <= was && w.y > v.y && w.t > w.from + 2.6) {
          w.from = w.t - POUR.after;
          w.long = 105;
          say('pressed', w.x, w.y);
        }
      if (v.spent) continue;
      const d = v.y - h.y - 22;
      if (Math.abs(d) < WAVE.r + WAVE.chest && clings && alive) {
        v.spent = true;
        h.blow(h.x, 'The arm shook him off');
      } else if (d < -WAVE.r - WAVE.chest) {
        v.spent = true;
        if (!clings) say('over', h.x, h.y);
      }
    }
    this.waves = this.waves.filter(v => v.y > h.y - WAVE.far && v.y > LEDGE);
    // What climbs on it with him.
    this.vermin(dt, h, alive, events);
    // The fire.
    for (const w of this.wounds) {
      w.t += dt;
      const p = this.pour(w);
      if (!p) continue;
      if (w.t - dt <= w.from + POUR.after && !w.from) say('pour', w.x, w.y);
      const [x, y, a, b] = h.box;
      if (Math.abs(x - w.x) < POUR.r + a && y + b > p[0] && y - b < p[1] - 8) h.blow(w.x, 'Fire from a wound');
    }
    if (this.wounds.length > 24) this.wounds.shift();
    // The nails.
    for (const n of this.nails) {
      const was = n.t - n.warn;
      n.t += dt;
      if (n.t < 0) continue;
      if (n.t - dt < 0 || (was === -n.warn && n.t <= dt)) say('nailCome', n.x, n.y);
      const u = n.t - n.warn;
      if (u < -NAIL.lock) {
        const gx = h.x + n.dx - n.x,
          gy = h.y + GRIP - 3 + n.dy - n.y,
          l = Math.hypot(gx, gy),
          go = Math.min(1, ((NAIL.quick + l * 3) * dt) / (l || 1));
        n.x += gx * go;
        n.y += gy * go;
      } else if (was < -NAIL.lock) say('nailDraw', n.x, n.y);
      if (u >= 0 && !n.struck) {
        n.struck = true;
        const hit = this.plates.filter(
          p => p.off < 0 && Math.abs(p.x - n.x) < BREAKS.x && Math.abs(p.y - n.y) < BREAKS.y,
        );
        for (const p of hit) p.off = 0;
        n.bone = hit.length > 0;
        say(hit.length ? 'boneBreak' : 'nailIn', n.x, n.y);
        if (Math.abs(n.x) < HALF + 14)
          this.wounds.push({
            x: n.x,
            y: n.y,
            t: 0,
            dry: hit.length > 0,
            id: this.born++,
            from: 0,
            long: POUR.long,
          });
        const q = touches(h, n.x, n.y, NAIL.r)
          ? null
          : missed([Math.hypot(n.x - h.x, n.y - h.y - 23)], NAIL.r + 6, v => v);
        if (q !== null) say('close', n.x, n.y);
      }
      if (u >= 0 && u < NAIL.hurts && touches(h, n.x, n.y, NAIL.r)) h.blow(n.x, 'Nail');
      // Down the arm, through whatever is there.
      if (n.drag >= 0 && u > COMB.after && n.drag < COMB.far) {
        if (!n.drag) say('nailDrag', n.x, n.y);
        const d = Math.min(COMB.far - n.drag, COMB.speed * dt);
        n.drag += d;
        n.y -= d;
        for (const p of this.plates)
          if (p.off < 0 && Math.abs(p.x - n.x) < 22 && Math.abs(p.y - n.y) < 14) {
            p.off = 0;
            say('boneBreak', p.x, p.y);
          }
        if (touches(h, n.x, n.y, COMB.r)) h.blow(n.x - 20, 'Claws dragged down');
      }
    }
    // What his shots do to the bone: it cracks, and then it comes off.
    for (const q of h.shots)
      if (!q.dead)
        for (const p of this.plates)
          /* Over a rock with something on it the shots go past the rock, at that. */
          if (
            p.off < 0 &&
            !this.climbers.some(c => c.high > 0.4 && this.carries(p, c)) &&
            Math.abs(q.x - p.x) < PIECE / 2 &&
            Math.abs(q.y - p.y) < TALL / 2
          ) {
            q.dead = true;
            p.hp -= harm(h, q);
            p.hit = 1;
            say('chip', q.x, q.y);
            if (p.hp <= 0) {
              p.off = 0;
              say('boneBreak', p.x, p.y);
            }
            break;
          }
    this.nails = this.nails.filter(n => n.t - n.warn < stuck(n) + NAIL.lift);
    // What comes next.
    if (!this.nails.length && !this.waves.length) this.kind = null;
    const stage = PLAN.reduce((a, p, i) => (h.y > p.from ? i : a), -1);
    if (stage > this.stage) {
      /* Something new: it gets a breath of silence, and comes alone and first. */
      this.stage = stage;
      this.next = 0;
      this.wait = Math.max(this.wait, 1);
    }
    if (!this.kind && this.stage >= 0 && alive && !this.done && h.y < TOP - 30 && (this.wait -= dt) <= 0) {
      const kinds = PLAN[this.stage].kinds;
      this.kind = kinds[this.next++ % kinds.length];
      this.nails = this.begin(this.kind, h, NAIL.warn * L.warn);
      /* With a stab it arrives when the claw is stuck and he has just got out of its way. */
      const wave = (late: number): Wave => ({ y: h.y + 22 + WAVE.from, t: -late, spent: false });
      if (this.kind === 'wave') this.waves.push(wave(0));
      if (this.kind === 'waves') this.waves.push(wave(0), wave(WAVE.apart));
      if (this.kind === 'press') this.waves.push(wave(NAIL.warn * L.warn - 0.45));
      if (this.waves.length) say('flex', h.x, h.y + 100);
      this.count++;
      this.wait = REST * (0.6 + 0.5 * L.rest);
      if (this.nails.length) say('handNear', h.x + 60);
    }
    if (h.y >= TOP - 1 && alive && !this.done) {
      this.done = true;
      this.climbers = [];
      this.nails = [];
      this.waves = [];
    }
  }
}

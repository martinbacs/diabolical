// The ascent, as rules only: no drawing, no clock, no chance. x is across the arm, y up along it (shape.ts).
// The giant has tipped its arm to shake him off, and he hangs on by his own claws. Its free hand reaches in from the right and stabs at him with its nails.
// The idea: a stab that misses still changes the wall. In flesh it opens a wound that pours fire down the arm below it. In bone it breaks a way through, and some rows of bone leave no other way.
// So where he lets it strike matters, and he only has to work out that its claw can do what his can't.
import { missed } from '../../clear';
import { LEVELS, clamp, ease, harm, touches, type Event, type Level, type Target } from '../../combat';
import { HALF, LEDGE, PIECE, RESTS, ROWS, TALL, TOP } from './shape';
/** How high above his feet his claws hold on (Hero.cling). */
export const GRIP = 26;
/** One nail. It follows him, stands still `lock` seconds before the blow and is drawn back, strikes, and is stuck for `stuck` seconds. hurts: how long the blow itself lasts. r: how far from its point. */
export const NAIL = { warn: 1.5, lock: 0.62, hurts: 0.1, stuck: 1.35, lift: 0.55, r: 15, quick: 95 };
/** Shots into the raw joint of a nail that is stuck tear it off for good, two at most. */
export const JOINT = { hp: 60, r: 13, at: [30, 9] as [number, number], most: 2 };
/** How far from its point a nail breaks bone. */
const BREAKS = { x: 29, y: 36 };
/** Fire that runs out of a wound in the flesh: when it begins, how fast it runs, how long it pours, how long a stream gets, half its width. */
export const POUR = { after: 0.3, speed: 105, long: 190, lasts: 1.9, r: 6 };
/** The claws that are dragged out sideways towards the hand. */
export const DRAG = { after: 0.5, speed: 175, far: 215, r: 13 };
/** Between two nails that strike together. */
export const APART = 88;
export interface Piece {
  row: number;
  x: number;
  y: number;
  /** Seconds since it broke, or -1. */
  off: number;
  look: number;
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
  /** Torn off in this attack: seconds since. */
  torn: number;
}
export interface Wound {
  x: number;
  y: number;
  t: number;
  /** In bone it stays dry. */
  dry: boolean;
  id: number;
}
export type Kind = 'one' | 'three' | 'drag' | 'run';
/** What it has learnt, by how high he is. Each is met alone before it is mixed with what came before. */
export const PLAN: { from: number; kinds: Kind[] }[] = [
  { from: 175, kinds: ['one'] },
  { from: 335, kinds: ['three', 'one'] },
  { from: 560, kinds: ['drag', 'one', 'three'] },
  { from: 770, kinds: ['run', 'drag', 'three'] },
];
/** Seconds between two attacks. */
export const REST = 0.85;
export const pieces = (): Piece[] =>
  ROWS.flatMap(([y, a, b], row) =>
    Array.from({ length: b - a + 1 }, (_, n) => ({
      row,
      x: (a + n) * PIECE,
      y,
      off: -1,
      look: (row * 2 + n * 5 + 30) % 3,
    })),
  );
/** How far out of the skin a nail stands, u seconds after the blow (before it, under 0). It hangs over him, is drawn back, and falls. */
export function out(u: number, warn: number): number {
  if (u < 0) {
    const come = 1 - ease((u + warn) / 0.7);
    return (
      46 + 260 * come + 50 * ease((u + NAIL.lock) / 0.34) - (96 + 260 * come) * clamp((u + 0.09) / 0.09, 0, 1) ** 2
    );
  }
  return u < NAIL.stuck ? 0 : 340 * ease((u - NAIL.stuck) / NAIL.lift) ** 1.5;
}
export class Ascent {
  plates = pieces();
  nails: Nail[] = [];
  wounds: Wound[] = [];
  /** What each finger still holds out. */
  hp = [JOINT.hp, JOINT.hp, JOINT.hp, JOINT.hp];
  hurt = [0, 0, 0, 0];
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
    this.wounds = this.wounds.filter(w => w.t > 3);
    this.wait = 1.6;
    this.kind = null;
    this.hp = this.hp.map(v => (v > 0 ? JOINT.hp : v));
  }
  get torn() {
    return this.hp.filter(v => v <= 0).length;
  }
  /** Does the skin take his claws here? */
  soft = (x: number, y: number) =>
    Math.abs(x) < HALF &&
    y > LEDGE &&
    y < TOP &&
    !this.plates.some(p => p.off < 0 && Math.abs(x - p.x) <= PIECE / 2 && Math.abs(y - p.y) < TALL / 2);
  floor = (x: number, y: number) =>
    y >= TOP - 8 && Math.abs(x) < HALF + 30 ? TOP : Math.abs(x) < HALF + 24 && y > LEDGE - 10 ? LEDGE : -Infinity;
  /** The fire under a wound: from, to, or null while nothing runs. */
  pour(w: Wound): [number, number] | null {
    const u = w.t - POUR.after;
    if (w.dry || u <= 0) return null;
    const head = Math.min(u * POUR.speed, POUR.long),
      tail = Math.max(0, u - POUR.lasts) * POUR.speed;
    return tail < head ? [w.y - head, w.y - tail] : null;
  }
  /** What his shots can hurt: the joint behind a nail that is stuck. */
  joint(n: Nail): [number, number, number] | null {
    const u = n.t - n.warn;
    return n.struck && u < NAIL.stuck && n.torn < 0 && this.torn < JOINT.most && n.drag <= 0
      ? [n.x + JOINT.at[0], n.y + JOINT.at[1], JOINT.r]
      : null;
  }
  private begin(kind: Kind, h: Target, warn: number) {
    const sound = this.hp.flatMap((v, i) => (v > 0 ? [i] : [])),
      c = this.count,
      nail = (i: number, dx: number, dy: number, late = 0, drag = -1): Nail => ({
        i,
        x: h.x + dx,
        y: h.y + GRIP + dy,
        dx,
        dy,
        t: -late,
        warn,
        struck: false,
        drag,
        bone: false,
        torn: -1,
      });
    if (kind === 'one') return [nail(sound[c % sound.length], 0, 0)];
    /* Every finger has its place in the hand, and where one is torn off there is room for good. Every other time the hand comes half a step higher, so that he hangs between two. */
    const shift = c % 2 ? 0.5 : 0,
      at = (i: number) => (i - 1 - shift) * APART;
    if (kind === 'three') return sound.filter(i => shift || i < 3).map(i => nail(i, 0, at(i)));
    if (kind === 'drag') return sound.filter(i => shift || i < 3).map(i => nail(i, -74, at(i), 0, 0));
    return Array.from({ length: 5 }, (_, n) => ({
      ...nail(sound[n % sound.length], 0, 0, n * 0.52),
      warn: warn * 0.8,
    }));
  }
  step(dt: number, h: Target, up: boolean, alive: boolean, events: Event[]) {
    const say = (kind: string, x = h.x, y = h.y + 20) => events.push({ kind, x, y }),
      L = LEVELS[this.level];
    for (const p of this.plates) if (p.off >= 0) p.off += dt;
    this.hurt = this.hurt.map(v => Math.max(0, v - dt * 5));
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
    // The fire.
    for (const w of this.wounds) {
      w.t += dt;
      const p = this.pour(w);
      if (!p) continue;
      if (w.t - dt <= POUR.after) say('pour', w.x, w.y);
      const [x, y, a, b] = h.box;
      if (Math.abs(x - w.x) < POUR.r + a && y + b > p[0] && y - b < p[1] - 8) h.blow(w.x, 'Fire from a wound');
    }
    if (this.wounds.length > 24) this.wounds.shift();
    // The nails.
    for (const n of this.nails) {
      const was = n.t - n.warn;
      n.t += dt;
      if (n.torn >= 0) n.torn += dt;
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
        if (Math.abs(n.x) < HALF + 14) this.wounds.push({ x: n.x, y: n.y, t: 0, dry: hit.length > 0, id: this.born++ });
        const q = touches(h, n.x, n.y, NAIL.r)
          ? null
          : missed([Math.hypot(n.x - h.x, n.y - h.y - 23)], NAIL.r + 6, v => v);
        if (q !== null) say('close', n.x, n.y);
      }
      if (u >= 0 && u < NAIL.hurts && touches(h, n.x, n.y, NAIL.r)) h.blow(n.x, 'Nail');
      // It takes its claws back the way they came, through whatever is there.
      if (n.drag >= 0 && u > DRAG.after && n.drag < DRAG.far) {
        if (!n.drag) say('nailDrag', n.x, n.y);
        const d = Math.min(DRAG.far - n.drag, DRAG.speed * dt);
        n.drag += d;
        n.x += d;
        for (const p of this.plates)
          if (p.off < 0 && Math.abs(p.x - n.x) < 12 && Math.abs(p.y - n.y) < BREAKS.y - 8) {
            p.off = 0;
            say('boneBreak', p.x, p.y);
          }
        if (touches(h, n.x, n.y, DRAG.r)) h.blow(n.x - 20, 'Claws dragged out');
      }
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
              say('nailTorn', n.x, n.y);
              this.wait = Math.max(this.wait, 1.6);
              break;
            }
          }
    }
    this.nails = this.nails.filter(n => n.t - n.warn < NAIL.stuck + NAIL.lift && n.torn < 1.4);
    // What comes next.
    if (!this.nails.length) this.kind = null;
    const stage = PLAN.reduce((a, p, i) => (h.y > p.from ? i : a), -1);
    if (stage > this.stage) {
      /* Something new: it gets a breath of silence, and comes alone and first. */
      this.stage = stage;
      this.next = 0;
      this.wait = Math.max(this.wait, 1);
    }
    if (!this.nails.length && this.stage >= 0 && alive && !this.done && h.y < TOP - 30 && (this.wait -= dt) <= 0) {
      const kinds = PLAN[this.stage].kinds;
      this.kind = kinds[this.next++ % kinds.length];
      this.nails = this.begin(this.kind, h, NAIL.warn * L.warn);
      this.count++;
      this.wait = REST * (0.6 + 0.5 * L.rest);
      say('handNear', h.x + 60);
    }
    if (h.y >= TOP - 1 && alive && !this.done) {
      this.done = true;
      this.nails = [];
    }
  }
}

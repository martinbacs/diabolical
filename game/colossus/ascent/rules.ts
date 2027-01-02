// The ascent, as rules only: no drawing, no clock, no chance. x is across the arm, y up along it (shape.ts).
// The giant has tipped its arm to shake him off, and he hangs on by his own claws. Its free hand reaches in from the right and stabs at him with its nails.
// The idea: a stab that misses still changes the wall. In flesh it opens a wound that pours fire down the arm below it. In bone it breaks a way through at once, where his rifle needs a while.
// It plays with him before it means it: it taps the skin beside him and stabs at the air over his back. Only a claw that is drawn back high and burns is meant.
// And the arm is alive: its muscles tense and roll down it to shake him off, and he has to let go and leap over them. Whatever wound they roll over is pressed out once more, so where he lets the claw strike matters again later.
// At the end it loses its temper, because it cannot get him: it stabs everywhere, faster and faster, goes quite still, and drives its claw so deep into its own arm that the arm throws itself round (Ascent.ts). There the arm goes on for as long as the rage lasts.
import { missed } from '../../clear';
import { LEVELS, clamp, ease, harm, touches, type Event, type Level, type Target } from '../../combat';
import { KEPT } from '../../life';
import { HALF, LEDGE, PIECE, RESTS, ROWS, TALL } from './shape';
/** How high above his feet his claws hold on (Hero.cling). */
export const GRIP = 26;
/** One nail. It follows him, stands still `lock` seconds before the blow and is drawn back, strikes, and is stuck for `stuck` seconds. hurts: how long the blow itself lasts. r: how far from its point. */
export const NAIL = {
  warn: 1.25,
  lock: 0.52,
  hurts: 0.1,
  stuck: 1.35,
  lift: 0.55,
  r: 15,
  quick: 125,
  come: 0.7,
};
/** Its game: one tap or thrust after another, each so many seconds long. */
export const PLAY = { every: 0.6, in: 0.34, held: 0.5, out: 0.72 };
/** The same claw again, straight after: it is drawn back no further than it has to be. high: how far out of the skin it turns round. */
export const AGAIN = {
  warn: 0.78,
  lock: 0.46,
  stuck: 0.26,
  lift: 0.3,
  high: 92,
};
/** What it does in its rage, each with an answer of its own.
 * stab: at him. Step aside.
 * hover: drawn back over him, and it waits and still follows, cold. Whoever steps aside too early is followed. Only when it burns and goes still has it chosen.
 * rip: it digs in at one edge of the arm, at the height where he will be if he goes on as he does, and tears across all of it. Side to side is no help: get off its height, or leap.
 * roll: the muscle of the arm, in the middle of everything.
 * open: a stab that gets stuck. Its jaws gape, and the raw flesh between them can be shot. */
export type Strike = 'stab' | 'hover' | 'rip' | 'roll' | 'open';
/** Its rage looks like madness, but it strikes one blow at a time. from: how high up. combos: what comes, and when it strikes, in seconds from the start of the combo. hush: how still it goes before the last stab. hp: what the flesh stands before it has had enough; a second of rifle fire is 12. */
export const RAGE = {
  from: 2350,
  combos: [
    [
      ['stab', 1.3],
      ['stab', 2.25],
      ['rip', 3.5],
      ['open', 5.9],
    ],
    [
      ['rip', 1.3],
      ['hover', 3.3],
      ['roll', 4.3],
      ['rip', 5.5],
      ['open', 7.8],
    ],
    [
      ['hover', 1.5],
      ['rip', 2.6],
      ['rip', 4.1],
      ['stab', 5.5],
      ['roll', 6.3],
      ['hover', 7.3],
      ['open', 8.4],
    ],
  ] as [Strike, number][][],
  hp: 44,
  hush: 1,
  warn: 1.2,
  lock: 0.8,
  hover: 0.6,
  stuck: 0.16,
  open: 2,
  lift: 0.26,
  show: { warn: 0.74, lock: 0.46 },
  last: { warn: 2.3, lock: 1.05, r: 25, size: 1.55, turns: 0.75 },
};
/** The tear across the arm. wait: how long it only strains in the skin first. lead: so much of the time until it reaches him it thinks ahead. */
export const RIP = { lock: 0.5, wait: 0.5, speed: 330, edge: HALF - 16, r: 13, lead: 1.1 };
const TEARS = (2 * RIP.edge) / RIP.speed;
/** How near a shot has to come to its raw flesh, while it is stuck and gapes. */
export const GAPE = 20;
/** Where the ones for show land, from where he is: behind him as he is driven, high above him or far below. Never nearer than FAR. */
const SHOW: [number, number][] = [
  [-112, 30],
  [-40, 112],
  [-126, -44],
  [64, 124],
  [-104, 74],
  [-24, -108],
  [-90, 104],
];
/** What one piece of bone stands from his weapons: eight shots of the rifle. */
export const BONE = 18;
/** The muscle that rolls down the arm. from: how far above him it begins. r: half of how wide the ridge is, in the picture too (mesh.frag.glsl). chest: it has to get this far in under him to shake him off, so it never counts before it is seen to touch him. far: how far below him it runs out. apart: seconds between two of them; the calm skin between is more than three times as high as he is. */
export const WAVE = {
  from: 235,
  speed: 165,
  r: 7,
  chest: 5,
  far: 190,
  apart: 1.05,
  high: 24,
};
/** How far from its point a nail breaks bone. */
const BREAKS = { x: 29, y: 36 };
/** Fire that runs out of a wound in the flesh: when it begins, how fast it runs, how long it pours, how long a stream gets, half its width. */
export const POUR = { after: 0.3, speed: 105, long: 190, lasts: 1.9, r: 6 };
/** The comb: all its claws dig in above him and are dragged down the arm. above: where, from his hands. apart: from claw to claw; he fits between two. */
export const COMB = {
  above: 98,
  apart: 70,
  after: 0.42,
  speed: 190,
  far: 245,
  r: 13,
};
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
  /** Its own lock, seconds in the skin, way out and reach: a quick one has less of all. */
  lock: number;
  stuck: number;
  lift: number;
  r: number;
  /** How it plays first: across and up from him, and how near to the skin it comes. */
  plays: [number, number, number][];
  /** It has just been pulled out, so it starts from close by. */
  near: boolean;
  /** How many blows follow with the same claw. */
  left: number;
  /** The one that ends it all. */
  last: boolean;
  wild: boolean;
  /** It comes from straight above and not from the right, so that its finger never hides him. */
  above: boolean;
  /** It lands far from him, and only looks mad. */
  show: boolean;
  /** Seconds that it hangs drawn back before it has chosen. */
  hold: number;
  /** The way it tears across the arm, and how far it has: 0 for one that doesn't. */
  rip: number;
  torn: number;
  /** Its jaws gape while it is stuck. */
  soft: boolean;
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
  /** Too shallow to bleed. */
  shut?: boolean;
  big?: boolean;
}
export interface Wave {
  y: number;
  t: number;
  /** He has been hit by it, or it has passed him. */
  spent: boolean;
}
export type Kind =
  'one' | 'twice' | 'thrice' | 'three' | 'comb' | 'wave' | 'waves' | 'swell' | 'press' | 'crush' | 'rage';
/** What it has learnt, by how high he is. Each is met alone before it is mixed with what came before. */
export const PLAN: { from: number; kinds: Kind[] }[] = [
  { from: 130, kinds: ['one', 'wave', 'one'] },
  { from: 472, kinds: ['waves', 'twice', 'press', 'three', 'wave', 'one'] },
  { from: 1082, kinds: ['comb', 'swell', 'twice', 'press', 'three', 'waves'] },
  { from: 1712, kinds: ['crush', 'thrice', 'swell', 'comb', 'press'] },
  { from: RAGE.from, kinds: ['rage'] },
];
/** When the muscles come, in seconds from the first. The last of three lets him wait for it. */
export const ROLLS: Partial<Record<Kind, number[]>> = {
  wave: [0],
  waves: [0, WAVE.apart],
  swell: [0, WAVE.apart, 2.75],
  press: [0],
  crush: [0, WAVE.apart],
};
/** How it plays before a blow that is meant, crueller the higher he is. */
const PLAYS: [number, number, number][][] = [
  [],
  [[36, 6, 2]],
  [
    [-36, 8, 2],
    [34, -6, 2],
  ],
  [[0, 4, 24]],
  [
    [38, 2, 2],
    [0, 4, 24],
  ],
  [
    [-34, 12, 2],
    [36, 4, 2],
    [0, 4, 22],
  ],
  [
    [0, 4, 26],
    [0, 4, 20],
  ],
];
const CRUEL = [
  [0, 1, 2],
  [3, 1, 4, 2],
  [4, 6, 2, 5],
  [5, 3, 6, 4],
];
/** Seconds between two attacks. */
export const REST = 0.5;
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
/** How long it only plays, before the first sign that it means it. */
const played = (n: Nail) => n.plays.length * PLAY.every;
/** Which of its games it is at, and how far into it, 0 to 1. Null once it means it. */
export function playing(n: Nail): [number, number] | null {
  const v = (n.t - (n.near ? 0 : NAIL.come)) / PLAY.every;
  return v >= 0 && v < n.plays.length ? [Math.floor(v), v % 1] : null;
}
/** How far out of the skin a nail stands. It hangs over him, plays with him, is drawn back, and falls. */
export function out(n: Nail): number {
  const u = n.t - n.warn;
  if (u < 0) {
    const come = n.near ? 0 : 1 - ease(n.t / Math.min(NAIL.come, n.warn - n.lock - n.hold)),
      rest = n.near ? AGAIN.high : 46,
      high = n.last ? 190 : 96,
      p = playing(n),
      dip = p
        ? (rest - n.plays[p[0]][2]) *
          ease((p[1] - PLAY.in) / 0.14) *
          (1 - ease((p[1] - PLAY.held) / (PLAY.out - PLAY.held)))
        : 0;
    return (
      rest -
      dip +
      260 * come +
      (high - rest) * ease((u + n.lock + n.hold) / 0.34) -
      (high + 260 * come) * clamp((u + 0.09) / 0.09, 0, 1) ** 2
    );
  }
  const w = u - stuck(n);
  if (w < 0) return 0;
  return n.left ? AGAIN.high * ease(w / n.lift) : 340 * ease(w / n.lift) ** 1.5;
}
/** How long a nail stays in: one that is dragged comes out when it has been dragged all the way. */
export const stuck = (n: Nail) =>
  n.rip ? RIP.wait + TEARS + 0.12 : n.drag < 0 ? n.stuck : COMB.after + COMB.far / COMB.speed + 0.1;
export class Ascent {
  plates = pieces();
  nails: Nail[] = [];
  wounds: Wound[] = [];
  waves: Wave[] = [];
  kind: Kind | null = null;
  /** The highest rest he has reached of those that are kept. */
  rest = 0;
  done = false;
  /** Seconds into its rage, or -1. */
  rage = -1;
  private wild = 0;
  /** Which way it tears next, and how fast he climbs, smoothed. */
  private tears = 1;
  private pace = 0;
  private was = NaN;
  /** How many times it has been stuck. */
  private caught = 0;
  /** What its flesh still stands, and how much it hurts right now. */
  flesh = RAGE.hp;
  pain = 0;
  /** What comes in its rage, and when. Worked out once, when it begins. */
  private score: { at: number; what: Strike | 'show' | 'roar' | 'last' }[] = [];
  /** His claws scrape over bone. */
  skids = false;
  private wait = 1.4;
  private count = 0;
  private stage = -1;
  private next = 0;
  private born = 0;
  private skid = 0;
  private played = 0;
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
    this.rage = -1;
    this.flesh = RAGE.hp;
    this.caught = 0;
    /* What comes depends on how high he hangs now, not on how far he got. */
    this.stage = -1;
    this.waves = [];
    this.wounds = this.wounds.filter(w => w.t > w.from + 3);
    this.wait = 1.6;
    this.kind = null;
  }
  /** Does the skin take his claws here? */
  soft = (x: number, y: number) =>
    Math.abs(x) < HALF &&
    y > LEDGE &&
    !this.plates.some(p => p.off < 0 && Math.abs(x - p.x) <= PIECE / 2 && Math.abs(y - p.y) < TALL / 2);
  /** A leap ends under bone: it juts out. How high he can get here, if a piece is right over him. */
  roof(x: number, y: number): number {
    for (const p of this.plates)
      if (p.off < 0 && Math.abs(x - p.x) < PIECE / 2 + 3 && y + 38 > p.y - TALL / 2 && y + 20 < p.y)
        return p.y - TALL / 2 - 38;
    return Infinity;
  }
  floor = (x: number, y: number) => (Math.abs(x) < HALF + 24 && y > LEDGE - 10 ? LEDGE : -Infinity);
  /** The fire under a wound: from, to, or null while nothing runs. */
  pour(w: Wound): [number, number] | null {
    const u = w.t - w.from - POUR.after;
    if (w.dry || w.shut || u <= 0) return null;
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
        lock: NAIL.lock,
        stuck: NAIL.stuck,
        lift: NAIL.lift,
        r: NAIL.r,
        plays: [],
        near: false,
        left: 0,
        last: false,
        wild: false,
        above: drag >= 0,
        show: false,
        hold: 0,
        rip: 0,
        torn: 0,
        soft: false,
      });
    if (kind === 'wave' || kind === 'waves' || kind === 'swell' || kind === 'rage') return [];
    if (kind === 'comb') {
      /* One of them always comes down right over him, so he has to get between two. */
      const over = 1 + (c % 2);
      return sound.map(i => nail(i, (i - over) * COMB.apart, COMB.above, 0));
    }
    if (kind === 'one' || kind === 'twice' || kind === 'thrice') {
      const n = nail(sound[c % sound.length], 0, 0),
        cruel = CRUEL[Math.min(this.stage, CRUEL.length - 1)];
      n.plays = PLAYS[cruel[this.played++ % cruel.length]];
      n.warn += played(n);
      n.left = kind === 'one' ? 0 : kind === 'twice' ? 1 : 2;
      if (n.left) n.stuck = AGAIN.stuck;
      return [n];
    }
    if (kind === 'press' || kind === 'crush') return [nail(sound[c % sound.length], 0, 0)];
    /* Every other time the hand comes half a step higher, so that he hangs between two. */
    const shift = c % 2 ? 0.5 : 0,
      at = (i: number) => (i - 1 - shift) * APART;
    return sound.filter(i => shift || i < 3).map(i => nail(i, 0, at(i)));
  }
  /** When everything in its rage begins. The signs are shorter the harder the game, and so are the gaps. */
  private compose() {
    const R = RAGE,
      w = LEVELS[this.level].warn,
      k = 0.4 + 0.6 * w,
      out: typeof this.score = [{ at: 0, what: 'roar' }];
    let from = 0.6;
    R.combos.forEach((combo, i) => {
      for (const [what, at] of combo) {
        const sign = what === 'roll' ? WAVE.from / WAVE.speed : (what === 'hover' ? R.warn + R.hover : R.warn) * w;
        out.push({ at: from + Math.max(0, at * k - sign), what });
        /* The mad ones land where he is not, a little after the one that was meant. */
        if (what === 'stab' || what === 'hover')
          for (let j = 0; j <= Math.min(i, 1); j++) out.push({ at: from + at * k - 0.35 + 0.3 * j, what: 'show' });
      }
      from += combo[combo.length - 1][1] * k + R.open + 0.2;
      if (i < R.combos.length - 1) out.push({ at: from - 0.2, what: 'roar' });
    });
    out.push({ at: from + R.hush, what: 'last' });
    return out.sort((a, b) => a.at - b.at);
  }
  /** It cannot get him, and loses its temper: three combos, each ending with its claw stuck in the wall, then silence, then the one that goes too deep. */
  private raging(dt: number, h: Target, events: Event[]) {
    const was = this.rage,
      t = (this.rage += dt),
      R = RAGE,
      w = LEVELS[this.level].warn,
      say = (kind: string) => events.push({ kind, x: h.x, y: h.y + 100 }),
      claw = (i: number, dx: number, dy: number, warn: number, more: Partial<Nail>): Nail => ({
        i,
        x: clamp(h.x + dx, -HALF + 8, HALF - 8),
        y: h.y + GRIP + dy,
        dx,
        dy,
        t: 0,
        warn,
        struck: false,
        drag: -1,
        bone: false,
        lock: R.lock * w,
        stuck: R.stuck,
        lift: R.lift,
        r: NAIL.r,
        plays: [],
        near: false,
        left: 0,
        last: false,
        wild: true,
        above: false,
        show: false,
        hold: 0,
        rip: 0,
        torn: 0,
        soft: false,
        ...more,
      });
    if (was <= 0) this.score = this.compose();
    while (this.score.length && this.score[0].at <= t) {
      const { what } = this.score.shift()!;
      if (what === 'roar') say('rage');
      else if (what === 'roll') {
        this.waves.push({ y: h.y + 22 + WAVE.from, t: 0, spent: false });
        say('flex');
      } else if (what === 'stab') this.nails.push(claw(0, 0, 0, R.warn * w, {}));
      else if (what === 'hover') this.nails.push(claw(1, 0, 0, (R.warn + R.hover) * w, { hold: R.hover * w }));
      else if (what === 'open') this.nails.push(claw(0, 0, 0, R.warn * w, { soft: true, stuck: R.open, lift: 0.5 }));
      else if (what === 'rip') {
        /* It never digs in right beside him. */
        const way = Math.abs(h.x) > 60 ? -Math.sign(h.x) : (this.tears = -this.tears);
        this.nails.push(
          claw(2, 0, 0, R.warn * w, { rip: -way, x: way * RIP.edge, above: true, lock: RIP.lock * w, lift: 0.4 }),
        );
      } else if (what === 'show') {
        const side = h.x > 0 ? -1 : 1;
        let q = SHOW[0];
        for (let n = 0; n < SHOW.length; n++) {
          q = SHOW[this.wild++ % SHOW.length];
          if (Math.abs(h.x + q[0] * side) < HALF - 8) break;
        }
        const dx = q[0] * side;
        this.nails.push(claw(3, dx, q[1], R.show.warn * w, { lock: R.show.lock * w, show: true, above: dx < -20 }));
      } else {
        this.nails.push(
          claw(1, 0, 0, R.last.warn * w, {
            last: true,
            lock: R.last.lock * w,
            r: R.last.r,
            stuck: R.last.turns + 0.45,
            lift: 0.6,
          }),
        );
        say('handNear');
      }
    }
  }
  /** Where that flesh is seen, in front of the skin. */
  sac: [number, number] | null = null;
  /** Where its raw flesh can be shot, or null. */
  get gape(): [number, number, number] | null {
    const n = this.nails.find(n => n.soft && n.struck && n.t - n.warn < n.stuck);
    return n && this.flesh > 0 ? [...(this.sac ?? [n.x + 70, n.y + 20]), GAPE] : null;
  }
  /** Shot into its flesh. When it has had enough it tears itself loose, and nothing but the last stab is left. */
  private bleed(h: Target, events: Event[]) {
    const g = this.gape;
    if (!g) return;
    for (const q of h.shots)
      if (!q.dead && this.flesh > 0 && Math.hypot(q.x - g[0], q.y - g[1]) < g[2] + (q.wide ?? 0)) {
        q.dead = true;
        this.pain = 1;
        /* The first time it is stuck it can lose no more than half of it, so that everybody meets two combos. */
        this.flesh = Math.max(this.caught < 2 ? RAGE.hp / 2 : 0, this.flesh - harm(h, q));
        events.push({ kind: 'hit', x: q.x, y: q.y, deep: true });
      }
    if (this.flesh > 0) return;
    events.push({ kind: 'enraged', x: g[0], y: g[1] });
    for (const n of this.nails) if (n.soft) n.stuck = Math.min(n.stuck, n.t - n.warn + 0.1);
    this.score = [{ at: this.rage + 1.1 + RAGE.hush, what: 'last' }];
  }
  step(dt: number, h: Target, up: boolean, alive: boolean, events: Event[], clings = true) {
    const say = (kind: string, x = h.x, y = h.y + 20) => events.push({ kind, x, y }),
      L = LEVELS[this.level];
    for (const p of this.plates) {
      if (p.off >= 0) p.off += dt;
      p.hit = Math.max(0, p.hit - dt * 7);
    }
    // Bone: his claws only scrape.
    this.skids = up && Math.abs(h.x) < HALF && this.soft(h.x, h.y + GRIP) && !this.soft(h.x, h.y + GRIP + 3);
    if (this.skids && (this.skid -= dt) <= 0) {
      this.skid = 0.24;
      say('skid', h.x, h.y + 38);
    }
    if (alive) for (const i of KEPT.climb) if (i > this.rest && h.y > RESTS[i]) this.rest = i;
    // The muscles of the arm.
    for (const v of this.waves) {
      const was = v.y;
      v.t += dt;
      if (v.t < 0) continue;
      v.y -= WAVE.speed * dt;
      for (const w of this.wounds)
        if (!w.dry && w.y <= was && w.y > v.y && !w.shut && w.t > w.from + 2.6) {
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
    if (this.was === this.was) this.pace += (clamp((h.y - this.was) / dt, -100, 100) - this.pace) * Math.min(1, dt * 8);
    this.was = h.y;
    this.pain = Math.max(0, this.pain - dt * 6);
    this.bleed(h, events);
    // The nails.
    for (const n of this.nails) {
      const was = n.t - n.warn;
      n.t += dt;
      if (n.t < 0) continue;
      if (!n.near && !n.wild && (n.t - dt < 0 || (was === -n.warn && n.t <= dt))) say('nailCome', n.x, n.y);
      const u = n.t - n.warn;
      if (u < -n.lock) {
        const p = playing(n),
          [dx, dy] = p ? n.plays[p[0]] : [n.dx, n.dy],
          gx = n.rip ? 0 : h.x + dx - n.x,
          /* A tear thinks ahead: it is where he will be, if he goes on as he does. */
          gy = h.y + GRIP - 3 + dy + (n.rip && clings ? clamp(this.pace * RIP.lead, -70, 84) : 0) - n.y,
          l = Math.hypot(gx, gy),
          k = n.near || n.wild ? 2 : 1,
          go = Math.min(1, ((NAIL.quick + l * 3) * k * dt) / (l || 1));
        /* While it taps, it stays where it touches. */
        if (!p || p[1] < PLAY.in || p[1] > PLAY.held) {
          n.x += gx * go;
          n.y += gy * go;
        }
        if (p && p[1] >= PLAY.in + 0.14 && p[1] - dt / PLAY.every < PLAY.in + 0.14) say('feint', n.x, n.y);
      } else if (was < -n.lock && (!n.wild || n.last)) say('nailDraw', n.x, n.y);
      if (u >= 0 && !n.struck) {
        n.struck = true;
        if (n.soft) this.caught++;
        const hit = this.plates.filter(
          p => p.off < 0 && Math.abs(p.x - n.x) < BREAKS.x && Math.abs(p.y - n.y) < BREAKS.y,
        );
        for (const p of hit) p.off = 0;
        n.bone = hit.length > 0;
        say(n.last ? 'deep' : hit.length ? 'boneBreak' : 'nailIn', n.x, n.y);
        if (Math.abs(n.x) < HALF + 14)
          this.wounds.push({
            x: n.x,
            y: n.y,
            t: 0,
            dry: hit.length > 0,
            shut: n.wild && !n.last,
            big: n.last,
            id: this.born++,
            from: 0,
            long: POUR.long,
          });
        const q = touches(h, n.x, n.y, n.r) ? null : missed([Math.hypot(n.x - h.x, n.y - h.y - 23)], n.r + 6, v => v);
        if (q !== null) say('close', n.x, n.y);
      }
      if (u >= 0 && u < NAIL.hurts && touches(h, n.x, n.y, n.r)) h.blow(n.x, 'Nail');
      // Across it, from one edge to the other.
      if (n.rip && u > RIP.wait && n.torn < 2 * RIP.edge) {
        if (!n.torn) say('nailDrag', n.x, n.y);
        const d = Math.min(2 * RIP.edge - n.torn, RIP.speed * dt);
        n.torn += d;
        n.x += d * n.rip;
        for (const p of this.plates)
          if (p.off < 0 && Math.abs(p.x - n.x) < 14 && Math.abs(p.y - n.y) < 22) {
            p.off = 0;
            say('boneBreak', p.x, p.y);
          }
        if (touches(h, n.x, n.y, RIP.r)) h.blow(n.x - 20 * n.rip, 'Claw torn across');
      }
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
          if (p.off < 0 && Math.abs(q.x - p.x) < PIECE / 2 && Math.abs(q.y - p.y) < TALL / 2) {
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
    for (const n of this.nails)
      if (n.left && n.t - n.warn >= stuck(n) + n.lift) {
        /* Out, and in again. */
        Object.assign(n, {
          left: n.left - 1,
          near: true,
          plays: [],
          t: 0,
          warn: AGAIN.warn * L.warn,
          lock: AGAIN.lock * L.warn,
          struck: false,
          stuck: n.left > 1 ? AGAIN.stuck : NAIL.stuck,
        });
      }
    this.nails = this.nails.filter(n => n.t - n.warn < stuck(n) + n.lift);
    const last = this.nails.find(n => n.last && n.struck);
    if (last && alive && last.t - last.warn > RAGE.last.turns) {
      this.done = true;
      this.waves = [];
      this.nails = [last];
      return;
    }
    if (this.rage >= 0 && alive) this.raging(dt, h, events);
    // What comes next.
    if (!this.nails.length && !this.waves.length && this.rage < 0) this.kind = null;
    const stage = PLAN.reduce((a, p, i) => (h.y > p.from ? i : a), -1);
    if (stage > this.stage) {
      /* Something new: it gets a breath of silence, and comes alone and first. */
      this.stage = stage;
      this.next = 0;
      this.wait = Math.max(this.wait, 1);
    }
    if (!this.kind && this.stage >= 0 && alive && !this.done && (this.wait -= dt) <= 0) {
      const kinds = PLAN[this.stage].kinds;
      this.kind = kinds[this.next++ % kinds.length];
      this.nails = this.begin(this.kind, h, NAIL.warn * L.warn);
      /* With a stab it arrives when the claw is stuck and he has just got out of its way. */
      const wave = (late: number): Wave => ({
        y: h.y + 22 + WAVE.from,
        t: -late,
        spent: false,
      });
      const late = this.kind === 'press' || this.kind === 'crush' ? NAIL.warn * L.warn - 0.45 : 0;
      for (const q of ROLLS[this.kind] ?? []) this.waves.push(wave(late + q));
      if (this.kind === 'rage') this.rage = 0;
      if (this.waves.length) say('flex', h.x, h.y + 100);
      this.count++;
      this.wait = REST * (0.6 + 0.5 * L.rest);
      if (this.nails.length) say('handNear', h.x + 60);
    }
  }
}

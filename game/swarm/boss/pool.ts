// The whirlpool of her second form. The whole floor burns and streams round her; only where it eddies it is dark, and there he can stand.
// The eddies go round her on two rings that run against each other, so none of them leads anywhere for long. She stabs the one he stands on, and it closes. pool.glsl draws it from the same numbers, see `show`.
const { sin, cos, PI, hypot, max, min, abs, ceil, floor } = Math;
const TAU = 2 * PI,
  STEP = 0.05;
const soft = (a: number, b: number, v: number) => {
  const t = max(0, min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** Beats and units. torn: where its time begins. lit: the floor catches fire. wind: so long her leg hangs over an eddy. next: the second leg comes so much later. shut: how long an eddy stays closed. hop: from edge to edge, as far as he surely gets. low, over: how high he has to be over the floor and over a ring. wave: how fast a ring runs, a second. least, most: how long a layer lasts. beat: seconds, as her dance. */
export const POOL = {
  torn: 1,
  lit: 4,
  wind: 1.5,
  next: 1,
  shut: 5,
  hop: 24,
  low: 6,
  over: 20,
  wave: 105,
  half: 6,
  least: 8,
  most: 22,
  beat: 0.6,
  near: 108,
};
/** near and far: how many, how far out, units a second. */
const RINGS = [
  { n: 3, r: POOL.near, v: 52 },
  { n: 5, r: 162, v: -56 },
];
/** One thing more in each. under: it begins when so much of her is left. wide: of an eddy. rest: beats between two blows. legs: how many she strikes with. turns, rings, young: beats from one to the next; 0: none. */
export const LAYERS = [
  { under: 1, wide: 32, rest: 4, pace: 0.8, legs: 1, turns: 0, rings: 0, young: 0 },
  { under: 0.8, wide: 26, rest: 4, pace: 1, legs: 2, turns: 7, rings: 0, young: 0 },
  { under: 0.55, wide: 25, rest: 4, pace: 1, legs: 2, turns: 8, rings: 3, young: 0 },
  { under: 0.28, wide: 23, rest: 4, pace: 1.12, legs: 2, turns: 6, rings: 4, young: 3 },
];
export interface Eddy {
  ring: number;
  a: number;
  /** the beat it was stabbed */
  hit: number;
  /** It tore loose somewhere else, so far from its way, and slides into it: x, z, since which beat. */
  off?: [number, number, number];
}
export class Pool {
  eddies: Eddy[] = [];
  /** Her legs in the air: over which eddy, and the beat they come down. */
  aims: { i: number; b: number }[] = [];
  /** The beat each layer began. */
  starts = [0];
  private way = [0];
  private last = POOL.lit - 1;
  /** Her last blow: where and when. */
  private blow = [0, 0, -99];
  constructor(
    public x: number,
    public z: number,
    /** Which way he stands from her: there the first of them lies. */
    a: number,
  ) {
    RINGS.forEach((q, ring) => {
      for (let i = 0; i < q.n; i++) this.eddies.push({ ring, a: a + (i * TAU) / q.n + ring * 0.63, hit: -99 });
    });
  }
  private nth(b: number) {
    let n = this.starts.length - 1;
    while (n && b < this.starts[n]) n--;
    return n;
  }
  get layer() {
    return this.starts.length - 1;
  }
  /** How fast and which way. It swings round in about a beat. */
  private pace(b: number) {
    // It lies still when it is torn, and begins to turn.
    let s = soft(POOL.torn, POOL.lit + 1, b);
    this.starts.forEach((from, n) => {
      const q = LAYERS[n],
        to = this.starts[n + 1] ?? 1e9;
      if (q.turns) for (let t = from; t < to && t <= b + 0.2; t += q.turns) s *= 1 - 2 * soft(t - 0.2, t + 0.9, b);
    });
    return s * LAYERS[this.nth(b)].pace;
  }
  /** The way they have run until then, in seconds at full pace. */
  private run(b: number) {
    const i = max(0, b / STEP),
      n = floor(i);
    while (this.way.length < n + 2)
      this.way.push(this.way[this.way.length - 1] + this.pace(this.way.length * STEP) * STEP * POOL.beat);
    return this.way[n] + (this.way[n + 1] - this.way[n]) * (i - n);
  }
  at(i: number, b: number): [number, number] {
    const e = this.eddies[i],
      q = RINGS[e.ring],
      a = e.a + (q.v / q.r) * this.run(b);
    const k = e.off ? 1 - soft(e.off[2], e.off[2] + 5, b) : 0;
    return [this.x + sin(a) * q.r + k * (e.off?.[0] ?? 0), this.z + cos(a) * q.r + k * (e.off?.[1] ?? 0)];
  }
  /** The piece of floor he stands on becomes the first he rides: the one that lies nearest is torn out there. */
  under(x: number, z: number, b: number) {
    for (const e of this.eddies) e.off = undefined;
    const all = this.eddies.map((e, i) => ({ e, p: this.at(i, b) })),
      d = (q: (typeof all)[0]) => hypot(q.p[0] - x, q.p[1] - z),
      { e, p } = all.reduce((a, q) => (d(q) < d(a) ? q : a)),
      far = hypot(x - p[0], z - p[1]),
      k = min(1, 130 / max(1, far));
    e.off = [(x - p[0]) * k, (z - p[1]) * k, b];
  }
  /** How wide it is. It breathes with the beat; a stabbed one closes, and opens again later. */
  wide(i: number, b: number) {
    const n = this.nth(b),
      to = LAYERS[n].wide,
      from = LAYERS[max(0, n - 1)].wide,
      since = b - this.eddies[i].hit,
      R = (from + (to - from) * soft(0, 1, b - this.starts[n])) * (1 + 0.05 * cos(TAU * b));
    if (since < 0) return R;
    return R * max(1 - soft(0, 0.35, since), soft(POOL.shut, POOL.shut + 1, since));
  }
  /** Which one a place lies in, or -1. spare: so far from its edge. */
  on(x: number, z: number, b: number, spare = 0) {
    return this.eddies.findIndex((_, i) => {
      const [X, Z] = this.at(i, b);
      return hypot(x - X, z - Z) < this.wide(i, b) - spare;
    });
  }
  /** How far out the low rings are. */
  rings(b: number) {
    const out: number[] = [];
    this.starts.forEach((from, n) => {
      const q = LAYERS[n],
        to = this.starts[n + 1] ?? 1e9;
      if (!q.rings) return;
      for (let t = from + 2; t < to && t <= b; t += q.rings) {
        const d = 22 + (b - t) * POOL.beat * POOL.wave;
        if (d < 300) out.push(d);
      }
    });
    return out.slice(-3);
  }
  /** How high he has to be there. 0: it is safe. */
  hurts(x: number, z: number, b: number, spare = 0): number {
    if (b < POOL.lit) return 0;
    const d = hypot(x - this.x, z - this.z);
    if (this.rings(b).some(w => abs(w - d) < POOL.half + spare)) return POOL.over;
    return this.on(x, z, b, spare) < 0 ? POOL.low : 0;
  }
  /** Those he can get to from there while her leg is in the air, the nearest first. He needs a moment to see it. */
  private ways(i: number, b: number, to: number) {
    const out = new Map<number, number>();
    for (let t = b + 0.5; t < to; t += 0.1) {
      const [X, Z] = this.at(i, t),
        R = this.wide(i, t);
      this.eddies.forEach((_, j) => {
        if (j === i || this.wide(j, t + 1) < 18) return;
        const [U, V] = this.at(j, t),
          d = hypot(U - X, V - Z) - R - this.wide(j, t);
        if (d < POOL.hop) out.set(j, min(d, out.get(j) ?? 1e9));
      });
    }
    return [...out].sort((a, b) => a[1] - b[1]).map(q => q[0]);
  }
  /** Returns what begins in this step. share: how much of her is left. */
  step(b: number, x: number, z: number, share: number) {
    const now = { lifts: false, blows: [] as [number, number][], turns: false, rings: false, young: false };
    const n = this.layer,
      since = b - this.starts[n];
    // A new layer always begins on an even beat.
    if (n + 1 < LAYERS.length && b > POOL.lit && floor(b / 2) > floor((b - 0.1) / 2) && since >= POOL.least)
      if (share < LAYERS[n + 1].under || since >= POOL.most) {
        this.starts.push(2 * floor(b / 2));
        this.way.length = min(this.way.length, floor(this.starts[n + 1] / STEP) - 4);
      }
    for (const a of this.aims)
      if (b >= a.b) {
        this.eddies[a.i].hit = a.b;
        const [X, Z] = this.at(a.i, a.b);
        this.blow = [X, Z, a.b];
        this.last = a.b;
        now.blows.push([X, Z]);
      }
    this.aims = this.aims.filter(a => b < a.b);
    const q = LAYERS[this.layer];
    if (!this.aims.length && b >= this.last + q.rest - POOL.wind) {
      const i = this.on(x, z, b),
        to = ceil((b + POOL.wind) * 2 - 1e-6) / 2;
      if (i >= 0) {
        const ways = this.ways(i, b, to);
        if (ways.length) {
          this.aims.push({ i, b: to });
          // The other leg takes the one he would jump to, if there is a second way out.
          if (q.legs > 1 && ways.length > 1) this.aims.push({ i: ways[0], b: to + POOL.next });
          now.lifts = true;
        }
      }
    }
    return now;
  }
  /** Something that comes again and again began in this step. */
  due(what: 'turns' | 'rings' | 'young', was: number, b: number) {
    const n = this.nth(b),
      every = LAYERS[n][what],
      from = this.starts[n] + (what === 'turns' ? 0 : what === 'rings' ? 2 : 1);
    if (!every || b < from) return false;
    return was < from || floor((was - from) / every) < floor((b - from) / every);
  }
  /** How far each of them is open while it comes to be, 0..1. */
  open: number[] = [];
  /** How much of her web has gone over into it. */
  over(b: number) {
    return soft(POOL.torn + 0.5, POOL.torn + 2, b);
  }
  /** They open one after the other, from where he stands outwards: first his, k 0..1, then the rest. */
  unfold(first: number, rest: number) {
    const o = this.eddies.findIndex(e => e.off),
      [x, z] = this.at(max(o, 0), POOL.torn),
      far = this.eddies.map((_, i) => {
        const [X, Z] = this.at(i, POOL.torn);
        return hypot(X - x, Z - z);
      }),
      order = far.map((_, i) => i).sort((a, b) => far[a] - far[b]);
    order.forEach((i, n) => (this.open[i] = n ? soft((n - 1) * 0.1, (n - 1) * 0.1 + 0.4, rest) : soft(0, 1, first)));
  }
  /** For the eye, see pool.glsl. gone: 0..1, it dies. */
  show(b: number, gone: number) {
    const fig = new Array(16).fill(0),
      list = new Array(32).fill(0);
    fig[0] = (soft(POOL.lit - 2.6, POOL.lit, b) * 0.35 + soft(POOL.lit - 0.1, POOL.lit + 0.1, b) * 0.65) * (1 - gone);
    fig[1] = this.over(b) * (1 - soft(0.7, 1, gone));
    fig[2] = b;
    fig[3] = this.run(b);
    fig[4] = this.x;
    fig[5] = this.z;
    // It runs back into her.
    fig[6] = 20 + 680 * (1 - soft(0, 1, gone));
    this.rings(b).forEach((d, i) => (fig[8 + i] = gone ? 0 : d));
    fig[12] = this.blow[0] - this.x;
    fig[13] = this.blow[1] - this.z;
    fig[14] = b - this.blow[2];
    this.eddies.forEach((e, i) => {
      const [X, Z] = this.at(i, b);
      list.splice(
        i * 4,
        4,
        X - this.x,
        Z - this.z,
        this.wide(i, b) * (1 - gone) * (this.open[i] ?? 1),
        e.ring ? -1 : 1,
      );
    });
    return { fig, list };
  }
}

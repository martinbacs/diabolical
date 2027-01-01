// What is left of a creature that was slain: a few large pieces of itself, heavy, that fall, topple over and lie, and one short dark spurt. Then the floor takes them, and is clean.
// Only looks. No rule reads it, and nothing in it shines: what shines can hurt.
import type { Limbs } from './player/Limbs';
/** fall: how fast everything drops. lie: seconds a piece stays once it is still. sink: how fast the floor takes it. most: pieces at once; beyond that the oldest go under early. */
export const REMAINS = { fall: 560, lie: 0.5, sink: 46, most: 48, longest: 1.3 };
/** One heavy piece. x, y: its middle, on the flat road. a: how far it has turned. tilt: where its long side points while a is 0. long, thick: how far it reaches along that side and across it. late: it stays standing that long. light: 0 a stone, 1 a torn wing. */
export interface Chunk {
  x: number;
  y: number;
  vx: number;
  vy: number;
  a: number;
  spin: number;
  tilt: number;
  long: number;
  thick: number;
  late: number;
  light: number;
  /** Seconds it stays once it is still. */
  lie: number;
  /** Seconds after which it lies however it lies, and how fast the floor takes it. */
  rest: number;
  sink: number;
  t: number;
  /** Seconds it has lain still; under 0 it has not landed yet. */
  still: number;
  /** How deep the floor has taken it. */
  sunk: number;
  /** The floor under it when it came to rest. */
  base: number;
}
export const chunk = (c: Partial<Chunk> & Pick<Chunk, 'x' | 'y'>): Chunk => ({
  vx: 0,
  vy: 0,
  a: 0,
  spin: 0,
  tilt: 0,
  long: 6,
  thick: 3,
  late: 0,
  light: 0,
  lie: REMAINS.lie,
  rest: REMAINS.longest,
  sink: REMAINS.sink,
  t: 0,
  still: -1,
  sunk: 0,
  base: 0,
  ...c,
});
const high = (c: Chunk) => Math.abs(Math.sin(c.a + c.tilt)) * c.long + c.thick;
/** One step. False when nothing of it is left. */
export function drop(c: Chunk, dt: number, floor: (x: number, y: number) => number): boolean {
  c.t += dt;
  if (c.late > 0) {
    c.late -= dt;
    return true;
  }
  if (c.still >= 0) {
    c.still += dt;
    if (c.still > c.lie) c.sunk += c.sink * dt * Math.min(1.4, 0.3 + (c.still - c.lie) * 3);
    return c.sunk < high(c) * 2 + 3;
  }
  const heavy = 1 - 0.72 * c.light;
  c.vy -= REMAINS.fall * heavy * dt;
  if (c.light) {
    /* A wing does not drop, it rocks down on the air. */
    c.vy = Math.max(c.vy, -95);
    c.vx += Math.cos(c.t * 9) * 190 * c.light * dt;
    c.spin += Math.sin(c.t * 9) * 16 * c.light * dt;
  }
  c.x += c.vx * dt;
  c.y += c.vy * dt;
  c.a += c.spin * dt;
  const base = floor(c.x, c.y),
    h = base + high(c);
  if (c.y > h || c.vy > 0) return c.y > -170;
  c.y = h;
  if (c.vy < -150) {
    /* It is heavy: one dull bounce, no more. */
    c.vy *= -0.2;
    c.vx *= 0.55;
    c.spin *= 0.5;
    return true;
  }
  c.vy = 0;
  c.vx *= Math.max(0, 1 - 8 * dt);
  const way = c.a + c.tilt;
  c.spin += (-Math.sin(way * 2) * 95 - c.spin * 9) * dt;
  if ((Math.abs(Math.sin(way)) < 0.1 && Math.abs(c.spin) < 1.2) || c.t > c.rest) {
    c.still = 0;
    c.base = base;
    c.vx = 0;
  }
  return true;
}
/** Steps them all. Too many: the oldest are taken first. */
export function settle<T extends { c: Chunk }>(all: T[], dt: number, floor: (x: number, y: number) => number): T[] {
  for (let i = 0; i < all.length - REMAINS.most; i++) all[i].c.still = Math.max(all[i].c.still, all[i].c.lie);
  return all.filter(q => drop(q.c, dt, floor));
}
/** One gush: a rope of blood that leaves the wound within a moment, stretches as it flies because its front is faster than its end, grows thin and breaks. Its points, the fastest first. */
interface Gush {
  at: { x: number; y: number; vx: number; vy: number }[];
  r: number;
  t: number;
}
/** How long a gush lasts, in seconds. */
const GUSH = 0.42;
/** Dark blood out of one wound, in one or two clean arcs, never a cloud of drops. What reaches the floor is gone. */
export class Spurt {
  private all: Gush[] = [];
  clear() {
    this.all = [];
  }
  get n() {
    return this.all.length;
  }
  /** way: the direction, in radians; n: how many arcs; thick: of each, where it leaves; seed: any number that belongs to the creature. */
  add(x: number, y: number, way: number, n: number, force: number, thick: number, seed: number) {
    for (let i = 0; i < n && this.all.length < 24; i++) {
      const u = ((i * 0.618 + Math.abs(seed) * 0.37) % 1) - 0.5,
        a = way + (i - (n - 1) / 2) * 0.55 + u * 0.3,
        f = force * (1 - 0.18 * i);
      this.all.push({
        t: 0,
        r: thick * (1 - 0.2 * i),
        at: [0, 1, 2, 3, 4, 5].map(j => {
          const v = f * (1 - 0.15 * j),
            b = a + 0.05 * Math.sin(j * 2.1 + seed);
          return { x, y, vx: Math.cos(b) * v, vy: Math.sin(b) * v };
        }),
      });
    }
  }
  step(dt: number, floor: (x: number, y: number) => number) {
    for (const g of this.all) {
      g.t += dt;
      for (const p of g.at) {
        p.vy -= REMAINS.fall * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
      /* From the front on it goes into the floor. */
      g.at = g.at.filter(p => p.vy > 0 || p.y > floor(p.x, p.y + 4));
    }
    this.all = this.all.filter(g => g.t < GUSH && g.at.length > 1);
  }
  /** ox, G: where the road is on the stage. */
  draw(F: Limbs, ox = 0, G = 0) {
    for (const g of this.all) {
      const k = g.t / GUSH,
        /* thickest just behind its front, thin where it still hangs on the wound */ r = (j: number) =>
          g.r * (1 - k) ** 0.7 * (j ? 1 - 0.14 * j : 0.55);
      for (let j = 0; j < g.at.length - 1; j++) {
        const a = g.at[j],
          b = g.at[j + 1];
        /* Late it breaks into two. */
        if (k > 0.55 && j === 2) continue;
        F.part([a.x + ox, a.y + G, 44], r(j), [b.x + ox, b.y + G, 44], r(j + 1), 4, 0, 0.16);
      }
    }
  }
}

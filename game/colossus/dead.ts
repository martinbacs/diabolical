// The dead in the giant's skin are still trying to get out. As he walks by, a hand here and there slowly closes after him and a jaw falls open, and it lets go again when he has gone. And the others, far away: nobody sees them move, but they have come nearer.
// Only what is drawn: nothing in here may touch the game.
import type { Mesh } from '../../engine/renderer/Deep';
import { clamp } from '../combat';
import { OTHERS } from './giant';
const fract = (v: number) => v - Math.floor(v),
  /** The same sum as h21 in noise.glsl: the carving was made with it, so this finds its hands and skulls again. */
  h21 = (x: number, y: number) => {
    const q = [x, y, x].map(v => fract(v * 0.1031)),
      d = q[0] * (q[1] + 33.33) + q[1] * (q[2] + 33.33) + q[2] * (q[0] + 33.33);
    return fract((q[0] + q[1] + 2 * d) * (q[2] + d));
  };
/** One of the dead in the carving 'hide', in its own measure: eight to a repeat, five by five of them. */
export interface Body {
  x: number;
  y: number;
  /** which way it points, and its size */
  turn: number;
  size: number;
  kind: 'skull' | 'ribs' | 'hand';
}
export const BODIES: Body[] = Array.from({ length: 25 }, (_, i) => {
  const c = i % 5,
    r = Math.floor(i / 5),
    [a, b, e, w] = [3, 17, 41, 63].map(k => h21(c + k, r + k));
  return {
    x: (c + 0.5) * 1.6 + 0.5 * (a - 0.5),
    y: (r + 0.5) * 1.6 + 0.5 * (b - 0.5),
    turn: (e - 0.5) * 3.6,
    size: 0.78 + 0.42 * b,
    /* One of them lands on the very edge, where the graphics card's shorter numbers begin again from nothing. */
    kind: w < 0.52 || w > 0.995 ? 'skull' : w < 0.7 ? 'ribs' : 'hand',
  };
});
/** The skulls whose jaw lies free: over the others a cord runs, or they are turned too far away. */
const FREE = new Set([7, 9, 14, 16, 18, 20, 22]);
/** hand, skull: how many of them wake at all; wall: the same for his shoulder, and how far up. near: how close he has to be. line: nothing moves this close to the line he walks on, where it could be taken for something that bites. deep: what lies further down the arm's side is out of the picture. */
export const WAKES = {
  hand: 0.45,
  skull: 0.3,
  near: 105,
  far: 260,
  line: 20,
  deep: 75,
  wall: { hand: 0.7, skull: 0.6, high: 190 },
};
const SLOTS = 6;
interface Woken {
  at: [number, number, number, number];
  x: number;
  y: number;
  k: number;
  hand: boolean;
}
/** Those who have woken in one stretch of skin. x and y are measured along the skin. */
class Skin {
  private last = -1;
  readonly awake = new Map<string, Woken>();
  /** tile: how long one repeat of the skin is there. near: whether he is close enough to this one. */
  constructor(
    private seed: number,
    private tile: number,
    private share: { hand: number; skull: number },
    private near: (x: number, y: number, hx: number, hy: number) => boolean,
  ) {}
  at(t: number, hx: number, hy: number): NonNullable<Mesh['dead']> {
    const dt = this.last < 0 ? 0 : clamp(t - this.last, 0, 0.1),
      { tile, awake, seed } = this,
      unit = tile / 8;
    this.last = t;
    for (const [id, d] of awake) {
      const close = this.near(d.x, d.y, hx, hy);
      d.k = clamp(d.k + dt * (close ? (d.hand ? 0.75 : 0.5) : -0.4), 0, 1);
      if ((d.k <= 0 && !close) || Math.hypot(d.x - hx, d.y - hy) > WAKES.far) awake.delete(id);
    }
    const n0 = Math.floor(hx / tile),
      m0 = Math.floor(hy / tile);
    for (const n of [n0, n0 - 1, n0 + 1])
      for (const m of [m0, m0 - 1, m0 + 1])
        BODIES.forEach((b, i) => {
          if (b.kind === 'ribs' || (b.kind === 'skull' && !FREE.has(i)) || awake.size >= SLOTS) return;
          const id = `${n},${m},${i}`,
            x = n * tile + b.x * unit,
            y = m * tile + b.y * unit;
          if (awake.has(id) || !this.near(x, y, hx, hy)) return;
          if (h21(i + 31 * (m & 63) + 50, (n & 1023) + seed * 997) > this.share[b.kind]) return;
          const at: Woken['at'] = [n * 8 + b.x, m * 8 + b.y, Math.cos(b.turn) / b.size, Math.sin(b.turn) / b.size];
          awake.set(id, { at, x, y, k: 0, hand: b.kind === 'hand' });
        });
    const at = new Float32Array(SLOTS * 4),
      clench = new Float32Array(SLOTS);
    let n = 0;
    for (const d of awake.values())
      if (d.k > 0) {
        at.set(d.at, n * 4);
        /* it never holds still: it lets go a little and tries again */
        clench[n++] = d.k * d.k * (3 - 2 * d.k) * (0.72 + 0.28 * Math.sin(t * 1.3 + d.x + d.y)) * (d.hand ? 1 : -1);
      }
    return { at, clench };
  }
}
export class Dead {
  /** How much nearer the others have come, 0..1. */
  private crept = 0;
  private arm: Skin;
  private body: Skin;
  constructor(seed = Math.random()) {
    this.arm = new Skin(seed, 210, WAKES, (x, y, s) => {
      const off = Math.abs(y);
      return Math.abs(x - s) < WAKES.near && off > WAKES.line && off < WAKES.deep;
    });
    // His shoulder rises beside the road like a wall. It faces along the road, so what lies in it is found by depth and height.
    this.body = new Skin(
      seed + 1,
      330,
      WAKES.wall,
      (z, y, hz, hy) => z < hz - 10 && z > hz - 150 && y > hy + 40 && y < hy + WAKES.wall.high + 30,
    );
  }
  /** Wakes those near him. s: where he is on the road; at: where that is in the world. */
  stir(meshes: Mesh[], t: number, s: number, at: readonly number[]) {
    const arm = this.arm.at(t, s, 0),
      body = this.body.at(t, at[2], at[1]);
    for (const m of meshes)
      if (m.mesh === 'arm') m.dead = arm;
      else if (m.mesh === 'body') m.dead = body;
  }
  /** gone: how much of the road lies behind him, 0..1. They only ever come, never go back. */
  others(gone: number): Mesh[] {
    this.crept = Math.max(this.crept, clamp(gone, 0, 1));
    return OTHERS.map((m, i) => {
      const k = CREEP[i] * this.crept;
      if (!k) return m;
      const M = [...(m.model as number[])];
      M[12] *= 1 - k;
      M[14] *= 1 - k;
      M[13] += 900 * k;
      return { ...m, model: M };
    });
  }
}
/** How much of the way to him each of the others has come at the end of the road. */
const CREEP = [0.14, 0.45, 0.3, 0.16, 0.3, 0, 0];

// What is left of it when it dies: its body, its rings and its eight legs, whole, and heavy. They drop, lie, go cold and sink. Only looks, no rule reads it.
import type { Bone } from '../../../engine/renderer/Beast';
const { sin, cos, min, max, hypot, sign } = Math;
/** Seconds since its last hit. gives: what held it lets go. tips: how long a leg takes to come down. sinks, gone: the floor takes it. rest: how high the middle of its body lies. deep: how far down its body goes, and everything flat. */
export const FALL = { gives: 1.3, tips: 0.46, sinks: 2.6, gone: 3.5, drop: 560, rest: 15, deep: [66, 24] };
type V = [number, number, number];
/** One whole piece: what it is carved of, the point it turns about, the axis, how far, and where it slides. */
interface Part {
  bones: Bone[];
  at: V;
  axis: V;
  turn: number;
  slide: [number, number];
  late: number;
  /** It falls so far before it lies. */
  high: number;
  /** It lies flat; its body doesn't. */
  flat: boolean;
}
/** Turns a point, or a direction when `at` is the origin. */
function turned(p: V, at: V, k: V, a: number): V {
  const x = p[0] - at[0],
    y = p[1] - at[1],
    z = p[2] - at[2],
    c = cos(a),
    s = sin(a),
    d = (k[0] * x + k[1] * y + k[2] * z) * (1 - c);
  return [
    at[0] + x * c + (k[1] * z - k[2] * y) * s + k[0] * d,
    at[1] + y * c + (k[2] * x - k[0] * z) * s + k[1] * d,
    at[2] + z * c + (k[0] * y - k[1] * x) * s + k[2] * d,
  ];
}
const spot = (b: Bone): V => [b.model[12], b.model[13], b.model[14]];
/** It strikes the floor once more, a little, and lies. */
const again = (t: number, long: number) => (t <= 0 || t >= long ? 0 : sin((t / long) * Math.PI));
export class Fall {
  private parts: Part[] = [];
  constructor(bones: Bone[], x: number, z: number, yaw: number) {
    const legs = bones.filter(b => /upper|lower|blade/.test(b.mesh) && b.seed !== 30),
      rings = bones.filter(b => b.mesh === 'spider-ring'),
      trunk = bones.filter(b => !legs.includes(b) && !rings.includes(b) && b.seed !== 30),
      c = cos(yaw),
      n = sin(yaw);
    for (const b of trunk) {
      const at = spot(b);
      this.parts.push({
        bones: [b],
        at,
        axis: [n, 0, c],
        turn: 0.16,
        slide: [0, 0],
        late: 0,
        high: at[1] - FALL.rest,
        flat: false,
      });
    }
    // A ring rolls off it, each to its own side, and falls flat.
    rings.forEach((b, i) => {
      const at = spot(b),
        m = b.model,
        l = hypot(m[4], m[5], m[6]) || 1,
        up = m[5] < 0 ? -1 : 1,
        y: V = [(m[4] / l) * up, (m[5] / l) * up, (m[6] / l) * up],
        k = hypot(y[0], y[2]),
        a = yaw + [2.4, -1.9, 3.1][i % 3];
      this.parts.push({
        bones: [b],
        at,
        axis: k > 0.01 ? [-y[2] / k, 0, y[0] / k] : [1, 0, 0],
        turn: Math.acos(min(1, y[1])) - 0.06,
        slide: [sin(a) * 52, cos(a) * 52],
        late: 0.03 * i,
        high: at[1] - 5,
        flat: true,
      });
    });
    // A leg has nothing left to lean on and tips over its own point, the front ones forward, the hind ones back.
    for (let i = 0; i + 2 < legs.length; i += 3) {
      const m = legs[i + 2].model,
        tip: V = [m[12] + m[4] * 45, 0, m[14] + m[6] * 45],
        X = tip[0] - x,
        Z = tip[2] - z,
        d = hypot(X, Z) || 1,
        ahead = (i / 3) % 4 < 2 ? 1 : -1,
        /* the side its turn goes to: across the leg, towards its front or its back */ side =
          sign((Z / d) * n - (X / d) * c) || 1;
      this.parts.push({
        bones: legs.slice(i, i + 3),
        at: tip,
        axis: [X / d, 0, Z / d],
        turn: 1.42 * ahead * side,
        slide: [(X / d) * 9, (Z / d) * 9],
        late: [0.02, 0.07, 0, 0.05, 0.06, 0, 0.08, 0.03][i / 3] ?? 0,
        high: 0,
        flat: true,
      });
    }
  }
  get n() {
    return this.parts.length;
  }
  /** 0..1: how far the floor has taken it. */
  static sunk(e: number) {
    const k = max(0, min(1, (e - FALL.sinks) / (FALL.gone - FALL.sinks)));
    return k ** 1.6;
  }
  /** 0..1: how cold it is. Nothing dead glows. */
  static cold(e: number) {
    const k = max(0, min(1, (e - FALL.gives) / 0.75));
    return k * k * (3 - 2 * k);
  }
  bones(e: number): Bone[] {
    const sunk = Fall.sunk(e);
    return this.parts.flatMap(p => {
      const t = max(0, e - FALL.gives - p.late),
        k = min(1, t / FALL.tips),
        /* a thing that tips over is slow at first */ a = p.turn * (k ** 2.3 - 0.07 * again(t - FALL.tips, 0.16)),
        falls = Math.sqrt((2 * max(0, p.high)) / FALL.drop) || 0.01,
        y = p.high > 0 ? min(p.high, 0.5 * FALL.drop * t * t) - 2.5 * again(t - falls, 0.14) : p.high * k,
        out = 1 - (1 - k) ** 2,
        deep = sunk * FALL.deep[p.flat ? 1 : 0];
      return p.bones.map(b => {
        const m = new Float32Array(b.model);
        for (const i of [0, 4, 8]) m.set(turned([m[i], m[i + 1], m[i + 2]], [0, 0, 0], p.axis, a), i);
        m.set(turned(spot(b), p.at, p.axis, a), 12);
        m[12] += p.slide[0] * out;
        m[13] -= y + deep;
        m[14] += p.slide[1] * out;
        return { ...b, model: m, hot: false };
      });
    });
  }
}

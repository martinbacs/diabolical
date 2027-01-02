// How the Saint's children come apart: each along its own seams, in the very pieces it was made of, from the pose it died in.
import type { Piece } from '../../engine/renderer/Renderer';
import type { Wound } from '../../engine/renderer/Wounds';
import { Limbs } from '../player/Limbs';
import { Spurt, chunk, settle, type Chunk } from '../Remains';
import type { Level } from '../combat';
import { BROOD } from './carvings';
import { size, type Foe } from './Brood';
import { drawFoe, putter } from './draw';
const { sin, cos, PI, hypot, max, min, abs, sign } = Math;
/** A tear through a sculpture, in its own units: from one point to another. What lies to the left of it is one half (1), the rest the other (-1). */
type Tear = [x0: number, y0: number, x1: number, y1: number];
const TEARS: Record<string, Tear> = {
    husk: [0.3, -1, 0.12, 1],
    hulk: [0.3, -1, 0.12, 1],
    moth: [0.12, -1, 0.3, 1],
    cocoon: [0.1, -2.4, -0.08, 0.5],
    stalk: [1.4, 0.5, -1.4, 0.36],
  },
  N = 128,
  jag = (v: number) => 0.07 * sin(v * 9) + 0.05 * sin(v * 23 + 1.3) + 0.025 * sin(v * 61),
  kept = new Map<string, Wound>();
/** The sculpture with one half gone, and raw meat along the tear. Made once. */
export function half(piece: string, side: number): Wound {
  const key = piece + side;
  let w = kept.get(key);
  if (!w) {
    const [u, v, bw, bh] = BROOD[piece].box,
      [x0, y0, x1, y1] = TEARS[piece],
      l = hypot(x1 - x0, y1 - y0),
      data = new Uint8Array(N * N);
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N; i++) {
        const x = u + bw * (((i + 0.5) / N) * 2 - 1) - x0,
          y = v + bh * (((j + 0.5) / N) * 2 - 1) - y0,
          along = (x * (x1 - x0) + y * (y1 - y0)) / l,
          d = side * ((y * (x1 - x0) - x * (y1 - y0)) / l + jag(along));
        data[j * N + i] = d < 0 ? 255 : 125 * max(0, 1 - d / 0.42);
      }
    kept.set(key, (w = { data, size: N, version: 1 }));
  }
  return w;
}
/** One heavy piece: which parts of the drawing it is made of, which of them is torn and where its middle is. push: thrown away from him, up, and how fast it turns. */
interface Seam {
  of: number[];
  torn?: [index: number, side: number];
  /** Its middle, on the part `of[0]` or the torn one, in that sculpture's units. */
  mid: [number, number];
  /** Where its long side points, on the same part. */
  lies: number;
  long: number;
  thick: number;
  push: [number, number, number];
  late?: number;
  light?: number;
}
const LIMB = { mid: [0, -1.2] as [number, number], lies: PI / 2, thick: 2 };
/** The order is that in which draw.ts puts them down. A joint stays whole: an arm falls as an arm. */
export const SEAMS: Record<string, Seam[]> = {
  // The jaws are torn off its ribs, and each half keeps the arm it stood on.
  husk: [
    { of: [8, 4, 5], torn: [8, -1], mid: [0.8, 0.1], lies: 0, long: 8, thick: 4.5, push: [108, 150, -6.5] },
    { of: [8, 6, 7], torn: [8, 1], mid: [-0.5, 0.05], lies: 0, long: 8, thick: 4.5, push: [-8, 70, 3.4] },
    { of: [0, 1], ...LIMB, long: 6, push: [56, 190, 11] },
  ],
  // It drops like a stone. Its wings come down after it.
  moth: [
    { of: [2], torn: [2, -1], mid: [0.6, 0], lies: 0, long: 5, thick: 3.4, push: [64, 60, -6] },
    { of: [2], torn: [2, 1], mid: [-0.5, 0.1], lies: 0, long: 6, thick: 3.6, push: [20, 20, 4] },
    { of: [0], mid: [0.9, 0.2], lies: 0.5, long: 8, thick: 2, push: [46, 60, 2], light: 1 },
    { of: [1], mid: [0.9, 0.2], lies: 0.5, long: 8, thick: 2, push: [-24, 80, -2], light: 0.9 },
  ],
  // Its throat is bitten through: the head goes over, the stump stays a moment longer.
  throat: [
    { of: [0], torn: [0, 1], mid: [0, 0.9], lies: PI / 2, long: 7, thick: 5, push: [46, 84, -4] },
    { of: [0], torn: [0, -1], mid: [0, 0.1], lies: 0, long: 9, thick: 3, push: [0, 0, 0], late: 0.25 },
    { of: [1], mid: [0.15, 0.5], lies: PI / 2, long: 8, thick: 3, push: [88, 105, -6] },
    { of: [2], mid: [0.15, 0.5], lies: PI / 2, long: 8, thick: 3, push: [-34, 90, 5] },
  ],
  // The bowl of its jaws goes first. What carried it stands there for a heartbeat, and buckles.
  bearer: [
    { of: [8, 6, 7], torn: [8, -1], mid: [0.8, 0.1], lies: 0, long: 8, thick: 4.5, push: [66, 125, -5] },
    {
      of: [8, 0, 1, 2, 3],
      torn: [8, 1],
      mid: [-0.5, 0.05],
      lies: 0,
      long: 9,
      thick: 4.5,
      push: [26, 20, -2.4],
      late: 0.14,
    },
    { of: [4, 5], ...LIMB, long: 6, push: [104, 70, 8] },
  ],
  // The womb splits. Then her hands let go of her one after the other, and the ribs come down.
  matron: [
    { of: [8], torn: [8, 1], mid: [-0.3, -0.95], lies: PI / 2, long: 11, thick: 5, push: [-26, 40, 2] },
    { of: [8], torn: [8, -1], mid: [0.3, -0.95], lies: PI / 2, long: 11, thick: 5, push: [40, 55, -2.4] },
    {
      of: [9, 4, 5],
      torn: [9, -1],
      mid: [0.8, 0.1],
      lies: 0,
      long: 14,
      thick: 8,
      push: [60, 76, -2.6],
      late: 0.1,
    },
    { of: [9, 6, 7], torn: [9, 1], mid: [-0.5, 0.05], lies: 0, long: 14, thick: 8, push: [10, 20, 1.6], late: 0.16 },
    { of: [0, 1], ...LIMB, long: 15, thick: 3, push: [70, 60, -3.4], late: 0.06 },
    { of: [2, 3], ...LIMB, long: 15, thick: 3, push: [-30, 30, 3], late: 0.22 },
  ],
  // It opens like a pod.
  cocoon: [
    { of: [0], torn: [0, 1], mid: [-0.3, -0.95], lies: PI / 2, long: 14, thick: 4, push: [-22, 12, 2.2] },
    { of: [0], torn: [0, -1], mid: [0.3, -0.95], lies: PI / 2, long: 14, thick: 4, push: [34, 30, -2.8] },
  ],
};
/** Blood: how many arcs, how hard, how thick. */
const BLEEDS: Record<string, [number, number, number]> = {
  matron: [3, 230, 2.6],
  moth: [1, 130, 1.3],
  cocoon: [2, 120, 2],
};
interface Bit {
  c: Chunk;
  /** The parts as they were, and where the middle was then. */
  from: Piece[];
  x: number;
  y: number;
  first: boolean;
}
const rig = new Limbs();
export class Carcasses {
  bits: Bit[] = [];
  blood = new Spurt();
  clear() {
    this.bits = [];
    this.blood.clear();
  }
  /** from: where the shot came from. t and level: as it was last drawn. */
  add(f: Foe, from: number, t: number, level: Level) {
    const seams = SEAMS[f.kind],
      all: Piece[] = [];
    if (!seams || f.depth > 0.12) return;
    rig.n = 0;
    drawFoe({ ...f, pain: 0 }, 0, 0, t, level, putter(all), rig);
    const away = sign(f.x - from) || -f.dir,
      some = (i: number) => ((f.id * 0.618 + i * 0.37) % 1) - 0.5;
    seams.forEach((s, i) => {
      const own = all[s.torn?.[0] ?? s.of[0]];
      if (!own) return;
      const c = cos(own.angle),
        q = sin(own.angle),
        X = s.mid[0] * own.mirror * own.scale,
        Y = s.mid[1] * own.scale,
        x = own.x + c * X - q * Y,
        y = own.y + q * X + c * Y,
        lean = own.mirror > 0 ? s.lies : PI - s.lies;
      this.bits.push({
        x,
        y,
        first: !i,
        from: s.of
          .map(k => all[k])
          .filter(Boolean)
          .map(p => (p === own && s.torn ? { ...p, wound: half(p.piece, s.torn[1]) } : { ...p })),
        c: chunk({
          x,
          y,
          tilt: own.angle + lean,
          long: s.long * size(f.kind),
          thick: s.thick * size(f.kind),
          late: s.late ?? 0,
          light: s.light ?? 0,
          vx: away * s.push[0] * (1 + some(i) * 0.5) + f.vx * 0.35,
          vy: s.push[1] * (1 + some(i + 3) * 0.5) + min(40, f.vy * 0.25),
          spin: away * s.push[2] * (1 + some(i + 5) * 0.6),
        }),
      });
    });
    const [n, force, thick] = BLEEDS[f.kind] ?? [2, 165, 1.7],
      mid = all[seams[0].torn?.[0] ?? 0];
    this.blood.add(
      mid.x,
      max(f.y + 6, mid.y - (f.kind === 'cocoon' ? 14 : 0)),
      PI / 2 - away * 0.8,
      n,
      force,
      thick,
      f.id,
    );
  }
  /** The last light on each of the newly slain: where it is, and how much is left of it. */
  glows() {
    const out: { x: number; y: number; k: number }[] = [];
    for (const b of this.bits) if (b.first && b.c.t < 2) out.push({ x: b.c.x, y: b.c.y, k: 1 - 0.5 * b.c.t });
    return out.slice(-2);
  }
  step(dt: number, floor: (x: number, y: number) => number) {
    this.bits = settle(this.bits, dt, floor);
    this.blood.step(dt, floor);
  }
  draw(out: Piece[], F: Limbs, ox: number, G: number) {
    for (const { c, from, x, y } of this.bits) {
      if (abs(c.x + ox) > 260) continue;
      const k = cos(c.a),
        q = sin(c.a),
        cold = min(1, c.t * 5);
      for (const p of from) {
        const X = p.x - x,
          Y = p.y - y;
        out.push({
          ...p,
          x: c.x + ox + k * X - q * Y,
          y: G + c.y - c.sunk + q * X + k * Y,
          angle: p.angle + c.a,
          z: p.z - 14,
          /* Pale enough to be told for what it is. Under .5 it has no black edge, which would say that it can be shot. */
          keen: 0.48 - 0.2 * cold,
          dead: cold,
          floor: c.still >= 0 ? G + c.base - 2 : undefined,
        });
      }
    }
    this.blood.draw(F, ox, G);
  }
}

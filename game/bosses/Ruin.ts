// The Saint's end, once the last shot has gone through him: what held him together lets go, from the top down, and he comes down in a few huge pieces of himself.
// First his face splits, then his jaw and his arms drop, and for a moment his ribs hang there with the light of that shot between them. Then they part like two doors, and both halves go over.
// Only looks. Like everything slain: nothing of it glows, and the floor takes it all. He is coal and bare bone by then, so there is no blood in him.
import MASKS from './masks.json';
import type { Piece } from '../../engine/renderer/Renderer';
import type { Wound } from '../../engine/renderer/Wounds';
import { Limbs } from '../player/Limbs';
import { chunk, drop, type Chunk } from '../Remains';
import { ease } from '../combat';
import { SIZE, keyOf } from './Flesh';
import { SAINT, drawForm, type Form, type Pose } from './PelvicSaint';
const { sin, cos, max, min, hypot, atan2, sqrt, sign } = Math;
/** When his ribs part, in seconds after the light has broken out of him. */
export const PART = 0.5;
/** How the floor takes him: every piece at the same moment, while the window goes dark. */
const LIES = { until: 2.5, sink: 88 };
const jag = (v: number) => 0.06 * sin(v * 9) + 0.045 * sin(v * 21 + 1.3) + 0.02 * sin(v * 57);
/** Which side of the tear down its middle a point lies on, and how far from it. */
const beside = (key: string, x: number, y: number) => x - jag(y) - (key === 'skull' ? 0.02 : 0);
/** What is left of a part when everything on the other side of its tear is gone, on top of what the shots have done to it. side: 1 or -1, or 0 for all of it. */
export function torn(key: string, piece: string, side: number, was?: Wound): Wound {
  const [u, v, w, h] = SAINT[piece].box,
    data = new Uint8Array(SIZE * SIZE);
  for (let j = 0; j < SIZE; j++)
    for (let i = 0; i < SIZE; i++) {
      const q = j * SIZE + i,
        d = side ? side * beside(key, u + w * (((i + 0.5) / SIZE) * 2 - 1), v + h * (((j + 0.5) / SIZE) * 2 - 1)) : 9;
      data[q] = max(was?.data[q] ?? 0, d < 0 ? 255 : 130 * max(0, 1 - d / 0.2));
    }
  return { data, size: SIZE, version: 1 };
}
/** The middle of what is left of a part, which way it is long, and how far it reaches along that and across it. In the sculpture's own units. */
export function shape(key: string, piece: string, side: number) {
  const rows = MASKS[piece as keyof typeof MASKS],
    n = rows.length,
    [u, v, w, h] = SAINT[piece].box,
    at: [number, number][] = [];
  rows.forEach((row, j) => {
    for (let i = 0; i < n; i++) {
      const x = u + w * (((i + 0.5) / n) * 2 - 1),
        y = v + h * (((j + 0.5) / n) * 2 - 1);
      if (row[i] === '#' && (!side || side * beside(key, x, y) > 0)) at.push([x, y]);
    }
  });
  let x = 0,
    y = 0,
    a = 0,
    b = 0,
    c = 0;
  for (const p of at) {
    x += p[0] / at.length;
    y += p[1] / at.length;
  }
  for (const p of at) {
    a += (p[0] - x) ** 2 / at.length;
    b += ((p[0] - x) * (p[1] - y)) / at.length;
    c += (p[1] - y) ** 2 / at.length;
  }
  const r = hypot((a - c) / 2, b),
    m = (a + c) / 2;
  return { x, y, lies: atan2(2 * b, a - c) / 2, long: 1.7 * sqrt(m + r), thick: 1.35 * sqrt(max(0.01, m - r)) };
}
interface Slab {
  c: Chunk;
  piece: Pose;
  /** What grew on it and goes over with it: his broken ribs and his thorns. */
  grown: Float32Array[];
  /** Where its middle was when it let go. */
  x: number;
  y: number;
  heavy: number;
  landed: boolean;
}
/** How each lets go. late: seconds. push: outwards, up; spin: outwards. */
const LETS_GO: Record<string, { late: number; push: [number, number]; spin: number; heavy: number }> = {
  skull: { late: 0, push: [74, 120], spin: 2.6, heavy: 0.55 },
  jaw: { late: 0.16, push: [10, 0], spin: 1.1, heavy: 0.3 },
  fore: { late: 0.26, push: [26, 10], spin: 1.3, heavy: 0.45 },
  upper: { late: 0.36, push: [34, 0], spin: 1.6, heavy: 0.3 },
  body: { late: PART, push: [36, 26], spin: 0.75, heavy: 1 },
};
export class Ruin {
  t = 0;
  slabs: Slab[] = [];
  /** poses: how he stands, on the stage. core: the middle of his ribs. */
  constructor(
    poses: Pose[],
    form: Form,
    private ground: number,
    private core: [number, number],
    /** built of his hall's bones */
    bone = false,
  ) {
    const rig = new Limbs(),
      whole = poses.find(p => p.piece === 'body')!;
    drawForm(rig, form, whole.x, whole.y, whole.scale, 0, bone);
    const grown = Array.from({ length: rig.n }, (_, i) => rig.data.slice(i * 12, i * 12 + 12));
    for (const p of poses) {
      const L = LETS_GO[p.piece];
      if (!L) continue;
      const split = p.piece === 'body' || p.piece === 'skull';
      for (const side of split ? [-1, 1] : [0]) {
        const key = keyOf(p),
          s = shape(p.piece, p.piece, side),
          k = cos(p.angle),
          q = sin(p.angle),
          X = s.x * p.mirror * p.scale,
          Y = s.y * p.scale,
          x = p.x + k * X - q * Y,
          y = p.y + q * X + k * Y,
          out = side * p.mirror || sign(x - whole.x) || 1,
          lean = p.mirror > 0 ? s.lies : Math.PI - s.lies,
          /* no two halves fall alike */ odd = out > 0 ? 1.12 : 0.9;
        this.slabs.push({
          x,
          y: y - ground,
          heavy: L.heavy,
          landed: false,
          grown: p.piece === 'body' ? grown.filter(g => (g[0] + g[4] - 2 * whole.x) * out > 0) : [],
          piece: {
            ...p,
            wound: torn(key, p.piece, side, p.wound),
            z: p.piece === 'body' ? p.z : min(p.z, 30) - 42,
            flail: 0,
            keen: 0,
            lip: undefined,
            quick: undefined,
          },
          c: chunk({
            x,
            y: y - ground,
            tilt: p.angle + lean,
            long: s.long * p.scale,
            thick: s.thick * p.scale,
            late: L.late * (p.piece === 'body' ? 1 : odd),
            vx: out * L.push[0] * odd,
            vy: L.push[1] * odd,
            spin: -out * L.spin * odd,
            lie: 9,
            rest: 2.1,
            sink: LIES.sink,
          }),
        });
      }
    }
  }
  /** The light between his ribs: none, then all of it as they part, then gone for good. */
  get light() {
    const u = this.t - PART;
    return u < 0
      ? 0.35 * ease(this.t / PART)
      : Math.exp(-u * 1.7) * (0.35 + 1.75 * ease(u / 0.22)) * ease((1.5 - u) / 0.6);
  }
  get heart(): [number, number] {
    return this.core;
  }
  /** One step. Returns what came down: where, and how heavily. */
  step(dt: number): [number, number][] {
    const fell: [number, number][] = [],
      floor = () => 0;
    this.t += dt;
    for (const s of this.slabs) {
      const v = s.c.vy;
      if (this.t > LIES.until) s.c.lie = 0;
      if (!drop(s.c, dt, floor)) s.heavy = -1;
      else if (!s.landed && v < -60 && s.c.vy > v + 40) {
        s.landed = true;
        fell.push([s.c.x, s.heavy]);
      }
    }
    this.slabs = this.slabs.filter(s => s.heavy >= 0);
    return fell;
  }
  draw(out: Piece[], F: Limbs) {
    const G = this.ground,
      cold = ease(this.t / 0.5);
    for (const { c, piece: p, grown, x, y } of this.slabs) {
      const k = cos(c.a),
        q = sin(c.a),
        move = (X: number, Y: number): [number, number] => [
          c.x + k * (X - x) - q * (Y - G - y),
          G + c.y - c.sunk + q * (X - x) + k * (Y - G - y),
        ],
        [X, Y] = move(p.x, p.y);
      out.push({ ...p, x: X, y: Y, angle: p.angle + c.a, dead: cold, floor: G - 3 });
      for (const g of grown) {
        const [ax, ay] = move(g[0], g[1]),
          [bx, by] = move(g[4], g[5]);
        if (max(ay, by) > G - 4) F.part([ax, ay, g[2]], g[3], [bx, by, g[6]], g[7], g[8], g[10], 0);
      }
    }
  }
}

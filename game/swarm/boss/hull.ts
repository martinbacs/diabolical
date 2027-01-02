// Where his shots meet her: her body, her legs and the rings round her, as they stand in this step. Shots fly low over the field and she stands high above it, seen at a slant, so what he aims at lies over another place than the one she stands on. That is why every piece is moved along the line of sight down to the height at which shots fly: a shot meets her when it is over her in the picture.
import type { Bone } from '../../../engine/renderer/Beast';
import type { Shot } from '../../weapons';
const { hypot, max, min } = Math;
type V = [number, number, number];
/** A rounded rod from a to b, as thick at each end as ra and rb say. flesh: what bleeds most. */
export interface Rod {
  a: V;
  b: V;
  ra: number;
  rb: number;
  flesh: boolean;
}
/** What gets through iron and bone, next to what goes into her flesh. */
export const LIMB = 0.85;
/** What a cone of splinters does to something so big that all of them find it. */
const SPLINTERS = 0.6;
/** As carved in tools/spider/shapes.ts: two ends and how thick. */
const BODY: Record<string, [V, V, number, number][]> = {
    'spider-body': [
      [[0, 13, -90], [0, 17, -56], 27, 36],
      [[0, 14, -38], [0, 16, 14], 29, 29],
      [[0, 10, 30], [0, 6, 50], 24, 20],
    ],
    'spider-torn': [
      [[0, 12, -88], [0, 17, -56], 30, 39],
      [[0, 14, -34], [0, 16, 14], 32, 32],
      [[0, 10, 30], [0, 6, 50], 24, 20],
    ],
    'spider-bare': [
      [[0, 20, -76], [0, 16, -50], 27, 33],
      [[0, 10, -30], [0, 14, 16], 27, 30],
      [[0, 10, 30], [0, 6, 50], 24, 20],
    ],
  },
  LIMBS: Record<string, [V, V, number, number]> = {
    'spider-upper': [[0, 0, 0], [0, 67, 0], 10, 8],
    'spider-lower': [[0, 0, 1], [0, 61, 1], 9, 7],
    'spider-blade': [[0, -6, 1], [0, 42, 3], 6, 3],
  },
  RING = { r: 62, thick: 6, parts: 10 };
/** What came back up out of the floor is no part of her. */
const LEFT = 30;
const put = (m: Float32Array, [x, y, z]: V): V => [
    m[0] * x + m[4] * y + m[8] * z + m[12],
    m[1] * x + m[5] * y + m[9] * z + m[13],
    m[2] * x + m[6] * y + m[10] * z + m[14],
  ],
  round = Array.from({ length: RING.parts + 1 }, (_, i): V => {
    const a = (i / RING.parts) * 2 * Math.PI;
    return [Math.cos(a) * RING.r, 0, Math.sin(a) * RING.r];
  });
/** Her pieces as they are drawn, made into rods. */
export function rods(bones: Bone[]): Rod[] {
  const o: Rod[] = [];
  for (const { mesh, model: m, seed } of bones) {
    const S = hypot(m[0], m[1], m[2]),
      add = (a: V, b: V, ra: number, rb: number, flesh: boolean) =>
        o.push({ a: put(m, a), b: put(m, b), ra: ra * S, rb: rb * S, flesh });
    for (const q of BODY[mesh] ?? []) add(...q, true);
    if (LIMBS[mesh] && seed !== LEFT) add(...LIMBS[mesh], false);
    if (mesh === 'spider-ring')
      for (let i = 0; i < RING.parts; i++) add(round[i], round[i + 1], RING.thick, RING.thick, false);
  }
  return o;
}
/** x, z and thickness at both ends, where shots fly; z is pressed together so that round things are round in it. */
type Flat = [number, number, number, number, number, number, boolean];
export class Hull {
  private flat: Flat[];
  /** eye: where he is seen from. slant: how far down one looks, 1 straight from above. high: how high shots fly. */
  constructor(
    readonly rods: Rod[],
    private eye: readonly number[],
    private slant: number,
    private high: number,
  ) {
    // Flesh first: where a leg lies over it, the shot goes into the flesh.
    this.flat = rods
      .map((q): Flat => {
        const [x, z, k] = this.down(...q.a),
          [X, Z, K] = this.down(...q.b);
        return [x, z, q.ra * k, X, Z, q.rb * K, q.flesh];
      })
      .sort((a, b) => +b[6] - +a[6]);
  }
  /** Along the line of sight to where shots fly. */
  private down(x: number, y: number, z: number): [number, number, number] {
    const e = this.eye,
      k = (this.high - e[1]) / min(-1, y - e[1]);
    return [e[0] + (x - e[0]) * k, (e[2] + (z - e[2]) * k) * this.slant, k];
  }
  /** How far a place where shots fly is from what one sees of her there, under 0 inside; the best of flesh and of limbs. */
  private far(x: number, z: number, flesh: boolean) {
    let best = Infinity;
    for (const [ax, az, ra, bx, bz, rb, f] of this.flat) {
      if (f !== flesh) continue;
      const X = bx - ax,
        Z = bz - az,
        u = max(0, min(1, ((x - ax) * X + (z - az) * Z) / (X * X + Z * Z || 1)));
      best = min(best, hypot(x - ax - X * u, z - az - Z * u) - ra - (rb - ra) * u);
    }
    return best;
  }
  /** How much of a shot gets through: 1 in her flesh, less in a limb, 0 past her. It is asked along its way, so none slips through a thin leg between two steps. */
  meets(s: Shot & { high?: number }, w: number, dt: number) {
    const k = s.gun?.tight ? SPLINTERS : 1;
    let limb = false;
    const steps = max(1, Math.ceil((hypot(s.vx, s.vy) * dt) / 4));
    for (let i = 0; i < steps; i++) {
      const back = (dt * i) / steps,
        [x, z] = this.down(s.x - s.vx * back, s.high ?? this.high, s.y - s.vy * back);
      if (this.far(x, z, true) < w) return k;
      limb ||= this.far(x, z, false) < w;
    }
    return limb ? LIMB * k : 0;
  }
  /** The same for everything within r of a place. */
  near(x: number, z: number, r: number) {
    const [X, Z] = this.down(x, this.high, z);
    return this.far(X, Z, true) < r ? 1 : this.far(X, Z, false) < r ? LIMB : 0;
  }
  /** The middle of her as shots see it. */
  get heart(): [number, number] {
    const q = this.flat[1];
    return [(q[0] + q[3]) / 2, (q[1] + q[4]) / 2 / this.slant];
  }
  /** Their edges, where shots fly. */
  get edges(): [number, number][][] {
    return this.flat.map(([x, z, r, X, Z, R]) => {
      const a = Math.atan2(Z - z, X - x);
      return Array.from({ length: 16 }, (_, i): [number, number] => {
        const far = i < 8,
          t = a + ((i % 8) / 7 - 0.5) * Math.PI + (far ? 0 : Math.PI),
          k = far ? R : r;
        return [(far ? X : x) + Math.cos(t) * k, ((far ? Z : z) + Math.sin(t) * k) / this.slant];
      });
    });
  }
}

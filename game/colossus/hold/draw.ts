// Where the pieces of the hand are. Reads the rules, never changes them.
import type { Mesh } from '../../../engine/renderer/Deep';
import { clamp, ease } from '../../combat';
import * as Giant from '../giant';
import { RING, TILE, TILES } from '../shape';
import { HEAD, add, onHalo, type V3 } from '../space';
import { HALO_Y } from '../shape';
import { BLOW, SHAKE, away, raised, type Finger, type Hold } from './rules';
import { DEEP, JOINT, REACH, SPLAY, TALL, loose } from './shape';
const { sin, cos, abs, max, min } = Math;
export const FILES: Record<string, string> = {
  ...Giant.FILES,
  ...Object.fromEntries(
    Object.entries(
      import.meta.glob<string>('../../../assets/hold/*.bin', {
        eager: true,
        query: '?url',
        import: 'default',
      }),
    ).map(([p, u]) => [p.split('/').pop()!.replace('.bin', ''), u]),
  ),
};
/** The place of the hand: the middle of the halo's edge in front of the face. It does not hang with the halo. */
export const HAND: V3 = onHalo(0).p;
/** Pieces the hand tore out when it took hold. */
export const GONE = 3;
/** How the whole hand is moved and turned: when it takes hold, and when it lets go. */
export interface Held {
  /** moved by */
  by: V3;
  /** turned about its wrist, in radians: back and down */
  tip: number;
}
const WRIST: V3 = [20, -330, -330];
const turnX = ([x, y, z]: V3, a: number, [, oy, oz]: V3): V3 => {
  const c = cos(a),
    s = sin(a),
    Y = y - oy,
    Z = z - oz;
  return [x, oy + Y * c - Z * s, oz + Y * s + Z * c];
};
const inHand = (p: V3, h: Held): V3 => add(add(HAND, turnX(p, h.tip, WRIST)), h.by);
/** A mesh whose every point goes through a straight map. */
const mapped = (mesh: string, f: (p: V3) => V3, more: Partial<Mesh> = {}): Mesh => {
  const o = f([0, 0, 0]),
    col = (a: V3): V3 => {
      const q = f(a);
      return [q[0] - o[0], q[1] - o[1], q[2] - o[2]];
    };
  return {
    mesh,
    model: Giant.place(o, col([1, 0, 0]), col([0, 1, 0]), col([0, 0, 1])),
    ...more,
  };
};
/** A place on a finger that holds or strikes, from a place in its sculpture. */
export function onFinger(f: Finger, r: Hold, t: number, h: Held): (p: V3, back?: boolean) => V3 {
  const k = away(f),
    u = f.t - f.warn,
    home = r.top(f.x),
    shake = f.t >= 0 && f.t < SHAKE ? 1.1 * sin(t * 80 + f.i) * (f.t / SHAKE) : f.hurt * 1.4 * sin(t * 95),
    still = f.t > SHAKE && u < -0.1 ? 1.5 * sin(t * 60) * ease((u + BLOW.lock) / 0.3) : 0,
    a = raised(f),
    q = onHalo(f.x + (f.tx - f.x) * k).p,
    /* how far its point is from where the sculpture has it */
    d: V3 = [
      q[0] - HAND[0] - f.x + shake,
      home + (f.ty - home) * k + still + 185 * a,
      (q[2] - HAND[2]) * (1 - k) + (k ? (q[2] - HAND[2] + (f.ty > home + 20 ? 30 : 0)) * k : 0),
    ];
  return ([x, y, z], back) => {
    /* the whole front of it moves as one piece, so that the nail keeps its shape, and what is behind the knuckle stretches */
    const m = loose(y, z),
      g = back ? (z - JOINT[1]) / (-10 - JOINT[1]) : 1,
      [X, Y, Z] = turnX([x, y * TALL[f.i], z], -0.2 * a, [0, JOINT[0], JOINT[1]]);
    return inHand(
      [
        f.x * (1 - SPLAY * (1 - m)) + X + d[0] * g,
        Y + d[1] * g + JOINT[0] * (1 - TALL[f.i]) * (1 - g),
        DEEP + Z + d[2] * g,
      ],
      h,
    );
  };
}
/** The hand, its fingers and what is left of them. hot: how tight each cord is drawn. */
export function hand(r: Hold, t: number, h: Held): { meshes: Mesh[]; fingers: (Mesh | null)[] } {
  const meshes: Mesh[] = [
      mapped('back', p => inHand([p[0], p[1], p[2] + DEEP], h), {
        tile: 210,
        heat: [0, 0, 0, 0.6],
      }),
    ],
    fingers: (Mesh | null)[] = [];
  for (const f of r.fingers) {
    const dead = f.off >= 0,
      fall = dead ? max(0, f.off - 0.55) : 0;
    fingers.push(null);
    if (dead)
      meshes.push(
        mapped(
          'stump',
          ([x, y, z]) =>
            inHand(
              [
                f.x * (1 - SPLAY) + 1.25 * x,
                JOINT[0] + 8 + 1.25 * (y * 0.94 + z * 0.34),
                DEEP + JOINT[1] + 64 + 1.25 * (z * 0.94 - y * 0.34),
              ],
              h,
            ),
          {
            tile: 60,
            heat: [0, 0, 0, 0.42 + 0.12 * sin(t * 2.3 + f.i) + 1.2 * Math.exp(-f.off * 1.1)],
          },
        ),
      );
    if (dead && fall > 2.2) continue;
    let at = onFinger(f, r, t, h);
    if (dead) {
      /* It lets go: first it only straightens, then it drops past the halo's edge, towards us and down. */
      const g = at,
        a = 0.3 * ease(f.off / 0.4) + 1.5 * fall,
        s = f.x < 0 ? -1 : 1;
      at = (p, back) => {
        const q = turnX(p, -a, [0, 120, -60]);
        return add(g([q[0] + s * 16 * fall, q[1], q[2]], back), [
          s * 40 * fall,
          40 * min(fall, 0.3) - 560 * fall * fall,
          70 * ease(fall / 0.5),
        ]);
      };
    }
    const m = mapped('finger', at, { tile: 210 });
    const n = mapped('nail', at, { tile: 120 });
    const b = mapped('bridge', p => at(p, true), { tile: 210 });
    meshes.push(m, b, n);
    fingers[f.i] = dead ? null : n;
    if (!dead) {
      /* Slack it is only one more dark strand. Drawn tight it swells out of its groove, raw and wet, and trembles. */
      const swell = 1 + f.pull * (0.55 + 0.12 * sin(t * 27 + f.i)) + 0.35 * f.hurt,
        [c, c2] = [false, true].map(back =>
          mapped(
            back ? 'cord-back' : 'cord',
            p => at([p[0] * swell, p[1] + 5 * f.pull, p[2] + (back ? 0 : 4 * f.pull)], back),
            { tile: 60 },
          ),
        );
      if (f.pull > 0.05) {
        const q = {
          at: [[...at([0, 180, 6]), 46 * f.pull]] as [number, number, number, number][],
          cold: 0.55 * f.pull,
          cord: 9,
        };
        c.quick = c2.quick = q;
        b.quick = { ...q, at: [[...at([0, 180, 6]), 0.01]] };
        m.quick = { ...q, at: [[...at([0, 180, 6]), 0.01]] };
      }
      meshes.push(c, c2);
    }
    if (f.collar || f.broke < 1.5) {
      const u = f.collar ? 0 : f.broke;
      for (const s of [-1, 1])
        meshes.push(
          mapped(
            s < 0 ? 'collar-l' : 'collar-r',
            p => {
              const a = s * 3.1 * u,
                x = p[0] * cos(a) - (p[1] - 150) * sin(a),
                y = p[0] * sin(a) + (p[1] - 150) * cos(a) + 150;
              return add(at([x, y, p[2]]), [s * 95 * u, 70 * u - 430 * u * u, 60 * u]);
            },
            { tile: 170, pale: 0.22 },
          ),
        );
    }
  }
  return { meshes, fingers };
}
/** The halo, hung as steep as the rules say. */
export function halo(r: Hold, jolt: (x: number) => number = () => 0, k = 1): Mesh[] {
  const out: Mesh[] = [],
    side = Math.round(REACH / TILE);
  for (let i = 0; i < TILES; i++) {
    const n = i > TILES / 2 ? i - TILES : i;
    if ((n >= side && n < side + GONE) || (n < -side && n >= -side - GONE)) continue;
    const x = n * TILE,
      far = abs(x) > REACH + 5 ? k : 1,
      y = r.top(x) * far,
      z = r.top(x + TILE) * far;
    out.push({
      mesh: 'halo',
      model: Giant.place([x, HEAD[1] + HALO_Y + y + jolt(x), 0], [1, (z - y) / TILE, 0]),
      bend: [2, RING, HEAD[0], HEAD[2]],
      tile: 120,
    });
  }
  return out;
}
export const near = (v: number, a: number, b: number) => clamp((v - a) / (b - a), 0, 1);

// The Undecided's body. Reads a pose, decides nothing. Three faces stand apart while nobody looks and slam shut into one when it is real.
// Before it leaps it folds up behind its own blades until the whole body is an arrow that points at where it will land.
import type { Mesh } from '../../engine/renderer/Deep';
/** ghost: k is free, any slow count. The others: k runs 0..1 through the state. */
export type State = 'ghost' | 'wake' | 'wind' | 'leap' | 'down' | 'dead';
export interface Pose {
  /** x, y: the ground under it, or the lowest point of its body in the air. */
  x: number;
  y: number;
  dir: number;
  state: State;
  k: number;
  pain?: number;
  /** 0 a ghost, 1 real: how far its faces have shut and how much it burns. Follows from the state when left out. */
  solid?: number;
  /** Where it will land or is flying to. Left out: ahead of it, on the ground. */
  aim?: [number, number];
  /** Seconds, for small movement. */
  time?: number;
}
export const FILES = Object.fromEntries(
  Object.entries(
    import.meta.glob<string>('../../assets/gaze/*.bin', { eager: true, query: '?url', import: 'default' }),
  ).map(([p, u]) => [p.split('/').pop()!.replace('.bin', ''), u]),
);
type V = [number, number];
const { sin, cos, atan2, hypot, max, min, acos, PI } = Math,
  clamp = (v: number, a: number, b: number) => max(a, min(b, v)),
  mix = (a: number, b: number, k: number) => a + (b - a) * k,
  ease = (k: number) => {
    k = clamp(k, 0, 1);
    return k * k * (3 - 2 * k);
  },
  turn = (p: V, a: number): V => [p[0] * cos(a) - p[1] * sin(a), p[0] * sin(a) + p[1] * cos(a)];
/** One way to hold the body, before it is turned to the left or right. Feet and blade tips are measured from the ground under it; angles in radians. */
interface Hold {
  hip: V;
  /** 0 upright, over a quarter turn head first */
  lean: number;
  feet: [V, V];
  tips: [V, V];
  /** where the head points, 0 level */
  face: number;
  /** how far the faces stand apart */
  apart: number;
  heat: number;
}
const HANG: Hold = {
  hip: [0, 23],
  lean: 0.16,
  feet: [
    [3, 5],
    [-4, 3],
  ],
  tips: [
    [7, 7],
    [-5, 9],
  ],
  face: -0.5,
  apart: 1,
  heat: 0,
};
const STAND: Hold = {
  hip: [-1, 19],
  lean: 0.3,
  feet: [
    [6, 0],
    [-7, 0],
  ],
  tips: [
    [15, 13],
    [11, 20],
  ],
  face: 0,
  apart: 0,
  heat: 0.7,
};
/** The arrow, pulled back. Turned towards its aim below. */
const WIND: Hold = {
  hip: [-10, 10],
  lean: 1.02,
  feet: [
    [1, 0],
    [-15, 0],
  ],
  tips: [
    [-15, 31],
    [-21, 26],
  ],
  face: 0,
  apart: 0,
  heat: 1,
};
const FLY: Hold = {
  hip: [-9, 12],
  lean: 1.42,
  feet: [
    [-31, 9],
    [-34, 14],
  ],
  tips: [
    [31, 13],
    [29, 17],
  ],
  face: 0,
  apart: 0,
  heat: 1,
};
/** Both blades stuck in the ground, the cage open and heaving. */
const DOWN: Hold = {
  hip: [-10, 11],
  lean: 1.05,
  feet: [
    [-1, 0],
    [-20, 0],
  ],
  tips: [
    [17, -1],
    [12, -1],
  ],
  face: -0.65,
  apart: 0.12,
  heat: 0.85,
};
const DEAD: Hold = {
  hip: [-4, 3],
  lean: 1.6,
  feet: [
    [10, 0],
    [-17, 0],
  ],
  tips: [
    [24, 0],
    [9, 0],
  ],
  face: -1.2,
  apart: 1.6,
  heat: 0,
};
const between = (a: Hold, b: Hold, k: number): Hold => {
  const v = (p: V, q: V): V => [mix(p[0], q[0], k), mix(p[1], q[1], k)];
  return {
    hip: v(a.hip, b.hip),
    lean: mix(a.lean, b.lean, k),
    feet: [v(a.feet[0], b.feet[0]), v(a.feet[1], b.feet[1])],
    tips: [v(a.tips[0], b.tips[0]), v(a.tips[1], b.tips[1])],
    face: mix(a.face, b.face, k),
    apart: mix(a.apart, b.apart, k),
    heat: mix(a.heat, b.heat, k),
  };
};
/** Turns a hold around a point, for flying and aiming anywhere. */
const swing = (h: Hold, a: number, c: V): Hold => {
  const v = (p: V): V => {
    const q = turn([p[0] - c[0], p[1] - c[1]], a);
    return [q[0] + c[0], q[1] + c[1]];
  };
  return {
    ...h,
    hip: v(h.hip),
    lean: h.lean - a,
    feet: [v(h.feet[0]), v(h.feet[1])],
    tips: [v(h.tips[0]), v(h.tips[1])],
  };
};
function hold(p: Pose): Hold {
  const t = p.time ?? 0,
    k = clamp(p.k, 0, 1),
    aim: V = p.aim ? [(p.aim[0] - p.x) * p.dir, p.aim[1] - p.y] : [80, 0],
    steep = Math.atan2(aim[1], max(0, aim[0]) + 1e-3);
  // Standing, it can only lean so far; in the air it turns wherever it flies.
  const low = clamp(steep, -0.25, 0.5),
    wind = between(
      WIND,
      { ...WIND, lean: WIND.lean - low, tips: [turn(WIND.tips[0], low * 0.4), turn(WIND.tips[1], low * 0.4)] },
      1,
    );
  const drop = p.y > 24,
    air = (a: number) => swing(FLY, a, [0, 14]),
    way = drop ? clamp(steep, -PI / 2, 0.6) : clamp(steep, -0.5, 0.6);
  if (p.state === 'ghost') {
    const q = p.k * 6.28 + t * 0.9;
    return {
      ...HANG,
      hip: [sin(q) * 0.8, 23 + sin(q * 1.3) * 1.2],
      lean: 0.16 + 0.1 * sin(q * 0.7),
      feet: [
        [3 + sin(q) * 1.5, 5 + sin(q * 1.1)],
        [-4 + sin(q + 2) * 1.5, 3 + sin(q * 0.9 + 1)],
      ],
      tips: [
        [7 + 2 * sin(q * 0.8), 7 + sin(q)],
        [-5 + 2 * sin(q * 0.6 + 1), 9 + sin(q * 1.2)],
      ],
      face: -0.5 + 0.2 * sin(q * 0.5),
    };
  }
  if (p.state === 'wake') return between(HANG, STAND, ease(k * 1.5));
  if (p.state === 'wind') {
    const h = drop ? air(way) : wind,
      e = ease(k * 1.7),
      shake = sin(t * 57) * 0.5 * ease((k - 0.55) * 3);
    if (drop) {
      h.tips = [
        [h.hip[0] - 4, h.hip[1] + 25],
        [h.hip[0] + 6, h.hip[1] + 24],
      ];
    }
    const o = between(STAND, h, e);
    return {
      ...o,
      hip: [o.hip[0] + shake, o.hip[1]],
      tips: [
        [o.tips[0][0] + shake * 1.6, o.tips[0][1]],
        [o.tips[1][0] + shake * 1.6, o.tips[1][1]],
      ],
    };
  }
  if (p.state === 'leap') return between(drop ? air(way) : wind, air(way), ease(k * 6));
  if (p.state === 'down') {
    const b = sin(t * 7) * 0.06;
    const h = between(air(-0.35), { ...DOWN, lean: DOWN.lean + b }, ease(k * 6));
    return between(h, STAND, ease((k - 0.82) / 0.18));
  }
  return between(STAND, DEAD, ease(k * 1.4));
}
const THIGH = 12.5,
  SHIN = 15,
  ARM = 9,
  BLADE = 21,
  NECK: V = [2.6, 14.6],
  SOCKET: V = [1, 12.7];
/** Two bones from a joint to a tip: the turn of each, for bones that hang down. Bends to the side given. */
function reach(a: V, b: V, l1: number, l2: number, side: number): [number, number, V] {
  const d = clamp(hypot(b[0] - a[0], b[1] - a[1]), Math.abs(l1 - l2) + 0.3, l1 + l2 - 0.05),
    u = atan2(b[1] - a[1], b[0] - a[0]) + side * acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)),
    e: V = [a[0] + cos(u) * l1, a[1] + sin(u) * l1];
  return [u + PI / 2, atan2(b[1] - e[1], b[0] - e[0]) + PI / 2, e];
}
/** Where its two blades are now, elbow to tip, in the world: what the rules should use, so it cuts where it is seen. */
export function blades(p: Pose): [V, V][] {
  const h = hold(p);
  return h.tips.map(tip => {
    const s = turn(SOCKET, -h.lean),
      a: V = [h.hip[0] + s[0], h.hip[1] + s[1]],
      [, w, e] = reach(a, tip, ARM, BLADE, -1),
      end = turn([0, -BLADE], w);
    return [
      [p.x + e[0] * p.dir, p.y + e[1]],
      [p.x + (e[0] + end[0]) * p.dir, p.y + e[1] + end[1]],
    ] as [V, V];
  });
}
/** The middle of its burning chest: where to shoot it, and where its light is. */
export function chest(p: Pose): V {
  const h = hold(p),
    c = turn([0.6, 9.6], -h.lean);
  return [p.x + (h.hip[0] + c[0]) * p.dir, p.y + h.hip[1] + c[1]];
}
export function undecided(p: Pose): Mesh[] {
  const h = hold(p),
    t = p.time ?? 0,
    solid = clamp(
      p.solid ?? (p.state === 'ghost' ? 0 : p.state === 'wake' ? ease(p.k * 4) : p.state === 'dead' ? 1 - p.k : 1),
      0,
      1,
    ),
    apart = p.state === 'dead' ? h.apart : max(h.apart, 1 - solid),
    hurt = (p.pain ?? 0) * sin(t * 70) * 1.4,
    beat = 0.8 + 0.2 * sin(t * 9),
    heat: [number, number, number, number] = [0, 0, 0, h.heat * solid * beat + (p.pain ?? 0)],
    out: Mesh[] = [],
    fall = p.state === 'dead' ? ease((p.k - 0.35) / 0.65) : 0;
  // A piece at a joint, turned by a in the picture and by yaw around its own length.
  const put = (mesh: string, at: V, a: number, z = 0, yaw = 0, tile = 44) => {
    const c = cos(a),
      s = sin(a),
      cy = cos(yaw),
      sy = sin(yaw),
      d = p.dir,
      X = [c * cy, s * cy, -sy],
      Y = [-s, c, 0],
      Z = [c * sy, s * sy, cy],
      w = (v: number[]) => [v[0] * d, v[1], v[2] * d, 0];
    out.push({
      mesh,
      model: [...w(X), ...w(Y), ...w(Z), p.x + (at[0] + hurt) * d, p.y + at[1] - fall * 9, z * d, 1],
      heat,
      tile,
      dim: 1,
      pale: p.state === 'dead' ? p.k * 0.8 : 1 - solid,
    });
  };
  const on = (q: V): V => {
    const v = turn(q, -h.lean);
    return [h.hip[0] + v[0], h.hip[1] + v[1]];
  };
  put('torso', h.hip, -h.lean, 0, 0.3);
  h.feet.forEach((f, i) => {
    const z = i ? -2.4 : 2.4,
      a: V = [h.hip[0], h.hip[1]],
      [u, v, e] = reach(a, f, THIGH, SHIN, 1);
    put('thigh', a, u, z, i ? -0.12 : 0.12);
    put('shin', e, v, z * 1.15);
  });
  h.tips.forEach((f, i) => {
    const z = i ? -4 : 4,
      a = on(SOCKET),
      [u, v, e] = reach(a, f, ARM, BLADE, -1);
    put('arm', a, u, z);
    put('blade', e, v, z * 1.05);
  });
  const n = on(NECK),
    look = (i: number) => sin(t * (0.7 + i * 0.23) + i * 2.1 + p.x * 0.02);
  for (let i = -1; i < 2; i++)
    put(
      'mask',
      [n[0] + i * apart * 0.8, n[1] - Math.abs(i) * apart * 0.8],
      h.face - h.lean * 0.55 - i * apart * (0.62 + 0.08 * look(i + 1)),
      i * (0.35 + apart * 2.2),
      i * apart * 0.95 + (i ? 0 : 0.25),
    );
  return out;
}

// The hero's skeleton: turns a short pose description into the joints and frames that hero.glsl reads.
const { sin, cos, PI, hypot, min, max, sqrt } = Math;
export type V = [number, number, number];
export interface Pose {
  /** pelvis height and shift */
  hip: [number, number];
  pelYaw: number;
  pelLean: number;
  chestYaw: number;
  lean: number;
  headYaw: number;
  headTilt: number;
  /** ankles, relative to x=0 at floor level, and the angle of each sole */
  footN: [number, number, number];
  footF: [number, number, number];
  aim: number;
  kick: number;
  open: number;
  beat: number;
  gun: boolean;
  bendN?: number;
  bendF?: number;
  /** how much his knees go away from us, into what he climbs */
  kneeZ?: number;
  /** there is no floor under him that his toes could go through */
  aloft?: boolean;
  handN?: V;
  handF?: V;
  /** The far hand on something that stands still: across, up and away, like the feet. */
  holdF?: V;
  spin?: number;
  /** what he turns about, seen from his hips */
  pivot?: [number, number];
  drop?: number;
  chestX?: number;
  reach?: number;
  spine?: number;
  /** how far apart the ankles are, half of it */
  spread?: number;
  /** 1: the rifle at his hip, the rear elbow drawn back behind him, the front hand far out under the barrel. 0: before his chest. */
  low?: number;
  /** the viewer's right, up and away, in his own space; without it he is seen from the side */
  view?: [V, V, V];
  /** a rifle in each hand; which one has just kicked */
  twin?: 'near' | 'far';
  /** 0 alight, 1 burnt out */
  out?: number;
}
/** Where the far rifle lies, seen from the near one: along the barrel, and above it. The game uses the same numbers. */
export const TWIN = [2.5, 6.4] as const;
const D = PI / 180;
const frame = (yaw: number, lean: number, spin = 0): V[] => {
  // rows: forward, up, far
  const a = lean + spin,
    c = cos(yaw),
    s = sin(yaw),
    r = (v: V): V => [v[0] * cos(a) - v[1] * sin(a), v[0] * sin(a) + v[1] * cos(a), v[2]];
  return [r([c, 0, -s]), r([0, 1, 0]), r([s, 0, c])];
};
const put = (o: V, m: V[], v: V): V => [0, 1, 2].map(i => o[i] + m[0][i] * v[0] + m[1][i] * v[1] + m[2][i] * v[2]) as V;
// Two bones between a and b. bend is the direction the joint pushes towards.
function joint(a: V, b: V, l1: number, l2: number, bend: V): { mid: V; end: V } {
  const d = b.map((v, i) => v - a[i]) as V,
    L0 = hypot(...d) || 0.01,
    L = min(L0, (l1 + l2) * 0.995),
    u = d.map(v => v / L0) as V,
    end = a.map((v, i) => v + u[i] * L) as V;
  const k = bend[0] * u[0] + bend[1] * u[1] + bend[2] * u[2],
    n = bend.map((v, i) => v - u[i] * k) as V,
    nl = hypot(...n) || 1,
    x = (l1 * l1 - l2 * l2 + L * L) / (2 * L),
    h = sqrt(max(0, l1 * l1 - x * x));
  return { mid: a.map((v, i) => v + u[i] * x + (n[i] / nl) * h) as V, end };
}
export const REST: Pose = {
  hip: [0, 20.6],
  pelYaw: 32 * D,
  pelLean: 0,
  chestYaw: 34 * D,
  lean: -4 * D,
  headYaw: 16 * D,
  headTilt: 0,
  footN: [-5.2, 2.75, 0],
  footF: [5.4, 2.75, 0],
  aim: 0,
  kick: 0,
  open: 0,
  beat: 0,
  gun: true,
};
export function solve(q: Pose) {
  const J = new Float32Array(32 * 4),
    M = new Float32Array(12 * 4),
    set = (i: number, v: number[]) => J.set(v, i * 4),
    mat = (i: number, m: V[]) => m.forEach((r, k) => M.set(r, (i + k) * 4));
  const spin = q.spin ?? 0,
    hip: V = [q.hip[0], q.hip[1], 0],
    [cx, cy] = q.pivot ?? [0, 5],
    c0: V = [q.hip[0] + cx, q.hip[1] + cy, 0];
  const turn = (v: V): V => {
    const x = v[0] - c0[0],
      y = v[1] - c0[1];
    return spin ? [c0[0] + x * cos(spin) - y * sin(spin), c0[1] + x * sin(spin) + y * cos(spin), v[2]] : v;
  };
  const pm = frame(q.pelYaw, q.pelLean),
    cm = frame(q.chestYaw, q.lean),
    sp = q.spine ?? 8,
    chest: V = [hip[0] - sin(q.lean) * sp + (q.chestX ?? 0), hip[1] + cos(q.lean) * sp, 0];
  const neck = put(chest, cm, [0.4, 5.2, 0]),
    aimLook = q.gun ? q.aim * 0.42 : 0,
    hm = frame(q.headYaw, q.headTilt + aimLook + q.lean * 0.3),
    head = put(neck, hm, [0.9, 3.3, 0]);
  const all: [number, V][] = [
    [0, hip],
    [1, chest],
    [2, head],
  ];
  (
    [
      [4, -1, q.footN, q.bendN],
      [8, 1, q.footF, q.bendF],
    ] as const
  ).forEach(([i, s, f, b]) => {
    const h = put(hip, pm, [0, -0.7, s * 2.5]),
      dip = min(
        -2.75,
        ...[
          [7.9, -2.6],
          [-4.3, -2.4],
          [3, -2.75],
        ].map(([u, v]) => u * sin(f[2]) + v * cos(f[2])),
      ),
      a: V = [f[0], q.aloft ? f[1] : max(f[1], -dip), s * (q.spread ?? 2.8)],
      bend: V = [cos(b ?? 0), sin(b ?? 0), q.kneeZ ?? s * 0.12],
      k = joint(h, a, 9.3, 9.3, bend);
    all.push([i, h], [i + 1, k.mid], [i + 2, k.end]);
    const g = f[2] + spin;
    set(i + 3, [cos(g), sin(g), 0]);
  });
  // The rifle turns about a point in front of the breastbone, so every angle keeps both hands on it.
  const ax = cos(q.aim),
    ay = sin(q.aim),
    gm: V[] = [
      [ax, ay, 0],
      [-ay, ax, 0],
      [0, 0, 1],
    ],
    up = max(0, ay),
    dn = max(0, -ay);
  const low = q.low ?? 0,
    piv: V = [
      chest[0] + 1.2 + up * 2.2 + dn * 2.4 + low * (-2.6 + up * 2.4 + dn * 1.6),
      chest[1] - 1.5 + up * 2.6 - dn * 0.4 - low * (3.1 - up * 0.9 - dn * 0.6),
      -5.8 - low * 1.2,
    ],
    still = put(piv, gm, [(q.reach ?? 3.4) - up * 1.2 - dn * 2.2, q.twin ? -3 : -1.4, 0]),
    g = put(still, gm, [q.twin === 'far' ? 0 : -q.kick, 0, 0]);
  const far = put(still, gm, [TWIN[0] - (q.twin === 'far' ? q.kick : 0), TWIN[1], 11]);
  const sN = put(chest, cm, [-0.4, 3.1, -6]),
    sF = put(chest, cm, [-0.4, 3.1, 6]);
  const wN = q.handN ? put(chest, cm, q.handN) : put(g, gm, [-0.4, -1.3, -0.2]),
    wF = q.holdF
      ? q.holdF
      : q.handF
        ? put(chest, cm, q.handF)
        : q.twin
          ? put(far, gm, [-0.4, -1.3, 0.2])
          : put(g, gm, [6 + low * 2.2, -1.5, 0.2]);
  const eN = joint(sN, wN, 7.6, 7.6, [-0.75 - low * 0.6, -0.75 + low * 0.55, -0.35 - low * 0.2]),
    eF = joint(sF, wF, 8.4, 8.4, [0.1, -1, 0.2]);
  all.push([3, g], [12, sN], [13, eN.mid], [14, eN.end], [15, sF], [16, eF.mid], [17, eF.end]);
  // Umbilical: from the heart cage, under the arm, into the chamber.
  const a = put(chest, cm, [-7.6, -2.4, -1.5]),
    b = put(g, gm, [-4.5, 0.2, -0.9]),
    m: V = [(a[0] + b[0]) / 2 - 1.5, min(a[1], b[1]) - 6, -8.5];
  for (let i = 0; i < 7; i++) {
    const t = i / 6,
      u = 1 - t;
    all.push([18 + i, [0, 1, 2].map(k => u * u * a[k] + 2 * u * t * m[k] + t * t * b[k]) as V]);
  }
  if (q.twin) all.push([18, far]);
  all.forEach(([i, v]) => set(i, turn(v)));
  const tm = (m: V[]) =>
    spin ? m.map(([x, y, z]) => [x * cos(spin) - y * sin(spin), x * sin(spin) + y * cos(spin), z] as V) : m;
  mat(0, tm(pm));
  mat(3, tm(cm));
  mat(6, tm(hm));
  mat(9, tm(gm));
  set(25, [q.beat, q.open, q.gun ? (q.twin ? 2 : 1) : 0, q.out ?? 0]);
  const at = (o: V, l: V) => {
    const v = turn(put(o, gm, l));
    if (q.view) {
      const [r, u] = q.view,
        y = v[1] - 24;
      return [v[0] * r[0] + y * r[1] + v[2] * r[2], v[0] * u[0] + y * u[1] + v[2] * u[2] + 24] as [number, number];
    }
    return [v[0], v[1]] as [number, number];
  };
  return { J, M, muzzle: at(g, [15.2, 1.9, 0]) };
}

// Puts the giant's parts where they belong. Reads a pose, never changes the rules.
import type { Mesh, Scene } from '../../engine/renderer/Deep';
import type { Light } from '../../engine/renderer/Renderer';
import { EYES, HALO_Y, RING, TILE, TILES } from './shape';
import { HEAD, T, add, cross, onHalo, sub, unit, wrist, type Camera, type Pose, type Spot, type V3 } from './space';
export const FILES = Object.fromEntries(
  Object.entries(
    import.meta.glob<string>('../../assets/colossus/*.bin', { eager: true, query: '?url', import: 'default' }),
  ).map(([p, u]) => [p.split('/').pop()!.replace('.bin', ''), u]),
);
/** Column by column: right, up, towards us, place. */
export const place = (p: V3, x: V3 = [1, 0, 0], y: V3 = [0, 1, 0], z: V3 = [0, 0, 1], k: V3 = [1, 1, 1]) => [
  x[0] * k[0],
  x[1] * k[0],
  x[2] * k[0],
  0,
  y[0] * k[1],
  y[1] * k[1],
  y[2] * k[1],
  0,
  z[0] * k[2],
  z[1] * k[2],
  z[2] * k[2],
  0,
  p[0],
  p[1],
  p[2],
  1,
];
export const at = (q: Spot, x = 0, y = 0, z = 0, k = 1) =>
  place(add(add(add(q.p, q.t, x), q.u, y), q.n, z), q.t, q.u, q.n, [k, k, k]);
export interface Head {
  /** turned to the side, nodding, leaning, in radians */
  yaw: number;
  pitch: number;
  roll: number;
  jaw: number;
  /** three eyes, under 0 is burst */
  eyes: [number, number, number];
  push?: number;
  /** seconds; without it the giant never blinks */
  time?: number;
}
/** The part of the head's space a point is in, turned into the world. */
export function onHead(h: Head, [x, y, z]: V3): V3 {
  const cr = Math.cos(h.roll),
    sr = Math.sin(h.roll),
    cp = Math.cos(h.pitch),
    sp = Math.sin(h.pitch),
    cy = Math.cos(h.yaw),
    sy = Math.sin(h.yaw);
  [x, y] = [x * cr - y * sr, x * sr + y * cr];
  [y, z] = [y * cp - z * sp, y * sp + z * cp];
  [x, z] = [x * cy + z * sy, z * cy - x * sy];
  const p = h.push ?? 0;
  return [HEAD[0] + x + sy * p, HEAD[1] + y, HEAD[2] + z + cy * p];
}
export const HINGE: V3 = [0, -130, -20];
export function head(h: Head, heart = 1): Mesh[] {
  const o = onHead(h, [0, 0, 0]),
    axes = (q: Head, from: V3) =>
      (
        [
          [1, 0, 0],
          [0, 1, 0],
          [0, 0, 1],
        ] as V3[]
      ).map(a => sub(onHead(q, a), from)) as [V3, V3, V3],
    heat: [number, number, number, number] = [...h.eyes, heart],
    low = { ...h, pitch: h.pitch + h.jaw * 0.62 };
  return [
    ...['skull', 'fangs'].map(mesh => ({ mesh, model: place(o, ...axes(h, o)), heat })),
    ...['jaw', 'tusks'].map(mesh => ({
      mesh,
      model: place(onHead(h, HINGE), ...axes(low, onHead(low, [0, 0, 0]))),
      heat,
    })),
    ...h.eyes.flatMap((v, i) => eye(h, i, v, heart)),
  ];
}
/** Where each eye lies, how far its slit is turned, and its size. */
const PITS: [V3, number, number][] = [
  [[-168, 45, 296], -0.5, 1],
  [[168, 45, 296], 0.5, 1],
  [[0, 215, 312], Math.PI / 2, 1.16],
];
/** A ball and two lids that roll over it. The hotter an eye burns, the wider it is torn open; a burst one hangs. */
function eye(h: Head, i: number, heat: number, heart: number): Mesh[] {
  const [c, a, k] = PITS[i],
    t = (h.time ?? 0) + i * 0.13,
    blink = h.time === undefined || heat > 0.5 ? 0 : Math.max(0, 1 - Math.abs((t % 4.7) - 0.12) / 0.12),
    wide = heat <= 0 ? 0 : (0.45 + 0.55 * Math.min(1, heat)) * (1 - blink),
    ca = Math.cos(a),
    sa = Math.sin(a),
    o = onHead(h, [0, 0, 0]);
  const part = (mesh: string, roll: number, half: number): Mesh => {
    const cr = Math.cos(roll),
      sr = Math.sin(roll),
      put = ([x, y, z]: V3): V3 => {
        x *= half;
        y *= half;
        [y, z] = [y * cr - z * sr, y * sr + z * cr];
        return sub(onHead(h, [x * ca - y * sa, x * sa + y * ca, z]), o);
      };
    return {
      mesh,
      model: place(onHead(h, c), put([1, 0, 0]), put([0, 1, 0]), put([0, 0, 1]), [k, k, k]),
      heat: [heat, heat, heat, heart],
      tile: 90,
    };
  };
  if (heat < 0) {
    const axis = (p: V3) => sub(onHead(h, p), o);
    return [
      {
        mesh: 'wound',
        model: place(onHead(h, c), axis([1, 0, 0]), axis([0, 1, 0]), axis([0, 0, 1]), [k, k, k]),
        heat: [0, 0, 0, heart],
        tile: 90,
        dim: 0.8,
      },
    ];
  }
  const shut = 0.5 * (1 - wide) - 0.1 * wide;
  return [part('ball', 0, 1), part('lid', shut, 1), part('lid', -shut * 0.8, -1)];
}
/** The furnace shining out of its open mouth, for the lights of the frame. */
export function breath(cam: Camera, h: Head, heart = 1, time = 0): Light {
  const p = onHead(h, [0, -290 - 90 * h.jaw, 330]),
    q = cam.see(p),
    u = q.z;
  return {
    at: [q.x, q.y, u < 0 ? -170 * Math.log(1 - u / 170) : Math.min(u, 95)],
    range: Math.max(1, 520 * q.k),
    color: [1, 0.22, 0.03],
    k: q.k > 0 ? 5 * heart * h.jaw * (0.85 + 0.15 * Math.sin(time * 9 + Math.sin(time * 23))) : 0,
    air: 0.25 * h.jaw,
  };
}
export const body = (heart: number): Mesh => ({
  mesh: 'body',
  model: place([0, 0, 0]),
  heat: [0, 0, 0, heart],
  tile: 330,
});
export const arm = (o: Pose, /** the hand that holds the church, as it always is */ fingers = true): Mesh[] => {
  const c = Math.cos(o.fore),
    s = Math.sin(o.fore),
    m = place(wrist(o), [c, s, 0], [-s, c, 0]);
  return [
    { mesh: 'arm', model: m, bend: [1, 1800, 260, o.elbow] },
    { mesh: 'palm', model: m },
    ...(fingers ? [{ mesh: 'grip', model: m }] : []),
  ];
};
/** A muscle between two points. */
export function limb(a: V3, b: V3, thick = 1): Mesh {
  const x = sub(b, a),
    l = Math.hypot(...x),
    u = unit(x),
    z = unit(cross(u, Math.abs(u[1]) > 0.95 ? [0, 0, 1] : [0, 1, 0])),
    y = cross(z, u);
  return { mesh: 'limb', model: place(a, u, y, z, [l / 1000, thick, thick]) };
}
/** The free hand and the arm it hangs from. The hand stands on the road at this spot, raised by up; back moves it behind the road. */
export function slap(
  q: Spot,
  up: number,
  back: number,
  tilt = 0,
  /** the other way round, thumb to the right */
  turned = false,
  /** without its arm, where the head hides it */
  bare = false,
  /** its size */
  k = 1,
): Mesh[] {
  const c = Math.cos(tilt),
    s = Math.sin(tilt),
    y = add([q.u[0] * c, q.u[1] * c, q.u[2] * c], q.n, s),
    z = add([q.n[0] * c, q.n[1] * c, q.n[2] * c], q.u, -s),
    o = add(add(q.p, q.u, up), q.n, -back),
    hand = add(add(o, y, 250 * k), z, -1000 * k),
    sh: V3 = [1700, 4080, 0],
    mid = add(
      add([(hand[0] + sh[0]) / 2, (hand[1] + sh[1]) / 2, (hand[2] + sh[2]) / 2], [0.25, 0.4, -1], 900),
      q.u,
      300,
    );
  const claw: Mesh = { mesh: 'claw', model: place(o, turned ? [-q.t[0], -q.t[1], -q.t[2]] : q.t, y, z, [k, k, k]) };
  return bare ? [claw] : [claw, limb(mid, hand, 0.95 * k), limb(sh, mid, 1.35 * k)];
}
/** The flat hand on the halo, nails at s and the rest behind them, bent with the halo; its arm comes up from below, inside the ring. dir: which way it is dragged. out: pulled away inwards. */
export function drag(s: number, up: number, dir: number, out = 0): Mesh[] {
  const q = onHalo(s - dir * 640),
    a = add(add(q.p, q.u, up - 400), q.n, -330 - out),
    c: V3 = [HEAD[0] + (a[0] - HEAD[0]) * 0.45, HEAD[1] - 1500, HEAD[2] + (a[2] - HEAD[2]) * 0.45];
  return [
    {
      mesh: 'drag',
      model: place([s, HEAD[1] + HALO_Y + up, -out], [dir, 0, 0]),
      bend: [2, RING, HEAD[0], HEAD[2]],
      tile: 150,
    },
    limb(a, c, 0.6),
  ];
}
export const halo = (
  gone: (i: number) => boolean,
  drop: (i: number) => number = () => 0,
  /** how far it has been dragged round */
  turn = 0,
): Mesh[] => {
  const out: Mesh[] = [];
  for (let i = 0; i < TILES; i++)
    if (!gone(i))
      out.push({
        mesh: 'halo',
        model: place([i * TILE + turn, HEAD[1] + HALO_Y - drop(i), 0]),
        bend: [2, RING, HEAD[0], HEAD[2]],
        tile: 120,
      });
  return out;
};
/** The others, kneeling at the edge of the world. */
export const OTHERS: Mesh[] = (
  [
    [-11500, -900, -15000, 0.5, 1],
    [9800, -1500, -11500, -0.7, 1.05],
    [21500, -1800, -24000, -0.6, 1.2],
    [-27000, -2200, -27000, 0.7, 1.3],
    [2500, -3000, -39000, 0, 1.6],
    [5200, -1900, 17500, 3.4, 1.25],
    [-14500, -1500, 12500, 2.2, 1.1],
  ] as const
).map(([x, y, z, a, k]) => ({
  mesh: 'idol',
  model: place([x, y, z], [Math.cos(a), 0, -Math.sin(a)], [0, 1, 0], [Math.sin(a), 0, Math.cos(a)], [k, k, k]),
  tile: 900,
  heat: [0, 0, 0, 0.8],
}));
/** The black sun hangs behind its head, as seen from the front. */
export const SUN = unit([-0.36, 0.07, -1]);
export const scene = (cam: Camera, meshes: Mesh[], sunSize = 0.15, inside = false): Scene => ({
  meshes,
  pv: cam.pv,
  turn: [...cam.right, ...cam.up, ...cam.back],
  eye: cam.eye,
  far: cam.far,
  unit: 108 / (cam.far * T),
  lens: T,
  sun: SUN,
  sunSize: inside ? 0 : sunSize,
  fog: inside ? [-1e6, -2e6] : [1500, 300],
  eyes: EYES.flat(),
});
/** Where the sun stands on the stage, for the light that streams from it. */
export function sunAt(c: Camera, sun: readonly number[] = SUN): [number, number] {
  const w = -(sun[0] * c.back[0] + sun[1] * c.back[1] + sun[2] * c.back[2]);
  if (w < 0.12) return [0, 9999];
  const k = 108 / (w * T);
  return [
    (sun[0] * c.right[0] + sun[1] * c.right[1] + sun[2] * c.right[2]) * k,
    108 + (sun[0] * c.up[0] + sun[1] * c.up[1] + sun[2] * c.up[2]) * k,
  ];
}

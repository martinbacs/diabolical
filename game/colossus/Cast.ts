// The way in, drawn: the hall breaks open on the black sun, he is blown out over the clouds between claws that close behind him, hangs there, and
// comes down where the climb begins. No rules, only seconds. The giant itself is never shown: the pan out on the arm must stay the first sight of it.
import type { Mesh } from '../../engine/renderer/Deep';
import type { Frame, Light } from '../../engine/renderer/Renderer';
import type { Marks } from '../Marks';
import type { Limbs } from '../player/Limbs';
import { clamp, ease } from '../combat';
import { GAP, SMALL, shards } from '../bosses/Fist';
import { THEMES, lin } from '../levels/themes';
import { OTHERS, SUN, arm, limb, place } from './giant';
import { START } from './Climb';
import { add, cross, onArm, sub, unit, type Camera, type Pose, type Shot, type Spot, type V3 } from './space';
const { sin, cos, PI, max, min, exp } = Math,
  fire = lin(THEMES.giant.fire),
  cyan = lin('#59e6ff');
/** Seconds: he slips between the claws, they shut, he hangs still, he lands. */
export const SLIP = 1.25,
  SHUT = 1.55,
  HANG = 2.95,
  LAND = 5;
export const SKIPPED = LAND - 0.55;
/** When what is heard, and how hard it shakes. */
export const SOUNDS: [number, string, number][] = [
  [0.02, 'collapse', 16],
  [0.05, 'throw', 0],
  [SHUT - 0.04, 'bite', 12],
  [SHUT, 'handSlap', 0],
  [SHUT + 0.25, 'rubble', 3],
  [HANG - 0.1, 'lost', 0],
  [HANG + 0.55, 'throatFall', 0],
];
const REST: Pose = { fore: 0, elbow: 0.82 },
  W = onArm(0, REST).p,
  at = (x: number, y: number, z: number): V3 => [W[0] + x, W[1] + y, W[2] + z];
/** Where he goes: out through the back of the hall, straight up past its towers, over, and down. */
const FROM = at(-480, 190, -230),
  TOP = at(-330, 1750, -900),
  DOWN = at(START, 0, 0),
  YAW = Math.atan2(-SUN[0], -SUN[2]);
function path(t: number): V3 {
  const up = clamp((t - 0.35) / (HANG - 0.35), 0, 1),
    rise = 0.55 * (1 - (1 - up) ** 2.4) + 0.45 * ease(up),
    out = ease(up);
  if (t <= HANG)
    return [
      FROM[0] + (TOP[0] - FROM[0]) * out,
      FROM[1] + (TOP[1] - FROM[1]) * rise + 14 * min(t, 0.5),
      FROM[2] + (TOP[2] - FROM[2]) * out - 60 * min(t, 0.4),
    ];
  const k = clamp((t - HANG) / (LAND - HANG), 0, 1);
  return [
    TOP[0] + (DOWN[0] - TOP[0]) * ease(k * 1.02),
    TOP[1] + 7 + (DOWN[1] - TOP[1]) * k ** 2.3,
    TOP[2] - 24 + (DOWN[2] - TOP[2] + 24) * ease(k * 1.02),
  ];
}
export const flung = (t: number): Spot => ({ p: path(t), t: [1, 0, 0], u: [0, 1, 0], n: [0, 0, 1] });
/** He turns over as he flies, and is upright again when he comes down. */
export const spin = (t: number) =>
  -PI * 6 * (t < HANG ? 0.62 * (1 - (1 - t / HANG) ** 2) : 0.62 + 0.38 * ease((t - HANG) / (LAND - 0.25 - HANG)));
/** The first picture of the road, as near as act 1's. */
export const CLOSE: Shot = { half: 112, x: 26, y: 62, yaw: -0.16, pitch: 0.05, roll: 0 };
const HALF = 108 / SMALL;
/** Seconds, and what the camera wants to see from there on. */
const KEYS: [number, Shot][] = [
  [0, { half: HALF, x: (-GAP[0] * HALF) / 108, y: (-(GAP[1] - 108) * HALF) / 108, yaw: YAW, pitch: -0.05, roll: 0 }],
  [0.55, { half: HALF * 0.8, x: 0, y: 0, yaw: YAW, pitch: -0.1, roll: 0.1 }],
  [SLIP, { half: 150, x: 0, y: 60, yaw: YAW - 0.35, pitch: -1.02, roll: 0.7 }],
  [SHUT + 0.3, { half: 330, x: 0, y: -60, yaw: YAW - 0.1, pitch: 0.75, roll: 2.6 }],
  [HANG - 0.35, { half: 1500, x: 0, y: 0, yaw: YAW, pitch: 0.02, roll: 2 * PI }],
  [HANG + 0.25, { half: 1650, x: 0, y: 60, yaw: YAW, pitch: 0, roll: 2 * PI }],
  [HANG + 1.05, { half: 330, x: 0, y: -40, yaw: YAW * 0.4, pitch: 0.3, roll: 2 * PI + 0.3 }],
  [LAND, { ...CLOSE, roll: 2 * PI }],
];
/** From one to the next without ever stopping in between: a curve through all of them. */
function glide(i: number, t: number): Shot {
  const [a, A] = KEYS[i],
    [b, B] = KEYS[i + 1],
    l = b - a,
    u = clamp((t - a) / l, 0, 1),
    get = (k: keyof Shot) => {
      const v = (o: Shot) => (k === 'half' ? Math.log(o.half) : o[k]),
        slope = (j: number) => {
          if (j === 0 || j === KEYS.length - 1) return 0;
          const [p, P] = KEYS[j - 1],
            [q, Q] = KEYS[j],
            [r, R] = KEYS[j + 1],
            d = (v(Q) - v(P)) / (q - p),
            e = (v(R) - v(Q)) / (r - q);
          return d * e <= 0 ? 0 : (2 * d * e) / (d + e);
        },
        p = v(A),
        q = v(B),
        w = p + (q - p) * u * u * (3 - 2 * u) + slope(i) * l * u * (1 - u) ** 2 - slope(i + 1) * l * u * u * (1 - u);
      return k === 'half' ? exp(w) : w;
    };
  return { half: get('half'), x: get('x'), y: get('y'), yaw: get('yaw'), pitch: get('pitch'), roll: get('roll') };
}
export function view(t: number): { spot: Spot; shot: Shot } {
  let i = 0;
  while (i < KEYS.length - 2 && t >= KEYS[i + 1][0]) i++;
  const spot = flung(t);
  if (t > LAND - 0.5) {
    /* waits for him on the road */ const k = ease((t - LAND + 0.5) / 0.3);
    spot.p = [0, 1, 2].map(j => spot.p[j] + (DOWN[j] - spot.p[j]) * k) as V3;
  }
  return { spot, shot: glide(i, t) };
}
/** How big the black sun is: he is flung at it. */
export const swell = (t: number) => 0.15 + 0.1 * ease((t - SHUT) / 1) * (1 - ease((t - HANG - 0.3) / 1.2));
export const flash = (t: number) => 0.85 * exp(-t * 7);
/** The slabs of the hall, still flying past. */
export const around = (t: number): Partial<Frame> => {
  if (t > 1.9) return {};
  const s = shards(0.02 + 0.5 * t + 1.1 * max(0, t - 0.3) ** 1.6);
  s.cam[2] += 150 * ease(t / 0.9);
  s.power = 1.4 * exp(-t * 0.8) + 0.2;
  return { shards: s };
};
const rnd = (i: number) => {
  const v = sin(i * 91.3 + 5.7) * 43758.5453;
  return v - Math.floor(v);
};
/** A claw from its root to its point. */
function nail(a: V3, b: V3, wide: number): Mesh {
  const x = sub(b, a),
    y = unit(x),
    z = unit(cross(y, [0, 0, 1]));
  return { mesh: 'thorn', model: place(a, cross(y, z), y, z, [wide, Math.hypot(...x) / 100, wide]), tile: 150 };
}
/** Four claws and a thumb round his way out, k from open to locked. They sink back into the dark afterwards. */
function claws(k: number, sunk: number): Mesh[] {
  const out: Mesh[] = [],
    Q = add(path(SLIP), [0, 1, 0], 40 - sunk),
    C = at(-480, -sunk, -260),
    go = (a: number, l: number, far: number, y: number): V3 => [
      Q[0] + (C[0] - Q[0]) * y + cos(a) * far * l,
      Q[1] + (C[1] - Q[1]) * y,
      Q[2] + (C[2] - Q[2]) * y + sin(a) * far * l,
    ],
    mix = (a: number, b: number) => a + (b - a) * k;
  for (const [a, l, w] of [
    [2.5, 1, 0.34],
    [3.05, 1.12, 0.36],
    [3.6, 1.08, 0.35],
    [4.15, 0.92, 0.31],
    [0.1, 1, 0.42],
  ]) {
    const A = go(a, l, 620, 1),
      B = go(a, l, mix(900, 700), 0.5),
      D = go(a, l, mix(960, 420), mix(-0.35, -0.02)),
      E = go(a, l, mix(800, 170), mix(-0.75, -0.26)),
      F = go(a, l, mix(640, 12), mix(-1, 0.03));
    out.push(limb(A, B, w), limb(B, D, w * 0.86), limb(D, E, w * 0.68), nail(add(E, unit(sub(F, E)), -30), F, w * 9.5));
  }
  return out;
}
/** Pieces of the church that fly with him: what they are, how fast each way, how big. */
const BITS = Array.from({ length: 26 }, (_, i) => ({
  mesh: ['halo', 'thorn', 'halo', 'p-vert'][i % 4],
  a: i * 2.4,
  v: 120 + 520 * rnd(i),
  up: 1050 + 900 * rnd(i + 30),
  w: 1 + 3 * rnd(i + 60),
  k: 0.35 + 1.1 * rnd(i + 90) ** 2,
}));
const bitAt = (b: (typeof BITS)[0], t: number): V3 => {
  const s = (1 - exp(-1.1 * t)) / 1.1;
  return add(add(FROM, [cos(b.a), 0, sin(b.a)], b.v * s * 1.6), [0, 1, 0], b.up * s * 1.55 - 170 * t * t);
};
export function stage(t: number, pose: Pose): Mesh[] {
  const out: Mesh[] = [...OTHERS];
  if (t > HANG + 0.6) out.push(...arm(pose));
  if (t > 0.3 && t <= HANG + 0.6)
    out.push(
      ...claws(
        0.62 * ease((t - 0.3) / (SLIP - 0.3)) + 0.38 * ease((t - SLIP) / (SHUT - SLIP)) ** 2,
        1300 * ease((t - SHUT - 0.5) / 1),
      ),
    );
  if (t > 0.25)
    for (const b of BITS) {
      const g = b.a + b.w * t,
        c = cos(g),
        s = sin(g),
        q = cos(g * 0.7),
        r = sin(g * 0.7);
      out.push({
        mesh: b.mesh,
        model: place(bitAt(b, t), [c, s * q, s * r], [-s, c * q, c * r], [0, -r, q], [b.k, b.k, b.k]),
        tile: 120,
        dim: 0.9,
      });
    }
  return out;
}
/** Fire where the church was, and sparks that rise with him. */
export function blaze(t: number, cam: Camera, m: Marks, l: Light[]) {
  const p = cam.see(at(-480, 260, 0)),
    live = exp(-max(0, t - 0.3) * 0.5);
  if (p.k > 0) {
    l.push({
      at: [clamp(p.x, -260, 260), clamp(p.y, -60, 260), 30],
      range: clamp(900 * p.k, 60, 420),
      color: fire,
      k: 6 * live,
      air: 0.5 * live,
    });
    if (t > 0.8)
      for (let i = 0; i < 9; i++) {
        const q = cam.see(at(-480 + 190 * sin(i * 2.4), 150 + 130 * rnd(i), 150 * cos(i * 2.4)));
        if (q.k > 0 && Math.abs(q.x) < 260)
          m.coal(q.x, q.y, min(13, (70 + 60 * rnd(i + 5)) * q.k * (0.6 + 0.4 * live)), 0, i);
      }
  }
  for (let i = 0; i < 46; i++) {
    const b = { mesh: '', a: i * 2.4 + 1, v: 60 + 560 * rnd(i + 200), up: 700 + 1500 * rnd(i + 300), w: 0, k: 1 },
      q = cam.see(bitAt(b, t)),
      o = cam.see(bitAt(b, max(0, t - 0.05)));
    if (t > 0.2 && q.k > 0 && o.k > 0 && Math.abs(q.x) < 230 && Math.hypot(q.x - o.x, q.y - o.y) < 160)
      m.beam(o.x, o.y, q.x, q.y, min(2.6, 0.4 + 7 * q.k * rnd(i)), 1);
  }
}
/** Far away he is a spark with a thread of light behind it. */
export function spark(t: number, cam: Camera, L: Limbs, l: Light[]) {
  const p = cam.see(path(t)),
    q = cam.see(path(max(0, t - 0.12))),
    k = ease((0.3 - p.k) / 0.15);
  if (p.k <= 0) return;
  if (k > 0) {
    L.part([p.x, p.y, 60], max(1.3, 5 * p.k) * k, [q.x, q.y, 60], 0.3, 6, 0, 1);
    L.part([p.x - 3 * k, p.y, 61], 0.4, [p.x + 3 * k, p.y, 61], 0.4, 6, 0, 1);
  }
  l.unshift({
    at: [p.x, p.y + 20 * min(1, p.k), 62],
    range: 40 + 50 * min(1, p.k),
    color: cyan,
    k: 1.6 + k,
    air: 0.25 + 0.5 * k,
  });
}

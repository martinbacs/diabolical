// How it ends, drawn: the giant blown to pieces, and everything it was falling into the black sun, he last. No rules, only seconds.
import type { Mesh } from '../../engine/renderer/Deep';
import type { Light } from '../../engine/renderer/Renderer';
import type { Marks } from '../Marks';
import type { Limbs } from '../player/Limbs';
import { clamp, ease } from '../combat';
import { THEMES, lin } from '../levels/themes';
import { OTHERS, SUN, at as onRoad, body, head, place, type Head } from './giant';
import { T as TAN, add, mixShot, onArm, unit, Camera, type Pose, type Shot, type Spot, type V3 } from './space';
import { TILE } from './shape';
const { sin, cos, PI, max, min, exp } = Math;
const fire = lin(THEMES.giant.fire),
  cyan = lin('#59e6ff');
/** Seconds: it cracks, bursts, hangs in the air, and is swallowed. */
export const CRACKS = [0.5, 0.95, 1.3, 1.6],
  BURST = 2,
  HOLD = 3.9,
  END = 7.1;
const CHEST: V3 = [0, 3900, 500],
  YAW = Math.atan2(-SUN[0], -SUN[2]),
  WIDE: Shot = { half: 2500, x: 0, y: 0, yaw: YAW, pitch: -0.03, roll: 0 },
  MID: Spot = { p: [0, 4150, 0], t: [1, 0, 0], u: [0, 1, 0], n: [0, 0, 1] };
/** Turned by an angle about an axis, column by column. */
function turned([x, y, z]: V3, a: number): [V3, V3, V3] {
  const c = cos(a),
    s = sin(a),
    k = 1 - c;
  return [
    [c + x * x * k, y * x * k + z * s, z * x * k - y * s],
    [x * y * k - z * s, c + y * y * k, z * y * k + x * s],
    [x * z * k + y * s, y * z * k - x * s, c + z * z * k],
  ];
}
/** One piece of it: where it was, where it flies, how it turns, how big. middle: the point it turns about. */
interface Bit {
  mesh: string;
  p: V3;
  v: V3;
  axis: V3;
  w: number;
  k: number;
  tile: number;
  middle: V3;
  late: number;
  from: number;
  heat?: Mesh['heat'];
}
const rnd = (i: number) => {
  const v = sin(i * 127.1 + 11.7) * 43758.5453;
  return v - Math.floor(v);
};
const bit = (i: number, mesh: string, p: V3, fly: number, k = 1, middle: V3 = [0, 0, 0], tile = 210, from = 0): Bit => {
  const out = unit([
    p[0] - CHEST[0] + 300 * (rnd(i) - 0.5),
    p[1] - CHEST[1] + 500 * (rnd(i + 40) - 0.35),
    p[2] - CHEST[2] + 900 * rnd(i + 80),
  ]);
  return {
    mesh,
    p,
    v: [out[0] * fly, out[1] * fly, out[2] * fly],
    axis: unit([rnd(i + 7) - 0.5, rnd(i + 17) - 0.5, rnd(i + 27) - 0.5]),
    w: (0.25 + 0.5 * rnd(i + 3)) * (i % 2 ? 1 : -1),
    k,
    tile,
    middle,
    late: rnd(i + 60) * 0.5,
    from,
  };
};
const BITS: Bit[] = [
  bit(1, 'skull', [0, 5420, 420], 900, 1, [0, 120, 0], 210),
  bit(1, 'fangs', [0, 5420, 420], 900, 1, [0, 120, 0], 210),
  bit(2, 'jaw', [160, 5150, 700], 1500, 1, [0, -200, 200]),
  bit(2, 'tusks', [160, 5150, 700], 1500, 1, [0, -200, 200]),
  bit(3, 'palm', [-3300, 4200, 400], 1500, 1, [-700, 300, 0]),
  bit(3, 'grip', [-3300, 4200, 400], 1500, 1, [-700, 300, 0]),
  bit(4, 'claw', [1900, 3900, 900], 1700, 1, [-100, 150, -400]),
  ...(
    [
      [-1300, 4300, 300],
      [-2300, 4200, 350],
      [1300, 4300, 200],
      [1900, 3300, 500],
      [-900, 2300, 900],
      [950, 2200, 900],
      [-500, 1200, 1200],
      [600, 1000, 1000],
    ] as V3[]
  ).map((p, i) =>
    bit(10 + i, 'limb', p, 1500 + 900 * rnd(i + 5), 0.9 + 0.7 * rnd(i), [500, 0, 0], 210, rnd(i + 90) * 6),
  ),
  ...Array.from({ length: 9 }, (_, i): Bit => {
    const a = (i * PI * 2) / 9;
    return bit(
      30 + i,
      'chest',
      [cos(a) * 700, 3900 + sin(a) * 800, 700],
      1500 + 1200 * rnd(i + 2),
      2.6,
      [0, -250, 0],
      150,
      a + PI / 2,
    );
  }),
  ...Array.from({ length: 8 }, (_, i): Bit => {
    const a = (i * PI) / 4 + 0.3;
    return bit(
      50 + i,
      'flank',
      [cos(a) * 1000, 3700 + sin(a) * 1500, 300],
      1300 + 1300 * rnd(i + 9),
      2.2,
      [0, -500, 0],
      210,
      a + PI / 2,
    );
  }),
  ...Array.from({ length: 12 }, (_, i): Bit => {
    const a = (i * PI) / 6;
    return bit(
      70 + i,
      'halo',
      [sin(a) * 640, 5310, 420 + cos(a) * 640],
      1500 + 1700 * rnd(i + 33),
      1.5,
      [TILE / 2, 0, 0],
      120,
      a,
    );
  }),
];
/** Seconds since the burst, slowed down: it flies out hard and then nearly hangs. */
const fling = (u: number) => (1 - exp(-1.7 * u)) / 1.7 + 0.05 * u;
/** How far the sun has drawn a thing in. */
const drawn = (u: number, late: number) => {
  const q = max(0, u - (HOLD - BURST) - late);
  return 5200 * q ** 2.35;
};
/** Where he is. Blown out of its chest at the camera, he hangs there a moment with all of it behind him, and is taken last. */
export function flung(t: number): Spot {
  const eye = near(view(t)),
    u = t - BURST,
    k = 1 - exp(-3.4 * max(0, u)),
    p: V3 = [0, 1, 2].map(i => CHEST[i] + (eye[i] - CHEST[i]) * k) as V3,
    q = max(0, t - HOLD - 0.35),
    far = 2600 * q ** 3 + 900 * q * q;
  return { ...MID, p: add(p, SUN, far) };
}
const lens = new Camera();
/** A place just before the camera, a little to the right and low. */
const near = ({ spot, shot }: { spot: Spot; shot: Shot }): V3 => {
  lens.aim(spot, shot, 16 / 9);
  return add(add(add(lens.eye, lens.back, -135), lens.right, 25), lens.up, -34);
};
/** What the camera sees: closing in while it cracks, thrown back by the burst, then sinking after him. */
export function view(t: number): { spot: Spot; shot: Shot } {
  const back = ease((t - BURST) / 0.9),
    fall = ease((t - HOLD) / 3);
  return {
    spot: MID,
    shot: {
      ...mixShot({ ...WIDE, half: 3000, x: -200 }, WIDE, ease(t / BURST)),
      half: (3000 - 700 * ease(t / BURST)) * (1 + 0.45 * back),
      roll: 0.1 * ease((t - HOLD) / 3.2) * 1,
      x: -200 * (1 - fall),
    },
  };
}
/** When it sees him. */
export const SEES = 5.5;
/** How big the black sun is. */
export const swell = (t: number) =>
  0.15 + 0.1 * ease((t - BURST) / 1.8) + 0.2 * ease((t - HOLD - 0.2) / 1.2) + 1.05 * ease((t - SEES - 0.15) / 1.3) ** 2;
/** It is a shut eye. It opens on him, tightens when it sees him, and then its pupil is all there is. */
export const look = (t: number): [number, number] =>
  t < HOLD + 0.5
    ? [0, 0]
    : [
        ease((t - HOLD - 0.5) / 0.75) -
          0.45 * ease((t - SEES) / 0.13) +
          0.45 * ease((t - SEES - 0.3) / 0.3) +
          9 * ease((t - SEES - 0.55) / 0.9) ** 2,
        0.15 + 0.85 * ease((t - SEES) / 0.15),
      ];
/** White of the burst, 0..1. */
export const flash = (t: number) =>
  t < BURST - 0.06 ? 0 : t < BURST ? (t - BURST + 0.06) / 0.06 : max(0, 1 - (t - BURST) / 0.75) ** 1.6;
export function blast(t: number, pose: Pose): Mesh[] {
  const crack = clamp(t / BURST, 0, 1),
    u = t - BURST,
    off = max(0, t - HOLD - 0.5);
  const others = OTHERS.map((m, i) => {
    const M = [...(m.model as number[])],
      q = 2600 * max(0, off - i * 0.12) ** 2.3;
    for (let k = 0; k < 3; k++) M[12 + k] += SUN[k] * q + (k === 1 ? min(2600, q * 0.5) : 0);
    return { ...m, model: M };
  });
  if (u < 0) {
    const shiver = 9 * crack * sin(t * 83),
      h: Head = {
        yaw: 0,
        pitch: -0.5 * ease(t / 1.1),
        roll: 0.12 * sin(t * 5) * crack,
        jaw: ease(t / 0.7),
        eyes: [-1, -1, -1],
        push: shiver,
      };
    const b = body(1 + 5 * crack ** 2);
    return [
      { ...b, model: place([shiver, 0, 0]) },
      ...head(h, 1 + 4 * crack),
      {
        mesh: 'arm',
        model: place(add(onArm(0, pose).p, [shiver, 0, 0]), onArm(0, pose).t, onArm(0, pose).u),
        bend: [1, 1800, 260, pose.elbow],
      },
      { mesh: 'palm', model: onRoad(onArm(0, pose)) },
      { mesh: 'grip', model: onRoad(onArm(0, pose)) },
      ...others,
    ];
  }
  const s = fling(u),
    out: Mesh[] = t > 6.6 ? [] : [...others];
  for (const b of BITS) {
    const pull = drawn(u, b.late);
    if (pull > 48000) continue;
    const [X0, Y0, Z0] = turned([0, 0, 1], b.from),
      [X, Y, Z] = turned(b.axis, b.w * (s * 2.2 + max(0, u - 1.9) * 1.2)),
      go = (v: V3): V3 => [
        X[0] * v[0] + Y[0] * v[1] + Z[0] * v[2],
        X[1] * v[0] + Y[1] * v[1] + Z[1] * v[2],
        X[2] * v[0] + Y[2] * v[1] + Z[2] * v[2],
      ],
      x = go(X0),
      y = go(Y0),
      z = go(Z0),
      m = b.middle,
      c = add(add(b.p, b.v, s), SUN, pull);
    out.push({
      mesh: b.mesh,
      model: place(add(add(add(c, x, -m[0] * b.k), y, -m[1] * b.k), z, -m[2] * b.k), x, y, z, [b.k, b.k, b.k]),
      tile: b.tile * b.k ** 0.5,
      dim: 1,
      heat: ['skull', 'jaw', 'fangs', 'tusks'].includes(b.mesh)
        ? [-1, -1, -1, 1.5]
        : [1, 1, 1, max(0.3, 2.4 * exp(-u))],
    });
  }
  return out;
}
/** Fire on the stage: light that breaks out of its chest, then the ball of fire and burning lumps with tails. */
export function blaze(t: number, cam: Camera, m: Marks, l: Light[]) {
  const c = cam.see(CHEST),
    u = t - BURST;
  if (u < 0) {
    let n = 0;
    for (const at of CRACKS) {
      const v = t - at;
      if (v > 0)
        for (let i = 0; i < 3; i++) {
          const a = n * 2.4 + i * 2.09 + 0.4 + 0.15 * v,
            R = (20 + 190 * ease(v / 0.3) + 9 * sin(t * 31 + i)) * (0.45 + 0.8 * rnd(n * 3 + i));
          m.beam(
            c.x + cos(a) * 3,
            c.y + sin(a) * 3,
            c.x + cos(a) * R,
            c.y + sin(a) * R * 0.9,
            0.9 + 1.5 * ease(v / 0.3) * rnd(n + i * 5),
            1,
          );
        }
      n++;
    }
    l.push({ at: [c.x, c.y, 60], range: 50 + 45 * n, color: fire, k: 1.2 + 1.7 * n, air: 0.06 + 0.05 * n });
    return;
  }
  const live = exp(-u * 1.5),
    s = fling(u);
  l.push({ at: [c.x, c.y, 40], range: 420, color: lin('#ffb27a'), k: 9 * live + 0.2, air: 0.9 * live });
  if (u > 0.2)
    for (let i = 0; i < 22; i++) {
      const a = i * 2.4,
        sp = 1200 + 2600 * rnd(i + 3),
        v: V3 = [cos(a) * sp, sin(a) * sp * 0.8 + 500, 900 * rnd(i + 9)],
        w: V3 = add(add(CHEST, v, s), SUN, drawn(u, rnd(i + 2) * 0.5)),
        p = cam.see(w),
        R = 560 * p.k * (0.18 + rnd(i + 1) ** 3) * min(1, 0.35 + live);
      if (R > 0.8 && p.k > 0) {
        const q = cam.see(add(add(CHEST, v, fling(max(0, u - 0.16))), SUN, drawn(max(0, u - 0.16), rnd(i + 2) * 0.5)));
        m.beam(q.x, q.y, p.x, p.y, R * 0.35, 1);
        m.coal(p.x, p.y, R, 0, i);
      }
    }
  if (u < 0.9)
    for (let i = 0; i < 16; i++) {
      const a = i * 2.4,
        R = 360 * (1 - exp(-3.6 * u)) * (0.35 + 0.65 * rnd(i + 21));
      m.beam(
        c.x + cos(a) * R * 0.45,
        c.y + sin(a) * R * 0.42,
        c.x + cos(a) * R,
        c.y + sin(a) * R * 0.92,
        (1 + 5 * rnd(i + 31)) * (1 - u / 0.9),
        1,
      );
    }
}
/** When he is too far away to see, he is a spark with a thread of light behind it. */
export function spark(t: number, cam: Camera, L: Limbs, l: Light[]) {
  const p = cam.see(flung(t).p),
    q = cam.see(flung(max(HOLD, t - 0.13)).p),
    k = ease((t - HOLD - 0.2) / 0.8);
  if (p.k <= 0) return;
  if (k > 0) {
    L.part([p.x, p.y, 60], max(1.5, 5 * p.k) * k, [q.x, q.y, 60], 0.3, 6, 0, 1);
    L.part([p.x - 3.4 * k, p.y, 61], 0.4, [p.x + 3.4 * k, p.y, 61], 0.4, 6, 0, 1);
  }
  l.unshift({
    at: [p.x, p.y + 20 * min(1, p.k), 62],
    range: 34 + 46 * min(1, p.k),
    color: cyan,
    k: 1.6 + k,
    air: 0.3 + 0.7 * k,
  });
}
/** The pupil is all there is: dark, and in it one dot of light. The dot tears open, and all is white. Zone three begins on that white. */
export const WHITE = END + 0.75;
export const last = (t: number, L: Limbs, l: Light[]) => {
  const k = ease((t - END) / 0.15),
    r = 0.7 + 0.6 * k;
  L.part([0, 108, 60], r, [0, 108.1, 60], r, 6, 0, 1);
  l.push({ at: [0, 108, 62], range: 26 + 8 * sin((t - END) * 14), color: lin('#d8fbff'), k: 2.6 * k, air: 0.8 * k });
};

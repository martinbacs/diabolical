// The way out of act 1. Something outside lifts the whole hall off him, like a lid. The black sun stands there and its light comes in over the floor, and everything is still for a moment. Then it lets go.
// Only looks, in seconds since the dark. What lifts it is never shown, except for its fingertips: the pan out in act 2 must stay the first sight of it.
import type { Mesh } from '../../engine/renderer/Deep';
import type { Sunlight } from '../../engine/renderer/Day';
import type { Light } from '../../engine/renderer/Renderer';
import { clamp, ease } from '../combat';
import { limb, place } from '../colossus/giant';
import { unit, type Shot, type Spot, type V3 } from '../colossus/space';
import { THEMES, lin } from '../levels/themes';
const { sin, cos, exp, max, min } = Math;
/** It comes loose, tears off the floor, hangs still, is let go, is down again. */
export const LOOSE = 1.5,
  TEAR = 2.5,
  HANG = 6.4,
  DROP = 8.1,
  SLAM = 9.85,
  END = 10.55;
/** It slips a little, and he starts to run. */
export const SLIP = 7.65;
export const HIGH = 430;
const rnd = (i: number) => {
  const v = sin(i * 91.3 + 5.7) * 43758.5453;
  return v - Math.floor(v);
};
export const lift = (t: number) => {
  if (t > DROP) return (HIGH - 26) * max(0, 1 - ((t - DROP) / (SLAM - DROP)) ** 2);
  const u = clamp((t - TEAR) / (HANG - TEAR), 0, 1);
  return (
    10 * ease((t - LOOSE) / 0.12) +
    12 * ease((t - LOOSE - 0.6) / 0.14) +
    (HIGH - 22) * (0.35 * u * u + 0.65 * u * u * (3 - 2 * u)) -
    26 * ease((t - SLIP) / 0.16)
  );
};
const hold = (t: number) => ease((t - TEAR) / 2) * (1 - ease((t - DROP) / 0.5));
/** Where the lid is, a little askew, because it hangs from one side. */
function lid(t: number): number[] {
  const k = hold(t),
    a = k * (0.035 + 0.014 * sin(t * 1.1)),
    b = k * (0.03 + 0.012 * sin(t * 0.8 + 1)),
    c = cos(a),
    s = sin(a),
    d = cos(b),
    e = sin(b),
    j = exp(-max(0, t - LOOSE) * 4) * +(t > LOOSE) + exp(-max(0, t - TEAR) * 2) * +(t > TEAR) * 1.4;
  return place(
    [1.3 * j * sin(t * 71), lift(t) + 0.8 * j * sin(t * 83), 0],
    [c, s, 0],
    [-s * d, c * d, e],
    [s * e, -c * e, d],
  );
}
const on = (m: number[], [x, y, z]: V3): V3 => [
  m[0] * x + m[4] * y + m[8] * z + m[12],
  m[1] * x + m[5] * y + m[9] * z + m[13],
  m[2] * x + m[6] * y + m[10] * z + m[14],
];
/** What held the hall to its floor: where, how far it stretches before it breaks, how thick. */
const CORDS = Array.from({ length: 22 }, (_, i) => {
  const q = i / 22,
    back = i % 2 === 0;
  return {
    x: back ? -270 + 540 * ((q * 1.0 + 0.02) % 1) : i % 4 === 1 ? -292 : 292,
    z: back ? -388 : 120 - 480 * rnd(i),
    far: 45 + 130 * rnd(i + 9),
    w: 0.05 + 0.07 * rnd(i + 20),
    lean: 24 * (rnd(i + 31) - 0.5),
  };
});
export function stage(t: number): Mesh[] {
  const m = lid(t),
    out: Mesh[] = [
      { mesh: 'ground', model: place([0, 0, 0]), tile: 190 },
      { mesh: 'hall', model: m, tile: 210 },
    ],
    y = lift(t);
  /* It hooks its fingers in once there is a gap, and opens them to let go. */
  if (t > TEAR - 0.3 && t < SLAM) {
    const go = t - DROP,
      wide = 1 + 0.5 * (1 - ease((t - TEAR + 0.3) / 1)) + 0.42 * ease(go / 0.45),
      g = go > 0 ? lid(DROP) : [...m];
    for (let i = 0; i < 3; i++) g[i] *= wide;
    g[13] += 500 * ease((go - 0.25) / 1.3);
    out.push({ mesh: 'grasp', model: g, tile: 130, dim: 0.5 });
  }
  if (t > LOOSE && t < DROP + 1)
    for (const c of CORDS) {
      const up = on(m, [c.x + c.lean, 30, c.z]),
        since = (y - c.far) / 60;
      if (y < c.far) out.push(limb([c.x, -6, c.z], up, c.w * (1 - 0.55 * (y / c.far))));
      else {
        const l = 30 + c.far * 0.5 * exp(-since * 2.2),
          s = 10 * sin(t * 3 + c.x) * exp(-since * 0.4);
        out.push(limb(up, [up[0] + s, up[1] - l, up[2]], c.w * 0.7));
        out.push(limb([c.x, -6, c.z], [c.x - s, 6 + c.far * 0.3 * exp(-since * 2), c.z + 6], c.w * 0.8));
      }
    }
  return out;
}
export const SUN = { at: unit([0.02, 0.17, -1]), size: 0.21 };
export const day = (t: number, he: V3): Sunlight => ({
  at: [0, 120, -60],
  reach: 820,
  color: lin(THEMES.giant.key).map((c, i) => 3.2 * (0.55 * c + 0.45 * [1, 0.62, 0.34][i])),
  air: [
    0.07 + 1.2 * exp(-max(0, t - TEAR - 0.8) * 0.95) * +(t > LOOSE) + 0.6 * ease((t - SLAM) / 0.1),
    130 + 200 * ease((t - SLAM) / 0.5),
  ],
  dim: 0.88,
  him: he,
  back: [0, -20, -230, 3.2 * ease(lift(t) / 130)],
});
const KEYS: [number, Shot][] = [
  [0, { half: 108, x: 0, y: 66, yaw: 0, pitch: 0, roll: 0 }],
  [LOOSE, { half: 132, x: 0, y: 70, yaw: 0, pitch: 0.02, roll: 0 }],
  [TEAR + 0.6, { half: 150, x: 0, y: 72, yaw: 0, pitch: 0.05, roll: 0 }],
  [HANG - 0.4, { half: 214, x: 16, y: 118, yaw: 0, pitch: 0.06, roll: 0 }],
  [DROP + 0.1, { half: 224, x: 20, y: 124, yaw: 0, pitch: 0.06, roll: 0 }],
  [SLAM - 0.5, { half: 165, x: 50, y: 84, yaw: 0, pitch: 0.05, roll: 0 }],
  [SLAM, { half: 150, x: 30, y: 84, yaw: 0, pitch: 0.04, roll: 0 }],
  [END, { half: 165, x: 60, y: 100, yaw: 0, pitch: 0.02, roll: 0.05 }],
];
/** At rest at every key but the ones it only passes. */
export function shot(t: number): Shot {
  let i = 0;
  while (i < KEYS.length - 2 && t >= KEYS[i + 1][0]) i++;
  const k = KEYS.length,
    [a, A] = KEYS[i],
    [b, B] = KEYS[i + 1],
    l = b - a,
    u = clamp((t - a) / l, 0, 1),
    get = (n: keyof Shot) => {
      const slope = (j: number) => {
          if (j <= 0 || j >= k - 1) return 0;
          const d = (KEYS[j][1][n] - KEYS[j - 1][1][n]) / (KEYS[j][0] - KEYS[j - 1][0]),
            e = (KEYS[j + 1][1][n] - KEYS[j][1][n]) / (KEYS[j + 1][0] - KEYS[j][0]);
          return d * e <= 0 ? 0 : (2 * d * e) / (d + e);
        },
        p = A[n],
        q = B[n];
      return p + (q - p) * u * u * (3 - 2 * u) + slope(i) * l * u * (1 - u) ** 2 - slope(i + 1) * l * u * u * (1 - u);
    };
  return { half: get('half'), x: get('x'), y: get('y'), yaw: get('yaw'), pitch: get('pitch'), roll: get('roll') };
}
export const shake = (t: number) =>
  (t > LOOSE ? 3 * exp(-(t - LOOSE) * 6) : 0) +
  (t > LOOSE + 0.6 ? 3 * exp(-(t - LOOSE - 0.6) * 6) : 0) +
  (t > TEAR ? 1.6 * exp(-(t - TEAR) * 1.1) : 0) +
  (t > SLIP ? 3 * exp(-(t - SLIP) * 5) : 0) +
  (t > SLAM ? 11 * exp(-(t - SLAM) * 4) : 0);
export const spot = (x: number): Spot => ({ p: [x, 0, 0], t: [1, 0, 0], u: [0, 1, 0], n: [0, 0, 1] });
/** What he does: stands still, looks round, and runs for it. */
export const keys = (t: number) =>
  t < SLIP + 0.12 || t > SLAM ? {} : { right: true, sprint: true, dash: t > SLAM - 0.5 && t < SLAM - 0.38 };
/** How fast the air that the hall pushes out carries him, on top of his own legs, so that he always just makes it; and how he flies once it is down. */
export const carry = (t: number, x: number, v: number) =>
  t < SLIP + 0.3 || t > SLAM - 0.06 ? 0 : max(0, (352 - x) / (SLAM - 0.04 - t) - v);
export const thrown = (t: number): V3 | null => {
  const u = t - SLAM - 0.03;
  return u > 0 ? [520 * u, 30 + 330 * u - 260 * u * u, 0] : null;
};
/** What lights it besides the sun: hardly anything. */
export function lights(t: number): Light[] {
  return [
    { at: [-150, 210, 90], range: 420, color: lin(THEMES.giant.fill), k: 0.35 + 0.5 * hold(t), air: 0.0001 },
    { at: [160, 210, 90], range: 420, color: lin(THEMES.giant.key), k: 0.12 + 0.2 * hold(t), air: 0.0001 },
  ];
}
export const dark = (t: number) => max(1 - ease(t / 0.9), ease((t - SLAM - 0.4) / 0.28));
void min;

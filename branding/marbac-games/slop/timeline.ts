// What happens when. The picture and the sound share these cues, and every picture follows from the time alone.
export const CUES = {
  /** Tasteful, expensive, patient. One chime each. */
  marbac: 0.55,
  games: 1.15,
  chimes: [0.7, 1.3, 1.9, 2.5],
  /** The last chime is due. The hand is faster. */
  slap: 3.1,
  lift: 3.38,
  /** The slop wakes up and looks at what it has done. */
  eyeA: 3.98,
  eyeB: 4.12,
  left: 4.32,
  right: 4.55,
  front: 4.78,
  /** The same tune, on a kazoo. */
  kazoo: [4.9, 5.17, 5.44, 5.71, 5.98],
  thumb: 6.0,
  ding: 6.22,
  cut: 7.05,
  burp: 7.3,
  end: 8,
};
export const CAPTIONS = [
  { from: 0.7, to: CUES.slap, text: '[tasteful music]' },
  { from: CUES.slap, to: 3.9, text: '[SPLAT]' },
  { from: CUES.kazoo[0], to: CUES.cut, text: '[same music, kazoo]' },
  { from: CUES.burp, to: CUES.end - 0.1, text: '[burp]' },
];
const { sin, cos, exp, min, max } = Math,
  sat = (x: number) => max(0, min(1, x)),
  ramp = (t: number, a: number, b: number) => {
    const x = sat((t - a) / (b - a));
    return x * x * (3 - 2 * x);
  };
/** Springs from 0 to 1 at `at`, overshooting like jelly. */
const boing = (t: number, at: number, f = 26, d = 7) => (t < at ? 0 : 1 - exp(-(t - at) * d) * cos((t - at) * f));
const hit = (t: number, at: number, fall: number) => (t < at ? 0 : exp(-(t - at) / fall));
export type V4 = [number, number, number, number];
export interface Frame {
  marbac: V4;
  games: V4;
  slop: V4;
  hand: V4;
  thumb: V4;
  fade: [number, number];
  look: [number, number];
  eyes: [number, number];
  squash: number;
  shake: [number, number];
  sweep: number;
  flash: number;
  party: number;
  typo: number;
  splat: number;
  strings: number;
  ding: number;
  dim: number;
}
/** The picture at one moment. `calm` leaves out shaking and spinning, for people who asked their system for less motion. */
export function frame(t: number, calm = false): Frame {
  const c = CUES,
    push = 1 + 0.035 * sat(t / c.slap),
    after = t >= c.slap,
    out = boing(t, c.slap, 20, 6),
    beat = max(...c.kazoo.map((k, i) => hit(t, k, i === 4 ? 0.3 : 0.11))),
    odd = c.kazoo.filter(k => t >= k).length % 2 ? 1 : -1;
  const wob =
      t < c.slap
        ? 0
        : sin((t - c.slap) * 30) * exp(-(t - c.slap) * 5) * 0.16 + beat * 0.09 * cos((t - c.kazoo[0]) * 23),
    k = calm ? 0 : 1,
    sh = (hit(t, c.slap, 0.09) * 0.035 + hit(t, c.ding, 0.05) * 0.004) * k;
  // The names stand together, then get shoved aside.
  const side = (pre: number, post: number, tilt: number, dir: number): V4 => {
    const s = 26 * push * (1 - out) + 19 * out,
      hop = beat * 9 * (dir * odd > 0 ? 1 : 0.25);
    return [
      pre * push * (1 - out) + post * out,
      (after ? 6 * sin(dir + out * 3) * exp(-(t - c.slap) * 3) : 0) + hop + 2,
      s,
      tilt * out + (after ? 0.05 * dir * odd * beat : 0),
    ];
  };
  // The hand: a shadow, then a palm the size of a door, then gone the way it came.
  const inn = sat((t - (c.slap - 0.13)) / 0.13),
    up = ramp(t, c.lift, c.lift + 0.42),
    rise = boing(t, c.thumb, 17, 7);
  const fixed = t >= c.kazoo[4] ? 1 : 0;
  return {
    marbac: side(-92, -167, 0.09, -1),
    games: side(106, 170, -0.12, 1),
    slop: [0, 6 + beat * 5, 41 * (after ? 1 : 0) * (1 + 0.02 * sin(t * 5)), -0.05 + 0.05 * odd * beat],
    hand: [
      8 + 14 * (1 - inn),
      inn > 0 && up < 1 ? 4 - 420 * (1 - inn * inn) - 330 * up * up : -2000,
      62 + 80 * (1 - inn),
      0.1 - 0.35 * (1 - inn) + up * 0.12,
    ],
    thumb: [122, -265 + 160 * rise, 45, -0.12 + 0.06 * sin(t * 9) * hit(t, c.thumb, 0.5)],
    fade: [ramp(t, c.marbac, c.marbac + 1.3), ramp(t, c.games, c.games + 1.3)],
    look: [
      -0.6 * ramp(t, c.left, c.left + 0.06) +
        1.25 * ramp(t, c.right, c.right + 0.06) -
        0.65 * ramp(t, c.front, c.front + 0.06) +
        0.5 * ramp(t, c.thumb, c.thumb + 0.1),
      -0.55 * ramp(t, c.thumb, c.thumb + 0.1) +
        (t > c.eyeA && t < c.left ? -0.4 * (1 - ramp(t, c.left - 0.08, c.left)) : 0) +
        beat * 0.35,
    ],
    eyes: [boing(t, c.eyeA, 30, 9), boing(t, c.eyeB, 30, 9)],
    squash: wob,
    shake: [sin(t * 137) * sh, sin(t * 113 + 1) * sh],
    sweep: ramp(t, 0.4, 2.9),
    flash: hit(t, c.slap, 0.05) * (calm ? 0.25 : 1),
    party: after ? 1 : 0,
    typo: after ? 1 - fixed : 0,
    splat: max(0, t - c.slap),
    strings: t >= c.lift ? up : 0,
    ding: hit(t, c.ding, 0.16) * (t >= c.ding ? 1 : 0),
    dim: t >= c.cut ? 0 : ramp(t, 0, 0.8),
  };
}

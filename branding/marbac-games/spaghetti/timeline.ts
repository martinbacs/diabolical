// What happens when. The picture and the sound share these cues, and every picture follows from the time alone.
export const CUES = {
  /** Serious. One chime each, and room between them. */
  marbac: 0.5,
  games: 1.25,
  chimes: [0.7, 1.4, 2.1, 2.8],
  /** The last chime is due. The hand is faster. */
  slap: 3.5,
  lift: 3.82,
  /** The names start to misremember themselves. */
  gaems: 4.4,
  marbca: 4.72,
  /** A man eats spaghetti. It was generated. */
  man: 5.1,
  slurps: [5.2, 5.75, 6.3],
  chews: [5.56, 6.1, 6.66, 6.86],
  /** As if nothing happened. The last chime arrives after all. */
  lockup: 7.15,
  fix: 8.55,
  fade: 9.35,
  end: 10,
};
export const CAPTIONS = [
  { from: 0.7, to: CUES.slap, text: '[serious music]' },
  { from: CUES.slap, to: 4.4, text: '[SPAGHETTI]' },
  { from: CUES.man, to: CUES.lockup, text: '[man eats spaghetti, probably]' },
  { from: CUES.lockup, to: CUES.fix, text: '[serious music resumes]' },
];
const { sin, cos, exp, floor, min, max } = Math,
  sat = (x: number) => max(0, min(1, x)),
  ramp = (t: number, a: number, b: number) => {
    const x = sat((t - a) / (b - a));
    return x * x * (3 - 2 * x);
  };
/** Springs from 0 to 1 at `at`, overshooting a little. */
const boing = (t: number, at: number, f: number, d: number) =>
  t < at ? 0 : 1 - exp(-(t - at) * d) * cos((t - at) * f);
const hit = (t: number, at: number, fall: number) => (t < at ? 0 : exp(-(t - at) / fall));
export type V4 = [number, number, number, number];
/** x, y, scale, angle. `track` widens the letter spacing, `swap` is how far two letters have changed places. */
export interface Frame {
  marbac: V4;
  games: V4;
  aislop: V4;
  slop: V4;
  hand: V4;
  track: number;
  fade: [number, number, number];
  swap: [number, number];
  sweep: number;
  squash: number;
  shake: [number, number];
  flash: number;
  splat: number;
  strings: number;
  bars: number;
  dim: number;
  hot: number;
  man: {
    from: number;
    to: number;
    mix: number;
    at: V4;
    fork: V4;
    plate: V4;
    mouth: [number, number];
    slurp: number;
    clock: number;
  } | null;
}
// Which of the four carved moments of the man is on screen, and from when. Generated video never quite holds a face still.
const FACES: [number, number][] = [
  [CUES.man - 1, 1],
  [5.5, 3],
  [5.7, 2],
  [6.02, 0],
  [6.24, 1],
  [6.56, 2],
  [6.78, 3],
];
/** The picture at one moment. `calm` leaves out shaking, for people who asked their system for less motion. */
export function frame(t: number, calm = false): Frame {
  const c = CUES,
    k = calm ? 0 : 1,
    late = t >= c.lockup,
    struck = t >= c.slap && !late,
    sh = hit(t, c.slap, 0.08) * 0.02 * k * (late ? 0 : 1),
    out = boing(t, c.slap, 15, 8);
  const side = (pre: number, post: number, tilt: number): V4 => [
    struck ? pre + (post - pre) * out : pre,
    6,
    struck ? 23 + (18 - 23) * out : 23,
    struck ? tilt * out : 0,
  ];
  const inn = sat((t - (c.slap - 0.12)) / 0.12),
    up = ramp(t, c.lift, c.lift + 0.4),
    drift = ramp(t, c.lockup, c.end),
    line = 17.4 + 0.5 * drift;
  // The man moves at twelve pictures a second, which is what he was paid for.
  const m = floor(t * 12) / 12,
    i = max(0, FACES.filter(f => m >= f[0]).length - 1),
    chew = max(...c.chews.map(x => hit(m, x, 0.09))),
    pull = max(...c.slurps.map(x => (m >= x && m < x + 0.34 ? 1 : 0)));
  const S = 67 + 7 * ramp(t, c.man, c.lockup),
    at: V4 = [4 + 3 * sin(m * 2.1), 24 + 2 * sin(m * 3.3) - chew * 3, S, 0.03 * sin(m * 1.7)],
    lift = max(...c.slurps.map(x => ramp(m, x - 0.16, x) * (1 - ramp(m, x + 0.34, x + 0.55))));
  return {
    marbac: late ? [-1.22 * line * 6.9, 6, line, 0] : side(-101, -168, 0.07),
    games: late ? [1.22 * line * 7.4, 6, line, 0] : side(115, 170, -0.09),
    aislop: [1.22 * line * 0.5, 6, line, 0],
    slop: [0, 6, 42 * (struck ? 1 : 0), -0.04],
    hand:
      inn > 0 && up < 1 && !late
        ? [
            6 + 14 * (1 - inn),
            4 - 420 * (1 - inn * inn) - 330 * up * up,
            62 + 80 * (1 - inn),
            0.1 - 0.35 * (1 - inn) + up * 0.12,
          ]
        : [0, -2000, 62, 0],
    track: late ? 1 : 1 + (struck ? 0 : 0.05 * sat(t / c.slap)),
    fade: late
      ? [ramp(t, c.lockup, c.lockup + 0.25), ramp(t, c.lockup, c.lockup + 0.25), ramp(t, c.lockup + 0.1, c.lockup + 1)]
      : [ramp(t, c.marbac, c.marbac + 1.7), ramp(t, c.games, c.games + 1.7), 0],
    swap: [
      ramp(t, c.gaems, c.gaems + 0.3) * (1 - ramp(t, c.fix, c.fix + 0.3)),
      late ? 0 : ramp(t, c.marbca, c.marbca + 0.3),
    ],
    sweep: late ? ramp(t, c.lockup - 0.3, c.fix + 0.5) : ramp(t, 0.3, c.slap - 0.1),
    squash: struck ? sin((t - c.slap) * 27) * exp(-(t - c.slap) * 7) * 0.12 : 0,
    shake: [sin(t * 137) * sh, sin(t * 113 + 1) * sh],
    flash: struck ? hit(t, c.slap, 0.035) * (calm ? 0.2 : 0.7) : 0,
    splat: struck ? t - c.slap : 0,
    strings: struck && t >= c.lift ? up : 0,
    bars: struck ? 1 - ramp(t, c.slap, c.slap + 0.06) : 1,
    dim: late ? 1 - ramp(t, c.fade, c.end - 0.08) : ramp(t, 0, 1),
    hot: struck ? 1 : 0,
    man:
      t >= c.man && !late
        ? {
            from: FACES[max(0, i - 1)][1],
            to: FACES[i][1],
            mix: sat((m - FACES[i][0]) / 0.2 + 0.2),
            at,
            fork: [104 - 34 * lift, -118 + 34 * lift, 46, 0.3 + 0.2 * lift + 0.03 * sin(m * 5)],
            plate: [-8, -116, 62, 0],
            mouth: [at[0], at[1] - S * 0.42],
            slurp: pull,
            clock: m,
          }
        : null,
  };
}

// What happens when. One shot, one camera move: the name on a plate, then up to the man who is eating it.
export const CUES = {
  /** Serious. The name, in spaghetti. */
  chimes: [0.3, 0.8, 1.3, 1.8],
  /** Something above pulls, and the camera follows it. */
  pull: 2.45,
  pan: 2.6,
  up: 3.45,
  slurps: [
    [2.75, 3.75],
    [4.55, 4.93],
    [5.55, 5.97],
  ] as [number, number][],
  chews: [3.85, 4.11, 5.05, 5.31, 6.11, 6.35],
  /** He looks at you. That is the end. */
  cut: 6.75,
  end: 7.6,
};
export const CAPTIONS = [
  { from: 0.3, to: CUES.pull, text: '[serious music]' },
  { from: CUES.up, to: CUES.cut, text: '[man eats logo]' },
];
const { sin, exp, floor, max, min } = Math,
  sat = (x: number) => max(0, min(1, x)),
  ramp = (t: number, a: number, b: number) => {
    const x = sat((t - a) / (b - a));
    return x * x * (3 - 2 * x);
  };
export type V4 = [number, number, number, number];
/** Heights in picture units. The camera looks at the plate first and at the man (0) last. */
export const PLATE_Y = -220;
/** x, y, scale, angle for things. `reach` how far the strands have risen, `odd` how generated it all looks. */
export interface Frame {
  camera: number;
  zoom: number;
  light: number;
  plate: V4;
  reach: number;
  odd: number;
  slurp: number;
  clock: number;
  man: V4;
  fork: V4;
  mouth: [number, number];
  from: number;
  to: number;
  mix: number;
}
// Which of the four carved moments of the man is on screen, and from when.
const FACES: [number, number][] = [
  [0, 1],
  [3.8, 3],
  [4.2, 2],
  [4.45, 1],
  [4.97, 3],
  [5.25, 0],
  [5.47, 1],
  [6.01, 2],
  [6.33, 0],
];
/** The picture at one moment. `calm` slows the camera's start and stop, for people who asked their system for less motion. */
export function frame(t: number, calm = false): Frame {
  const c = CUES,
    m = floor(t * 12) / 12,
    i = max(0, FACES.filter(f => m >= f[0]).length - 1),
    k = calm ? 0 : 1;
  const chew = max(...c.chews.map(x => (m < x ? 0 : exp(-(m - x) / 0.09)))),
    slurp = max(...c.slurps.map(([a, b]) => ramp(t, a, a + 0.06) * (1 - ramp(t, b - 0.06, b)))),
    lift = max(...c.slurps.slice(1).map(([a, b]) => ramp(m, a - 0.2, a) * (1 - ramp(m, b, b + 0.22))));
  const S = 68 + 9 * ramp(t, c.up, c.cut),
    man: V4 = [4 + 3 * sin(m * 2.1), 24 + 2 * sin(m * 3.3) - chew * 3, S, 0.03 * sin(m * 1.7)],
    late = t < c.up ? 0 : t - c.up;
  return {
    camera: (PLATE_Y - 7) * (1 - ramp(t, c.pan, c.up)) + k * 7 * sin(late * 9) * exp(-late * 6),
    zoom: 1 + 0.07 * ramp(t, 0, c.pan) * (1 - ramp(t, c.pan, c.up)),
    light: t >= c.cut ? 0 : ramp(t, 0, 0.45),
    plate: [k * slurp * 0.7 * sin(t * 61), PLATE_Y, 43, 0],
    reach: ramp(t, c.pull, c.pan + 0.6),
    odd: ramp(t, c.pan, c.up),
    slurp,
    clock: m,
    man,
    fork: [
      104 - 34 * lift + 230 * (1 - ramp(m, c.up - 0.1, c.up + 0.35)),
      -118 + 34 * lift,
      46,
      0.3 + 0.2 * lift + 0.03 * sin(m * 5),
    ],
    mouth: [man[0], man[1] - S * 0.42],
    from: FACES[max(0, i - 1)][1],
    to: FACES[i][1],
    mix: i ? sat((m - FACES[i][0]) / 0.2 + 0.2) : 1,
  };
}

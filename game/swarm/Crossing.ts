// From his field to her world. When she has burst out, the dots he has walked on all the way tear loose and storm up past him, as if he sank; from far below her own world comes up to meet him, red, and every point of it snaps onto a strand. Nothing in it hurts.
// Seconds on the clock of her coming, see END in Gaze.ts.
import { ease } from '../combat';
import { END } from './Gaze';
const { min, max, sin, exp } = Math;
export const CROSS = {
  /** the field tears loose, from under her outwards */
  tears: END.out + 0.06,
  /** her web is tight, all of it at once */
  locks: 5.72,
  /** and she begins */
  stands: 6.35,
};
/** 0..1: how far the old field is gone. */
export const leaves = (c: number) => max(0, min(1, (c - CROSS.tears) / (CROSS.locks - CROSS.tears)));
/** For the eye: how far it has come, 0..1, how much of it is seen, and how hard it has just locked. */
export const storm = (c: number): number[] => {
  const u = leaves(c);
  return u <= 0 || c > CROSS.stands
    ? [0, 0, 0]
    : [
        u,
        min(1, u * 8) * (1 - ease((c - CROSS.locks - 0.08) / 0.52)),
        c < CROSS.locks ? 0 : exp(-(c - CROSS.locks) * 7),
      ];
};
/** The view sinks a little with it, and rights itself when the web is tight. */
export const sinks = (c: number) => ease((c - CROSS.tears) / 0.9) * (1 - ease((c - CROSS.locks) / 0.3));
export const sways = (c: number) => sinks(c) * 0.085 * sin((c - CROSS.tears) * 3.4);
/** While two worlds lie over each other she stands in more than one place: how far from herself, to one side, and how much of it is seen. */
export const doubles = (c: number): [number, number, number][] => {
  const k = ease((c - END.out - 0.5) / 0.2) * (1 - ease((c - CROSS.locks + 0.18) / 0.18));
  return k < 0.02
    ? []
    : (
        [
          [-1, 0.5, 0],
          [1, 0.42, 1.3],
          [0.2, 0.32, 2.7],
        ] as const
      ).map(([e, a, p]) => [
        e * (54 + 16 * sin(c * 7 + p)) * (1 - 0.9 * ease((c - CROSS.locks + 0.35) / 0.3)),
        -14 * sin(c * 5 + p) - 10 * (p > 2 ? 2.4 : 0),
        a * k,
      ]);
};

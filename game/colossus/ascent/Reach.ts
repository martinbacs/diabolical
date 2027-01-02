// The finger that hunts him on the side of the arm, as it is seen. Flank.ts decides where its point is and how it holds itself; this only adds what makes it alive: it trembles, flinches and burns along its edge when it means it.
import type { Mesh } from '../../../engine/renderer/Deep';
import { ease } from '../../combat';
import type { V3 } from '../space';
import { STAB, type Flank } from './Flank';
import { scythe } from './Scythe';
const { sin, max } = Math;
export interface Finger {
  f: Mesh[];
  /** How much its edge burns, 0 to 1. */
  threat: number;
  /** Where it can be hurt. */
  joint: V3 | null;
}
/** on: a point in the plane of the fight, x from the skin. */
export function reach(f: Flank, t: number, on: (x: number, y: number, z?: number) => V3): Finger | null {
  if (f.dead || f.snap) return null;
  const [warn, lock] = f.sign,
    u = f.t - warn,
    rears = f.mode === 'rear',
    tense = rears && u > -lock && u < -STAB.thrust ? 1 : 0,
    j = f.joint,
    x = 5 - f.out + f.hurt * 2 * sin(t * 90),
    /* It lives: the sac beats, quicker the angrier it is, its cheeks spread with every breath and its jaws twitch by themselves. All of it stops while it holds its breath. */
    rate = 5.2 + 1.6 * f.rest + (f.spent ? 4 : 0),
    beat = max(0, sin(t * rate)) ** 3 + 0.55 * max(0, sin(t * rate - 1)) ** 5,
    still = 1 - 0.9 * tense,
    y = f.y + tense * 0.8 * sin(t * 70);
  return {
    f: scythe({
      p: on(x, y),
      lean: f.lean,
      open: f.open,
      ember: 0.28 + 0.34 * f.rest + 0.25 * tense,
      flesh: f.hurt > 0.4 ? 1 + 0.5 * f.hurt : (f.spent ? 0.95 : 0.66) + 0.16 * beat * still,
      swell: (0.07 * beat + (f.spent ? 0.1 : 0)) * still - 0.1 * f.hurt - 0.06 * tense,
      flare: (0.1 + 0.1 * sin(t * 2.1)) * still + 0.3 * tense + 0.25 * f.hurt,
      twitch: 0.09 * max(0, sin(t * 1.3)) ** 9 * sin(t * 41) * still,
    }),
    threat: rears
      ? 0.25 + 0.6 * ease((u + lock) / 0.25)
      : (f.mode === 'stuck' && f.t < STAB.hurts) || f.mode === 'reap'
        ? 0.85
        : f.mode === 'spent' || f.mode === 'stuck' || f.mode === 'free'
          ? 0
          : 0.25,
    joint: j ? on(j[0], j[1], 8) : null,
  };
}

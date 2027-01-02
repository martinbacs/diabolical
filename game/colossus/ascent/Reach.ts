// The finger that hunts him on the side of the arm, as it is seen. Flank.ts decides where its point is and how it holds itself; this only adds what makes it alive: it trembles, flinches and burns along its edge when it means it.
import type { Mesh } from '../../../engine/renderer/Deep';
import { ease } from '../../combat';
import type { V3 } from '../space';
import { STAB, type Flank } from './Flank';
import { scythe } from './Scythe';
const { sin } = Math;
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
    y = f.y + tense * 0.8 * sin(t * 70);
  return {
    f: scythe({ p: on(x, y), lean: f.lean, open: f.open }),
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

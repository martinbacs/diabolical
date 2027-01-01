// The hand as it reaches for him from the side: how its fingers are held, second by second. Flank.ts decides, this only shows it.
// A finger's point is always exactly where the rules have it; what it does with the rest of itself is free, and that is where it speaks: spread and tense while it means something, curled and limp once it has given up.
import type { Mesh } from '../../../engine/renderer/Deep';
import { clamp, ease } from '../../combat';
import * as Giant from '../giant';
import { add, type V3 } from '../space';
import { LANCE, TAUNT, tip, type Flank } from './Flank';
const { sin, cos, max } = Math;
const SIZE = 0.8;
/** One finger, its point at p and the rest of it off to the left: droop is how far the far end hangs or rises, in radians. */
function finger(p: V3, droop: number, size = SIZE, deep = 0.22): Mesh {
  const c = cos(droop),
    s = sin(droop),
    l = Math.hypot(1, deep),
    /* y runs from the point back to the hand, x is the back of the finger, z its side */
    y: V3 = [-c / l, s / l, -deep / l],
    x: V3 = [s, c, 0],
    z: V3 = [x[1] * y[2], -x[0] * y[2], x[0] * y[1] - x[1] * y[0]];
  return { mesh: 'digit', model: Giant.place(p, x, y, z, [size, size, size]), tile: 120 };
}
export interface Finger {
  f: Mesh;
  /** How much its edge burns, 0 to 1. */
  threat: number;
  /** Where it can be hurt, if it can now. */
  joint: V3 | null;
}
/** Every finger that is in the picture. on: a point in the plane of the fight, x from the skin. */
export function reach(f: Flank, t: number, on: (x: number, y: number, z?: number) => V3): Finger[] {
  const out: Finger[] = [];
  for (const n of f.claws) {
    const u = n.t - n.warn,
      torn = max(0, n.torn),
      back = tip(n),
      tense = u > -n.lock && u < -LANCE.thrust ? 1 : 0,
      calm = u < -n.lock ? 1 : 0,
      /* In the flesh it stops a little inside the skin. */
      x = 5 - back - 300 * torn * torn,
      y = n.y + 2.4 * sin(t * 2.6 + n.i) * calm + tense * 0.9 * sin(t * 70) - 260 * torn * torn,
      j = f.joint(n);
    out.push({
      f: finger(
        on(x + f.hurt[n.i] * 2 * sin(t * 90), y),
        0.1 + 0.16 * ease((u + n.lock) / 0.25) * (u < 0 ? 1 - ease((u + 0.1) / 0.1) : 0) + 0.9 * torn,
      ),
      threat: u < LANCE.hurts && n.torn < 0 ? ease(n.t / 0.4) * (0.28 + 0.55 * ease((u + n.lock) / 0.3)) : 0,
      joint: j ? on(j[0], j[1]) : null,
    });
  }
  const going = f.fled >= 0,
    a = f.lure;
  if (a < 0 && !going) return out;
  /* It waits at the edge of the picture, above him. Four fingers wide apart; the lowest of them calls him. Once it has had enough they close, sink, and the whole hand goes. */
  const come = going ? 1 : ease(a / 0.35),
    draw = going ? 1 : ease((a - 0.4) / (TAUNT.come - 0.4)),
    shut = going ? ease(f.fled / 0.4) : 0,
    away = going ? 330 * ease((f.fled - 0.25) / 0.6) ** 1.5 : 0,
    bored = going ? 0 : ease((a - TAUNT.come - TAUNT.lure + 0.5) / 0.5);
  for (const i of f.sound) {
    const k = i - 1.5,
      calls = i === f.beckons,
      beat = calls && a > TAUNT.come ? max(0, sin(((a - TAUNT.come) / 0.8) * Math.PI * 2 - 0.6)) * (1 - bored) : 0,
      apart = 46 - 22 * shut,
      y = f.handY + 92 - k * apart - 46 * shut + 3 * sin(t * 2.1 + i) * (1 - shut),
      x = -TAUNT.out + 62 * (1 - draw) - 240 * (1 - come) - away - 10 * Math.abs(k) + 20 * beat;
    out.push({
      f: finger(on(x, y - 26 * beat, -10), 0.12 - 0.13 * k * (1 - shut) + 0.5 * shut + 0.5 * beat, SIZE),
      threat: going ? 0 : 0.3 * clamp(come, 0, 1),
      joint: null,
    });
  }
  return out;
}

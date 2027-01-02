// The hand as it reaches for him from the side: how its fingers are held, second by second. Flank.ts decides, this only shows it.
// The point of a blade is always exactly where the rules have it; what a finger does with the rest of itself is free, and that is where it speaks: reared and gaping while it means something, curled and shut once it has given up.
import type { Mesh } from '../../../engine/renderer/Deep';
import { clamp, ease } from '../../combat';
import type { V3 } from '../space';
import { FEINT, LANCE, TAUNT, feint, gape, lean, slot, tip, type Flank } from './Flank';
import { from, scythe, stump } from './Scythe';
import { SCYTHE } from './shape';
const { sin, max, PI } = Math;
export interface Finger {
  f: Mesh[];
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
      back = tip(n),
      tense = u > -n.lock && u < -LANCE.thrust ? 1 : 0,
      calm = u < -n.lock ? 1 : 0,
      /* In the flesh it stops a little inside the skin. */
      x = 5 - back,
      y = n.y + (n.y0 - n.y) * (1 - ease(n.t / 0.28)) + 2.4 * sin(t * 2.6 + n.i) * calm + tense * 0.9 * sin(t * 70),
      j = f.joint(n);
    out.push({
      f: scythe({ p: on(x + f.hurt[n.i] * 2 * sin(t * 90), y), lean: lean(n), open: gape(n) }),
      threat: u < LANCE.hurts ? ease(n.t / 0.4) * (0.28 + 0.55 * ease((u + n.lock) / 0.3)) : 0,
      joint: j ? on(j[0], j[1], 8) : null,
    });
  }
  const going = f.fled >= 0,
    a = f.waits ? 1e3 : f.lure;
  if (a < 0 && !going) return out;
  /* It waits at the edge of the picture, above him. Four fingers wide apart; the lowest of them calls him, and then the two lowest stab at him in turn without meaning it. Once one of them has, the rest close, sink, and the whole hand goes. */
  const come = going ? 1 : ease(a / 0.35),
    draw = going ? 1 : ease((a - 0.4) / (TAUNT.come - 0.4)),
    shut = going ? ease(f.fled / 0.4) : 0,
    away = going ? 330 * ease((f.fled - 0.25) / 0.6) ** 1.5 : 0,
    k = Math.floor(f.feints / FEINT.every),
    turn = f.feints >= 0 && k < f.run ? f.turn(k) : -1;
  for (let i = 0; i < 4; i++) {
    if (f.claws.some(n => n.i === i)) continue;
    const whole = f.hp[i] > 0,
      q = i - 1.5,
      calls = i === f.beckons && a > TAUNT.come && a < TAUNT.come + TAUNT.lure,
      beat = calls ? max(0, sin(((a - TAUNT.come) / TAUNT.lure) * PI * 2 - 0.6)) : 0,
      u = turn === i ? f.feints - k * FEINT.every : -1,
      /* While it stabs its point is at his height. */
      go = u < 0 ? 0 : ease(u / FEINT.draw) * (1 - ease((u - FEINT.every + 0.12) / 0.12)),
      rest = slot(i, f.handY) + 22 * q * shut - 46 * shut + 3 * sin(t * 2.1 + i) * (1 - shut) * (f.waits ? 0.2 : 1),
      x =
        u < 0
          ? -TAUNT.out + 62 * (1 - draw) - 240 * (1 - come) - away - 10 * Math.abs(q) + 20 * beat
          : -feint(u) - 10 * Math.abs(q) * (1 - go),
      y = rest + (f.handY - rest) * go - 26 * beat,
      z = -30 * (i + 0.2) * (1 - go),
      turned = (0.1 - 0.1 * q * (1 - shut)) * (1 - go) + 0.06 * go + 0.45 * shut;
    if (whole)
      out.push({
        f: scythe({ p: on(x, y, z), lean: turned, open: 0.3 * beat + 0.06 * sin(t * 1.7 + i) ** 2 * (1 - go) }),
        threat: going ? 0 : 0.3 * clamp(come, 0, 1),
        joint: null,
      });
    else {
      const [kx, ky] = from(SCYTHE.knuckle, turned, 0);
      out.push({ f: [stump(on(x + kx, y + ky, z), turned)], threat: 0, joint: null });
    }
  }
  return out;
}

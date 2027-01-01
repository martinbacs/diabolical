// How the climb ends. It goes quiet; behind him its free hand rises and covers the sun; it falls on him and closes. In the dark of its fist he does what he has done all the way up: he digs his claws in and tears. Its hand flies open, and that is what throws him up to its head.
// Everything here is a function of the seconds since he reached the top. Nothing can hurt him, and it is never shown again after dying, because the next fight has a start of its own.
import type { Mesh } from '../../../engine/renderer/Deep';
import type { Blood } from '../../Blood';
import { clamp, ease } from '../../combat';
import * as Giant from '../giant';
import { CROWN_SHOT, add, between, mixShot, onHalo, type Shot, type Spot, type V3 } from '../space';
const { sin, cos, PI, min, max } = Math;
/** rise: the hand comes up behind him. fall: it drops on him. shut: it is dark. dig: his claws go in. burst: fire. open: it throws him. land: he is on the halo. */
export const AT = { rise: 1.9, fall: 6, shut: 6.24, dig: 8.3, burst: 9.35, open: 9.95, land: 14.15, end: 15.6 };
/** Where its fist is, above the top of the climb and in front of it. */
export const HIGH = 640,
  OUT = 620;
export const SOUNDS: [number, string][] = [
  [AT.rise + 0.3, 'palmRise'],
  [AT.fall, 'palmFall'],
  [AT.shut, 'palmShut'],
  [AT.shut + 0.9, 'squeeze'],
  [AT.dig, 'digIn'],
  [AT.dig + 0.1, 'palmTear'],
  [AT.burst, 'pour'],
  [AT.burst + 0.05, 'giantHurt'],
  [AT.open, 'fling'],
  [AT.land, 'landHalo'],
];
const THROW = AT.land - AT.open;
/** How far down its palm he has torn. */
export const rake = (t: number) => 34 * ease((t - AT.dig) / (AT.burst - AT.dig)) ** 1.4;
/** How much of the sun is left. */
export const dusk = (t: number) =>
  t < AT.shut ? 1 - 0.93 * ease((t - AT.rise - 0.7) / 2.2) : t < AT.open ? 0.1 : ease((t - AT.open) / 0.25);
export const pain = (t: number) => ease((t - AT.burst) / 0.3) * (1 - ease((t - AT.open - 1.2) / 1));
export const fade = (t: number) =>
  t < AT.shut
    ? ease((t - AT.shut + 0.05) / 0.05)
    : t < AT.open
      ? 1 - ease((t - AT.shut - 0.25) / 0.5)
      : ease((t - AT.end + 0.6) / 0.6);
/** The light that comes out of its torn palm. */
export const glow = (t: number): [number, number, number] => [
  0,
  14 - rake(t) / 2,
  3.2 * ease((t - AT.dig) / 1) + 5 * ease((t - AT.burst) / 0.15),
];
export function shot(t: number, near: Shot, still: boolean): Shot {
  const fist: Shot = { half: 96, x: 0, y: 0, yaw: 0, pitch: 0, roll: 0 };
  if (t < AT.shut) {
    const back = mixShot(near, { half: 190, x: -20, y: 74, yaw: 0, pitch: -0.1, roll: 0 }, ease(t / 2.2));
    return mixShot(back, { half: 470, x: -60, y: 200, yaw: 0, pitch: -0.3, roll: 0 }, ease((t - AT.rise - 0.2) / 3));
  }
  if (t < AT.open) {
    const u = t - AT.shut;
    return { ...fist, half: 96 - 10 * ease(u / 2), roll: still ? 0 : 0.03 * sin(u * 2.1) };
  }
  const u = t - AT.open,
    k = ease(u / THROW),
    up = sin(PI * min(1, u / THROW)),
    /* the throw as act 2 has it (Colossus.look) */
    s = mixShot(
      mixShot(
        { half: 132, x: -24, y: 78 - 78 * (1 - ease(u / 0.5)), yaw: 0.26 * ease(u / 0.5), pitch: 0.1, roll: 0 },
        { half: 380, x: 0, y: 40, yaw: 0, pitch: 0, roll: 0 },
        ease(u / 1.1),
      ),
      { ...CROWN_SHOT, x: 0, yaw: 0, pitch: 0, roll: 0 },
      ease((u - THROW + 1.3) / 1.3),
    );
  return {
    ...s,
    yaw: still ? s.yaw * (1 - k) : s.yaw * (1 - k) - PI * 2 * ease((u - 0.25) / (THROW - 0.5)),
    pitch: s.pitch + 0.32 * up,
  };
}
export function spot(t: number, fist: Spot): Spot {
  if (t < AT.open) return fist;
  const u = (t - AT.open) / THROW,
    q = between(fist, onHalo(0), ease(u)),
    up = sin(PI * min(1, u));
  return { ...q, p: add(add(q.p, [0, 1, 0], 520 * up), [0, 0, 1], 1250 * up) };
}
const turn = (a: number): [V3, V3, V3] => [
  [1, 0, 0],
  [0, -sin(a), -cos(a)],
  [0, cos(a), -sin(a)],
];
/** Its free hand: behind him while it rises, over him as it falls, round him, and under him when it opens. whole: which fingers it still has. */
export function hand(t: number, fist: Spot, him: V3, whole: (i: number) => boolean): Mesh[] {
  const sh: V3 = [1700, 4080, 0],
    K = 1.9;
  if (t < AT.shut) {
    const up = ease((t - AT.rise) / 3.1),
      f = clamp((t - AT.fall) / (AT.shut - AT.fall), 0, 1) ** 2,
      a = -0.12 + 0.05 * sin(t * 0.9) * up + 1.15 * f,
      [x, y, z] = turn(a),
      o = add(him, [-690 + 660 * f, -1250 + 1840 * up - 390 * f, -760 + 760 * f]),
      w = add(o, z, -1000 * K),
      mid = add(add(w, [520, -700, -500]), y, 0);
    return [
      { mesh: 'claw', model: Giant.place(o, x, y, z, [K, K, K]) },
      Giant.limb(mid, add(w, y, 250 * K), 1.3),
      Giant.limb(sh, mid, 1.9),
    ];
  }
  const out: Mesh[] = [];
  const u = t - AT.shut,
    shut = ease(u / 1.9) + 0.05 * sin(t * 31) * ease(u / 1.5),
    o = ease((t - AT.open + 0.12) / 0.4);
  if (t < AT.open + 0.6)
    for (let i = 0; i < 4; i++) {
      if (!whole(i)) continue;
      const y = 62 - i * 42 + 5 * sin(i * 9),
        a = 0.35 + 0.9 * o,
        p = add(
          add(add(fist.p, [1, 0, 0], -96 + 60 * (1 - shut) + 300 * o), [0, 1, 0], y * (1 + 0.5 * (1 - shut) + 3 * o)),
          [0, 0, 1],
          24 + 40 * (1 - shut) + 90 * o,
        );
      const W: V3 = [cos(a), 0, sin(a) * 0.5],
        l = Math.hypot(...W);
      out.push({
        mesh: 'digit',
        model: Giant.place(p, [W[0] / l, 0, W[2] / l], [-W[2] / l, 0, W[0] / l], [0, -1, 0], [0.5, 0.3, 0.5]),
        tile: 70,
      });
    }
  if (t >= AT.open) {
    /* It snaps open under him and drops away. */
    const v = t - AT.open,
      [x, y, z] = turn(-0.5 - 0.5 * ease(v / 0.8)),
      p = add(fist.p, [120 + 260 * v, -560 - 900 * v, -260 - 300 * v]),
      w = add(p, z, -1000 * K),
      mid = add(w, [420, -600, -300]);
    out.push(
      { mesh: 'claw', model: Giant.place(p, x, y, z, [K, K, K]) },
      Giant.limb(mid, add(w, y, 250 * K), 1.3),
      Giant.limb(sh, mid, 1.9),
    );
  }
  return out;
}
/** What runs out of the tears. */
export function bleed(G: Blood, t: number, x: number) {
  if (t < AT.dig) return;
  const d = rake(t),
    wide = 1.2 + 2.6 * ease((t - AT.burst) / 0.2);
  for (const s of [-19, -16, -13, 13, 16, 19])
    G.stream(x + s, 11, x + s * 0.94, 8 - d - 30 * max(0, t - AT.burst), wide, 0.5, s);
}

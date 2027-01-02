// A finger of the giant is snapped off: three seconds in which nothing can hurt anybody. One idea and no more: its blade is stuck in the arm, the giant pulls, and the finger is what gives.
// Flank.ts says which finger and where. Here is only what it looks like, second by second; Ascent.ts moves the picture in.
import type { Mesh } from '../../../engine/renderer/Deep';
import type { Blood } from '../../Blood';
import { clamp, ease } from '../../combat';
import { add, type Shot, type V3 } from '../space';
import type { Flank } from './Flank';
import { from, scythe, stump } from './Scythe';
import { SCYTHE } from './shape';
const { sin, cos, max, min, exp } = Math;
/** When, in seconds: it drives the blade in, he begins to pull, the bone cracks, it is off, he roars, one can play. */
export const SNAP = { in: 0.42, pull: 0.75, crack: 1.42, off: 2, roar: 2.45, end: 3.7 };
type Snapped = NonNullable<Flank['snap']>;
/** How far the giant has pulled the finger apart at the knuckle. */
const torn = (t: number) =>
  t < SNAP.pull ? 0 : 2 + 7 * ease((t - SNAP.pull) / 0.6) + 9 * ease((t - SNAP.crack) / 0.07);
/** The threads across the break: where they begin and end beside its middle, and how far they hang through. */
const THREADS = [
  [-2, 1, 5],
  [-9, -6, 3],
  [8, 11, 9],
];
/** How the piece that stays behind hangs, long after: it swings on its own blade and comes to rest. */
const SAG = 0.5;
const held = (s: Snapped, t: number): { x: number; y: number; lean: number; open: number } => {
  const u = t - SNAP.off,
    k = clamp(t / (SNAP.in - 0.09), 0, 1),
    /* If it isn't in the arm yet it rears up and goes in once more. */
    x =
      s.stuck || t >= SNAP.in
        ? 7
        : t < SNAP.in - 0.09
          ? s.at + (-165 - s.at) * ease(k)
          : -165 + 172 * clamp((t - SNAP.in + 0.09) / 0.09, 0, 1) ** 2,
    y = s.stuck ? s.y : s.from + (s.y - s.from) * ease(k),
    pull = ease((t - SNAP.pull) / 0.5) * (u < 0 ? 1 : 0),
    shake = pull * (1 + (t > SNAP.crack ? 1 : 0));
  return {
    x: x - 2.5 * pull,
    y,
    lean:
      u < 0
        ? 0.06 +
          (s.lean - 0.06) * (1 - ease(s.stuck ? (t - SNAP.in) / 0.35 : t / 0.25)) -
          0.1 * pull +
          0.012 * shake * sin(t * 61)
        : SAG - (SAG + 0.04) * exp(-2.6 * u) * cos(7.5 * u),
    open:
      u < 0
        ? (s.stuck ? s.open : s.open * (1 - ease(t / 0.2))) * (1 - ease((t - SNAP.pull) / 0.2)) +
          ease((t - SNAP.pull) / 0.25) * (0.75 + 0.25 * ease((t - SNAP.crack) / 0.1) + 0.05 * sin(t * 47))
        : 0.34 + 0.66 * exp(-3.2 * u),
  };
};
export interface Torn {
  meshes: Mesh[];
  /** Where it gives. */
  at: [number, number];
  /** How much fire is seen in the break. */
  glow: number;
}
/** skin: where the arm's edge is for what bleeds; everything else counts from it. */
export function snapping(
  s: Snapped,
  t: number,
  on: (x: number, y: number, z?: number) => V3,
  G: Blood,
  skin: number,
): Torn {
  const h = held(s, t),
    u = max(0, t - SNAP.off),
    off = t >= SNAP.off,
    d = torn(min(t, SNAP.off)),
    K = from(SCYTHE.knuckle, h.lean, h.open),
    /* the same place as it was when it gave, for the half that flies away */
    w = held(s, min(t, SNAP.off - 0.001)),
    Q = from(SCYTHE.knuckle, w.lean, w.open),
    /* out of the break, along the finger */
    a = Math.atan2(-0.586, 0.81) + w.lean,
    k: [number, number] = [h.x + K[0], h.y + K[1]],
    go = ease(u / 0.5),
    /* it whips back, stays there a moment as if it couldn't believe it, and then he takes it away */
    leaves = 26 * go + 320 * ease((u - 0.75) / 0.8) ** 1.6,
    sx = w.x + Q[0] - cos(a) * d - leaves,
    sy = w.y + Q[1] - sin(a) * d + 1.2 * leaves,
    turn = w.lean + 0.3 * sin(min(u * 9, 2)) * exp(-1.5 * u),
    meshes = scythe(
      {
        p: on(h.x, h.y),
        lean: h.lean,
        open: h.open,
        ember: 0.3 + 0.7 * exp(-0.9 * u),
        flesh: off ? 0.8 * exp(-2.2 * u) : 0.8 + 0.2 * sin(t * 15),
        swell: off ? -0.25 * ease(u / 0.8) : 0.05 * sin(t * 15),
        flare: off ? 0 : 0.25,
      },
      'head',
    );
  if (u < 1.6) meshes.push(stump(on(sx, sy), turn));
  /* What still holds: first only a crack that glows, then a few threads that hang through and grow thin. */
  const px = -sin(a),
    py = cos(a);
  if (t > SNAP.pull && !off) {
    const e = ease((t - SNAP.crack) / 0.08),
      thin = 1 - 0.55 * ease((t - SNAP.crack) / (SNAP.off - SNAP.crack));
    for (const [i, [b, c, hang]] of THREADS.entries()) {
      if (i && !e) break;
      const x0 = skin + k[0] + px * b + cos(a) * 4,
        y0 = k[1] + py * b + sin(a) * 4,
        x1 = skin + sx + px * c - cos(a) * 3,
        y1 = sy + py * c - sin(a) * 3,
        mx = (x0 + x1) / 2,
        my = (y0 + y1) / 2 - hang * e;
      G.stream(x0, y0, mx, my, (i ? 2.6 : 2 + 2.6 * e) * thin, 0.15, i + s.i * 5);
      G.stream(mx, my, x1, y1, (i ? 2.2 : 2 + 2.2 * e) * thin, 0.15, i + s.i * 5);
    }
  }
  /* And what the break throws up into the air, for a moment. */
  if (off)
    for (let i = 0; i < 11; i++) {
      const v = u - 0.018 * i;
      if (v < 0 || v > 1.3) continue;
      const q = 2.5 + 1.1 * sin(i * 2.4),
        f = 110 + 46 * ((i * 7) % 5),
        vx = cos(q) * f,
        vy = sin(q) * f * 0.9;
      G.drop(
        skin + w.x + Q[0] + vx * v,
        w.y + Q[1] + vy * v - 210 * v * v,
        vx,
        vy - 420 * v,
        2.2 + ((i * 3) % 4) * 0.8,
        i,
      );
    }
  return {
    meshes,
    at: [skin + k[0] - cos(a) * d * 0.5, k[1] - sin(a) * d * 0.5],
    glow: t < SNAP.pull ? 0 : off ? exp(-3.4 * u) * 2.6 : 0.5 + 0.9 * ease((t - SNAP.crack) / 0.08),
  };
}
/** What stays in the arm for good. */
export function remains(y: number, on: (x: number, y: number, z?: number) => V3): Mesh[] {
  return scythe({ p: on(7, y), lean: SAG, open: 0.34, ember: 0.15, flesh: 0, swell: -0.25 }, 'head');
}
/** The picture goes in on the knuckle, holds still, and comes back. y: how high above him the blade sits. */
export function shot(t: number, base: Shot, y: number, still: boolean): Shot {
  const k = ease((t - 0.15) / 0.75) * (1 - ease((t - SNAP.off - 0.7) / 0.85)),
    creep = still ? 0 : ease((t - SNAP.pull) / (SNAP.off - SNAP.pull)) * 8;
  const to: Shot = {
    half: 92 - creep,
    x: -92,
    y: 23 + y * 0.72,
    yaw: 0,
    pitch: base.pitch * 0.5,
    roll: still ? 0 : -0.05,
  };
  return {
    half: base.half + (to.half - base.half) * k,
    x: base.x + (to.x - base.x) * k,
    y: base.y + (to.y - base.y) * k,
    yaw: 0,
    pitch: base.pitch + (to.pitch - base.pitch) * k,
    roll: to.roll * k,
  };
}

// What lives in the pipes: a long arm of vertebrae. It never comes while he stands over it, and shows its fingers on the rim first.
import { ease } from '../combat';
export interface Reach {
  x: number;
  top: number;
  from: number;
  mode: 'in' | 'tell' | 'up' | 'strike' | 'torn';
  t: number;
  hp: number;
  pain: number;
  aim: [number, number];
  seed: number;
}
export const HP = 20,
  TELL = 0.7,
  RISE = 0.2,
  HOLD = 0.75,
  STRIKE = 0.17,
  STUCK = 0.6,
  TALL = 62,
  LONG = 84;
export const reach = (x: number, top: number, from: number): Reach => ({
  x,
  top,
  from,
  mode: 'in',
  t: 0.2,
  hp: HP,
  pain: 0,
  aim: [x, top + TALL],
  seed: (x * 0.013) % 1,
});
/** bends: it has learnt to go for him from up there. */
export function live(
  r: Reach,
  dt: number,
  hero: { x: number; y: number },
  bends: boolean,
  say: (kind: string) => void,
) {
  r.t += dt;
  r.pain = Math.max(0, r.pain - dt * 5);
  const go = (m: Reach['mode']) => {
      r.mode = m;
      r.t = 0;
    },
    off = Math.abs(hero.x - r.x);
  if (r.mode === 'in') {
    if (r.t > 1.25 && off < 190 && !(off < 34 && hero.y > r.top - 14)) {
      go('tell');
      say('reachTell');
    }
  } else if (r.mode === 'tell') {
    if (off < 26 && hero.y > r.top - 8) go('in');
    else if (r.t > TELL) {
      go('up');
      say('reachUp');
    }
  } else if (r.mode === 'up') {
    if (bends && r.t > 0.5 && off < 120) {
      const X = hero.x - r.x,
        Y = hero.y + 18 - r.top,
        L = Math.hypot(X, Y),
        k = Math.min(1, LONG / L);
      r.aim = [r.x + X * k, r.top + Y * k];
      go('strike');
      say('reachStrike');
    } else if (r.t > RISE + HOLD + 0.25) go('in');
  } else if (r.mode === 'strike') {
    if (r.t > STRIKE + STUCK + 0.25) go('in');
  } else if (r.t > 4.5) {
    r.hp = HP;
    go('in');
  }
}
/** How far it is out, 0..1. */
export const out = (r: Reach) =>
  r.mode === 'up'
    ? ease(r.t / RISE) * (1 - ease((r.t - RISE - HOLD) / 0.25))
    : r.mode === 'strike'
      ? 1 - ease((r.t - STRIKE - STUCK) / 0.25)
      : 0;
/** Its spine from the rim to the palm: rules and picture read the same points. */
export function spine(r: Reach, time: number, n = 8): [number, number][] {
  const k = out(r),
    b = r.mode === 'strike' ? ease(r.t / STRIKE) : 0,
    sway = Math.sin(time * 2.3 + r.seed * 9) * 5 * (1 - b),
    tip: [number, number] = [
      r.x + sway + (r.aim[0] - r.x - sway) * b,
      r.top + TALL * k + (r.aim[1] - r.top - TALL) * b * k,
    ],
    mid: [number, number] = [r.x - sway * 0.8 + (tip[0] - r.x) * 0.25, r.top + (34 + 34 * b) * k],
    out_: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1),
      a = (1 - u) ** 2,
      c = 2 * u * (1 - u),
      d = u * u;
    out_.push([
      a * r.x + c * mid[0] + d * (r.x + (tip[0] - r.x) * (0.2 + 0.8 * k)),
      a * (r.top - 8) + c * mid[1] + d * tip[1],
    ]);
  }
  return out_;
}

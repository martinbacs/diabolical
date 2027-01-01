// What the head and the heart do between their phases, in seconds since the phase ended. Only looks: the rules never read them, and nothing can hurt him meanwhile.
// Every change comes from what it is, and ends as what he fights next.
//   blind  (head)   Its eye bursts. It goes dark, because the eye was what looked at him; then its fire breaks out of the hole as a shaft it can't shut, and finds him. Its own hand closes over it: that hand is the next phase.
//   bare   (head)   Its face burns off from that hole until only horn and teeth are left. It rises in front of the black sun, and the one eye it still has opens: the eye it bows down to him from now on.
//   drink  (heart)  It lives on what its vessels bring. Beaten, it drinks the whole room dark until its flesh glows, and beats once: that beat throws him across.
//   throb  (heart)  Now only its beat keeps it going, and it is only seen while it beats: nearer each time, its skull further apart. The third beat throws him.
import { clamp, ease } from '../combat'; import type { Omen } from '../../engine/renderer/Renderer'; const { sin, cos, exp, max, min, atan2 } = Math;
/** A blow: up at once, and down again at this speed. */ const hit = (t: number, at: number, down: number) => t < at ? 0 : min(1, (t - at) / .035) * exp(-(t - at) * down);
/** When the great blow falls. */ export const BLIND = .8, BARE = 1.3, DRINK = .95;
/** The beats of its second change. Never more than three in a second: quicker ones would flicker, which can make people ill. */ export const BEATS = [.1, .52, DRINK, 1.75, 2.5];
/** Seconds after the last hit the head of each change is another: it swaps in the dark, or in the blow. */ export const SWAP = { blind: .12, bare: 0, drink: DRINK };
type Shape = Pick<Omen, 'k' | 'm'>;
/** How far its own fingers have closed over the burning hole, 0..1. */ export const clasp = (t: number) => ease((t - 1.62) / .4) * (1 - ease((t - 2.3) / .3));
/** hole, he: on the stage. side: where its face is. */
export function blind(t: number, hole: [number, number], he: [number, number], side: number, still: boolean): Shape {
  const u = t - BLIND, to = atan2(he[1] + 22 - hole[1], he[0] - hole[0]), sweep = ease((u - .2) / .42), up = -side * 1.5 * (1 - sweep) + -side * .16 * sin(min(1, max(0, (u - .62) / .35)) * 6.28) * (u > .62 ? 1 : 0), shiver = still ? 0 : .02 * sin(t * 47) * exp(-max(0, u) * 1.5), shut = clasp(t);
  const P = u < 0 ? .05 + .12 * hit(t, .36, 9) + .2 * max(0, (t - .6) / .2) ** 2 : (still ? .5 * ease(u / .5) : 1 + .9 * exp(-u * 6)) * (1 + .1 * sin(t * 31) * sin(t * 19)) * (1 - ease((t - 1.9) / .22));
  return { k: [ease(t / .14) * (1 - ease((t - 1.95) / .55)), P, to + up + shiver, still ? 1 : 0], m: [shut, u < 0 ? .03 : .15 + .1 * exp(-u * 7), he[1], side] };
}
/** How far its face has burnt away from the hole, in the units of its sculpture. */ export const burnt = (t: number) => t > BARE - .1 ? 0 : 1 + 760 * clamp((t - .08) / (BARE - .32), 0, 1) ** 1.5;
/** How far it has risen in front of the sun, 0..1, and gone home again. */ export const risen = (t: number) => ease((t - .85) / .4) * (1 - ease((t - 2.55) / .55));
/** How wide its last eye is. */ export const opened = (t: number) => t < .1 ? 1 : ease((t - 1.95) / .16);
export function bare(t: number, still: boolean, size = 0): Shape {
  const u = t - BARE, P = u < 0 ? 0 : (still ? .55 * ease(u / .6) : 1 + .8 * exp(-u * 5)) * (1 - ease((t - 2.5) / .5)), burn = ease((t - .05) / .25) * (1 - ease((t - .85) / .22)) * (.85 + .15 * sin(t * 37) * sin(t * 23)), eye = t > 1.6 ? opened(t) * (1 - ease((t - 2.6) / .4)) : 0;
  return { k: [ease(t / .14) * (1 - ease((t - 2.55) / .6)), P, max(burn, eye), still ? 1 : 0], m: [t > 1.6 ? 1 : 0, size] };
}
/** How large the heart is, how far its skull has come apart, how near it is, and how it is turned. */
export function throes(t: number, second: boolean): { size: number; gap: number; near: number; roll: number } {
  if (!second) { const k = ease(t / (DRINK - .1)); return { size: t < DRINK ? 1 - .2 * k + .02 * sin(t * 63) * k : 1 + .3 * exp(-(t - DRINK) * 9) * cos((t - DRINK) * 20), gap: 0, near: 0, roll: t < DRINK ? .05 * sin(t * 51) * k : 0 }; }
  let n = -1; for (const b of BEATS.slice(0, 3)) if (t >= b) n++; const u = n < 0 ? 0 : t - BEATS[n], q = [.12, .85, 1][max(0, n)];
  return { size: 1 + .16 * exp(-u * 8), gap: q * (.8 + .2 * ease(u / .05)), near: [10, 95, 30][max(0, n)], roll: [.1, -.26, 0][max(0, n)] };
}
/** k: units of the stage per unit there. */
export function drink(t: number, second: boolean, k: number, still: boolean): Shape {
  const u = t - DRINK, end = 1 - ease((t - 2.5) / .7);
  // Without flashes: it dims, glows slowly, and the glow fades again while he flies. Its second change beats too slowly to be more than a swell.
  if (still) { const glow = .5 * ease((t - .2) / 1) * end; return { k: [.8 * ease(t / .5) * (1 - ease((t - 1.1) / 1.6)), glow, -1, 1], m: [0, 0, k, glow * .8] }; }
  if (!second) return { k: [u < 0 ? ease(t / (DRINK - .12)) : 1 - .55 * ease(u / .5) - .45 * ease((u - .9) / 1), (u < 0 ? 1.1 * ease((t - .25) / .6) : 1.15 * exp(-u * 3.2) + .25 * end), u < 0 ? -1 : 760 * u * (.6 + .3 * u), 0], m: [u < 0 ? ease((t - .05) / .3) : 0, (1.5 * exp(-u * .9)), k, u < 0 ? .1 * ease((t - .4) / .4) : 1.35 * exp(-u * 3) + .12 * end] };
  // Later beats follow him while he flies.
  let n = -1; for (const b of BEATS) if (t >= b) n++; const v = n < 0 ? 0 : t - BEATS[n], big = n === 2 ? 1.25 : n > 2 ? .8 : .9;
  return { k: [u < 0 ? ease(t / .07) : 1 - .4 * ease(u / .6) - .6 * ease((t - 2.4) / .7), n < 0 ? 0 : big * .8 * exp(-v * 5.5) + (u > 0 ? .2 * end : 0), n < 0 ? -1 : 760 * v * (.6 + .3 * v), 0], m: [0, n < 0 ? 0 : big * exp(-v * (n < 2 ? 7 : 1.6)) * (n < 2 ? .6 : 1), k, n < 0 ? 0 : big * 1.2 * exp(-v * (n < 2 ? 9 : 3.4)) + .1 * end * +(u > 0)] };
}
/** How close the camera leans in on the head while it is dark, before the blow throws it back. */
export const held = (a: number | null, b: number | null) => a !== null ? a < BLIND ? ease(a / BLIND) : exp(-(a - BLIND) * 7) * cos((a - BLIND) * 11) : b !== null ? b < BARE ? ease(b / .9) : exp(-(b - BARE) * 6) * cos((b - BARE) * 10) : 0;

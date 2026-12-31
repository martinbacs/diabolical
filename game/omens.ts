// The few moments that change the whole picture, made the way the nuke's is: the light is drawn in, one clean thing runs through everything,
// and what it has passed is another place for a moment. Only looks: the rules never read them. All play while nothing can hurt him.
//   kindle  a boss's heart lights his dark hall as he appears
//   burn    a phase is over: the picture burns through and is coal
//   flood   the giant's wound bursts: molten blood covers everything, cools to a crust, and the crust drops off what stands there now
//   quench  the hero has died: the dark takes the picture back
import type { Omen as Drawn } from '../engine/renderer/Renderer'; import { clamp, ease } from './combat';
export type Kind = Drawn['kind'];
/** Seconds each one takes. A boss may not strike before kindle and burn are over; tests/omens.test.ts holds them to it. */ export const LASTS = { kindle: 3.4, burn: 2.35, flood: 2.2 };
/** burn: the light is drawn in while the great blow holds the picture still. */ const DRAWN = .27;
/** kindle: when his heart catches. By then he has risen so far that it can be seen. */ const LIT = 1.95;
/** flood: all is covered from here to here, as a share of its length. Whoever starts it swaps the form in between. */ export const COVER = [.27, .4];
const thump = (t: number, at: number) => t < at ? 0 : Math.exp(-(t - at) * 7) * Math.min(1, (t - at) / .04);
/** What the picture needs at t. long: how long quench may take. */
export function look(kind: Kind, t: number, long = 1): Drawn['k'] {
  if (kind === 'burn') { const u = t - DRAWN; return [u < 0 ? (t / DRAWN) ** 1.5 : Math.max(0, 1 - u / .5), u < 0 ? -1 : 330 * u * (.75 + .9 * u), 1 - clamp((u - .75) / (LASTS.burn - DRAWN - .75), 0, 1), 0]; }
  // Two heartbeats in the dark, and the third one lights it.
  if (kind === 'kindle') { const u = t - LIT; return [1, u < 0 ? -80 : 470 * u * (.55 + .6 * u) - 30, 1 - ease((u - .7) / (LASTS.kindle - LIT - .7)), Math.max(.7 * thump(t, .85), thump(t, 1.4), thump(t, LIT))]; }
  if (kind === 'flood') { const u = clamp((t - .06) / (long * COVER[0] - .06), 0, 1), v = clamp((t - long * COVER[1]) / (long * (1 - COVER[1])), 0, 1); return [Math.min(1, t / .1) * (1 - u), t < .06 ? -1 : u, 1 - v, 0]; }
  const k = clamp(t / long, 0, 1); return [1 - (1 - k) ** 1.35, 1 - ease((k - .72) / .26), 0, 0];
}
/** The one that plays now. A new one replaces it. */
export class Omen {
  private now: { kind: Kind; t: number; long: number } | null = null;
  start(kind: Kind, long = kind === 'quench' ? 1 : LASTS[kind]) { this.now = { kind, t: 0, long }; }
  stop() { this.now = null; }
  /** Runs on while a great blow holds everything else. */ step(dt: number) { const n = this.now; if (n && (n.t += dt) > n.long && n.kind !== 'quench') this.now = null; }
  /** The flood is on its way but hides nothing yet: what changes under it still has its old form. */ get before() { const n = this.now; return n?.kind === 'flood' && n.t < n.long * (COVER[0] + COVER[1]) / 2; }
  get kind() { return this.now?.kind; }
  /** at: the heart it comes from or goes to, on the stage. hot: what hurts in this zone. */
  dress(at: [number, number], hot: number[], still: boolean): { omen?: Drawn } { const n = this.now; if (!n) return {}; const k = look(n.kind, n.t, n.long); if (still && n.kind !== 'kindle') k[3] = 1; return { omen: { kind: n.kind, at, k, hot } }; }
}

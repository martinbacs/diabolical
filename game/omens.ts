// The few moments that change the whole picture, made the way the nuke's is: the light is drawn in, one clean thing runs through everything,
// and what it has passed is another place for a moment. Only looks: the rules never read them. All play while nothing can hurt him.
//   kindle  a boss's heart lights his dark hall as he appears
//   split   the Saint is broken open: his heart's own light shines out between his ribs and throws their shadows through the hall, then the bones give way
//   blind   the giant's eye bursts: everything goes out, then its fire breaks out through the hole as one shaft of light without a lid
//   bare    its face burns off it, and it rises naked and horned in front of the black sun
//   drink   the heart drinks all light out of its chest and beats it back through the whole room. Later it is only seen while it beats
//   last    the hero dies: his own light is the last one, and it shows what stood over him
// What the head and the heart do in theirs is in game/colossus/Turns.ts.
import { swing, type Frame, type Omen as Drawn, type Orbit } from '../engine/renderer/Renderer';
import { clamp, ease } from './combat';
export type Kind = Drawn['kind'];
/** Seconds each one takes. No boss may strike before they are over; tests/omens.test.ts holds them to it. */
export const LASTS = { kindle: 3.4, split: 2.35, blind: 2.6, bare: 3.3, drink: 3.4, last: 1 };
/** split: when the bones give way. Until then it is dark and nearly silent. */
export const BLOW = 0.8;
/** kindle: when his heart catches. By then he has risen so far that it can be seen. */
const LIT = 1.95;
const thump = (t: number, at: number) => (t < at ? 0 : Math.exp(-(t - at) * 7) * Math.min(1, (t - at) / 0.04));
/** What the picture needs at t. long: how long last may take. */
export function look(kind: Kind, t: number, long = 1): Drawn['k'] {
  // Two heartbeats in the dark, and the third one lights it.
  if (kind === 'kindle') {
    const u = t - LIT;
    return [
      1,
      u < 0 ? -80 : 470 * u * (0.55 + 0.6 * u) - 30,
      1 - ease((u - 0.7) / (LASTS.kindle - LIT - 0.7)),
      Math.max(0.7 * thump(t, 0.85), thump(t, 1.4), thump(t, LIT)),
    ];
  }
  // The hit goes in, and the hall goes dark behind it. One beat of the heart, a second one that strains, and then it is out.
  if (kind === 'split') {
    const u = t - BLOW,
      end = 1 - ease((t - LASTS.split + 0.5) / 0.5);
    return [
      t < BLOW ? ease(t / 0.16) : 1 - ease((u - 0.45) / 1),
      u < 0
        ? 0.1 * ease(t / 0.1) + 0.3 * thump(t, 0.3) + 0.34 * Math.max(0, (t - 0.52) / (BLOW - 0.52)) ** 2
        : (1.7 * Math.exp(-u * 1.7) + 0.6 * Math.exp(-u * 14)) *
          end *
          (1 - 0.16 * Math.sin(u * 41) * Math.sin(u * 27) * clamp(u * 3, 0, 1)),
      u < 0 ? -1 : 430 * u,
      0,
    ];
  }
  // His light bursts out of him, sinks, fails twice and is gone.
  const k = clamp(t / long, 0, 1),
    fail = 1 - 0.75 * thump(k, 0.5) * 1.2 - 0.6 * thump(k, 0.64);
  return [
    ease(t / 0.07),
    k < 0.05
      ? (k / 0.05) * 1.5
      : Math.max(0, (0.34 + 1.16 * Math.exp(-(k - 0.05) * 6)) * Math.max(0, fail) * (1 - ease((k - 0.62) / 0.2))),
    60 + 170 * (1 - ease(k / 0.8)),
    0,
  ];
}
/** The one that plays now. A new one replaces it. */
export class Omen {
  private now: { kind: Kind; t: number; long: number } | null = null;
  start(kind: Kind, long = LASTS[kind]) {
    this.now = { kind, t: 0, long };
  }
  stop() {
    this.now = null;
  }
  /** Runs on while a great blow holds everything else. */
  step(dt: number) {
    const n = this.now;
    this.was = n?.t ?? 0;
    if (n && (n.t += dt) > n.long && n.kind !== 'last') this.now = null;
  }
  /** Seconds since this kind began, or null when it doesn't play. */
  at(...kinds: Kind[]) {
    const n = this.now;
    return n && kinds.includes(n.kind) ? n.t : null;
  }
  /** Passed this moment in the step just taken. */
  private was = 0;
  past(kind: Kind, at: number) {
    const n = this.now;
    return n?.kind === kind && this.was < at && n.t >= at;
  }
  /** split: the camera leans in and round him while it is dark, and the blow throws it back out. hero: on the stage. side: where it goes. */
  lean(hero: number): Orbit | undefined {
    const n = this.now;
    if (n?.kind !== 'split') return;
    const u = n.t - BLOW,
      k = u < 0 ? ease(n.t / (BLOW * 1.05)) : Math.exp(-u * 4.2) * Math.cos(u * 5) * (1 - ease((u - 0.7) / 0.3)),
      side = hero > 0 ? -1 : 1;
    if (Math.abs(k) < 0.004) return;
    return {
      x: -78 * side * k,
      y: -20 * k,
      far: 520,
      roll: 0.035 * side * k,
      pivot: [0, 110, 0],
      zoom: 1 + 0.2 * Math.max(0, k),
      at: [hero * 0.16 * Math.max(0, k), 108 - 3 * k],
      relief: 1.7,
    };
  }
  get kind() {
    return this.now?.kind;
  }
  /** at: the heart it comes from or goes to, on the stage. hot: what hurts in this zone. */
  dress(
    at: [number, number],
    hot: number[],
    still: boolean,
    /** split: it is his skull that breaks */
    high = false,
  ): { omen?: Drawn } {
    const n = this.now;
    if (!n) return {};
    const k = look(n.kind, n.t, n.long);
    if (still && n.kind !== 'kindle') k[3] = 1;
    /* without the flash: his light comes up slowly, and never strong */ const rise = still ? 0.5 : 0.05;
    if (still && n.kind === 'last') k[1] = Math.min(k[1], 0.45);
    if (still && n.kind === 'split') {
      k[1] = Math.min(k[1], 0.4);
      k[2] = -1;
    }
    return {
      omen: {
        kind: n.kind,
        at,
        k,
        hot,
        m:
          n.kind === 'last'
            ? [1 - ease((n.t / n.long - 0.86) / 0.12)]
            : [ease((n.t - BLOW) / rise), Math.max(0, n.t - BLOW), high ? this.climb : 0],
      },
    };
  }
  /** split: how far the light has climbed from his heart into his skull, when that is what breaks. */
  get climb() {
    const n = this.now;
    return n?.kind === 'split' ? ease((n.t - 0.22) / 0.42) : 0;
  }
  /** The whole picture seen by the leaning camera. */
  turned(f: Frame, hero: number): Frame {
    const o = this.lean(hero);
    if (!o || !f.omen) return f;
    const m = f.marks;
    for (let i = 0; i < m.n; i++) {
      const q = i * 8,
        [x, y] = swing(o, m.data[q + 1], m.data[q + 2], 58);
      m.data[q + 1] = x;
      m.data[q + 2] = y;
    }
    return {
      ...f,
      orbit: o,
      omen: { ...f.omen, at: swing(o, ...f.omen.at, 8 + 30 * (f.omen.m?.[2] ?? 0)) },
      lights: f.lights.map(l => {
        const [x, y] = swing(o, l.at[0], l.at[1], Math.max(-480, l.at[2]));
        return { ...l, at: [x, y, l.at[2]] };
      }),
      colours: { ...f.colours, win: swing(o, f.colours.win[0], f.colours.win[1], -480) },
      focus: swing(o, ...f.focus, 60),
    };
  }
}

// The Procession's strange thing: lungs that grow out of the road and breathe. Whatever lands on one bounces; whatever is on it while it fills is thrown.
// Rules only. x runs along the road, heights are above it.
import sheet from '../audio/tracks.json';
import { clamp, ease, type Target } from '../combat';
/** Seconds from one breath to the next: four beats of the road's music. */
export const BREATH = (4 * 60) / sheet.tracks.zone.bpm;
export interface Lung {
  x: number;
  /** height of its top when empty */
  y: number;
  /** 0..1, where in its breath it starts */
  phase: number;
  /** seconds in one breath, if not the road's */
  every?: number;
}
export const HALF = 31,
  SWELL = 14,
  BOUNCE = 286,
  THROW = 380;
/** Where it is in its breath, 0..1: fills, holds, sinks. */
export const breath = (l: Lung, t: number) => (t / (l.every ?? BREATH) + l.phase) % 1;
export const full = (l: Lung, t: number) => {
  const c = breath(l, t);
  return c < 0.32 ? ease(c / 0.32) : c < 0.5 ? 1 : 1 - ease((c - 0.5) / 0.5);
};
/** How full it is, with its fear. */
export const swell = (l: Lung, t: number, s: State) =>
  full(l, t) * (1 - s.fear) + s.fear * (0.3 + 0.16 * Math.sin(t * 17 + l.phase * 9));
export const top = (l: Lung, t: number, s: State) => l.y + SWELL * swell(l, t, s);
/** It throws from just before it fills until it is full. */
export const throwing = (l: Lung, t: number, s: State) => {
  const c = breath(l, t);
  return s.fear < 0.5 && (c < 0.36 || c > 0.96);
};
/** A lung with no breath to give bounces him lower, but always far enough for the next one, walking too: it burns when he comes back. */
export const hop = (l: Lung, t: number) => clamp(((1.06 - breath(l, t)) * (l.every ?? BREATH)) / airtime(1), 280, 312);
/** What has happened to one: cough counts down to the ash after a shot, ash is how long it has burned, flat is how long ago it was crushed. */
export interface State {
  cough: number;
  ash: number;
  flat: number;
  /** seconds since he bounced off it, and how long that bounce carries him */
  burn: number;
  air: number;
  dent: number;
  /** 0..1, afraid of the hand: it gasps, and never fills */
  fear: number;
}
export const rest = (): State => ({ cough: -1, ash: -1, flat: -1, burn: -1, air: 0, dent: 0, fear: 0 });
export const ASH = { wait: 0.5, lasts: 0.45, half: 13, high: 80 };
/** What a bounce sets alight: fire that licks at his heels as he leaves, stands full when he would come down on the same lung again, and dies soon after. So every lung carries him once, and the next one is the way on. */
export const SCORCH = { from: 0.14, low: 9, high: 34, half: HALF - 3, after: 0.3, out: 0.2 };
/** How high that fire stands over the lung. It hurts as high as it stands. */
export const scorch = (s: State) => {
  if (s.burn < 0) return 0;
  const S = SCORCH,
    low = S.low * ease((s.burn - S.from) / 0.12),
    grown = (S.high - S.low) * ease((s.burn - s.air * 0.45) / (s.air * 0.3));
  return (low + grown) * (1 - ease((s.burn - s.air - S.after) / S.out));
};
/** Seconds in the air from a bounce until he is back at the same height. */
export const airtime = (up: number) => up * 0.00307;
interface Jumper extends Omit<Target, 'blow'> {
  grounded: boolean;
  vy: number;
  bounce(up: number): void;
}
export function breathe(
  lungs: Lung[],
  states: State[],
  t: number,
  dt: number,
  h: Jumper,
  T: Target,
  alive: boolean,
  say: (kind: string, x: number, y: number) => void,
) {
  lungs.forEach((l, i) => {
    if (Math.abs(l.x - h.x) > 420) return;
    const s = states[i],
      y = top(l, t, s),
      near = Math.abs(h.x - l.x);
    s.dent = Math.max(0, s.dent - dt * 4);
    if (s.flat >= 0) {
      s.flat += dt;
      return;
    }
    // The fire of his last bounce.
    if (s.burn >= 0) {
      s.burn += dt;
      const high = scorch(s);
      if (high > 4 && near < SCORCH.half && h.y > y - 8 && h.y < y + high - 4) T.blow(l.x, 'Burning lung');
      if (s.burn > s.air + SCORCH.after + SCORCH.out) s.burn = -1;
    }
    // Falling onto it bounces. Standing over one while it fills does too, so nobody has to know.
    const on =
      alive &&
      near < HALF &&
      ((!h.grounded && h.vy <= 0 && h.y <= y && h.y > y - 22) ||
        (h.grounded && near < 15 && h.y > y - 26 && h.y <= y && breath(l, t) < 0.1));
    if (on) {
      const up = throwing(l, t, s);
      h.y = y;
      const force = up ? THROW : s.fear > 0.5 ? BOUNCE : hop(l, t);
      h.bounce(force);
      s.burn = 0;
      s.air = airtime(force);
      s.dent = 1;
      say(up ? 'lungThrow' : 'lung', l.x, y);
    }
    // Shot, it coughs burning ash.
    for (const b of h.shots)
      if (!b.dead && Math.abs(b.x - l.x) < HALF - 5 && b.y < y - 5 && b.y > y - 32) {
        b.dead = true;
        s.dent = Math.max(s.dent, 0.5);
        say('hit', b.x, b.y);
        if (s.cough < 0 && s.ash < 0 && s.burn < 0) {
          s.cough = ASH.wait;
          say('lungHurt', l.x, y);
        }
      }
    if (s.cough >= 0) {
      const was = s.cough;
      s.cough -= dt;
      if (was >= 0.15 && s.cough < 0.15) say('lungCough', l.x, y);
      /* the ash comes on the second cough */ if (s.cough < 0) {
        s.ash = 0;
        s.cough = -1;
      }
    }
    if (s.ash >= 0) {
      s.ash += dt;
      if (
        s.ash > 0.05 &&
        s.ash < ASH.lasts - 0.1 &&
        near < ASH.half + 5 &&
        h.y > y - 8 &&
        h.y < y + ASH.high * ashes(s)
      )
        T.blow(l.x, 'Burning ash');
      if (s.ash > ASH.lasts) s.ash = -1;
    }
  });
}
/** Height of the ash, 0..1. */
export const ashes = (s: State) =>
  s.ash < 0 ? 0 : clamp(s.ash / 0.1, 0, 1) * (1 - ease((s.ash - ASH.lasts + 0.15) / 0.15));

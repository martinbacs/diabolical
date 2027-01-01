// What the zone and the boss share: difficulty, things in flight, events for sound and splashes.
import type { Hook } from './player/claw';
export type Level = 'normal' | 'hard' | 'nightmare';
export interface Event {
  kind: string;
  x: number;
  y: number;
  /** Which way the shot was flying, for a hit. */
  vx?: number;
  vy?: number;
  /** A hit where it hurts most. */
  deep?: boolean;
  /** How loud, 1 if left out. */
  level?: number;
}
/** What the rules need to know about the hero. blow returns true when it landed. */
export interface Target {
  x: number;
  y: number;
  vx: number;
  box: [number, number, number, number];
  shots: {
    x: number;
    y: number;
    vx?: number;
    vy?: number;
    dead?: boolean;
    /** what it does, in shots of the rifle */
    power?: number;
    /** how far beside a target it still counts */
    wide?: number;
  }[];
  blow(from: number, /** what it was, for admin mode */ what?: string): boolean;
  /** How much one of his shots takes, normally 1. */
  power?: number;
  /** Himself, for ground that throws him. */
  feet?: Jumper;
}
/** What this shot takes. */
export const harm = (h: { power?: number }, b: { power?: number }) => (h.power ?? 1) * (b.power ?? 1);
/** What ground that bounces needs of him. */
export interface Jumper {
  x: number;
  y: number;
  vy: number;
  grounded: boolean;
  bounce(up: number): void;
  /** what his claw can bite, whether he hangs from it, and from which */
  hooks?: Hook[] | null;
  on?: string | null;
  claw?: { id: number | null } | null;
}
/** Everything difficulty changes. warn scales warnings; pause is beats of the music between two bars and almsGap beats between two coals; the others change what an attack does. */
export const LEVELS = {
  normal: {
    name: 'Normal',
    warn: 1,
    rest: 0.9,
    pause: 2,
    lives: 3,
    spit: 3,
    restream: false,
    alms: 3,
    almsGap: 1,
    wave: false,
    slams: 1,
    rings: 1,
    rolls: 1,
    sweep: 1,
  },
  hard: {
    name: 'Hard',
    warn: 0.87,
    rest: 0.55,
    pause: 1,
    lives: 2,
    spit: 5,
    restream: true,
    alms: 5,
    almsGap: 0.75,
    wave: true,
    slams: 2,
    rings: 2,
    rolls: 2,
    sweep: 0.92,
  },
  nightmare: {
    name: 'Nightmare',
    warn: 0.76,
    rest: 0.3,
    pause: 0,
    lives: 1,
    spit: 7,
    restream: true,
    alms: 7,
    almsGap: 2 / 3,
    wave: true,
    slams: 2,
    rings: 3,
    rolls: 3,
    sweep: 0.85,
  },
};
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const ease = (k: number) => {
  k = clamp(k, 0, 1);
  return k * k * (3 - 2 * k);
};
/** Does a circle touch the hero's body? */
export function touches(h: Target, x: number, y: number, r: number) {
  const [cx, cy, w, t] = h.box;
  return Math.hypot(x - clamp(x, cx - w, cx + w), y - clamp(y, cy - t, cy + t)) < r;
}

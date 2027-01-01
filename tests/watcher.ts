// Plays the Watcher's fight with the real hero: it tries out what a second and a half of each thing it could do would bring, and takes what keeps it unhurt. It shoots at whatever it looks at.
import { Hero, type Keys } from '../game/player/Hero';
import {
  EYE,
  HALL,
  LAST,
  PHASES,
  begin,
  firm,
  floorAt,
  middle,
  piece,
  place,
  pupil,
  step,
  targets,
  type Fight,
} from '../game/gaze/Watcher';
import { WATCH } from '../game/gaze/shape';
import { copy, target } from './bot';
import type { Level } from '../game/combat';
import type { Gaze } from '../game/gaze/Room';
export const DT = 1 / 60;
const { abs, min } = Math,
  X = WATCH.x;
export type Play = Keys & { gaze?: Gaze };
export type Who = (f: Fight, h: Hero, i: number) => Play;
const steer = (h: Hero, f: Fight) => {
  h.floor = x => floorAt(f, x);
  h.bounds = [X - HALL + 8, X + HALL - 8];
};
/** Where he looks to do the most harm. */
export const prey = (f: Fight): Gaze =>
  f.phase === 0
    ? place(f.hp[0] >= f.hp[1] ? 0 : 1)
    : f.phase === 1
      ? [X, EYE.y]
      : f.phase === 2
        ? pupil(0)
        : [X, LAST.y];
const MOVES: Keys[] = [
  {},
  { left: true },
  { right: true },
  { jump: true },
  { left: true, jump: true },
  { right: true, jump: true },
];
/** One step of both, as the zone does it. */
export function both(f: Fight, h: Hero, t: ReturnType<typeof target>, p: Play) {
  const g = p.gaze ?? null;
  h.update(DT, g ? { ...p, aim: [g[0] - h.x, g[1] - h.y - 24] } : p, 260, f.t);
  step(f, t, g, DT);
}
export function wise(sprint = true, depth = 90): Who {
  let held: Play = {};
  const go = sprint ? [...MOVES, { left: true, sprint: true }, { right: true, sprint: true }] : MOVES;
  return (f0, h0, i) => {
    if (i % 6) return held;
    if (f0.phase === 3 || f0.bar < 0)
      return (held = { gaze: prey(f0), ...(abs(h0.x - X) > 12 ? (h0.x < X ? { right: true } : { left: true }) : {}) });
    let top = -1e9;
    const here = piece(h0.x),
      eyes: Gaze[] =
        f0.phase === 1 && f0.open <= 0
          ? [
              prey(f0),
              [middle(here), -4],
              ...[-1, 1]
                .filter(d => piece(middle(here) + d * 60) !== here)
                .map(d => [middle(here) + d * 60, -4] as Gaze),
            ]
          : [prey(f0)];
    for (const g of eyes)
      for (const a of go)
        for (const b of f0.phase === 1 ? [{}, a] : MOVES) {
          const f = structuredClone(f0),
            h = copy(h0);
          h.shots = [];
          h.safe = 0;
          steer(h, f);
          let hit = false,
            n = 0;
          const t = target(h, () => {
              hit = true;
            }),
            later: Gaze = f0.phase === 1 ? [middle(piece(h0.x + ((a.right ? 1 : 0) - (a.left ? 1 : 0)) * 50)), -4] : g;
          for (; n < depth && !hit; n++) {
            both(f, h, t, { ...(n < 14 ? a : b), gaze: n < 24 ? g : later });
            if (h.y < -8) hit = true;
          }
          const v = n * 100 - (g === eyes[0] ? 0 : 40) - (a === go[0] ? 0 : 1) - abs(h.x - X) * 0.05;
          if (v > top) {
            top = v;
            held = { ...a, gaze: g, strike: g === eyes[0] };
          }
        }
    return held;
  };
}
export interface Result {
  f: Fight;
  hits: string[];
  falls: number;
  seconds: number;
  bars: string[];
  slumps: number;
}
export function play(
  level: Level,
  phase: number,
  who: Who,
  seconds = 200,
  set: Partial<Fight> = {},
  stop: (f: Fight) => boolean = f => f.won || f.phase !== phase,
  x = X - 60,
): Result {
  const f = Object.assign(begin(level, phase), { wait: 0.5 }, set),
    h = new Hero(),
    hits: string[] = [],
    bars: string[] = [];
  let falls = 0,
    i = 0,
    was = 0,
    slumps = 0;
  h.x = x;
  h.duel = true;
  steer(h, f);
  h.sight = 260;
  const t = target(h, () => {});
  t.blow = (from, what) => {
    if (!h.hit(from, true)) return false;
    hits.push(what ?? '?');
    bars.push('!' + what);
    return true;
  };
  for (; i < seconds * 60 && !stop(f); i++) {
    both(f, h, t, who(f, h, i));
    if (h.y < -75) {
      falls++;
      bars.push('!fell');
      f.clean = false;
      h.rise(firm(f), 30);
      h.grounded = false;
    }
    if (f.round !== was) {
      was = f.round;
      if (was) bars.push(PHASES[f.phase].bars[f.bar].name);
    }
    if (f.events.some(e => e.kind === 'slump')) slumps++;
  }
  return { f, hits, falls, bars, slumps, seconds: i / 60 };
}
void min;

// Plays the Watcher's fight the way someone would who has understood it. No plan and no search: it answers what it sees, late.
import { Hero, type Keys } from '../game/player/Hero'; import { BACK, FACE, HALL, LAST, STARE, TOLL, lumps, TILE, TILES, WAVE, begin, fire, firm, floorAt, place, step, targets, type Phase, type Watcher } from '../game/gaze/Watcher'; import { LEVELS, type Level, type Target } from '../game/combat'; import type { Gaze } from '../game/gaze/Room';
export const DT = 1 / 60; export type Play = Keys & { gaze?: Gaze }; export type Who = (w: Watcher, h: Hero, i: number) => Play;
export interface Result { w: Watcher; hits: string[]; falls: number; seconds: number; when: number[] }
export function play(level: Level, phase: Phase, seconds: number, who: Who, seed = 1, stop: (w: Watcher) => boolean = w => w.won || w.phase !== phase, x = -60): Result {
  const w = begin(level, phase, seed), h = new Hero(), hits: string[] = [], when: number[] = []; let falls = 0, i = 0; h.x = x; h.bounds = [-HALL + 8, HALL - 8]; h.floor = x => floorAt(w, x); h.sight = 260;
  const t: Target = { get x() { return h.x; }, get y() { return h.y; }, get vx() { return h.vx; }, get box() { return h.box; }, get shots() { return h.shots; }, blow: (from, what) => { if (!h.hit(from, true)) return false; hits.push(what ?? '?'); when.push(i / 60); return true; } };
  for (; i < seconds * 60 && !stop(w); i++) { const k = who(w, h, i), g = k.gaze ?? null; h.update(DT, g ? { ...k, aim: [g[0] - h.x, g[1] - h.y - 24] } : k, 260, i * DT); step(w, t, g, DT); if (h.y < -75) { falls++; h.rise(firm(w), 30); h.grounded = false; } }
  return { w, hits, falls, when, seconds: i / 60 };
}
const go = (d: number, more: Play = {}): Play => ({ right: d > 0, left: d < 0, ...more });
/** Which face he looks at: the one with more left. */ const pick = (w: Watcher) => w.life >= w.death ? 'living' as const : 'dead' as const;
export const knows: Who = (w, h) => {
  const x = h.x, o = targets(w)[0], wind = FACE.wind * LEVELS[w.level].warn; let k: Play = { gaze: [0, 90] };
  if (w.phase === 'both') { const f = w.faces; if (f.state === 'wind' && !f.is && f.t > .3) k.gaze = place(f, pick(w)); if (o) { k.gaze = [o[0], o[1]]; k.strike = true; }
    if (f.stare !== null) { const d = x < f.stare ? -1 : x > f.stare ? 1 : x > 0 ? -1 : 1; k = { ...k, ...go(d) }; if (abs(x) > HALL - 30 && d * x > 0 && abs(x - f.stare) < STARE.r + 26) k = { ...k, ...go(-d), dash: true, jump: h.grounded }; } else if (f.state === 'wind' && f.t > wind - .75 && f.is === 'living') k = { ...k, ...go(-f.side) }; else if (abs(x) > 8 && f.state !== 'open') k = { ...k, ...go(-x) }; }
  // He walks into its look and shoots while it bears him. When the nail comes he makes the next piece real and goes there.
  if (w.phase === 'back') { const b = w.back, n = b.nail, here = i(x); if (o) { k.gaze = [o[0], o[1]]; k.strike = true; }
    const step = (to: number) => { k.gaze = [mid(to), -4]; k.strike = false; k = { ...k, ...go(to === here ? (abs(mid(to) - x) > 5 ? mid(to) - x : 0) : w.floor[to].solid > .55 ? mid(to) - x : 0) }; };
    /** The nearest whole piece that is not under the nail. */ const other = (not: number) => { let best = here, d = 1e9; for (let q = 0; q < TILES; q++) { const u = q === not || w.broken[q] > 0 ? 1e9 : abs(mid(q) - x) - (q > 0 && q < TILES - 1 ? 8 : 0); if (u < d) { d = u; best = q; } } return best; };
    if (n) step(n.hit || n.t > 0 ? other(i(n.x)) : here); else if (w.broken[here] > 0 || w.floor[here].solid < .5) step(other(-1));
    else if (w.floor[here].keep < .5 && abs(b.x - mid(here)) > TILE / 2) k = { ...k, gaze: [mid(here), -4], strike: false }; else if (abs(x - mid(here)) > 8) k = { ...k, ...go(mid(here) - x) }; }
  if (w.phase === 'waves') { const v = w.waves; if (v.state === 'burn' || v.state === 'call') { let best = x, low = 1e9; for (let q = -HALL + 12; q < HALL - 12; q += 3) { const both = w.pupils.every(p => p > 0), c = Math.max(fire(w, q), fire(w, q - 8), fire(w, q + 8), both ? lumps(q - 5) : 0, both ? lumps(q + 5) : 0) * 90 + abs(q - x) * .35; if (c < low) { low = c; best = q; } } if (w.pupils.some(p => p <= 0)) { best = (v.state === 'call' ? (v.x > 0 ? -1 : 1) : x < v.x ? -1 : 1) * (HALL - 14); k.sprint = true; } if (abs(best - x) > 3) k = { ...k, ...go(best - x) }; const one = w.pupils.findIndex(p => p > 0); k.gaze = [(one ? 1 : -1) * WAVE.x, WAVE.y]; k.strike = !!o; if (v.state === 'call') k.gaze = [0, 90]; } else if (w.pupils.some(p => p <= 0) && abs(x) > 6) k = { ...k, ...go(-x) }; }
  if (w.phase === 'last') k.gaze = [LAST.x, LAST.y];
  for (const a of w.ash) if ((x - a.x) * a.d > 0 && abs(x - a.x) < 42 + TOLL.speed * .2) k.jump = true; return k;
};
const { abs } = Math, i = (x: number) => Math.max(0, Math.min(TILES - 1, Math.floor((x + HALL) / TILE))), mid = (n: number) => (n + .5) * TILE - HALL;
/** The same player, who sees everything late. */
export const late = (who: Who, steps = 12): Who => { const past: Watcher[] = []; return (w, h, n) => { past.push(structuredClone(w)); if (past.length > steps) past.shift(); return who(past[0], h, n); }; };

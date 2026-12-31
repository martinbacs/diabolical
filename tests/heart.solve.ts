// Searches for a way through each bar of the fight at the heart with the real hero, keeping many different futures alive at once.
import { Hero, type Keys } from '../game/player/Hero'; import { begin, step, PHASES, BEAT, type Fight } from '../game/colossus/Heart'; import { copy, target } from './bot'; import { LEVELS, type Level } from '../game/combat';
const DT = 1 / 60, HOLD = 8;
export const stand = (x: number) => { const h = new Hero(); h.x = x; h.bounds = [-1e9, 1e9]; h.floor = () => 0; return h; };
export const both = (f: Fight, h: Hero, t: ReturnType<typeof target>, k: Keys) => { h.update(DT, k, 305, f.t); step(f, t, DT); };
/** 0 when the bar can be survived from x, otherwise the beat of the latest death. He starts to react after 0.3 s. round: 0 as he first meets it, 1 with its twist. The bar is played twice, so that it also fits its own end. */
export function solve(level: Level, phase: number, solo: number, x: number, round = 0, more: { dash?: boolean } = {}, keep = 24, bars = 2): number {
  const f = begin(level, phase, solo); f.wait = 0; f.round = round; const total = 60 * ((PHASES[phase].bars[solo].beats + 5 * round + 3 + LEVELS[level].pause) * bars + 2) * BEAT;
  const moves: Keys[] = [-1, 0, 1].flatMap(d => [false, true].map(jump => ({ left: d < 0, right: d > 0, jump }))); moves.push({ left: true, sprint: true }, { right: true, sprint: true }); if (more.dash) moves.push({ left: true, dash: true }, { right: true, dash: true });
  let live: [Fight, Hero][] = [[f, stand(x)]];
  for (let n = 0; n < total; n += HOLD) {
    const grown = new Map<string, [number, Fight, Hero]>();
    for (const [p, g] of live) for (const k of n < 18 ? [{}] : moves) {
      const q = structuredClone(p), c = copy(g); c.shots = []; let hit = false; const t = target(c, () => { hit = true; }); for (let i = 0; i < HOLD && !hit; i++) both(q, c, t, k); if (hit) continue;
      const key = [Math.round(c.x / 14), Math.round(c.y / 12), Math.sign(c.vy), Math.sign(Math.round(c.vx / 40)), Math.round(c.stamina * 3)].join(); if (!grown.has(key)) grown.set(key, [c.y * .3 - c.stamina * 10, q, c]);
    }
    const all = [...grown.values()].sort((a, b) => a[0] - b[0]); if (!all.length) return +(n / 60 / BEAT).toFixed(1); live = (all.length > keep ? all.filter((_, i) => i < keep / 2 || i % Math.ceil(all.length / (keep / 2)) === 0) : all).map(([, a, b]) => [a, b]);
  } return 0;
}

// Searches for a way through one bar of the Saint's fight with the real hero, keeping many different futures alive at once.
import { Hero, type Keys } from '../game/player/Hero'; import { begin, step, PHASES, BEAT, type Fight } from '../game/bosses/SaintFight'; import { copy, target } from './bot'; import { LEVELS, type Level } from '../game/combat';
const DT = 1 / 60, HOLD = 8;
/** 0 when the bar, played twice in a row (or, for bar -1, that many bars of the phase as they come), can be survived from standing at x. Otherwise the beat of the latest death. The hero only starts to react after 0.3 s. */
export function solve(level: Level, phase: number, bar: number, x: number, dashes = false, keep = 24, bars = 2): number {
  const s = begin(level, phase, null, bar), h = new Hero(); h.x = x; h.bounds = [-176, 176]; s.wait = 0; const total = 60 * (((PHASES[phase].bars[bar] ?? { beats: phase < 2 ? 8 : 12 }).beats + LEVELS[level].pause) * bars + 3) * BEAT;
  const moves: Keys[] = [-1, 0, 1].flatMap(d => [false, true].map(jump => ({ left: d < 0, right: d > 0, jump }))); if (dashes) moves.push({ left: true, dash: true }, { right: true, dash: true });
  let live: [Fight, Hero][] = [[s, h]], n = 0;
  for (; n < total; n += HOLD) {
    const grown = new Map<string, [number, Fight, Hero]>();
    for (const [f, g] of live) for (const k of n < 18 ? [{}] : moves) {
      const q = structuredClone(f), c = copy(g); c.shots = []; let hit = false; const t = target(c, () => { hit = true; });
      for (let i = 0; i < HOLD && !hit; i++) { c.update(DT, k, 192, q.t); step(q, t, DT); } if (hit) continue;
      const key = [Math.round(c.x / 12), Math.round(c.y / 12), Math.sign(c.vy), Math.sign(Math.round(c.vx / 40)), Math.round(c.stamina * 3)].join(); if (!grown.has(key)) grown.set(key, [Math.abs(c.x) * .2 + c.y * .3, q, c]);
    }
    // Room to move and feet on the ground are worth the most, but some of the odd ones stay.
    const all = [...grown.values()].sort((a, b) => a[0] - b[0]); if (!all.length) return +(n / 60 / BEAT).toFixed(1); const odd = all.length > keep ? all.filter((_, i) => i < keep / 2 || i % Math.ceil(all.length / (keep / 2)) === 0) : all; live = odd.map(([, a, b]) => [a, b]);
  }
  return 0;
}

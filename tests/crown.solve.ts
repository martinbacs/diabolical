// Searches for a way through the bars of the fight on the halo with the real hero, keeping many different futures alive at once.
import { Hero, type Keys } from '../game/player/Hero'; import { begin, step, PHASES, BEAT, floorAt, hooks, type Fight } from '../game/colossus/CrownFight'; import { copy, target } from './bot'; import { LEVELS, type Level } from '../game/combat';
const DT = 1 / 60, HOLD = 8, REEL: Keys[] = [{ claw: true, up: true }, { up: true }];
export const stand = (x: number) => { const h = new Hero(); h.x = x; h.bounds = [-1e9, 1e9]; h.floor = floorAt; return h; };
/** One step of both, as the zone does it: he moves, the wind moves him, then the giant acts. The camera is on him. */
export const both = (f: Fight, h: Hero, t: ReturnType<typeof target>, k: Keys, claw = true) => { h.update(DT, k, 305, f.t); h.x += f.wind * DT; step(f, t, DT, h.x); h.hooks = claw ? hooks(f, h.x) : null; };
/** 0 when that many bars can be survived from x, without ever falling. Otherwise the beat of the latest death. He starts to react after 0.3 s. solo -1: the bars as they come. */
export function solve(level: Level, phase: number, solo: number, x: number, dashes = false, keep = 24, bars = 2, claw = true): number {
  const f = begin(level, phase, solo); f.wait = 0; f.face = x; const each = solo >= 0 ? PHASES[phase].bars[solo].beats * bars : Array.from({ length: bars }, (_, i) => PHASES[phase].bars[i % PHASES[phase].bars.length].beats).reduce((a, b) => a + b, 0), total = 60 * (each + LEVELS[level].pause * bars + 3) * BEAT;
  const moves: Keys[] = [-1, 0, 1].flatMap(d => [false, true].map(jump => ({ left: d < 0, right: d > 0, jump }))); moves.push({ left: true, sprint: true }, { right: true, sprint: true }); if (dashes) moves.push({ left: true, dash: true }, { right: true, dash: true });
  let live: [Fight, Hero][] = [[f, stand(x)]], n = 0;
  for (; n < total; n += HOLD) {
    const grown = new Map<string, [number, Fight, Hero]>();
    for (const [p, g] of live) for (const k of n < 18 ? [{}] : p.rings > .5 ? [...moves, ...REEL] : moves) {
      const q = structuredClone(p), c = copy(g); c.shots = []; let hit = false; const t = target(c, () => { hit = true; });
      for (let i = 0; i < HOLD && !hit; i++) { both(q, c, t, k, claw); if (c.y < -6) hit = true; } if (hit) continue;
      const key = [Math.round(c.x / 14), Math.round(c.y / 12), Math.sign(c.vy), Math.sign(Math.round(c.vx / 40)), Math.round(c.stamina * 3)].join(), b = q.attacks.find(a => a.kind === 'breath'), run = b && b.t < b.warn + b.long ? -Math.max(0, Math.min(260, Math.abs(c.x - b.x))) * .3 : 0; if (!grown.has(key)) grown.set(key, [run + (q.attacks.some(a => a.kind === 'wipe') ? -Math.min(c.y, 95) : c.y) * .3, q, c]);
    }
    const all = [...grown.values()].sort((a, b) => a[0] - b[0]); if (!all.length) return +(n / 60 / BEAT).toFixed(1); live = (all.length > keep ? all.filter((_, i) => i < keep / 2 || i % Math.ceil(all.length / (keep / 2)) === 0) : all).map(([, a, b]) => [a, b]);
  }
  return 0;
}

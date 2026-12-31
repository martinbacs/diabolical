// Searches for a way through the bars of the fight on the halo with the real hero, keeping many different futures alive at once.
import { Hero, type Keys } from '../game/player/Hero'; import { begin, step, PHASES, BEAT, floorAt, ground, carry, flight, way, type Fight } from '../game/colossus/CrownFight'; import { copy, target } from './bot'; import type { Level } from '../game/combat';
const DT = 1 / 60, HOLD = 8;
export const stand = (x: number) => { const h = new Hero(); h.x = x; h.bounds = [-1e9, 1e9]; h.floor = floorAt; return h; };
/** One step of both, as the zone does it: he moves, then the giant acts. The camera is on him. */
export const both = (f: Fight, h: Hero, t: ReturnType<typeof target>, k: Keys) => { h.floor = (x, y) => ground(f, x, y); h.carry = (x, y) => carry(f, x, y); h.update(DT, k, 305, f.t); step(f, t, DT, h.x); };
/** What somebody shoots at who looks after himself: the lump nearest to him, in the air or on the ground. */
export function nearest(f: Fight, x: number, reach = 230): [number, number] | null { let top = reach, at: [number, number] | null = null; for (const c of f.clots) { const d = Math.abs(way(c.x, x)); if (d < top) { top = d; at = [x + way(c.x, x), 8]; } } for (const g of f.globs) { const [X, Y, k] = flight(g), d = Math.abs(way(g.x, x)) + 30; if (k > .35 && d < top) { top = d; at = [x + way(X, x), Y]; } } return at; }
/** Steps between two shots that hit, with the rifle: he misses about every third. */ const AIM = 12;
/** As structuredClone, twenty times as fast. */ const each = <T extends object>(a: T[]) => a.map(o => ({ ...o }));
export const clone = (f: Fight): Fight => ({ ...f, hp: [...f.hp], heat: [...f.heat], attacks: each(f.attacks), globs: each(f.globs), clots: each(f.clots), drops: each(f.drops), events: [] });
/** 0 when that many bars can be survived from x, without ever falling. Otherwise the beat of the latest death. He starts to react after 0.3 s. solo -1: the bars as they come. */
export function solve(level: Level, phase: number, solo: number, x: number, dashes = false, keep = 24, bars = 2, twist = false, shoots = true, /** told what killed him in the end */ why?: (ends: Record<string, number>, at: Fight) => void): number { let ends: Record<string, number> = {};
  const f = begin(level, phase, solo); f.wait = 0; f.face = x; if (twist) f.round = 9; const all = PHASES[phase].bars, total = 60 * (Array.from({ length: bars }, (_, i) => all[solo >= 0 ? solo : i % all.length]).reduce((a, b) => a + Math.max(b.beats, b.long ?? 0) + 6, 0) + 3) * BEAT;
  const moves: Keys[] = [-1, 0, 1].flatMap(d => [false, true].map(jump => ({ left: d < 0, right: d > 0, jump }))); moves.push({ left: true, sprint: true }, { right: true, sprint: true }); if (dashes) moves.push({ left: true, dash: true }, { right: true, dash: true });
  let live: [Fight, Hero][] = [[f, stand(x)]], n = 0;
  for (; n < total; n += HOLD) {
    const grown = new Map<string, [number, Fight, Hero]>(); ends = {};
    for (const [p, g] of live) for (const k of n < 18 ? [{}] : moves) {
      const q = clone(p), c = copy(g); c.shots = []; let hit = false; const t = target(c, () => { hit = true; }); if (why) t.blow = (_, what) => { if (c.immune) return false; hit = true; ends[what!] = (ends[what!] ?? 0) + 1; return true; };
      for (let i = 0; i < HOLD && !hit; i++) { both(q, c, t, k); if (c.y < -6) hit = true; if (shoots && (n + i) % AIM === 0) { const at = nearest(q, c.x); if (at) { c.shots = [{ x: at[0], y: at[1], vx: 0, vy: 0, t: 0 }]; step(q, t, 0, c.x); c.shots = []; } } } if (hit) continue;
      const key = [Math.round(c.x / 14), Math.round(c.y / 12), Math.sign(c.vy), Math.sign(Math.round(c.vx / 40)), Math.round(c.stamina * 3), ...q.attacks.filter(a => a.kind === 'slap').map(a => /* where the fingers will be */ Math.round(way(a.x, c.x) / 28))].join(), b = q.attacks.find(a => a.kind === 'spew'), run = !b ? -c.stamina * 6 : -(Math.min(150, b.hit ? way(c.x, b.edge) * b.dir : Math.abs(way(c.x, b.x)) - 105) + 90 * c.stamina) * .3; if (!grown.has(key)) grown.set(key, [run + (q.attacks.some(a => a.kind === 'wipe') ? -Math.min(c.y, 40) : c.y) * .3, q, c]);
    }
    const all = [...grown.values()].sort((a, b) => a[0] - b[0]); if (!all.length) why?.(ends, live[0][0]); if (!all.length) return +(n / 60 / BEAT).toFixed(1); live = (all.length > keep ? all.filter((_, i) => i < keep / 2 || i % Math.ceil(all.length / (keep / 2)) === 0) : all).map(([, a, b]) => [a, b]);
  }
  return 0;
}

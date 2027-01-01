// Searches for a way through each bar of the fight at the heart with the real hero, keeping many different futures alive at once.
import { Hero, type Keys } from '../game/player/Hero';
import { begin, step, PHASES, BEAT, ground, way, type Fight } from '../game/colossus/Heart';
import { copy, target } from './bot';
import { LEVELS, type Level } from '../game/combat';
const DT = 1 / 60,
  HOLD = 8;
export const stand = (x: number) => {
  const h = new Hero();
  h.x = x;
  h.bounds = [-1e9, 1e9];
  h.floor = () => 0;
  return h;
};
/** What somebody shoots at who looks after himself: whatever flies at him and is near. The vessels stay whole, so no place is quiet. */
export function nearest(f: Fight, h: Hero, reach = 150): [number, number] | null {
  let top = reach,
    at: [number, number] | null = null;
  for (const s of f.souls) {
    const [x, y] = ground(s.X, s.Y),
      X = h.x + way(x, h.x),
      d = Math.hypot(X - h.x, y - h.y - 14);
    if (d < top) {
      top = d;
      at = [X, y];
    }
  }
  return at;
}
/** As structuredClone, many times as fast. */
const each = <T extends object>(a: T[]) => a.map(o => ({ ...o })),
  clone = (f: Fight): Fight => ({
    ...f,
    heat: [...f.heat],
    attacks: each(f.attacks),
    waves: each(f.waves),
    spears: each(f.spears),
    souls: each(f.souls),
    flames: each(f.flames),
    vessels: each(f.vessels),
    pumps: each(f.pumps),
    drops: each(f.drops),
    backs: each(f.backs),
    events: [],
  });
export const both = (f: Fight, h: Hero, t: ReturnType<typeof target>, k: Keys) => {
  h.update(DT, k, 305, f.t);
  step(f, t, DT);
};
/** 0 when the bar can be survived from x, otherwise the beat of the latest death. He starts to react after 0.3 s. round: 0 as he first meets it, 1 with its twist. The bar is played twice, so that it also fits its own end. */
export function solve(
  level: Level,
  phase: number,
  solo: number,
  x: number,
  round = 0,
  more: {
    /** so many vessels are cut already, the ones farthest from him */
    cut?: number;
    dash?: boolean;
    unarmed?: boolean;
    why?: (ends: Record<string, number>, at: Fight) => void;
  } = {},
  keep = 24,
  bars = 2,
): number {
  const f = begin(level, phase, solo);
  f.wait = 0;
  f.round = round;
  for (const v of f.vessels
    .filter(v => v.live)
    .sort((a, b) => Math.abs(way(b.x, x)) - Math.abs(way(a.x, x)))
    .slice(0, more.cut ?? 0))
    v.grown = 0;
  const total = 60 * ((PHASES[phase].bars[solo].beats + 5 * round + 3 + LEVELS[level].pause) * bars + 2) * BEAT;
  const moves: Keys[] = [-1, 0, 1].flatMap(d => [false, true].map(jump => ({ left: d < 0, right: d > 0, jump })));
  moves.push({ left: true, sprint: true }, { right: true, sprint: true });
  if (more.dash) moves.push({ left: true, dash: true }, { right: true, dash: true });
  let live: [Fight, Hero][] = [[f, stand(x)]],
    ends: Record<string, number> = {};
  for (let n = 0; n < total; n += HOLD) {
    const grown = new Map<string, [number, Fight, Hero]>();
    ends = {};
    for (const [p, g] of live)
      for (const k of n < 18 ? [{}] : moves) {
        const q = clone(p),
          c = copy(g);
        c.shots = [];
        let hit = false;
        const t = target(c, () => {
          hit = true;
        });
        if (more.why)
          t.blow = (_, w) => {
            if (c.immune) return false;
            hit = true;
            ends[w!] = (ends[w!] ?? 0) + 1;
            return true;
          };
        for (let i = 0; i < HOLD && !hit; i++) {
          both(q, c, t, k);
          if (!more.unarmed && (n + i) % 12 === 0) {
            const at = nearest(q, c);
            if (at) {
              c.shots = [{ x: at[0], y: at[1], vx: 0, vy: 0, t: 0 }];
              step(q, t, 0);
              c.shots = [];
            }
          }
        }
        if (hit) continue;
        const key = [
          Math.round(c.x / 14),
          Math.round(c.y / 12),
          Math.sign(c.vy),
          Math.sign(Math.round(c.vx / 40)),
          Math.round(c.stamina * 3),
        ].join();
        if (!grown.has(key)) grown.set(key, [c.y * 0.3 - c.stamina * 10, q, c]);
      }
    const all = [...grown.values()].sort((a, b) => a[0] - b[0]);
    if (!all.length) more.why?.(ends, live[0][0]);
    if (!all.length) return +(n / 60 / BEAT).toFixed(1);
    live = (
      all.length > keep ? all.filter((_, i) => i < keep / 2 || i % Math.ceil(all.length / (keep / 2)) === 0) : all
    ).map(([, a, b]) => [a, b]);
  }
  return 0;
}

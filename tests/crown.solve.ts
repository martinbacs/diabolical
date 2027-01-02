// Searches for a way through the bars of the fight at the head with the real hero, keeping many different futures alive at once.
import { Hero, type Keys } from '../game/player/Hero';
import { begin, step, EDGE, LOBE, phases, BEAT, WRENCH, floorAt, carry, type Fight } from '../game/colossus/CrownFight';
import { TILES } from '../game/colossus/shape';
import { copy, target } from './bot';
import type { Level } from '../game/combat';
const DT = 1 / 60,
  HOLD = 8;
export const stand = (x: number) => {
  const h = new Hero();
  h.x = x;
  h.bounds = [-EDGE, EDGE];
  return h;
};
/** One step of both, as the zone does it: he moves, then it acts. */
export const both = (f: Fight, h: Hero, t: ReturnType<typeof target>, k: Keys) => {
  h.floor = x => floorAt(f, x);
  h.update(DT, k, 305, f.t);
  step(f, t, DT);
  carry(f, h);
};
/** As structuredClone, twenty times as fast. */
const each = <T extends object>(a: T[]) => a.map(o => ({ ...o }));
export const clone = (f: Fight): Fight => ({
  ...f,
  fingers: each(f.fingers),
  attacks: each(f.attacks),
  spits: each(f.spits),
  waves: each(f.waves),
  clots: each(f.clots),
  burns: each(f.burns),
  gone: [...f.gone],
  events: [],
});
/** The fight just before one of its bars. gone: pieces already bitten off. */
export function ready(
  level: Level,
  phase: number,
  bar: number,
  twist: boolean,
  side = -1,
  gone: number[] = [],
  trial = false,
): Fight {
  const f = begin(level, phase, bar, trial);
  f.wait = 0;
  f.side = side;
  if (twist) f.round = 9;
  for (const i of gone)
    if (!trial) f.gone[i] = true;
    else for (let q = i; q < i + TILES; q += LOBE) f.gone[q % TILES] = true;
  /* In the trial the halo turns already in all bars but the first two of the last part. */
  if (trial && phase === 2 && (bar > 1 || (bar && twist))) f.spin = f.goal = side * WRENCH.speed[level];
  return f;
}
/** 0 when that bar can be survived from x, twice in a row, without ever falling. Otherwise the beat of the latest death. He never shoots, and starts to react after 0.3 s. why: told what killed him in the end. */
export function solve(
  f: Fight,
  x: number,
  dashes = false,
  keep = 26,
  why?: (ends: Record<string, number>, at: Fight) => void,
): number {
  let ends: Record<string, number> = {};
  const b = phases(f)[f.phase].bars[f.solo],
    total = 60 * 2 * (Math.max(b.beats, b.long) + 6) * BEAT,
    moves: Keys[] = [-1, 0, 1].flatMap(d => [false, true].map(jump => ({ left: d < 0, right: d > 0, jump })));
  moves.push(
    { left: true, sprint: true },
    { right: true, sprint: true },
    { down: true },
    { right: true, sprint: true, jump: true },
    { left: true, sprint: true, jump: true },
  );
  if (dashes) moves.push({ left: true, dash: true }, { right: true, dash: true });
  let live: [Fight, Hero][] = [[f, stand(x)]];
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
        t.blow = (_, what) => {
          if (c.immune) return false;
          hit = true;
          ends[what!] = (ends[what!] ?? 0) + 1;
          return true;
        };
        for (let i = 0; i < HOLD && !hit; i++) {
          both(q, c, t, k);
          if (c.y < -6) hit = true;
        }
        if (hit) continue;
        const key = [
          Math.round(c.x / 14),
          Math.round(c.y / 12),
          Math.sign(c.vy),
          Math.sign(Math.round(c.vx / 40)),
          Math.round(c.stamina * 3),
        ].join();
        if (!grown.has(key)) {
          const b = q.attacks.find(a => a.kind === 'bite' && a.t - a.warn < 0.2),
            near = b && b.lane ? Math.max(0, (c.x - b.x) * q.side + 12) * 0.4 : 0;
          grown.set(key, [near + Math.abs(c.x) * 0.05 + c.y * 0.3 - c.stamina * 6, q, c]);
        }
      }
    const all = [...grown.values()].sort((a, b) => a[0] - b[0]);
    if (!all.length) {
      why?.(ends, live[0][0]);
      return +(n / 60 / BEAT).toFixed(1);
    }
    live = (
      all.length > keep ? all.filter((_, i) => i < keep / 2 || i % Math.ceil(all.length / (keep / 2)) === 0) : all
    ).map(([, a, b]) => [a, b]);
  }
  return 0;
}

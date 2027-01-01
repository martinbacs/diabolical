// Searches for a way through one bar of the Saint's fight with the real hero, keeping many different futures alive at once.
import { Hero, type Keys } from '../game/player/Hero';
import { begin, step, PHASES, BEAT, LUNGS, type Fight } from '../game/bosses/SaintFight';
import { copy, target } from './bot';
import type { Level } from '../game/combat';
const DT = 1 / 60,
  HOLD = 8;
/** Where it is good to be: under his hand, on a lung or in the middle, or in the middle. */
const safest = (f: Fight) => {
  const o = f.attacks.find(a => a.kind === 'offering');
  return o ? [o.x] : f.attacks.some(a => a.kind === 'tide') ? [0, ...LUNGS] : [0];
};
/** 0 when the bar, played twice in a row (or, for bar -1, that many bars of the phase as they come), can be survived from standing at x. Otherwise the beat of the latest death. The hero only starts to react after 0.3 s. */
export function solve(
  level: Level,
  phase: number,
  bar: number,
  x: number,
  dashes = false,
  keep = 24,
  bars = 2,
  twist = false,
): number {
  const s = begin(level, phase, null, bar),
    h = new Hero();
  h.x = x;
  h.bounds = [-176, 176];
  s.wait = 0;
  if (twist) s.step = 9;
  const total =
    60 *
    ((Math.max(...(bar < 0 ? PHASES[phase].bars : [PHASES[phase].bars[bar]]).map(b => b.long ?? b.beats)) + 6) * bars +
      3) *
    BEAT;
  const moves: Keys[] = [-1, 0, 1].flatMap(d => [false, true].map(jump => ({ left: d < 0, right: d > 0, jump })));
  if (dashes) moves.push({ left: true, dash: true }, { right: true, dash: true });
  // His weight asks for the sprint, on every level.
  if (phase === 2 && (bar < 0 || PHASES[phase].bars[bar].cues.some(c => c.kind === 'offering')))
    moves.push({ left: true, sprint: true }, { right: true, sprint: true });
  // A ring of skulls may only be open where an iron ring hangs.
  const claws = bar < 0 ? phase === 1 : PHASES[phase].bars[bar].cues.some(c => c.gaps);
  const hanging: Keys[] = [{ up: true }, { up: true, left: true }, { up: true, right: true }, { jump: true }];
  const highest = (f: Fight) => f.attacks.find(a => a.gaps)?.rings?.find(q => q.ring !== undefined);
  let live: [Fight, Hero][] = [[s, h]],
    n = 0;
  for (; n < total; n += HOLD) {
    const grown = new Map<string, [number, Fight, Hero]>();
    for (const [f, g] of live)
      for (const k of n < 18
        ? [{}]
        : !claws
          ? moves
          : g.on === 'rope' || g.claw?.state === 'out'
            ? hanging
            : (highest(f) || (f.attacks.some(a => a.kind === 'tide') && f.flat.some(v => v >= 0))) && !g.claw
              ? [...moves, { claw: true, up: true }]
              : moves) {
        const q = structuredClone(f),
          c = copy(g);
        c.shots = [];
        let hit = false;
        const t = target(c, () => {
          hit = true;
        });
        for (let i = 0; i < HOLD && !hit; i++) {
          c.update(DT, k, 192, q.t);
          step(q, t, DT);
        }
        if (hit) continue;
        const key = [
          Math.round(c.x / 12),
          Math.round(c.y / 12),
          Math.sign(c.vy),
          Math.sign(Math.round(c.vx / 40)),
          Math.round(c.stamina * 3),
          c.on === 'rope',
          ...(bar < 0 ? [q.flat.map(v => v < 0), q.torn] : []),
        ].join();
        if (!grown.has(key))
          grown.set(key, [Math.min(...safest(q).map(x => Math.abs(c.x - x))) * 0.2 + c.y * 0.3, q, c]);
      }
    // Room to move and feet on the ground are worth the most, but some of the odd ones stay.
    const all = [...grown.values()].sort((a, b) => a[0] - b[0]);
    if (!all.length) return +(n / 60 / BEAT).toFixed(1);
    const odd =
      all.length > keep ? all.filter((_, i) => i < keep / 2 || i % Math.ceil(all.length / (keep / 2)) === 0) : all;
    live = odd.map(([, a, b]) => [a, b]);
    if (claws && all.length > keep)
      live.push(
        ...all
          .filter(o => !odd.includes(o) && o[2].on === 'rope')
          .slice(0, keep / 2)
          .map(([, a, b]) => [a, b] as [Fight, Hero]),
      );
    // Those who wait on each lung stay too, or the crowd in the middle would push them out just before the wall comes.
    if (all.length > keep && live[0][0].attacks.some(a => a.kind === 'tide'))
      for (const x of LUNGS)
        live.push(
          ...all
            .filter(o => !odd.includes(o))
            .sort((a, b) => Math.abs(a[2].x - x) - Math.abs(b[2].x - x))
            .slice(0, keep / 2)
            .map(([, a, b]) => [a, b] as [Fight, Hero]),
        );
  }
  return 0;
}

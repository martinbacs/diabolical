import { expect, it } from 'vitest'; import { PHASES, middle } from '../game/colossus/CrownFight'; import { ready, solve } from './crown.solve'; import type { Level } from '../game/combat';
/** Every bar has a way through it, twice in a row, with its face on either side, plain and with its twist, and in the last part also when half the halo is gone. On Normal without the dash. He shoots nothing, so all fingers are still there. */
export function ways(level: Level) {
  PHASES.forEach((p, i) => p.bars.forEach((b, j) => [false, true].forEach(twist => (level === 'nightmare' && !twist) || it(`${level} ${p.name}, ${b.name}${twist ? ' with its twist' : ''}: there is a way through`, () => {
    for (const side of [-1, 1]) for (const [x, gone] of [[0, []], [-150, []], [150, []], ...(i === 2 ? [[middle(2), [1, 3, 5]], [middle(3), [0, 2, 4]]] : [])] as [number, number[]][]) { let said = ''; const at = solve(ready(level, i, j, twist, side, gone), x, level !== 'normal', 26, (e, f) => { said = JSON.stringify(e) + f.attacks.map(a => a.kind); }); expect(at, `from ${x}, its face at ${side}, gone ${gone}: ${said}`).toBe(0); }
  }, 60000))));
}

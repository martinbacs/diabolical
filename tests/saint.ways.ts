import { expect, it } from 'vitest';
import { PHASES } from '../game/bosses/SaintFight';
import { mine } from './part';
import { solve } from './saint.solve';
import type { Level } from '../game/combat';
/** Every bar has a way through it, twice in a row, from the middle and both ends. On Normal without the dash, so the dash is a rescue and not a toll. */
export function ways(level: Level, part: number, of: number) {
  const here = mine(part, of);
  PHASES.forEach((p, i) =>
    p.bars.forEach((b, j) =>
      [false, true].forEach(
        twist =>
          (level === 'nightmare' && !twist) ||
          !here() ||
          it(`${level} ${p.name}, ${b.name}${twist ? ' with its twist' : ''}: there is a way through`, () => {
            for (const x of [-150, 0, 150]) {
              let at = solve(level, i, j, x, level !== 'normal', 24, 2, twist);
              if (at) at = solve(level, i, j, x, level !== 'normal', 90, 2, twist);
              expect(at, `from ${x}`).toBe(0);
            }
          }, 120000),
      ),
    ),
  );
}

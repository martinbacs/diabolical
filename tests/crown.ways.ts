import { expect, it } from 'vitest';
import { PHASES, TRIAL, middle } from '../game/colossus/CrownFight';
import { ready, solve } from './crown.solve';
import type { Level } from '../game/combat';
/** Every bar has a way through it, twice in a row, with its face on one side and then the other, plain and with its twist, and in the last part also when half the halo is gone. On Normal without the dash. He shoots nothing, so all fingers are still there. */
export function ways(level: Level, trial = false) {
  (trial ? TRIAL : PHASES).forEach((p, i) =>
    (p === PHASES[0] && trial ? [] : p.bars).forEach((b, j) =>
      [false, true].forEach(
        twist =>
          (level === 'nightmare' && !twist) ||
          it(`${trial ? 'the trial, ' : ''}${level} ${p.name}, ${b.name}${twist ? ' with its twist' : ''}: there is a way through`, () => {
            const side = (i + j + +twist) % 2 ? 1 : -1;
            for (const [x, gone] of [
              [0, []],
              [-150, []],
              [150, []],
              ...(i === 2
                ? [
                    [middle(2), [1, 3, 5]],
                    [middle(3), [0, 2, 4]],
                    ...(trial
                      ? [
                          [middle(3), [1, 4]],
                          [middle(3), [0, 2, 5]],
                        ]
                      : []),
                  ]
                : []),
            ] as [number, number[]][]) {
              let said = '',
                at = 1;
              /* A narrow search is enough nearly always, and quick. */ for (const keep of [6, 14, 40])
                if (at)
                  at = solve(ready(level, i, j, twist, side, gone, trial), x, level !== 'normal', keep, (e, f) => {
                    said = JSON.stringify(e) + f.attacks.map(a => a.kind);
                  });
              expect(at, `from ${x}, its face at ${side}, gone ${gone}: ${said}`).toBe(0);
            }
          }, 60000),
      ),
    ),
  );
}

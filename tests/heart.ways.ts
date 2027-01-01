import { expect, it } from 'vitest';
import { solve } from './heart.solve';
import { mine } from './part';
import { PHASES } from '../game/colossus/Heart';
import type { Level } from '../game/combat';
/** There is a way through every pattern of the last fight without a dash, from two places on the ground, with every vessel bleeding and with only the nearest one left. */
export function ways(level: Level, part: number, of: number) {
  const here = mine(part, of);
  for (const [phase, p] of PHASES.entries())
    for (const [solo, b] of p.bars.entries()) {
      if (!here()) continue;
      it(`${level}, ${p.name}: ${b.name}`, () => {
        for (const x of [0, 130])
          for (const round of [0, 1])
            for (const cut of p.press ? [0, p.veins - 1] : [0])
              expect(
                solve(level, phase, solo, x, round, { cut }) && solve(level, phase, solo, x, round, { cut }, 80),
                `from ${x}, round ${round + 1}, ${cut} cut`,
              ).toBe(0);
      }, 120000);
    }
}

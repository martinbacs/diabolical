// Nightmare: there is a way through every pattern of the last fight without a dash, from two places on the ground, with every vessel bleeding and with only the nearest one left.
import { expect, it } from 'vitest';
import { solve } from './heart.solve';
import { PHASES } from '../game/colossus/Heart';
for (const [phase, p] of PHASES.entries())
  for (const [solo, b] of p.bars.entries())
    it(`nightmare, ${p.name}: ${b.name}`, () => {
      for (const x of [0, 130])
        for (const round of [0, 1])
          for (const cut of p.press ? [0, p.veins - 1] : [0])
            expect(
              solve('nightmare', phase, solo, x, round, { cut }) &&
                solve('nightmare', phase, solo, x, round, { cut }, 80),
              `from ${x}, round ${round + 1}, ${cut} cut`,
            ).toBe(0);
    }, 120000);

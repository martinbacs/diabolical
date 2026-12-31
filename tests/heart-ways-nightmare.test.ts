// Nightmare: there is a way through every bar of the last fight without a dash, from two places on the ground.
import { expect, it } from 'vitest'; import { solve } from './heart.solve'; import { PHASES } from '../game/colossus/Heart';
for (const [phase, p] of PHASES.entries()) for (const [solo, b] of p.bars.entries()) it(`nightmare, ${p.name}: ${b.name}`, () => { for (const x of [0, 130]) for (const round of [0, 1]) expect(solve('nightmare', phase, solo, x, round) && solve('nightmare', phase, solo, x, round, {}, 80), `from ${x}, round ${round + 1}`).toBe(0); }, 120000);

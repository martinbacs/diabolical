import { expect, it } from 'vitest'; import { PHASES } from '../game/bosses/SaintFight'; import { solve } from './saint.solve'; import type { Level } from '../game/combat';
// Bars run into each other, so a whole phase is played as well: nine bars, the first four in teaching order and the rest shuffled.
for (const level of ['normal', 'hard', 'nightmare'] as Level[]) PHASES.forEach((p, i) => it(`${level} ${p.name}: nine bars in a row can be survived`, () => { expect(solve(level, i, -1, -100, level !== 'normal', 50, 9)).toBe(0); }, 120000));

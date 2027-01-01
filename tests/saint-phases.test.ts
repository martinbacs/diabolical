import { expect, it } from 'vitest';
import { PHASES } from '../game/bosses/SaintFight';
import { solve } from './saint.solve';
import type { Level } from '../game/combat';
// Bars run into each other, so a whole phase is played as well: seven bars: all three, all three with their twist, and one more.
for (const level of ['normal', 'hard', 'nightmare'] as Level[])
  PHASES.forEach((p, i) =>
    it(`${level} ${p.name}: seven bars in a row can be survived`, () => {
      expect(solve(level, i, -1, -100, level !== 'normal', 50, 7)).toBe(0);
    }, 120000),
  );

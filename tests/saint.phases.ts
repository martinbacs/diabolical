import { expect, it } from 'vitest';
import { PHASES } from '../game/bosses/SaintFight';
import { solve } from './saint.solve';
import type { Level } from '../game/combat';
/** Bars run into each other, so a whole phase is played as well: seven bars: all three, all three with their twist, and one more. */
export function phases(part: number, of: number) {
  for (const [n, level] of (['normal', 'hard', 'nightmare'] as Level[]).entries())
    PHASES.forEach((p, i) => {
      // Every part gets another phase from each level, so none has only the longest.
      if ((n + i) % of !== part - 1) return;
      it(`${level} ${p.name}: seven bars in a row can be survived`, () => {
        expect(solve(level, i, -1, -100, level !== 'normal', 50, 7)).toBe(0);
      }, 120000);
    });
}

import { expect, it } from 'vitest'; import { PHASES } from '../game/colossus/CrownFight'; import { solve } from './crown.solve'; import type { Level } from '../game/combat';
/** Every bar has a way through it, twice in a row, from in front of the face, beside a gap and far round, plain and with its twist. On Normal without the dash. */
export function ways(level: Level) {
  const d = level !== 'normal'; PHASES.forEach((p, i) => p.bars.forEach((b, j) => [false, true].forEach(twist => (level === 'nightmare' && !twist) || it(`${level} ${p.name}, ${b.name}${twist ? ' with its twist' : ''}: there is a way through`, () => { for (const x of [-250, 0, 330, 900]) { let at = solve(level, i, j, x, d, 24, 2, twist); if (at) at = solve(level, i, j, x, d, 90, 2, twist); expect(at, `from ${x}`).toBe(0); } }, 180000))));
  PHASES.forEach((p, i) => it(`${level} ${p.name}: all its bars in a row can be survived`, () => { expect(solve(level, i, -1, 0, d, 40, 4)).toBe(0); }, 180000));
}

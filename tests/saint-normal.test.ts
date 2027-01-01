import { expect, it } from 'vitest';
import { fair, STARTS, survives } from './saint.shared';
fair('normal');
// What anyone would try on seeing it: run away from the skull, then jump when fire comes near.
it('the skull can be dodged by running from it and jumping the fire', () => {
  expect(
    STARTS.filter(
      x =>
        !survives('normal', 'bite', x, (_, s, h) => {
          const a = s.attacks[0],
            away = h.x === a?.gap ? 1 : Math.sign(h.x - (a?.gap ?? 0)),
            run = a && a.t < a.warn && Math.abs(h.x - a.gap) < 60 ? away : 0;
          return {
            left: run < 0,
            right: run > 0,
            jump: s.waves.some(w => (h.x - w.x) * w.d > 0 && Math.abs(h.x - w.x) < 40),
          };
        }),
    ),
  ).toEqual([]);
});

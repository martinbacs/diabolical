import { expect, test } from 'vitest';
import { CROSS, doubles, leaves, sinks, storm, sways } from '../game/swarm/Crossing';
import { END } from '../game/swarm/Gaze';
test('the way into her world begins only when she is out, and nothing of it is left when the fight begins', () => {
  for (const c of [-1, 0, END.out]) {
    expect(leaves(c)).toBe(0);
    expect(storm(c)[1]).toBe(0);
    expect(doubles(c)).toHaveLength(0);
  }
  expect(leaves(CROSS.locks)).toBe(1);
  expect(storm((CROSS.tears + CROSS.locks) / 2)[1]).toBe(1);
  expect(doubles(5.2)).toHaveLength(3);
  const end = CROSS.stands - 1 / 60;
  expect(storm(end)[1]).toBeLessThan(0.02);
  expect(sinks(end)).toBe(0);
  expect(Math.abs(sways(end))).toBe(0);
  expect(doubles(end)).toHaveLength(0);
});

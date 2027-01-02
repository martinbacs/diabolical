import { expect, it } from 'vitest';
import { FURNACE, furnace } from '../game/zone/level';
import { visage } from '../game/zone/visage';

const fires = Array.from({ length: 60 }, (_, i) => i),
  seen = (i: number) =>
    Array.from({ length: 216 }, (_, k) => i * FURNACE.every + k / 60)
      .map(t => ({ t, v: visage(t) }))
      .filter(q => q.v && q.v.show > 0.02);

it('a face is only ever there while the fire stands or falls, for less than a second, and not in every fire', () => {
  const some = fires.filter(i => seen(i).length);
  expect(some.length).toBe(40);
  for (const i of some) {
    expect(seen(i).length).toBeLessThan(60);
    for (const q of seen(i)) expect(furnace(q.t)).toBeGreaterThan(-0.3);
  }
});

it('it stays inside the pit and under the top of the flames, so it never comes at him', () => {
  for (const i of fires)
    for (const { v } of seen(i)) {
      expect(v!.x - v!.size).toBeGreaterThan(FURNACE.a);
      expect(v!.x + v!.size).toBeLessThan(FURNACE.b);
      expect(v!.y + v!.size).toBeLessThan(FURNACE.high);
    }
});

it('two faces in a row are never in the same place', () => {
  const at = fires.filter(i => seen(i).length).map(i => seen(i)[0].v!.x);
  for (let i = 1; i < at.length; i++) expect(at[i]).not.toBe(at[i - 1]);
});

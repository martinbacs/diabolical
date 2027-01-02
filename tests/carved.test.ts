// A world only gets the sculptures it asks for, so everything it draws has to be among them.
import { readdirSync } from 'node:fs';
import { expect, it } from 'vitest';
import { SPOTS } from '../game/admin/spots';
import { Ride } from '../game/flight/Ride';
import { DEFAULTS } from '../engine/renderer/settings';
import { Run } from '../game/Run';
import type { World } from '../engine/core/Stage';
const look = { ...DEFAULTS, lamp: 0 };
it('every place draws only sculptures it has asked for', () => {
  const miss = new Set<string>();
  for (const s of [...SPOTS, { name: 'The shaft', start: () => new Ride('normal', 1) }]) {
    const w = s.start('normal') as World & { health: number; max: number; heard: unknown[] };
    for (let i = 0; i < 60 * 25; i++) {
      w.health = w.max;
      w.step(1 / 60, { right: i % 400 < 300, strike: true, jump: i % 50 < 9, aim: [60, 30] }, 192);
      w.heard.length = 0;
      if (i % 10) continue;
      const f = w.frame(look, 192);
      for (const n of [
        ...f.pieces.map(p => p.piece),
        ...(f.room ? [f.room] : []),
        ...(f.road ? [f.road.far, f.road.near] : []),
      ])
        if (!w.places!.includes(n)) miss.add(`${s.name}: ${n}`);
    }
  }
  expect([...miss]).toEqual([]);
}, 90000);
it('the Saint stands in act 1 alone', () => {
  for (const s of SPOTS) expect(s.start('normal').places.includes('body' as never), s.name).toBe(s.zone === 0);
  expect(Run.PLACES).toContain('body');
});

it('no two sculptures that are shown together share a name', () => {
  const names = (at: string) =>
    readdirSync(new URL(`../assets/${at}`, import.meta.url)).filter(n => n.endsWith('.bin'));
  const giant = names('colossus');
  expect(names('ascent').filter(n => giant.includes(n))).toEqual([]);
});

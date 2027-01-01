// The goat demon that is saved for another encounter still works.
import { expect, it } from 'vitest';
import { DEMON, Stalker, hunt, loose, order, soft } from '../game/colossus/Stalker';
import type { Target } from '../game/combat';
it('it climbs down, leaps and rakes, only hurts while it does, and is open when it is spent', () => {
  const d = loose(-1, 210),
    art = new Stalker(),
    hurt: string[] = [],
    modes = new Set<string>();
  const h: Target = {
    x: 0,
    y: 0,
    vx: 0,
    box: [0, 14, 5, 11],
    shots: [],
    blow: () => {
      hurt.push(d.mode);
      return false;
    },
  };
  let n = 0;
  for (let i = 0; i < 60 * 20; i++) {
    if (i % 200 === 199) order(d, n++ % 2 ? 'rake' : 'leap', 2);
    hunt(d, h, 1 / 60, 'normal', 210, () => {});
    art.step(d, d.does?.kind === 'rake', i / 60, 1 / 60);
    modes.add(d.mode);
    if (d.mode === 'rest') expect(soft(d)![3]).toBe(DEMON.harm);
    expect(art.draw(d, 1).length).toBeGreaterThan(5);
  }
  expect([...modes]).toEqual(expect.arrayContaining(['climb', 'walk', 'crouch', 'leap', 'run', 'rest']));
  expect(hurt.length).toBeGreaterThan(0);
  for (const m of hurt) expect(['leap', 'run', 'rest']).toContain(m);
});

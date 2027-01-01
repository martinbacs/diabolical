// The Saint's end: he comes down in a few huge pieces of himself, none of it shines, and the floor is clean before the hall breaks.
import { expect, it } from 'vitest';
import { Run } from '../game/Run';
import { DEFAULTS } from '../engine/renderer/settings';
import { SAINT } from '../game/bosses/PelvicSaint';
import { shape } from '../game/bosses/Ruin';
const DT = 1 / 60,
  slay = (still = false) => {
    const r = new Run('normal', { saint: true, phase: 2 });
    r.still = still;
    r.hero.x = -60;
    for (let i = 0; i < 300; i++) {
      r.health = 3;
      r.step(DT, {}, 192);
    }
    r.fight!.hp = 1;
    for (let i = 0; i < 1800 && !r.ruin; i++) {
      r.health = 3;
      r.step(DT, { strike: true, aim: [-r.hero.x, 67 - r.hero.y - 24] }, 192);
    }
    return r;
  };
it('falls apart in a few large pieces, cold and without an edge that says shoot', () => {
  const r = slay();
  expect(r.ruin).toBeTruthy();
  expect(r.ruin!.slabs.length).toBe(9);
  const top = Math.max(...r.ruin!.slabs.map(s => s.c.y)),
    heard: string[] = [];
  for (let i = 0; i < 150; i++) {
    r.step(DT, {}, 192);
    heard.push(...r.heard.splice(0).map(e => e.kind));
  }
  const f = r.frame(DEFAULTS, 192);
  const his = f.pieces.filter(p => p.piece in SAINT);
  expect(his.length).toBe(r.ruin!.slabs.length);
  for (const p of his) {
    expect([p.x, p.y, p.angle].every(Number.isFinite)).toBe(true);
    expect(p.keen ?? 0).toBe(0);
    expect(p.dead).toBeGreaterThan(0.9);
    expect(p.quick).toBeUndefined();
  }
  expect(Math.max(...r.ruin!.slabs.map(s => s.c.y))).toBeLessThan(top * 0.6);
  expect(heard.filter(k => k === 'boneLand').length).toBeGreaterThan(3);
});
it('is gone before it is dark outside, with and without the way out', () => {
  for (const still of [false, true]) {
    const r = slay(still);
    for (let i = 0; i < 4.3 / DT; i++) r.step(DT, {}, 192);
    expect(r.ruin!.slabs.length, `${still}`).toBe(0);
    expect(r.ruin!.light).toBeLessThan(0.01);
  }
});
it('knows the two halves of his ribs as mirror images, standing upright', () => {
  const [a, b] = [-1, 1].map(s => shape('body', 'body', s));
  expect(a.x).toBeLessThan(-0.3);
  expect(b.x).toBeGreaterThan(0.3);
  for (const s of [a, b]) {
    expect(Math.abs(Math.sin(s.lies))).toBeGreaterThan(0.6);
    expect(s.long).toBeGreaterThan(s.thick);
  }
});

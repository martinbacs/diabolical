// The living air of the Saint's hall: what stirs it, that it changes nothing in the game itself, and that Direct3D can take its shaders.
import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { Run } from '../game/Run';
import { Colossus } from '../game/colossus/Colossus';
import { climber } from './climber';
import { DEFAULTS } from '../engine/renderer/settings';
import { bot } from './bot';
it('is there from the start', () => {
  expect([DEFAULTS.living, DEFAULTS.shreds]).toEqual([1, 1]);
});
it('is stirred by a dash and by shots in the hall, and not there on the road', () => {
  const run = new Run('normal', { saint: true });
  for (let i = 0; i < 200; i++) run.step(1 / 60, {}, 192);
  run.frame(DEFAULTS, 192);
  run.step(1 / 60, { right: true, dash: true, strike: true }, 192);
  let most = 0,
    shots = 0;
  for (let i = 0; i < 60; i++) {
    run.step(1 / 60, { right: true, strike: true }, 192);
    const a = run.frame(DEFAULTS, 192).air!;
    for (const s of a) {
      expect([s.x, s.y, s.vx, s.vy, s.r, s.grab].every(Number.isFinite)).toBe(true);
      if (s.r === 17) most = Math.max(most, Math.abs(s.vx));
      if (s.r === 6) shots++;
    }
  }
  expect(most).toBeGreaterThan(120);
  expect(shots).toBeGreaterThan(0);
  expect(new Run('normal', {}).frame(DEFAULTS, 192).air).toBeUndefined();
});
it('lights the hall with his heart and with a hand that burns', () => {
  const run = new Run('normal', { saint: true });
  let most = 0;
  for (let i = 0; i < 700; i++) {
    run.step(1 / 60, bot(run, i), 192);
    run.health = run.max;
    if (i % 5) continue;
    const b = run.frame(DEFAULTS, 192).blaze!;
    expect(b.every(q => [q.x, q.y, q.z, q.reach, q.wide, q.k, ...q.color].every(Number.isFinite))).toBe(true);
    expect(b.length).toBeGreaterThan(0);
    most = Math.max(most, b.length);
  }
  expect(most).toBeGreaterThan(1);
});
it('lights the road only where something burns', () => {
  const run = new Run('normal', { checkpoint: 6 });
  let most = 0,
    none = 0;
  for (let i = 0; i < 480; i++) {
    run.step(1 / 60, bot(run, i), 192);
    run.health = run.max;
    const f = run.frame(DEFAULTS, 192),
      b = f.blaze!;
    expect(b.every(q => [q.x, q.y, q.k, ...q.color].every(Number.isFinite))).toBe(true);
    expect(f.dim).toBeLessThanOrEqual(0.36);
    most = Math.max(most, ...b.map(q => q.k));
  }
  const calm = new Run('normal', { checkpoint: 1 });
  for (let i = 0; i < 480; i++) {
    calm.step(1 / 60, bot(calm, i), 192);
    calm.health = calm.max;
    const f = calm.frame(DEFAULTS, 192);
    if (!f.blaze!.length) {
      none++;
      expect(f.dim).toBe(0);
    }
  }
  expect(most).toBeGreaterThan(0.8);
  expect(none).toBeGreaterThan(0);
});
it('lights the chest with the heart, and nothing else of act 2', () => {
  const fight = new Colossus('normal', { heart: 1 });
  let most = 0;
  for (let i = 0; i < 700; i++) {
    fight.step(1 / 60, climber(fight, i), 192);
    fight.health = fight.max;
    if (i % 5) continue;
    const f = fight.frame(DEFAULTS, 192),
      b = f.blaze ?? [];
    expect(b.every(q => [q.x, q.y, q.z, q.reach, q.wide, q.k, ...q.color].every(Number.isFinite))).toBe(true);
    expect(f.dim ?? 0).toBeLessThanOrEqual(0.38);
    most = Math.max(most, b.length);
  }
  expect(most).toBeGreaterThan(1);
  expect(new Colossus('normal', { checkpoint: 0 }).frame(DEFAULTS, 192).blaze).toBeUndefined();
});
it('breaks pieces off the Saint where he is hit, and all of him when he dies', () => {
  const run = new Run('normal', { saint: true, phase: 2 }),
    seen: number[] = [];
  run.onShred = s => {
    expect([s.x, s.y, s.r, s.n, s.power].every(Number.isFinite)).toBe(true);
    seen.push(s.stone ?? 0);
  };
  for (let i = 0; i < 6000 && !seen.includes(-1); i++) {
    run.step(1 / 60, bot(run, i), 192);
    run.health = run.max;
  }
  expect(seen).toContain(0);
  expect(seen).toContain(-1);
});
it('never changes the fight', () => {
  const a = new Run('normal', { saint: true, seed: 3 } as never),
    b = new Run('normal', { saint: true, seed: 3 } as never);
  for (let i = 0; i < 900; i++) {
    a.step(1 / 60, bot(a, i), 192);
    b.step(1 / 60, bot(b, i), 192);
    if (i % 2) b.frame({ ...DEFAULTS, living: 1 }, 192);
  }
  expect([b.hero.x, b.hero.y, b.health, b.boss?.share]).toEqual([a.hero.x, a.hero.y, a.health, a.boss?.share]);
});
it('leaves the lighting within the sixteen pictures that Direct3D allows one shader', () => {
  const names = (f: string) =>
    [...readFileSync(f, 'utf8').matchAll(/uniform sampler2D ([^;]+);/g)].flatMap(m => m[1].split(','));
  expect(
    new Set([...names('engine/shaders/passes/comp.glsl'), ...names('engine/shaders/common/air.glsl')]).size,
  ).toBeLessThanOrEqual(16);
});

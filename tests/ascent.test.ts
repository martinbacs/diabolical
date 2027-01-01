// The ascent: whoever hangs still is hit, whoever reads the hand gets up, and its own claw is the only way through bone.
import { expect, test } from 'vitest';
import { Ascent } from '../game/colossus/ascent/Ascent';
import { NAIL, POUR } from '../game/colossus/ascent/rules';
import { RESTS, ROWS, TOP } from '../game/colossus/ascent/shape';
import type { Keys } from '../game/player/Hero';
import { dodger } from './dodger';
const LEVELS = ['normal', 'hard', 'nightmare'] as const;
const go = (w: Ascent, s: number, keys: Keys | ((i: number) => Keys) = {}) => {
  const heard: string[] = [];
  for (let i = 0; i < s * 60; i++) {
    w.step(1 / 60, typeof keys === 'function' ? keys(i) : keys, 192);
    heard.push(...w.heard.map(e => e.kind));
    w.heard.length = 0;
  }
  return heard;
};
test('a player who reads the hand reaches the top, on every difficulty', () => {
  for (const level of LEVELS) {
    const w = new Ascent(level);
    for (let i = 0; i < 150 * 60 && !w.ending; i++) w.step(1 / 60, dodger(w, i), 192);
    expect(w.ending).toBe(true);
    expect(w.deaths).toBeLessThan(level === 'normal' ? 1 : 3);
  }
}, 120000);
test('hanging still is punished at every rest, and nothing comes in the first stretch', () => {
  const calm = new Ascent('normal');
  expect(go(calm, 12)).not.toContain('hurt');
  for (let rest = 1; rest < RESTS.length; rest++) {
    const w = new Ascent('normal', { rest });
    expect(go(w, 9)).toContain('hurt');
  }
});
test('his claws find nothing in bone, and its claw breaks it', () => {
  const w = new Ascent('normal');
  w.hero.x = -60;
  w.rules.plates.forEach(p => p.y === 150 && (p.off = 99));
  (w.rules as any).wait = 99;
  (w.rules as any).stage = 9;
  go(w, 9, { up: true });
  const row = ROWS[1][0];
  expect(w.hero.y + 26).toBeLessThan(row);
  expect(w.rules.skids).toBe(true);
  const v = new Ascent('normal', { rest: 1 });
  const heard = go(v, 5);
  expect(heard).toContain('boneBreak');
  expect(v.rules.soft(v.rules.wounds[0].x, row)).toBe(true);
});
test('a nail strikes where it hung when it was drawn back, and a step aside is enough', () => {
  for (const way of [{ left: true }, { right: true }, { down: true }] as Keys[]) {
    const w = new Ascent('normal', { rest: 1 });
    let t = 0,
      at = 0;
    for (; t < 300 && !w.rules.nails.some(n => n.struck); t++) {
      const n = w.rules.nails[0],
        locked = n && n.t - n.warn >= -NAIL.lock;
      if (locked && !at) at = n.x;
      w.step(1 / 60, locked ? way : {}, 192);
      if (locked) expect(n.x).toBeCloseTo(at, 5);
    }
    expect(w.health).toBe(w.max);
  }
});
test('flesh bleeds fire downwards, bone stays dry', () => {
  const w = new Ascent('normal', { rest: 1 }),
    wound = { x: 0, y: 300, t: POUR.after + 0.5, dry: false, id: 0 };
  const p = w.rules.pour(wound)!;
  expect(p[1]).toBe(300);
  expect(p[0]).toBeCloseTo(300 - POUR.speed * 0.5);
  expect(w.rules.pour({ ...wound, dry: true })).toBeNull();
  expect(w.rules.pour({ ...wound, t: 9 })).toBeNull();
});
test('he catches hold again after a leap, and dying never shows the film again', () => {
  const w = new Ascent('normal');
  go(w, 1);
  go(w, 0.1, { jump: true });
  expect(w.hero.on).toBeNull();
  go(w, 1.5);
  expect(w.hero.on).toBe('wall');
  const v = new Ascent('normal', { film: true });
  go(v, 5);
  expect(v.scene).toBe('climb');
  v.health = 1;
  (v as any).lose('test');
  go(v, 2);
  expect(v.scene).toBe('climb');
  expect(v.health).toBe(v.max);
  expect(v.hero.y).toBeLessThan(TOP);
});

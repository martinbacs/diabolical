import { lessons } from './saint.shared';
import { LEVELS, type Level } from '../game/combat';
(Object.keys(LEVELS) as Level[]).forEach(lessons);
import { expect, it } from 'vitest';
import { Hero, type Keys } from '../game/player/Hero';
import { begin, step, BEAT, LUNGS, type Fight } from '../game/bosses/SaintFight';
import { target } from './bot';
const DT = 1 / 60,
  hero = (x: number) => {
    const h = new Hero();
    h.x = x;
    h.bounds = [-176, 176];
    return h;
  };
/** Plays one pattern of the second phase again and again. */
const play = (
  level: Level,
  bar: number,
  twist: boolean,
  x: number,
  seconds: number,
  keys: (s: Fight, h: Hero) => Keys,
  ready: (s: Fight) => void = () => {},
) => {
  const s = begin(level, 1, null, bar),
    h = hero(x);
  s.wait = 0.5;
  if (twist) s.step = 9;
  ready(s);
  let hurt = 0;
  const what: string[] = [],
    t = { ...target(h, () => {}) };
  Object.defineProperties(t, Object.getOwnPropertyDescriptors(target(h, () => {})));
  t.blow = (_x, w) => {
    if (h.immune) return false;
    hurt++;
    what.push(w!);
    return false;
  };
  for (let i = 0; i < seconds * 60; i++) {
    h.update(DT, keys(s, h), 192, s.t);
    step(s, t, DT);
  }
  return { s, h, hurt, what };
};
it('the hole in the skulls is on the floor or as high as he jumps, and following it is enough', () => {
  for (const l of ['normal', 'hard', 'nightmare'] as Level[])
    for (const x of [-120, 0, 120]) {
      let seen = new Set<string>();
      const { what } = play(l, 1, l === 'nightmare', x, 9 * BEAT, (s, h) => {
        const a = s.attacks.find(a => a.kind === 'litany'),
          r = a?.rings;
        if (!r) return {};
        r.forEach(q => seen.add(q.high ? 'high' : 'low'));
        const comes = (q: (typeof r)[0]) => q.at + Math.hypot(q.x, 56) / 88,
          now = r.find(q => a.t < comes(q) + 0.2) ?? r.at(-1)!,
          go = { left: h.x > now.x + 5, right: h.x < now.x - 5 };
        return now.high ? { ...go, jump: a.t > comes(now) - 0.4 } : go;
      });
      expect(seen.size).toBe(2);
      expect([l, x, what.filter(w => w === 'Ring of fire')]).toEqual([l, x, []]);
    }
});
it('a hand that falls on a lung crushes it, it cannot carry him over the next Tide, and the breath after that fills it again', () => {
  const s = begin('normal', 0, 'hand'),
    h = hero(LUNGS[0]),
    t = target(h, () => {});
  s.wait = 0;
  for (let i = 0; i < 180; i++) {
    h.update(DT, {}, 192, s.t);
    step(s, t, DT);
  }
  expect(s.flat[0]).toBeGreaterThan(0);
  expect(s.flat[1]).toBe(-1);
  const wait = (lung: number, crushed: number[]) =>
    play(
      'normal',
      2,
      false,
      LUNGS[lung],
      9 * BEAT,
      () => ({}),
      s =>
        crushed.forEach(i => {
          s.flat[i] = 0;
        }),
    );
  expect(wait(0, []).hurt).toBe(0);
  expect(wait(0, [0]).hurt).toBeGreaterThan(0);
  expect(wait(1, [0]).hurt).toBe(0);
  expect(wait(0, [0]).s.flat).toEqual([-1, -1]);
});
it('crushing the second lung fills the first again: one of them always carries him over the wall of ash', () => {
  const s = begin('normal', 0, 'hand'),
    h = hero(LUNGS[1]),
    t = target(h, () => {});
  s.wait = 0;
  s.flat = [0.5, -1];
  for (let i = 0; i < 180 && s.flat[1] < 0; i++) {
    h.update(DT, {}, 192, s.t);
    step(s, t, DT);
  }
  expect(s.flat[1]).toBeGreaterThanOrEqual(0);
  expect(s.flat[0]).toBe(-1);
});
it('his slams shake burning pieces from the roof: whoever only jumps the fire on the floor is struck from above, and he sees each of them fall for most of a second', () => {
  for (const level of ['normal', 'hard', 'nightmare'] as Level[])
    for (const x of [-120, 0, 120]) {
      let most = 0;
      const { what } = play(
        level,
        0,
        level === 'nightmare',
        x,
        9 * BEAT,
        (s, h) => ({ jump: s.waves.some(w => Math.abs(w.x - h.x) < 34) }),
        s => (s.solo = 0),
      );
      const s = begin(level, 1, null, 0),
        t = { ...target(hero(x), () => {}), x, box: [x, 900, 5, 11] as [number, number, number, number] };
      for (let i = 0; i < 300; i++) {
        step(s, { ...t, y: 900, shots: [], blow: () => false }, DT);
        for (const q of s.drops) most = Math.max(most, q.t);
      }
      expect([level, x, what.includes('Burning rubble')]).toEqual([level, x, true]);
      expect(most).toBeGreaterThan(0.75);
    }
});

import { lessons } from './saint.shared';
import { LEVELS, type Level } from '../game/combat';
(Object.keys(LEVELS) as Level[]).forEach(lessons);
import { expect, it } from 'vitest';
import { Hero, type Keys } from '../game/player/Hero';
import { begin, step, BEAT, LUNGS, RINGS, STRAP, type Fight } from '../game/bosses/SaintFight';
import { target } from './bot';
const DT = 1 / 60,
  hero = (x: number) => {
    const h = new Hero();
    h.x = x;
    h.bounds = [-176, 176];
    h.hooks = RINGS;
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
/** Up in the nearer ring: under it, throw, wind up. */
const up = (h: Hero): Keys => {
  const q = [...RINGS].sort((a, b) => Math.abs(a.x - h.x) - Math.abs(b.x - h.x))[0];
  return h.on === 'rope'
    ? { up: true }
    : Math.abs(q.x - h.x) > 70
      ? { left: q.x < h.x, right: q.x > h.x }
      : { claw: !h.claw, up: true, aim: [q.x - h.x, q.y - h.y - 24] };
};
it('the hole in the skulls is on the floor and up at an iron ring, and following it with the claw is enough', () => {
  for (const l of ['normal', 'hard', 'nightmare'] as Level[])
    for (const x of [-120, 0, 120]) {
      let seen = new Set<string>();
      const { what } = play(l, 1, l === 'nightmare', x, 9 * BEAT, (s, h) => {
        const a = s.attacks.find(a => a.kind === 'litany'),
          r = a?.rings;
        if (!r) return h.on === 'rope' ? { up: true } : {};
        r.forEach(q => seen.add(q.ring === undefined ? 'low' : 'high'));
        const passes = (q: (typeof r)[0]) => q.at + (q.ring === undefined ? Math.hypot(q.x, 56) : 110) / 88 + 0.2,
          now = r.find(q => a.t < passes(q)) ?? r.at(-1)!;
        if (now.ring !== undefined) return up(h);
        return h.on === 'rope' ? { jump: true } : { left: h.x > now.x + 5, right: h.x < now.x - 5 };
      });
      expect(seen.size).toBe(2);
      expect([l, x, what.filter(w => w === 'Ring of fire')]).toEqual([l, x, []]);
    }
});
it('a strap tears under whoever stays in it, and knits again', () => {
  const s = begin('normal', 0, null, 0),
    h = hero(-60),
    t = target(h, () => {});
  s.wait = 99;
  let on = 0,
    i = 0;
  for (; i < 600 && !s.torn[0]; i++) {
    h.update(DT, up(h), 192, s.t);
    step(s, t, DT);
    if (h.on === 'rope') on++;
  }
  expect(on * DT).toBeCloseTo(STRAP.hold, 0);
  h.update(DT, {}, 192, s.t);
  h.update(DT, {}, 192, s.t);
  expect(h.on).toBe(null);
  for (i = 0; i < 600 && s.torn[0]; i++) {
    h.update(DT, {}, 192, s.t);
    step(s, t, DT);
  }
  expect(i * DT).toBeCloseTo(STRAP.knit, 0);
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
it('with both lungs crushed, an iron ring is still a way over the wall of ash', () => {
  for (const l of ['normal', 'hard', 'nightmare'] as Level[])
    for (const x of [-150, 0, 150]) {
      let n = 0;
      const { what } = play(
        l,
        2,
        false,
        x,
        8 * BEAT,
        (s, h) => {
          const a = s.attacks.find(a => a.kind === 'tide');
          return a && a.t > 0.5 ? (n++, up(h)) : {};
        },
        s => {
          s.flat = [0, 0];
        },
      );
      expect(n).toBeGreaterThan(0);
      expect([l, x, what]).toEqual([l, x, []]);
    }
});

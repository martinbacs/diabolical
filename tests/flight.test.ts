// The flight: it can be flown without a scratch, not without the button, and the button keeps its promises.
import { expect, it } from 'vitest';
import { BIKE, LEGS, TIP, begin, own, put, step, type Flight } from '../game/flight/Flight';
import { fly } from './flyer';
const DT = 1 / 60,
  go = (f: Flight, s: number, k = {}) => {
    for (let i = 0; i < Math.round(s * 60); i++) step(f, k, DT);
    return f;
  },
  calm = (leg = 1) => {
    const f = begin('normal', leg);
    f.cues = [];
    f.blows = [];
    return f;
  };
for (const leg of [0, 1, 2]) {
  it(`${LEGS[leg].name}: a quick player gets through nearly unhurt`, () => {
    const least = Math.min(...[1, 2].map(s => fly(leg, s, { every: 3 }).hits.length));
    expect(least).toBeLessThanOrEqual(1);
  }, 60000);
  it(`${LEGS[leg].name}: nobody gets through without crushing himself`, () => {
    expect(fly(leg, 1, { crush: false }).hits.length).toBeGreaterThanOrEqual(3);
  }, 30000);
}
it('goes where he is told, whole or crushed, whichever way the shaft lies, and never sinks', () => {
  for (const leg of [0, 1, 2])
    for (const jump of [false, true]) {
      for (const [key, x, y] of [
        ['up', 0, 1],
        ['down', 0, -1],
        ['left', -1, 0],
        ['right', 1, 0],
      ] as const) {
        const f = calm(leg);
        f.x = f.y = 0;
        go(f, 0.25, { jump, [key]: true });
        expect(f.x * x + f.y * y).toBeGreaterThan(20);
        expect(Math.abs(f.x * y) + Math.abs(f.y * x)).toBeLessThan(0.01);
      }
      const f = calm(leg),
        { x, y } = f;
      go(f, 1, { jump });
      go(f, 0.5);
      expect([f.x, f.y]).toEqual([x, y]);
    }
});
it('being tiny takes his breath: it runs out, and comes back when he lets go', () => {
  const f = calm();
  go(f, 2, { jump: true });
  expect(f.size).toBeCloseTo(BIKE.tiny);
  go(f, 1, { jump: true });
  expect(f.spent).toBe(true);
  expect(f.size).toBe(1);
  go(f, 3, { jump: true });
  expect(f.size).toBe(1);
  go(f, 0.1);
  go(f, 0.2, { jump: true });
  expect(f.size).toBeCloseTo(BIKE.tiny);
});
it('what comes near while he is crushed is caught, and flies where he aims when he lets go', () => {
  const f = calm();
  f.ward = 0;
  f.shots.push({ x: f.x + 60, y: f.y - 12, vx: -100, vy: 0, t: 0, heavy: false, seed: 0.5 });
  go(f, 0.45, { jump: true, aim: [0, 9] });
  expect(f.caught.length).toBe(1);
  expect(f.hit).toBe(null);
  step(f, { aim: [0, 9] }, DT);
  expect(f.caught.length).toBe(0);
  expect(f.bolts.some(b => b.star && b.vy > 400)).toBe(true);
});
it('the same shot hits him when he is whole', () => {
  const f = calm();
  f.ward = 0;
  f.shots.push({ x: f.x + 60, y: f.y, vx: -100, vy: 0, t: 0, heavy: false, seed: 0.5 });
  let hit = false;
  for (let i = 0; i < 60; i++) {
    step(f, {}, DT);
    hit ||= !!f.hit;
  }
  expect(hit).toBe(true);
});
it('the shaft tips once between two stretches, and nothing can hurt him then', () => {
  const f = calm(0);
  f.t = LEGS[0].lasts;
  step(f, {}, DT);
  expect(f.tip).not.toBe(null);
  f.ward = 0;
  f.shots.push({ x: f.x, y: f.y, vx: 0, vy: 0, t: 0, heavy: false, seed: 0 });
  let hits = 0;
  for (let i = 0; i < (TIP.groans + TIP.falls + TIP.settles) * 60 + 2; i++) {
    step(f, {}, DT);
    hits += +!!f.hit;
  }
  expect(hits).toBe(0);
  expect(f.leg).toBe(1);
  expect(f.way).toBe(LEGS[1].way);
});
it('shaft and screen turn into each other and back', () => {
  for (const way of [1.57, 0.4, -1.2]) {
    const [x, y] = put({ way }, 30, -12),
      [u, w] = own({ way }, x, y);
    expect(u).toBeCloseTo(30);
    expect(w).toBeCloseTo(-12);
  }
});
it('plays the same for the same seed', () => {
  const a = fly(1, 5, { every: 24 }),
    b = fly(1, 5, { every: 24 });
  expect([a.f.x, a.f.y, a.hits]).toEqual([b.f.x, b.f.y, b.hits]);
}, 30000);

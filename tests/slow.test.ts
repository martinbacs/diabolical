import { expect, it } from 'vitest';
import { LAIR, Swarm } from '../game/swarm/Swarm';
import { SLOW, dragged, pace, round } from '../game/swarm/slow';
import { CROSS } from '../game/swarm/Crossing';
import type { Keys } from '../game/player/Hero';
const DT = 1 / 60,
  lair = () => {
    const w = new Swarm('normal', 3, LAIR);
    w.blind = true;
    return w;
  },
  /** Until she begins. Returns how many steps time stood still, and what was heard. */
  come = (w: Swarm, keys: (t: number, slow: number) => Keys = () => ({})) => {
    let slow = 0,
      t = 0;
    const heard: string[] = [];
    for (; w.spider!.act === 'come' && t < 20; t += DT) {
      w.step(DT, keys(t, slow), 192);
      if (w.slowed) slow++;
      heard.push(...w.heard.splice(0).map(e => e.kind));
    }
    return { slow, t, heard };
  };
it('time stops and comes back, and the camera ends where it began', () => {
  expect(pace(-1)).toBe(1);
  expect(pace(0)).toBeCloseTo(1);
  expect(pace(SLOW.lasts / 2)).toBe(SLOW.rate);
  expect(pace(SLOW.lasts)).toBeCloseTo(1);
  expect(round(0).yaw).toBe(0);
  expect(round(1).yaw).toBeCloseTo(Math.PI * 2);
  for (const u of [0, 1]) expect(round(u).held).toBe(0);
});
it('the storm takes him to her wherever he is, without a leap', () => {
  for (const at of [
    [0, 104],
    [-400, 30],
    [20, -90],
    [3, 2],
  ]) {
    let [x, z] = at;
    for (let c = CROSS.tears; c < SLOW.from; c += DT) {
      const [a, b] = dragged(c, DT, x, z);
      expect(Math.hypot(a - x, b - z)).toBeLessThan(28);
      [x, z] = [a, b];
    }
    expect(Math.hypot(x, z - 104)).toBeLessThan(1);
  }
});
it('her coming holds its breath once, as long as it says, and nothing of the scene is lost', () => {
  const w = lair(),
    { slow, t, heard } = come(w, t => ({ left: true, strike: true, aim: [-60, 30], jump: t < 2 && t % 0.5 < 0.1 }));
  expect(slow * DT).toBeCloseTo(SLOW.lasts, 1);
  expect(t).toBeGreaterThan(CROSS.stands + SLOW.lasts - 0.6);
  expect(w.health).toBe(w.max);
  for (const k of ['spiderBurst', 'webStorm', 'webStill', 'webLock'])
    expect(heard.filter(h => h === k).length, k).toBe(1);
  expect(heard.indexOf('webStill')).toBeLessThan(heard.indexOf('webLock'));
});
it('a fresh jump or dash skips it, one that was held does not', () => {
  for (const key of ['jump', 'dash'] as const) {
    expect(come(lair(), (_, s) => ({ [key]: s > 90 })).slow * DT).toBeLessThan(1.7);
    expect(come(lair(), () => ({ [key]: true })).slow * DT).toBeCloseTo(SLOW.lasts, 1);
  }
});
it('there is none of it with reduced motion, nor after a death', () => {
  const calm = lair();
  calm.still = true;
  expect(come(calm).slow).toBe(0);
  const w = lair();
  come(w);
  w.health = 1;
  for (let t = 0; t < 60 && !w.deaths; t += DT) w.step(DT, {}, 192);
  expect(w.deaths).toBe(1);
  for (let t = 0; t < 1.8; t += DT) w.step(DT, {}, 192);
  expect(w.spider!.act).toBe('come');
  expect(come(w).slow).toBe(0);
});
it('every picture of it can be drawn', () => {
  const w = lair();
  for (let t = 0, n = 0; t < 12; t += DT) {
    w.step(DT, { aim: [40, 70], strike: true }, 192);
    if (!w.slowed || n++ % 12) continue;
    const f = w.frame({} as never, 192),
      [s] = f.sprites;
    expect(f.sprites).toHaveLength(1);
    expect(s.sheet!.frames[s.frame]).toBeDefined();
    for (const v of [s.x, s.y, s.scale, ...f.fabric!.pv]) expect(Number.isFinite(v)).toBe(true);
    expect(Math.abs(s.x)).toBeLessThan(150);
  }
});

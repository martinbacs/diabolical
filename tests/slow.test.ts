import { expect, it } from 'vitest';
import { LAIR, Swarm } from '../game/swarm/Swarm';
import { SLOW, pace, turned } from '../game/swarm/slow';
import { WEAPONS } from '../game/weapons';
import type { Keys } from '../game/player/Hero';
const DT = 1 / 60,
  /** Her last form with next to no life left, she at (x, z) from him, and he fires at her or past her. */
  nearly = (x: number, z: number, misses = false) => {
    const w = new Swarm('normal', 3, LAIR + 2);
    w.blind = true;
    w.cheats = { ...w.cheats, immune: true };
    for (let t = 0; t < 20 && !(w.spider?.solid && w.spider.act !== 'come' && w.spider.act !== 'change'); t += DT)
      w.step(DT, {}, 192);
    const s = w.spider!;
    s.hp = 0.01;
    s.x = w.x + x;
    s.z = w.z + z;
    const a = Math.atan2(z, x) + (misses ? Math.PI : 0),
      gun = WEAPONS.rifle;
    w.shots.length = 0;
    w.shots.push({
      gun,
      power: 1,
      t: 0,
      x: w.x,
      y: w.z,
      vx: Math.cos(a) * 500,
      vy: Math.sin(a) * 500,
      high: 24,
    } as never);
    return w;
  },
  /** Until time goes on. */
  run = (w: Swarm, keys: (t: number) => Keys = () => ({}), most = 1.2, see = () => {}) => {
    let slow = 0;
    const heard: string[] = [];
    for (let t = 0; t < most + slow * DT; t += DT) {
      w.step(DT, keys(slow * DT), 192);
      if (w.slowed) {
        slow++;
        see();
      }
      heard.push(...w.heard.splice(0).map(e => e.kind));
    }
    return { slow: slow * DT, heard };
  },
  ROUNDABOUT = [0, 1, 2, 3, 4, 5, 6, 7].flatMap(i =>
    [30, 110, 190].map(d => [Math.cos((i * Math.PI) / 4) * d, Math.sin((i * Math.PI) / 4) * d]),
  );
it('time stops and comes back, and the camera ends where it began', () => {
  expect(pace(-1)).toBe(1);
  expect(pace(0)).toBeCloseTo(1);
  expect(pace(SLOW.lasts / 2)).toBe(SLOW.rate);
  expect(pace(SLOW.lasts)).toBeCloseTo(1);
  expect(turned(0)).toBe(0);
  expect(turned(1)).toBeCloseTo(Math.PI * 2);
});
it('the blow that ends her is held from wherever it comes, once, and only then she dies', () => {
  for (const [x, z] of ROUNDABOUT) {
    const w = nearly(x, z),
      health = w.health;
    let early = false,
      n = 0;
    const { slow, heard } = run(w, undefined, 1.2, () => {
      if (w.spider!.won) early = true;
      if (n++ % 9) return;
      const f = w.frame({} as never, 192),
        [s] = f.sprites;
      expect(f.sprites).toHaveLength(1);
      expect(s.sheet!.frames[s.frame]).toBeDefined();
      for (const v of [s.x, s.y, s.scale, ...f.fabric!.pv]) expect(Number.isFinite(v)).toBe(true);
      expect(Math.abs(s.x), `${x} ${z}`).toBeLessThan(170);
    });
    expect(slow, `${x} ${z}`).toBeCloseTo(SLOW.lasts, 1);
    expect(early).toBe(false);
    expect(w.spider!.won).toBe(true);
    expect(w.health).toBe(health);
    for (const k of ['webStill', 'spiderDie']) expect(heard.filter(h => h === k).length, k).toBe(1);
  }
}, 30000);
it('a shot that misses stops nothing', () => {
  const w = nearly(110, 0, true);
  expect(run(w).slow).toBe(0);
  expect(w.spider!.won).toBe(false);
});
it('a fresh jump or dash skips it, one that was held does not, and she dies either way', () => {
  for (const key of ['jump', 'dash'] as const) {
    const w = nearly(80, -60);
    expect(run(w, t => ({ [key]: t > 2 })).slow).toBeLessThan(2.2);
    expect(w.spider!.won).toBe(true);
    expect(run(nearly(80, -60), () => ({ [key]: true })).slow).toBeCloseTo(SLOW.lasts, 1);
  }
});
it('there is none of it with reduced motion, and none in her arrival', () => {
  const calm = nearly(90, 40);
  calm.still = true;
  expect(run(calm).slow).toBe(0);
  expect(calm.spider!.won).toBe(true);
  const w = new Swarm('normal', 3, LAIR);
  for (let t = 0; t < 12 && w.spider?.act !== 'watch'; t += DT) {
    w.step(DT, {}, 192);
    expect(w.slowed).toBe(false);
  }
  expect(w.spider!.act).toBe('watch');
});

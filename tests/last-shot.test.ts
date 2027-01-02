// The last shot: time stands still at the killing hit, then everything goes on, and the rules never notice.
import { expect, it } from 'vitest';
import { Run } from '../game/Run';
import { STILL, WAKE } from '../game/bosses/LastShot';
import { HOLD } from '../game/skip';
import { DEFAULTS } from '../engine/renderer/settings';
const DT = 1 / 60,
  look = { ...DEFAULTS };
/** Plays until the shot that ends him has landed. */
const kill = (set: (r: Run) => void = () => {}, x = -60) => {
  const r = new Run('normal', { saint: true, phase: 2 });
  set(r);
  const heard: string[] = [];
  r.hero.x = x;
  r.fight!.hp = 1;
  for (let i = 0; i < 600 && !r.last && r.scene !== 'won'; i++) {
    r.health = 3;
    r.step(DT, { strike: true, aim: [-r.hero.x, 67 - r.hero.y - 24] }, 192);
    heard.push(...r.heard.splice(0).map(e => e.kind));
  }
  return { r, heard };
};
const go = (r: Run, seconds: number, keys = {}) => {
  const heard: string[] = [];
  for (let i = 0; i < Math.round(seconds / DT); i++) {
    r.step(DT, keys, 192);
    heard.push(...r.heard.splice(0).map(e => e.kind));
  }
  return heard;
};
it('stops time at the killing hit, and he dies when it goes on', () => {
  const { r, heard } = kill(),
    t = r.time,
    s = r.seconds;
  expect(r.last).toBeTruthy();
  expect(heard).not.toContain('bossDie');
  expect(r.boss!.share).toBe(0);
  const first = go(r, STILL - 0.1, { strike: true });
  expect(r.time).toBe(t);
  expect(r.seconds).toBe(s);
  expect(r.frame(look, 192).orbit).toBeTruthy();
  expect(first).toContain('lost');
  expect(first).not.toContain('bossDie');
  expect(go(r, 0.2).filter(k => k === 'bossDie')).toHaveLength(1);
  expect(r.fight!.won).toBe(true);
  go(r, WAKE);
  expect(r.last).toBeNull();
  expect(r.scene).toBe('won');
  expect(r.frame(look, 192).orbit).toBeUndefined();
  go(r, 9);
  expect(r.finished).toBe(true);
});
it('is skipped by holding jump, but not by jumping, nor by what was held from before', () => {
  const { r } = kill();
  go(r, HOLD + 0.5, { jump: true });
  expect(r.last!.still).toBe(true);
  go(r, 0.1);
  go(r, HOLD + 0.1, { jump: true });
  expect(r.fight!.won).toBe(true);
  const { r: q } = kill();
  go(q, 0.2);
  for (let i = 0; i < 4; i++) {
    go(q, 0.4, { jump: true });
    go(q, 0.1);
  }
  expect(q.last!.still).toBe(true);
});
it('stays away when the player asked for less motion', () => {
  const { r, heard } = kill(r => {
    r.still = true;
  });
  expect(r.last).toBeNull();
  expect(heard).toContain('bossDie');
  expect(r.fight!.won).toBe(true);
});
it('keeps the hero and the light in the picture, wherever he stood', () => {
  for (const x of [-170, -90, -30, 40, 110, 170]) {
    const { r } = kill(undefined, x);
    expect(r.last, String(x)).toBeTruthy();
    const hero = r.hero.x;
    for (let u = 0; u < STILL - 0.2; u += 0.1) {
      go(r, 0.1);
      const f = r.frame(look, 192),
        o = f.orbit;
      if (!o) continue;
      const half = 192 / o.zoom,
        light = f.lights[0].at;
      expect(Math.abs(light[0] - o.at[0]), `light at ${u}, hero ${hero}`).toBeLessThan(half + 60);
      if (u < 2.2) expect(Math.abs(f.focus[0] - o.at[0]), `hero ${hero} at ${u}`).toBeLessThan(half + 12);
    }
  }
});

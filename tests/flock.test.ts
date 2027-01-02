// The bats over the fires and the hand that chases: who dawdles or dreams is hit, and whoever reacts like a person, a third of a second late, gets through without a scratch.
import { expect, it } from 'vitest';
import { Colossus } from '../game/colossus/Colossus';
import { FIRES, blazeAt } from '../game/colossus/Climb';
import { WOUNDS } from '../game/colossus/shape';
import { heart } from '../game/enemies/Brood';
import { isBat } from '../game/colossus/vermin/Flock';
import type { Keys } from '../game/player/Hero';
import type { Level } from '../game/combat';
import { solve } from './chased';
const DT = 1 / 60;
/** Runs right, jumps the wounds, waits for a fire that is up, and sprints when the hand is close. He minds nothing that flies. */
function runs(w: Colossus): Keys {
  const h = w.hero,
    c = w.climb,
    pit = WOUNDS.find(([a, b]) => b > h.x && a - h.x < (h.vx > 120 ? 12 : 9)),
    wide = WOUNDS.some(([a, b]) => b - a > 90 && h.x > a - 90 && h.x < b),
    chased = c.rake !== null,
    f = h.grounded && FIRES.find(f => f.b > h.x && f.a - h.x < 24);
  if (f && !(f.shy && chased) && ![0.1, 0.3, 0.5, 0.7, 0.8].every(u => blazeAt(f, c.tide + u) < -0.2)) {
    const d = f.a - h.x;
    return { right: d > 9 && h.vx < 30, left: d < 3 || h.vx > 45 };
  }
  return { right: true, sprint: wide || (chased && h.x - c.rake! < 70), jump: h.grounded ? !!pit : h.vy > 0 };
}
/** Shoots at the nearest, and not very well. */
function shoots(w: Colossus, i: number): Keys {
  const h = w.hero,
    o = w.foes
      .map(heart)
      .filter(o => o?.[3] && Math.abs(o[0] - h.x) < 180)
      .sort((a, b) => Math.abs(a![0] - h.x) - Math.abs(b![0] - h.x))[0],
    e = 12 * Math.sin(i * 0.13);
  return o ? { strike: true, aim: [o[0] - h.x + e, o[1] - h.y - 24 + e] } : {};
}
const hits = (level: Level, checkpoint: number, wait: number, keys: (w: Colossus, i: number) => Keys, to: number) => {
  const w = new Colossus(level, { checkpoint }),
    out: string[] = [];
  let bats = 0,
    near = 1e9;
  w.cheats = { ...w.cheats, immune: true, struck: (s: string) => void out.push(s) };
  for (let i = 0; i < wait; i++) w.step(DT, {}, 192);
  for (let i = 0; i < 60 * 40 && w.hero.x < to && !w.ascent; i++) {
    w.step(DT, keys(w, i), 192);
    bats = Math.max(bats, w.foes.filter(f => isBat(f.kind)).length);
    if (w.climb.rake !== null) near = Math.min(near, w.hero.x - w.climb.rake);
  }
  return { out, bats, near };
};
it('bats come out of the fires, more and more, and who minds nothing that flies is hit', () => {
  let hurt = 0;
  for (let n = 0; n < 8; n++) {
    const r = hits('normal', 1, n * 17, runs, 1180);
    hurt += r.out.length;
    expect(r.bats).toBeGreaterThan(6);
  }
  expect(hurt).toBeGreaterThan(3);
});
it('nobody can stand still between the fires', () => {
  for (const x of [780, 915, 1043])
    expect(hits('normal', 1, 0, w => (w.hero.x < x ? runs(w) : {}), 1180).out, `at ${x}`).toContain('Spat fire');
}, 60000);
it('the bats are gone when the claw comes', () => {
  const w = new Colossus('normal', { checkpoint: 1 });
  w.cheats = { ...w.cheats, immune: true };
  for (let i = 0; i < 60 * 40 && !w.climb.slap; i++)
    w.step(DT, w.hero.x < 1300 ? { ...runs(w), ...shoots(w, i) } : shoots(w, i), 192);
  expect(w.climb.slap).not.toBe(null);
  expect(w.foes.some(f => isBat(f.kind))).toBe(false);
});
it('the hand is right behind whoever only runs', () => {
  for (const level of ['normal', 'hard', 'nightmare'] as Level[]) {
    const r = hits(level, 3, 0, w => ({ ...runs(w), sprint: w.hero.x > 2800 || runs(w).sprint }), 2700);
    expect(r.near, level).toBeLessThan(75);
  }
});
for (const level of ['normal', 'hard', 'nightmare'] as Level[])
  it(`${level}: both can be played without a scratch by someone who reacts a third of a second late`, () => {
    for (const [checkpoint, to] of [
      [1, 1180],
      [3, 1e9],
    ]) {
      const r = solve(
        level,
        checkpoint,
        (w, i) => ({ ...runs(w), ...shoots(w, i) }),
        w => !!w.ascent || w.hero.x > to,
      );
      expect(r.ok, `from ${checkpoint}: ${r.hit}; ${r.told.join('; ')}`).toBe(true);
    }
  }, 120000);

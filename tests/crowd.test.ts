// The road keeps him busy, and nothing comes out on top of him.
import { expect, it } from 'vitest';
import { Run } from '../game/Run';
import { bot } from './bot';
import { hatch, type Foe } from '../game/enemies/Brood';
import { AMBUSHES, CHASE, CROWD, FURNACE, SPAWNS, floorAt } from '../game/zone/level';
const DT = 1 / 60;
it('after the opening he is never long without something to shoot, and nothing appears close to him', () => {
  const r = new Run('normal');
  r.cheats = { ...r.cheats, immune: true };
  let quiet = 0,
    longest = 0,
    most = 0,
    seen = new Set<number>();
  for (let i = 0; i < 60 * 300 && r.scene === 'road'; i++) {
    r.step(DT, bot(r, i), 192);
    const x = r.hero.x,
      born = r.foes.filter(f => !seen.has(f.id));
    for (const f of born)
      if (!f.depth && f.tied === undefined && f.mode !== 'leap')
        expect(Math.hypot(f.x - x, f.y - r.hero.y), `${f.kind} ${f.x}`).toBeGreaterThan(110);
    seen = new Set([...seen, ...r.foes.map(f => f.id)]);
    if (r.locked) most = Math.max(most, r.foes.length);
    // The opening teaches, on the bridge the hand is enough, and at the furnace he waits for its fire, for as long as it happens to burn.
    const busy =
      x < 318 ||
      (x > 2158 && x < CHASE.at.at(-1)!) ||
      (x > FURNACE.a - 60 && x < FURNACE.b) ||
      r.foes.some(f => Math.abs(f.x - x) < 230);
    quiet = busy ? 0 : quiet + DT;
    longest = Math.max(longest, quiet);
  }
  expect(r.scene).not.toBe('road');
  expect(longest).toBeLessThan(2);
  expect(most).toBeGreaterThan(4);
});
it('the ambush climbs: the first wave is the smallest and the last the largest', () => {
  for (const a of AMBUSHES) {
    const n = a.waves.filter(w => !w.some(s => s.kind === 'matron')).map(w => w.length);
    expect(n).toEqual([...n].sort((p, q) => p - q));
    expect(n.at(-1)!).toBeGreaterThan(n[0] * 2);
    expect(a.left.length).toBe(a.waves.length);
    expect(Math.max(...a.left)).toBeLessThan(CROWD);
  }
});
it('what leaps out of a pit starts under the road and lands where it was sent', () => {
  const out = SPAWNS.filter(s => s.out !== undefined);
  expect(out.length).toBeGreaterThan(0);
  for (const s of out) {
    expect(floorAt(s.out!, 0)).toBe(-Infinity);
    const r = new Run('normal', { checkpoint: s.x < 1000 ? 1 : 4 });
    r.cheats = { ...r.cheats, immune: true };
    Object.assign(r, { coming: [], fought: 1 });
    r.hero.x = s.x + Math.sign(s.out! - s.x) * 180;
    const f = hatch(900, s, r.hero.x);
    (r.foes as Foe[]).push(f);
    for (let i = 0; i < 90 && !f.ground; i++) {
      r.hero.y = 60;
      r.step(DT, {}, 192);
    }
    expect([f.ground, f.y, Math.abs(f.x - s.x) < 8]).toEqual([true, 0, true]);
  }
});

it('a moth that hovers stays up in reach of his gun and spits three times before it dives: whoever stands still is hit, whoever runs in under the ember once it flies is not', () => {
  for (const level of ['normal', 'hard', 'nightmare'] as const)
    for (const move of [false, true]) {
      const r = new Run(level, { checkpoint: 3 }),
        what: string[] = [];
      r.cheats = { ...r.cheats, struck: w => what.push(w) };
      Object.assign(r, { coming: [], rain: 1e9, health: 99, fought: 1 });
      r.hero.x = r.cam = 1800;
      r.hero.y = 0;
      r.hero.grounded = true;
      const f = hatch(900, { kind: 'moth', x: 1950, hover: true }, 1800);
      (r.foes as Foe[]).push(f);
      let spat = 0,
        left = f.spits!;
      for (let i = 0; i < 900 && f.mode !== 'dive' && f.mode !== 'drift' && f.mode !== 'lock'; i++) {
        r.step(DT, move ? (r.bolts[0] ? (r.bolts[0].vx < 0 ? { right: true } : { left: true }) : {}) : {}, 192);
        if (f.spits! < left) spat++;
        left = f.spits!;
        if (i > 90) {
          expect(f.y).toBeGreaterThan(85);
          expect(f.y).toBeLessThan(160);
          expect(Math.abs(f.x - r.hero.x)).toBeLessThan(190);
        }
      }
      for (let i = 0; i < 30; i++)
        r.step(DT, move && r.bolts[0] ? (r.bolts[0].vx < 0 ? { right: true } : { left: true }) : {}, 192);
      expect(spat).toBe(3);
      expect([level, move, what.includes('Spat ember')]).toEqual([level, move, !move]);
    }
});

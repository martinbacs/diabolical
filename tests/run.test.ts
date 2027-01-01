import { expect, it } from 'vitest';
import { bot } from './bot';
import type { Keys } from '../game/player/Hero';
import { heart } from '../game/enemies/Brood';
import { Run } from '../game/Run';
import { floorAt, SEGMENTS, SLABS, SPAWNS, GATE, LUNGS, RINGS, CHECKPOINTS } from '../game/zone/level';
import { HALF } from '../game/zone/lungs';
const DT = 1 / 60;
it('gives the same run for the same input', () => {
  const go = () => {
    const r = new Run('hard');
    for (let i = 0; i < 3000; i++) {
      r.step(DT, bot(r, i), 192);
      if (i % 7 === 0) r.frame({ animFps: 15 }, 192);
    }
    return JSON.stringify([r.hero.x, r.hero.y, r.health, r.foes, r.bolts]);
  };
  expect(go()).toBe(go());
});
it('can be finished, from the first step to the empty Saint', () => {
  const r = new Run('normal'),
    seen = new Set<string>();
  let i = 0,
    gate = 0,
    hits = 0;
  const where: string[] = [];
  const died: string[] = [];
  for (; i < 60 * 900 && r.scene !== 'won'; i++) {
    const d = r.deaths;
    r.step(DT, bot(r, i), 192);
    r.heard.forEach(e => {
      seen.add(e.kind);
      if (e.kind === 'hurt') {
        hits++;
        where.push(`${r.scene} ${Math.round(e.x)}`);
      }
    });
    r.heard.length = 0;
    if (r.deaths > d) died.push(`${r.scene} ${Math.round(r.hero.x)}`);
    if (!gate && r.fight) gate = i / 60;
  }
  console.log(
    'bot reached the Saint after',
    gate,
    's, finished after',
    i / 60,
    's, deaths',
    died.join(', '),
    'hurt',
    where.join(', '),
    [...seen].sort().join(' '),
  );
  expect(r.scene).toBe('won');
}, 60000);
it('has no pit wider than a jump without a slab, and nothing standing over a pit', () => {
  for (let i = 1; i < SEGMENTS.length; i++) {
    if (RINGS.some(q => q.x > SEGMENTS[i - 1][1] && q.x < SEGMENTS[i][0])) continue;
    /* for the claw */ const edges = [
      SEGMENTS[i - 1][1],
      ...[...SLABS.map(s => [s.x - 35, s.x + 35]), ...LUNGS.map(l => [l.x - HALF, l.x + HALF])]
        .filter(([a, b]) => a > SEGMENTS[i - 1][1] - 40 && b < SEGMENTS[i][0] + 40)
        .sort((a, b) => a[0] - b[0])
        .flat(),
      SEGMENTS[i][0],
    ];
    for (let j = 0; j < edges.length; j += 2)
      expect(edges[j + 1] - edges[j]).toBeLessThan(
        i === 3 ? 101 : 75,
      ); /* one asks for a sprint, where falling costs nothing */
  }
  for (const s of SPAWNS) if (s.kind === 'throat') expect(floorAt(s.x, (s.y ?? 0) + 6)).toBeGreaterThan(-9);
  expect(GATE).toBeGreaterThan(SPAWNS.at(-1)!.x);
});
it('falling costs one hit and puts him back on the road', () => {
  const r = new Run('normal', { checkpoint: 1 });
  r.hero.x = 570;
  r.hero.y = -5;
  r.hero.grounded = false;
  const was = r.health;
  for (let i = 0; i < 90; i++) r.step(DT, {}, 192);
  expect(r.health).toBe(was - 1);
  expect(r.hero.y).toBeGreaterThanOrEqual(0);
});
// The opening, played by someone who learns one thing at a time: he runs, jumps where the road ends, stops to shoot what is in the way, waits for the flame, sprints at the wide pit.
const learn = (level: 'normal' | 'hard' | 'nightmare', wait: number, how = (_r: Run, k: Keys) => k) => {
  const r = new Run(level),
    hurts: number[] = [];
  let i = 0,
    flung = false;
  for (; i < wait; i++) r.step(DT, {}, 192);
  for (; i < 60 * 90 && r.hero.x < 330; i++) {
    const h = r.hero,
      k: Keys = { right: true },
      near = r.foes
        .filter(f => Math.abs(f.x - h.x) < 170 && heart(f))
        .sort((a, b) => Math.abs(a.x - h.x) - Math.abs(b.x - h.x))[0],
      wide = h.x > -108 && h.x < 85;
    if (near) {
      const o = heart(near)!;
      k.aim = [o[0] - h.x, o[1] - h.y - 24];
      k.strike = true;
      if (h.grounded) k.right = false;
    }
    if (h.grounded && h.x > -165 && h.x < -136 && r.vent(-120) > 0.9 && r.vent(-120) < 2.4) k.right = false;
    k.sprint = wide;
    k.jump = h.grounded ? floorAt(h.x + 8, h.y + 1, r.time) === -Infinity : h.vy > 0;
    if (h.x > 170 && h.x < 300 && !h.grounded) {
      if (h.vy > 300) flung = true;
      k.right = flung || h.x < 234;
      k.left = !flung && h.x > 240;
      k.jump = true;
    } else flung = false; /* he waits on the lung until it throws him */
    r.step(DT, how(r, k), 192);
    for (const e of r.heard) if (e.kind === 'hurt') hurts.push(Math.round(e.x));
    r.heard.length = 0;
  }
  return { r, hurts, time: i / 60 };
};
it('the opening lets someone who plays it slowly through unhurt, on every level and from every moment', () => {
  for (const l of ['normal', 'hard', 'nightmare'] as const)
    for (let w = 0; w < 170; w += 13) {
      const { r, hurts, time } = learn(l, w);
      if (!w) console.log('opening', l, time);
      expect([l, w, hurts, r.hero.x >= 330]).toEqual([l, w, [], true]);
    }
});
it('the first two creatures move and throw: whoever stands still before them is hit, and a plain jump is too short for the wide pit', () => {
  const r = new Run('normal');
  r.hero.x = -530;
  const what = new Set<string>();
  r.cheats = {
    ...r.cheats,
    struck: w => {
      what.add(w);
    },
  };
  const from: number[] = [];
  for (let i = 0; i < 400; i++) {
    r.step(DT, {}, 192);
    from.push(r.foes[0]?.x ?? 0);
  }
  expect([...what]).toContain('Thrown coal');
  expect(new Set(from.map(Math.round)).size).toBeGreaterThan(20);
  const b = learn('normal', 0, (_r, k) => ({ ...k, sprint: false })).r;
  expect(b.hero.x).toBeLessThan(80);
});
it('the first pits only give him back', () => {
  const r = new Run('normal');
  r.hero.x = -782;
  r.hero.y = -5;
  r.hero.grounded = false;
  for (let i = 0; i < 90; i++) r.step(DT, {}, 192);
  expect(r.health).toBe(r.max);
  expect(r.hero.y).toBeGreaterThanOrEqual(0);
});
it('every platform on the road can be dropped through on down and dash, at any moment of its breathing, and the road itself never', () => {
  const drop = (x: number, y: number, wait: number) => {
    const r = new Run('normal', { checkpoint: Math.max(0, CHECKPOINTS.filter(c => c <= x).length - 1) }),
      h = r.hero;
    r.cheats = { ...r.cheats, immune: true };
    h.x = x;
    h.y = y;
    h.grounded = y === 0;
    h.vy = 0;
    for (let i = 0; i < 20 + wait; i++) r.step(DT, {}, 192);
    const from = h.y;
    expect([x, wait, h.grounded, h.on, h.state, r.scene, Math.round(h.x), Math.round(h.y)]).toEqual([
      x,
      wait,
      true,
      null,
      'free',
      'road',
      x,
      Math.round(h.y),
    ]);
    let low = from,
      slid = false;
    for (let i = 0; i < 30; i++) {
      r.step(DT, { down: true, dash: i < 4 }, 192);
      low = Math.min(low, h.y);
      slid ||= h.state === 'slide' || h.state === 'dash';
    }
    return { from, low, slid };
  };
  for (const s of SLABS)
    for (const wait of [0, 70, 150, 240]) {
      const d = drop(s.x, s.y + 6, wait);
      expect(d.from).toBeGreaterThan(30);
      expect(d.low).toBeLessThan(5);
      expect(d.slid).toBe(false);
    }
  for (const [a, b] of SEGMENTS)
    for (let x = a + 8; x < Math.min(b, 1500); x += 90) {
      if (LUNGS.some(l => Math.abs(l.x - x) < 60) || SLABS.some(s => Math.abs(s.x - x) < 60)) continue;
      const h = new Run('normal').hero;
      h.x = x;
      h.y = 0;
      h.grounded = true;
      h.update(DT, { down: true }, 192, 0);
      h.update(DT, { down: true, dash: true }, 192, 0);
      expect([x, h.state, h.y]).toEqual([x, 'slide', 0]);
    }
});

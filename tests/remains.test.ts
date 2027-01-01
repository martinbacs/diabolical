// What is left of the slain: a few large pieces that fall, lie and are gone, and no rule notices them.
import { expect, it } from 'vitest';
import { Run } from '../game/Run';
import { Swarm } from '../game/swarm/Swarm';
import { REMAINS, chunk, drop } from '../game/Remains';
import { Carcasses, SEAMS, half } from '../game/enemies/carcass';
import { drawFoe, putter } from '../game/enemies/draw';
import { hatch } from '../game/enemies/Brood';
import { Limbs } from '../game/player/Limbs';
import type { Piece } from '../engine/renderer/Renderer';
import type { Kind } from '../game/zone/level';
const KINDS = ['husk', 'moth', 'throat', 'bearer', 'matron', 'cocoon'] as Kind[],
  flat = () => 0;
it('a piece falls, topples over, lies, and the floor takes it', () => {
  for (const tilt of [0, 0.7, Math.PI / 2, 2.6]) {
    const c = chunk({ x: 0, y: 30, vx: 60, vy: 120, spin: 5, tilt, long: 9, thick: 3 });
    let t = 0,
      low = 99;
    while (drop(c, 1 / 60, flat) && t < 9) {
      t += 1 / 60;
      if (c.still < 0) low = Math.min(low, c.y);
      if (c.still === 0) expect(c.t).toBeLessThan(REMAINS.longest + 0.1);
    }
    expect(low).toBeGreaterThan(2.9);
    expect(t).toBeGreaterThan(0.8);
    expect(t).toBeLessThan(2.6);
  }
});
it('over a pit it falls out of the picture', () => {
  const c = chunk({ x: 0, y: 10 });
  let n = 0;
  while (drop(c, 1 / 60, () => -Infinity)) expect(n++).toBeLessThan(120);
});
it('every creature of act 1 comes apart in two to six pieces of its own, all of them used', () => {
  for (const kind of KINDS) {
    const f = hatch(5, { kind, x: 100, y: kind === 'moth' ? 60 : 0 }, 0),
      whole: Piece[] = [],
      w = new Carcasses();
    f.depth = 0;
    drawFoe(f, 0, 0, 1, 'normal', putter(whole), new Limbs());
    w.add(f, 40, 1, 'normal');
    expect(w.bits.length, kind).toBe(SEAMS[kind].length);
    expect(w.bits.length).toBeGreaterThan(1);
    expect(w.bits.length).toBeLessThan(7);
    for (const s of SEAMS[kind]) for (const i of s.of) expect(whole[i], `${kind} ${i}`).toBeDefined();
    const out: Piece[] = [];
    w.step(1 / 60, flat);
    w.draw(out, new Limbs(), 0, 0);
    for (const p of out) {
      expect([p.x, p.y, p.angle].every(Number.isFinite)).toBe(true);
      /* No black edge: that would say it can still be shot. */ expect(p.keen).toBeLessThan(0.5);
    }
    for (let i = 0; i < 240; i++) w.step(1 / 60, flat);
    expect(w.bits.length + w.blood.n, kind).toBe(0);
  }
});
it('the two halves of a sculpture make a whole', () => {
  for (const piece of ['husk', 'moth', 'cocoon', 'stalk']) {
    const a = half(piece, 1).data,
      b = half(piece, -1).data;
    for (let i = 0; i < a.length; i += 7) expect(a[i] === 255 && b[i] === 255).toBe(false);
  }
});
it('what was shot on the road lies about for a moment', () => {
  const run = new Run('normal', { checkpoint: 1 }) as any;
  const f = hatch(900, { kind: 'husk', x: run.hero.x + 60 }, 0);
  run.yard.foes = [f];
  run.step(1 / 60, {}, 192);
  f.gone = f.slain = true;
  run.step(1 / 60, {}, 192);
  expect(run.fallen.bits.length).toBe(3);
});
it('in act 3 whoever is shot is torn in two, whoever a hole takes is not, and there are never too many', () => {
  const w = new Swarm('normal', 1, 1) as any;
  w.step(1 / 60, {}, 192);
  w.horde.foes = [];
  const f = w.horde.add('ram', w.x + 60, w.z);
  f.state = 'up';
  w.horde.hurt(f, 1e4);
  w.step(1 / 60, {}, 192);
  expect(w.halves.length).toBe(2);
  const g = w.horde.add('gnaw', w.x + 60, w.z);
  w.horde.swallow(g);
  w.step(1 / 60, {}, 192);
  expect(w.halves.length).toBe(2);
  for (let i = 0; i < 200; i++) {
    const q = w.horde.add('gnaw', w.x + 90, w.z);
    q.state = 'up';
    w.horde.hurt(q, 1e4);
  }
  w.step(1 / 60, {}, 192);
  expect(w.halves.length).toBeLessThan(95);
});

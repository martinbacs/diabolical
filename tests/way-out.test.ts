// The way out of act 1: the hall is crushed, he is thrown out, and act 2 begins where he lands.
import { expect, it } from 'vitest';
import { readdirSync } from 'node:fs';
import { shatter, STRIDE } from '../engine/renderer/shards';
import { DEFAULTS } from '../engine/renderer/settings';
import { Run } from '../game/Run';
import { BREACH, CRACKS, DARK, END, GAP, SOUNDS } from '../game/bosses/Fist';
import { Colossus } from '../game/colossus/Colossus';
import { LAND, SOUNDS as CAST } from '../game/colossus/Cast';
import { HOLD } from '../game/skip';
import { START } from '../game/colossus/Climb';
const DT = 1 / 60,
  look = { ...DEFAULTS };
const go = (r: Run | Colossus, seconds: number, keys = {}) => {
  const heard: string[] = [];
  for (let i = Math.round(seconds / DT); i > 0; i--) {
    r.step(DT, keys, 192);
    heard.push(...r.heard.splice(0).map(e => e.kind));
  }
  return heard;
};
const dead = (x = -60, still = false) => {
  const r = new Run('normal', { saint: true, phase: 2 });
  r.still = still;
  r.fight!.hp = 1;
  for (let i = 0; i < 900 && r.scene !== 'won'; i++) {
    r.health = 3;
    r.hero.x = x;
    r.step(DT, { strike: true, aim: [-r.hero.x, 67 - r.hero.y - 24], jump: !!r.last && i % 20 < 5 }, 192);
  }
  expect(r.scene).toBe('won');
  return r;
};
const until = (r: Run) => {
  for (let i = 0; i < 600 && !r.grasp; i++) go(r, DT);
  expect(r.grasp).toBeTruthy();
  return r;
};
it('the hall closes, he walks until it breaks, and then the air has him', () => {
  const r = until(dead()),
    x = r.hero.x;
  go(r, DARK - 0.5, { right: true });
  expect(r.hero.x).toBeGreaterThan(x + 40);
  const heard = go(r, BREACH - DARK + 0.6);
  expect(heard).toContain('blastCrack');
  expect(heard).not.toContain('break');
  expect(r.hero.flung).toBe(true);
  const f = r.frame(look, 192);
  expect(f.shards!.kept).toBe(false);
  expect(f.outside!.k).toBe(1);
  go(r, END - BREACH);
  expect(r.finished).toBe(true);
  expect(r.frame(look, 192).sprites).toHaveLength(0);
  expect(r.health).toBeGreaterThan(0);
});
it('takes him from his cable too, wherever there is a ring for it', () => {
  const r = until(dead(-70)),
    h = r.hero;
  h.hooks = [{ id: 0, x: -104, y: 146 }];
  for (let i = 0; r.grasp!.t < BREACH - DT; i++)
    go(r, DT, { claw: h.on !== 'rope' && i % 30 < 3, aim: [-104 - h.x, 146 - h.y - 24], jump: false });
  expect(h.on).toBe('rope');
  go(r, 0.3);
  expect(h.on).toBe('flung');
  go(r, 1);
  expect(r.finished).toBe(true);
  expect(Math.abs(h.x)).toBeLessThan(2);
});
it('waits in the dark until the next place is loaded', () => {
  const r = until(dead());
  r.ready = false;
  go(r, 8);
  expect(r.grasp!.t).toBeLessThan(CRACKS[0]);
  r.ready = true;
  go(r, 4);
  expect(r.finished).toBe(true);
});
it('jumping through it changes nothing, and holding jump ends it', () => {
  const r = until(dead());
  go(r, 1, {});
  for (let i = 0; i < 6; i++) {
    go(r, 0.5, { jump: true });
    go(r, 0.1);
  }
  expect(r.finished).toBe(false);
  expect(r.grasp!.skipped).toBe(false);
  const r2 = until(dead());
  go(r2, 0.2);
  go(r2, HOLD + 0.1, { jump: true });
  expect(r2.finished).toBe(true);
  expect(r2.grasp!.skipped).toBe(true);
});
it('stays away when the player asked for less motion', () => {
  const r = dead(-60, true);
  go(r, 5);
  expect(r.grasp).toBeNull();
  expect(r.finished).toBe(true);
});
it('goes on outside from the very same picture', () => {
  for (const x of [-170, 0, 170]) {
    const r = until(dead(x));
    while (r.grasp!.t < END - DT * 1.5) go(r, DT);
    const f = r.frame(look, 192),
      o = f.orbit!,
      s = f.sprites[0],
      X = (f.focus[0] - o.at[0]) * o.zoom,
      Y = 108 + (f.focus[1] - o.at[1]) * o.zoom,
      w = new Colossus('normal', { cast: 'whole' }),
      g = w.frame(look, 192),
      q = g.sprites[0];
    expect(Math.hypot(X - GAP[0], Y - GAP[1])).toBeLessThan(14);
    expect(Math.hypot(g.focus[0] - GAP[0], g.focus[1] - GAP[1])).toBeLessThan(6);
    expect(q.scale / (s.scale * o.zoom)).toBeGreaterThan(0.85);
    expect(q.scale / (s.scale * o.zoom)).toBeLessThan(1.15);
    expect(g.shards!.kept).toBe(true);
  }
});
it('lands where the climb begins, unhurt and free, and never shows the giant on the way', () => {
  const w = new Colossus('normal', { cast: 'whole' }),
    full = w.health;
  for (let t = 0; t < LAND - 0.05; t += 0.1) {
    const m = w.frame(look, 192).scene!.meshes.map(m => m.mesh);
    for (const n of ['body', 'skull', 'jaw']) expect(m).not.toContain(n);
    go(w, 0.1, { strike: true, right: true });
    if (w.scene !== 'cast') break;
  }
  go(w, 0.3);
  expect(w.scene).toBe('climb');
  expect(w.hero.flung).toBe(false);
  expect(Math.abs(w.hero.x - START)).toBeLessThan(8);
  expect(w.health).toBe(full);
  expect(w.hero.grounded).toBe(true);
  go(w, 0.5, { right: true });
  expect(w.hero.x).toBeGreaterThan(START + 20);
  const q = new Colossus('normal', { cast: 'whole' });
  go(q, 0.7);
  for (let n = 0; n < 8; n++) {
    go(q, 0.2, { jump: true });
    go(q, 0.1);
  }
  expect(q.scene, 'pressing jump skips nothing').toBe('cast');
  go(q, 2, { jump: true });
  expect(q.scene).toBe('climb');
});
it('every sound of both halves exists', () => {
  const files = readdirSync('assets/audio/sfx').map(f => f.replace(/\d*\..*/, ''));
  for (const [, k] of [...SOUNDS, ...CAST]) expect(files).toContain(k);
});
it('the slabs cover the whole picture, without a hole between them', () => {
  const d = shatter();
  let area = 0;
  for (let i = 0; i < d.length; i += STRIDE * 3)
    if (d[i + 11] === 0) {
      const p = [0, 1, 2].map(k => [d[i + k * STRIDE], d[i + k * STRIDE + 1]]);
      area += ((p[1][0] - p[0][0]) * (p[2][1] - p[0][1]) - (p[2][0] - p[0][0]) * (p[1][1] - p[0][1])) / 2;
    }
  expect(area / (660 * 380)).toBeCloseTo(1, 3);
  expect(d.length / STRIDE).toBeLessThan(80000);
});

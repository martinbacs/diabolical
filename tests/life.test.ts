import { expect, it } from 'vitest';
import { bot } from './bot';
import { KEPT, caught } from '../game/life';
import { Run } from '../game/Run';
import { Swarm } from '../game/swarm/Swarm';
import { CHECKPOINTS, GATE } from '../game/zone/level';
const DT = 1 / 60;
/** Puts him on the road just behind x with `health` hearts and lets him stand there a moment. */
const pass = (x: number, health: number) => {
  const r = new Run('normal');
  Object.assign(r, { coming: [], health });
  r.hero.x = x + 4;
  r.hero.y = 0;
  r.hero.grounded = true;
  for (let i = 0; i < 3; i++) r.step(DT, {}, 192);
  return r;
};
it('passing a checkpoint gives no heart back, and only the kept ones are kept', () => {
  CHECKPOINTS.forEach((x, i) => {
    if (!i) return;
    const r = pass(x, 1);
    expect([i, r.health]).toEqual([i, 1]);
    expect(r.checkpoint).toBe(KEPT.procession.filter(k => k <= i).at(-1) ?? 0);
  });
});
it('the ambush gives one heart back, and never more than he can have', () => {
  for (const had of [1, 3]) {
    const r = new Run('normal', { checkpoint: 3, seed: 2 });
    let seen = false;
    for (let i = 0; i < 60 * 200 && !seen; i++) {
      r.health = had;
      r.step(DT, bot(r, i), 192);
      seen = r.heard.some(e => e.kind === 'clear');
      r.heard.length = 0;
    }
    expect([seen, r.health]).toEqual([true, Math.min(r.max, had + 1)]);
  }
});
it('he begins the Saint with full hearts, however few he had at the gate', () => {
  const r = new Run('normal', { checkpoint: 6 });
  Object.assign(r, { coming: [], health: 1 });
  r.hero.x = GATE - 15;
  for (let i = 0; i < 60 * 4 && !r.fight; i++) r.step(DT, { right: true }, 192);
  expect([!!r.fight, r.health]).toEqual([true, r.max]);
});
it('under the cloth only the pasture gives a heart back, and the spider begins with full hearts', () => {
  const w = new Swarm('normal', 1);
  w.blind = true;
  const at: number[] = [];
  for (let i = 0; i < 60 * 260 && !w.spider; i++) {
    const was = w.checkpoint;
    w.health = 1;
    w.step(DT, {}, 192);
    if (w.checkpoint > was) at.push(w.health);
    w.hero.safe = 1;
    w.heard.length = 0;
  }
  expect(at).toEqual([1, 2, w.max]);
});
it('the fall goes on from the one place that is kept', () => {
  expect([5, 20, 40].map(caught)).toEqual([0, 17.9, 17.9]);
});

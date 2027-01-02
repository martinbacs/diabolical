import { expect, it } from 'vitest';
import { bot } from './bot';
import { KEPT, caught } from '../game/life';
import { Run } from '../game/Run';
import { Colossus } from '../game/colossus/Colossus';
import { Ascent as Rules } from '../game/colossus/ascent/rules';
import type { Target } from '../game/combat';
import { LAIR, Swarm } from '../game/swarm/Swarm';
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
it('the climb gives one heart back where he catches hold, and keeps only its last stretch on the front', () => {
  const r = new Rules('normal'),
    at = (y: number) => {
      const h = { x: 0, y, vx: 0, vy: 0, box: [0, y, 5, 10], shots: [], blow: () => false } as unknown as Target;
      r.step(DT, h, false, true, [], true);
      return r.rest;
    };
  expect([480, 1100, 1720, 2350].map(at)).toEqual([0, 0, 3, 3]);
  const w = new Colossus('normal', { checkpoint: 3 }) as any;
  w.health = 1;
  w.hero.x = 3290;
  w.tips();
  expect([!!w.ascent, w.health]).toEqual([true, w.max]); // from before its end it is a start of its own
  const v = new Colossus('normal', { checkpoint: 3 }) as any;
  v.health = 1;
  v.hero.x = 3310;
  v.tips();
  expect([!!v.ascent, v.health]).toEqual([true, 2]);
});
/** Brings a boss to the end of its form, whatever he does there. */
const beat = (w: any) => {
  if (w instanceof Swarm) {
    if (w.spider!.solid) w.spider!.hurt(999);
  } else if (w.scene === 'chest') {
    if (w.heart.change !== null) return;
    w.heart.hp = 0;
    w.heart.backs = [{ v: 0, k: 0.5, t: 9 }];
  } else if (w.scene === 'crown') {
    w.fight.hp = Math.min(w.fight.hp, 0.01);
    const [x, y] = w.seen(w.face.hole(w.fight) ?? w.face.eye(w.fight)),
      h = w.hero;
    w.keys = { aim: [x - h.x, y - h.y - 24], strike: true };
  }
};
it('no boss gives a heart back when it changes form, and whoever dies goes on from that form with full hearts', () => {
  const all: [string, () => any, (w: any) => number][] = [];
  for (const p of [0, 1]) {
    for (const trial of [false, true])
      all.push([`head ${p} ${trial}`, () => new Colossus('normal', { crown: p, trial }), w => w.fight?.phase]);
    all.push([`heart ${p}`, () => new Colossus('normal', { heart: p }), w => w.heart?.phase]);
    all.push([
      `spider ${p}`,
      () => Object.assign(new Swarm('normal', 1, LAIR + p), { blind: true }),
      w => w.spider?.phase,
    ]);
  }
  for (const [name, make, phase] of all) {
    const w = make(),
      from = phase(w);
    let most = 0,
      after = 0;
    for (let i = 0; i < 60 * 60 && after < 60 * 14; i++) {
      w.keys = {};
      if (phase(w) === from) beat(w);
      else after++;
      w.health = 1;
      w.hero.safe = 1;
      if (w.scene === 'crown' && w.hero.y < -20) w.hero.y = 30; // He stands still, and its blood may take his ground.
      w.step(DT, w.keys, 192);
      most = Math.max(most, w.health);
    }
    expect([name, phase(w), most]).toEqual([name, from + 1, 1]);
    w.hero.safe = 0;
    if (w instanceof Swarm) (w as any).blow(w.x + 1, w.z, 'test');
    else w.lose('test');
    for (let i = 0; i < 130; i++) w.step(DT, {}, 192);
    expect([name, w.deaths, phase(w), w.health]).toEqual([name, 1, from + 1, w.max]);
  }
});

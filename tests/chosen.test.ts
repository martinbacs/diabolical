// The level he was picked for: it can be run to the post every time, the number can be brought to nothing and the way out climbed, and every attack has an answer.
import { expect, it } from 'vitest';
import { Chosen, PLUNGE } from '../game/chosen/Chosen';
import { POLE, START, T, solids } from '../game/chosen/level';
import { FLING, PULL, live, strung, touch } from '../game/chosen/Strung';
import { out, reach, live as stir } from '../game/chosen/Reach';
import { dangers } from '../game/admin/shapes';
import { DT, play } from './picked';
import type { Keys } from '../game/player/Hero';
const go = (w: Chosen, s: number, k: Keys = {}) => {
    for (let i = Math.round(s * 60); i > 0; i--) w.step(DT, k, 192);
    return w;
  },
  calm = (run = 0, x = 1300) => {
    const w = go(new Chosen('normal', 7, { run, score: 3000 }), 2);
    w.strung = [];
    (w as any).coming = [];
    w.reaches = [];
    (w as any).stream = 1e9;
    w.hero.x = x;
    w.hero.y = 0;
    w.cam = x;
    w.counter.x = x + 62;
    return w;
  };
for (const run of [0, 1, 2])
  it(`time ${run + 1}: a player who shoots reaches the post`, () => {
    const p = play({ run }, 'foes', w => w.scene === 'post', { limit: 60 });
    expect(p.w.scene).toBe('post');
    expect(p.hits.length).toBeLessThanOrEqual(4);
  });
it('the post pays, and starts it all over, more rotten', () => {
  const w = new Chosen('normal', 7);
  go(w, 1);
  w.hero.x = POLE - 5;
  const before = w.score;
  go(w, 2.5);
  expect(w.score).toBe(before + 1000);
  go(w, 2);
  expect([w.scene, w.run, w.laps]).toEqual(['play', 1, 1]);
  expect(Math.abs(w.hero.x - START)).toBeLessThan(3);
  expect(w.health).toBe(w.max);
});
it('the first two times the number flees and can not be emptied; the third time it can, and he climbs out', () => {
  for (const run of [0, 1]) {
    const p = play({ run, score: 400 }, 'number', w => w.scene !== 'play', { limit: 25, x: 1240 });
    expect(p.w.scene).toBe('play');
    expect(p.kinds.countFlee).toBeGreaterThan(0);
    expect(p.w.score).toBeGreaterThan(0);
  }
  const p = play({ run: 2, score: 4000 }, 'number', w => w.finished, { limit: 90, x: 1300 });
  expect(p.w.finished).toBe(true);
  expect(p.kinds.outBreak).toBe(1);
}, 30000);
it('the number can only be lowered by shots, and what falls off it pays it back when he takes it', () => {
  const w = calm(0, 1240);
  const before = w.score;
  go(w, 0.6, { strike: true, aim: w.aim([w.counter.x - w.cam, w.ground + w.counter.y]) });
  expect(w.score).toBeLessThan(before);
  const c = { x: w.hero.x, y: 16, vx: 0, vy: 0, t: 1, loose: true, r: 6, seed: 0 },
    now = w.score;
  w.hero.shots = [];
  w.coins = [c];
  go(w, 0.05);
  expect(w.score).toBe(now + 100);
});
it('the number comes down where he stood, and one who walks away is not hit', () => {
  const fall = (k: Keys) => {
    const w = calm(2);
    w.hero.safe = 0;
    w.counter.mode = 'shake';
    w.counter.t = 0;
    let hit = false;
    w.cheats = {
      ...w.cheats,
      struck: () => {
        hit = true;
      },
    };
    go(w, 0.25);
    go(w, PLUNGE.shake, k);
    return { w, hit };
  };
  expect(fall({}).hit).toBe(true);
  const away = fall({ left: true });
  expect(away.hit).toBe(false);
  expect(away.w.counter.mode).toBe('lie');
});
it('a strung one is thrown at where he is when it lets go; he only has to keep moving', () => {
  const land = (move: number) => {
    const s = strung(1, 200),
      h = { x: 130, y: 0 };
    s.rest = 0;
    let near = 99;
    for (let i = 0; i < 120; i++) {
      live(
        s,
        DT,
        h,
        () => 0,
        true,
        () => {},
      );
      if (s.mode !== 'walk') h.x += move * DT;
      if (s.mode === 'fling') near = Math.min(near, Math.hypot(touch(s)[0][0] - h.x, touch(s)[0][1] - 16));
      if (s.mode === 'heap') break;
    }
    return near;
  };
  expect(PULL + FLING).toBeGreaterThan(0.8);
  expect(land(0)).toBeLessThan(8);
  expect(land(-105)).toBeGreaterThan(25);
});
it('the arm never comes while he stands over its pipe, and its fingers come first', () => {
  const r = reach(500, 52, 0),
    heard: string[] = [];
  for (let i = 0; i < 400; i++) stir(r, DT, { x: 500, y: 52 }, true, k => heard.push(k));
  expect(heard).toEqual([]);
  for (let i = 0; i < 200 && out(r) < 0.9; i++) stir(r, DT, { x: 420, y: 0 }, false, k => heard.push(k));
  expect(heard.slice(0, 2)).toEqual(['reachTell', 'reachUp']);
});
it('a blow from below opens an eye and breaks a brick, and he does not go through', () => {
  const w = calm(0, 13.5 * T),
    eye = w.solids.find(s => s.kind === 'eye' && s.x0 === 13 * T)!;
  go(w, 0.8, { jump: true });
  expect(eye.spent).toBe(true);
  expect(w.hero.y).toBeLessThan(eye.y0 - 30);
  const n = w.solids.length;
  w.hero.x = 12.5 * T;
  go(w, 0.5);
  for (let i = 0; i < 4; i++) {
    go(w, 0.8, { jump: true });
    go(w, 0.3);
  }
  expect(w.solids.length).toBe(n - 1);
});
it('where he died he gets up again, on a cord', () => {
  const w = calm(0);
  w.cheats = { ...w.cheats, struck: () => {} };
  w.health = 1;
  (w as any).lose('A test');
  expect(w.health).toBe(0);
  go(w, 2.5);
  expect(w.health).toBe(w.max);
  expect(w.strung.some(s => s.own) || Math.abs(1300 - w.hero.x) <= 70 || w.fallen.length === 1).toBe(true);
});
it('every hit has a shape in admin mode', () => {
  let checked = 0;
  for (const run of [1, 2]) {
    const w = new Chosen('normal', 3, { run, score: 3000 });
    w.hero.x = 1300;
    w.hero.y = 0;
    w.cam = 1300;
    let names: string[] = [];
    w.cheats = {
      ...w.cheats,
      struck: what => {
        if (what !== 'Fell into a pit') {
          checked++;
          expect(names).toContain(what);
        }
        w.health = 3;
      },
    };
    for (let i = 0; i < 2400; i++) {
      names = dangers(w).map(s => s.name);
      w.step(DT, {}, 192);
      names.push(...dangers(w).map(s => s.name));
      w.heard.length = 0;
    }
  }
  expect(checked).toBeGreaterThan(3);
});
it('no jump is higher than he can make', () => {
  const tops = solids()
    .filter(s => s.kind === 'pipe')
    .map(s => s.y1);
  expect(Math.max(...tops)).toBeLessThanOrEqual(56);
});
it('plays the same for the same seed', () => {
  const a = play({ run: 2 }, 'foes', w => w.scene === 'post', { seed: 5 }),
    b = play({ run: 2 }, 'foes', w => w.scene === 'post', { seed: 5 });
  expect([a.seconds, a.w.score, a.hits]).toEqual([b.seconds, b.w.score, b.hits]);
});

// The Vow: two halves, one fate. Each blow has one plain answer, the same on both sides, and it can be beaten by turning from one to the other.
import { expect, it } from 'vitest';
import { APART, PACT, blow, heart, hurts, pose, step, vow, wed, type Blow, type Vow } from '../game/gaze/Vow';
import { Hero, type Keys } from '../game/player/Hero';
import type { Level, Target } from '../game/combat';
import type { Gaze } from '../game/gaze/Room';
import { size } from './gaze.size';
const DT = 1 / 60,
  LEVELS: Level[] = ['normal', 'hard', 'nightmare'];
function play(level: Level, seconds: number, keys: (h: Hero, v: Vow, i: number) => Keys & { gaze?: Gaze }, x = 0) {
  const h = new Hero(),
    v = wed(0, 0),
    hits: string[] = [],
    heard: string[] = [],
    blows: Blow[] = [];
  h.bounds = [-245, 245];
  h.rise(x, 0);
  h.safe = 0;
  h.grounded = true;
  h.sight = 260;
  let i = 0;
  const t: Target = {
    get x() {
      return h.x;
    },
    get y() {
      return h.y;
    },
    get vx() {
      return h.vx;
    },
    get box() {
      return h.box;
    },
    get shots() {
      return h.shots;
    },
    blow: x0 => {
      if (!h.hit(x0, true)) return false;
      hits.push(blow(v));
      return true;
    },
  };
  for (; i < seconds * 60 && !v.gone; i++) {
    const k = keys(h, v, i),
      g = k.gaze ?? null;
    h.update(DT, g ? { ...k, aim: [g[0] - h.x, g[1] - h.y - 24] } : k, 260, i * DT);
    const s = v.state;
    step(v, t, g, DT, level, w => heard.push(w), [-250, 250]);
    if (v.state === 'strike' && s !== 'strike') blows.push(blow(v));
  }
  return { h, v, hits, heard, blows, seconds: i / 60 };
}
/** What someone does who has watched one of them: nothing until it has settled, then the one thing that fits it. */
function answer(h: Hero, v: Vow, level: Level): Keys {
  const p = pose(v, level),
    b = blow(v),
    k: Keys = {};
  if (p.told < 1 || p.u === 0 || p.u >= 2) {
    const d = v.x - h.x;
    return Math.abs(d) > 12 && p.u === 0 ? { right: d > 0, left: d < 0 } : k;
  }
  if (b === 'clasp') k.down = true;
  else if (b === 'fall') {
    const d = h.x < v.x ? -1 : 1;
    if (Math.abs(h.x - v.x) < 62) {
      k.right = d > 0;
      k.left = d < 0;
    }
  } else {
    const f = hurts(p).map(c => Math.abs(c[0] - h.x));
    k.jump = f.length > 0 && Math.min(...f) < 46;
  }
  return k;
}
it('whoever does nothing is hurt by every one of the blows', () => {
  for (const l of LEVELS) {
    const r = play(l, 40, () => ({}));
    expect(new Set(r.hits), l).toEqual(new Set(['clasp', 'fire', 'fall']));
  }
});
it('each blow has one answer that always works, even for someone who never looks', () => {
  for (const l of LEVELS) {
    const r = play(l, 60, (h, v) => answer(h, v, l));
    expect(r.blows.length).toBeGreaterThan(12);
    expect(r.hits, l).toEqual([]);
  }
});
it('the wrong answer does not help', () => {
  const lying = play('normal', 40, () => ({ down: true }));
  expect(lying.hits).toContain('fire');
  expect(lying.hits).toContain('fall');
  expect(lying.hits).not.toContain('clasp');
});
it('a look at either half settles both, sooner than they would by themselves', () => {
  const when = (gaze: (v: Vow) => Gaze) => {
    let t = 0;
    play('normal', 5, (h, v) => {
      if (v.told >= 1 && !t) t = v.t;
      return { gaze: gaze(v) };
    });
    return t;
  };
  const never = when(() => null);
  for (const i of [0, 1]) expect(when(v => heart(pose(v), i))).toBeLessThan(never - 0.2);
  expect(never).toBeLessThan(PACT.wind - 0.5);
});
it('shooting only one of them never kills it; turning between them does', () => {
  for (const l of LEVELS) {
    const one = play(l, 25, (h, v) => ({ ...answer(h, v, l), strike: true, gaze: heart(pose(v), 1) }));
    expect(one.v.hp, l).toBe(PACT.hp);
    expect(one.v.open[0]).toBeGreaterThan(0);
    let side = 1;
    const r = play(l, 60, (h, v) => {
      if (v.open[1 - side] > 1.4 && !v.open[side]) side = 1 - side;
      else if (v.open[side] < 0.12 && v.open[1 - side] > 0.5) side = 1 - side;
      return { ...answer(h, v, l), strike: true, gaze: heart(pose(v), side) };
    });
    expect(r.v.gone, `${l} ${r.v.hp} ${r.seconds}`).toBe(true);
    expect(r.hits.length, l).toBeLessThanOrEqual(1);
    expect(r.seconds).toBeGreaterThan(2);
  }
});
it('nothing hurts before it has settled, or while it winds up', () => {
  play('nightmare', 30, (h, v) => {
    const p = pose(v, 'nightmare');
    if (p.u < 1 || p.told < 1) expect(hurts(p)).toEqual([]);
    return {};
  });
});
it('running away does not help for long', () => {
  const r = play('normal', 40, h => ({ right: h.x < 230 }));
  expect(r.hits.length).toBeGreaterThan(1);
});
it('it is the same thing twice, and cheap enough', () => {
  const p = pose(wed(0, 0)),
    b = vow(p);
  expect(b.length % 2).toBe(0);
  expect(size(b)).toBeLessThan(110000);
  expect(heart(p, 0)[0]).toBeCloseTo(-heart(p, 1)[0]);
  expect(APART).toBeGreaterThan(90);
});

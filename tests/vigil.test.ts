// The Vigil: a clock that does not run while it is watched. Every way out a player would try works, and nothing else does.
import { expect, it } from 'vitest';
import { CLOCK, SIZE, pose, step, vigil, wake, weight, type Vigil } from '../game/gaze/Vigil';
import { Hero, type Keys } from '../game/player/Hero';
import type { Level, Target } from '../game/combat';
import { Room, type Gaze } from '../game/gaze/Room';
import { size } from './gaze.size';
const DT = 1 / 60,
  LEVELS: Level[] = ['normal', 'hard', 'nightmare'];
/** Plays against one alone. keys: what he does, and where he looks. */
function play(level: Level, seconds: number, keys: (h: Hero, v: Vigil, i: number) => Keys & { gaze?: Gaze }, x = 120) {
  const h = new Hero(),
    v = wake(1, x, 0),
    hits: number[] = [],
    heard: string[] = [];
  h.bounds = [-260, 260];
  h.rise(0, 0);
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
    blow: () => {
      if (!h.hit(v.x, true)) return false;
      hits.push(i / 60);
      return true;
    },
  };
  for (; i < seconds * 60 && !v.gone; i++) {
    const k = keys(h, v, i),
      g = k.gaze !== undefined ? k.gaze : null;
    h.update(DT, g && !k.aim ? { ...k, aim: [g[0] - h.x, g[1] - h.y - 24] } : k, 260, i * DT);
    step(v, t, g, DT, level, s => heard.push(s));
  }
  return { h, v, hits, heard, seconds: i / 60 };
}
const at = (v: Vigil) => weight(pose(v));
/** Looks beside the weight, on the line of fire: past it, or short of it when it is far. */
function beside(h: Hero, v: Vigil): Gaze {
  const [x, y] = at(v),
    dx = x - h.x,
    dy = y - h.y - 24,
    d = Math.hypot(dx, dy) || 1,
    k = (d + 48) / d;
  return [h.x + dx * k, h.y + 24 + dy * k];
}
it('whoever stands and does nothing is hurt', () => {
  for (const l of LEVELS) expect(play(l, 14, () => ({})).hits.length, l).toBeGreaterThan(0);
});
it('stared at, it never moves again, and no shot gets in', () => {
  for (const l of LEVELS) {
    let x0 = NaN;
    const r = play(l, 12, (h, v, i) => {
      if (i === 150) x0 = at(v)[0];
      return { gaze: at(v), strike: true };
    });
    expect(r.hits, l).toEqual([]);
    expect(at(r.v)[0]).toBeCloseTo(x0, 5);
    expect(r.v.hp).toBe(CLOCK.hp);
    expect(r.heard).toContain('blocked');
  }
});
it('a stare holds for about half a second after the eye has left', () => {
  let t = 0,
    x = 0;
  play('normal', 6, (h, v, i) => {
    if (i === 200) x = at(v)[0];
    if (i > 200 && !t && Math.abs(at(v)[0] - x) > 0.01) t = (i - 200) / 60;
    return { gaze: i < 200 ? at(v) : null };
  });
  expect(t).toBeGreaterThan(0.45);
  expect(t).toBeLessThan(0.7);
});
it('stopped at the top of its swing, he can walk under it and out the other side', () => {
  for (const l of LEVELS) {
    let held = false;
    const r = play(l, 12, (h, v) => {
      const [x, y] = at(v);
      if (h.x > v.x + 90) return {};
      if (y > 50 && x < v.x) held = true;
      return held ? { gaze: [x, y], right: true } : { left: h.x > v.x - 105, right: h.x < v.x - 112 };
    });
    expect(r.h.x, l).toBeGreaterThan(r.v.x + 80);
    expect(r.hits, l).toEqual([]);
  }
});
it('a jump over the weight works without looking at all', () => {
  for (const l of LEVELS) {
    const r = play(l, 16, (h, v) => {
      const [x, y] = at(v),
        n = weight(pose({ ...v, time: v.time + 0.2 })),
        near = Math.abs(n[0] - h.x) < 34 && Math.abs(x - h.x) < 75 && n[1] < 45;
      return { jump: near && y < 58 };
    });
    expect(r.hits.length, l).toBeLessThanOrEqual(1);
  }
});
it('he kills it by shooting at it while looking past it, and staying out of reach', () => {
  for (const l of LEVELS) {
    const r = play(l, 30, (h, v) => {
      const [x] = at(v);
      void x;
      const a = v.x - h.x > 0 ? -1 : 1,
        d = Math.abs(v.x - h.x);
      return { gaze: beside(h, v), strike: true, left: a < 0 && d < 95, right: a > 0 && d < 95 };
    });
    expect(r.v.gone, l).toBe(true);
    expect(r.hits, l).toEqual([]);
    expect(r.seconds).toBeGreaterThan(3);
  }
});
it('it stays within reach of nothing it does not show', () => {
  const v = wake(1, 0, -50);
  for (let i = 0; i < 400; i++) {
    v.time += DT;
    const [x, y] = at(v);
    expect(Math.abs(x)).toBeLessThan(60);
    expect(y).toBeGreaterThanOrEqual(SIZE);
  }
});
it('its body is cheap enough', () => expect(size(vigil(pose(wake(1, 0, 0))))).toBeLessThan(50000));
/** Someone who has understood both: stops the weight only when it comes for him, and spends the rest of his looks on the other one. */
function both(level: Level, seed: number) {
  const r = new Room(level, seed);
  r.skip(3);
  const h = new Hero(),
    v = wake(1, 2010, 1900),
    hits: string[] = [];
  h.bounds = [1762, 2258];
  h.rise(1900, 0);
  h.safe = 0;
  h.grounded = true;
  h.sight = 260;
  r.add(1800, 1900);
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
    blow: (x, what) => {
      if (!h.hit(x, true)) return false;
      hits.push(what!);
      return true;
    },
  };
  let i = 0;
  for (; i < 90 * 60 && (r.strays.length || !v.gone); i++) {
    const k: Keys = {},
      f = r.strays.find(q => q.state !== 'dead'),
      alive = !v.dead,
      soon = [0, 0.15, 0.3, 0.45].map(d => weight(pose({ ...v, time: v.time + d * v.run }))),
      threat = alive && soon.some(([x, y]) => Math.abs(x - h.x) < 36 && y < 58);
    let g: Gaze = null;
    const go = (d: number) => {
        k.right = d > 0;
        k.left = d < 0;
      },
      room = (d: number) => (d > 0 ? h.bounds![1] - h.x : h.x - h.bounds![0]);
    if (f && (f.state === 'wind' || f.state === 'leap')) {
      let d = f.high ? (h.x < f.x ? -1 : 1) : f.x > h.x ? 1 : -1;
      if (f.high && room(d) < 40) d = -d;
      go(d);
      g = [f.x, f.y + 20];
      k.strike = true;
    } else if (f && f.state !== 'ghost') {
      g = [f.x, f.y + 14];
      k.strike = true;
    } else if (f && !threat) {
      const s = [...f.spots].sort((a, b) => b.p - a.p)[0];
      g = [s.x, s.y + 20];
    } else if (alive) {
      g = beside(h, v);
      k.strike = true;
    }
    if (threat) {
      g = soon[0];
      k.strike = false;
    }
    if (alive && !k.left && !k.right && Math.abs(v.x - h.x) < 98) {
      let d = v.x > h.x ? -1 : 1;
      if (room(d) < 30 && threat) d = -d;
      if (room(d) > 8) go(d);
    }
    h.update(DT, g ? { ...k, aim: [g[0] - h.x, g[1] - h.y - 24] } : k, 260, i * DT);
    r.look(g);
    r.step(DT, t, g, true);
    step(v, t, g, DT, level);
  }
  return { hits, seconds: i / 60, left: r.strays.length + (v.gone ? 0 : 1) };
}
it('it can be beaten together with the Undecided', () => {
  const out = LEVELS.map(l => [1, 2, 3, 4, 5, 6].map(s => both(l, s)));
  for (const [i, runs] of out.entries()) {
    expect(runs.filter(r => r.left).length, LEVELS[i]).toBe(0);
    expect(runs.reduce((n, r) => n + r.hits.length, 0) / runs.length, JSON.stringify(runs)).toBeLessThan(1.01);
  }
});

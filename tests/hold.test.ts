// The hold: whoever stands still is hit, whoever reads the hand cuts all four fingers, and every cut changes the place for good.
import { expect, test } from 'vitest';
import { Hold, LOOSE } from '../game/colossus/hold/Hold';
import { BLOW, CUT, Hold as Rules, OTHER, type Finger } from '../game/colossus/hold/rules';
import { COLLAR, CORD, KNUCKLE } from '../game/colossus/hold/shape';
import { LEVELS as SET } from '../game/combat';
import type { Keys } from '../game/player/Hero';
import { cutter } from './cutter';
const LEVELS = ['normal', 'hard', 'nightmare'] as const;
const go = (w: Hold, s: number, keys: Keys | ((i: number) => Keys) = {}) => {
  const heard: string[] = [];
  for (let i = 0; i < s * 60; i++) {
    w.step(1 / 60, typeof keys === 'function' ? keys(i) : keys, 192);
    heard.push(...w.heard.map(e => e.kind));
    w.heard.length = 0;
  }
  return heard;
};
/** A hand nobody is near. */
const far = (shots: any[] = []) => ({ x: -999, y: 0, vx: 0, box: [-999, 0, 1, 1], shots, blow: () => false }) as any;
const awake = (cut: number[] = []) => {
  const r = new Rules('normal', cut);
  r.woken = 1;
  return r;
};
const shot = (x: number, y: number) => ({ x, y, vx: 0, vy: 0, dead: false, t: 0 }) as any;
test('a player who reads the hand cuts all four fingers, on every difficulty, and it does not drag', () => {
  for (const level of LEVELS) {
    const w = new Hold(level);
    for (let i = 0; i < 150 * 60 && !w.ending; i++) w.step(1 / 60, cutter(w, i), 192);
    expect(w.ending).toBe(true);
    expect(w.deaths).toBeLessThan(level === 'normal' ? 1 : 3);
    expect(w.time).toBeGreaterThan(20);
    expect(w.time).toBeLessThan(100);
  }
}, 240000);
test('standing still is punished, with any finger gone, but not before he has had time to look', () => {
  for (const cut of [[], [0], [3], [1, 2], [0, 1, 2]]) {
    const w = new Hold('normal', { cut });
    expect(go(w, 7)).not.toContain('hurt');
    expect(go(w, 15)).toContain('hurt');
  }
});
test('a nail stands still long enough before it falls, and falls where it stood', () => {
  const r = awake(),
    he = { ...far(), x: -60, y: 0, box: [-60, 20, 5, 18] };
  let f: Finger | undefined, at: number[] | undefined;
  for (let i = 0; i < 400; i++) {
    r.step(1 / 60, he as any, true, []);
    f = r.left.find(f => f.t >= 0);
    if (!f) continue;
    const u = f.t - f.warn;
    if (u > -BLOW.lock + 0.02 && !at) {
      at = [f.tx, f.ty];
      he.x = 60;
    }
    if (u > 0) break;
  }
  expect([f!.tx, f!.ty]).toEqual(at);
  for (const level of LEVELS) expect(BLOW.lock).toBeLessThan(BLOW.warn * SET[level].warn);
  expect(BLOW.lock).toBeGreaterThan(0.45);
});
test('a cord can only be cut while a finger beside it has let go, and never through the collar', () => {
  const r = awake(),
    [, b] = r.fingers;
  (r as any).wait = 99;
  const fire = (y: number) => {
    const s = shot(b.x, r.high(b, y)),
      events: any[] = [];
    r.step(1 / 60, far([s]), true, events);
    return events.map(e => e.kind);
  };
  fire(CORD[1]);
  expect(b.hp).toBe(CUT.hp);
  r.fingers[0].t = 1;
  r.fingers[0].warn = 9;
  for (let i = 0; i < 40; i++) r.step(1 / 60, far(), true, []);
  expect(b.pull).toBe(1);
  expect(r.fingers[3].pull).toBe(0);
  expect(fire((COLLAR.from + COLLAR.to) / 2)).toContain('clank');
  expect(b.hp).toBe(CUT.hp);
  fire(CORD[1]);
  expect(b.hp).toBeLessThan(CUT.hp);
});
test('its own nail, lured on to a knuckle, breaks the collar first and half the cord next', () => {
  const r = awake(),
    b = r.fingers[1],
    land = () => (r as any).land(b.x, r.high(b, KNUCKLE), 0, () => {});
  land();
  expect(b.collar).toBe(false);
  expect(b.hp).toBe(CUT.hp);
  land();
  expect(b.hp).toBe(CUT.hp * (1 - CUT.nail));
  land();
  expect(b.off).toBe(0);
});
test('the halo sags towards the side nobody holds, and the blood runs that way', () => {
  for (const [cut, side] of [
    [[0], -1],
    [[3], 1],
  ] as const) {
    const r = awake([...cut]);
    (r as any).wait = 99;
    for (let i = 0; i < 120; i++) r.step(1 / 60, far(), true, []);
    expect(Math.sign(r.top(-200) - r.top(200))).toBe(side);
    (r as any).spurt(r.fingers[cut[0]], () => {});
    for (let i = 0; i < 60; i++) r.step(1 / 60, far(), true, []);
    expect(r.runs[0].dir).toBe(side);
  }
});
test('dying keeps what is cut, and shows no film again', () => {
  const w = new Hold('normal', { film: true });
  expect(go(w, 3)).not.toContain('hurt');
  go(w, 2);
  expect(w.scene).toBe('fight');
  (w.rules as any).cut(w.rules.fingers[2], 99, () => {});
  for (let i = 0; i < 90 * 60 && !w.deaths; i++) go(w, 1 / 60);
  expect(w.deaths).toBe(1);
  go(w, 2);
  expect(w.scene).toBe('fight');
  expect(w.rules.cuts).toBe(1);
  expect(w.hero.state).not.toBe('dead');
  expect(w.health).toBe(w.max);
});
test('when the last finger lets go it is quiet first, nothing can hurt him, and he hangs on', () => {
  const w = new Hold('normal', { cut: [0, 1, 2] });
  (w.rules as any).cut(w.rules.fingers[3], 99, () => {});
  const first = go(w, LOOSE.tip - 0.1);
  expect(first).toContain('quiet');
  expect(first).not.toContain('tips');
  const rest = go(w, LOOSE.end);
  expect(rest.indexOf('tips')).toBeLessThan(rest.indexOf('slams'));
  expect(rest).not.toContain('hurt');
  expect(w.finished).toBe(true);
  expect(w.hero.on).toBe('wall');
});
test('the last cord stands out only while the other hand comes, and that leaves time to move between its blows', () => {
  const r = awake([0, 1, 2]),
    he = { ...far(), x: 0, y: 0 } as any;
  r.step(1 / 60, he, true, []);
  expect(r.cord(r.fingers[3])).toEqual([]);
  for (let i = 0; i < 600 && !r.nails.some(n => n.struck); i++) r.step(1 / 60, he, true, []);
  expect(r.cord(r.fingers[3]).length).toBe(1);
  expect(OTHER.gap).toBeGreaterThan(0.5);
});

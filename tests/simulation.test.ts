import { expect, it } from 'vitest';
import { Encounter } from '../game/Encounter';
import { DEFAULTS } from '../engine/renderer/settings';
const run = (n: number, keys: (i: number) => object) => { const e = new Encounter(); for (let i = 0; i < n; i++) { if (i % 3 === 0) e.frame(DEFAULTS, 192); e.step(1 / 60, keys(i), 192); } return e; };
const state = (e: Encounter) => JSON.stringify([e.time, e.player.x, e.player.y, e.player.shots, e.hurt]);
it('gives the same result for the same input, which multiplayer will need', () => { const k = (i: number) => ({ right: i % 90 < 50, jump: i % 70 === 0, strike: i % 20 < 5 }); expect(state(run(600, k))).toBe(state(run(600, k))); });
it('keeps the player on the stage and the ground', () => { const e = run(900, i => ({ left: true, jump: i % 40 === 0 })); expect(e.player.x).toBeGreaterThanOrEqual(-192); expect(e.player.y).toBeGreaterThanOrEqual(0); });
it('jumps and lands', () => { const e = run(12, i => ({ jump: i === 0 })); expect(e.player.y).toBeGreaterThan(10); for (let i = 0; i < 90; i++) e.step(1 / 60, {}, 192); expect(e.player.y).toBe(0); });
it('hurts the Saint when a shot lands', () => { let hits = 0; const e = new Encounter(); e.onHit = () => hits++; for (let i = 0; i < 240; i++) { e.frame(DEFAULTS, 192); e.step(1 / 60, { strike: true, right: i < 60 }, 192); } expect(hits).toBeGreaterThan(0); });
const fired = (keys: object) => { const e = new Encounter(); e.step(1 / 60, { strike: true, ...keys }, 192); return e.player; };
it('aims in eight directions with keys', () => {
  const s = Math.SQRT1_2, near = (k: object, x: number, y: number) => { const p = fired(k); expect(p.aim[0]).toBeCloseTo(x); expect(p.aim[1]).toBeCloseTo(y); if (y >= 0) expect(p.shots[0].dy).toBeCloseTo(y); };
  near({}, 1, 0); near({ left: true }, -1, 0); near({ up: true }, 0, 1); near({ down: true }, 0, -1); near({ up: true, right: true }, s, s); near({ up: true, left: true }, -s, s); near({ down: true, left: true }, -s, -s);
});
it('sends the shot through the point the mouse aims at', () => { const p = fired({ aim: [30, 100] }), s = p.shots[0]; expect(s.dx * 100 - s.dy * 30).toBeCloseTo(0); expect(s.dy).toBeGreaterThan(.9); });
it('faces the mouse while walking the other way', () => { const p = fired({ aim: [-50, 10], right: true }); expect(p.dir).toBe(-1); expect(p.vx).toBeGreaterThan(0); });
it('hits the heart from below when aimed at it', () => { const e = new Encounter(); let hits = 0; e.onHit = () => hits++; for (let i = 0; i < 90; i++) { e.frame(DEFAULTS, 192); e.step(1 / 60, { strike: i > 5, aim: [0 - e.player.x, 109 - 42 - 20] }, 192); } expect(hits).toBeGreaterThan(0); });
it('stands on raised ground, falls into pits and keeps to given bounds', () => {
  const e = new Encounter(), p = e.player; p.floor = x => x > 0 ? -Infinity : 30; p.bounds = [-120, 500]; for (let i = 0; i < 30; i++) e.step(1 / 60, { left: true }, 192); expect(p.x).toBe(-120); expect(p.y).toBe(30); expect(p.grounded).toBe(true);
  for (let i = 0; i < 120; i++) e.step(1 / 60, { right: true }, 192); expect(p.x).toBeGreaterThan(0); expect(p.y).toBeLessThan(0); expect(p.grounded).toBe(false);
});

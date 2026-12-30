import { expect, it } from 'vitest';
import { Encounter } from '../game/Encounter';
import { DEFAULTS } from '../engine/renderer/settings';
const run = (n: number, keys: (i: number) => object) => { const e = new Encounter(); for (let i = 0; i < n; i++) { if (i % 3 === 0) e.frame(DEFAULTS, 192); e.step(1 / 60, keys(i), 192); } return e; };
const state = (e: Encounter) => JSON.stringify([e.time, e.player.x, e.player.y, e.player.shots, e.hurt]);
it('gives the same result for the same input, which multiplayer will need', () => { const k = (i: number) => ({ right: i % 90 < 50, jump: i % 70 === 0, strike: i % 20 < 5 }); expect(state(run(600, k))).toBe(state(run(600, k))); });
it('keeps the player on the stage and the ground', () => { const e = run(900, i => ({ left: true, jump: i % 40 === 0 })); expect(e.player.x).toBeGreaterThanOrEqual(-192); expect(e.player.y).toBeGreaterThanOrEqual(0); });
it('jumps and lands', () => { const e = run(12, i => ({ jump: i === 0 })); expect(e.player.y).toBeGreaterThan(10); for (let i = 0; i < 90; i++) e.step(1 / 60, {}, 192); expect(e.player.y).toBe(0); });
it('hurts the Saint when a shot lands', () => { let hits = 0; const e = new Encounter(); e.onHit = () => hits++; for (let i = 0; i < 240; i++) { e.frame(DEFAULTS, 192); e.step(1 / 60, { strike: true, right: i < 60 }, 192); } expect(hits).toBeGreaterThan(0); });

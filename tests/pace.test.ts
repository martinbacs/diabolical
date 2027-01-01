// The world runs at 60 steps a second on every screen, and evenly where the screen allows it.
import { expect, it } from 'vitest';
import { Pace } from '../engine/core/Pace';
/** Steps per picture on a screen, its times rounded the way a browser reports them. */
const screen = (hz: number, grain: number, seconds = 60, start = 0) => {
  const p = new Pace(),
    out: number[] = [];
  let last = 0;
  if (start) p.steps(start);
  for (let i = 1; i <= seconds * hz; i++) {
    const now = Math.round((i * 1000) / hz / grain) * grain;
    out.push(p.steps(now - last));
    last = now;
  }
  return out;
};
it('gives every picture of a 60 Hz screen exactly one step, however its times are rounded', () => {
  for (const grain of [0.001, 0.1, 1])
    for (const start of [0, 4, 12.9, 16.66])
      expect(new Set(screen(60, grain, 60, start)), `${grain} ${start}`).toEqual(new Set([1]));
});
it('is as even at 30, 120 and 240 Hz', () => {
  expect(new Set(screen(30, 0.1))).toEqual(new Set([2]));
  for (const [hz, n] of [
    [120, 2],
    [240, 4],
  ]) {
    const s = screen(hz, 0.1),
      at = s.flatMap((q, i) => (q ? [i] : []));
    expect(new Set(at.slice(1).map((q, i) => q - at[i]))).toEqual(new Set([n]));
  }
});
it('keeps true time on every screen', () => {
  for (const hz of [30, 48, 59.94, 60, 61, 72, 75, 90, 100, 120, 144, 165, 240, 360]) {
    const n = screen(hz, 0.1, 120).reduce((a, b) => a + b);
    expect(Math.abs(n - 7200), `${hz} Hz`).toBeLessThanOrEqual(2);
  }
});
it('never catches up with more than six steps', () => {
  const p = new Pace();
  expect(p.steps(5000)).toBe(6);
  expect(p.steps(1000 / 60)).toBe(1);
});

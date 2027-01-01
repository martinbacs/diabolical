// The Undecided's body: cheap enough to show three times, never jumps from one pose to the next, and strikes where it points.
import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { blades, chest, undecided, type Pose, type State } from '../game/gaze/undecided';
const at = (state: State, k: number, o: Partial<Pose> = {}): Pose => ({
    x: 0,
    y: 0,
    dir: 1,
    state,
    k,
    time: 1,
    aim: [80, 0],
    ...o,
  }),
  all = (p: Pose) => [...blades(p).flat(), chest(p)],
  STATES: State[] = ['ghost', 'wake', 'wind', 'leap', 'down', 'dead'];
const far = (a: Pose, b: Pose) => {
  const q = all(b);
  return Math.max(...all(a).map((v, i) => Math.hypot(v[0] - q[i][0], v[1] - q[i][1])));
};
it('three of it stay under 75,000 triangles', () => {
  const size = (n: string) => {
    const b = readFileSync(`assets/gaze/${n}.bin`),
      v = new DataView(b.buffer, b.byteOffset, b.byteLength);
    return v.getUint32(4, true) * 2;
  };
  expect(undecided(at('wind', 0.5)).reduce((n, m) => n + size(m.mesh), 0)).toBeLessThan(25000);
});
it('every state follows on from the one before', () => {
  for (const [a, b] of [
    ['wake', 'wind'],
    ['wind', 'leap'],
    ['leap', 'down'],
    ['down', 'wind'],
  ] as [State, State][])
    expect(far(at(a, 1), at(b, 0)), `${a} to ${b}`).toBeLessThan(a === 'leap' ? 14 : 2.5);
});
it('no state jumps inside itself', () => {
  for (const s of STATES)
    for (let i = 0; i < 60; i++) expect(far(at(s, i / 60), at(s, (i + 1) / 60)), `${s} ${i}`).toBeLessThan(12);
});
it('in the leap both blades lead, whichever way it goes', () => {
  for (const dir of [1, -1])
    for (const p of blades(at('leap', 0.5, { dir, aim: [80 * dir, 0] }))) expect(p[1][0] * dir).toBeGreaterThan(20);
  for (const p of blades(at('leap', 0.5, { y: 60, aim: [0, 0] }))) expect(p[1][1]).toBeLessThan(55);
});
it('winding up, the blades are drawn back behind the face and high', () => {
  for (const p of blades(at('wind', 0.9))) {
    expect(p[1][0]).toBeLessThan(0);
    expect(p[1][1]).toBeGreaterThan(20);
  }
});
it('only a real one burns', () => {
  expect(undecided(at('ghost', 0.3)).every(m => m.pale === 1 && m.heat![3] === 0)).toBe(true);
  expect(undecided(at('wind', 0.3)).every(m => m.pale === 0 && m.heat![3] > 0.4)).toBe(true);
});

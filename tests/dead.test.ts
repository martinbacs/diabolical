import { describe, expect, it } from 'vitest';
import type { Mesh } from '../engine/renderer/Deep';
import { BODIES, Dead, WAKES } from '../game/colossus/dead';
import { OTHERS } from '../game/colossus/giant';
const arm = (): Mesh[] => [
  { mesh: 'arm', model: [] },
  { mesh: 'body', model: [] },
  { mesh: 'claw', model: [] },
];
/** He stands or walks for so long; what moves in the arm at each step. */
const walk = (d: Dead, from: number, speed: number, seconds: number, t0 = 0) => {
  const out: { s: number; x: number; y: number; k: number }[][] = [];
  for (let i = 0; i < seconds * 30; i++) {
    const s = from + (speed * i) / 30,
      m = arm();
    d.stir(m, t0 + i / 30, s, [0, 4000, 330]);
    expect(m[2].dead).toBeUndefined();
    const { at, clench } = m[0].dead!;
    out.push([...clench].map((k, j) => ({ s, x: (at[j * 4] * 210) / 8, y: (at[j * 4 + 1] * 210) / 8, k })));
  }
  return out;
};
describe('the dead in his skin', () => {
  it('finds the hands and skulls of the carving', () => {
    expect(BODIES.filter(b => b.kind === 'hand').length).toBe(10);
    expect(BODIES.filter(b => b.kind === 'skull').length).toBe(13);
  });
  it('moves slowly, never on the line he walks on, and lets go again', () => {
    let some = 0;
    for (let seed = 0; seed < 6; seed++) {
      const d = new Dead(seed / 6),
        steps = walk(d, 700, 90, 20);
      let last = new Map<number, number>();
      for (const s of steps) {
        const now = new Map<number, number>();
        for (const q of s) {
          if (!q.k) continue;
          some++;
          expect(Math.abs(q.y)).toBeGreaterThan(WAKES.line);
          const id = Math.round(q.x * 1000 + q.y);
          now.set(id, q.k);
          expect(Math.abs(q.k - (last.get(id) ?? 0))).toBeLessThan(0.06);
        }
        // Nothing vanishes while it is still closed and in the picture.
        for (const [id, k] of last)
          if (!now.has(id) && Math.abs(Math.round(id / 1000) - s[0].s) < 230) expect(Math.abs(k)).toBeLessThan(0.06);
        last = now;
      }
      const gone = walk(d, 6000, 0, 4, 20).at(-1)!;
      expect(gone.every(q => q.k === 0 || Math.abs(q.x - 6000) < 110)).toBe(true);
    }
    expect(some).toBeGreaterThan(500);
  });
  it('lets the others come nearer and never go back', () => {
    const d = new Dead(0.5),
      z = (g: number) => Math.abs((d.others(g)[1].model as number[])[14]),
      far = Math.abs((OTHERS[1].model as number[])[14]);
    expect(z(0)).toBe(far);
    const half = z(0.5),
      near = z(1);
    expect(half).toBeLessThan(far);
    expect(near).toBeLessThan(half);
    expect(z(0.2)).toBe(near);
    expect(Math.abs((OTHERS[1].model as number[])[14])).toBe(far);
  });
});

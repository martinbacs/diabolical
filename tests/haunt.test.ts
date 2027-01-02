import { expect, it } from 'vitest';
import { Haunt, SMOKE, head } from '../game/zone/haunt';

/** Runs along the road and back again, and hands every picture to look. */
const walk = (seed: number, look: (q: ReturnType<Haunt['at']>, x: number, dir: number) => void) => {
  const h = new Haunt(seed);
  let t = 0;
  for (const dir of [1, -1])
    for (let i = 0; i <= 1000; i++) {
      const x = dir > 0 ? i * 4 : 4000 - i * 4;
      look(h.at((t += 1 / 30), x + 60, x, dir), x, dir);
    }
};

it('nothing in the road ever moves further than its drawing holds for', () => {
  for (const seed of [0.1, 0.37, 0.82])
    walk(seed, q => {
      for (let i = 0; i < 6; i++) {
        expect(Math.abs(q.stir[i * 4 + 3])).toBeLessThanOrEqual(1.06);
        if (q.stir[i * 4 + 3]) expect(q.stir[i * 4 + 2]).toBeGreaterThan(10);
      }
      expect(q.ghost[3]).toBeGreaterThanOrEqual(0);
      expect(q.ghost[3]).toBeLessThanOrEqual(1);
    });
});

it('a head only turns while he looks the other way', () => {
  let moved = 0;
  for (const seed of [0.1, 0.37, 0.82]) {
    const was = new Map<number, number>();
    walk(seed, (q, x, dir) => {
      for (let i = 0; i < 3; i++) {
        const [hx, , r, k] = q.stir.slice(i * 4, i * 4 + 4);
        if (!r) continue;
        const before = was.get(hx) ?? 0,
          ahead = (hx - (x + 60) * 0.19 + 60) * dir > 1;
        if (ahead) expect(k).toBeCloseTo(before, 5);
        else if (Math.abs(k - before) > 1e-4) moved++;
        was.set(hx, k);
      }
    });
  }
  expect(moved).toBeGreaterThan(50);
});

it('runs differ, and the face in the smoke comes at most once in each of its places', () => {
  const faces = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8].map(seed => {
    let n = 0,
      on = false;
    walk(seed, q => {
      if (q.ghost[3] > 0 && !on) n++;
      on = q.ghost[3] > 0;
    });
    return n;
  });
  for (const n of faces) expect(n).toBeLessThanOrEqual(SMOKE.at.length);
  expect(new Set(faces).size).toBeGreaterThan(1);
  expect(head(0).x).not.toBe(head(3).x);
});

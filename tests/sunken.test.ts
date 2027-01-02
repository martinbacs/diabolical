import { describe, expect, it } from 'vitest';
import { SUNKEN, Sunken } from '../game/swarm/sunken';
const run = (seed: number, seconds: number, quiet: (t: number) => boolean, walk = 0) => {
  let n = seed;
  const s = new Sunken(() => (n = (n * 16807) % 2147483647) / 2147483647),
    out: { t: number; d: number; k: number }[] = [];
  for (let i = 0; i < seconds * 30; i++) {
    const t = i / 30,
      hx = walk * t,
      [x, z, , k] = s.at(t, hx, 0, quiet(t));
    out.push({ t, d: Math.hypot(x - hx, z), k });
  }
  return out;
};
describe('what lies under the cloth', () => {
  it('leaves the empty beginning alone, then comes now and then, far from him', () => {
    for (let seed = 1; seed < 9; seed++) {
      const r = run(seed * 999, 90, () => true),
        seen = r.filter(q => q.k > 0);
      expect(seen[0].t).toBeGreaterThanOrEqual(SUNKEN.first);
      expect(Math.max(...seen.map(q => q.k))).toBeGreaterThan(0.8);
      expect(seen.length / r.length).toBeLessThan(0.4);
      expect(Math.min(...seen.map(q => q.d))).toBeGreaterThan(150);
    }
  });
  it('comes and goes slowly, and sinks when something else begins', () => {
    const r = run(4242, 120, t => t % 9 < 6, 40);
    for (let i = 1; i < r.length; i++) expect(Math.abs(r[i].k - r[i - 1].k)).toBeLessThan(0.05);
    expect(run(77, 90, () => false).every(q => q.k === 0)).toBe(true);
  });
  it('is gone before he stands on it', () => {
    for (let seed = 1; seed < 9; seed++)
      for (const q of run(seed * 31, 90, () => true, 60)) if (q.d < SUNKEN.shy[0] - 40) expect(q.k).toBeLessThan(0.12);
  });
});

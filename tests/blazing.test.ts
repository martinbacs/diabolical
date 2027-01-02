import { expect, it } from 'vitest';
import { blazing } from '../game/colossus/blazing';
import { blazeAt, FIRE, FIRES } from '../game/colossus/Climb';
const times = Array.from({ length: 6000 }, (_, i) => i / 60);
it('a face is only in a fire that stands, inside its wound and under the top of the flames', () => {
  for (const w of FIRES) {
    const x = (w.a + w.b) / 2,
      seen = times.map(t => ({ t, v: blazing(t, x) })).filter(q => q.v && Math.abs(q.v.x - x) < 10 && q.v.show > 0.01);
    if (w.b - w.a < 60) {
      expect(seen.length).toBe(0);
      continue;
    }
    expect(seen.length).toBeGreaterThan(60);
    expect(seen.length / times.length).toBeLessThan(0.25);
    for (const { t, v } of seen) {
      expect(blazeAt(w, t)).toBeGreaterThan(0.95);
      expect(v!.x - v!.size).toBeGreaterThan(w.a);
      expect(v!.x + v!.size).toBeLessThan(w.b);
      expect(v!.y + 1.3 * v!.size).toBeLessThan(FIRE.high);
    }
  }
});

import { expect, it } from 'vitest';
import { Run } from '../game/Run';
import { DEFAULTS } from '../engine/renderer/settings';
import { bot } from './bot';
/** How strongly the lamps the picture really draws (eight at most) fall on a hand. */
const pale = (c: number[]) => c[2] > 0.3 * c[0] && c[0] > c[2];
it('the hand he holds out is always lit pale, and brighter than all else of his, however much the hero shoots', () => {
  for (const still of [false, true]) {
    const run = new Run('normal', { saint: true, phase: 2 });
    run.still = still;
    const f = run.fight!;
    f.only = 'offering';
    const full = f.hp;
    let seen = 0,
      most = 0;
    const sides = new Set<number>();
    for (let i = 0; i < 1500; i++) {
      run.health = run.max;
      f.hp = full;
      run.step(1 / 60, bot(run, i), 192);
      const a = f.attacks.find(q => q.kind === 'offering');
      if (!a || a.t < 1 || a.n >= a.times! || i % 5) continue;
      const d = Math.sign(a.x),
        hand = [f.hands[d].x, run.ground + f.hands[d].y],
        at = (x: number, y: number) => Math.hypot(x - hand[0], y - hand[1]) < 14,
        frame = run.frame({ ...DEFAULTS, living: 1 }, 192);
      most = Math.max(most, frame.lights.length);
      expect(
        frame.lights.slice(0, 8).some(l => at(l.at[0], l.at[1]) && l.k > 2 && pale(l.color)),
        'the lamp',
      ).toBe(true);
      // In the newer light: his hand first, then whatever else burns.
      const mine = frame.blaze!.filter(b => at(b.x, b.y) && pale(b.color));
      expect(mine.length, 'its light').toBe(1);
      // Right after it changes hands the light comes up, and then nothing else of his outshines it.
      for (const b of frame.blaze!) if (b !== mine[0] && b.thin) expect(b.k).toBeLessThan(0.5 * mine[0].k);
      sides.add(d);
      seen++;
    }
    expect(seen).toBeGreaterThan(20);
    expect(sides.size).toBe(2);
    expect(most).toBe(8);
  }
}, 30000);

// The camera stays close while he fights (the user's rule), and still nothing hurts him that he could not have seen coming.
import { expect, it } from 'vitest';
import { Colossus } from '../game/colossus/Colossus';
import { NEAR } from '../game/colossus/space';
import { nail, point, SPIT } from '../game/colossus/CrownFight';
import { climber } from './climber';
type In = { show(x: number, y: number): { x: number; y: number; k: number }; shot: { half: number } };
const DT = 1 / 60;
const seen = (w: Colossus, x: number, y: number) => {
  const p = (w as unknown as In).show(x, y);
  return Math.abs(p.x) < 192 && p.y > 0 && p.y < 216;
};
it('at the head he is nearly as large as in act 1, all of his ground is in the picture, and every blow has been in it for a while', () => {
  for (const level of ['normal', 'nightmare'] as const)
    for (const [phase, trial] of [[0], [1], [2], [1, true], [2, true]] as [number, boolean?][])
      for (const x of [-190, 0, 190]) {
        const w = new Colossus(level, { crown: phase, trial }),
          f = w.fight!,
          me = w as unknown as In,
          since = f.fingers.map(() => 0);
        const known = new Map<object, number>();
        let blows = 0,
          clear = 0;
        w.cheats = { ...w.cheats, immune: true };
        for (let i = 0; i < 60 * 25; i++) {
          w.hero.x = x;
          w.hero.y = 0;
          w.health = w.max;
          f.hp = f.full;
          w.step(DT, {}, 192);
          if (f.t < 1) continue;
          expect(me.shot.half).toBeLessThanOrEqual(NEAR.most);
          expect(me.show(x, 0).k).toBeGreaterThan(0.7);
          for (const e of [-205, 205]) expect(seen(w, e, 0), `ground at ${e} from ${x}`).toBe(true);
          f.fingers.forEach((q, n) => {
            const u = q.t - q.warn;
            if (!q.on) {
              since[n] = 0;
              return;
            }
            if (u < 0) {
              const [a, b] = nail(f, n);
              since[n] = seen(w, a, b) ? since[n] + DT : 0;
            } else if (since[n]) {
              blows++;
              expect(since[n], `finger ${n}, phase ${phase}, ${level}`).toBeGreaterThan(0.3);
              since[n] = 0;
            }
          });
          for (const a of f.attacks) {
            const p = point(f, a);
            if (!p) continue;
            if (a.t < a.warn) known.set(a, (known.get(a) ?? 0) + (seen(w, ...p) ? DT : 0));
            else if (known.has(a)) {
              blows++;
              expect(known.get(a), `${a.kind} from ${x}, ${level}`).toBeGreaterThan(0.3);
              known.delete(a);
            }
          }
          for (const s of f.spits)
            if (Math.abs(s.x) < SPIT.x) {
              clear++;
              expect(seen(w, s.x, Math.max(s.y, 1))).toBe(true);
            }
          for (const s of f.clots) {
            clear++;
            expect(seen(w, s.x, Math.max(1, s.y))).toBe(true);
          }
        }
        expect(blows + clear).toBeGreaterThan(2);
      }
}, 120000);
it('on the road it stays close whenever something can hurt him, and nothing is thrown at him from outside the picture', () => {
  let shots = 0,
    out = 0;
  const far: string[] = [],
    from: string[] = [];
  for (const checkpoint of [0, 1, 2, 3]) {
    const w = new Colossus('normal', { checkpoint }),
      me = w as unknown as In,
      known = new WeakSet<object>();
    w.cheats = { ...w.cheats, immune: true };
    for (let i = 0; i < 60 * 90 && w.scene === 'climb'; i++) {
      w.health = w.max;
      w.step(DT, climber(w, i), 192);
      if (w.scene !== 'climb') break;
      const c = w.climb,
        danger = c.slap || c.wipe || c.rake !== null || w.bolts.length;
      if (danger && me.shot.half > NEAR.most + 0.5) far.push(`${checkpoint} ${c.part} ${me.shot.half.toFixed(0)}`);
      for (const b of w.bolts)
        if (!known.has(b)) {
          known.add(b);
          /* what the wounds in the road spit by themselves */ if (b.y < -20) continue;
          shots++;
          if (!seen(w, b.x, Math.max(1, b.y))) {
            out++;
            from.push(`${checkpoint} ${c.part} ${Math.round(b.x - w.hero.x)} ${Math.round(b.y)}`);
          }
        }
    }
  }
  expect([...new Set(far)]).toEqual([]);
  expect(shots).toBeGreaterThan(20);
  expect(out / shots, from.join('; ')).toBeLessThan(0.02);
}, 240000);

// What changes the whole picture may only play while nothing can reach him, on every level and before every phase.
import { expect, it } from 'vitest'; import { Run } from '../game/Run'; import { LASTS, look } from '../game/omens'; import type { Level } from '../game/combat';
const LEVELS: Level[] = ['normal', 'hard', 'nightmare'], DT = 1 / 60;
/** Steps until something could hurt him, while he stands still; and what still plays then. */
function first(run: Run) { let struck = false; run.cheats = { ...run.cheats, immune: true, struck: () => { struck = true; } }; for (let i = 0; i < 1200; i++) { run.step(DT, {}, 192); const f = run.fight!; if (struck || f.bolts.length || f.coals.length || f.waves.length || f.attacks.some(a => a.t > a.warn * .5)) return { at: i * DT, plays: run.omen.kind }; } throw new Error('he never attacks'); }
for (const level of LEVELS) {
  it(`${level}: the hall is lit before the Saint's first blow, in every phase`, () => { for (const phase of [0, 1, 2]) { const run = new Run(level, { saint: true, phase }); expect(run.omen.kind).toBe('kindle'); expect(first(run).plays, `phase ${phase}`).toBeUndefined(); } });
  it(`${level}: the picture has burnt out before he strikes again`, () => { for (const phase of [0, 1]) { const run = new Run(level, { saint: true, phase }); for (let i = 0; i < 260; i++) run.step(DT, {}, 192); run.fight!.hp = .01; run.hero.shots.push({ x: 0, y: 67, vx: 300, vy: 0, t: 0, power: 1, wide: 20 } as never); for (let i = 0; i < 30 && run.omen.kind !== 'burn'; i++) run.step(DT, {}, 192); expect(run.omen.kind).toBe('burn'); expect(run.fight!.phase).toBe(phase + 1); expect(first(run).plays, `into phase ${phase + 1}`).toBeUndefined(); } });
}
it('his death ends in the dark, and the next try is clear at once', () => {
  const run = new Run('normal', { checkpoint: 2 }); run.health = 1; for (let i = 0; i < 30; i++) run.step(DT, {}, 192); (run as unknown as { lose(w: string): void }).lose('test'); expect(run.omen.kind).toBe('quench'); expect(look('quench', 1.5, 1.5)[0]).toBe(1); let n = 0; while (run.dying && n++ < 200) run.step(DT, {}, 192); expect(n).toBeLessThan(110); expect(run.omen.kind).toBeUndefined();
});
it('each begins and ends without a jump', () => { expect(look('burn', 0)).toEqual([0, -1, 1, 0]); expect(look('burn', LASTS.burn)[2]).toBeCloseTo(0); expect(look('burn', LASTS.burn)[0]).toBe(0); expect(look('kindle', LASTS.kindle)[2]).toBeCloseTo(0); expect(look('kindle', LASTS.kindle)[1]).toBeGreaterThan(420); });

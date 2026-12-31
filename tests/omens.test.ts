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
import { Colossus } from '../game/colossus/Colossus'; import * as Heart from '../game/colossus/Heart'; import * as Crown from '../game/colossus/CrownFight';
it('act 2: the giant\'s blood has run off before the head or the heart can hurt him again, and the throw is seen', () => {
  for (const level of LEVELS) for (const phase of [0, 1]) for (const heart of [false, true]) {
    const w = new Colossus(level, heart ? { heart: phase } : { crown: phase }); let struck = false; w.cheats = { ...w.cheats, immune: true, struck: () => { struck = true; } }; const fight = () => (w as unknown as { heart: { hp: number; change: number | null; phase: number } }).heart, crown = () => (w as unknown as { fight: { hp: number; phase: number } }).fight;
    for (let i = 0; i < 60; i++) w.step(DT, {}, 192); let n = 0; while (w.omen.kind !== 'flood' && n++ < 4000) { const f = heart ? fight() : crown(); f.hp = Math.min(f.hp, .01); if (n % 6 === 0) for (const [X, Y] of (heart ? Heart.targets(f as never) : Crown.targets(f as never)) as number[][]) { const [x, y] = heart ? Heart.ground(X, Y) : [X, Y]; w.hero.shots.push({ x: heart ? w.hero.x + Heart.way(x, w.hero.x) : x, y, vx: .1, vy: 0, t: 0, power: 1, wide: 20 } as never); } w.step(DT, {}, 192); } expect(w.omen.kind, `${level} ${heart ? 'heart' : 'head'} ${phase}`).toBe('flood'); expect(w.omen.before).toBe(true);
    struck = false; for (let i = 0; i < 140 && w.omen.kind; i++) { w.step(DT, {}, 192); if (heart && fight().change !== null && fight().change! > 1.15) expect(w.omen.kind).toBeUndefined(); } expect(struck).toBe(false); expect(w.omen.kind).toBeUndefined(); if (!heart) expect(crown().phase).toBe(phase + 1);
  }
});

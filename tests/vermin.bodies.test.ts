// The giant's vermin as they are drawn: nobody breaks in any mode, none is too heavy, the whip is drawn where it hurts, and the dead stay for a moment.
import { expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { hatch, type Foe } from '../game/enemies/Brood';
import { Keeper } from '../game/colossus/vermin/bodies';
import { whip, type Pest } from '../game/colossus/vermin/Vermin';
import type { Spot } from '../game/colossus/space';
const MODES: Record<Pest, string[]> = {
    tick: ['crawl', 'dive', 'clench', 'burst', 'out', 'climb'],
    cantor: ['sing', 'throw', 'drink'],
    twin: ['walk', 'pulled', 'rush'],
    glutton: ['waddle', 'gape', 'inhale', 'full', 'belch'],
    sty: ['shut', 'open', 'stare', 'tired'],
    lash: ['stalk', 'rear', 'crack', 'back'],
    molar: ['walk', 'crouch', 'leap', 'land'],
    blister: ['hang', 'float'],
  },
  flat = (x: number): Spot => ({ p: [x, 0, 0], t: [1, 0, 0], u: [0, 1, 0], n: [0, 0, 1] });
const size = (n: string) => {
    const b = readFileSync(`assets/colossus/${n}.bin`);
    return new DataView(b.buffer, b.byteOffset, b.byteLength).getUint32(4, true) * 2;
  },
  born = (kind: Pest) => hatch(3, { kind, x: 50 }, 0);
const seen = (f: Foe, mode: string, t: number, dir = 1) => {
  const k = new Keeper();
  k.step([f], 0.01, 0);
  k.step([f], 3, 0);
  Object.assign(f, { mode, t, dir, aim: [f.x + 80 * dir, 0] });
  return k.draw(flat, [0, 0], 4, 'normal');
};
for (const kind of Object.keys(MODES) as Pest[])
  it(`${kind}: whole in every mode, both ways round, and light enough`, () => {
    for (const m of MODES[kind])
      for (const dir of [1, -1])
        for (const t of [0, 0.02, 0.2, 0.6, 1.4]) {
          const b = seen(born(kind), m, t, dir);
          expect(b.length, m).toBeGreaterThan(0);
          for (const p of b) {
            expect(Array.from(p.model).every(Number.isFinite), `${m} ${t} ${p.mesh}`).toBe(true);
            expect(existsSync(`assets/colossus/${p.mesh}.bin`)).toBe(true);
          }
          expect(
            b.reduce((n, p) => n + size(p.mesh), 0),
            m,
          ).toBeLessThan(60000);
        }
  });
it('the whip is drawn where it hurts', () => {
  for (const dir of [1, -1])
    for (const n of [0, 1]) {
      const f = born('lash');
      f.n = n;
      const b = seen(f, 'crack', 0.2, dir)
        .filter(p => p.mesh === 'p-vert')
        .map(p => [p.model[12], p.model[13]]);
      for (const [x, y] of whip(f, 'normal').slice(1))
        expect(Math.min(...b.map(q => Math.hypot(q[0] - f.x - x, q[1] - y)))).toBeLessThan(1);
    }
});
it('one that was shot falls apart at its joints and the ground takes it, one left behind just goes', () => {
  for (const kind of Object.keys(MODES) as Pest[]) {
    const k = new Keeper(),
      a = born(kind),
      b = { ...born('sty'), id: 4 };
    a.mode = MODES[kind][0];
    k.step([a, b], 1, 0);
    const whole = k.draw(flat, [0, 0], 1, 'normal').filter(m => m.mesh !== 'p-monstrance');
    a.gone = a.slain = true;
    b.gone = true;
    k.step([], 1 / 60, 0);
    const torn = k.draw(flat, [0, 0], 1, 'normal');
    expect(torn.length, kind).toBeGreaterThan(4);
    expect(torn.length, kind).toBeLessThan(whole.length);
    for (let i = 0; i < 60; i++) k.step([], 1 / 60, 0);
    const late = k.draw(flat, [0, 0], 1, 'normal');
    /* Nothing of the dead shines. */ for (const m of late) {
      expect(Array.from(m.model).every(Number.isFinite)).toBe(true);
      expect([m.glow, ...m.heat!]).toEqual([0, 0, 0, 0, 0]);
    }
    for (let i = 0; i < 150; i++) k.step([], 1 / 60, 0);
    expect(k.draw(flat, [0, 0], 1, 'normal'), kind).toEqual([]);
  }
});

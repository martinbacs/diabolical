// The giant's vermin: whoever stands still is hurt, and the answer a player would try on seeing each attack works, on every difficulty.
import { expect, it } from 'vitest';
import { Colossus } from '../game/colossus/Colossus';
import { ARENA } from '../game/colossus/Climb';
import { hatch, heart, type Foe } from '../game/enemies/Brood';
import { STY } from '../game/colossus/vermin/Vermin';
import { ANSWERS } from './vermin.answers';
import type { Keys } from '../game/player/Hero';
import type { Level } from '../game/combat';
import type { Kind } from '../game/zone/level';
const DT = 1 / 60,
  X = ARENA.x,
  LEVELS: Level[] = ['normal', 'hard', 'nightmare'];
function alone(level: Level, kind: Kind, dx: number, y?: number) {
  const w = new Colossus(level, { raised: true, checkpoint: 2 });
  w.climb.wave = 0;
  Object.assign(w.climb, { pause: 1e9, slaps: 1 });
  w.hero.rise(X, 0);
  w.hero.safe = 0;
  w.hero.grounded = true;
  const f = hatch(99, { kind, x: X + dx, y }, X);
  w.foes.push(f);
  if (kind === 'twin') {
    const g = hatch(98, { kind, x: X - dx }, X);
    f.n = 98;
    g.n = 99;
    w.foes.push(g);
  }
  return { w, f };
}
function play(
  level: Level,
  kind: Kind,
  seconds: number,
  keys: (w: Colossus, f: Foe, i: number) => Keys,
  dx = 120,
  y?: number,
) {
  const { w, f } = alone(level, kind, dx, y),
    hits: string[] = [];
  w.cheats = { immune: true, power: 1, breath: false, struck: what => hits.push(what) };
  let i = 0;
  for (; i < seconds * 60 && !f.gone; i++) w.step(DT, keys(w, f, i), 192);
  return { hits, w, f, time: i * DT };
}
const START: Partial<Record<Kind, [number, number?]>> = {
  tick: [120],
  sty: [110],
  lash: [85],
  cantor: [120, 170],
  twin: [115],
  glutton: [120],
  molar: [120],
  blister: [60, 150],
};
for (const kind of Object.keys(ANSWERS) as Kind[]) {
  it(`${kind}: hurts who stands still`, () => {
    for (const l of LEVELS) expect(play(l, kind, 8, () => ({}), ...START[kind]!).hits.length, l).toBeGreaterThan(0);
  });
  it(`${kind}: its plain answer works for half a minute`, () => {
    for (const l of LEVELS) expect(play(l, kind, 30, ANSWERS[kind]!, ...START[kind]!).hits, l).toEqual([]);
  });
  it(`${kind}: can be killed while avoiding it`, () => {
    for (const l of LEVELS) {
      const r = play(
        l,
        kind,
        40,
        (w, f, i) => {
          const o = heart(f);
          return {
            ...ANSWERS[kind]!(w, f, i),
            strike: !!o?.[3],
            aim: o ? [o[0] - w.hero.x, o[1] - w.hero.y - 24] : null,
          };
        },
        ...START[kind]!,
      );
      expect(r.f.slain, l).toBe(true);
      expect(r.time, l).toBeLessThan(20);
    }
  });
}
it('a molar turns shots away with its crown', () => {
  const { w, f } = alone('normal', 'molar', 100);
  for (let i = 0; i < 25; i++) w.step(DT, { strike: true, aim: [100, 8] }, 192);
  expect(f.hp).toBe(6);
  expect(w.heard.some(e => e.kind === 'blocked')).toBe(true);
});
it('a sty with its lids shut cannot be hurt', () => {
  const { w, f } = alone('normal', 'sty', 60);
  for (let i = 0; i < 30; i++) w.step(DT, { strike: true, aim: [60, STY.eye - 24] }, 192);
  expect(f.hp).toBe(9);
});
it('nothing walks into a wound', () => {
  for (const kind of ['tick', 'lash', 'molar'] as Kind[]) {
    const { w, f } = alone('normal', kind, 100);
    const pit = [X + 20, X + 80];
    (w as any).yard.floor = (x: number) => (x > pit[0] && x < pit[1] ? -Infinity : 0);
    for (let i = 0; i < 60 * 6; i++) {
      w.step(DT, {}, 192);
      if (f.mode !== 'leap' && f.mode !== 'dive')
        expect(f.x > pit[0] + 2 && f.x < pit[1] - 2, `${kind} ${f.mode}`).toBe(false);
    }
    expect(f.gone, kind).toBeFalsy();
  }
});

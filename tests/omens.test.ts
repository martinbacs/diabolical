// What changes the whole picture may only play while nothing can reach him, on every level and before every phase.
import { expect, it } from 'vitest';
import { Run } from '../game/Run';
import { LASTS as LASTING } from '../game/bosses/Tearing';
import { LASTS, look } from '../game/omens';
import { BLOW, Omen } from '../game/omens';
import { swing } from '../engine/renderer/Renderer';
import { FORMS, SNAP, formAt } from '../game/bosses/PelvicSaint';
import type { Level } from '../game/combat';
const LEVELS: Level[] = ['normal', 'hard', 'nightmare'],
  DT = 1 / 60;
/** Steps until something could hurt him, while he stands still; and what still plays then. */
function first(run: Run) {
  let struck = false;
  run.cheats = {
    ...run.cheats,
    immune: true,
    struck: () => {
      struck = true;
    },
  };
  for (let i = 0; i < 1200; i++) {
    run.step(DT, {}, 192);
    const f = run.fight!;
    if (struck || f.bolts.length || f.coals.length || f.waves.length || f.attacks.some(a => a.t > a.warn * 0.5))
      return { at: i * DT, plays: run.omen.kind };
  }
  throw new Error('he never attacks');
}
for (const level of LEVELS) {
  it(`${level}: the hall is lit before the Saint's first blow, in every phase`, () => {
    for (const phase of [0, 1, 2]) {
      const run = new Run(level, { saint: true, phase });
      expect(run.omen.kind).toBe('kindle');
      expect(first(run).plays, `phase ${phase}`).toBeUndefined();
    }
  });
  it(`${level}: he has been broken open before he strikes again`, () => {
    for (const phase of [0, 1]) {
      const run = new Run(level, { saint: true, phase });
      for (let i = 0; i < 260; i++) run.step(DT, {}, 192);
      run.fight!.hp = 0.01;
      run.hero.shots.push({ x: 0, y: 67, vx: 300, vy: 0, t: 0, power: 1, wide: 20 } as never);
      // For his last body he tears his hall down first.
      for (let i = 0; i < (phase ? 300 : 30) && run.omen.kind !== 'split'; i++) run.step(DT, {}, 192);
      expect(run.omen.kind).toBe('split');
      expect(run.fight!.phase).toBe(phase + 1);
      expect(first(run).plays, `into phase ${phase + 1}`).toBeUndefined();
    }
  });
}
it('his death ends in the dark, and the next try is clear at once', () => {
  const run = new Run('normal', { checkpoint: 2 });
  run.health = 1;
  for (let i = 0; i < 30; i++) run.step(DT, {}, 192);
  (run as unknown as { lose(w: string): void }).lose('test');
  expect(run.omen.kind).toBe('last');
  expect(look('last', 1.5, 1.5)[1]).toBe(0);
  let n = 0;
  while (run.dying && n++ < 200) run.step(DT, {}, 192);
  expect(n).toBeLessThan(110);
  expect(run.omen.kind).toBeUndefined();
});
it('each begins and ends without a jump', () => {
  for (const [k, end] of [
    [Turns.blind(0, [0, 0], [9, 9], 1, false), false],
    [Turns.blind(LASTS.blind, [0, 0], [9, 9], 1, false), true],
    [Turns.bare(0, false), false],
    [Turns.bare(LASTS.bare, false), true],
    [Turns.drink(0, false, 1, false), false],
    [Turns.drink(LASTS.drink, false, 1, false), true],
    [Turns.drink(0, true, 1, false), false],
    [Turns.drink(LASTS.drink, true, 1, false), true],
  ] as const) {
    expect(k.k[0]).toBeCloseTo(0);
    if (end) expect(k.k[1]).toBeLessThan(0.03);
  }
  expect(look('kindle', LASTS.kindle)[2]).toBeCloseTo(0);
  expect(look('kindle', LASTS.kindle)[1]).toBeGreaterThan(420);
});
import { Colossus } from '../game/colossus/Colossus';
import * as Heart from '../game/colossus/Heart';
import * as Crown from '../game/colossus/CrownFight';
import * as Turns from '../game/colossus/Turns';
import { ACROSS, HANG } from '../game/colossus/Depths';
/** Shoots the head or the heart out of a phase, and hands back the zone in the step where it broke. */
function broken(level: Level, heart: boolean, phase: number, onHit = () => {}) {
  const w = new Colossus(level, heart ? { heart: phase } : { crown: phase }),
    f = (w as unknown as { heart: Heart.Fight | null }).heart ?? (w as unknown as { fight: Crown.Fight }).fight;
  w.cheats = { ...w.cheats, immune: true, struck: onHit };
  for (let i = 0; i < 60; i++) w.step(DT, {}, 192);
  let n = 0;
  while (!w.omen.kind && n++ < 4000) {
    f.hp = Math.min(f.hp, 0.01);
    if (heart) for (const v of (f as Heart.Fight).vessels) if (v.live && v.plant === null) v.grown = 0;
    if (n % 6 === 0)
      for (const [X, Y] of (heart ? Heart.targets(f as never) : Crown.targets(f as never)) as number[][]) {
        const [x, y] = heart ? Heart.ground(X, Y) : [X, Y];
        w.hero.shots.push({
          x: heart ? w.hero.x + Heart.way(x, w.hero.x) : x,
          y,
          vx: 0.1,
          vy: 0,
          t: 0,
          power: 1,
          wide: 20,
        } as never);
      }
    w.heard.length = 0;
    w.step(DT, {}, 192);
  }
  return { w, f };
}
it('act 2: every change of the head and the heart is its own, and nothing can hurt him until it is over', () => {
  for (const level of LEVELS)
    for (const phase of [0, 1])
      for (const heart of [false, true]) {
        let struck = false;
        const kind = heart ? 'drink' : phase ? 'bare' : 'blind',
          { w, f } = broken(level, heart, phase, () => {
            struck = true;
          });
        expect(w.omen.kind, `${level} ${heart} ${phase}`).toBe(kind);
        expect(w.heard.map(e => e.kind)).toContain(heart && phase ? 'throb' : kind);
        expect(w.heard.map(e => e.kind)).not.toContain('eyeBurst');
        struck = false;
        let n = 0,
          seen = true;
        while (w.omen.kind && n++ < 260) {
          w.step(DT, {}, 192);
          if (n % 6 === 0) {
            const q = w.frame({ animFps: 15 } as never, 192);
            seen &&= q.sprites.length > 0 && Math.abs(q.focus[0]) < 192 && q.focus[1] > 0 && q.focus[1] < 216;
          }
          if (!heart && (f as Crown.Fight).change <= 0) expect((f as Crown.Fight).attacks.length).toBe(0);
        }
        expect(struck).toBe(false);
        expect(seen, `he is in the picture, ${kind} ${phase}`).toBe(true);
        expect(w.omen.kind).toBeUndefined();
        expect(f.phase).toBe(phase + 1);
        if (heart) expect((f as Heart.Fight).attacks.length).toBe(0);
      }
});
it("the heart's beat comes before the throw, and its light lasts until he has landed", () => {
  expect(Turns.DRINK).toBeLessThan(HANG);
  expect(LASTS.drink).toBeGreaterThan(HANG + ACROSS);
});
it('the heart never flickers: at most three beats in any second', () => {
  for (const a of Turns.BEATS) expect(Turns.BEATS.filter(b => b >= a && b < a + 1).length).toBeLessThanOrEqual(3);
});
it('the head has another face after each change, and the old one burns off the new one', () => {
  const faces = (phase: number) => {
    const { w } = broken('normal', false, phase),
      at = () =>
        w
          .frame({ animFps: 15 } as never, 192)
          .scene!.meshes.filter(m => m.mesh.startsWith('skull'))
          .map(m => m.mesh),
      list: string[][] = [at()];
    for (let i = 0; i < 200; i++) {
      w.step(DT, {}, 192);
      if (i % 4 === 0) list.push(at());
    }
    return list;
  };
  const a = faces(0);
  expect(a[0]).toEqual(['skull']);
  expect(a[a.length - 1]).toEqual(['skull-torn']);
  const b = faces(1);
  expect(b.some(m => m.includes('skull-bare') && m.includes('skull-torn'))).toBe(true);
  expect(b[b.length - 1]).toEqual(['skull-bare']);
});
it('without flashes for whoever asked for less motion: nothing in act 2 comes up at once', () => {
  const light: [string, (t: number) => number][] = [
    ['blind', t => Turns.blind(t, [0, 0], [9, 9], 1, true).k[1]],
    ['bare', t => Turns.bare(t, true).k[1]],
    ['drink', t => Turns.drink(t, false, 1, true).m![3]],
    ['throb', t => Turns.drink(t, true, 1, true).m![3]],
  ];
  for (const [name, at] of light) {
    let jump = 0,
      most = 0;
    for (let t = 0; t < 3.3; t += DT) {
      jump = Math.max(jump, at(t + DT) - at(t));
      most = Math.max(most, at(t));
    }
    expect(jump, name).toBeLessThan(0.05);
    expect(most, name).toBeLessThan(0.7);
  }
});
it('the Saint is another in every phase, and becomes it in one blow, while his own light blinds', () => {
  for (const phase of [1, 2]) {
    expect(formAt(phase, 0)).toEqual(FORMS[phase - 1]);
    expect(formAt(phase, SNAP.at + SNAP.takes).char).toBeCloseTo(FORMS[phase].char);
    for (const k of ['open', 'char', 'crown', 'pale'] as const) expect(formAt(phase)[k]).toBeCloseTo(FORMS[phase][k]);
    expect(FORMS[phase].char - FORMS[phase - 1].char).toBeGreaterThan(0.3);
  }
  // His hands say what they do by their colour: none of it may touch them.
  for (const phase of [0, 1, 2]) {
    const run = new Run('nightmare', { saint: true, phase }),
      look = { animFps: 15 } as never;
    let most = 0;
    for (let i = 0; i < 900; i++) {
      run.health = run.max;
      run.step(DT, {}, 192);
      if (i % 5) continue;
      const f = run.frame(look, 192),
        body = f.pieces.filter(p => p.piece !== 'fore');
      most = Math.max(most, f.foes!.n);
      expect(f.pieces.filter(p => p.piece === 'fore').every(p => !p.char)).toBe(true);
      expect(body.some(p => p.char)).toBe(phase > 0);
    }
    expect(most).toBeLessThan(400);
  }
});
it('he breaks with a sound of his own, on time, and the camera is back before he strikes', () => {
  const run = new Run('normal', { saint: true, phase: 0 });
  for (let i = 0; i < 260; i++) run.step(DT, {}, 192);
  run.fight!.hp = 0.01;
  run.hero.shots.push({ x: 0, y: 67, vx: 300, vy: 0, t: 0, power: 1, wide: 20 } as never);
  run.heard.length = 0;
  let t = 0,
    snapped = 0,
    leant = 0,
    home = 0;
  for (let i = 0; i < 200; i++) {
    run.step(DT, {}, 192);
    if (run.omen.kind === 'split') t += DT;
    const f = run.frame({ animFps: 60 } as never, 192),
      o = f.orbit;
    if (!snapped && t > 0 && run.fight!.change > 0 && formAt(1, 2 - run.fight!.change).char > 0.3) snapped = t;
    if (o) {
      leant = Math.max(leant, Math.abs(o.x));
      home = t;
      /* the hero never leaves the picture */ expect(
        Math.abs(swing(o, run.hero.x, run.ground + 24, 58)[0] - o.at[0]),
      ).toBeLessThan(192 / o.zoom - 6);
    }
  }
  expect(run.heard.map(e => e.kind)).toContain('split');
  expect(run.heard.map(e => e.kind)).not.toContain('break');
  expect(Math.abs(snapped - BLOW)).toBeLessThan(0.09);
  expect(leant).toBeGreaterThan(50);
  expect(home).toBeLessThan(2);
});
it('there is no flash for whoever asked for less motion', () => {
  const o = new Omen();
  o.start('split');
  let most = 0,
    jump = 0,
    was = 0;
  for (let i = 0; i < 140; i++) {
    o.step(DT);
    const d = o.dress([0, 0], [1, 0.2, 0.1], true).omen;
    if (!d) break;
    const now = d.k[1] * d.m![0];
    most = Math.max(most, now);
    jump = Math.max(jump, now - was);
    was = now;
  }
  expect(most).toBeLessThan(0.45);
  expect(jump).toBeLessThan(0.03);
});
it('he tears his hall down for his last body, in time with its sounds, and it stays down', () => {
  const look = { animFps: 15 } as never,
    run = new Run('normal', { saint: true, phase: 1 });
  let struck = false;
  for (let i = 0; i < 260; i++) run.step(DT, {}, 192);
  expect(run.frame(look, 192).torn).toBeUndefined();
  run.fight!.hp = 0.01;
  run.hero.shots.push({ x: 0, y: 67, vx: 300, vy: 0, t: 0, power: 1, wide: 20 } as never);
  for (let i = 0; i < 30 && run.fight!.phase < 2; i++) run.step(DT, {}, 192);
  run.health = run.max;
  run.cheats = { ...run.cheats, immune: true, struck: () => (struck = true) };
  const kinds: string[] = run.heard.map(e => e.kind);
  run.heard.length = 0;
  let flying = 0;
  for (let i = 0; i < LASTING * 60; i++) {
    run.step(DT, {}, 192);
    const f = run.frame(look, 192);
    flying = Math.max(flying, f.torn!.n);
    expect(f.torn!.data.every(Number.isFinite)).toBe(true);
    expect(run.fight!.attacks.length).toBe(0);
  }
  kinds.push(...run.heard.map(e => e.kind));
  expect(kinds).toContain('tearing');
  expect(kinds).toContain('split');
  expect(kinds).not.toContain('break');
  expect(struck).toBe(false);
  expect(flying).toBeGreaterThan(150);
  expect(flying).toBeLessThan(400);
  for (let i = 0; i < 60; i++) run.step(DT, {}, 192);
  const after = run.frame(look, 192).torn!;
  expect(after.n).toBe(0);
  expect(after.gone.every(v => v === 1)).toBe(true);
  // Who dies there, or starts there, finds it torn down.
  expect(new Run('normal', { saint: true, phase: 2 }).frame(look, 192).torn!.gone.every(v => v === 1)).toBe(true);
});

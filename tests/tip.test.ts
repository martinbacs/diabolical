// The heart's second change: the giant falls with him inside, and the last form is fought on what was the ceiling.
import { expect, it } from 'vitest';
import { Colossus } from '../game/colossus/Colossus';
import * as Heart from '../game/colossus/Heart';
import * as Tip from '../game/colossus/Tip';
const DT = 1 / 60,
  look = { animFps: 15 } as never;
/** In the step in which a form breaks. */
function broken(still = false, x = 0, phase = 1) {
  const w = new Colossus('normal', { heart: phase }),
    f = (w as unknown as { heart: Heart.Fight }).heart;
  w.still = still;
  let struck = false;
  w.cheats = { ...w.cheats, immune: true, struck: () => (struck = true) };
  w.hero.x = x;
  for (let i = 0; i < 180; i++) w.step(DT, {}, 192);
  for (let n = 0; f.change === null && n < 4000; n++) {
    f.hp = Math.min(f.hp, 0.01);
    if (n % 6 === 0)
      for (const [X, Y] of Heart.targets(f as never) as number[][]) {
        const [q, y] = Heart.ground(X, Y);
        w.hero.shots.push({
          x: w.hero.x + Heart.way(q, w.hero.x),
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
  expect(f.change).not.toBeNull();
  struck = false;
  return { w, f, hurt: () => struck };
}
it('two beats, silence, one blow, and nothing can hurt him until it is over', () => {
  for (const still of [false, true]) {
    const { w, f, hurt } = broken(still, 300),
      heard: [string, number][] = [];
    let n = 0;
    while (Tip.at(f) !== null && n++ < 900) {
      const t = Tip.at(f)!;
      if (t < Tip.AT.end - 0.7) expect(w.song).toBeNull();
      w.heard.length = 0;
      w.step(DT, {}, 192);
      for (const e of w.heard) heard.push([e.kind, t]);
      expect(f.attacks.length).toBe(0);
      if (n % 6) continue;
      const q = w.frame(look, 192);
      expect(q.sprites.length, `at ${t.toFixed(2)}`).toBeGreaterThan(0);
      expect(Math.abs(q.focus[0]), `at ${t.toFixed(2)}`).toBeLessThan(192);
      expect(q.focus[1]).toBeGreaterThan(0);
      expect(q.focus[1]).toBeLessThan(216);
    }
    expect(n * DT).toBeCloseTo(Tip.AT.end, 1);
    expect(hurt()).toBe(false);
    expect(
      heard.filter(([k]) => ['pump', 'giantFall', 'giantCrash', 'eyeOpen', 'heartRoar'].includes(k)).map(([k]) => k),
    ).toEqual(['pump', 'pump', 'giantFall', 'giantCrash', 'eyeOpen', 'heartRoar']);
    // While nothing weighs anything there is not a sound.
    expect(heard.filter(([, t]) => t > Tip.AT.loose && t < Tip.AT.blow - 0.05)).toEqual([]);
    expect(f.phase).toBe(2);
    expect(w.song).toBe('boss');
    expect(w.hero.y).toBe(0);
    expect(w.hero.flung).toBe(false);
  }
});
it('the room is another for good, and his hands are not: right is still right', () => {
  const torn = (w: Colossus) => w.frame(look, 192).scene!.meshes.filter(m => m.mesh === 'breach').length,
    runs = (w: Colossus) => {
      const x = w.hero.x;
      for (let i = 0; i < 12; i++) w.step(DT, { right: true }, 192);
      expect(w.hero.x).toBeGreaterThan(x);
      expect(w.place(x + 20, 0)[0]).toBeGreaterThan(w.place(x, 0)[0]);
    };
  const { w, f } = broken();
  expect(torn(w)).toBe(0);
  while (Tip.at(f) !== null) w.step(DT, {}, 192);
  expect(torn(w)).toBe(4);
  runs(w);
  for (let i = 0; i < 600; i++) w.step(DT, {}, 192);
  expect(torn(w)).toBe(4);
  // Also for whoever begins there again.
  const again = new Colossus('normal', { heart: 2 });
  again.step(DT, {}, 192);
  expect(torn(again)).toBe(4);
  runs(again);
});
it('holding jump goes to the blow; a press does not, nor one held from before', () => {
  const { w, f } = broken();
  for (let i = 0; i < 60; i++) w.step(DT, { jump: true }, 192);
  expect(Tip.at(f)).toBeLessThan(1.2);
  w.step(DT, {}, 192);
  w.heard.length = 0;
  w.step(DT, { jump: true }, 192);
  for (let i = 0; i < 3; i++) w.step(DT, {}, 192);
  expect(Tip.at(f)).toBeLessThan(2);
  for (let i = 0; i < 80; i++) w.step(DT, { jump: true }, 192);
  for (let i = 0; i < 3; i++) w.step(DT, {}, 192);
  expect(Tip.at(f)).toBeGreaterThan(Tip.AT.blow);
  expect(w.heard.map(e => e.kind)).toContain('giantCrash');
  expect(w.heard.map(e => e.kind)).not.toContain('giantFall');
});
it('for whoever asked for less motion he does not turn over, and the light comes slowly', () => {
  let jump = 0;
  for (let t = 0; t < Tip.AT.end; t += DT) {
    expect(Tip.tumble(t, true)).toBe(0);
    jump = Math.max(jump, Tip.shone(t + DT, true) - Tip.shone(t, true));
  }
  expect(jump).toBeLessThan(0.05);
});
it('he stays in the picture wherever in the room he stands when a form breaks', () => {
  for (const phase of [0, 1])
    for (const x of [-1200, 0, 300, 900]) {
      const { w, f } = broken(false, x, phase);
      let far = 0;
      for (let n = 0; f.change !== null && n < 900; n++) {
        w.step(DT, {}, 192);
        if (n % 6 === 0) far = Math.max(far, Math.abs(w.frame(look, 192).focus[0]));
      }
      expect(far, `form ${phase} at ${x}`).toBeLessThan(120);
    }
});

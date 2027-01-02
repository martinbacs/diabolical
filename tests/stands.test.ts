// The giant stands up between the head's second and last form: game/colossus/Stands.ts.
import { expect, it } from 'vitest';
import { Colossus } from '../game/colossus/Colossus';
import * as Crown from '../game/colossus/CrownFight';
import * as Stands from '../game/colossus/Stands';
import type { V3 } from '../game/colossus/space';
const DT = 1 / 60,
  LOOK = { animFps: 15 } as never;
/** Beaten by a shot of his, as in the game. */
function shot(still = false) {
  const w = new Colossus('normal', { crown: 1 });
  w.still = still;
  for (let n = 0; w.tall === null && n < 3000; n++) {
    const h = w.hero,
      f = w.fight!,
      face = (w as unknown as { face: { hole(f: Crown.Fight): V3 | null; eye(f: Crown.Fight): V3 } }).face,
      [x, y] = (w as unknown as { seen(p: V3): [number, number] }).seen(face.hole(f) ?? face.eye(f));
    f.hp = Math.min(f.hp, 1);
    w.health = w.max;
    w.step(DT, { aim: [x - h.x, y - h.y - 24], strike: true }, 192);
  }
  expect(w.tall).not.toBeNull();
  expect(w.heard.map(e => e.kind)).toContain('stands');
  expect(w.heard.filter(e => e.kind === 'phase').length).toBe(0);
  w.heard.length = 0;
  return w;
}
const eye = (w: Colossus) => w.camera.eye as V3;
it('nothing can hurt him while it stands up, no heart comes back, and the fight waits until it is over', () => {
  const w = shot(),
    f = w.fight!;
  const had = (w.health = 1);
  expect(w.song).toBeNull();
  let n = 0;
  while (w.rising && n++ < 2000) {
    expect(f.attacks.length).toBe(0);
    expect(w.hero.shots.length).toBe(0);
    w.step(DT, { left: true, strike: true }, 192);
    expect(w.health).toBe(had);
  }
  expect(n * DT).toBeGreaterThan(Stands.DONE - 0.5);
  expect(n * DT).toBeLessThan(Stands.DONE + 1);
  expect(f.change).toBeLessThan(0.05);
  expect(f.phase).toBe(2);
  expect(w.heard.map(e => e.kind)).toEqual(expect.arrayContaining(Stands.SOUNDS.map(s => s[1])));
  expect(w.song).toBe('boss');
  expect(w.heard.filter(e => e.kind === 'phase').length, 'named when it is over').toBe(1);
  for (let i = 0; i < 400 && !f.attacks.length; i++) w.step(DT, {}, 192);
  expect(f.attacks.length).toBeGreaterThan(0);
});
it('holding jump has it over, but not the jumps he makes', () => {
  const w = shot();
  for (let i = 0; i < 60; i++) w.step(DT, { jump: true }, 192);
  expect(w.tall!).toBeLessThan(1.5);
  w.step(DT, {}, 192);
  for (let i = 0; i < 20; i++) w.step(DT, { jump: true }, 192);
  w.step(DT, {}, 192);
  expect(w.tall!).toBeLessThan(1.5);
  for (let i = 0; i < 80; i++) w.step(DT, { jump: true }, 192);
  expect(w.tall!).toBeGreaterThanOrEqual(Stands.SKIPPED);
  expect(w.heard.map(e => e.kind)).toContain('standLook');
  for (let i = 0; i < 90; i++) w.step(DT, {}, 192);
  expect(w.rising).toBe(false);
});
it('the camera never jumps, into it, through it or back into the fight', () => {
  const w = shot();
  let was = eye(w).slice(),
    most = 0;
  for (let i = 0; i < (Stands.DONE + 0.5) * 60; i++) {
    w.step(DT, {}, 192);
    const e = eye(w),
      d = Math.hypot(e[0] - was[0], e[1] - was[1], e[2] - was[2]),
      t = w.tall!;
    if (t < Stands.BLOW - 0.2 || t > Stands.END - 0.9) most = Math.max(most, d);
    expect(d, `${t}`).toBeLessThan(190);
    was = e.slice();
  }
  expect(most).toBeLessThan(25);
});
it('the last form is fought up there: the world stays far below, also when he starts there, and it kneels again only on the way up', () => {
  const ground = (w: Colossus) => w.frame(LOOK, 192).scene!;
  const low = new Colossus('normal', { crown: 1 }),
    high = new Colossus('normal', { crown: 2 });
  for (const w of [low, high]) for (let i = 0; i < 120; i++) w.step(DT, {}, 192);
  expect(ground(high).fog[0]).toBeLessThan(ground(low).fog[0] - 3000);
  const names = (w: Colossus) => ground(w).meshes.map(m => m.mesh);
  expect(names(low)).toContain('body');
  expect(names(high)).not.toContain('body');
  expect(names(high)).toEqual(expect.arrayContaining(['trunk', 'skull-bare']));
  expect(names(high)).not.toContain('robe');
  const f = high.fight!;
  while (f.change > 0) high.step(DT, {}, 192);
  Crown.wound(f, 1e6);
  for (let i = 0; i < 400 && high.scene === 'crown'; i++) high.step(DT, {}, 192);
  expect(high.scene).toBe('swallow');
  high.step(DT, {}, 192);
  expect(names(high)).toEqual(expect.arrayContaining(['trunk', 'thigh', 'veil']));
});
it('whoever asked for less motion sees standing pictures, with the dark between them', () => {
  const w = shot(true);
  let was = eye(w).slice();
  for (let i = 0; i < Stands.END * 60; i++) {
    w.step(DT, {}, 192);
    const e = eye(w),
      d = Math.hypot(e[0] - was[0], e[1] - was[1], e[2] - was[2]);
    if (d > 25) expect(w.frame(LOOK, 192).fade).toBeGreaterThan(0.95);
    was = e.slice();
  }
});

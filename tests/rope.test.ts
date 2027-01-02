// In store: the skipping rope on the raised arm: when it hurts, when the others come, and where a new try begins.
import { expect, it } from 'vitest';
import { Colossus } from '../game/colossus/Colossus';
import { ARENA, HALF } from '../game/colossus/Climb';
import { TWIN, rope } from '../game/colossus/vermin/Stars';
import { hatch } from '../game/enemies/Brood';
import { climber } from './climber';
const DT = 1 / 60,
  CHEATS = { immune: true, power: 0, breath: false };
/** At the raised arm, with the hand already past and the rope next. */
function half() {
  const w = new Colossus('normal', { raised: true, checkpoint: 2 });
  Object.assign(w.climb, { since: HALF, swept: true, turn: ARENA.turn });
  w.cheats = { ...CHEATS };
  return w;
}
it('hurts when it is seen to lie on the ground, and only then', () => {
  const a = hatch(1, { kind: 'twin', x: -80 }, 0),
    b = hatch(2, { kind: 'twin', x: 80 }, 0);
  for (let i = 0; i < 400; i++) {
    a.from[0] = i / 400;
    const r = rope(a, b),
      y = r.points[7][1];
    if (r.bites) expect(y).toBeLessThan(7);
    if (y < 3.5) expect(r.bites).toBe(true);
    if (r.bites) expect(r.heat).toBeGreaterThan(0.3);
    if (!r.bites && i > 220) expect(r.heat).toBeLessThan(0.45);
  }
});
it('the slap in its sound comes when it meets the ground', () => {
  const w = half();
  let call = 0,
    slaps = 0;
  for (let i = 0; i < 60 * 14; i++) {
    w.step(DT, w.hero.x < ARENA.x ? { right: true } : {}, 192);
    if (w.heard.some(e => e.kind === 'ropeSwing')) call = i;
    if (w.heard.some(e => e.kind === 'ropeSlap')) {
      slaps++;
      expect(Math.abs((i - call) * DT - TWIN.slap)).toBeLessThan(0.03);
    }
    w.heard.length = 0;
  }
  expect(slaps).toBeGreaterThan(3);
});
it('the rope comes alone, from outside the picture, and the others one at a time once he has its beat', () => {
  const w = half(),
    seen = new Map<number, string>();
  let first = 0,
    swings = 0;
  const air: { t: number; swings: number }[] = [];
  for (let i = 0; i < 60 * 24; i++) {
    w.step(DT, w.hero.x < ARENA.x ? { right: true } : {}, 192);
    swings += +w.heard.some(e => e.kind === 'ropeSlap');
    w.heard.length = 0;
    for (const f of w.foes)
      if (!seen.has(f.id)) {
        seen.set(f.id, f.kind);
        first ||= i;
        expect(Math.abs(f.x - ARENA.x)).toBeGreaterThan(228);
        if (f.kind === 'cantor') air.push({ t: (i - first) * DT, swings });
      }
  }
  expect([...seen.values()]).toEqual(['twin', 'twin', 'cantor', 'cantor']);
  expect(air[0].swings).toBeGreaterThanOrEqual(4);
  expect(air[1].t - air[0].t).toBeGreaterThan(5);
});
it('whoever dies after the arm has risen does not see it rise again', () => {
  const die = (w: Colossus) => {
    w.cheats = { ...CHEATS, immune: false };
    for (let i = 0; i < 60 * 30 && w.checkpoint === 2 && !w.heard.some(e => e.kind === 'respawn'); i++) {
      w.health = Math.min(w.health, 1);
      if (i === 1) w.hero.rise(1039, -90); // into the wound behind him
      w.step(DT, {}, 192);
    }
  };
  for (const wave of [1, 2, 3, 4, 5]) {
    const w = new Colossus('normal', { raised: true, checkpoint: 2 });
    Object.assign(w.climb, { wave, turn: 3, swept: wave >= HALF });
    die(w);
    expect(w.climb.turn).toBe(ARENA.turn);
    w.heard.length = 0;
    w.cheats = { ...CHEATS };
    let calm = 0;
    for (let i = 0; i < 60 * 12 && !w.foes.length; i++, calm += DT)
      w.step(DT, w.hero.x < ARENA.x ? { right: true } : {}, 192);
    expect(
      w.heard.some(e => e.kind === 'worldTurn'),
      `wave ${wave}`,
    ).toBe(false);
    expect(w.climb.wave).toBe(wave >= HALF ? HALF : 1);
    expect(w.climb.wipe).toBe(null);
    expect(calm).toBeGreaterThan(0.9);
  }
});
it('the first time the arm rises, nobody comes before the picture is back and he has stood still a moment', () => {
  const w = new Colossus('normal', { raised: true, checkpoint: 2 });
  w.cheats = { immune: true, power: 1, breath: false };
  let checked = false;
  for (let i = 0; i < 60 * 90 && !checked; i++) {
    w.step(DT, climber(w, i), 192);
    if (w.climb.turn > 0 && w.foes.length) {
      expect(w.climb.turn).toBeGreaterThan(6.7);
      checked = true;
    }
  }
  expect(checked).toBe(true);
});

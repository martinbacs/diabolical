// The big ones of each road: they take a while, there is a good reason to go for them first, and a clear place to aim at.
import { expect, it } from 'vitest';
import { Run } from '../game/Run';
import { MATRON, hatch, heart, ribs, type Foe } from '../game/enemies/Brood';
import { Colossus } from '../game/colossus/Colossus';
import { ARENA } from '../game/colossus/Climb';
import { Horde, CHARGE, type Prey } from '../game/swarm/Horde';
import { MIGHT, NUKE, WEAPONS } from '../game/weapons';
import { AMBUSHES, FLARE, flare } from '../game/zone/level';
import type { Keys } from '../game/player/Hero';
import type { Level } from '../game/combat';
const DT = 1 / 60,
  LEVELS: Level[] = ['normal', 'hard', 'nightmare'],
  second = (WEAPONS.rifle.power / WEAPONS.rifle.gap) * MIGHT.mobs;
/** One matron on an empty road. */
function alone(level: Level, dx = 130) {
  const r = new Run(level, { checkpoint: 3 }),
    hits: string[] = [];
  r.hero.x = 1800;
  r.hero.y = 0;
  r.hero.grounded = true;
  r.hero.safe = 0;
  Object.assign(r, { coming: [], fought: 1 });
  r.cheats = {
    ...r.cheats,
    immune: true,
    struck: w => {
      hits.push(w);
    },
  };
  const f = hatch(900, { kind: 'matron', x: 1800 + dx }, 1800);
  (r.foes as Foe[]).push(f);
  return { r, f, hits };
}
const at = (r: Run, f: Foe): Keys => {
  const o = heart(f)!;
  return { strike: true, aim: [o[0] - r.hero.x, o[1] - r.hero.y - 24] };
};
it('each takes the rifle two to three seconds of nothing else, and a nuke does not take them', () => {
  const m = hatch(1, { kind: 'matron', x: 0 }, 9).hp,
    g = hatch(1, { kind: 'glutton', x: 0 }, 9).hp,
    h = new Horde('normal', 1).add('ram', 0, 0).hp;
  for (const hp of [m, g]) {
    expect(hp / second).toBeGreaterThan(2);
    expect(hp / second).toBeLessThan(3);
  }
  expect(h / second).toBeGreaterThan(1.5);
  for (const hp of [m, g, h]) expect(hp).toBeGreaterThan(NUKE.small * 2);
});
it('he meets the matron alone first', () => {
  const waves = AMBUSHES[0].waves.filter(w => w.some(s => s.kind === 'matron'));
  expect(waves.length).toBe(1);
  expect(waves[0].length).toBe(1);
});
it('she bears children on cords, never more than three, and they die with her', () => {
  const { r, f } = alone('normal', 180);
  let most = 0;
  for (let i = 0; i < 60 * 14; i++) {
    r.step(DT, {}, 192);
    most = Math.max(most, r.foes.filter(k => k.tied === 900).length);
  }
  expect(most).toBe(MATRON.most);
  for (let i = 0; i < 60 * 8 && !f.gone; i++) r.step(DT, at(r, f), 192);
  expect(f.slain).toBe(true);
  for (let i = 0; i < 3; i++) r.step(DT, {}, 192);
  expect(r.foes.length).toBe(0);
});
it('her hands hit who stands before her, and not who leaps them or steps back in time', () => {
  for (const l of LEVELS)
    for (const how of ['stand', 'leap', 'back'] as const) {
      const { r, f, hits } = alone(l, 50);
      f.cool = 99;
      let seen = false;
      for (let i = 0; i < 60 * 3; i++) {
        const left = MATRON.rear * (l === 'normal' ? 1 : l === 'hard' ? 0.9 : 0.8) - f.t,
          up = f.mode === 'rear';
        seen ||= up;
        if (seen && f.mode === 'walk') break;
        r.step(
          DT,
          how === 'leap'
            ? { jump: (up && left < 0.2) || (!r.hero.grounded && r.hero.vy > 0) }
            : how === 'back'
              ? { left: up }
              : {},
          192,
        );
      }
      expect(seen).toBe(true);
      expect(hits.includes("The matron's hands"), `${l} ${how} ${hits} ${f.mode} ${f.x} ${r.hero.x}`).toBe(
        how === 'stand',
      );
    }
});
it('her bared womb takes twice as much, and her bones stop every shot from end to end', () => {
  const { r, f } = alone('normal', 60);
  f.cool = 99;
  let last: (typeof r.hero.shots)[number];
  const shot = (x: number, y: number) => {
    const was = f.hp;
    last = { x, y, vx: 0, vy: 0, t: 0, power: 1 };
    r.hero.shots = [last];
    r.step(DT, {}, 192);
    return was - f.hp;
  };
  f.mode = 'walk';
  f.t = -9;
  const o = heart(f)!;
  expect(shot(o[0], o[1])).toBeCloseTo(1);
  const along = () => {
    const [a, b, c, d] = ribs(f, 'normal');
    for (const k of [0, 0.5, 1]) {
      expect(shot(a + (c - a) * k, b + (d - b) * k)).toBe(0);
      expect(last.dead, `bone ${k}`).toBe(true);
    }
  };
  along();
  f.mode = 'rear';
  f.t = 0.4;
  const q = heart(f)!;
  expect(shot(q[0], q[1])).toBeCloseTo(MATRON.bare);
  along();
});
it('she never walks into a pit', () => {
  const { r, f } = alone('normal', 300);
  f.x = 2125;
  r.hero.x = 2300;
  f.cool = 99;
  for (let i = 0; i < 600; i++) {
    r.hero.x = 2300;
    r.hero.y = 60;
    r.step(DT, {}, 192);
  }
  expect(f.x).toBeLessThan(2158);
  expect(f.y).toBe(0);
});
it('a glutton that dies with its mouth open takes the others with it', () => {
  const w = new Colossus('normal', { checkpoint: 2 }),
    X = ARENA.x;
  w.climb.wave = 0;
  Object.assign(w.climb, { pause: 1e9, slaps: 1 });
  w.cheats = { ...w.cheats, immune: true };
  w.hero.rise(X, 0);
  w.hero.grounded = true;
  const f = hatch(99, { kind: 'glutton', x: X + 120 }, X),
    near = hatch(98, { kind: 'lash', x: X + 170 }, X);
  w.foes.push(f, near);
  f.mode = 'inhale';
  f.t = 0;
  f.hp = 1;
  for (let i = 0; i < 60 && !f.gone; i++) w.step(DT, { strike: true, aim: [120, 0] }, 192);
  expect(f.slain).toBe(true);
  expect(near.gone).toBe(true);
});
it('a ram that has charged stands there open, and its death clears what is round it', () => {
  const h = new Horde('normal', 1),
    f = h.add('ram', 100, 0),
    g = h.add('gnaw', 130, 0),
    him: Prey = { x: 0, z: 0, vx: 0, vz: 0, up: 0, dead: false, blow: () => false, shots: [] };
  f.state = g.state = 'up';
  g.act = 'rest';
  g.at = 9;
  const was = f.hp;
  h.hurt(f, 1);
  expect(was - f.hp).toBe(1);
  f.act = 'rest';
  f.at = 1;
  h.hurt(f, 1);
  expect(was - f.hp).toBe(1 + CHARGE.open);
  h.hurt(f, 99);
  for (let i = 0; i < 20; i++) h.step(DT, him, false);
  expect(g.hp).toBeLessThanOrEqual(0);
});

it('the coal thrower can be shot in its head, and a vent burns no higher than its flame stands', () => {
  const { r, f } = alone('normal', 60);
  Object.assign(f, { kind: 'bearer', hp: 9, cool: 99 });
  r.hero.shots = [{ x: f.x, y: f.y + 37, vx: 0, vy: 0, t: 0, power: 1 }];
  r.step(DT, {}, 192);
  expect(f.hp).toBeLessThan(9);
  expect(FLARE.hurts * flare(1.64)).toBeLessThan(20);
  expect(FLARE.hurts * flare(1.9)).toBe(FLARE.hurts);
  expect(FLARE.hurts).toBeLessThan(FLARE.tall);
});

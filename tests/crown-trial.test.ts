// The trial of the fight at the head, with its great claw and the turning halo: only what differs from crown.test.ts.
import { expect, it } from 'vitest';
import type { Keys } from '../game/player/Hero';
import {
  BEAT,
  CLAW,
  CLUTCH,
  EDGE,
  LANES,
  LOBE,
  TRIAL as PHASES,
  SPEAR,
  WRENCH,
  begin as start,
  carry,
  firm,
  floorAt,
  holes,
  lies,
  middle,
  missing,
  nailed,
  piece,
  point,
  step,
  stuck,
  targets,
  twisted,
  wound,
  type Fight,
} from '../game/colossus/CrownFight';
import { TILE, TILES } from '../game/colossus/shape';
import { LEVELS, type Level, type Target } from '../game/combat';
import { MIGHT, WEAPONS } from '../game/weapons';
import { target } from './bot';
import { both, ready as set, stand } from './crown.solve';
import { Colossus } from '../game/colossus/Colossus';
const DT = 1 / 60,
  levels = Object.keys(LEVELS) as Level[],
  begin = (level: Level = 'normal', phase = 0) => start(level, phase, -1, true),
  ready = (level: Level, phase: number, bar: number, twist: boolean, side = -1, gone: number[] = []) =>
    set(level, phase, bar, twist, side, gone, true);
/** Hits with the game's 1.6 s of mercy; a fall is a hit and puts him back. */
function play(
  f: Fight,
  seconds: number,
  keys: (f: Fight, x: number, i: number) => Keys,
  each: (f: Fight, x: number) => void = () => {},
  x = 0,
) {
  const h = stand(x);
  let hits = 0,
    safe = 0;
  const t = target(h, () => {});
  t.feet = h;
  t.blow = () => {
    if (safe > 0 || h.immune) return false;
    hits++;
    safe = 1.6;
    return true;
  };
  for (let i = 0; i < seconds * 60 && !f.won; i++) {
    both(f, h, t, keys(f, h.x, i));
    safe -= DT;
    if (h.y < -75) {
      if (safe <= 0) hits++;
      h.rise(firm(f, h.x), 30);
      h.grounded = false;
      safe = 1.6;
    }
    each(f, h.x);
  }
  return hits;
}
/** Someone nothing touches, who stands there. */
const ghost = (x = 0): Target => ({
  x,
  y: 0,
  vx: 0,
  box: [0, 14, 5, 11],
  shots: [],
  blow: () => false,
});
/** Goes on until stop, at most a minute. Seconds it took. */
const until = (f: Fight, h: Target, stop: (f: Fight) => boolean, seconds = 60) => {
  let n = 0;
  for (; n < seconds * 60 && !stop(f); n++) step(f, h, DT);
  expect(n, 'it never came').toBeLessThan(seconds * 60);
  return n / 60;
};
/** One rifle shot that hits something. */
const shoot = (f: Fight, h: Target, x: number, y: number) => {
  h.shots = [{ x, y }];
  step(f, h, 0);
  h.shots = [];
};
it('something can always be hurt, and three beaten phases end it', () => {
  const f = begin(),
    h = ghost();
  let i = 0;
  for (; i < 60 * 300 && !f.won; i++) {
    const all = targets(f);
    if (f.change <= 0 && !f.crossing) expect(all.length).toBeGreaterThan(0);
    if (i % 8 === 0 && all.length) h.shots = [{ x: all[0][0], y: all[0][1] }];
    step(f, h, DT);
    h.shots = [];
  }
  expect(f.won).toBe(true);
  expect(f.phase).toBe(2);
});
it('with one rifle that always hits, a part takes 10 to 14 seconds, the last one under 20, and all of it under 42: it must not drag', () => {
  const dps = (WEAPONS.rifle.power / WEAPONS.rifle.gap) * MIGHT.bosses;
  PHASES.forEach((p, i) => {
    expect(p.hp / dps).toBeGreaterThan(10);
    expect(p.hp / dps).toBeLessThan(i < 2 ? 14 : 20);
  });
  expect(PHASES.reduce((n, p) => n + p.hp, 0) / dps).toBeLessThan(42);
});
it('three patterns in a phase, in the same order, from the second round with a twist', () => {
  for (const [phase, p] of PHASES.slice(0, 2).entries()) {
    expect(p.bars.length).toBe(3);
    const f = begin('normal', phase),
      seen: number[] = [],
      twist: boolean[] = [];
    let was = 0;
    until(
      f,
      ghost(),
      f => {
        if (f.round !== was) {
          was = f.round;
          seen.push(f.bar);
          twist.push(twisted(f));
        }
        return seen.length === 5;
      },
      90,
    );
    expect(seen).toEqual([0, 1, 2, 0, 1]);
    expect(twist).toEqual([false, false, false, true, true]);
  }
});
for (const level of levels) {
  it(`${level}: blows land on the beat, or halfway between two`, () => {
    for (let p = 0; p < 3; p++) {
      let n = 0;
      play(
        begin(level, p),
        45,
        () => ({}),
        f => {
          if (f.bar >= 0)
            for (const e of f.events)
              if (e.kind === 'stab' || e.kind === 'impale' || e.kind === 'thrust' || e.kind === 'spear') {
                const q = (f.clock / BEAT) * 2,
                  off = (Math.abs(q - Math.round(q)) / 2) * BEAT;
                n++;
                expect(off, `${e.kind} at ${(q / 2).toFixed(2)}`).toBeLessThan(0.045);
              }
        },
      );
      expect(n).toBeGreaterThan(3);
    }
  });
  it(`${level}: every bar hits a player who stands still`, () => {
    PHASES.forEach((p, i) =>
      p.bars.forEach((b, j) => {
        for (const x of [-150, 0, 150])
          for (const twist of [false, true])
            for (const side of [-1, 1])
              expect(
                play(ready(level, i, j, twist, side), (Math.max(b.beats, b.long) + 2) * BEAT, () => ({}), undefined, x),
                `${b.name} at ${x}`,
              ).toBeGreaterThan(0);
      }),
    );
  });
  it(`${level}: mashing the dash is not enough`, () => {
    for (let p = 0; p < 3; p++)
      expect(
        play(begin(level, p), 40, (_, __, i) => ({
          right: i % 240 < 120,
          left: i % 240 >= 120,
          dash: i % 20 < 2,
          jump: i % 90 < 12,
        })),
      ).toBeGreaterThanOrEqual(3);
  });
}
it('its claw breaks the bone where he stands, in every quarter of the halo, never two side by side, two before the last part and three in it; then it sets the halo turning', () => {
  for (const x of [-180, -60, 40, 120]) {
    const f = begin('normal', 1),
      h = ghost(x);
    until(f, h, f => f.gone.some(g => g));
    const i = f.gone.findIndex(g => g);
    expect(Math.abs(middle(i) - x)).toBeLessThan(TILE);
    for (let q = 0; q < 4; q++) expect(f.gone[i + q * LOBE]).toBe(true);
    const own = () => [...Array(LANES).keys()].filter(i => missing(f, i));
    until(f, h, f => f.round > 9, 200);
    expect(own().length).toBeLessThanOrEqual(CLAW.until);
    f.hp = 0;
    wound(f, 1);
    until(f, h, f => f.goal !== 0, 90);
    expect(own().length).toBeGreaterThan(1);
    expect(own().length).toBeLessThanOrEqual(CLAW.most);
    own().forEach(i => expect(missing(f, i + 1)).toBe(false));
  }
});
it('it plays with him first: its point may touch the ground beside him, but only the blow it was drawn back for hurts', () => {
  for (let played = 0; played < 4; played++) {
    const f = ready('normal', 2, 0, false),
      h = ghost(30);
    f.played = played;
    let hits = 0,
      near = 1e9,
      down = false;
    h.blow = () => {
      hits++;
      expect(f.attacks[0].n).toBe(1);
      return false;
    };
    until(f, h, f => {
      const a = f.attacks[0],
        p = a && point(f, a);
      if (p && !a.n) near = Math.min(near, p[1]);
      down ||= !!a?.hit;
      return down;
    });
    expect(near).toBeLessThan(60);
    for (let i = 0; i < 10; i++) step(f, h, DT);
    expect(hits).toBeGreaterThan(0);
  }
});
it('while its claw is stuck a shot into it does twice as much', () => {
  const f = begin('normal', 2),
    h = ghost(40);
  until(f, h, f => !!nailed(f));
  const q = targets(f).find(t => t[3] === 'claw')!,
    was = f.hp;
  shoot(f, h, q[0], q[1]);
  expect(was - f.hp).toBeCloseTo(CLAW.harm);
});
it('from the side it goes over him when he lies down', () => {
  const box = stand(0);
  box.update(DT, { down: true }, 305, 0);
  for (let i = 0; i < 30; i++) box.update(DT, { down: true }, 305, 0);
  expect(box.box[3]).toBeLessThan(SPEAR.y - SPEAR.r);
});
it('while the halo turns he cannot stand still anywhere: it carries him into the blood that runs from its mouth', () => {
  for (const x of [-190, 0, 190])
    for (const side of [-1, 1])
      expect(play(ready('normal', 2, 2, false, side), 8, () => ({}), undefined, x)).toBeGreaterThan(0);
});
it('what it presses out always leaves the piece beside him free, comes thicker where fingers are missing, and can be shot in the air', () => {
  for (const cut of [0, 3])
    for (const x of [-190, -60, 20, 130]) {
      const f = ready('normal', 1, 1, false),
        h = ghost(x);
      for (let i = 0; i < cut; i++) f.fingers[i].cut = 1;
      until(f, h, f => f.clots.length > 0);
      expect(f.clots.length).toBe(cut ? 3 : 2);
      for (const side of [-1, 1]) {
        const to = x + side * TILE;
        if (Math.abs(to) < EDGE) for (const c of f.clots) expect(Math.abs(c.to - to)).toBeGreaterThan(CLUTCH.land + 10);
      }
      for (let i = 0; i < 20; i++) step(f, h, DT);
      const c = f.clots[0];
      shoot(f, h, c.x, c.y);
      expect(f.clots).not.toContain(c);
      until(f, h, f => f.burns.length > 0, 3);
      for (const b of f.burns) expect(f.t).toBeGreaterThan(b.t);
    }
});
it('in the zone he can fight it, and the picture stands still for a moment when its claw comes down', () => {
  const w = new Colossus('normal', { crown: 2, trial: true });
  w.cheats = { ...w.cheats, immune: true };
  let n = 0;
  while (!w.heard.some(e => e.kind === 'biteDown') && n++ < 1800) w.step(DT, {}, 192);
  expect(n).toBeLessThan(1800);
  const x = w.fight!.clock;
  w.step(DT, {}, 192);
  expect(w.fight!.clock).toBe(x);
});
it('the halo turns slower than he runs; whoever stands goes along, whoever is in the air does not, and his holes come back every quarter', () => {
  for (const level of levels) expect(WRENCH.speed[level]).toBeLessThan(100);
  const f = ready('normal', 2, 1, false, -1, [4]),
    h = { x: 60, grounded: true };
  expect(f.spin).toBe(0);
  until(f, ghost(h.x), f => {
    carry(f, h);
    return f.spin === f.goal && f.goal !== 0;
  });
  expect(f.spin).toBe(-WRENCH.speed.normal);
  expect(h.x).toBeLessThan(40);
  const at = h.x;
  step(f, ghost(h.x), DT);
  carry(f, Object.assign(h, { grounded: false }));
  expect(h.x).toBe(at);
  const seen: number[] = [];
  let was = false;
  for (let i = 0; i < 60 * 40; i++) {
    step(f, ghost(0), DT);
    f.goal = f.spin = -WRENCH.speed.normal;
    f.attacks = f.attacks.filter(a => a.kind !== 'wrench');
    const on = floorAt(f, 0) !== 0;
    if (on && !was) seen.push(f.t);
    was = on;
  }
  for (let i = 2; i < seen.length; i++)
    expect((seen[i] - seen[i - 2]) * WRENCH.speed.normal).toBeCloseTo(LOBE * TILE, -1);
  expect(seen.length).toBeGreaterThan(4);
  for (const i of holes(f)) expect(floorAt(f, lies(f, i))).toBe(-Infinity);
});

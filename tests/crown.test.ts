// The fight at the head, face to face: its ground, its rhythm, what he takes from it and what it takes from him, and that it is neither harmless nor beaten by mashing.
import { expect, it } from 'vitest';
import type { Keys } from '../game/player/Hero';
import {
  BEAT,
  BITE,
  CLUTCH,
  EDGE,
  GAPS,
  LANES,
  PHASES,
  STAB,
  WAVE,
  begin,
  biting,
  carry,
  firm,
  floorAt,
  hand,
  middle,
  missing,
  piece,
  step,
  stuck,
  targets,
  twisted,
  type Fight,
} from '../game/colossus/CrownFight';
import { TILE, TILES } from '../game/colossus/shape';
import { LEVELS, type Level, type Target } from '../game/combat';
import { MIGHT, WEAPONS } from '../game/weapons';
import { target } from './bot';
import { both, ready, stand } from './crown.solve';
import { Colossus } from '../game/colossus/Colossus';
const DT = 1 / 60,
  levels = Object.keys(LEVELS) as Level[];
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
it('his ground is whole at the start, and what was broken before lies out of his reach', () => {
  const f = begin();
  for (let x = -EDGE; x <= EDGE; x += 5) expect(floorAt(f, x)).toBe(0);
  for (let i = 0; i < LANES; i++) expect(GAPS).not.toContain(piece(i));
  for (const g of GAPS) {
    expect(g).toBeLessThan(TILES);
    expect(GAPS).not.toContain((g + 1) % TILES);
  }
});
it('something can always be hurt, and three beaten phases end it', () => {
  const f = begin(),
    h = ghost();
  let i = 0;
  for (; i < 60 * 300 && !f.won; i++) {
    const all = targets(f);
    if (f.change <= 0 && !f.crossing && !f.attacks.some(a => a.kind === 'bite')) expect(all.length).toBeGreaterThan(0);
    if (i % 8 === 0 && all.length) h.shots = [{ x: all[0][0], y: all[0][1] }];
    step(f, h, DT);
    h.shots = [];
  }
  expect(f.won).toBe(true);
  expect(f.phase).toBe(2);
});
it('with one rifle that always hits, a part takes 10 to 14 seconds and all of it under 35: it must not drag', () => {
  const dps = (WEAPONS.rifle.power / WEAPONS.rifle.gap) * MIGHT.bosses;
  for (const p of PHASES) {
    expect(p.hp / dps).toBeGreaterThan(10);
    expect(p.hp / dps).toBeLessThan(14);
  }
  expect(PHASES.reduce((n, p) => n + p.hp, 0) / dps).toBeLessThan(35);
});
it('three patterns in a phase, in the same order, from the second round with a twist', () => {
  for (const [phase, p] of PHASES.entries()) {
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
it('the same input gives the same fight', () => {
  const go = () => {
    const f = begin('hard', 1);
    play(f, 40, (_, __, i) => ({ right: i % 200 < 120, left: i % 200 > 150, jump: i % 70 < 9 }));
    return JSON.stringify(f);
  };
  expect(go()).toBe(go());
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
              if (e.kind === 'stab' || e.kind === 'biteDown') {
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
it('a finger that has struck is stuck, can be shot off, and never comes back: its piece is safe from fingers', () => {
  const f = begin(),
    h = ghost(20),
    lane = 3;
  until(f, h, f => stuck(f.fingers[lane]));
  expect(targets(f).some(t => t[3] === `finger ${lane}`)).toBe(true);
  const before = f.hp;
  for (let i = 0; i < 40 && !f.fingers[lane].cut; i++) shoot(f, h, f.fingers[lane].x, 20);
  expect(f.fingers[lane].cut).toBeGreaterThan(0);
  expect(f.hp).toBeLessThan(before);
  until(
    f,
    h,
    f => {
      expect(f.fingers[lane].on).toBe(false);
      for (const e of f.events) if (e.kind === 'stab') expect(Math.abs(e.x - middle(lane))).toBeGreaterThan(TILE / 2);
      return f.round > 4;
    },
    90,
  );
  f.hp = 0.1;
  const [x, y] = targets(f)[0] ?? [0, 0];
  until(f, h, f => targets(f).length > 0);
  const o = targets(f)[0];
  void x;
  void y;
  shoot(f, h, o[0], o[1]);
  expect(f.phase).toBe(1);
  expect(f.fingers[lane].cut).toBeGreaterThan(0);
});
it('where he shot the finger off, it spits instead', () => {
  const f = ready('normal', 0, 0, false),
    h = ghost(20);
  f.fingers[3].cut = 1;
  until(f, h, f => f.spits.length > 0);
  const s = f.spits[0];
  shoot(f, h, s.x, s.y);
  expect(f.spits.length).toBe(0);
});
it('a finger that is up in the air cannot be hurt', () => {
  const f = begin(),
    h = ghost(20);
  until(f, h, f => f.fingers[3].on);
  shoot(f, h, f.fingers[3].x, 60);
  expect(f.fingers[3].hp).toBe(STAB.hp);
});
it('it bites off the piece he stood on, never two side by side, and three at the most', () => {
  for (const x of [-100, 40, 120]) {
    const f = begin('normal', 2),
      h = ghost(x);
    const old = [...f.gone];
    until(f, h, f => f.gone.some((g, i) => g && !old[i]));
    const i = f.gone.findIndex((g, i) => g && !old[i]);
    expect(Math.abs(middle((i + f.shift + TILES) % TILES) - x)).toBeLessThan(TILE * 2);
    until(
      f,
      h,
      f => {
        f.gone.forEach((g, i) => {
          if (g) expect(f.gone[i + 1]).not.toBe(true);
        });
        expect([...Array(LANES).keys()].filter(i => missing(f, i)).length).toBeLessThanOrEqual(BITE.most);
        return f.round > 8;
      },
      200,
    );
    expect(f.gone[i]).toBe(true);
    for (let i = 0; i < LANES; i++) expect(floorAt(f, firm(f, middle(i)))).toBe(0);
  }
});
it('while its teeth are stuck a shot into its mouth does three times as much', () => {
  const f = begin('normal', 2),
    h = ghost(40);
  until(f, h, f => !!biting(f));
  const q = targets(f).find(t => t[3] === 'maw')!,
    was = f.hp;
  shoot(f, h, q[0], q[1]);
  expect(was - f.hp).toBeCloseTo(BITE.harm);
});
it('a gap stops the flood', () => {
  const f = begin('normal', 2),
    h = ghost();
  f.wait = 1e9;
  f.gone[2] = true;
  f.waves.push({ x: -EDGE, dir: 1, t: 0, id: 1 });
  let far = -1e9;
  for (let i = 0; i < 300; i++) {
    step(f, h, DT);
    for (const w of f.waves) far = Math.max(far, w.x);
  }
  expect(f.waves.length).toBe(0);
  expect(far).toBeLessThan(middle(2));
});
it('what comes from its mouth is low enough to leap, and slower than he sprints cannot be needed', () => {
  expect(WAVE.high).toBeLessThan(50);
});
it('it holds its fingers over the burst eye: a shot through them does half and wears them down for good, and afterwards the hole lies bare', () => {
  const f = begin('normal', 1),
    h = ghost(20),
    open = () => targets(f).find(t => t[3] === 'wound')!,
    held = () => hand(f).filter(i => f.fingers[i].hold > 0.6);
  until(f, h, () => held().length > 1);
  expect(open()[4]).toBe(CLUTCH.hold);
  const n = held().length,
    was = f.hp;
  shoot(f, h, open()[0], open()[1]);
  expect(was - f.hp).toBeCloseTo(CLUTCH.hold);
  for (let i = 0; i < 25 && held().length === n; i++) shoot(f, h, open()[0], open()[1]);
  expect(f.fingers.filter(q => q.cut).length).toBe(1);
  until(f, h, f => f.bare > 0);
  expect(open()[4]).toBe(CLUTCH.harm);
  expect(held().length).toBe(0);
});
it('what it presses out always leaves the piece beside him free, comes thicker where fingers are missing, and can be shot in the air', () => {
  for (const cut of [0, 3])
    for (const x of [-190, -60, 20, 130]) {
      const f = ready('normal', 1, 0, false),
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
it('in the zone he can fight it, and the picture stands still for a moment when it bites', () => {
  const w = new Colossus('normal', { crown: 2 });
  w.cheats = { ...w.cheats, immune: true };
  let n = 0;
  while (!w.heard.some(e => e.kind === 'biteDown') && n++ < 1800) w.step(DT, {}, 192);
  expect(n).toBeLessThan(1800);
  const x = w.fight!.clock;
  w.step(DT, {}, 192);
  expect(w.fight!.clock).toBe(x);
});
it('it drags the halo towards its mouth, slower than he runs; whoever stands goes along, whoever is in the air does not, and the holes travel', () => {
  const f = ready('normal', 2, 0, false, -1, [4]),
    h = { x: 60, grounded: true };
  let fast = 0,
    total = 0;
  until(f, ghost(h.x), f => {
    fast = Math.max(fast, Math.abs(f.slide) / DT);
    total += f.slide;
    carry(f, h);
    return f.events.some(e => e.kind === 'dragOff');
  });
  expect(fast).toBeGreaterThan(50);
  expect(fast).toBeLessThan(80);
  expect(total).toBeCloseTo(-2 * TILE);
  expect(h.x).toBeCloseTo(60 - 2 * TILE);
  expect(floorAt(f, middle(4))).toBe(0);
  expect(floorAt(f, middle(2))).toBe(-Infinity);
  f.slide = -5;
  carry(f, Object.assign(h, { grounded: false }));
  expect(h.x).toBeCloseTo(60 - 2 * TILE);
});
it('however long it goes on, what it has bitten comes back to him, never two holes side by side, and never more than three', () => {
  for (const x of [-150, -60, 30, 120]) {
    const f = begin('normal', 2),
      h = ghost(x),
      holes: number[] = [];
    until(
      f,
      h,
      f => {
        const all = [...Array(LANES).keys()].filter(i => missing(f, i));
        holes.push(all.length);
        all.forEach(i => expect(missing(f, i + 1)).toBe(false));
        return f.round > 12;
      },
      200,
    );
    expect(Math.max(...holes)).toBeLessThanOrEqual(3);
    const late = holes.slice(holes.length / 2);
    expect(late.reduce((a, b) => a + b) / late.length).toBeGreaterThan(1);
  }
});

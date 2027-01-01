// The Saint's bars: several parts of him at once, always on the beat, always with a way through, and never safe by mashing.
import { expect, it } from 'vitest';
import { Hero, type Keys } from '../game/player/Hero';
import { BEAT, PART, PHASES, WARN, begin, step, type Fight } from '../game/bosses/SaintFight';
import { copy, target } from './bot';
import { LEVELS, type Level } from '../game/combat';
import { solve } from './saint.solve';
const DT = 1 / 60,
  hero = (x: number) => {
    const h = new Hero();
    h.x = x;
    h.bounds = [-176, 176];
    return h;
  },
  levels = Object.keys(LEVELS) as Level[];
/** Plays a whole phase, with the phase refilling, for some seconds. Hits count like in the game: 1.6 s of mercy after each. */
function play(
  level: Level,
  phase: number,
  seconds: number,
  keys: (s: Fight, h: Hero, i: number, past: Fight) => Keys,
  x = -100,
  each: (s: Fight) => void = () => {},
) {
  const s = begin(level, phase),
    h = hero(x),
    past: Fight[] = [];
  let hits = 0,
    safe = 0;
  const t = target(h, () => {
    if (safe <= 0) {
      hits++;
      safe = 1.6;
    }
  });
  s.wait = 0.5;
  for (let i = 0; i < seconds * 60; i++) {
    past.push(structuredClone(s));
    if (past.length > 12) past.shift();
    h.update(DT, keys(s, h, i, past[0]), 192, s.t);
    step(s, t, DT);
    safe -= DT;
    each(s);
  }
  return hits;
}
for (const level of levels) {
  it(`${level}: every blow lands on the beat`, () => {
    for (let phase = 0; phase < 3; phase++) {
      const off: number[] = [];
      play(
        level,
        phase,
        40,
        () => ({}),
        -100,
        s => {
          if (s.bar >= 0)
            for (const e of s.events)
              if (['slam', 'bite'].includes(e.kind) && !s.attacks.some(a => a.kind === 'sweep')) {
                const b = s.clock / BEAT;
                off.push(Math.abs(b - Math.round(b)) * BEAT);
              }
        },
      );
      expect(off.length).toBeGreaterThan(3);
      expect(Math.max(...off)).toBeLessThan(0.05);
    }
  });
  it(`${level}: no part of him is asked for two things at once`, () => {
    for (let phase = 0; phase < 3; phase++)
      play(
        level,
        phase,
        60,
        () => ({}),
        -100,
        s => {
          const busy = s.attacks.flatMap(a =>
            PART[a.kind] !== 'hands' ? [PART[a.kind]] : a.kind === 'sweep' ? ['-1', '1'] : [String(a.side)],
          );
          expect(new Set(busy).size, `${PHASES[phase].name}: ${s.attacks.map(a => a.kind + a.side)}`).toBe(busy.length);
        },
      );
  });
  it(`${level}: running back and forth with the dash held down is not enough`, () => {
    for (let phase = 0; phase < 3; phase++)
      expect(
        play(level, phase, 30, (_, h, i) => ({
          left: h.x > 100 || (h.dir < 0 && h.x > -100),
          right: h.x < -100 || (h.dir > 0 && h.x < 100),
          dash: i % 20 < 2,
          jump: i % 90 < 12,
        })),
        PHASES[phase].name,
      ).toBeGreaterThanOrEqual(3);
  });
}
it('later phases overlap more of him at once', () => {
  const most = PHASES.map((_, phase) => {
    const n = [0, 0, 0, 0];
    play(
      'normal',
      phase,
      60,
      () => ({}),
      -100,
      s => {
        n[new Set(s.attacks.filter(a => a.t > a.warn * 0.5).map(a => PART[a.kind])).size]++;
      },
    );
    return (n[2] + n[3]) / (n[1] + n[2] + n[3]);
  });
  expect(most[1]).toBeGreaterThan(most[0]);
  expect(most[2]).toBeGreaterThan(most[1]);
});
// Someone who sees everything a fifth of a second late, changes their mind four times a second and never dashes.
it('normal: a player who reads it takes few hits', () => {
  const moves: Keys[] = [-1, 0, 1].flatMap(d => [false, true].map(jump => ({ left: d < 0, right: d > 0, jump })));
  for (let phase = 0; phase < 3; phase++) {
    let held: Keys = {};
    expect(
      play('normal', phase, 24, (_, h, i, past) => {
        if (i % 15) return held;
        let top = -1;
        for (const a of moves)
          for (const b of moves) {
            const q = structuredClone(past),
              g = copy(h);
            let hit = false,
              j = 0;
            g.shots = [];
            const t = target(g, () => {
              hit = true;
            });
            for (; j < 60 && !hit; j++) {
              if (j >= 12) g.update(DT, j < 27 ? a : b, 192, 0);
              step(q, t, DT);
            }
            const v = j * 100 - Math.abs(Math.abs(g.x) - 60) * 0.1;
            if (v > top) {
              top = v;
              held = a;
            }
          }
        return held;
      }),
      PHASES[phase].name,
    ).toBeLessThanOrEqual(3);
  }
}, 120000);

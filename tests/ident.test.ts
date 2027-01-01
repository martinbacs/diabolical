import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as roar from '../branding/marbac-games/roar/timeline';
import { MARK } from '../branding/marbac-games/roar/mark';
import * as slop from '../branding/marbac-games/slop/timeline';
import { SLOP_MARKS } from '../branding/marbac-games/slop/marks';
import * as spaghetti from '../branding/marbac-games/spaghetti/timeline';
import { SPAGHETTI_MARKS } from '../branding/marbac-games/spaghetti/marks';
import * as supper from '../branding/marbac-games/supper/timeline';
import { SUPPER_MARKS } from '../branding/marbac-games/supper/marks';
const shows = {
  roar: {
    end: roar.CUES.end,
    marks: MARK,
    frame: (t: number, calm = false) => roar.frame(t, roar.CUES, calm),
    captions: roar.CAPTIONS.map(c => ({ from: roar.CUES[c.from], to: roar.CUES[c.to] })),
  },
  spaghetti: { end: spaghetti.CUES.end, marks: SPAGHETTI_MARKS, frame: spaghetti.frame, captions: spaghetti.CAPTIONS },
  supper: {
    end: supper.CUES.end,
    marks: SUPPER_MARKS,
    frame: (t: number, calm = false) => {
      const f = supper.frame(t, calm);
      return { ...f, dim: f.light, shake: [f.plate[0], 0] };
    },
    captions: supper.CAPTIONS,
  },
  slop: { end: slop.CUES.end, marks: SLOP_MARKS, frame: slop.frame, captions: slop.CAPTIONS },
};
const numbers = (x: unknown): number[] =>
  x === null ? [] : typeof x === 'object' ? Object.values(x!).flatMap(numbers) : [x as number];
for (const [name, s] of Object.entries(shows))
  describe(name, () => {
    const each = (f: (t: number) => void) => {
      for (let t = 0; t <= s.end; t += 1 / 60) f(t);
    };
    it('stays short', () => expect(s.end).toBeLessThanOrEqual(10));
    it('has a drawable picture at every moment', () =>
      each(t => expect(numbers(s.frame(t)).every(Number.isFinite), `at ${t}`).toBe(true)));
    it('starts and ends in the dark, so the game can fade in', () => {
      const a = s.frame(0) as { dim: number; lit?: number };
      expect(a.dim * (a.lit ?? 1)).toBe(0);
      expect(s.frame(s.end).dim).toBe(0);
    });
    it('does not shake for people who asked for less motion', () =>
      each(t => expect(s.frame(t, true).shake.map(Math.abs)).toEqual([0, 0])));
    it('never shows two captions at once', () =>
      s.captions.forEach((c, i) => {
        expect(c.to).toBeGreaterThan(c.from);
        if (i) expect(c.from).toBeGreaterThanOrEqual(s.captions[i - 1].to);
      }));
    it('has a carving file for every sculpture', () => {
      for (const n of Object.keys(s.marks))
        expect(existsSync(`branding/marbac-games/${name}/carvings/${n}.webp`), n).toBe(true);
    });
  });
it('spaghetti: misspells GAMES for a while, and corrects it in the end', () => {
  const at = (t: number) => spaghetti.frame(t).swap[0];
  expect(at(spaghetti.CUES.slap)).toBe(0);
  expect(at(spaghetti.CUES.lockup + 0.5)).toBe(1);
  expect(at(spaghetti.CUES.fade)).toBe(0);
});
it('spaghetti: ends with MARBAC, AI SLOP and GAMES in line and inside the picture', () => {
  const f = spaghetti.frame(spaghetti.CUES.fade),
    half = [3, 3.5, 2.5],
    w = [f.marbac, f.aislop, f.games].map(([x, , s], i) => [x - half[i] * 1.22 * s, x + half[i] * 1.22 * s]);
  expect(w[0][0]).toBeGreaterThan(-240);
  expect(w[0][1]).toBeLessThan(w[1][0]);
  expect(w[1][1]).toBeLessThan(w[2][0]);
  expect(w[2][1]).toBeLessThan(240);
});
it('spells GAMES correctly in the end', () => {
  expect(slop.frame(slop.CUES.slap + 0.1).typo).toBe(1);
  expect(slop.frame(slop.CUES.cut - 0.01).typo).toBe(0);
});
it('supper: shows the name first, moves up once, and stays with the man', () => {
  const y = (t: number) => supper.frame(t, true).camera,
    { pan, up, cut } = supper.CUES;
  expect(y(1)).toBe(y(pan));
  for (let t = pan; t < cut; t += 1 / 60) expect(y(t + 1 / 60)).toBeGreaterThanOrEqual(y(t));
  expect(Math.abs(y(up))).toBe(0);
  expect(Math.abs(y(cut))).toBe(0);
});
it('keeps the hand out of the picture until it is needed', () => {
  for (let t = 0; t < slop.CUES.slap - 0.14; t += 0.05) expect(slop.frame(t).hand[1]).toBeLessThan(-390);
});
it('ends the roar with a level name', () => expect(Math.abs(roar.frame(roar.CUES.fade).games[3])).toBeLessThan(0.001));

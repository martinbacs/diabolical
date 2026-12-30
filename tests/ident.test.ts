import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as roar from '../branding/marbac-games/roar/timeline'; import { MARK } from '../branding/marbac-games/roar/mark';
import * as slop from '../branding/marbac-games/slop/timeline'; import { SLOP_MARKS } from '../branding/marbac-games/slop/marks';
const shows = {
  roar: { end: roar.CUES.end, marks: MARK, frame: (t: number, calm = false) => roar.frame(t, roar.CUES, calm), captions: roar.CAPTIONS.map(c => ({ from: roar.CUES[c.from], to: roar.CUES[c.to] })) },
  slop: { end: slop.CUES.end, marks: SLOP_MARKS, frame: slop.frame, captions: slop.CAPTIONS },
};
for (const [name, s] of Object.entries(shows)) describe(name, () => {
  const each = (f: (t: number) => void) => { for (let t = 0; t <= s.end; t += 1 / 60) f(t); };
  it('stays short', () => expect(s.end).toBeLessThanOrEqual(8.5));
  it('has a drawable picture at every moment', () => each(t => expect((Object.values(s.frame(t)).flat() as number[]).every(Number.isFinite), `at ${t}`).toBe(true)));
  it('starts and ends in the dark, so the game can fade in', () => { const a = s.frame(0) as { dim: number; lit?: number }; expect(a.dim * (a.lit ?? 1)).toBe(0); expect(s.frame(s.end).dim).toBe(0); });
  it('does not shake for people who asked for less motion', () => each(t => expect(s.frame(t, true).shake.map(Math.abs)).toEqual([0, 0])));
  it('never shows two captions at once', () => s.captions.forEach((c, i) => { expect(c.to).toBeGreaterThan(c.from); if (i) expect(c.from).toBeGreaterThanOrEqual(s.captions[i - 1].to); }));
  it('has a carving file for every sculpture', () => { for (const n of Object.keys(s.marks)) expect(existsSync(`branding/marbac-games/${name}/carvings/${n}.webp`), n).toBe(true); });
});
it('spells GAMES correctly in the end', () => { expect(slop.frame(slop.CUES.slap + .1).typo).toBe(1); expect(slop.frame(slop.CUES.cut - .01).typo).toBe(0); });
it('keeps the hand out of the picture until it is needed', () => { for (let t = 0; t < slop.CUES.slap - .14; t += .05) expect(slop.frame(t).hand[1]).toBeLessThan(-390); });
it('ends the roar with a level name', () => expect(Math.abs(roar.frame(roar.CUES.fade).games[3])).toBeLessThan(.001));

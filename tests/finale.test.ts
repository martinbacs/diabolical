// The end of the second zone, played: every phase at the heart, and the burst.
import { expect, it } from 'vitest';
import { Colossus, type From } from '../game/colossus/Colossus';
import { climber, habit } from './climber';
import { DEFAULTS } from '../engine/renderer/settings';
import type { Level } from '../game/combat';
/** Plays until done says so. Returns the seconds it took and what hit him. */
function play(level: Level, from: From, done: (w: Colossus) => boolean, most: number) {
  const w = new Colossus(level, from),
    hits: string[] = [];
  w.cheats = {
    immune: true,
    power: 1,
    breath: false,
    struck: what => {
      hits.push(what);
    },
  };
  let i = 0;
  for (; i < most * 60 && !done(w); i++) {
    w.step(1 / 60, climber(w, i), 192);
    w.heard.length = 0;
  }
  return { t: i / 60, hits, w };
}
const note = (level: Level, part: number | string, r: { t: number; hits: string[] }) => {
  const n = new Map<string, number>();
  for (const h of r.hits) n.set(h, (n.get(h) ?? 0) + 1);
  console.info(`${level} ${part}: ${r.t.toFixed(0)} s, ${[...n].map(q => q.join(' ')).join(', ') || 'unhurt'}`);
};
for (const level of ['normal', 'hard', 'nightmare'] as const) {
  for (const heart of [0, 1, 2])
    for (const veins of [true, false])
      it(`${level}: phase ${heart + 1} at the heart ends for one who ${veins ? 'cuts its veins' : 'only shoots at its face'}`, () => {
        habit.veins = veins;
        let opened = 0;
        const r = play(
          level,
          { heart },
          w => {
            opened = Math.max(opened, w.heart!.opened);
            return w.heart!.phase > heart || w.heart!.won;
          },
          240,
        );
        note(level, `${heart} ${veins ? 'veins, open ' + opened : 'face'}`, r);
        if (veins) expect(opened).toBeGreaterThan(0);
        expect(r.w.heart!.phase > heart || r.w.heart!.won).toBe(true);
      }, 120000);
}
it('bursts, and ends on white by itself or when jump is held, never by a press', () => {
  const a = play('normal', { blast: true }, w => w.scene === 'won', 12);
  expect(a.t).toBeGreaterThan(7.5);
  expect(a.t).toBeLessThan(9);
  const f = a.w.frame({ ...DEFAULTS }, 192);
  expect(f.fade).toBe(-1);
  expect(f.sprites).toEqual([]);
  const w = new Colossus('normal', { blast: true });
  let i = 0;
  for (; i < 600 && w.scene === 'blast'; i++) w.step(1 / 60, { jump: i > 90 }, 192);
  expect(i).toBeGreaterThan(160);
  expect(i).toBeLessThan(210);
  const v = new Colossus('normal', { blast: true });
  for (let i = 0; i < 180; i++) v.step(1 / 60, { jump: true }, 192);
  expect(v.scene, 'held from before').toBe('blast');
  const q = new Colossus('normal', { blast: true });
  for (let i = 0; i < 330; i++) q.step(1 / 60, { jump: i % 20 < 12 }, 192);
  expect(q.scene, 'pressing jump skips nothing').toBe('blast');
});

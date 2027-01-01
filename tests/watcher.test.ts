// The Watcher: whoever understands it gets through, looking is what decides it, and nobody gets through by standing still.
import { describe, expect, it } from 'vitest';
import {
  ASH,
  BEAT,
  FIRE,
  HALL,
  HOLD,
  PHASES,
  STARE,
  TILES,
  begin,
  blast,
  floorAt,
  middle,
  place,
  step as run,
  targets,
  type Fight,
} from '../game/gaze/Watcher';
import { DT, play, prey, wise } from './watcher';
import { WATCH } from '../game/gaze/shape';
import type { Level } from '../game/combat';
import type { Gaze } from '../game/gaze/Room';
const levels: Level[] = ['normal', 'hard', 'nightmare'],
  X = WATCH.x,
  still = (x = X, y = 0) => ({
    x,
    y,
    vx: 0,
    box: [x, 14, 5, 11] as [number, number, number, number],
    shots: [] as { x: number; y: number; vx: number; vy: number; t: number }[],
    blow: () => true,
  });
const go = (f: Fight, s: number, gaze: Gaze, h = still()) => {
  for (let i = 0; i < s * 60; i++) run(f, h, gaze, DT);
  return f;
};
describe('the Watcher', () => {
  for (const level of levels)
    for (const phase of [0, 1, 2])
      it(`${level}: phase ${phase + 1} can be read, and takes 12 to 40 seconds with one rifle`, () => {
        const r = play(level, phase, wise(true, 110));
        expect(r.f.phase).toBe(phase + 1);
        expect(r.hits.length + r.falls, r.bars.join(' ')).toBeLessThan(2);
        expect(r.seconds).toBeGreaterThan(12);
        expect(r.seconds).toBeLessThan(40);
        expect(r.slumps).toBeGreaterThan(0);
      }, 120000);
  for (const level of levels)
    it(`${level}: whoever stands still is hurt by every pattern`, () => {
      for (const phase of [0, 1, 2])
        for (const solo of [0, 1, 2]) {
          const r = play(level, phase, f => ({ gaze: prey(f) }), 16, { solo });
          expect(r.hits.length + r.falls, `${phase} ${PHASES[phase].bars[solo].name}`).toBeGreaterThan(0);
        }
    });
  it('never has more than two kinds of danger at once', () => {
    for (const p of PHASES)
      for (const b of p.bars)
        for (const cues of [b.cues, b.twist])
          for (let t = 0; t < 20; t += 0.5)
            expect(
              new Set(cues.filter(c => c.at <= t && t < c.at + (c.long ?? 1.5)).map(c => c.kind)).size,
              b.name,
            ).toBeLessThan(3);
  });
  it('is the face he looks at, and settles by itself when he looks at none', () => {
    for (const i of [0, 1] as const) {
      const f = Object.assign(begin(), { wait: 0.1 });
      go(f, 0.6, place(i));
      expect(f.real).toBe(i);
      expect(targets(f).map(t => t[3])).toEqual([i]);
    }
    const f = Object.assign(begin(), { wait: 0.1 });
    go(f, 0.6, [X, 40]);
    expect(f.real).toBe(null);
    expect(targets(f)).toEqual([]);
    go(f, BEAT * 4 - 0.5, [X, 40]);
    expect(f.real).not.toBe(null);
  });
  it('finds the other one when one face is dead', () => {
    const f = Object.assign(begin(), { wait: 0.1 });
    f.hp[0] = 0;
    go(f, 0.6, place(0));
    expect(f.real).toBe(1);
  });
  it('leaves floor only where one of the two looks', () => {
    const f = Object.assign(begin('normal', 1), { wait: 0.1 });
    go(f, HOLD + 1, [X, 150], still(X - 120));
    let there = 0;
    for (let i = 0; i < TILES; i++) if (floorAt(f, middle(i)) === 0) there++;
    expect(there).toBeLessThan(3);
    expect(floorAt(f, X - 120)).toBe(0);
    expect(floorAt(f, middle(5))).toBe(-Infinity);
    go(f, 0.3, [middle(5), 0], still(X - 120));
    expect(floorAt(f, middle(5))).toBe(0);
  });
  it('gathers its fire under the eyes when he looks into one', () => {
    for (const seen of [true, false]) {
      const f = Object.assign(begin('normal', 2, 0), { wait: 0.1 });
      go(f, BEAT * 5, seen ? [X + FIRE.x, FIRE.y] : [X, 20]);
      expect(f.told).toBe(seen ? 1 : 0);
    }
  });
  it('is slower than he runs', () => {
    expect(STARE.speed).toBeLessThan(100);
    expect(ASH.high).toBeLessThan(30);
    expect(FIRE.x + FIRE.lump).toBeLessThan(HALL);
  });
  it('a nuke never ends a phase and spoils the pattern', () => {
    const f = Object.assign(begin('normal', 1), { wait: 0.1 });
    go(f, 0.5, null);
    f.hp[0] = 3;
    blast(f);
    expect(f.hp[0]).toBeGreaterThan(0);
    expect(f.clean).toBe(false);
  });
  it('ends only with a long look, and nothing attacks then', () => {
    expect(go(Object.assign(begin('normal', 3), { change: 0 }), 20, [X, 10]).won).toBe(false);
    const f = begin('normal', 3);
    let blows = 0;
    go(f, 3.2, prey(f), {
      ...still(),
      blow: () => {
        blows++;
        return true;
      },
    });
    expect(f.won).toBe(true);
    expect(blows).toBe(0);
  });
});

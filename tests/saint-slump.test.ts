// What dodging well gives back: a pattern that never touched the hero costs the Saint his balance, and his heart lies open.
import { expect, it } from 'vitest';
import {
  begin,
  height,
  slumped,
  step,
  targets,
  twisted,
  BEAT,
  PHASES,
  SLUMP,
  type Fight,
} from '../game/bosses/SaintFight';
import { LEVELS, type Level, type Target } from '../game/combat';
import { Run } from '../game/Run';
const DT = 1 / 60,
  levels = Object.keys(LEVELS) as Level[];
/** Someone nothing touches, or everything does. */
const dummy = (land: boolean): Target => ({
  x: -100,
  y: 0,
  vx: 0,
  box: [-100, 14, 5, 11],
  shots: [],
  blow: () => land,
});
const play = (s: Fight, h: Target, until: (s: Fight) => boolean, seconds = 30) => {
  let n = 0;
  for (; n < seconds * 60 && !until(s); n++) step(s, h, DT);
  return n / 60;
};
for (const level of levels) {
  it(`${level}: after a clean pattern his fires go out and he lies open for some beats`, () => {
    for (const phase of [0, 1, 2]) {
      const s = begin(level, phase),
        h = dummy(false);
      play(s, h, s => s.open > 0);
      expect(s.step).toBe(1);
      expect(s.events.some(e => e.kind === 'slump')).toBe(true);
      expect(s.bolts.length + s.waves.length + s.coals.length + s.fires.length + s.attacks.length).toBe(0);
      const [heart] = targets(s);
      expect(heart[3]).toBe(SLUMP.harm);
      play(s, h, s => slumped(s) >= 1);
      expect(height(s)).toBe(-SLUMP.down);
      const more = play(s, h, s => s.open <= 0);
      expect(more).toBeGreaterThan(1);
      expect(more).toBeLessThan(SLUMP.beats[level] * BEAT);
    }
  });
  it(`${level}: a single blow in the pattern, and he does not slump`, () => {
    for (const phase of [0, 1, 2]) {
      const s = begin(level, phase);
      play(s, dummy(true), s => s.step === 2 || s.open > 0);
      expect(s.open).toBe(0);
      expect(s.step).toBe(2);
    }
  });
}
it('a shot in the open heart does twice as much, and there is always something to shoot at', () => {
  const s = begin(),
    h = dummy(false),
    shoot = () => {
      const was = s.hp,
        [x, y] = targets(s)[0];
      h.shots.push({ x, y });
      step(s, h, DT);
      h.shots.length = 0;
      return was - s.hp;
    };
  expect(shoot()).toBe(1);
  play(s, h, s => {
    expect(targets(s).length).toBeGreaterThan(0);
    return s.open > 0;
  });
  expect(shoot()).toBe(SLUMP.harm);
});
it('three patterns in a phase, in the same order, and the second time with a twist', () => {
  for (const [phase, p] of PHASES.entries()) {
    expect(p.bars.length).toBe(3);
    const s = begin('normal', phase),
      h = dummy(false),
      seen: string[] = [];
    let was = 0;
    play(
      s,
      h,
      s => {
        if (s.step !== was) {
          was = s.step;
          seen.push(p.bars[s.bar].name + (twisted(s) ? '*' : ''));
        }
        return s.step === 7;
      },
      90,
    );
    expect(seen).toEqual([...p.bars.map(b => b.name), ...p.bars.map(b => b.name + '*'), p.bars[0].name + '*']);
    for (const b of p.bars) expect(b.twist).not.toEqual(b.cues);
  }
});
it('no more than two kinds of danger at once until the last phase', () => {
  for (const phase of [0, 1])
    for (const b of PHASES[phase].bars)
      for (const c of [b.cues, b.twist]) expect(new Set(c.map(q => q.kind)).size, b.name).toBeLessThanOrEqual(2);
  for (const b of PHASES[2].bars)
    for (const c of [b.cues, b.twist]) expect(new Set(c.map(q => q.kind)).size, b.name).toBeLessThanOrEqual(3);
});
it('the picture stands still for a great blow, and a jump pressed meanwhile is not lost', () => {
  const r = new Run('normal', { saint: true });
  r.cheats = { ...r.cheats, immune: true };
  let n = 0;
  while (!r.heard.some(e => e.kind === 'slam') && n++ < 3000) r.step(DT, {}, 192);
  expect(n).toBeLessThan(3000);
  const t = r.time;
  r.step(DT, { jump: true }, 192);
  expect(r.time).toBe(t);
  for (let i = 0; i < 6; i++) r.step(DT, {}, 192);
  expect(r.time).toBeGreaterThan(t);
  expect(r.hero.y).toBeGreaterThan(0);
});

it('no slump costs him more than its share of the form, however hard he is hit: then he rises early', () => {
  for (const level of levels)
    for (const phase of [0, 1, 2])
      for (const power of [1, 7]) {
        const s = begin(level, phase),
          h = dummy(false),
          full = PHASES[phase].hp;
        play(s, h, s => s.open > 0);
        const was = s.hp;
        let n = 0,
          seconds = 0;
        for (; s.open > SLUMP.rises; seconds += DT) {
          const [x, y] = targets(s)[0];
          if (n++ % 6 === 0) h.shots.push({ x, y, power });
          step(s, h, DT);
          h.shots.length = 0;
        }
        const lost = (was - s.hp) / full;
        expect(lost).toBeLessThan(SLUMP.share + (power * SLUMP.harm) / full);
        if (power > 1) {
          expect(lost).toBeGreaterThanOrEqual(SLUMP.share);
          expect(seconds).toBeLessThan(1.2);
          expect(targets(s)[0][3]).toBe(1);
        }
      }
});

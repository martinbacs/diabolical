import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { findTick, nextBar, place, position } from '../engine/audio/timing';
import { EFFECTS, MIX } from '../game/audio/GameAudio';
import sheet from '../game/audio/tracks.json';
import { SOUNDS } from '../tools/audio/sounds';

describe('music timing', () => {
  it('plays the intro once, then repeats the loop', () => {
    expect(position(1, 0, 4, 10)).toBe(1);
    expect(position(9.5, 0, 4, 10)).toBe(9.5);
    expect(position(11, 0, 4, 10)).toBe(5);
    expect(position(17, 0, 4, 10)).toBe(5);
  });
  it('finds the next bar line and never one that is too close', () => {
    expect(nextBar(5, 1, 2)).toBe(7);
    expect(nextBar(4.97, 1, 2)).toBe(7);
    expect(nextBar(4.9, 1, 2)).toBe(5);
    expect(nextBar(0, 3, 2)).toBe(3);
  });
  it('finds the hidden tick wherever a decoder puts it', () => {
    const d = new Float32Array(48000);
    d[2400 + 1105] = -0.7;
    d[2400 + 1106] = 0.2;
    expect(findTick(d, 48000)).toBeCloseTo(3505 / 48000, 6);
  });
  it('puts sounds left and right, and makes far ones quieter', () => {
    expect(place(0, 0, 192)).toEqual({ pan: 0, gain: 1 });
    expect(place(-192, 0, 192).pan).toBeCloseTo(-0.7);
    expect(place(384, 0, 192).gain).toBeCloseTo(0.2);
  });
});
describe('audio files', () => {
  const names = readdirSync('assets/audio/sfx').map(f => f.replace(/\.\w+$/, ''));
  it('has every take of every sound, and rules for each', () => {
    expect(Object.keys(EFFECTS).sort()).toEqual(Object.keys(SOUNDS).sort());
    expect(names.sort()).toEqual(
      Object.entries(SOUNDS)
        .flatMap(([n, s]) => Array.from({ length: s.takes }, (_, i) => n + (i + 1)))
        .sort(),
    );
  });
  it('has a file for every layer, and a place for it in every mix', () => {
    for (const t of Object.values(sheet.tracks))
      for (const l of t.layers) {
        expect(existsSync(`assets/audio/${l}.mp3`)).toBe(true);
        for (const m of Object.values(MIX)) expect(m).toHaveProperty(l);
      }
  });
  it('is one song at three speeds, so it can change speed without starting over', () => {
    const { zone, boss, gates } = sheet.tracks;
    for (const t of [zone, boss])
      expect([t.name, t.made, t.layers, t.sections]).toEqual([gates.name, gates.made, gates.layers, gates.sections]);
  });
  // The lungs and every boss attack take their time from these. A new number here is a different fight.
  it('keeps the speeds that the road and the fights are built on', () => {
    expect([sheet.tracks.zone.bpm, sheet.tracks.boss.bpm, sheet.tracks.gates.bpm]).toEqual([108, 114, 100]);
  });
  it('stays small enough for a web page', () => {
    let n = 0;
    for (const f of [
      'bass.mp3',
      'drums.mp3',
      'tune.mp3',
      'menu.mp3',
      'ambience.mp3',
      ...readdirSync('assets/audio/sfx').map(x => `sfx/${x}`),
    ])
      n += readFileSync(`assets/audio/${f}`).length;
    // 13.5 until the start screen got a song of its own.
    expect(n).toBeLessThan(14.6e6);
  });
});

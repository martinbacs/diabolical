import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { DEFAULTS, SETTINGS, TABS } from '../engine/renderer/settings';
import { LabState, clean, fromText, toText } from '../tools/visual-laboratory/state';
import { PLAIN, PRESETS } from '../tools/visual-laboratory/presets';

const by = (k: string) => SETTINGS.find(s => s.key === k)!;
describe('controls', () => {
  it('have unique keys, known tabs and legal defaults', () => {
    expect(new Set(SETTINGS.map(s => s.key)).size).toBe(SETTINGS.length);
    for (const s of SETTINGS) {
      expect(TABS, s.key).toHaveProperty(s.tab);
      expect(clean(s, s.def), s.key).toBe(s.def);
    }
  });
  it('are all read by the engine or the game', () => {
    const files = ['engine/renderer/Renderer.ts', 'engine/core/Stage.ts', 'game/Encounter.ts']
      .map(f => readFileSync(f, 'utf8'))
      .join('\n');
    for (const s of SETTINGS) expect(new RegExp(`\\b(s|look)\\.${s.key}\\b`).test(files), s.key).toBe(true);
  });
  it('presets only use legal values', () => {
    for (const [n, p] of Object.entries({ ...PRESETS, PLAIN }))
      for (const [k, v] of Object.entries(p)) {
        expect(by(k), `${n}.${k}`).toBeDefined();
        expect(clean(by(k), v), `${n}.${k}`).toBe(v);
      }
  });
});
describe('state', () => {
  it('clamps, snaps and refuses nonsense', () => {
    const l = new LabState();
    l.set('light', 99);
    expect(l.look.light).toBe(3);
    l.set('light', NaN);
    expect(l.look.light).toBe(3);
    l.set('theme', 'constructor');
    expect(l.look.theme).toBe('ossuary');
    l.set('fogCol', 'red');
    expect(l.look.fogCol).toBe(DEFAULTS.fogCol);
    l.set('nope', 1);
    expect(l.look.nope).toBeUndefined();
  });
  it('keeps the same look object, which the renderer holds', () => {
    const l = new LabState(),
      o = l.look;
    l.apply(PRESETS['Rot']);
    l.undo();
    l.mutate(1);
    expect(l.look).toBe(o);
  });
  it('treats one drag as one undo step', () => {
    let t = 0;
    const l = new LabState({}, () => t);
    for (let i = 1; i <= 10; i++) {
      t += 50;
      l.set('light', 1 + i * 0.1);
    }
    t += 5000;
    l.set('light', 0.5);
    l.undo();
    expect(l.look.light).toBe(2);
    l.undo();
    expect(l.look.light).toBe(1);
    expect(l.canUndo).toBe(false);
    l.redo();
    expect(l.look.light).toBe(2);
    l.set('haze', 2);
    expect(l.canRedo).toBe(false);
  });
  it('mutation respects locks and limits, and undoes in one step', () => {
    const l = new LabState();
    l.locks.add('light');
    l.mutate(1);
    for (const s of SETTINGS) {
      expect(clean(s, l.look[s.key]), s.key).toBe(l.look[s.key]);
      if (s.tab === 'light' || s.tab === 'scene') expect(l.look[s.key], s.key).toBe(s.def);
    }
    expect(l.look).not.toEqual(DEFAULTS);
    l.undo();
    expect(l.look).toEqual(DEFAULTS);
  });
  it('looks survive a trip through text', () => {
    const l = new LabState(PRESETS['Blood mass']);
    expect(fromText(toText(l.look, 'X'))).toEqual({ name: 'X', look: l.look });
    expect(() => fromText('hello')).toThrow();
    expect(() => fromText('null')).toThrow();
  });
  it('drops illegal values from pasted text', () => {
    expect(fromText('{"format":"diabolical-look","look":{"light":"<b>","haze":500,"evil":1}}').look).toEqual({
      ...DEFAULTS,
      haze: 3,
    });
  });
});
describe('publishing', () => {
  it('uses no absolute asset paths, so any subfolder works', () => {
    for (const f of readdirSync('.').filter(f => f.endsWith('.html')))
      expect(readFileSync(f, 'utf8'), f).not.toMatch(/(src|href)="\//);
  });
});
describe('safety', () => {
  it('ships no heavy carving shader in the game or the laboratory', () => {
    for (const f of [
      'engine/renderer/Renderer.ts',
      'engine/renderer/Carvings.ts',
      'engine/core/Stage.ts',
      'game/carvings.ts',
      'tools/visual-laboratory/main.ts',
    ])
      expect(readFileSync(f, 'utf8'), f).not.toMatch(/shaders\/sculpt|bake\/Sculptor/);
  });
  it('has a carving file for every sculpture', async () => {
    const { CARVINGS, FILES } = await import('../game/carvings');
    expect(Object.keys(FILES).sort()).toEqual(Object.keys(CARVINGS).sort());
  });
});

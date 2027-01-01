// What hits monsters and what monsters say: real recordings played slowly, without any distortion. Picked by ear by the game's owner.
// Each maker is kept exactly as it was when it was picked. Where the recordings come from: recordings/SOURCES.md.
import { execFileSync } from 'node:child_process';
import { SR, db, layer, mono, peak, punch, reverb, scale, svf, type Mono } from './dsp.ts';
const { abs, floor, max, min } = Math;
const all = (sec: number, ...parts: [Mono, number, number?][]) => { const b = mono(sec); for (const [p, g, t] of parts) layer(b, p, g, t ?? 0); return b; };
const lp = (b: Mono, f: number) => svf(b, 'lp', f), hp = (b: Mono, f: number) => svf(b, 'hp', f);
const room = (b: Mono, wet: number, sec: number, tail: number, dark: number, size = 1) => { const x = new Float32Array(b.length + floor(tail * SR)); x.set(b); const w = reverb([x, x], sec, dark, size, 0.012); for (let i = 0; i < x.length; i++) x[i] += (w[0][i] + w[1][i]) * 0.5 * wet; return x; };
const shelf = new Map<string, Mono>();
const load = (name: string): Mono => { let b = shelf.get(name); if (!b) { const f = new URL(`./recordings/${name}.mp3`, import.meta.url).pathname; b = new Float32Array(new Uint8Array(execFileSync('ffmpeg', ['-v', 'error', '-i', f, '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-'], { maxBuffer: 1 << 28 })).buffer); shelf.set(name, b); } return b; };
/** A recording played slower (a rate under 1 is lower and longer), from a place for a while, with soft ends. */
export const tape = (name: string, rate: number, from = 0, len = 99, up = 0.004, down = 0.08): Mono => {
  const x = load(name); let m = 0; for (const v of x) m = max(m, abs(v)); if (!from) { while (abs(x[floor(from)]) < m * 0.06) from++; from = max(0, from / SR - 0.002); }
  const n = floor(min(len, (x.length / SR - from) / rate) * SR), b = new Float32Array(n);
  for (let i = 0; i < n; i++) { const j = from * SR + i * rate, k = floor(j), u = j - k, t = i / SR; b[i] = ((x[k] ?? 0) * (1 - u) + (x[k + 1] ?? 0) * u) / m * min(1, t / up) * min(1, (n / SR - t) / down); }
  return b;
};
const VOICES: [string, number][] = [['zombie5', 0.62], ['zombie3', 0.58], ['roar1', 0.62], ['zombie5', 0.52], ['roar2', 0.72], ['zombie3', 0.52]];
/** A creature's throat for any length: one of the recordings, lower the lower `pitch` is, and once more from the next when the first runs out. */
export const creature = (sec: number, pitch: number, seed: number, level: (t: number) => number): Mono => {
  const b = mono(sec); let t = 0;
  for (let k = seed; t < sec; k++) { const [name, rate] = VOICES[k % VOICES.length], one = tape(name, rate * max(0.72, min(1.35, (pitch / 48) ** 0.4)), 0, sec - t + 0.1, t ? 0.25 : 0.02, 0.35); layer(b, one, 1, t); t += max(0.3, one.length / SR - 0.4); }
  for (let i = 0; i < b.length; i++) b[i] *= level(i / SR); return hp(hp(lp(b, 1800), 85), 85);
};
/** Small bodies: a heavy punch and a dying voice. */
const die = (v: number) => room(lp(all(1, [tape(`impactPunch_heavy_${v}`, 0.8, 0, 0.6, 0.002, 0.3), 1], [tape(['zombie5', 'zombie3', 'zombie5'][v], [0.62, 0.58, 0.52][v], 0, 0.85, 0.03, 0.45), 0.42, 0.03]), 1900), 0.25, 1, 0.4, 1000);
export const RECORDED: Record<string, (v: number) => Mono> = {
  hit: v => lp(all(0.3, [tape(`impactPunch_medium_${v}`, 0.72, 0, 0.24, 0.002, 0.14), 1], [tape(`impactSoft_medium_${v}`, 0.9, 0, 0.16, 0.002, 0.08), 0.8]), 2800),
  enemyDie: die,
  enemyWake: v => room(lp(tape(['cow1', 'zombie3', 'cow1'][v], [0.72, 0.55, 0.6][v], 0, 1.15, 0.07, 0.5), 1500), 0.3, 1.3, 0.5, 1000),
  enemyDive: v => room(lp(tape(['gasp2', 'zombie3'][v], [0.55, 0.8][v], 0, 0.75, 0.03, 0.35), 1700), 0.25, 1, 0.35, 1100),
  giantRoar: () => room(lp(all(3.6, [tape('roar1', 0.62, 0, 3.4, 0.06, 1.2), 1], [tape('cow1', 0.36, 0, 3.4, 0.25, 1.3), 0.55, 0.05], [tape('roar2', 0.8, 0, 3.3, 0.08, 1.3), 0.6]), 1700), 0.45, 3, 1.3, 900, 1.3),
  blind: () => room(lp(all(3.2, [tape('impactPunch_heavy_0', 0.6, 0, 0.9, 0.002, 0.4), 1], [tape('squish4', 0.5, 0, 0.6, 0.004, 0.3), 0.3], [tape('zombie5', 0.5, 0, 1.2, 0.05, 0.6), 0.4, 0.08], [tape('impactSoft_heavy_0', 0.42, 0, 1.3, 0.004, 0.6), 1.5, 0.8], [tape('roar1', 0.5, 0.2, 2.2, 0.15, 1.4), 0.6, 0.82]), 1600), 0.45, 2.6, 1, 900, 1.2),
  // The same hands on what else can be shot: something hard, and something wet.
  bone: v => lp(all(0.26, [tape(`impactPunch_medium_${v}`, 0.95, 0, 0.2, 0.002, 0.12), 1], [tape(`impactSoft_medium_${v + 1}`, 1.1, 0, 0.14, 0.002, 0.08), 0.6]), 3200),
  clotHit: v => lp(all(0.26, [tape(`impactSoft_medium_${v + 1}`, 0.8, 0, 0.18, 0.002, 0.1), 1], [tape('squish4', 0.62 + v * 0.07, 0, 0.2, 0.004, 0.14), 0.35]), 2600),
  // Act 3's small ones die by the dozen, so they are shorter and lighter.
  gnawDie: v => room(lp(all(0.6, [tape(`impactPunch_medium_${v % 4}`, 0.8 + v * 0.04, 0, 0.4, 0.002, 0.2), 1], [tape(v % 2 ? 'zombie3' : 'zombie5', 0.78 + v * 0.05, 0, 0.5, 0.02, 0.3), 0.4, 0.02]), 1900), 0.15, 0.7, 0.2, 1000),
};
/** The last step for a sound in RECORDED: no rumble, its silence cut off, at its level. */
export const finish = (b0: Mono, level: number): Mono => {
  let b = hp(hp(b0, 55), 45); const top = peak([b, b]); let end = b.length; while (end > 480 && abs(b[end - 1]) < top * 0.0015) end--; b = b.slice(0, end);
  const f = min(b.length >> 2, 960); for (let i = 0; i < f; i++) b[b.length - 1 - i] *= i / f; scale(b, db(level - punch(b))); const p = peak([b, b]); if (p > 0.89) scale(b, 0.89 / p); return b;
};

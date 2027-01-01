// The few sounds made from real recordings, played slowly and without distortion: the small monster's death, which the game's owner called perfect, and act 3's cattle.
// Where the recordings come from: recordings/SOURCES.md.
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
/** Small bodies: a heavy punch and a dying voice. */
const die = (v: number) => room(lp(all(1, [tape(`impactPunch_heavy_${v}`, 0.8, 0, 0.6, 0.002, 0.3), 1], [tape(['zombie5', 'zombie3', 'zombie5'][v], [0.62, 0.58, 0.52][v], 0, 0.85, 0.03, 0.45), 0.42, 0.03]), 1900), 0.25, 1, 0.4, 1000);
export const RECORDED: Record<string, (v: number) => Mono> = {
  enemyDie: die,
};
/** The last step for a sound in RECORDED: no rumble, its silence cut off, at its level. */
export const finish = (b0: Mono, level: number): Mono => {
  let b = hp(hp(b0, 55), 45); const top = peak([b, b]); let end = b.length; while (end > 480 && abs(b[end - 1]) < top * 0.0015) end--; b = b.slice(0, end);
  const f = min(b.length >> 2, 960); for (let i = 0; i < f; i++) b[b.length - 1 - i] *= i / f; scale(b, db(level - punch(b))); const p = peak([b, b]); if (p > 0.89) scale(b, 0.89 / p); return b;
};

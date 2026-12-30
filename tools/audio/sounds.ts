// Every sound effect: dry, brutal cracks and crunches, close up. No sliding tones, no bubbles, no bells.
import { SR, clamp, db, limit, punch, layer, mix, mono, peak, random, reverb, reverse, scale, svf, voice, warm, type Mono } from './dsp.ts';
import { PATCH, anvil, bone, struck } from './kit.ts';
const { PI, sin, exp, pow, min, max, abs, floor } = Math, TAU = PI * 2;
type F = number | ((t: number) => number); const at = (f: F, t: number) => typeof f === 'number' ? f : f(t);
/** A line through [time, value] points. */
export const path = (...p: [number, number][]) => (t: number) => { let i = 0; while (i < p.length - 2 && t > p[i + 1][0]) i++; const [a, x] = p[i], [b, y] = p[i + 1]; return mix(x, y, clamp((t - a) / (b - a), 0, 1)); };

/** Filtered air. */
export function air(seconds: number, freq: F, q: number, level: (t: number) => number, seed = 1): Mono { const b = mono(seconds), r = random(seed); for (let i = 0; i < b.length; i++) b[i] = (r() * 2 - 1) * level(i / SR); return svf(b, 'bp', t => at(freq, t), q); }
/** A throat: torn vocal folds through three moving mouth resonances. Never says anything. */
export function throat(seconds: number, pitch: F, mouth: [F, F, F], level: (t: number) => number, o: { rough?: number; breath?: number; seed?: number; drive?: number } = {}): Mono {
  const b = mono(seconds), r = random(o.seed ?? 1), rough = o.rough ?? 0.3; let p = 0, jit = 0, sub = 1;
  for (let i = 0; i < b.length; i++) { const t = i / SR; if (!(i % 90)) jit += ((r() * 2 - 1) * rough - jit) * 0.5; p += at(pitch, t) * (1 + jit) / SR; if (p >= 1) { p -= 1; sub = r() < rough ? 0.35 + r() * 0.4 : 1; } b[i] = ((pow(1 - p, 3) * 2 - 0.5) * sub + (r() * 2 - 1) * (o.breath ?? 0.25)) * level(t); }
  const out = mono(seconds); mouth.forEach((f, i) => layer(out, svf(b, 'bp', t => at(f, t), [5, 7, 8][i]), [1, 0.8, 0.5][i])); return warm(layer(out, svf(b, 'lp', 220), 0.35), o.drive ?? 4);
}
export const fall = (d: number, a = 0.001) => (t: number) => min(1, t / a) * exp(-t / d), swell = (len: number, k = 2) => (t: number) => pow(sin(PI * clamp(t / len, 0, 1)), k);
export const all = (seconds: number, ...parts: [Mono, number, number?][]) => { const b = mono(seconds); for (const [p, g, t] of parts) layer(b, p, g, t ?? 0); return b; };
/** Puts a mono sound in the shared hall. */
export const room = (b: Mono, wetness: number, seconds = 1.6, tail = 0.8, dark = 3200) => { const x = new Float32Array(b.length + tail * SR); x.set(b); const w = reverb([x, x], seconds, dark, 1.1, 0.012); for (let i = 0; i < x.length; i++) x[i] += (w[0][i] + w[1][i]) * 0.5 * wetness; return x; };
const lowpass = (b: Mono, f: F) => svf(b, 'lp', f), highpass = (b: Mono, f: F) => svf(b, 'hp', f);

// ---- The five things every sound is made of
/** Weight: a low knock that is over at once. */
const thump = (f: number, d: number, knock = 60): Mono => { const b = mono(d * 5); let p = 0; for (let i = 0; i < b.length; i++) { const t = i / SR; p += (f * 1.4 + knock * 1.3 * exp(-t / 0.009)) / SR; b[i] = sin(TAU * p) * exp(-pow(t / d, 1.5)); } return b; };
/** Noise that starts open and chokes shut. */
const blast = (sec: number, from: number, to: number, close: number, d: number, seed: number): Mono => { const b = mono(sec), r = random(seed); for (let i = 0; i < b.length; i++) { const t = i / SR; b[i] = (r() * 2 - 1) * (exp(-t / d) + 0.7 * exp(-t / 0.004)); } return svf(svf(b, 'lp', t => to + (from - to) * exp(-t / close)), 'hp', 45); };
/** Something hard giving way: a crowd of tiny breaks. `lean` above 1 crowds them at the start, below 1 at the end. */
const crunch = (sec: number, n: number, dark: number, seed: number, lean = 1.8): Mono => { const b = mono(sec), r = random(seed); for (let k = 0; k < n; k++) { const s = floor(pow(r(), lean) * sec * 0.8 * SR), g = (0.3 + r()) * (lean < 1 ? 0.3 + s / b.length : 1 - s / b.length), d = 0.002 + r() * 0.007; for (let i = 0; i < d * 6 * SR && s + i < b.length; i++) b[s + i] += (r() * 2 - 1) * exp(-i / SR / d) * g; } return svf(warm(svf(b, 'bp', dark, 0.6), 5), 'lp', dark * 3.2); };
/** Dull, heavy metal. */
const iron = (f: number, seed: number, d = 1) => lowpass(struck([[188 * f, 0.16 * d, 0.7], [301 * f, 0.13 * d, 0.8], [517 * f, 0.09 * d, 0.7], [883 * f, 0.05 * d, 0.6], [1490 * f, 0.03 * d, 0.4]], 0.8 * d, { hit: 1, seed, drive: 4 }), 3600);
/** A ruined throat, far down. */
const demon = (sec: number, pitch: number, seed: number, d = 0.35) => lowpass(throat(sec, t => pitch * (1 + 0.25 * sin(t * 13)) * exp(-t * 0.5), [310, 680, 1500], t => min(1, t / 0.03) * exp(-max(0, t - sec * 0.35) / d), { rough: 0.85, breath: 1.1, seed, drive: 9 }), 1900);
/** Bone or sinew under load: it holds, then slips, over and over. */
const creak = (sec: number, rate: F, body: number, level: (t: number) => number, seed: number): Mono => { const b = mono(sec), r = random(seed); let p = 1; for (let i = 0; i < b.length; i++) { const t = i / SR; p += at(rate, t) * (0.6 + r() * 0.8) / SR; if (p >= 1) { p -= 1; const g = level(t) * (0.5 + r() * 0.7); for (let j = 0; j < 90 && i + j < b.length; j++) b[i + j] += (r() * 2 - 1) * exp(-j / 24) * g; } } return lowpass(warm(all(sec, [svf(b, 'bp', body, 4), 3], [svf(b, 'bp', body * 2.3, 5), 1.6], [b, 0.25]), 4), body * 6); };
/** Something heavy dragged over stone. */
const grind = (sec: number, body: number, level: (t: number) => number, seed: number): Mono => { const b = mono(sec), r = random(seed); let g = 0, want = 0; for (let i = 0; i < b.length; i++) { if (!(i % 260)) want = pow(r(), 2.2); g += (want - g) * 0.02; b[i] = (r() * 2 - 1) * g * level(i / SR); } return lowpass(warm(svf(b, 'bp', body, 0.7), 5), body * 3.5); };
/** Wet meat: noise that slaps shut, then sticks and lets go in small tears. */
const flesh = (sec: number, body: number, d: number, seed: number): Mono => { const b = mono(sec), r = random(seed); let g = 1, want = 1; for (let i = 0; i < b.length; i++) { const t = i / SR; if (!(i % 420)) want = r() < 0.45 ? 1 : 0.12; g += (want - g) * 0.03; b[i] = (r() * 2 - 1) * (exp(-t / 0.006) * 1.3 + g * exp(-t / d) * min(1, t / 0.01)); } return lowpass(warm(all(sec, [svf(b, 'bp', t => body * (0.8 + 1.4 * exp(-t / 0.03)), 1.3), 1.6], [svf(b, 'bp', body * 2.6, 1.6), 0.7]), 4), body * 5); };
const cracks = (list: number[], size: number, dark: number, seed: number): [Mono, number, number][] => list.map((t, i) => [crunch(0.11, 9, dark * (1 + (i % 3) * 0.12), seed + i * 3), size, t]);
const hold = (len: number, rise = 0.05, drop = 0.1) => (t: number) => min(1, t / rise) * clamp((len - t) / drop, 0, 1);

export interface Sound { /** One maker, called once for each variation. */ make: (v: number, r: () => number) => Mono; takes: number; /** Loudness of its loudest tenth of a second, in LUFS. This is the balance between sounds; the player adds no volumes of its own. */ level: number; /** Keeps more of its low end: only for the few sounds that should be felt. */ deep?: boolean }
export const SOUNDS: Record<string, Sound> = {
  // ---- The hero
  shot: { takes: 4, level: -20, make: v => lowpass(warm(all(0.16, [blast(0.1, 9000, 700, 0.006, 0.013, v + 51), 2], [thump(60 + v * 3, 0.045, 110), 0.67], [crunch(0.07, 7, 1500, v + 52), 0.7]), 9), 7000) },
  jump: { takes: 2, level: -25, make: v => all(0.25, [crunch(0.12, 6, 700, v + 53), 0.7], [lowpass(air(0.22, 500, 0.6, fall(0.05, 0.02), v + 54), 1300), 1.6], [thump(65, 0.04, 30), 0.7]) },
  land: { takes: 2, level: -22, make: v => warm(all(0.25, [thump(52, 0.06, 80), 1.4], [crunch(0.14, 12, 800, v + 55), 0.9]), 3) },
  step: { takes: 4, level: -31, make: v => all(0.12, [crunch(0.07, 5, 620 + v * 70, v + 20), 1], [thump(74 + v * 3, 0.022, 40), 0.7]) },
  hurt: { takes: 2, level: -13, make: v => room(warm(all(0.5, [crunch(0.3, 34, 950, v + 1), 1.3], [thump(48, 0.11, 130), 1.5], [blast(0.25, 4200, 240, 0.018, 0.045, v + 3), 1.5], [demon(0.4, 74 + v * 8, v + 5, 0.1), 0.5]), 5), 0.15, 0.7, 0.2, 1300) },
  death: { takes: 1, level: -11, deep: true, make: () => room(warm(all(1.9, [crunch(1.1, 150, 820, 4), 1.4], [thump(40, 0.2, 130), 1.8], [blast(0.5, 3600, 150, 0.03, 0.09, 5), 1.5], [demon(1.3, 50, 6, 0.4), 0.8, 0.05], [thump(46, 0.11, 70), 1.2, 0.72], [crunch(0.4, 40, 640, 7), 1, 0.72], ...cracks([0.98, 1.13, 1.4], 0.5, 700, 8)), 4), 0.3, 1.5, 0.6, 1100) },
  respawn: { takes: 1, level: -18, make: () => room(warm(all(1.2, [reverse(crunch(0.75, 70, 900, 11)), 1.1], [lowpass(air(0.8, path([0, 260], [0.75, 1100]), 0.7, t => pow(min(1, t / 0.74), 2) * (t < 0.76 ? 1 : 0), 12), 1500), 1.8], [thump(50, 0.1, 120), 1.5, 0.76], [crunch(0.2, 16, 1250, 13), 1.2, 0.76]), 4), 0.25, 1, 0.4, 1200) },
  pickup: { takes: 1, level: -19, make: () => warm(all(0.4, [crunch(0.07, 6, 900, 14), 1], [crunch(0.08, 8, 1500, 15), 1.3, 0.1], [iron(1.7, 16, 0.4), 0.5, 0.1], [thump(62, 0.06, 90), 0.9, 0.1]), 4) },
  /** Thrown sideways in mid-air: a kick of air and a joint snapping straight. */
  dash: { takes: 2, level: -21, make: v => warm(all(0.24, [crunch(0.06, 6, 1150 + v * 120, v + 170), 1], [lowpass(air(0.22, path([0, 1500], [0.07, 900], [0.22, 420]), 0.6, t => min(1, t / 0.012) * exp(-t / 0.055), v + 172), 3200), 2.6], [thump(58, 0.045, 90), 0.9]), 4) },
  /** Out of breath: air dragged in through a ruined chest, then let go. */
  winded: { takes: 1, level: -25, make: () => lowpass(all(0.58, [air(0.24, 760, 0.8, swell(0.23, 1.2), 174), 1.3], [air(0.34, 430, 0.8, swell(0.33, 0.9), 175), 1.8, 0.23], [throat(0.32, t => 62 - 30 * t, [380, 820, 1700], swell(0.31, 1), { rough: 0.9, breath: 1.8, seed: 176, drive: 5 }), 0.35, 0.24]), 2000) },
  // ---- What the shots meet
  hit: { takes: 4, level: -20, make: v => warm(all(0.22, [crunch(0.16, 16, 1100 + v * 120, v + 57), 1.2], [thump(64, 0.045, 100), 0.59], [blast(0.12, 2800, 300, 0.01, 0.02, v + 58), 1]), 4) },
  bone: { takes: 3, level: -19, make: v => warm(all(0.24, [crunch(0.05, 5, 1900 + v * 180, v + 61), 1.5], [bone(0.5 + v * 0.06, v + 62), 0.7], [crunch(0.14, 9, 1200, v + 63), 0.8, 0.03], [thump(70, 0.035, 90), 0.5]), 5) },
  blocked: { takes: 3, level: -21, make: v => lowpass(warm(all(0.3, [iron(2.3 + v * 0.16, v + 64, 0.45), 1], [blast(0.05, 5000, 900, 0.004, 0.008, v + 65), 1]), 3), 4500) },
  // ---- The zone
  enemyWake: { takes: 3, level: -19, make: v => all(0.7, [crunch(0.5, 26, 750, v + 64), 0.8], [demon(0.6, 47 + v * 5, v + 65, 0.15), 0.8]) },
  scrabble: { takes: 3, level: -27, make: (v, r) => all(0.3, ...cracks([0, 1, 2, 3, 4].map(i => i * 0.045 + r() * 0.015), 0.8, 1050 + v * 90, v * 20 + 90)) },
  enemyDive: { takes: 2, level: -17, make: v => warm(all(0.6, [lowpass(throat(0.5, t => (92 + v * 9) * (1 + 0.3 * sin(t * 41)), [520, 1150, 2100], hold(0.45, 0.02, 0.25), { rough: 0.9, breath: 1.4, seed: v + 80, drive: 9 }), 2800), 0.9], [air(0.5, 620, 0.6, swell(0.5, 1.3), v + 81), 1.4], [crunch(0.16, 12, 1200, v + 82), 0.8]), 3) },
  enemyOpen: { takes: 2, level: -20, make: v => all(0.65, [crunch(0.6, 60, 780 + v * 80, v + 83, 0.7), 1.2], [creak(0.55, t => 28 + 70 * t, 420, hold(0.55, 0.05, 0.05), v + 84), 0.7], [demon(0.6, 41, v + 85, 0.25), 0.5]) },
  enemyShot: { takes: 3, level: -18, make: v => lowpass(warm(all(0.3, [blast(0.2, 3400, 330, 0.02, 0.035, v + 86), 2], [thump(54 + v * 3, 0.065, 90), 0.8], [demon(0.2, 84 + v * 6, v + 87, 0.05), 0.6]), 7), 4200) },
  enemyDie: { takes: 3, level: -14, deep: true, make: v => room(warm(all(0.8, [crunch(0.7, 80, 850, v + 59), 1.3], [thump(42, 0.15, 110), 1.7], [blast(0.4, 3000, 160, 0.03, 0.07, v + 60), 1.4], [demon(0.5, 58, v + 61, 0.12), 0.35]), 4), 0.2, 0.9, 0.3, 1200) },
  cocoon: { takes: 1, level: -16, make: () => warm(all(1, [crunch(0.5, 110, 1100, 88, 0.6), 1.2], [creak(0.48, t => 40 + 160 * t, 560, hold(0.48, 0.04, 0.02), 89), 0.7], [thump(46, 0.13, 90), 1.5, 0.48], [blast(0.35, 1500, 190, 0.03, 0.06, 90), 1.5, 0.48], [crunch(0.3, 26, 700, 91), 0.9, 0.49]), 4) },
  // ---- The lungs that grow out of the road
  /** Landing on one: a wet slap, and the air pushed out of it. */
  lung: { takes: 2, level: -22, make: v => warm(all(0.34, [flesh(0.22, 480 + v * 50, 0.045, v + 190), 1.4], [thump(56 + v * 4, 0.06, 70), 1.2], [lowpass(air(0.32, path([0, 900], [0.32, 380]), 0.6, t => min(1, t / 0.03) * exp(-t / 0.085), v + 192), 2200), 2.2]), 3) },
  /** Landing while it fills: it slaps, gasps and throws. */
  lungThrow: { takes: 2, level: -17, make: v => room(lowpass(warm(all(0.66, [flesh(0.3, 400 + v * 40, 0.07, v + 194), 1.5], [thump(46 + v * 2, 0.12, 110), 1.7], [air(0.6, path([0, 420], [0.16, 1250], [0.6, 500]), 0.6, t => min(1, t / 0.05) * exp(-max(0, t - 0.1) / 0.15), v + 196), 2.8], [throat(0.55, t => (54 + v * 5) * (1 + 0.5 * exp(-pow((t - 0.12) / 0.1, 2))), [440, 900, 1900], t => min(1, t / 0.04) * exp(-max(0, t - 0.12) / 0.14), { rough: 0.9, breath: 1.7, seed: v + 198, drive: 8 }), 0.6]), 4), 2300), 0.15, 0.8, 0.2, 1100) },
  /** Shot: it chokes on something. The ash follows. */
  lungHurt: { takes: 2, level: -19, make: v => lowpass(warm(all(0.46, [flesh(0.16, 700, 0.03, v + 200), 1], [throat(0.42, t => 70 + v * 6 - 40 * t, [330, 760, 1700], t => hold(0.42, 0.01, 0.06)(t) * (0.15 + 0.85 * pow(abs(sin(t * (62 + 60 * t))), 4)), { rough: 0.95, breath: 1.6, seed: v + 202, drive: 9 }), 1.2]), 4), 2300) },
  /** Two hard coughs, the second full of burning ash. */
  lungCough: { takes: 2, level: -15, make: v => lowpass(warm(all(0.68, ...[0, 0.17].flatMap((t, i): [Mono, number, number][] => [[blast(0.3, 3200, 380, 0.035, 0.05 + i * 0.05, v * 5 + i + 204), 1.3 + i * 0.6, t], [throat(0.24, 88 + v * 6 - i * 16, [520, 1100, 2100], fall(0.06 + i * 0.03, 0.004), { rough: 0.95, breath: 1.8, seed: v * 5 + i + 206, drive: 9 }), 0.9, t], [thump(58 - i * 8, 0.06, 80), 0.8, t]]), [crunch(0.46, 40, 1500, v + 208), 0.9, 0.18], [air(0.46, 780, 0.6, fall(0.13, 0.01), v + 210), 1.4, 0.18]), 5), 4200) },
  /** Flattened by the Saint's hand. It plays under the slam, so it stays out of the low end and lands in the middle. */
  lungCrushed: { takes: 1, level: -13, make: () => room(warm(all(0.66, [flesh(0.6, 760, 0.15, 212), 1.8], [flesh(0.4, 1250, 0.08, 213), 1.1, 0.03], [crunch(0.45, 46, 1300, 214), 1], [blast(0.4, 5200, 520, 0.05, 0.07, 215), 1.2], [air(0.5, path([0, 1300], [0.5, 520]), 0.7, fall(0.12, 0.01), 216), 1.4, 0.04]), 5), 0.15, 0.8, 0.2, 1500) },
  vent: { takes: 2, level: -17, make: v => lowpass(warm(all(0.95, [thump(44, 0.12, 60), 1], [air(0.9, path([0, 900], [0.1, 560], [0.9, 240]), 0.5, t => min(1, t / 0.012) * exp(-t / 0.32), v + 92), 2.6], [grind(0.9, 420, t => exp(-t / 0.4), v + 93), 1.2], [crunch(0.7, 34, 1300, v + 94), 0.5]), 5), 3200) },
  checkpoint: { takes: 1, level: -18, make: () => room(warm(all(1.2, [creak(0.3, t => 34 + 160 * t, 380, hold(0.3, 0.03, 0.02), 95), 0.8], [thump(44, 0.16, 120), 1.5, 0.3], [iron(0.8, 96, 0.8), 0.5, 0.3], [crunch(0.25, 20, 950, 97), 1.1, 0.3], [lowpass(air(0.8, 420, 0.7, swell(0.8, 1.4), 98), 900), 1, 0.38]), 3), 0.35, 1.5, 0.6, 1000) },
  gate: { takes: 1, level: -12, deep: true, make: () => room(warm(all(2.6, [grind(2.05, 260, hold(2.03, 0.25, 0.03), 94), 2.4], [creak(2.05, t => 16 + 10 * sin(t * 2.3) + 12 * t, 240, hold(2.03, 0.3, 0.03), 95), 1.1], ...cracks([0.32, 0.74, 1.02, 1.46, 1.7], 0.9, 560, 96), [thump(34, 0.34, 130), 2.2, 2.03], [crunch(0.5, 70, 600, 99), 1.4, 2.03], [iron(0.36, 98, 1.4), 0.8, 2.03]), 4), 0.35, 1.9, 0.8, 1000) },
  // ---- The Saint. Each attack begins with a different part of the body, so an ear can learn them; none of them is an alarm.
  warn: { takes: 2, level: -20, make: v => all(0.7, [lowpass(air(0.65, 330 + v * 30, 0.7, swell(0.65, 1), v + 100), 800), 1.8], [creak(0.6, t => 18 + 26 * t, 300, hold(0.6, 0.1, 0.2), v + 101), 0.8], [demon(0.6, 36, v + 102, 0.2), 0.4]) },
  /** Hawked up from deep in the chest. */
  warnSpit: { takes: 2, level: -18, make: v => lowpass(warm(all(0.6, [throat(0.5, t => 58 + v * 5 + 34 * t, [360, 820, 1900], t => hold(0.46, 0.015, 0.05)(t) * (0.35 + 0.65 * pow(abs(sin(t * 88)), 3)), { rough: 0.95, breath: 1.7, seed: v + 103, drive: 9 }), 1]), 3), 2600) },
  /** A fistful of small dry bones, shaken. */
  warnAlms: { takes: 2, level: -19, make: (v, r) => warm(all(0.55, ...Array.from({ length: 15 }, (_, i): [Mono, number, number] => [crunch(0.04, 3, 1700 + r() * 900, i * 5 + v * 90 + 200), 0.6 + r() * 0.6, i * 0.031 + r() * 0.012])), 3) },
  /** A shoulder coming out of its socket: three slow, heavy cracks. */
  warnHand: { takes: 2, level: -16, make: v => warm(all(0.75, ...[0, 0.17, 0.4].flatMap((t, i): [Mono, number, number][] => [[crunch(0.13, 14, 720 - i * 110, v * 9 + i + 240), 1.2 + i * 0.2, t], [thump(60 - i * 6, 0.055, 100), 0.9, t]]), [creak(0.36, 30, 330, hold(0.36, 0.05, 0.03), v + 246), 0.5, 0.04]), 4) },
  /** A long bone dragged across the floor. */
  warnSweep: { takes: 2, level: -18, make: v => warm(all(0.8, [grind(0.75, 640 + v * 60, hold(0.75, 0.015, 0.2), v + 250), 2.2], [creak(0.7, t => 70 + 50 * t, 760, hold(0.7, 0.015, 0.2), v + 251), 0.4]), 4) },
  /** Several ruined throats on one low note. */
  warnLitany: { takes: 2, level: -17, make: v => room(lowpass(all(0.8, ...[55, 58.5, 82, 110].map((f, i): [Mono, number] => [throat(0.75, f * (1 - v * 0.05), [330 + i * 30, 640, 1700], hold(0.75, 0.05, 0.2), { rough: 0.35, breath: 0.35, seed: v * 5 + i + 260, drive: 6 }), 0.5])), 1700), 0.4, 1.4, 0.4, 900) },
  /** The jaw, opening further than it should: cracks that come closer and closer. */
  warnBite: { takes: 2, level: -16, make: v => warm(all(1.15, ...cracks([0, 0.21, 0.39, 0.54, 0.66, 0.76, 0.84, 0.91, 0.97, 1.02], 1.1, 560, v * 40 + 270), [thump(50, 0.07, 80), 1, 0], [creak(1.05, t => 20 + 90 * t * t, 260, t => hold(1.05, 0.03, 0.05)(t) * (0.3 + 0.7 * t), v + 300), 1], [demon(1, 33, v + 301, 0.6), 0.4]), 3) },
  spit: { takes: 3, level: -16, make: v => lowpass(warm(all(0.4, [blast(0.3, 4200, 260, 0.022, 0.05, v + 104), 2], [thump(50 + v * 3, 0.08, 120), 1], [demon(0.3, 66 + v * 6, v + 105, 0.07), 0.8], [crunch(0.12, 9, 1000, v + 106), 0.6]), 6), 4600) },
  spark: { takes: 3, level: -28, make: v => crunch(0.14, 6, 1700 + v * 250, v + 107) },
  coal: { takes: 2, level: -21, make: v => lowpass(all(0.8, [air(0.75, path([0, 300], [0.65, 640]), 0.7, t => pow(min(1, t / 0.65), 1.6) * clamp((0.75 - t) * 10, 0, 1), v + 108), 2], [crunch(0.72, 40, 1200, v + 109, 0.6), 0.7]), 2600) },
  coalLand: { takes: 2, level: -16, make: v => warm(all(0.6, [thump(48, 0.1, 100), 1.4], [blast(0.35, 2600, 200, 0.025, 0.06, v + 110), 1.6], [crunch(0.5, 44, 900 + v * 90, v + 111), 1]), 5) },
  slam: { takes: 2, level: -9, deep: true, make: v => room(warm(all(1.1, [thump(35, 0.28, 140), 2], [crunch(0.9, 130, 650 + v * 50, 62 + v * 100), 1.4], [blast(0.7, 3600, 110, 0.04, 0.12, 63 + v * 100), 1.7]), 6), 0.25, 1.4, 0.6, 1100) },
  ring: { takes: 1, level: -13, deep: true, make: () => room(warm(all(1.3, [thump(48, 0.14, 90), 0.9], [grind(1.2, 480, t => exp(-t / 0.42), 115), 2.2], [blast(0.8, 1700, 130, 0.12, 0.2, 116), 1.4], [crunch(1, 80, 760, 117, 1.2), 0.9]), 4), 0.35, 1.6, 0.7, 1000) },
  bite: { takes: 1, level: -9, deep: true, make: () => room(warm(all(1.1, [crunch(0.05, 9, 1500, 118), 2], [iron(0.6, 119, 0.7), 0.8], [thump(36, 0.24, 170), 2.2], [blast(0.5, 5200, 120, 0.02, 0.08, 120), 2], [crunch(0.8, 90, 700, 121), 1.4, 0.05], [crunch(0.3, 26, 1100, 122), 0.9, 0.16]), 6), 0.25, 1.4, 0.6, 1200) },
  /** Fire bursting out of the skull's jaws. */
  skullFire: { takes: 1, level: -12, deep: true, make: () => room(lowpass(warm(all(1.3, [thump(40, 0.2, 110), 1.7], [blast(0.6, 4200, 220, 0.09, 0.16, 180), 2], [air(1.25, path([0, 1100], [0.12, 620], [1.25, 210]), 0.5, t => min(1, t / 0.02) * exp(-t / 0.38), 181), 2.8], [grind(1.2, 460, t => exp(-t / 0.45), 182), 1.4], [crunch(0.9, 60, 1100, 183), 0.8]), 6), 3400), 0.25, 1.3, 0.5, 1000) },
  break: { takes: 1, level: -9.5, deep: true, make: () => room(warm(all(2.4, [thump(36, 0.3, 150), 2], [crunch(1.7, 230, 800, 123), 1.5], [blast(0.6, 3800, 130, 0.04, 0.12, 124), 1.6], [demon(2, 62, 125, 0.5), 1.1], [demon(2, 39, 126, 0.6), 1], ...[0.34, 0.62, 1.05].map((t, i): [Mono, number, number] => [thump(46 - i * 4, 0.12, 110), 1.3, t]), ...cracks([0.34, 0.62, 1.05], 1.6, 620, 127)), 5), 0.35, 1.9, 0.9, 1100) },
  bossDie: { takes: 1, level: -9, deep: true, make: () => { const drops = [1.45, 1.78, 2.05, 2.4, 2.62, 3.1, 3.55, 4.05]; return room(warm(all(5, [thump(34, 0.34, 150), 2], [crunch(1.3, 200, 850, 133), 1.6], [demon(3, 70, 134, 0.9), 1.1], [demon(3.6, 41, 135, 1.1), 1.1], [creak(1.4, t => 14 + 60 * t, 230, hold(1.4, 0.1, 0.03), 136), 0.9], [thump(29, 0.5, 170), 2.8, 1.42], [blast(1.2, 3400, 80, 0.07, 0.26, 137), 2.2, 1.42], [iron(0.3, 138, 1.8), 0.9, 1.42], [crunch(3.2, 330, 640, 139, 1.4), 1.6, 1.42], ...drops.map((t, i): [Mono, number, number] => [thump(50 - (i * 5) % 14, 0.13, 90), 1.3 - i * 0.12, t]), ...cracks(drops, 1.3, 520, 140)), 5), 0.4, 2.6, 1.4, 1100); } },
  // ---- Menus and endings
  select: { takes: 1, level: -25, make: () => all(0.1, [crunch(0.05, 4, 1300, 150), 1], [thump(78, 0.02, 50), 0.5]) },
  confirm: { takes: 1, level: -18, make: () => room(warm(all(0.5, [crunch(0.18, 18, 950, 151), 1.2], [thump(46, 0.12, 130), 1.6], [iron(0.7, 152, 0.5), 0.4]), 4), 0.25, 1, 0.4, 1100) },
  /** The Saint is empty: four blows, each heavier, and then its last breath. */
  won: { takes: 1, level: -12, deep: true, make: () => room(warm(all(4, ...[0, 0.49, 0.98, 1.72].flatMap((t, i): [Mono, number, number][] => [[thump(46 - i * 4, 0.13 + i * 0.07, 130), 1.2 + i * 0.35, t], [crunch(0.25 + i * 0.25, 20 + i * 34, 900 - i * 80, 153 + i), 0.9 + i * 0.2, t], [iron(0.7 - i * 0.12, 158 + i, 0.8 + i * 0.3), 0.3 + i * 0.12, t]]), [lowpass(air(2, 300, 0.6, swell(2, 1.2), 163), 800), 1, 1.95]), 4), 0.45, 2.6, 1.3, 1000) },
  /** The hero stays down: a body dropped, a weight set on it, and something breathing close by. */
  lost: { takes: 1, level: -12, deep: true, make: () => room(warm(all(3.4, [thump(42, 0.2, 110), 1.8], [crunch(0.7, 70, 700, 164), 1.3], [creak(1, t => 16 + 34 * t, 240, hold(1, 0.1, 0.03), 165), 0.9, 0.5], [thump(32, 0.4, 140), 2.2, 1.5], [crunch(0.9, 110, 560, 166), 1.4, 1.5], [demon(1.6, 34, 167, 0.5), 1, 1.75]), 4), 0.4, 2.4, 1.2, 950) },
};

/** One finished file: trimmed, faded, levelled. */
export function makeSound(name: string, take: number): Mono {
  const s = SOUNDS[name], r = random(take * 101 + name.length * 17 + name.charCodeAt(0)); let b = highpass(s.make(take, r), s.deep ? 32 : 48); const under = lowpass(b, s.deep ? 70 : 105); for (let i = 0; i < b.length; i++) b[i] -= under[i] * (s.deep ? 0.55 : 0.72); const top = peak([b, b]); let end = b.length; while (end > 480 && abs(b[end - 1]) < top * 0.0015) end--;
  b = b.slice(0, end); const f = min(b.length >> 2, 960); for (let i = 0; i < f; i++) b[b.length - 1 - i] *= i / f; for (let i = 0; i < 24; i++) b[i] *= i / 24; scale(b, db(s.level - punch(b))); return peak([b, b]) > db(-1) ? limit([b, b], db(-1), 0.03)[0] : b;
}
/** A minute of the nave with nothing happening in it: breath, far metal, wind in ribs. Loops without a seam. */
export function ambience(seconds: number): [Mono, Mono] {
  const side = (n: number) => { const total = seconds + 4, b = mono(total), r = random(200 + n); layer(b, air(total, t => 240 + 90 * sin(TAU * t / 11 + n) + 60 * sin(TAU * t / 6.7), 3.5, t => 0.5 + 0.5 * pow(sin(PI * t / 5.5 + n * 0.4), 2), 201 + n), 0.5); layer(b, air(total, t => 780 + 260 * sin(TAU * t / 13 + n * 2), 9, t => pow(sin(PI * t / 9 + n), 4), 203 + n), 0.35); layer(b, voice(PATCH.drone, 29, total - 1.5, { seed: 5 + n, cut: 0.8 }), 0.35); for (let i = 0; i < 9; i++) { const t = 1 + r() * (seconds - 3), k = floor(r() * 3); layer(b, lowpass(k === 0 ? anvil(0.3 + r() * 0.3, i) : k === 1 ? bone(0.3 + r() * 0.3, i) : throat(1.4, 40 + r() * 20, [240, 600, 1500], swell(1.4, 1.5), { rough: 0.9, breath: 0.7, seed: i + 9 }), 900), 0.12 + r() * 0.12, t); } return b; };
  const x: [Mono, Mono] = [side(0), side(1)], w = reverb(x, 4, 2200, 1.4, 0.03), n = floor(seconds * SR), k = 3 * SR;
  return x.map((c, i) => { const y = new Float32Array(n + SR); const v = (j: number) => c[j] + w[i][j] * 0.7; for (let j = 0; j < n; j++) { const a = j < k ? sin(PI / 2 * j / k) : 1; y[j] = v(j) * a + (j < k ? v(j + n) * (Math.cos(PI / 2 * j / k)) : 0); } for (let j = 0; j < SR; j++) y[n + j] = y[j]; return scale(y, 0.5); }) as [Mono, Mono];
}

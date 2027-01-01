// Every sound effect: dry, brutal cracks and crunches, close up. No sliding tones, no bubbles, no bells.
import {
  SR,
  clamp,
  db,
  limit,
  punch,
  layer,
  mix,
  mono,
  peak,
  random,
  reverb,
  reverse,
  scale,
  svf,
  voice,
  warm as bitten,
  type Mono,
} from './dsp.ts';
import { RECORDED, finish } from './recorded.ts';
import { STANDS } from './stands.ts';
import { PATCH, anvil, bone, struck } from './kit.ts';
const { PI, sin, exp, pow, min, max, abs, floor } = Math,
  TAU = PI * 2;
/** On while a monster's sound is being made: the same recipe and the same noise, only less torn. */
let smooth = false;
/** Glue: valve-like distortion. Smooth: bass and the rest apart, so that the bass can't tear the noise, and most of the density comes from a level that is ridden instead. */
const warm = (b: Mono, k: number, skew?: number): Mono => {
  const torn = bitten(b, k, skew);
  if (!smooth) return torn;
  const low = svf(svf(b, 'lp', 160), 'lp', 160),
    high = b.map((x, i) => x - low[i]),
    o = torn.map(x => x * 0.25),
    full = Math.tanh(k),
    up = exp(-1 / (0.0015 * SR)),
    down = exp(-1 / (0.06 * SR));
  for (const part of [low, high]) {
    let e = 0;
    for (let i = 0; i < o.length; i++) {
      const x = abs(part[i]);
      e = x > e ? x + (e - x) * up : x + (e - x) * down;
      o[i] += ((part[i] * (e > 1e-6 ? Math.tanh(k * e) / e : k)) / full) * (part === low ? 0.5 : 0.65);
    }
  }
  return o;
};
type F = number | ((t: number) => number);
const at = (f: F, t: number) => (typeof f === 'number' ? f : f(t));
/** A line through [time, value] points. */
export const path =
  (...p: [number, number][]) =>
  (t: number) => {
    let i = 0;
    while (i < p.length - 2 && t > p[i + 1][0]) i++;
    const [a, x] = p[i],
      [b, y] = p[i + 1];
    return mix(x, y, clamp((t - a) / (b - a), 0, 1));
  };

/** Filtered air. */
export function air(seconds: number, freq: F, q: number, level: (t: number) => number, seed = 1): Mono {
  const b = mono(seconds),
    r = random(seed);
  for (let i = 0; i < b.length; i++) b[i] = (r() * 2 - 1) * level(i / SR);
  return svf(b, 'bp', t => at(freq, t), q);
}
/** A throat: torn vocal folds through three moving mouth resonances. Never says anything. */
export function throat(
  seconds: number,
  pitch: F,
  mouth: [F, F, F],
  level: (t: number) => number,
  o: { rough?: number; breath?: number; seed?: number; drive?: number } = {},
): Mono {
  const b = mono(seconds),
    r = random(o.seed ?? 1),
    rough = (o.rough ?? 0.3) * (smooth ? 0.6 : 1);
  let p = 0,
    jit = 0,
    sub = 1;
  for (let i = 0; i < b.length; i++) {
    const t = i / SR;
    if (!(i % 90)) jit += ((r() * 2 - 1) * rough - jit) * 0.5;
    p += (at(pitch, t) * (1 + jit)) / SR;
    if (p >= 1) {
      p -= 1;
      sub = r() < rough ? 0.35 + r() * 0.4 : 1;
    }
    b[i] = ((pow(1 - p, 3) * 2 - 0.5) * sub + (r() * 2 - 1) * (o.breath ?? 0.25)) * level(t);
  }
  const out = mono(seconds);
  mouth.forEach((f, i) =>
    layer(
      out,
      svf(b, 'bp', t => at(f, t), [5, 7, 8][i]),
      [1, 0.8, 0.5][i],
    ),
  );
  return warm(layer(out, svf(b, 'lp', 220), 0.35), o.drive ?? 4);
}
export const fall =
    (d: number, a = 0.001) =>
    (t: number) =>
      min(1, t / a) * exp(-t / d),
  swell =
    (len: number, k = 2) =>
    (t: number) =>
      pow(sin(PI * clamp(t / len, 0, 1)), k);
export const all = (seconds: number, ...parts: [Mono, number, number?][]) => {
  const b = mono(seconds);
  for (const [p, g, t] of parts) layer(b, p, g, t ?? 0);
  return b;
};
/** Puts a mono sound in the shared hall. */
export const room = (b: Mono, wetness: number, seconds = 1.6, tail = 0.8, dark = 3200) => {
  const x = new Float32Array(b.length + tail * SR);
  x.set(b);
  const w = reverb([x, x], seconds, dark, 1.1, 0.012);
  for (let i = 0; i < x.length; i++) x[i] += (w[0][i] + w[1][i]) * 0.5 * wetness;
  return x;
};
const lowpass = (b: Mono, f: F) => svf(b, 'lp', f),
  highpass = (b: Mono, f: F) => svf(b, 'hp', f);

// ---- The five things every sound is made of
/** Weight: a low knock that is over at once. */
const thump = (f: number, d: number, knock = 60): Mono => {
  const b = mono(d * 5);
  let p = 0;
  for (let i = 0; i < b.length; i++) {
    const t = i / SR;
    p += (f * 1.4 + knock * 1.3 * exp(-t / 0.009)) / SR;
    b[i] = sin(TAU * p) * exp(-pow(t / d, 1.5));
  }
  return b;
};
/** Noise that starts open and chokes shut. */
const blast = (sec: number, from: number, to: number, close: number, d: number, seed: number): Mono => {
  const b = mono(sec),
    r = random(seed);
  for (let i = 0; i < b.length; i++) {
    const t = i / SR;
    b[i] = (r() * 2 - 1) * (exp(-t / d) + 0.7 * exp(-t / 0.004));
  }
  return svf(
    svf(b, 'lp', t => to + (from - to) * exp(-t / close)),
    'hp',
    45,
  );
};
/** Something hard giving way: a crowd of tiny breaks. `lean` above 1 crowds them at the start, below 1 at the end. */
export const crunch = (sec: number, n: number, dark: number, seed: number, lean = 1.8): Mono => {
  const b = mono(sec),
    r = random(seed);
  for (let k = 0; k < n; k++) {
    const s = floor(pow(r(), lean) * sec * 0.8 * SR),
      g = (0.3 + r()) * (lean < 1 ? 0.3 + s / b.length : 1 - s / b.length),
      d = 0.002 + r() * 0.007;
    for (let i = 0; i < d * 6 * SR && s + i < b.length; i++)
      b[s + i] += (r() * 2 - 1) * exp(-i / SR / d) * g * (smooth ? min(1, i / 30) : 1);
  }
  return svf(warm(svf(b, 'bp', dark, 0.6), 5), 'lp', dark * 3.2);
};
/** Dull, heavy metal. */
const iron = (f: number, seed: number, d = 1) =>
  lowpass(
    struck(
      [
        [188 * f, 0.16 * d, 0.7],
        [301 * f, 0.13 * d, 0.8],
        [517 * f, 0.09 * d, 0.7],
        [883 * f, 0.05 * d, 0.6],
        [1490 * f, 0.03 * d, 0.4],
      ],
      0.8 * d,
      { hit: 1, seed, drive: 4 },
    ),
    3600,
  );
/** A ruined throat, far down. */
const demon = (sec: number, pitch: number, seed: number, d = 0.35) =>
  lowpass(
    throat(
      sec,
      t => pitch * (1 + 0.25 * sin(t * 13)) * exp(-t * 0.5),
      [310, 680, 1500],
      t => min(1, t / 0.03) * exp(-max(0, t - sec * 0.35) / d),
      { rough: 0.85, breath: 1.1, seed, drive: 9 },
    ),
    1900,
  );
/** Bone or sinew under load: it holds, then slips, over and over. */
const creak = (sec: number, rate: F, body: number, level: (t: number) => number, seed: number): Mono => {
  const b = mono(sec),
    r = random(seed);
  let p = 1;
  for (let i = 0; i < b.length; i++) {
    const t = i / SR;
    p += (at(rate, t) * (0.6 + r() * 0.8)) / SR;
    if (p >= 1) {
      p -= 1;
      const g = level(t) * (0.5 + r() * 0.7);
      for (let j = 0; j < 90 && i + j < b.length; j++) b[i + j] += (r() * 2 - 1) * exp(-j / 24) * g;
    }
  }
  return lowpass(
    warm(all(sec, [svf(b, 'bp', body, 4), 3], [svf(b, 'bp', body * 2.3, 5), 1.6], [b, 0.25]), 4),
    body * 6,
  );
};
/** Something heavy dragged over stone. */
const grind = (sec: number, body: number, level: (t: number) => number, seed: number): Mono => {
  const b = mono(sec),
    r = random(seed);
  let g = 0,
    want = 0;
  for (let i = 0; i < b.length; i++) {
    if (!(i % 260)) want = pow(r(), 2.2);
    g += ((smooth ? 0.16 + want * 0.5 : want) - g) * (smooth ? 0.008 : 0.02);
    b[i] = (r() * 2 - 1) * g * level(i / SR);
  }
  return lowpass(warm(svf(b, 'bp', body, 0.7), 5), body * 3.5);
};
/** Wet meat: noise that slaps shut, then sticks and lets go in small tears. */
const flesh = (sec: number, body: number, d: number, seed: number): Mono => {
  const b = mono(sec),
    r = random(seed);
  let g = 1,
    want = 1;
  for (let i = 0; i < b.length; i++) {
    const t = i / SR;
    if (!(i % 420)) want = r() < 0.45 ? 1 : smooth ? 0.4 : 0.12;
    g += (want - g) * (smooth ? 0.01 : 0.03);
    b[i] = (r() * 2 - 1) * (exp(-t / 0.006) * 1.3 + g * exp(-t / d) * min(1, t / 0.01));
  }
  return lowpass(
    warm(
      all(
        sec,
        [svf(b, 'bp', t => body * (0.8 + 1.4 * exp(-t / 0.03)), 1.3), 1.6],
        [svf(b, 'bp', body * 2.6, 1.6), 0.7],
      ),
      4,
    ),
    body * 5,
  );
};
/** Cuts a steady noise so that it can be laid over itself: `cross` seconds of fade at each end, at equal power. */
const seam = (b: Mono, sec: number, cross: number): Mono => {
  const o = b.slice(floor(0.1 * SR), floor((0.1 + sec) * SR)),
    n = floor(cross * SR);
  for (let i = 0; i < n; i++) {
    const g = sin(((PI / 2) * i) / n);
    o[i] *= g;
    o[o.length - 1 - i] *= g;
  }
  return o;
};
/** A burst that settles into a stream which can repeat for as long as it is needed: three seconds, from 1.5 to 4.5, fit onto themselves. */
const pouring = (steady: Mono, burst: Mono): Mono => {
  const n = 3 * SR,
    k = SR / 2,
    x = steady.slice(floor(0.2 * SR)),
    o = mono(4.7);
  for (let i = 0; i < o.length; i++) {
    const j = i % n;
    o[i] = (j < k ? x[j] * sin(((PI / 2) * j) / k) + x[j + n] * Math.cos(((PI / 2) * j) / k) : x[j]) * min(1, i / 400);
  }
  return all(4.7, [o, 1], [burst, 0.9]);
};
/** Not air, not metal: low tones a hair apart, beating against each other. For what is inside the black sun. */
export const hum = (sec: number, notes: number[], level: (t: number) => number, drift = 0): Mono => {
  const b = mono(sec),
    ph = notes.map((_, i) => i * 1.7);
  for (let i = 0; i < b.length; i++) {
    const t = i / SR;
    let y = 0;
    for (let j = 0; j < notes.length; j++) {
      ph[j] += (TAU * notes[j] * (1 + drift * t)) / SR;
      y += sin(ph[j] + 1.3 * sin(ph[j] * 0.501)) * (0.6 + 0.4 * sin(t * (0.9 + j * 0.37) + j));
    }
    b[i] = (y / notes.length) * level(t);
  }
  return b;
};
const cracks = (list: number[], size: number, dark: number, seed: number): [Mono, number, number][] =>
  list.map((t, i) => [crunch(0.11, 9, dark * (1 + (i % 3) * 0.12), seed + i * 3), size, t]);
/** Something thick being forced through something narrow: gulp upon gulp, each a knock and a tear. Never a bubble. */
const gulps = (sec: number, every: F, body: number, seed: number): [Mono, number, number][] => {
  const o: [Mono, number, number][] = [],
    r = random(seed);
  for (let t = 0, i = 0; t < sec; i++) {
    o.push(
      [flesh(0.16, body * (0.75 + r() * 0.6), 0.05, seed + i), 0.8 + r() * 0.5, t],
      [thump(46 + r() * 18, 0.05, 30), 0.5 + r() * 0.4, t],
    );
    t += at(every, t) * (0.7 + r() * 0.6);
  }
  return o;
};
const hold =
  (len: number, rise = 0.05, drop = 0.1) =>
  (t: number) =>
    min(1, t / rise) * clamp((len - t) / drop, 0, 1);

/** The spider's leg through the field. Its own line, because time plays it backwards too. */
const stab = (v: number): Mono =>
  highpass(
    warm(
      all(
        0.5,
        [thump(62 + v * 4, 0.07, 150), 0.7],
        [crunch(0.06, 14, 1350 + v * 110, v + 2290), 2.6],
        [bone(0.38 + v * 0.05, v + 2294), 2.4],
        [grind(0.42, 620 + v * 50, t => min(1, t / 0.02) * exp(-t / 0.09), v + 2298), 2.6, 0.015],
      ),
      5,
    ),
    56,
  );
/** It lands, and a fold in the field runs outwards. */
const fold = (v: number): Mono =>
  lowpass(
    warm(
      all(
        1.3,
        [thump(56, 0.13, 130), 1.7],
        [crunch(0.25, 30, 900, v + 2330), 1.2],
        [air(1.25, path([0, 820], [1.25, 240]), 0.6, t => min(1, t / 0.05) * exp(-t / 0.36), v + 2332), 2.6],
        [grind(1.2, 400, t => min(1, t / 0.05) * exp(-t / 0.33), v + 2334), 1.5],
        [
          creak(
            1.1,
            t => 260 - 190 * t,
            1250,
            t => min(1, t / 0.05) * exp(-t / 0.3),
            v + 2336,
          ),
          0.7,
        ],
        [hum(1.2, [72, 76.5, 108], t => min(1, t / 0.05) * exp(-t / 0.4)), 1.1],
      ),
      4,
    ),
    2300,
  );
/** Ten steps up that an ear can tell apart, for what comes in an order. */
const STEP = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(k => 0.84 * pow(1.1, k));

/** A tone that falls and never arrives: octaves that fade in at the top and out at the bottom. */
const endless = (sec: number, octaves: number, low: number, every: number, level: (t: number) => number): Mono => {
  const b = mono(sec),
    ph = new Float64Array(octaves * 2);
  for (let i = 0; i < b.length; i++) {
    const t = i / SR;
    let y = 0;
    for (let j = 0; j < octaves; j++) {
      const at = (((j - t / every) % octaves) + octaves) % octaves,
        g = pow(sin((PI * at) / octaves), 2),
        f = low * pow(2, at);
      for (let d = 0; d < 2; d++) {
        const k = j * 2 + d;
        ph[k] += (TAU * f * (d ? 1.017 : 1)) / SR;
        y += sin(ph[k] + 0.9 * sin(ph[k] * 0.5)) * g;
      }
    }
    b[i] = (y / octaves) * level(t);
  }
  return b;
};
/** One dry laugh: a chain of hard breaths from a ruined throat, each with a click of bone. `when` gives the start of each. */
const laugh = (
  sec: number,
  when: number[],
  pitch: (k: number) => number,
  mouth: [number, number, number],
  seed: number,
): Mono => {
  const b = mono(sec);
  when.forEach((t, k) => {
    const len = 0.13,
      p = pitch(k),
      one = throat(len, x => p * (1.12 - x * 1.9), mouth, hold(len, 0.008, 0.07), {
        rough: 0.35,
        breath: 0.55,
        seed: seed + k,
        drive: 7,
      });
    layer(b, k % 4 === 3 ? reverse(one) : one, 0.75 + (0.25 * ((k * 5 + seed) % 3)) / 2, t);
    layer(b, bone(0.34 + (seed % 5) * 0.06, seed + k + 40), 0.5, t);
  });
  return b;
};
/** When the flight at the end of act 3 passes from one dimension into the next, in seconds. */
const GATES = [0.4, 2.3, 3.47, 4.2];

export interface Sound {
  /** Kilobits a second in the file, for long and dull sounds. 96 if not given. */
  rate?: number;
  /** How its loudness moves once it is made: [seconds, decibels]. What `warm` has pressed flat gets its blows back. */
  moves?: [number, number][];
  /** Packed even though it is short: it is heard so often and so softly that a hundredth of a second of delay doesn't show. */
  packed?: boolean;
  /** One maker, called once for each variation. */
  make: (v: number, r: () => number) => Mono;
  takes: number;
  /** Easier on the ears: how much is left above about 1500 Hz, 0 to 1. Measured before the level is set. */
  soft?: number;
  /** Loudness of its loudest tenth of a second, in LUFS. This is the balance between sounds; the player adds no volumes of its own. */
  level: number;
  /** Keeps more of its low end: only for the few sounds that should be felt. */
  deep?: boolean;
  /** For what lands again and again: nothing below about 60 Hz, which small speakers can only rattle at. */
  lean?: boolean;
  /** Leave it exactly as it is made: ease() keeps its hands off. */
  keep?: boolean;
}
/** The same sound at another speed, and so at another pitch. */
const slowed = (b: Mono, k: number): Mono => {
  const o = new Float32Array(Math.floor(b.length / k) - 1);
  for (let i = 0; i < o.length; i++) {
    const at = i * k,
      n = Math.floor(at);
    o[i] = b[n] + ((b[n + 1] ?? 0) - b[n]) * (at - n);
  }
  return o;
};
/** Only its first seconds, the last `down` of them fading out. */
const cutOff = (b: Mono, seconds: number, down: number): Mono =>
  b.slice(0, seconds * SR).map((v, i) => v * clamp((seconds - i / SR) / down, 0, 1));
export const SOUNDS: Record<string, Sound> = {
  ...STANDS,
  // ---- The hero
  /** Through a silencer: a short, dull push of air with a knock under it. It comes twelve times a second, so there is nothing sharp in it, and no two takes are alike.
   *  Most of it lies between 300 and 1700 Hz: lower down the song's bass swallows it, higher up it would hurt. */
  shot: {
    takes: 5,
    level: -18.7,
    lean: true,
    make: v => {
      const k = (v * 2) % 5,
        d = 0.018 + ((v * 3) % 5) * 0.0015;
      return lowpass(
        lowpass(
          warm(
            all(
              0.12,
              [air(0.11, 480 + k * 40, 0.7, t => min(1, t / 0.0025) * exp(-t / d), v + 51), 2.2],
              [air(0.11, 1050 + k * 70, 0.8, t => min(1, t / 0.0015) * exp(-t / (d * 0.7)), v + 151), 1.9],
              [air(0.05, 2900 + k * 130, 0.6, t => min(1, t / 0.0008) * exp(-t / 0.007), v + 251), 1.5],
              [thump(88 + k * 5, 0.024, 45), 0.24],
            ),
            2.5,
          ),
          t => 2300 + 5200 * exp(-t / 0.014),
        ),
        t => 3000 + 5000 * exp(-t / 0.014),
      );
    },
  },
  jump: {
    takes: 2,
    level: -25,
    make: v =>
      all(
        0.25,
        [crunch(0.12, 6, 700, v + 53), 0.7],
        [lowpass(air(0.22, 500, 0.6, fall(0.05, 0.02), v + 54), 1300), 1.6],
        [thump(65, 0.04, 30), 0.7],
      ),
  },
  land: {
    takes: 2,
    level: -22,
    make: v => warm(all(0.25, [thump(52, 0.06, 80), 1.4], [crunch(0.14, 12, 800, v + 55), 0.9]), 3),
  },
  step: {
    takes: 4,
    level: -31,
    make: v => all(0.12, [crunch(0.07, 5, 620 + v * 70, v + 20), 1], [thump(74 + v * 3, 0.022, 40), 0.7]),
  },
  hurt: {
    takes: 2,
    level: -13,
    make: v =>
      room(
        warm(
          all(
            0.5,
            [crunch(0.3, 34, 950, v + 1), 1.3],
            [thump(48, 0.11, 130), 1.5],
            [blast(0.25, 4200, 240, 0.018, 0.045, v + 3), 1.5],
            [demon(0.4, 74 + v * 8, v + 5, 0.1), 0.5],
          ),
          5,
        ),
        0.15,
        0.7,
        0.2,
        1300,
      ),
  },
  death: {
    takes: 1,
    level: -11,
    deep: true,
    make: () =>
      room(
        warm(
          all(
            1.9,
            [crunch(1.1, 150, 820, 4), 1.4],
            [thump(40, 0.2, 130), 1.8],
            [blast(0.5, 3600, 150, 0.03, 0.09, 5), 1.5],
            [demon(1.3, 50, 6, 0.4), 0.8, 0.05],
            [thump(46, 0.11, 70), 1.2, 0.72],
            [crunch(0.4, 40, 640, 7), 1, 0.72],
            ...cracks([0.98, 1.13, 1.4], 0.5, 700, 8),
          ),
          4,
        ),
        0.3,
        1.5,
        0.6,
        1100,
      ),
  },
  respawn: {
    takes: 1,
    level: -18,
    make: () =>
      room(
        warm(
          all(
            1.2,
            [reverse(crunch(0.75, 70, 900, 11)), 1.1],
            [
              lowpass(
                air(0.8, path([0, 260], [0.75, 1100]), 0.7, t => pow(min(1, t / 0.74), 2) * (t < 0.76 ? 1 : 0), 12),
                1500,
              ),
              1.8,
            ],
            [thump(50, 0.1, 120), 1.5, 0.76],
            [crunch(0.2, 16, 1250, 13), 1.2, 0.76],
          ),
          4,
        ),
        0.25,
        1,
        0.4,
        1200,
      ),
  },
  pickup: {
    takes: 1,
    level: -19,
    make: () =>
      warm(
        all(
          0.4,
          [crunch(0.07, 6, 900, 14), 1],
          [crunch(0.08, 8, 1500, 15), 1.3, 0.1],
          [iron(1.7, 16, 0.4), 0.5, 0.1],
          [thump(62, 0.06, 90), 0.9, 0.1],
        ),
        4,
      ),
  },
  /** Thrown sideways in mid-air: a kick of air and a joint snapping straight. */
  dash: {
    takes: 2,
    level: -21,
    make: v =>
      warm(
        all(
          0.24,
          [crunch(0.06, 6, 1150 + v * 120, v + 170), 1],
          [
            lowpass(
              air(
                0.22,
                path([0, 1500], [0.07, 900], [0.22, 420]),
                0.6,
                t => min(1, t / 0.012) * exp(-t / 0.055),
                v + 172,
              ),
              3200,
            ),
            2.6,
          ],
          [thump(58, 0.045, 90), 0.9],
        ),
        4,
      ),
  },
  /** Out of breath: air dragged in through a ruined chest, then let go. */
  winded: {
    takes: 1,
    level: -25,
    make: () =>
      lowpass(
        all(
          0.58,
          [air(0.24, 760, 0.8, swell(0.23, 1.2), 174), 1.3],
          [air(0.34, 430, 0.8, swell(0.33, 0.9), 175), 1.8, 0.23],
          [
            throat(0.32, t => 62 - 30 * t, [380, 820, 1700], swell(0.31, 1), {
              rough: 0.9,
              breath: 1.8,
              seed: 176,
              drive: 5,
            }),
            0.35,
            0.24,
          ],
        ),
        2000,
      ),
  },
  // ---- His hook claw: a hand of bone on a length of sinew
  clawThrow: {
    takes: 2,
    level: -21,
    make: v =>
      warm(
        all(
          0.3,
          [crunch(0.05, 5, 1300 + v * 120, v + 810), 1.1],
          [
            air(0.28, path([0, 700], [0.06, 1700], [0.28, 900]), 0.7, t => min(1, t / 0.015) * exp(-t / 0.09), v + 812),
            2.2,
          ],
          [
            creak(
              0.26,
              t => 120 - 260 * t,
              760,
              t => exp(-t / 0.12),
              v + 814,
            ),
            0.7,
            0.02,
          ],
          [thump(62, 0.035, 70), 0.6],
        ),
        3,
      ),
  },
  /** Fingers closing on bone, and the sinew snapping tight behind them. */
  clawBite: {
    takes: 3,
    level: -18,
    make: v =>
      warm(
        all(
          0.32,
          [crunch(0.05, 8, 1500 + v * 130, v + 816), 1.7],
          [bone(0.62 + v * 0.06, v + 819), 0.7],
          [thump(56 + v * 3, 0.06, 130), 1.3],
          [crunch(0.05, 6, 1050, v + 822), 1.2, 0.045],
          [creak(0.2, t => 70 + 260 * t, 520, hold(0.2, 0.01, 0.06), v + 825), 0.7, 0.06],
        ),
        5,
      ),
  },
  /** It closes on nothing: a dry clack and slack sinew. */
  clawMiss: {
    takes: 2,
    level: -24,
    make: v =>
      warm(
        all(
          0.24,
          [bone(1.05 + v * 0.1, v + 828), 1],
          [bone(1.3, v + 830), 0.6, 0.028],
          [crunch(0.18, 7, 720, v + 832), 0.6, 0.04],
          [lowpass(air(0.2, 520, 0.7, fall(0.05, 0.01), v + 834), 1300), 1.1],
        ),
        3,
      ),
  },
  clawLeave: {
    takes: 2,
    level: -23,
    make: v =>
      warm(
        all(
          0.26,
          [crunch(0.06, 6, 980 + v * 100, v + 836), 1.3],
          [
            lowpass(
              air(0.25, path([0, 1100], [0.25, 480]), 0.7, t => min(1, t / 0.012) * exp(-t / 0.07), v + 838),
              2400,
            ),
            1.9,
            0.01,
          ],
          [thump(68, 0.03, 60), 0.7],
        ),
        3,
      ),
  },
  // ---- The climb up the giant's arm
  /** His claws go into the flesh, one hand after the other. */
  climbHold: {
    takes: 2,
    packed: true,
    level: -29,
    rate: 56,
    make: v =>
      warm(
        all(
          0.24,
          [flesh(0.16, 760 + v * 90, 0.03, v + 9100), 1.5],
          [crunch(0.05, 5, 1250 + v * 160, v + 9103), 1],
          [thump(74 - v * 4, 0.03, 60), 0.5],
        ),
        3,
      ),
  },
  /** He falls, catches hold, and his claws plough down through the meat until they stop him. */
  climbCatch: {
    takes: 1,
    level: -19,
    rate: 56,
    make: v =>
      warm(
        all(
          0.55,
          [thump(54, 0.07, 130), 1.3],
          [flesh(0.4, 560 + v * 60, 0.12, v + 9110), 1.4],
          [crunch(0.42, 34, 980 + v * 90, v + 9112), 1.1, 0.02],
          [creak(0.4, t => 90 - 120 * t, 480, hold(0.4, 0.01, 0.2), v + 9114), 0.6, 0.03],
        ),
        4,
      ),
  },
  /** A muscle as wide as a street draws tight and begins to roll. */
  armFlex: {
    takes: 1,
    level: -15,
    rate: 56,
    make: () =>
      room(
        warm(
          all(
            1.5,
            [creak(1.3, t => 13 + 26 * t, 170, hold(1.3, 0.12, 0.3), 9120), 1.6],
            [thump(33, 0.3, 90), 1.8],
            [lowpass(air(1.4, path([0, 130], [0.7, 380], [1.4, 170]), 0.6, hold(1.4, 0.3, 0.6), 9122), 800), 2.2],
            [flesh(0.9, 260, 0.35, 9124), 1, 0.15],
            [thump(41, 0.12, 60), 0.9, 0.45],
          ),
          4,
        ),
        0.3,
        1.4,
        0.3,
        800,
      ),
  },
  /** A shot takes a splinter out of the bone. */
  boneChip: {
    takes: 2,
    packed: true,
    level: -25,
    rate: 56,
    make: v =>
      warm(
        all(
          0.24,
          [bone(0.85 + v * 0.11, v + 9130), 0.9],
          [crunch(0.1, 9, 2000 + v * 210, v + 9133), 1.3],
          [thump(82, 0.02, 60), 0.4],
        ),
        3,
      ),
  },
  /** A piece of bone is torn out of the flesh by its roots. */
  boneOut: {
    takes: 2,
    level: -16,
    rate: 56,
    make: v =>
      warm(
        all(
          0.8,
          [bone(0.3 + v * 0.03, v + 9140), 1.7],
          [crunch(0.35, 46, 900 + v * 110, v + 9142), 1.5],
          [thump(46, 0.1, 130), 1.5],
          [flesh(0.35, 480, 0.1, v + 9144), 1.1, 0.06],
          [crunch(0.4, 14, 1300, v + 9146), 0.7, 0.34],
        ),
        5,
      ),
  },
  /** Its whole hand rises behind him. Nothing else is heard. */
  palmRise: {
    takes: 1,
    level: -17,
    rate: 40,
    make: () =>
      room(
        warm(
          all(
            3.4,
            [
              lowpass(
                air(
                  3.3,
                  path([0, 90], [2.4, 260], [3.3, 180]),
                  0.6,
                  t => pow(min(1, t / 2.6), 1.6) * hold(3.3, 0.3, 0.6)(t),
                  9150,
                ),
                600,
              ),
              2.4,
            ],
            ...[0.2, 1.05, 1.7, 2.15, 2.5].flatMap((t, i): [Mono, number, number][] => [
              [crunch(0.34, 22, 420 + i * 60, 9152 + i), 0.6 + i * 0.12, t],
              [thump(44 - i * 2, 0.12, 70), 0.6 + i * 0.1, t],
            ]),
            [creak(2.8, t => 8 + 9 * t, 150, hold(2.8, 0.5, 0.5), 9160), 1, 0.3],
          ),
          3,
        ),
        0.4,
        2.2,
        0.6,
        700,
      ),
  },
  /** It closes, and the world outside is gone. */
  palmShut: {
    takes: 1,
    level: -10.5,
    rate: 56,
    make: () =>
      warm(
        all(
          1.5,
          [thump(29, 0.45, 180), 2.6],
          [blast(0.5, 3200, 80, 0.04, 0.09, 9170), 1.8],
          [flesh(0.5, 380, 0.14, 9172), 1.4],
          [crunch(0.9, 60, 520, 9174), 1.2, 0.05],
          [creak(1.1, t => 26 - 14 * t, 210, hold(1.1, 0.1, 0.5), 9176), 1, 0.35],
        ),
        5,
      ),
  },
  /** He tears its palm open from the inside. */
  palmTear: {
    takes: 1,
    level: -14,
    rate: 56,
    make: () =>
      warm(
        all(
          1.2,
          [flesh(1, 620, 0.5, 9180), 1.6],
          [crunch(1, 90, 860, 9182), 1.3],
          [creak(1, t => 50 + 90 * t, 400, hold(1, 0.05, 0.1), 9184), 1],
          [thump(50, 0.08, 120), 1],
          [thump(40, 0.16, 140), 1.5, 0.95],
        ),
        5,
      ),
  },
  // ---- What the shots meet
  hit: {
    takes: 4,
    level: -22.5,
    soft: 0.45,
    lean: true,
    make: v =>
      warm(
        all(
          0.22,
          [crunch(0.16, 16, 1100 + v * 120, v + 57), 1.2],
          [thump(64, 0.045, 100), 0.59],
          [blast(0.12, 2800, 300, 0.01, 0.02, v + 58), 1],
        ),
        4,
      ),
  },
  bone: {
    takes: 3,
    level: -21.5,
    soft: 0.45,
    lean: true,
    make: v =>
      warm(
        all(
          0.24,
          [crunch(0.05, 5, 1900 + v * 180, v + 61), 1.5],
          [bone(0.5 + v * 0.06, v + 62), 0.7],
          [crunch(0.14, 9, 1200, v + 63), 0.8, 0.03],
          [thump(70, 0.035, 90), 0.5],
        ),
        5,
      ),
  },
  blocked: {
    takes: 3,
    level: -22.5,
    soft: 0.5,
    make: v =>
      lowpass(
        warm(all(0.3, [iron(2.3 + v * 0.16, v + 64, 0.45), 1], [blast(0.05, 5000, 900, 0.004, 0.008, v + 65), 1]), 3),
        4500,
      ),
  },
  // ---- The zone
  enemyWake: {
    takes: 3,
    level: -19,
    make: v => all(0.7, [crunch(0.5, 26, 750, v + 64), 0.8], [demon(0.6, 47 + v * 5, v + 65, 0.15), 0.8]),
  },
  scrabble: {
    takes: 3,
    level: -27,
    make: (v, r) =>
      all(
        0.3,
        ...cracks(
          [0, 1, 2, 3, 4].map(i => i * 0.045 + r() * 0.015),
          0.8,
          1050 + v * 90,
          v * 20 + 90,
        ),
      ),
  },
  enemyDive: {
    takes: 2,
    level: -17,
    make: v =>
      warm(
        all(
          0.6,
          [
            lowpass(
              throat(0.5, t => (92 + v * 9) * (1 + 0.3 * sin(t * 41)), [520, 1150, 2100], hold(0.45, 0.02, 0.25), {
                rough: 0.9,
                breath: 1.4,
                seed: v + 80,
                drive: 9,
              }),
              2800,
            ),
            0.9,
          ],
          [air(0.5, 620, 0.6, swell(0.5, 1.3), v + 81), 1.4],
          [crunch(0.16, 12, 1200, v + 82), 0.8],
        ),
        3,
      ),
  },
  enemyOpen: {
    takes: 2,
    level: -20,
    make: v =>
      all(
        0.65,
        [crunch(0.6, 60, 780 + v * 80, v + 83, 0.7), 1.2],
        [creak(0.55, t => 28 + 70 * t, 420, hold(0.55, 0.05, 0.05), v + 84), 0.7],
        [demon(0.6, 41, v + 85, 0.25), 0.5],
      ),
  },
  enemyShot: {
    takes: 3,
    level: -18,
    make: v =>
      lowpass(
        warm(
          all(
            0.3,
            [blast(0.2, 3400, 330, 0.02, 0.035, v + 86), 2],
            [thump(54 + v * 3, 0.065, 90), 0.8],
            [demon(0.2, 84 + v * 6, v + 87, 0.05), 0.6],
          ),
          7,
        ),
        4200,
      ),
  },
  enemyDie: {
    takes: 3,
    level: -16.5,
    soft: 0.5,
    lean: true,
    make: v =>
      room(
        warm(
          all(
            0.8,
            [crunch(0.7, 80, 850, v + 59), 1.3],
            [thump(42, 0.15, 110), 1.7],
            [blast(0.4, 3000, 160, 0.03, 0.07, v + 60), 1.4],
            [demon(0.5, 58, v + 61, 0.12), 0.35],
          ),
          4,
        ),
        0.2,
        0.9,
        0.3,
        1200,
      ),
  },
  cocoon: {
    takes: 1,
    level: -16,
    make: () =>
      warm(
        all(
          1,
          [crunch(0.5, 110, 1100, 88, 0.6), 1.2],
          [creak(0.48, t => 40 + 160 * t, 560, hold(0.48, 0.04, 0.02), 89), 0.7],
          [thump(46, 0.13, 90), 1.5, 0.48],
          [blast(0.35, 1500, 190, 0.03, 0.06, 90), 1.5, 0.48],
          [crunch(0.3, 26, 700, 91), 0.9, 0.49],
        ),
        4,
      ),
  },
  // ---- The lungs that grow out of the road
  /** Landing on one: a wet slap, and the air pushed out of it. */
  lung: {
    takes: 2,
    level: -22,
    make: v =>
      warm(
        all(
          0.34,
          [flesh(0.22, 480 + v * 50, 0.045, v + 190), 1.4],
          [thump(56 + v * 4, 0.06, 70), 1.2],
          [
            lowpass(
              air(0.32, path([0, 900], [0.32, 380]), 0.6, t => min(1, t / 0.03) * exp(-t / 0.085), v + 192),
              2200,
            ),
            2.2,
          ],
        ),
        3,
      ),
  },
  /** Landing while it fills: it slaps, gasps and throws. */
  lungThrow: {
    takes: 2,
    level: -17,
    make: v =>
      room(
        lowpass(
          warm(
            all(
              0.66,
              [flesh(0.3, 400 + v * 40, 0.07, v + 194), 1.5],
              [thump(46 + v * 2, 0.12, 110), 1.7],
              [
                air(
                  0.6,
                  path([0, 420], [0.16, 1250], [0.6, 500]),
                  0.6,
                  t => min(1, t / 0.05) * exp(-max(0, t - 0.1) / 0.15),
                  v + 196,
                ),
                2.8,
              ],
              [
                throat(
                  0.55,
                  t => (54 + v * 5) * (1 + 0.5 * exp(-pow((t - 0.12) / 0.1, 2))),
                  [440, 900, 1900],
                  t => min(1, t / 0.04) * exp(-max(0, t - 0.12) / 0.14),
                  { rough: 0.9, breath: 1.7, seed: v + 198, drive: 8 },
                ),
                0.6,
              ],
            ),
            4,
          ),
          2300,
        ),
        0.15,
        0.8,
        0.2,
        1100,
      ),
  },
  /** Shot: it chokes on something. The ash follows. */
  lungHurt: {
    takes: 2,
    level: -19,
    make: v =>
      lowpass(
        warm(
          all(
            0.46,
            [flesh(0.16, 700, 0.03, v + 200), 1],
            [
              throat(
                0.42,
                t => 70 + v * 6 - 40 * t,
                [330, 760, 1700],
                t => hold(0.42, 0.01, 0.06)(t) * (0.15 + 0.85 * pow(abs(sin(t * (62 + 60 * t))), 4)),
                { rough: 0.95, breath: 1.6, seed: v + 202, drive: 9 },
              ),
              1.2,
            ],
          ),
          4,
        ),
        2300,
      ),
  },
  /** Two hard coughs, the second full of pouring ash. */
  lungCough: {
    takes: 2,
    level: -15,
    make: v =>
      lowpass(
        warm(
          all(
            0.68,
            ...[0, 0.17].flatMap((t, i): [Mono, number, number][] => [
              [blast(0.3, 3200, 380, 0.035, 0.05 + i * 0.05, v * 5 + i + 204), 1.3 + i * 0.6, t],
              [
                throat(0.24, 88 + v * 6 - i * 16, [520, 1100, 2100], fall(0.06 + i * 0.03, 0.004), {
                  rough: 0.95,
                  breath: 1.8,
                  seed: v * 5 + i + 206,
                  drive: 9,
                }),
                0.9,
                t,
              ],
              [thump(58 - i * 8, 0.06, 80), 0.8, t],
            ]),
            [crunch(0.46, 40, 1500, v + 208), 0.9, 0.18],
            [air(0.46, 780, 0.6, fall(0.13, 0.01), v + 210), 1.4, 0.18],
          ),
          5,
        ),
        4200,
      ),
  },
  /** Flattened by the Saint's hand. It plays under the slam, so it stays out of the low end and lands in the middle. */
  lungCrushed: {
    takes: 1,
    level: -13,
    make: () =>
      room(
        warm(
          all(
            0.66,
            [flesh(0.6, 760, 0.15, 212), 1.8],
            [flesh(0.4, 1250, 0.08, 213), 1.1, 0.03],
            [crunch(0.45, 46, 1300, 214), 1],
            [blast(0.4, 5200, 520, 0.05, 0.07, 215), 1.2],
            [air(0.5, path([0, 1300], [0.5, 520]), 0.7, fall(0.12, 0.01), 216), 1.4, 0.04],
          ),
          5,
        ),
        0.15,
        0.8,
        0.2,
        1500,
      ),
  },
  vent: {
    takes: 2,
    level: -17,
    make: v =>
      lowpass(
        warm(
          all(
            0.95,
            [thump(44, 0.12, 60), 1],
            [
              air(0.9, path([0, 900], [0.1, 560], [0.9, 240]), 0.5, t => min(1, t / 0.012) * exp(-t / 0.32), v + 92),
              2.6,
            ],
            [grind(0.9, 420, t => exp(-t / 0.4), v + 93), 1.2],
            [crunch(0.7, 34, 1300, v + 94), 0.5],
          ),
          5,
        ),
        3200,
      ),
  },
  checkpoint: {
    takes: 1,
    level: -18,
    make: () =>
      room(
        warm(
          all(
            1.2,
            [creak(0.3, t => 34 + 160 * t, 380, hold(0.3, 0.03, 0.02), 95), 0.8],
            [thump(44, 0.16, 120), 1.5, 0.3],
            [iron(0.8, 96, 0.8), 0.5, 0.3],
            [crunch(0.25, 20, 950, 97), 1.1, 0.3],
            [lowpass(air(0.8, 420, 0.7, swell(0.8, 1.4), 98), 900), 1, 0.38],
          ),
          3,
        ),
        0.35,
        1.5,
        0.6,
        1000,
      ),
  },
  gate: {
    takes: 1,
    level: -12,
    deep: true,
    make: () =>
      room(
        warm(
          all(
            2.6,
            [grind(2.05, 260, hold(2.03, 0.25, 0.03), 94), 2.4],
            [creak(2.05, t => 16 + 10 * sin(t * 2.3) + 12 * t, 240, hold(2.03, 0.3, 0.03), 95), 1.1],
            ...cracks([0.32, 0.74, 1.02, 1.46, 1.7], 0.9, 560, 96),
            [thump(34, 0.34, 130), 2.2, 2.03],
            [crunch(0.5, 70, 600, 99), 1.4, 2.03],
            [iron(0.36, 98, 1.4), 0.8, 2.03],
          ),
          4,
        ),
        0.35,
        1.9,
        0.8,
        1000,
      ),
  },
  // ---- The Saint. Each attack begins with a different part of the body, so an ear can learn them; none of them is an alarm.
  warn: {
    takes: 2,
    level: -20,
    make: v =>
      all(
        0.7,
        [lowpass(air(0.65, 330 + v * 30, 0.7, swell(0.65, 1), v + 100), 800), 1.8],
        [creak(0.6, t => 18 + 26 * t, 300, hold(0.6, 0.1, 0.2), v + 101), 0.8],
        [demon(0.6, 36, v + 102, 0.2), 0.4],
      ),
  },
  /** Hawked up from deep in the chest. */
  warnSpit: {
    takes: 2,
    level: -18,
    make: v =>
      lowpass(
        warm(
          all(0.6, [
            throat(
              0.5,
              t => 58 + v * 5 + 34 * t,
              [360, 820, 1900],
              t => hold(0.46, 0.015, 0.05)(t) * (0.35 + 0.65 * pow(abs(sin(t * 88)), 3)),
              { rough: 0.95, breath: 1.7, seed: v + 103, drive: 9 },
            ),
            1,
          ]),
          3,
        ),
        2600,
      ),
  },
  /** A fistful of small dry bones, shaken. */
  warnAlms: {
    takes: 2,
    level: -19,
    make: (v, r) =>
      warm(
        all(
          0.55,
          ...Array.from({ length: 15 }, (_, i): [Mono, number, number] => [
            crunch(0.04, 3, 1700 + r() * 900, i * 5 + v * 90 + 200),
            0.6 + r() * 0.6,
            i * 0.031 + r() * 0.012,
          ]),
        ),
        3,
      ),
  },
  /** A shoulder coming out of its socket: three slow, heavy cracks. */
  warnHand: {
    takes: 2,
    level: -16,
    make: v =>
      warm(
        all(
          0.75,
          ...[0, 0.17, 0.4].flatMap((t, i): [Mono, number, number][] => [
            [crunch(0.13, 14, 720 - i * 110, v * 9 + i + 240), 1.2 + i * 0.2, t],
            [thump(60 - i * 6, 0.055, 100), 0.9, t],
          ]),
          [creak(0.36, 30, 330, hold(0.36, 0.05, 0.03), v + 246), 0.5, 0.04],
        ),
        4,
      ),
  },
  /** A long bone dragged across the floor. */
  warnSweep: {
    takes: 2,
    level: -18,
    make: v =>
      warm(
        all(
          0.8,
          [grind(0.75, 640 + v * 60, hold(0.75, 0.015, 0.2), v + 250), 2.2],
          [creak(0.7, t => 70 + 50 * t, 760, hold(0.7, 0.015, 0.2), v + 251), 0.4],
        ),
        4,
      ),
  },
  /** Several ruined throats on one low note. */
  warnLitany: {
    takes: 2,
    level: -17,
    make: v =>
      room(
        lowpass(
          all(
            0.8,
            ...[55, 58.5, 82, 110].map((f, i): [Mono, number] => [
              throat(0.75, f * (1 - v * 0.05), [330 + i * 30, 640, 1700], hold(0.75, 0.05, 0.2), {
                rough: 0.35,
                breath: 0.35,
                seed: v * 5 + i + 260,
                drive: 6,
              }),
              0.5,
            ]),
          ),
          1700,
        ),
        0.4,
        1.4,
        0.4,
        900,
      ),
  },
  /** The jaw, opening further than it should: cracks that come closer and closer. */
  warnBite: {
    takes: 2,
    level: -16,
    make: v =>
      warm(
        all(
          1.15,
          ...cracks([0, 0.21, 0.39, 0.54, 0.66, 0.76, 0.84, 0.91, 0.97, 1.02], 1.1, 560, v * 40 + 270),
          [thump(50, 0.07, 80), 1, 0],
          [
            creak(
              1.05,
              t => 20 + 90 * t * t,
              260,
              t => hold(1.05, 0.03, 0.05)(t) * (0.3 + 0.7 * t),
              v + 300,
            ),
            1,
          ],
          [demon(1, 33, v + 301, 0.6), 0.4],
        ),
        3,
      ),
  },
  /** 1 s. The arm swings like a weight on a chain: two dull iron knocks with a sway of air between them. */
  warnToll: {
    takes: 2,
    level: -17,
    make: v =>
      warm(
        all(
          0.95,
          ...[0, 0.42].flatMap((d, i): [Mono, number, number][] => [
            [iron(0.44 + v * 0.03 - i * 0.04, v * 4 + i + 850, 0.9), 1, d],
            [thump(56 - i * 6, 0.07, 60), 0.8, d],
          ]),
          [
            lowpass(
              air(0.9, 360, 0.7, t => pow(sin((PI * t) / 0.45), 2) * hold(0.9)(t), v + 858),
              1000,
            ),
            2,
          ],
          [creak(0.86, t => 26 + 14 * sin(t * 14), 480, hold(0.86, 0.05, 0.1), v + 860), 0.5],
        ),
        3,
      ),
  },
  /** 1.4 s. Fingers rake down the wall, and behind them ash starts to pour and pile up. */
  warnTide: {
    takes: 2,
    level: -16,
    make: v =>
      warm(
        all(
          1.4,
          ...[0, 0.05, 0.11, 0.18].map((d, i): [Mono, number, number] => [
            grind(0.55, 1500 - i * 230 + v * 90, hold(0.5, 0.01, 0.2), v * 7 + i + 864),
            1,
            d,
          ]),
          [
            svf(
              air(
                1.35,
                path([0, 2600], [1.35, 900]),
                0.5,
                t => pow(clamp((t - 0.15) / 1, 0, 1), 1.4) * clamp((1.35 - t) * 14, 0, 1),
                v + 880,
              ),
              'hp',
              300,
            ),
            2.4,
          ],
          [crunch(1.3, 110, 1700, v + 882, 0.6), 0.8],
          [grind(1.35, 230, t => hold(1.35, 0.02, 0.05)(t) * (0.5 + 0.5 * t), v + 884), 1.7],
          [thump(44, 0.12, 50), 0.8, 0.9],
        ),
        4,
      ),
  },
  /** 2 s for the wall to cross: it swells to the middle of the hall and passes. */
  tide: {
    takes: 1,
    level: -11,
    deep: true,
    make: () => {
      const pass = (t: number) => pow(sin(PI * clamp(t / 2.15, 0, 1)), 0.9);
      return room(
        lowpass(
          warm(
            all(
              2.3,
              [
                air(
                  2.15,
                  t => 380 + 620 * pass(t),
                  0.45,
                  t => pass(t) * (0.75 + 0.25 * sin(t * 83 + 5 * sin(t * 11))),
                  884,
                ),
                3,
              ],
              [air(2.15, 150, 0.7, pass, 885), 2],
              [grind(2.15, 340, pass, 886), 2],
              [crunch(2.2, 190, 1250, 887, 1), 0.8],
              [thump(38, 0.2, 100), 1.2],
              ...[0.5, 0.9, 1.2, 1.6].map((d, i): [Mono, number, number] => [
                thump(42 + (i % 2) * 5, 0.12, 60),
                0.9,
                d,
              ]),
            ),
            5,
          ),
          3600,
        ),
        0.25,
        1.6,
        0.6,
        1000,
      );
    },
  },
  /** 1.9 s. He hauls himself up under the roof: every joint loads in turn, dust runs down, and then nothing at all. */
  warnOffering: {
    takes: 1,
    level: -15,
    deep: true,
    make: () =>
      warm(
        all(
          1.62,
          [
            creak(
              1.5,
              t => 88 + 120 * t,
              460,
              t => hold(1.5, 0.02, 0.03)(t) * (0.5 + 0.4 * t),
              890,
            ),
            1.7,
          ],
          [
            creak(
              1.5,
              t => 150 - 50 * t,
              1150,
              t => hold(1.5, 0.02, 0.03)(t) * 0.7,
              891,
            ),
            0.9,
          ],
          [
            svf(
              air(1.5, 3200, 0.6, t => hold(1.5, 0.01, 0.05)(t) * (0.5 + 0.5 * exp(-t / 0.2)), 892),
              'hp',
              900,
            ),
            0.8,
          ],
          [grind(1.5, 260, t => hold(1.5, 0.1, 0.03)(t) * t, 893), 1.4],
          [demon(1.3, 34, 898, 0.6), 0.9, 0.3],
          ...[0.62, 1.02, 1.3].map((d, i): [Mono, number, number] => [crunch(0.2, 18, 560 + i * 90, 894 + i), 1.1, d]),
        ),
        4,
      ),
  },
  /** All of him, at once. Nothing else in the fight is allowed to be this heavy. */
  weight: {
    takes: 2,
    level: -7.5,
    deep: true,
    make: v =>
      room(
        warm(
          all(
            1.5,
            [thump(29, 0.46, 190), 2.7],
            [thump(47, 0.16, 150), 1.4],
            [blast(1.1, 5200, 80, 0.05, 0.2, v + 902), 2.2],
            [flesh(0.4, 360, 0.1, v + 904), 1.4, 0.01],
            [iron(0.36, v + 906, 1.2), 0.7],
            [crunch(1.4, 210, 640 + v * 50, v + 908, 1.4), 1.6],
            ...[0.34, 0.52, 0.8].map((d, i): [Mono, number, number] => [
              thump(52 - i * 4, 0.08, 70),
              0.9 - i * 0.2,
              d + v * 0.04,
            ]),
          ),
          7,
        ),
        0.3,
        1.7,
        0.5,
        1100,
      ),
  },
  spit: {
    takes: 3,
    level: -16,
    make: v =>
      lowpass(
        warm(
          all(
            0.4,
            [blast(0.3, 4200, 260, 0.022, 0.05, v + 104), 2],
            [thump(50 + v * 3, 0.08, 120), 1],
            [demon(0.3, 66 + v * 6, v + 105, 0.07), 0.8],
            [crunch(0.12, 9, 1000, v + 106), 0.6],
          ),
          6,
        ),
        4600,
      ),
  },
  spark: { takes: 3, level: -28, make: v => crunch(0.14, 6, 1700 + v * 250, v + 107) },
  coal: {
    takes: 2,
    level: -21,
    make: v =>
      lowpass(
        all(
          0.8,
          [
            air(
              0.75,
              path([0, 300], [0.65, 640]),
              0.7,
              t => pow(min(1, t / 0.65), 1.6) * clamp((0.75 - t) * 10, 0, 1),
              v + 108,
            ),
            2,
          ],
          [crunch(0.72, 40, 1200, v + 109, 0.6), 0.7],
        ),
        2600,
      ),
  },
  coalLand: {
    takes: 2,
    level: -16,
    make: v =>
      warm(
        all(
          0.6,
          [thump(48, 0.1, 100), 1.4],
          [blast(0.35, 2600, 200, 0.025, 0.06, v + 110), 1.6],
          [crunch(0.5, 44, 900 + v * 90, v + 111), 1],
        ),
        5,
      ),
  },
  slam: {
    takes: 2,
    level: -9,
    deep: true,
    make: v =>
      room(
        warm(
          all(
            1.1,
            [thump(35, 0.28, 140), 2],
            [crunch(0.9, 130, 650 + v * 50, 62 + v * 100), 1.4],
            [blast(0.7, 3600, 110, 0.04, 0.12, 63 + v * 100), 1.7],
          ),
          6,
        ),
        0.25,
        1.4,
        0.6,
        1100,
      ),
  },
  ring: {
    takes: 1,
    level: -13,
    deep: true,
    make: () =>
      room(
        warm(
          all(
            1.3,
            [thump(48, 0.14, 90), 0.9],
            [grind(1.2, 480, t => exp(-t / 0.42), 115), 2.2],
            [blast(0.8, 1700, 130, 0.12, 0.2, 116), 1.4],
            [crunch(1, 80, 760, 117, 1.2), 0.9],
          ),
          4,
        ),
        0.35,
        1.6,
        0.7,
        1000,
      ),
  },
  bite: {
    takes: 1,
    level: -9,
    deep: true,
    make: () =>
      room(
        warm(
          all(
            1.1,
            [crunch(0.05, 9, 1500, 118), 2],
            [iron(0.6, 119, 0.7), 0.8],
            [thump(36, 0.24, 170), 2.2],
            [blast(0.5, 5200, 120, 0.02, 0.08, 120), 2],
            [crunch(0.8, 90, 700, 121), 1.4, 0.05],
            [crunch(0.3, 26, 1100, 122), 0.9, 0.16],
          ),
          6,
        ),
        0.25,
        1.4,
        0.6,
        1200,
      ),
  },
  /** Fire bursting out of the skull's jaws. */
  skullFire: {
    takes: 1,
    level: -12,
    deep: true,
    make: () =>
      room(
        lowpass(
          warm(
            all(
              1.3,
              [thump(40, 0.2, 110), 1.7],
              [blast(0.6, 4200, 220, 0.09, 0.16, 180), 2],
              [
                air(1.25, path([0, 1100], [0.12, 620], [1.25, 210]), 0.5, t => min(1, t / 0.02) * exp(-t / 0.38), 181),
                2.8,
              ],
              [grind(1.2, 460, t => exp(-t / 0.45), 182), 1.4],
              [crunch(0.9, 60, 1100, 183), 0.8],
            ),
            6,
          ),
          3400,
        ),
        0.25,
        1.3,
        0.5,
        1000,
      ),
  },
  /** The Saint's heart in the dark: two beats, the third one catches, and fire runs off through the seams of the stone. The times are those of kindle in game/omens.ts. */
  kindle: {
    takes: 1,
    level: -12,
    deep: true,
    soft: 0.5,
    make: () =>
      room(
        warm(
          all(
            3.4,
            ...[0.85, 1.4].flatMap((t, i): [Mono, number, number][] => [
              [thump(34, 0.16, 50), 1.5 + i * 0.4, t],
              [flesh(0.25, 190, 0.07, 1801 + i), 1 + i * 0.3, t],
              [thump(30, 0.12, 30), 0.9, t + 0.19],
            ]),
            [thump(33, 0.34, 120), 2.6, 1.95],
            [blast(0.7, 2400, 110, 0.1, 0.2, 1805), 1.9, 1.95],
            [
              air(1.4, path([0, 210], [0.35, 760], [1.4, 170]), 0.7, t => min(1, t / 0.08) * exp(-t / 0.42), 1806),
              2,
              1.97,
            ],
            [crunch(1.1, 120, 620, 1807, 1.3), 1.3, 2],
          ),
          4,
        ),
        0.4,
        2.2,
        0.6,
        1000,
      ),
  },
  /** He dies (last in game/omens.ts, over in a second): the light in his armour runs down like a motor without power, fails twice, and one knock is left in the dark. Lies under death. */
  last: {
    takes: 1,
    level: -16,
    deep: true,
    soft: 0.5,
    make: () =>
      room(
        warm(
          all(
            1.3,
            [
              hum(
                1,
                [88, 91.5, 131],
                t => min(1, t / 0.02) * exp(-t / 0.4) * ((t > 0.5 && t < 0.56) || (t > 0.64 && t < 0.69) ? 0.1 : 1),
              ),
              1.6,
            ],
            [air(0.8, path([0, 700], [0.7, 120]), 0.7, t => min(1, t / 0.02) * exp(-t / 0.24), 1821), 1.6],
            [crunch(0.06, 6, 800, 1822), 0.8, 0.5],
            [crunch(0.06, 5, 700, 1823), 0.6, 0.64],
            [thump(31, 0.22, 40), 1.8, 0.8],
          ),
          4,
        ),
        0.3,
        1.4,
        0.3,
        800,
      ),
  },
  /** He tears his own hall down (TEARS in game/bosses/Tearing.ts, same times): ten pulls, quicker each time, each with stone groaning, a dry crack and bones that rattle into him. It ends before the dark comes. */
  tearing: {
    takes: 1,
    level: -13,
    deep: true,
    make: (_, r) => {
      // The great blows, the torn skin and the bones are ones the game already has, slower and deeper, and higher with every pull.
      const slowed = (name: string, take: number, speed: number, seconds = 9) => {
          const b = SOUNDS[name].make(take, r),
            n = min(Math.floor(b.length / speed) - 1, Math.floor(seconds * SR)),
            top = peak([b, b]) || 1;
          return new Float32Array(n).map((_, i) => {
            const x = i * speed,
              k = Math.floor(x);
            return ((b[k] + (b[k + 1] - b[k]) * (x - k)) / top) * min(1, (n - i) / (0.4 * n));
          });
        },
        pulls = [0.55, 1.25, 1.8, 2.22, 2.55, 2.8, 2.99, 3.14, 3.26, 3.35];
      return all(
        3.9,
        ...pulls.flatMap((at, i): [Mono, number, number][] => [
          [slowed('slam', i % 2, 0.72 + 0.05 * i, i < 6 ? 0.8 : 0.45), 1.7 - 0.09 * i, at],
          [slowed('caulTear', 0, 0.8 + 0.05 * i, i < 4 ? 0.9 : 0.45), 0.8 - 0.04 * i, at - 0.12],
          [slowed('collapse', i % 3, 0.7 + 0.04 * i), 0.5, at + 0.03],
          ...Array.from({ length: i < 5 ? 4 : 2 }, (_, j): [Mono, number, number] => [
            slowed('boneLand', j % 3, 0.8 + 0.4 * r()),
            0.2 + 0.015 * i,
            min(3.45, at + 0.16 + (0.95 - 0.1 * at) * (0.7 + 0.4 * r())),
          ]),
        ]),
      );
    },
  },
  /** The Saint is broken open (split in game/omens.ts, same times): the shot goes in and everything goes dead still, his heart strains twice behind his ribs, bone creaks, and at 0.8 all of it gives way. */
  split: {
    takes: 1,
    level: -12,
    deep: true,
    soft: 0.5,
    make: () =>
      room(
        warm(
          all(
            3,
            [thump(44, 0.07, 150), 1],
            [crunch(0.09, 12, 900, 1831), 0.8],
            [air(0.2, path([0, 900], [0.2, 200]), 0.7, t => exp(-t / 0.06), 1832), 1.4],
            [thump(36, 0.13, 40), 0.6, 0.3],
            [thump(33, 0.09, 30), 0.32, 0.46],
            [
              creak(
                0.5,
                t => 14 + 170 * t * t,
                420,
                t => 0.15 + 2.6 * t * t,
                1833,
              ),
              0.7,
              0.3,
            ],
            ...cracks([0.56, 0.66, 0.73], 0.35, 760, 1834),
            [thump(34, 0.36, 160), 3.6, 0.8],
            [blast(0.8, 3000, 120, 0.05, 0.16, 1840), 2.8, 0.8],
            [crunch(1.3, 210, 760, 1841, 2.8), 2.3, 0.8],
            [demon(1.9, 44, 1842, 0.55), 1, 0.84],
            [
              air(1.6, path([0, 300], [0.12, 820], [1.6, 160]), 0.7, t => min(1, t / 0.04) * exp(-t / 0.5), 1843),
              2,
              0.8,
            ],
            [thump(40, 0.12, 80), 0.9, 1.22],
            ...cracks([1.3, 1.52, 1.9], 0.8, 560, 1844),
          ),
          5,
        ),
        0.32,
        2,
        0.8,
        1000,
      ),
  },
  /** The giant's eye bursts (blind in game/omens.ts and game/colossus/Turns.ts, same times): wet, and then nothing but a drip. At 0.8 its fire breaks out through the hole with a howl, comes down on him, and is choked by three fingers. */
  blind: {
    takes: 1,
    level: -12,
    deep: true,
    soft: 0.5,
    make: () =>
      room(
        warm(
          all(
            3,
            [thump(46, 0.09, 150), 1.1],
            [flesh(0.3, 260, 0.07, 1861), 1.9],
            [crunch(0.12, 14, 800, 1862), 0.8],
            [flesh(0.06, 420, 0.02, 1863), 0.5, 0.36],
            [flesh(0.06, 380, 0.02, 1864), 0.4, 0.58],
            [thump(33, 0.34, 150), 3, 0.8],
            [blast(0.7, 3000, 160, 0.05, 0.15, 1865), 2.4, 0.8],
            [
              air(
                1.35,
                path([0, 900], [0.25, 620], [0.62, 300], [0.8, 560], [1.35, 240]),
                0.55,
                t =>
                  min(1, t / 0.03) *
                  (0.55 + 0.45 * exp(-t / 0.3)) *
                  clamp((1.3 - t) / 0.3, 0, 1) *
                  (0.8 + 0.2 * sin(t * 71 + 2 * sin(t * 29))),
                1866,
              ),
              3.2,
              0.8,
            ],
            [demon(1.5, 52, 1867, 0.5), 1.2, 0.82],
            [grind(1.1, 300, t => exp(-t / 0.5), 1868), 1.2, 0.84],
            ...[1.86, 1.95, 2.03].map((t, i): [Mono, number, number] => [thump(44 - i * 4, 0.12, 110), 1.5, t]),
            [crunch(0.5, 50, 560, 1869, 1.6), 1, 1.95],
          ),
          5,
        ),
        0.32,
        1.9,
        0.6,
        1000,
      ),
  },
  /** The heart drinks (drink, same places): gulps, quicker and quicker, and all air goes to it. One beat at 0.95 throws him, and the room rings after it. */
  drink: {
    takes: 1,
    level: -12,
    deep: true,
    soft: 0.5,
    make: () =>
      room(
        warm(
          all(
            2.8,
            [thump(42, 0.09, 140), 1],
            ...[0.12, 0.3, 0.45, 0.57, 0.67, 0.75, 0.81].flatMap((t, i): [Mono, number, number][] => [
              [flesh(0.13, 170 + i * 26, 0.035, 1881 + i), 1 + i * 0.16, t],
              [thump(48, 0.04, 30), 0.4, t],
            ]),
            [
              air(0.9, path([0, 160], [0.9, 820]), 0.7, t => pow(t / 0.9, 2.2) * clamp((0.9 - t) / 0.03, 0, 1), 1890),
              1.8,
            ],
            [thump(29, 0.46, 170), 4, 0.95],
            [blast(0.8, 2600, 100, 0.05, 0.18, 1891), 2.4, 0.95],
            [flesh(0.4, 150, 0.12, 1892), 1.8, 0.95],
            [demon(1.6, 47, 1893, 0.5), 1.1, 0.98],
            [crunch(1, 110, 600, 1894, 1.6), 1.2, 1],
            [thump(32, 0.2, 40), 1.4, 1.75],
            [thump(30, 0.14, 30), 0.8, 1.94],
          ),
          5,
        ),
        0.4,
        2.3,
        0.6,
        900,
      ),
  },
  /** The giant goes limp and tips over with him inside (Tip.ts): its waking, far slower and through all its flesh, and then nothing. */
  giantFall: {
    takes: 1,
    level: -15,
    deep: true,
    keep: true,
    make: () => cutOff(lowpass(slowed(makeSound('giantWake', 0), 0.59), 420), 2.3, 1.2),
  },
  /** It has fallen: one blow, the wall tears, and what broke rains down for two seconds. */
  giantCrash: {
    takes: 1,
    level: -8,
    deep: true,
    keep: true,
    make: (_, r) => {
      const blow = makeSound('blast', 0);
      return all(
        3.4,
        [cutOff(blow, 1.9, 1.6), 1.25],
        [cutOff(lowpass(slowed(blow, 0.54), 180), 1.9, 1.7), 1.2],
        [makeSound('caulTear', 0), 0.7, 0.05],
        [makeSound('landHalo', 0), 0.9],
        ...Array.from({ length: 11 }, (_, i): [Mono, number, number] => {
          const at = 0.5 + 1.9 * r() ** 1.4;
          return [slowed(makeSound('rubble', i % 3), 0.62 + 0.3 * r()), 0.6 * (1 - at / 3), at];
        }),
      );
    },
  },
  break: {
    takes: 1,
    level: -11,
    deep: true,
    make: () =>
      room(
        warm(
          all(
            2.4,
            [thump(36, 0.3, 150), 2],
            [crunch(1.7, 230, 800, 123), 1.5],
            [blast(0.6, 3800, 130, 0.04, 0.12, 124), 1.6],
            [demon(2, 62, 125, 0.5), 1.1],
            [demon(2, 39, 126, 0.6), 1],
            ...[0.34, 0.62, 1.05].map((t, i): [Mono, number, number] => [thump(46 - i * 4, 0.12, 110), 1.3, t]),
            ...cracks([0.34, 0.62, 1.05], 1.6, 620, 127),
          ),
          5,
        ),
        0.35,
        1.9,
        0.9,
        1100,
      ),
  },
  bossDie: {
    takes: 1,
    level: -9,
    deep: true,
    make: () => {
      const drops = [1.45, 1.78, 2.05, 2.4, 2.62, 3.1, 3.55, 4.05];
      return room(
        warm(
          all(
            5,
            [thump(34, 0.34, 150), 2],
            [crunch(1.3, 200, 850, 133), 1.6],
            [demon(3, 70, 134, 0.9), 1.1],
            [demon(3.6, 41, 135, 1.1), 1.1],
            [creak(1.4, t => 14 + 60 * t, 230, hold(1.4, 0.1, 0.03), 136), 0.9],
            [thump(29, 0.5, 170), 2.8, 1.42],
            [blast(1.2, 3400, 80, 0.07, 0.26, 137), 2.2, 1.42],
            [iron(0.3, 138, 1.8), 0.9, 1.42],
            [crunch(3.2, 330, 640, 139, 1.4), 1.6, 1.42],
            ...drops.map((t, i): [Mono, number, number] => [thump(50 - ((i * 5) % 14), 0.13, 90), 1.3 - i * 0.12, t]),
            ...cracks(drops, 1.3, 520, 140),
          ),
          5,
        ),
        0.4,
        2.6,
        1.4,
        1100,
      );
    },
  },
  // ---- The One Who Kneels: a body the size of a mountain. Size is slowness: everything starts late, sits low and keeps falling after it is over.
  grab: {
    takes: 3,
    level: -23,
    make: v =>
      warm(
        all(
          0.2,
          [flesh(0.1, 620 + v * 60, 0.02, v + 220), 1.1],
          [thump(76 + v * 5, 0.035, 60), 0.9],
          [crunch(0.12, 7, 900 + v * 90, v + 223), 0.8, 0.012],
        ),
        3,
      ),
  },
  climb: {
    takes: 3,
    level: -28,
    make: v =>
      all(
        0.26,
        [grind(0.2, 620 + v * 70, swell(0.2, 1.2), v + 226), 1.5],
        [crunch(0.18, 8, 800, v + 229), 0.7],
        [thump(70, 0.028, 40), 0.5, 0.15],
      ),
  },
  slip: {
    takes: 2,
    level: -19,
    make: v =>
      warm(
        all(
          0.5,
          [grind(0.42, 900 + v * 90, t => min(1, t / 0.01) * exp(-t / 0.16), v + 232), 2.2],
          [crunch(0.4, 26, 1200, v + 234), 0.9],
          [lowpass(air(0.4, 520, 0.7, swell(0.4, 1), v + 236), 1300), 1, 0.06],
        ),
        4,
      ),
  },
  /** The mountain turns out to be alive: joints, then breath, then the voice. */
  giantWake: {
    takes: 1,
    level: -14,
    soft: 0.4,
    deep: true,
    make: () =>
      room(
        warm(
          all(
            5,
            [creak(3.2, t => 7 + 9 * t, 170, hold(3.2, 0.5, 0.5), 240), 1.4],
            [grind(4.6, 210, swell(4.6, 1.2), 241), 1.8],
            ...[0.35, 1.1, 1.65, 2.3, 2.75].flatMap((t, i): [Mono, number, number][] => [
              [crunch(0.7, 60, 420 + (i % 2) * 90, 242 + i), 1.3, t],
              [thump(38 - i, 0.2, 90), 1.3, t],
            ]),
            [lowpass(air(3.1, path([0, 220], [1.4, 520], [3.1, 200]), 0.6, swell(3.1, 1.3), 248), 1100), 2.6, 1.4],
            [demon(2.4, 30, 249, 0.6), 1.2, 2.4],
            [thump(28, 0.6, 120), 2, 2.75],
            [crunch(1.9, 130, 700, 251, 1.4), 0.7, 2.9],
          ),
          5,
        ),
        0.45,
        2.6,
        0.9,
        900,
      ),
  },
  giantHeart: {
    takes: 1,
    level: -16,
    deep: true,
    make: () =>
      room(
        warm(
          all(
            0.9,
            [thump(42, 0.13, 45), 1.8],
            [flesh(0.16, 260, 0.05, 258), 0.6],
            [thump(37, 0.17, 35), 1.4, 0.27],
            [flesh(0.16, 210, 0.05, 259), 0.45, 0.27],
          ),
          3,
        ),
        0.3,
        1.6,
        0.6,
        700,
      ),
  },
  giantGroan: {
    takes: 2,
    level: -18,
    soft: 0.4,
    deep: true,
    make: v =>
      room(
        warm(
          all(
            2.2,
            [demon(2.1, 34 + v * 4, v + 260, 0.6), 1.4],
            [creak(1.8, t => 12 + 14 * sin(t * 1.7), 210, hold(1.8, 0.2, 0.5), v + 262), 0.9],
            [crunch(1.6, 50, 520, v + 264), 0.6, 0.2],
          ),
          4,
        ),
        0.45,
        2.8,
        1.2,
        900,
      ),
  },
  giantRoar: {
    takes: 1,
    level: -14,
    soft: 0.22,
    deep: true,
    make: () =>
      room(
        warm(
          all(
            2.7,
            ...[62, 41, 31].map((f, i): [Mono, number, number] => [
              throat(
                2.5,
                t => f * (1 + 0.18 * exp(-pow((t - 0.55) / 0.35, 2)) - 0.1 * t),
                [path([0, 330], [0.5, 760], [2.5, 300]), path([0, 800], [0.5, 1350], [2.5, 720]), 2300],
                t => min(1, t / 0.14) * exp(-max(0, t - 1.2) / 0.4),
                { rough: 0.85, breath: 1.2, seed: 272 + i, drive: 9 },
              ),
              0.9,
              i * 0.03,
            ]),
            [lowpass(air(2.5, path([0, 400], [0.6, 1100], [2.5, 300]), 0.5, swell(2.5, 0.9), 276), 1900), 1.8],
            [thump(30, 0.5, 90), 1.6, 0.12],
            [crunch(2, 110, 800, 277, 1.2), 0.7, 0.4],
          ),
          5,
        ),
        0.5,
        2.8,
        1.2,
        1100,
      ),
  },
  /** It does not fall over. It comes apart from the top, and the pieces take a long time to arrive. */
  giantDie: {
    takes: 1,
    level: -12.5,
    soft: 0.35,
    deep: true,
    make: () => {
      const drops = [2.1, 2.7, 3.15, 3.5, 4.2, 4.55, 5.3, 5.9];
      return room(
        warm(
          all(
            7,
            [demon(4.2, 52, 280, 1.1), 1.3],
            [demon(4.6, 31, 281, 1.3), 1.4],
            [creak(2.1, t => 9 + 40 * t, 190, hold(2.1, 0.2, 0.03), 282), 1.2],
            [crunch(1.4, 150, 700, 283), 1.3],
            [thump(34, 0.35, 130), 1.8],
            [thump(27, 0.7, 150), 3, 2.1],
            [blast(1.8, 2600, 70, 0.12, 0.4, 284), 2.2, 2.1],
            [crunch(4.6, 420, 560, 285, 1.2), 1.7, 2.1],
            [grind(3.6, 230, t => exp(-t / 1.4), 286), 1.8, 2.1],
            ...drops.map((t, i): [Mono, number, number] => [thump(44 - ((i * 7) % 15), 0.18, 90), 1.5 - i * 0.13, t]),
            ...cracks(drops, 1.4, 460, 288),
          ),
          5,
        ),
        0.55,
        4,
        2,
        950,
      );
    },
  },
  /** An arm as long as a street being lifted. */
  handRise: {
    takes: 2,
    level: -16,
    make: v =>
      room(
        warm(
          all(
            1.3,
            ...[0, 0.31, 0.56, 0.86].flatMap((t, i): [Mono, number, number][] => [
              [crunch(0.3, 28, 520 + (i % 2) * 120, v * 9 + i + 300), 1.2, t],
              [thump(52 - i * 4, 0.08, 80), 1, t],
            ]),
            [creak(1.2, t => 15 + 22 * t, 230, hold(1.2, 0.05, 0.1), v + 318), 1],
            [
              lowpass(
                air(1.2, path([0, 200], [1.2, 520]), 0.6, t => pow(min(1, t / 1.1), 2) * hold(1.2)(t), v + 320),
                1000,
              ),
              1.6,
            ],
          ),
          4,
        ),
        0.3,
        1.8,
        0.5,
        900,
      ),
  },
  handSlap: {
    takes: 2,
    level: -10.5,
    soft: 0.5,
    deep: true,
    make: v =>
      room(
        warm(
          all(
            1.9,
            [thump(31, 0.4, 170), 2.4],
            [blast(1.1, 4600, 90, 0.05, 0.18, v + 322), 2.1],
            [flesh(0.4, 520, 0.09, v + 324), 1.2],
            [crunch(1.7, 190, 620 + v * 60, v + 326), 1.5],
            [grind(1.5, 300, t => exp(-t / 0.5), v + 328), 1.2, 0.08],
            [thump(44, 0.12, 70), 0.9, 0.42],
            [thump(40, 0.12, 70), 0.6, 0.71],
          ),
          6,
        ),
        0.35,
        2.4,
        1.1,
        1000,
      ),
  },
  rubble: {
    takes: 3,
    level: -21,
    make: v =>
      all(
        1.1,
        [crunch(1, 60, 760 + v * 110, v + 330, 1.2), 1.1],
        [grind(0.9, 480, t => exp(-t / 0.35), v + 333), 1],
        ...[0.12, 0.33, 0.61].map((t, i): [Mono, number, number] => [
          thump(66 - i * 6 + v * 3, 0.045, 60),
          0.8 - i * 0.2,
          t + v * 0.03,
        ]),
      ),
  },
  /** A blow that passed him by a hair: air torn open close to the ear, and gone. */
  close: {
    takes: 3,
    level: -17,
    make: v =>
      warm(
        all(
          0.46,
          [
            lowpass(
              air(
                0.45,
                path([0, 420 + v * 40], [0.13, 1900 + v * 160], [0.45, 300]),
                0.8,
                t => min(1, t / 0.1) * exp(-max(0, t - 0.1) / 0.075),
                v + 2400,
              ),
              3800,
            ),
            3,
          ],
          [air(0.3, 190, 0.5, swell(0.3, 2), v + 2402), 1.6],
        ),
        3,
      ),
  },
  /** A nail as long as he is, driven into bone. It stays there. */
  fingerStab: {
    takes: 3,
    level: -13,
    soft: 0.35,
    deep: true,
    make: v =>
      warm(
        all(
          0.75,
          [thump(42 - v * 2, 0.13, 150), 2.2],
          [bone(0.26 + v * 0.02, v + 2410), 1.8],
          [crunch(0.09, 12, 1000 + v * 90, v + 2412), 1.4],
          [flesh(0.2, 520, 0.05, v + 2414), 0.8, 0.02],
          [creak(0.4, t => 60 - 80 * t, 420, hold(0.4, 0.02, 0.2), v + 2416), 0.5, 0.12],
        ),
        6,
      ),
  },
  /** One finger less: the joint snaps, the flesh lets go, and it runs. */
  fingerCut: {
    takes: 1,
    level: -14.5,
    soft: 0.4,
    deep: true,
    make: v =>
      room(
        warm(
          all(
            1.1,
            [bone(0.3, v + 2420), 2.2],
            [crunch(0.22, 22, 760, v + 2422), 1.7, 0.05],
            [thump(38, 0.2, 140), 2, 0.03],
            [flesh(0.6, 430 + v * 60, 0.14, v + 2424), 2, 0.1],
            ...[0.36, 0.5, 0.61, 0.78].map((t, i): [Mono, number, number] => [
              flesh(0.15, 700 - i * 70, 0.04, v * 7 + i + 2426),
              0.7,
              t,
            ]),
          ),
          5,
        ),
        0.2,
        1.3,
        0.4,
        1200,
      ),
  },
  /** Its teeth go into the halo, all of them at once. */
  biteDown: {
    takes: 2,
    level: -10.5,
    soft: 0.45,
    deep: true,
    make: v =>
      room(
        warm(
          all(
            1.5,
            [thump(30, 0.36, 170), 2.5],
            ...[0, 0.012, 0.027, 0.045].map((t, i): [Mono, number, number] => [
              bone(0.24 - i * 0.02, v * 5 + i + 2430),
              1.3,
              t,
            ]),
            [crunch(1.2, 110, 700 + v * 70, v + 2436), 1.5],
            [grind(1.1, 260, t => exp(-t / 0.4), v + 2438), 1.1, 0.06],
          ),
          6,
        ),
        0.3,
        2,
        0.8,
        1000,
      ),
  },
  /** It tears the piece loose. */
  biteOff: {
    takes: 1,
    level: -14,
    soft: 0.4,
    deep: true,
    make: v =>
      room(
        warm(
          all(
            1.6,
            [creak(0.45, t => 26 + 190 * t, 300, hold(0.45, 0.05, 0.03), v + 2440), 1.6],
            [bone(0.3, v + 2442), 2.1, 0.4],
            [crunch(1, 90, 560 + v * 60, v + 2444), 1.7, 0.4],
            [thump(36, 0.26, 150), 2.1, 0.41],
            [thump(44, 0.1, 80), 0.8, 0.85],
          ),
          5,
        ),
        0.3,
        1.8,
        0.6,
        1000,
      ),
  },
  /** The thing from its eye gathers itself: a dry snarl through a long skull. */
  demonSnarl: {
    takes: 3,
    level: -16.5,
    soft: 0.3,
    make: v =>
      warm(
        all(
          0.75,
          [
            lowpass(
              throat(
                0.7,
                path([0, 70 + v * 8], [0.5, 96 + v * 9], [0.7, 60]),
                [430, 1050, 2300],
                hold(0.68, 0.12, 0.12),
                { rough: 1.1, breath: 1.5, seed: v + 2450, drive: 9 },
              ),
              2700,
            ),
            1.4,
          ],
          [crunch(0.3, 20, 1300, v + 2452), 0.5, 0.1],
        ),
        4,
      ),
  },
  /** Its hooves, coming down. */
  demonLand: {
    takes: 1,
    level: -15,
    deep: true,
    make: v =>
      warm(
        all(
          0.45,
          [thump(52 - v * 3, 0.09, 120), 2],
          [bone(0.18, v + 2460), 1],
          [thump(58, 0.06, 100), 1.3, 0.05],
          [crunch(0.12, 10, 900, v + 2462), 0.8, 0.02],
        ),
        5,
      ),
  },
  /** Its claws ploughing through bone. */
  demonRake: {
    takes: 2,
    level: -15,
    soft: 0.3,
    make: v =>
      warm(
        all(
          0.8,
          [grind(0.75, 620 + v * 80, t => min(1, t / 0.04) * exp(-t / 0.4), v + 2470), 1.8],
          [crunch(0.7, 60, 1200 + v * 100, v + 2472), 1.1],
          [
            lowpass(
              throat(0.6, t => 120 + v * 10 + 30 * sin(t * 37), [600, 1300, 2400], hold(0.6, 0.02, 0.3), {
                rough: 1,
                breath: 1.6,
                seed: v + 2474,
                drive: 9,
              }),
              2600,
            ),
            0.7,
          ],
        ),
        5,
      ),
  },
  /** It comes apart at the joints. */
  demonDie: {
    takes: 1,
    level: -14,
    soft: 0.4,
    deep: true,
    make: v =>
      room(
        warm(
          all(
            1.6,
            [
              lowpass(
                throat(1.1, path([0, 210], [0.25, 260], [1.1, 58]), [620, 1350, 2500], hold(1.1, 0.01, 0.5), {
                  rough: 1.2,
                  breath: 1.7,
                  seed: v + 2480,
                  drive: 10,
                }),
                2800,
              ),
              1.8,
            ],
            ...[0.1, 0.28, 0.42, 0.6, 0.71].map((t, i): [Mono, number, number] => [bone(0.24, i + 2482), 1.2, t]),
            [flesh(0.8, 460, 0.18, 2490), 1.8, 0.1],
            [thump(40, 0.2, 140), 1.8, 0.08],
          ),
          5,
        ),
        0.3,
        1.8,
        0.7,
        1300,
      ),
  },
  /** The whole world rolling over: stone under stone, slow at both ends. */
  worldTurn: {
    takes: 1,
    level: -14,
    deep: true,
    make: () =>
      room(
        warm(
          all(
            9.2,
            [grind(9, 230, swell(9, 0.5), 340), 2.2],
            [grind(9, 640, t => swell(9, 0.7)(t) * (0.6 + 0.4 * sin(t * 2.6)), 341), 1.5],
            [creak(8.8, t => 9 + 20 * pow(sin((PI * t) / 9), 2), 330, swell(8.8, 0.5), 342), 1.7],
            [lowpass(air(9, path([0, 160], [4.5, 700], [9, 160]), 0.6, swell(9, 1.2), 343), 1500), 1.6],
            ...cracks([0.7, 1.6, 2.2, 3, 3.5, 4.3, 4.8, 5.6, 6.1, 7, 7.7], 1.2, 520, 344),
            ...[1.6, 3.5, 5.6, 7].map((t): [Mono, number, number] => [thump(36, 0.2, 90), 1, t]),
            [thump(30, 0.45, 120), 1.8, 8.6],
            [crunch(0.5, 60, 560, 380), 1, 8.6],
          ),
          4,
        ),
        0.35,
        2.4,
        1,
        1000,
      ),
  },
  /** The ring of bone behind its head, moving round one notch. */
  halo: {
    takes: 2,
    level: -19,
    make: v =>
      room(
        warm(
          all(
            1,
            [grind(0.8, 780 + v * 80, swell(0.8, 1), v + 364), 1.6],
            [creak(0.8, t => 50 - 24 * t, 540, hold(0.8, 0.06, 0.04), v + 366), 0.8],
            [crunch(0.2, 16, 950, v + 368), 1.2, 0.8],
            [iron(0.5, v + 370, 0.9), 0.4, 0.8],
          ),
          3,
        ),
        0.45,
        2.4,
        0.9,
        1100,
      ),
  },
  /** Called every four seconds: 4.8 s long, and each end crosses over the next one, so the rush never stops. */
  throatFall: {
    takes: 2,
    level: -27,
    soft: 0.25,
    make: v =>
      seam(
        lowpass(
          warm(
            all(
              5,
              [
                air(
                  5,
                  t => 330 + 60 * sin(t * 1.1 + v * 2),
                  0.5,
                  t => 0.8 + 0.2 * sin(t * 1.7),
                  372 + v,
                ),
                1.2,
              ],
              [air(5, 190, 0.7, () => 1, 374 + v), 1.8],
              [
                throat(
                  5,
                  t => 29 + 3 * sin(t * 3),
                  [310, 680, 1500],
                  t => 0.7 + 0.3 * sin(t * 2.3),
                  { rough: 0.85, breath: 0.5, seed: 376 + v, drive: 9 },
                ),
                0.4,
              ],
            ),
            2,
          ),
          900,
        ),
        4.8,
        0.8,
      ),
  },
  /** Heavy fingers dragged through bone behind him, low and dull: no screech, the player found that painful. Called every second and a half: it crosses over itself like the fall. */
  handScrape: {
    takes: 3,
    level: -17,
    deep: true,
    soft: 0.2,
    make: v =>
      seam(
        lowpass(
          warm(
            all(
              2.3,
              [grind(2.3, 170 + v * 15, t => 0.55 + 0.45 * sin(t * 5 + v * 2), v + 400), 2],
              [crunch(2.3, 46, 430, v + 409, 1), 1.1],
              ...[0.3, 0.72, 1.02, 1.5, 1.86].flatMap((t, i): [Mono, number, number][] => [
                [thump(44 + (i % 3) * 4 + v, 0.09, 50), 1.5 - (i % 2) * 0.4, t + v * 0.05],
                [crunch(0.16, 9, 520, v * 5 + i + 1500), 0.9, t + v * 0.05],
              ]),
            ),
            2.5,
          ),
          1300,
        ),
        2,
        0.5,
      ),
  },
  /** A shoulder like a hillside shrugs, and he is gone. */
  throw: {
    takes: 1,
    level: -13,
    soft: 0.4,
    deep: true,
    make: () =>
      room(
        warm(
          all(
            1.7,
            [creak(0.36, t => 20 + 130 * t, 240, hold(0.36, 0.04, 0.02), 412), 1],
            [crunch(0.6, 70, 560, 413), 1.4, 0.3],
            [thump(33, 0.32, 150), 2.3, 0.32],
            [blast(0.6, 3200, 130, 0.05, 0.12, 414), 1.5, 0.32],
            [
              lowpass(
                air(
                  1.3,
                  path([0, 500], [0.25, 1500], [1.3, 340]),
                  0.5,
                  t => min(1, t / 0.12) * exp(-max(0, t - 0.15) / 0.34),
                  415,
                ),
                2600,
              ),
              3,
              0.38,
            ],
          ),
          4,
        ),
        0.35,
        2,
        0.9,
        1000,
      ),
  },
  /** Feet on a ring of bone as wide as a town. It answers, low and dull. */
  landHalo: {
    takes: 1,
    level: -17,
    make: () =>
      room(
        warm(all(0.8, [thump(52, 0.09, 110), 1.4], [crunch(0.2, 18, 900, 418), 1.1], [iron(0.62, 419, 1.1), 0.5]), 3),
        0.45,
        2.2,
        0.8,
        1000,
      ),
  },
  /** A lid of stone and gum coming unstuck. */
  eyeOpen: {
    takes: 3,
    level: -15,
    deep: true,
    make: v =>
      room(
        warm(
          all(
            0.9,
            [creak(0.3, t => 26 + 90 * t, 300 + v * 40, hold(0.3, 0.02, 0.02), v + 420), 1],
            [flesh(0.5, 380 + v * 50, 0.12, v + 423), 1.5, 0.26],
            [crunch(0.2, 18, 760, v + 426), 1.1, 0.26],
            [thump(46 - v * 4, 0.16, 80), 1.6, 0.27],
          ),
          4,
        ),
        0.4,
        2.2,
        0.9,
        900,
      ),
  },
  /** A dry crack, a held moment, and then everything that was inside. */
  eyeBurst: {
    takes: 2,
    level: -14.5,
    soft: 0.45,
    deep: true,
    make: v =>
      room(
        warm(
          all(
            1.7,
            [crunch(0.05, 9, 1600, v + 430), 2],
            [iron(0.7, v + 432, 0.5), 0.6],
            [thump(42, 0.07, 150), 1.4],
            [flesh(1.1, 520 + v * 60, 0.26, v + 434), 2.2, 0.09],
            [flesh(0.8, 980, 0.16, v + 436), 1.2, 0.11],
            [thump(33, 0.32, 130), 2.2, 0.09],
            [blast(0.7, 4200, 140, 0.05, 0.14, v + 438), 1.7, 0.09],
            [crunch(1.3, 90, 800, v + 440, 1.3), 0.8, 0.15],
          ),
          6,
        ),
        0.35,
        2.2,
        1,
        1100,
      ),
  },
  // Each warning does its telling thing by three quarters of the way, and then only holds its breath: on Nightmare the blow lands there.
  /** 0.95 s. An eye filling until it is about to give: skin stretched tight over something wet. */
  warnGaze: {
    takes: 2,
    level: -16,
    make: v =>
      room(
        warm(
          all(
            1,
            [creak(0.62, t => 30 + 130 * t, 480 + v * 40, hold(0.62, 0.02, 0.03), v + 444), 1.3],
            ...gulps(0.55, t => 0.17 - 0.16 * t, 300 + v * 30, v * 20 + 1700),
            [thump(48, 0.13, 90), 1.6, 0.6],
            [flesh(0.36, 240, 0.2, v + 449), 1.1, 0.6],
          ),
          4,
        ),
        0.2,
        1.2,
        0.2,
        1100,
      ),
  },
  /** The jet from its eye: blood under pressure, cutting along bone for 1.8 seconds. */
  gaze: {
    takes: 2,
    level: -14,
    make: v =>
      lowpass(
        warm(
          all(
            2.05,
            [
              air(
                2,
                t => 1500 + 240 * sin(t * 6),
                0.8,
                t => hold(2, 0.02, 0.3)(t) * (0.8 + 0.2 * sin(t * 61 + 4 * sin(t * 29))),
                v + 450,
              ),
              1.5,
            ],
            [flesh(2, 520 + v * 40, 30, v + 452), 2],
            [air(2, 210, 0.7, hold(2, 0.02, 0.3), v + 453), 1.5],
            ...gulps(1.8, 0.11, 640, v * 40 + 1760),
            [thump(44, 0.12, 100), 1.6],
          ),
          5,
        ),
        3400,
      ),
  },
  weepLand: {
    takes: 3,
    level: -15,
    make: v =>
      warm(
        all(
          0.6,
          [bone(0.3 + v * 0.03, v + 474), 0.35],
          [flesh(0.5, 380 + v * 60, 0.1, v + 476), 2],
          [thump(48 - v * 2, 0.1, 120), 1.7],
          [flesh(0.3, 900, 0.05, v + 479), 1.1, 0.05],
        ),
        5,
      ),
  },
  /** 1.15 s. The arm goes up, and hangs there. */
  warnSlap: {
    takes: 2,
    level: -16,
    make: v =>
      room(
        warm(
          all(
            1.2,
            ...[0, 0.24, 0.45, 0.7].flatMap((t, i): [Mono, number, number][] => [
              [crunch(0.3, 28, 540 + (i % 2) * 120, v * 9 + i + 620), 1.2, t],
              [thump(52 - i * 4, 0.08, 80), 1, t],
            ]),
            [creak(0.8, t => 15 + 30 * t, 230, hold(0.8, 0.05, 0.06), v + 640), 1],
            [
              lowpass(
                air(1.15, path([0, 200], [1.15, 520]), 0.6, t => pow(min(1, t / 0.9), 2) * hold(1.15)(t), v + 642),
                1000,
              ),
              1.8,
            ],
          ),
          4,
        ),
        0.3,
        1.8,
        0.4,
        900,
      ),
  },
  /** 2.1 s. All the air in the sky, dragged in over broken teeth. */
  warnBreath: {
    takes: 1,
    level: -17.5,
    soft: 0.3,
    deep: true,
    make: () =>
      lowpass(
        warm(
          all(
            2.15,
            [
              air(
                2.1,
                path([0, 220], [1.6, 1400], [2.1, 1550]),
                0.6,
                t => pow(min(1, t / 1.6), 1.3) * clamp((2.09 - t) * 25, 0, 1),
                650,
              ),
              2.8,
            ],
            [
              throat(
                2.1,
                t => 24 + 16 * t,
                [360, 820, 1900],
                t => pow(min(1, t / 1.5), 1.2) * clamp((2.09 - t) * 25, 0, 1),
                { rough: 0.95, breath: 1.8, seed: 651, drive: 9 },
              ),
              0.8,
            ],
            [crunch(2, 90, 900, 652, 0.6), 0.6],
          ),
          4,
        ),
        3000,
      ),
  },
  /** 1.7 s. Its stomach turns over: joints of a throat stretched open, a gag that catches, and what is coming, climbing. */
  warnSpew: {
    takes: 1,
    level: -16,
    soft: 0.35,
    deep: true,
    make: () =>
      lowpass(
        warm(
          all(
            1.75,
            [demon(0.5, 34, 1800, 0.18), 1.3],
            [demon(0.6, 41, 1801, 0.2), 1.5, 0.62],
            [creak(1.6, t => 14 + 50 * t, 300, hold(1.6, 0.05, 0.04), 1802), 0.9],
            ...gulps(1.5, t => 0.3 - 0.16 * t, 240, 1810),
            [
              throat(
                0.5,
                t => 40 + 60 * t,
                [380, 860, 1700],
                t => pow(min(1, t / 0.4), 2) * clamp((0.49 - t) * 30, 0, 1),
                { rough: 0.95, breath: 1.5, seed: 1803, drive: 9 },
              ),
              1,
              1.2,
            ],
          ),
          5,
        ),
        2600,
      ),
  },
  /** A cough that has caught on something. */
  warnRetch: {
    takes: 2,
    level: -17.5,
    soft: 0.4,
    make: v =>
      lowpass(
        warm(
          all(
            1,
            [demon(0.35, 44 + v * 5, v + 1890, 0.12), 1.4],
            [demon(0.4, 52 + v * 5, v + 1892, 0.14), 1.6, 0.36],
            ...gulps(0.8, 0.2, 280, v * 20 + 1900),
            [creak(0.85, t => 24 + 70 * t, 380, hold(0.85, 0.04, 0.05), v + 1894), 0.6],
          ),
          5,
        ),
        2300,
      ),
  },
  /** And up it comes, in lumps. */
  retch: {
    takes: 2,
    level: -15.5,
    make: v =>
      lowpass(
        warm(
          all(
            0.8,
            [demon(0.6, 58 + v * 6, v + 1930, 0.18), 1.7],
            [flesh(0.5, 460 + v * 50, 0.12, v + 1932), 2],
            [thump(44, 0.12, 130), 1.6],
            ...[0.1, 0.19, 0.27].map((t, i): [Mono, number, number] => [
              flesh(0.2, 620 - i * 90, 0.05, v * 5 + i + 1934),
              1.1,
              t,
            ]),
          ),
          6,
        ),
        3000,
      ),
  },
  /** A shot into a lump: it gives, and holds. */
  clotHit: {
    takes: 3,
    level: -23.5,
    soft: 0.5,
    lean: true,
    make: v => warm(all(0.14, [flesh(0.13, 480 + v * 80, 0.03, v + 1950), 1.6], [thump(74 - v * 5, 0.03, 60), 0.9]), 4),
  },
  /** Shot apart. Dry skin first, then the wet. */
  clotPop: {
    takes: 3,
    level: -18.5,
    soft: 0.5,
    lean: true,
    make: v =>
      warm(
        all(
          0.42,
          [crunch(0.05, 7, 1300 + v * 120, v + 1956), 1.3],
          [flesh(0.36, 640 + v * 80, 0.08, v + 1960), 1.9],
          [thump(58 - v * 3, 0.07, 110), 1.3],
        ),
        5,
      ),
  },
  /** The heart squeezes: the whole room is its chest. */
  pump: {
    takes: 2,
    level: -15,
    deep: true,
    make: v =>
      warm(
        all(
          0.7,
          [thump(40 - v * 2, 0.15, 90), 2],
          [flesh(0.3, 260 + v * 30, 0.09, v + 2000), 1.4],
          [thump(50, 0.08, 40), 1.1, 0.19],
          [creak(0.4, t => 60 - 80 * t, 340, hold(0.4, 0.02, 0.2), v + 2002), 0.5, 0.1],
        ),
        4,
      ),
  },
  /** What the beat pushed out reaches the floor. */
  vesselSpit: {
    takes: 3,
    level: -17,
    make: v =>
      lowpass(
        warm(
          all(
            0.45,
            [flesh(0.4, 520 + v * 70, 0.09, v + 2010), 1.9],
            [thump(60 - v * 3, 0.06, 90), 1.1],
            [air(0.3, path([0, 900], [0.3, 320]), 0.8, fall(0.07, 0.004), v + 2014), 1.4],
          ),
          5,
        ),
        3200,
      ),
  },
  /** An artery as thick as he is, shot through: it snaps back like a rope, and empties. */
  vesselCut: {
    takes: 2,
    level: -14,
    soft: 0.4,
    make: v =>
      warm(
        all(
          1.1,
          [crunch(0.05, 9, 1700, v + 2020), 1.8],
          [creak(0.16, t => 220 - 900 * t, 620, hold(0.16, 0.004, 0.08), v + 2022), 1.4],
          [thump(44, 0.13, 150), 1.8],
          [flesh(0.8, 520, 0.22, v + 2024), 2, 0.04],
          ...gulps(0.6, t => 0.09 + 0.2 * t, 340, v * 30 + 2030).map(([b, g, t]): [Mono, number, number] => [
            b,
            g * 0.6,
            t + 0.35,
          ]),
        ),
        5,
      ),
  },
  /** It has knitted itself together again: sinew drawn tight, and the first beat through it. */
  vesselGrow: {
    takes: 2,
    level: -19,
    make: v =>
      lowpass(
        warm(
          all(
            0.75,
            [creak(0.5, t => 40 + 120 * t, 420, hold(0.5, 0.05, 0.02), v + 2080), 1.3],
            [flesh(0.3, 300, 0.1, v + 2082), 1.2, 0.46],
            [thump(52, 0.08, 60), 1.4, 0.48],
          ),
          4,
        ),
        2400,
      ),
  },
  // ---- Inside it: the fall, and the fight at its heart. Each warning is made of one material only.
  knotBurst: {
    takes: 2,
    level: -14,
    make: v =>
      warm(
        all(
          0.75,
          [blast(0.4, 5200, 420, 0.035, 0.07, v + 920), 1.9],
          [flesh(0.4, 520 + v * 60, 0.1, v + 922), 1.6],
          [thump(46, 0.1, 120), 1.4],
          [crunch(0.6, 40, 1500, v + 924, 1.2), 0.7, 0.05],
        ),
        5,
      ),
  },
  caulTear: {
    takes: 1,
    level: -14.5,
    soft: 0.4,
    deep: true,
    make: () =>
      room(
        warm(
          all(
            1.6,
            [
              creak(
                1.05,
                t => 60 + 420 * t,
                620,
                t => hold(1.05, 0.03, 0.1)(t),
                926,
              ),
              1.4,
            ],
            [crunch(1.1, 240, 1300, 927, 0.8), 1.6],
            [flesh(1.2, 480, 0.6, 928), 1.4],
            [thump(38, 0.2, 100), 1.6, 0.05],
            [thump(33, 0.26, 110), 1.8, 1],
            [lowpass(air(1.4, path([0, 400], [1, 1200], [1.4, 500]), 0.6, swell(1.4, 1), 929), 2000), 1.4, 0.1],
          ),
          5,
        ),
        0.3,
        1.9,
        0.7,
        1100,
      ),
  },
  fangBreak: {
    takes: 1,
    level: -13.5,
    deep: true,
    make: () =>
      room(
        warm(
          all(
            1.8,
            [crunch(0.05, 10, 1900, 932), 2.4],
            [bone(0.24, 933), 1.4],
            [bone(0.33, 934), 1, 0.016],
            [thump(37, 0.24, 170), 2.1],
            [crunch(1.4, 90, 720, 935, 1.4), 1.2, 0.08],
            [thump(43, 0.13, 80), 1.1, 0.74],
            [crunch(0.3, 24, 620, 936), 1, 0.74],
          ),
          5,
        ),
        0.4,
        2.4,
        0.9,
        1100,
      ),
  },
  /** Wet only: a lump squeezed along a vessel, gulp after gulp, coming closer. */
  warnWave: {
    takes: 1,
    level: -17,
    make: () =>
      lowpass(
        warm(
          all(
            1,
            ...[0, 0.2, 0.37, 0.51, 0.63, 0.73, 0.82].flatMap((d, i): [Mono, number, number][] => [
              [flesh(0.15, 250 + i * 34, 0.05, 940 + i), 1.2 + i * 0.07, d],
              [thump(62 + i * 3, 0.045, 25), 0.9, d],
            ]),
          ),
          3,
        ),
        1500,
      ),
  },
  wave: {
    takes: 2,
    level: -16.5,
    soft: 0.5,
    make: v =>
      lowpass(
        warm(
          all(
            2.7,
            [flesh(0.4, 420, 0.1, v + 950), 1.7],
            [thump(44, 0.13, 110), 1.7],
            [
              air(
                2.6,
                path([0, 760], [0.3, 460], [2.6, 260]),
                0.5,
                t =>
                  min(1, t / 0.03) *
                  exp(-t / 1.3) *
                  hold(2.6, 0.01, 0.6)(t) *
                  (0.8 + 0.2 * sin(t * 43 + 4 * sin(t * 17))),
                v + 952,
              ),
              2.4,
            ],
            [flesh(2.5, 480 + v * 40, 0.9, v + 954), 1.8],
            ...gulps(2, t => 0.1 + 0.09 * t, 420, v * 40 + 2100).map(([b, g, t]): [Mono, number, number] => [
              b,
              g * exp(-t / 1.2),
              t,
            ]),
          ),
          5,
        ),
        3000,
      ),
  },
  /** Pressure only: a valve about to go, a thin dry hiss that tightens. */
  warnJet: {
    takes: 1,
    level: -19,
    soft: 0.2,
    make: () =>
      svf(
        warm(
          all(
            1.12,
            [
              air(
                1.12,
                path([0, 2600], [1.12, 5200]),
                2.4,
                t => hold(1.12, 0.01, 0.02)(t) * (0.45 + 0.55 * t) * (0.7 + 0.3 * sin(t * (110 + 90 * t))),
                984,
              ),
              2.8,
            ],
            [crunch(0.95, 26, 2100, 985, 0.7), 0.8],
            [creak(0.95, t => 60 + 150 * t, 2300, hold(0.95, 0.02, 0.02), 986), 0.35],
          ),
          3,
        ),
        'hp',
        900,
      ),
  },
  jet: {
    takes: 1,
    level: -14,
    make: () =>
      pouring(
        lowpass(
          warm(
            all(
              3.8,
              [
                air(
                  3.8,
                  t => 1100 + 160 * sin(t * 7),
                  0.6,
                  t => 0.75 + 0.25 * sin(t * 53 + 5 * sin(t * 17)),
                  988,
                ),
                1.7,
              ],
              [air(3.8, 210, 0.7, () => 1, 989), 1.7],
              [flesh(3.8, 620, 60, 990), 2],
              [flesh(3.8, 330, 60, 991), 1.4],
              ...gulps(3.6, 0.15, 520, 2160),
            ),
            5,
          ),
          3600,
        ),
        warm(
          all(0.8, [thump(42, 0.16, 130), 1.9], [flesh(0.6, 700, 0.14, 992), 2], [flesh(0.3, 420, 0.07, 993), 1.4]),
          5,
        ),
      ),
  },
  jetEnd: {
    takes: 1,
    level: -21,
    make: () =>
      lowpass(
        warm(
          all(
            0.8,
            [air(0.7, path([0, 800], [0.7, 260]), 0.6, fall(0.17, 0.01), 995), 2.2],
            [flesh(0.5, 300, 0.12, 996), 1, 0.08],
            [flesh(0.12, 260, 0.04, 997), 0.8, 0.42],
          ),
          3,
        ),
        2400,
      ),
  },
  /** Ribs only: big, slow, dry creaks closing in. */
  warnClench: {
    takes: 1,
    level: -16,
    make: () =>
      warm(
        all(
          1.05,
          [creak(1, t => 13 + 24 * t, 290, hold(1, 0.02, 0.03), 1000), 2],
          [creak(1, t => 9 + 16 * t, 520, hold(1, 0.02, 0.03), 1001), 1.1],
          ...[0, 0.4, 0.72].map((d, i): [Mono, number, number] => [bone(0.3 + i * 0.03, 1002 + i), 0.7, d]),
        ),
        4,
      ),
  },
  clench: {
    takes: 2,
    level: -15.5,
    soft: 0.4,
    make: v =>
      warm(
        all(
          0.6,
          ...Array.from({ length: 8 }, (_, i): [Mono, number, number] => [
            crunch(0.05, 7, 1500 + (i % 3) * 200, v * 20 + i + 1010),
            1.3,
            i * 0.027,
          ]),
          ...[0, 0.06, 0.13].map((d, i): [Mono, number, number] => [bone(0.42 + i * 0.08, v * 5 + i + 1050), 0.8, d]),
          [thump(44, 0.12, 150), 1.7],
          [thump(50, 0.07, 100), 0.9, 0.12],
          [crunch(0.35, 24, 800, v + 1060), 0.7, 0.2],
        ),
        5,
      ),
  },
  /** Ratchet only: one rib drawn back tooth by tooth, like a crossbow. */
  warnSpear: {
    takes: 1,
    level: -17,
    make: () =>
      warm(
        all(
          0.85,
          ...[0, 0.14, 0.26, 0.36, 0.45, 0.53, 0.6, 0.66, 0.71].flatMap((d, i): [Mono, number, number][] => [
            [bone(0.95 + i * 0.06, 1080 + i), 1.1, d],
            [crunch(0.03, 4, 1600, 1090 + i), 0.9, d],
          ]),
        ),
        3,
      ),
  },
  spear: {
    takes: 2,
    level: -13,
    make: v =>
      warm(
        all(
          0.45,
          [
            svf(
              air(0.1, 1800, 0.7, t => pow(t / 0.1, 2), v + 1100),
              'hp',
              500,
            ),
            1.6,
          ],
          [crunch(0.05, 9, 1800, v + 1102), 2, 0.06],
          [bone(0.36, v + 1104), 1.2, 0.06],
          [thump(43, 0.11, 170), 1.8, 0.06],
          [flesh(0.25, 520, 0.05, v + 1106), 1, 0.07],
          [creak(0.25, t => 90 - 200 * t, 420, fall(0.09), v + 1108), 0.7, 0.12],
        ),
        5,
      ),
  },
  heartDie: {
    takes: 1,
    level: -11.0,
    soft: 0.45,
    deep: true,
    make: () =>
      room(
        warm(
          all(
            5,
            [crunch(0.9, 160, 860, 1140), 1.6],
            [thump(34, 0.34, 170), 2.4],
            [flesh(1.2, 430, 0.35, 1141), 1.8],
            [blast(1, 4200, 110, 0.06, 0.2, 1142), 1.8],
            [demon(3, 46, 1143, 0.9), 1.3, 0.1],
            [demon(3.2, 29, 1144, 1), 1.2, 0.1],
            ...[1.3, 1.75, 2.4, 3.3].flatMap((d, i): [Mono, number, number][] => [
              [thump(40 - i * 2, 0.16 - i * 0.012, 50), 1.7 - i * 0.33, d],
              [flesh(0.2, 230 - i * 20, 0.06, 1146 + i), 0.9 - i * 0.18, d],
            ]),
            [creak(1.6, t => 26 - 14 * t, 210, hold(1.6, 0.1, 0.6), 1150), 0.9, 2.7],
          ),
          5,
        ),
        0.45,
        3,
        1.4,
        950,
      ),
  },
  // ---- The end of it
  /** Light finding a way out: a split, and a hot rush through it. */
  blastCrack: {
    takes: 4,
    level: -12,
    deep: true,
    make: v =>
      room(
        warm(
          all(
            0.8,
            [crunch(0.05, 10, 1700 + v * 90, v + 1160), 2.2],
            [bone(0.3 - v * 0.02, v + 1164), 1],
            [thump(40 - v * 2, 0.16, 160), 1.8],
            [
              svf(
                air(0.7, path([0, 3400], [0.7, 1500]), 0.6, t => min(1, t / 0.02) * exp(-t / 0.2), v + 1168),
                'hp',
                500,
              ),
              1.8,
              0.03,
            ],
            [crunch(0.6, 50, 900, v + 1172, 1.3), 0.9, 0.05],
          ),
          6,
        ),
        0.4,
        2.2,
        0.8,
        1300,
      ),
  },
  /** The biggest sound in the game. A crack, a breath of nothing, and then all of it. */
  blast: {
    takes: 1,
    level: -8.5,
    soft: 0.45,
    deep: true,
    make: () =>
      room(
        warm(
          all(
            4.4,
            [crunch(0.05, 12, 2200, 1180), 1.5],
            ...[0.12].flatMap((d): [Mono, number, number][] => [
              [thump(26, 0.9, 210), 3.4, d],
              [thump(43, 0.3, 170), 1.8, d],
              [blast(3, 9000, 70, 0.22, 0.6, 1181), 3, d],
              [crunch(2, 330, 1000, 1182, 1.5), 1.6, d],
              [demon(3.4, 38, 1183, 1), 1.1, d + 0.05],
            ]),
            [
              air(
                4.2,
                path([0, 900], [1, 380], [4.2, 130]),
                0.45,
                t => min(1, t / 0.1) * exp(-t / 0.8) * (0.75 + 0.25 * sin(t * 33 + 4 * sin(t * 5))),
                1184,
              ),
              2,
              0.2,
            ],
            [grind(4.2, 260, t => exp(-t / 0.8), 1185), 1.2, 0.2],
            ...[0.9, 1.35, 1.85, 2.4, 3].map((d, i): [Mono, number, number] => [
              thump(42 - ((i * 5) % 12), 0.22, 90),
              0.8 - i * 0.14,
              d,
            ]),
            [crunch(3.4, 280, 620, 1186, 1.3), 0.6, 0.9],
          ),
          2.6,
        ),
        0.4,
        2.4,
        0.9,
        1100,
      ),
  },
  /** Three seconds and a bit of everything leaving. It climbs, and it is cut off. */
  sunPull: {
    takes: 1,
    level: -11.5,
    soft: 0.35,
    deep: true,
    make: () => {
      const b = warm(
        all(
          3.25,
          [reverse(blast(3.1, 5200, 160, 0.8, 0.9, 1190)), 2.2, 0.1],
          [
            air(
              3.2,
              t => 170 * pow(2, t * 1.19),
              0.6,
              t => pow(t / 3.2, 1.7) * (0.8 + 0.2 * sin(t * t * 20)),
              1191,
            ),
            3,
          ],
          [hum(3.2, [41, 43.5, 58, 61.5, 87], t => pow(t / 3.2, 1.2), 0.22), 1.5],
          [grind(3.2, 420, t => pow(t / 3.2, 1.4), 1192), 1.6],
          [crunch(3.2, 220, 1100, 1193, 0.55), 1],
          [demon(3.1, 34, 1194, 2), 0.7, 0.1],
        ),
        4,
      );
      for (let i = 0; i < b.length; i++) b[i] *= 0.12 + 0.88 * pow(i / b.length, 1.6);
      return b;
    },
  },
  /** Reality tears to white in one second. Then there is nothing, not even an echo. */
  sunOut: {
    takes: 1,
    level: -11,
    soft: 0.35,
    make: () =>
      warm(
        all(
          0.74,
          [
            creak(
              0.73,
              t => 30 + 3600 * t * t,
              900,
              t => 0.4 + 0.85 * t,
              1236,
            ),
            1.3,
          ],
          [crunch(0.72, 170, 1700, 1237, 0.5), 1.6],
          [
            svf(
              (() => {
                const b = mono(0.73),
                  r = random(1238);
                for (let i = 0; i < b.length; i++) b[i] = (r() * 2 - 1) * pow(i / b.length, 2.4);
                return b;
              })(),
              'hp',
              t => 900 - 1040 * t,
            ),
            3,
          ],
          [hum(0.73, [44, 47, 66, 93, 187], t => pow(t / 0.73, 1.5), 0.7), 1.4],
        ),
        6,
      ),
  },
  // ---- Its vermin. Each warning is one kind of noise that no other creature makes.
  /** Chewing its way along under the skin. Called about five times a second. */
  tickDig: {
    takes: 4,
    level: -26,
    make: v =>
      lowpass(
        warm(
          all(
            0.15,
            [crunch(0.09, 6, 820 + v * 80, v + 700), 1.2],
            [flesh(0.12, 340 + v * 30, 0.025, v + 704), 0.9],
            [thump(72, 0.022, 40), 0.5],
          ),
          4,
        ),
        1900,
      ),
  },
  /** The chewing stops. One wet clench, held, 0.55 s before the spikes. */
  tickStop: {
    takes: 2,
    level: -17,
    make: v =>
      warm(
        all(
          0.52,
          [flesh(0.18, 300 + v * 30, 0.05, v + 708), 1.6],
          [thump(54, 0.08, 60), 1.3],
          [creak(0.36, t => 40 + 260 * t, 360, hold(0.36, 0.03, 0.03), v + 710), 1, 0.1],
        ),
        4,
      ),
  },
  tickBurst: {
    takes: 2,
    level: -14,
    make: v =>
      warm(
        all(
          0.55,
          [crunch(0.05, 9, 1700, v + 712), 1.8],
          [flesh(0.35, 640 + v * 50, 0.08, v + 714), 1.6, 0.01],
          [thump(50, 0.08, 140), 1.5],
          ...[0.03, 0.055, 0.085].map((d, i): [Mono, number, number] => [
            bone(0.6 + i * 0.16, v * 3 + i + 716),
            0.7,
            d,
          ]),
          [crunch(0.4, 24, 1000, v + 722), 0.6, 0.06],
        ),
        5,
      ),
  },
  /** Wet only, no bone in it: a lid unsticking, slowly. 0.8 s before the beam. */
  styOpen: {
    takes: 2,
    level: -18,
    make: v =>
      lowpass(
        warm(
          all(
            0.72,
            [flesh(0.7, 720 + v * 70, 0.5, v + 724), 1.7],
            [creak(0.55, t => 90 - 70 * t, 1250, hold(0.55, 0.03, 0.12), v + 726), 0.35],
            [lowpass(air(0.3, 900, 0.7, swell(0.3, 1), v + 728), 1800), 0.9, 0.4],
          ),
          3,
        ),
        3800,
      ),
  },
  /** The giant's beam, but thin: no weight under it. */
  styBeam: {
    takes: 2,
    level: -19,
    make: v =>
      lowpass(
        warm(
          all(
            1.08,
            [
              air(
                1.02,
                t => 1500 + 200 * sin(t * 9),
                0.8,
                t => hold(1.02, 0.02, 0.16)(t) * (0.65 + 0.35 * sin(t * 260 + 4 * sin(t * 37))),
                v + 730,
              ),
              2.2,
            ],
            [grind(1.02, 1100, hold(1.02, 0.02, 0.16), v + 732), 1.2],
            [crunch(1, 50, 1900, v + 734, 1), 0.6],
          ),
          4,
        ),
        5200,
      ),
  },
  /** Drawn back up high: dry ticks that climb and quicken, all air above and nothing below. Lie down. */
  lashHigh: {
    takes: 2,
    level: -17,
    make: v =>
      svf(
        warm(
          all(
            0.62,
            [creak(0.56, t => 14 + 190 * t * t, 1900 + v * 120, hold(0.56, 0.02, 0.03), v + 736), 1.3],
            [
              air(
                0.58,
                path([0, 900], [0.56, 3600]),
                1.1,
                t => pow(min(1, t / 0.5), 1.2) * clamp((0.58 - t) * 30, 0, 1),
                v + 738,
              ),
              2.4,
            ],
            ...[0, 0.16, 0.28, 0.37, 0.44, 0.49, 0.53].map((d, i): [Mono, number, number] => [
              crunch(0.03, 3, 1500 + i * 260, v * 9 + i + 740),
              1.1,
              d,
            ]),
          ),
          3,
        ),
        'hp',
        700,
      ),
  },
  /** Dragged back along the floor: one heavy drop, then a long low scrape that sinks and slows. Jump. */
  lashLow: {
    takes: 2,
    level: -15,
    make: v =>
      lowpass(
        warm(
          all(
            0.68,
            [thump(48, 0.09, 90), 1.6],
            [
              svf(grind(0.64, 420 + v * 30, hold(0.64, 0.01, 0.1), v + 760), 'lp', t => 1500 * exp(-t / 0.35) + 180),
              2.8,
            ],
            [creak(0.62, t => 62 - 70 * t, 240, hold(0.62, 0.01, 0.1), v + 762), 1.1],
          ),
          4,
        ),
        1100,
      ),
  },
  lashCrack: {
    takes: 3,
    level: -13,
    make: v =>
      warm(
        all(
          0.32,
          [blast(0.1, 11000, 900, 0.008, 0.014, v + 764), 2.2],
          [crunch(0.05, 7, 2000 + v * 150, v + 767), 1.4],
          [thump(58, 0.05, 150), 1.2],
          [flesh(0.2, 600, 0.04, v + 770), 0.8, 0.012],
        ),
        6,
      ),
  },
  /** Enamel on enamel, clenching. 0.45 s before it leaps. */
  molarCrouch: {
    takes: 2,
    level: -17,
    make: v =>
      warm(
        all(
          0.42,
          [creak(0.4, t => 150 - 60 * t, 1050 + v * 90, hold(0.4, 0.01, 0.03), v + 774), 1.6],
          [creak(0.4, t => 95 + 40 * t, 1700, hold(0.4, 0.01, 0.03), v + 776), 0.8],
          [grind(0.4, 880, hold(0.4, 0.01, 0.03), v + 778), 0.7],
        ),
        5,
      ),
  },
  molarLand: {
    takes: 3,
    level: -15,
    make: v =>
      warm(
        all(
          0.36,
          [bone(0.36 + v * 0.03, v + 780), 1.2],
          [bone(0.58, v + 783), 0.6, 0.012],
          [thump(46 + v * 2, 0.1, 130), 1.7],
          [crunch(0.25, 20, 900, v + 786), 0.9],
        ),
        4,
      ),
  },
  /** One drop, as heavy as a head, letting go. */
  blisterDrip: {
    takes: 3,
    level: -21,
    make: v =>
      lowpass(
        warm(
          all(
            0.34,
            [flesh(0.24, 380 + v * 50, 0.07, v + 790), 1.5],
            [thump(64 - v * 3, 0.045, 30), 0.9, 0.13],
            [flesh(0.08, 760, 0.014, v + 793), 1, 0.13],
          ),
          3,
        ),
        2200,
      ),
  },
  blisterPop: {
    takes: 2,
    level: -14,
    make: v =>
      warm(
        all(
          0.85,
          [blast(0.12, 6000, 500, 0.012, 0.02, v + 796), 1.6],
          [flesh(0.8, 460 + v * 50, 0.24, v + 798), 2.1, 0.01],
          [thump(44, 0.12, 110), 1.6],
          [lowpass(air(0.6, path([0, 1100], [0.6, 300]), 0.6, fall(0.16, 0.01), v + 800), 2400), 1.6, 0.02],
          [flesh(0.3, 300, 0.1, v + 802), 1, 0.42],
        ),
        4,
      ),
  },
  /** A drop of heavy blood pulled back out of its circle: something thick stretching. 0.4 s before it is thrown. */
  moonDraw: {
    takes: 1,
    level: -20,
    make: v =>
      lowpass(
        warm(
          all(
            0.44,
            [creak(0.4, t => 70 + 210 * t, 520 + v * 60, hold(0.4, 0.03, 0.03), v + 1300), 1.4],
            [flesh(0.38, 420, 0.2, v + 1302), 1.2],
          ),
          3,
        ),
        2200,
      ),
  },
  moonThrow: {
    takes: 2,
    level: -18,
    make: v =>
      warm(
        all(
          0.34,
          [flesh(0.16, 700 + v * 60, 0.04, v + 1305), 1.6],
          [thump(66 - v * 3, 0.06, 90), 1.3],
          [lowpass(air(0.3, path([0, 1300], [0.3, 380]), 0.7, fall(0.09, 0.01), v + 1308), 2000), 1.5],
        ),
        4,
      ),
  },
  /** A drop shot to pieces: a slap and a few falling bits. */
  moonPop: {
    takes: 2,
    level: -17,
    make: v =>
      warm(
        all(
          0.42,
          [blast(0.1, 5200, 500, 0.01, 0.02, v + 1311), 1.4],
          [flesh(0.3, 620 + v * 70, 0.08, v + 1314), 1.7],
          [thump(58, 0.06, 100), 1.1],
          [flesh(0.12, 360, 0.03, v + 1317), 0.8, 0.22],
        ),
        4,
      ),
  },
  moonFill: {
    takes: 1,
    level: -23,
    make: v =>
      lowpass(
        warm(all(0.34, [flesh(0.3, 300 + v * 40, 0.14, v + 1320), 1.6], [thump(50, 0.06, 20), 0.8, 0.16]), 3),
        1500,
      ),
  },
  /** The rope leaves the top of its turn: air that swells and sinks towards the ground, and a wet slap when it gets there. */
  ropeSwing: {
    takes: 2,
    level: -19,
    make: v =>
      warm(
        all(
          0.62,
          [air(0.5, path([0, 340], [0.34, 1050 + v * 70], [0.5, 420]), 0.8, swell(0.5, 1.6), v + 1323), 2.6],
          [grind(0.4, 420, swell(0.4, 2), v + 1326), 0.6],
          [flesh(0.16, 520, 0.03, v + 1329), 1.2, 0.36],
          [thump(60, 0.045, 60), 0.9, 0.36],
        ),
        4,
      ),
  },
  /** A jaw with too many joints coming open. */
  gluttonGape: {
    takes: 2,
    level: -16,
    make: v =>
      warm(
        all(
          0.75,
          [creak(0.66, t => 34 + 60 * t, 330 + v * 40, hold(0.66, 0.03, 0.06), v + 1332), 1.6],
          [crunch(0.6, 26, 900, v + 1334, 0.8), 1],
          [demon(0.7, 44, v + 1336, 0.4), 0.7],
        ),
        4,
      ),
  },
  /** Everything being drawn in, for two seconds and a half, harder and harder. Run. */
  gluttonPull: {
    takes: 1,
    level: -16,
    make: () =>
      warm(
        all(
          2.5,
          [
            air(
              2.45,
              t => 260 + 260 * t + 60 * sin(t * 21),
              0.8,
              t => hold(2.45, 0.3, 0.06)(t) * (0.6 + 0.25 * t),
              1340,
            ),
            3,
          ],
          [grind(2.4, 300, hold(2.4, 0.3, 0.05), 1342), 0.9],
          [hum(2.45, [47, 50.5, 71], t => hold(2.45, 0.4, 0.05)(t) * 0.8, 0.2), 0.9],
        ),
        4,
      ),
  },
  /** Shut, and too full. */
  gluttonFull: {
    takes: 2,
    level: -16,
    make: v =>
      warm(
        all(
          0.46,
          [crunch(0.05, 9, 1200, v + 1346), 1.6],
          [thump(48, 0.1, 100), 1.5],
          [creak(0.4, t => 180 - 120 * t, 280, hold(0.4, 0.02, 0.05), v + 1348), 1.1, 0.05],
        ),
        4,
      ),
  },
  gluttonSpit: {
    takes: 2,
    level: -14,
    make: v =>
      warm(
        all(
          0.85,
          [demon(0.6, 60 + v * 6, v + 1350, 0.16), 1.2],
          [flesh(0.75, 420, 0.22, v + 1352), 2],
          [blast(0.2, 2600, 260, 0.03, 0.05, v + 1354), 1.4],
          [thump(44, 0.12, 120), 1.5],
        ),
        5,
      ),
  },
  /** It dies with its mouth open: all of it goes in after it, and then nothing comes out but a knock. */
  implode: {
    takes: 1,
    level: -12,
    deep: true,
    make: () =>
      room(
        warm(
          all(
            1,
            [reverse(blast(0.6, 6000, 200, 0.1, 0.16, 1360)), 2.2],
            [reverse(crunch(0.55, 60, 1100, 1361)), 1.4],
            [thump(30, 0.3, 190), 2.8, 0.58],
            [flesh(0.3, 300, 0.09, 1362), 1.4, 0.58],
          ),
          5,
        ),
        0.25,
        1.4,
        0.6,
        1400,
      ),
  },
  /** The surface of a wound swelling. 0.9 s before it throws. */
  wellSwell: {
    takes: 2,
    level: -24,
    make: v =>
      lowpass(
        warm(
          all(
            0.9,
            [flesh(0.86, 210 + v * 30, 0.5, v + 1366), 1.6],
            [creak(0.8, t => 26 + 50 * t, 190, hold(0.8, 0.1, 0.05), v + 1368), 1],
          ),
          3,
        ),
        900,
      ),
  },
  wellUp: {
    takes: 2,
    level: -19,
    make: v =>
      warm(
        all(
          0.6,
          [thump(46 + v * 2, 0.11, 110), 1.7],
          [flesh(0.5, 380 + v * 40, 0.13, v + 1370), 1.9],
          [lowpass(air(0.5, path([0, 420], [0.4, 1200]), 0.7, fall(0.16, 0.02), v + 1373), 1800), 1.3],
        ),
        4,
      ),
  },
  /** The ring goes: one crack, then it runs all the way round, then the pieces. */
  haloBreak: {
    takes: 1,
    level: -12,
    soft: 0.4,
    deep: true,
    make: () =>
      room(
        warm(
          all(
            3.6,
            [crunch(0.06, 10, 1500, 482), 2.2],
            [iron(0.42, 483, 1.4), 0.9],
            [thump(36, 0.26, 160), 2.1],
            [crunch(0.85, 150, 1050, 484, 0.55), 1.5, 0.12],
            [thump(29, 0.55, 150), 2.7, 0.98],
            [blast(1.2, 4200, 90, 0.07, 0.24, 485), 2, 0.98],
            [crunch(2.5, 280, 740, 486, 1.4), 1.7, 0.98],
            ...[1.3, 1.62, 2.05, 2.5].flatMap((t, i): [Mono, number, number][] => [
              [iron(0.5 + i * 0.09, 487 + i, 0.8), 0.45, t],
              [thump(46 - i * 3, 0.13, 90), 1, t],
            ]),
          ),
          5,
        ),
        0.45,
        2.8,
        1.4,
        1100,
      ),
  },
  /** A ring of teeth snapping shut just behind him. */
  gullet: {
    takes: 3,
    level: -14,
    make: v =>
      warm(
        all(
          0.42,
          [
            lowpass(
              air(0.13, path([0, 500], [0.13, 1500]), 0.7, t => pow(t / 0.13, 2), v + 494),
              2400,
            ),
            1.6,
          ],
          [crunch(0.07, 11, 1250 + v * 110, v + 497), 1.8, 0.11],
          [crunch(0.1, 9, 800, v + 500), 1.1, 0.135],
          [thump(50 - v * 3, 0.08, 130), 1.5, 0.11],
          [flesh(0.26, 460 + v * 50, 0.06, v + 503), 1.4, 0.12],
        ),
        5,
      ),
  },
  swallow: {
    takes: 1,
    level: -12,
    deep: true,
    make: () =>
      room(
        warm(
          all(
            1.4,
            [flesh(0.35, 330, 0.09, 382), 1.5],
            [thump(38, 0.16, 90), 1.7],
            [demon(0.5, 44, 383, 0.12), 0.8, 0.05],
            [flesh(0.5, 240, 0.12, 384), 1.4, 0.36],
            [thump(31, 0.32, 70), 2, 0.38],
            [lowpass(air(0.8, path([0, 500], [0.8, 180]), 0.7, fall(0.25, 0.05), 385), 900), 1.4, 0.42],
          ),
          4,
        ),
        0.4,
        2.2,
        1,
        800,
      ),
  },
  /** The heart wakes, and wakes again each time it changes: a wet double beat, and then a voice much smaller and nearer than the giant's. */
  heartRoar: {
    takes: 2,
    level: -14,
    deep: true,
    soft: 0.25,
    make: v =>
      room(
        warm(
          all(
            2.1,
            [thump(46, 0.12, 60), 1.7],
            [thump(38, 0.2, 60), 2.1, 0.2],
            [flesh(0.3, 320, 0.09, v + 1540), 1, 0.2],
            ...[92 + v * 6, 69, 46].map((f, i): [Mono, number, number] => [
              throat(
                1.7,
                t => f * (0.8 + 0.35 * exp(-pow((t - 0.3) / 0.22, 2)) - 0.08 * t),
                [path([0, 360], [0.3, 640], [1.7, 280]), path([0, 820], [0.3, 1180], [1.7, 640]), 1900],
                t => min(1, t / 0.07) * exp(-max(0, t - 0.65) / 0.3),
                { rough: 0.8, breath: 1.1, seed: v * 3 + i + 1542, drive: 7 },
              ),
              0.9 - i * 0.12,
              0.24,
            ]),
            [crunch(1.1, 50, 620, v + 1550, 1.2), 0.5, 0.3],
          ),
          4,
        ),
        0.35,
        1.8,
        0.7,
        900,
      ),
  },
  /** About to scream: breath dragged in through many dead throats, chattering faster and faster. Nothing else draws in like this. */
  warnSouls: {
    takes: 2,
    level: -18,
    soft: 0.45,
    make: v => {
      let at = 0;
      const taps: number[] = [];
      while (at < 0.76) {
        taps.push(at);
        at += 0.13 - 0.11 * at;
      }
      return warm(
        all(
          0.88,
          [
            lowpass(
              air(
                0.85,
                path([0, 560], [0.8, 1150]),
                0.8,
                t => 0.45 * min(1, t / 0.03) + 0.65 * pow(t, 1.6) * clamp((0.85 - t) * 25, 0, 1),
                v + 1560,
              ),
              1700,
            ),
            2.6,
          ],
          ...taps.map((t, i): [Mono, number, number] => [
            bone(0.5 + (i % 3) * 0.06, v * 20 + i + 1562),
            0.6 + 0.4 * t,
            t,
          ]),
          [
            throat(
              0.85,
              t => 40 + 26 * t,
              [380, 760, 1500],
              t => 0.2 + 0.8 * t * clamp((0.85 - t) * 25, 0, 1),
              { rough: 0.9, breath: 1.8, seed: v + 1590, drive: 6 },
            ),
            0.5,
          ],
        ),
        3,
      );
    },
  },
  /** The scream: a low shove of fire with voices inside it. */
  souls: {
    takes: 2,
    level: -15.5,
    deep: true,
    soft: 0.3,
    make: v =>
      warm(
        all(
          1.3,
          [thump(44, 0.13, 120), 1.7],
          [blast(0.6, 2600, 260, 0.08, 0.16, v + 1600), 1.7],
          ...[118, 97, 81].map((f, i): [Mono, number, number] => [
            throat(
              1.1,
              t => (f + v * 5) * (1 - 0.22 * t),
              [470 + i * 60, 960, 1700],
              t => min(1, t / 0.03) * exp(-t / 0.3),
              { rough: 0.75, breath: 1.3, seed: v * 3 + i + 1602, drive: 6 },
            ),
            0.6,
            i * 0.035,
          ]),
          [lowpass(air(1.2, path([0, 640], [1.2, 230]), 0.6, fall(0.3, 0.02), v + 1610), 1100), 2],
        ),
        4,
      ),
  },
  /** One skull on the floor. Many land together, so each is hardly more than a knock. */
  soulLand: {
    takes: 4,
    level: -22,
    soft: 0.4,
    make: v =>
      warm(
        all(
          0.2,
          [bone(0.33 + v * 0.03, v + 1615), 1],
          [thump(66 + v * 4, 0.03, 50), 0.9],
          [crunch(0.12, 6, 700, v + 1620), 0.5, 0.01],
        ),
        2,
      ),
  },
  /** Rears up: sinew stretching and one jaw creaking open, slower and slower, until it hangs. */
  warnJaws: {
    takes: 2,
    level: -15,
    make: v =>
      warm(
        all(
          1.25,
          [thump(48, 0.1, 50), 1.6],
          [thump(42, 0.12, 40), 1.5, 0.21],
          [creak(1.2, t => 48 * exp(-t * 1.7) + 7, 340 + v * 30, hold(1.2, 0.01, 0.06), v + 1632), 2.6],
          [grind(1.18, 200, t => 0.4 + 0.6 * t, v + 1636), 0.9],
        ),
        4,
      ),
  },
  /** The whole face hits the floor, and the teeth shut a moment after. */
  jaws: {
    takes: 2,
    level: -12,
    deep: true,
    soft: 0.35,
    make: v =>
      room(
        warm(
          all(
            1.2,
            [thump(34, 0.28, 140), 2.4],
            [flesh(0.4, 420, 0.1, v + 1640), 1.6],
            [crunch(0.5, 50, 620, v + 1642), 1.1],
            [bone(0.24, v + 1644), 1.3, 0.09],
            [crunch(0.06, 9, 1100, v + 1646), 1.1, 0.09],
            [thump(48, 0.1, 90), 1.1, 0.09],
          ),
          5,
        ),
        0.25,
        1.5,
        0.5,
        900,
      ),
  },
  /** It has nothing left: a wet weight sinking, and a beat that stumbles, slows and goes faint. */
  spent: {
    takes: 1,
    level: -13.5,
    deep: true,
    soft: 0.25,
    make: () =>
      room(
        warm(
          all(
            2.2,
            [flesh(0.6, 300, 0.2, 1650), 1.5],
            [thump(40, 0.2, 60), 1.8],
            [
              lowpass(
                air(1.3, path([0, 460], [1.3, 170]), 0.6, t => min(1, t / 0.1) * exp(-t / 0.4), 1652),
                900,
              ),
              2.4,
              0.1,
            ],
            ...[0.55, 0.75, 1.3, 1.52].map((d, i): [Mono, number, number] => [
              thump(i % 2 ? 38 : 43, 0.11, 35),
              1.1 - i * 0.2,
              d,
            ]),
          ),
          3,
        ),
        0.25,
        1.5,
        0.4,
        700,
      ),
  },
  // ---- Weapons
  /** A breath of cold fire, one every 0.12 s. Each swells and fades so that four at a time add up to one steady roar. */
  flame: {
    takes: 5,
    level: -26,
    soft: 0.85,
    make: v =>
      lowpass(
        all(
          0.5,
          [
            warm(
              all(
                0.5,
                [air(0.48, 560 + v * 35, 0.45, t => sin((PI * t) / 0.48), v + 1700), 2.6],
                [air(0.48, 230, 0.7, t => sin((PI * t) / 0.48), v + 1706), 1.3],
                [grind(0.48, 420 + v * 25, t => 0.8 * sin((PI * t) / 0.48), v + 1712), 0.9],
              ),
              3,
            ),
            1,
          ],
          [crunch(0.4, 5, 1700, v + 1718, 1), 0.25, 0.04],
        ),
        3200,
      ),
  },
  /** The big one leaves: a breech of bone slams back, and a heavy push of air goes away from him. */
  rocket: {
    takes: 3,
    level: -18,
    soft: 0.4,
    lean: true,
    make: v =>
      warm(
        all(
          0.48,
          [thump(46 + v * 2, 0.1, 130), 2],
          [bone(0.3 + v * 0.02, v + 1725), 1],
          [crunch(0.06, 8, 1000, v + 1728), 2],
          [blast(0.44, 3000, 260, 0.07, 0.11, v + 1731), 2.6, 0.012],
          [bone(0.24, v + 1734), 0.5, 0.17],
        ),
        5,
      ),
  },
  rocketBoom: {
    takes: 3,
    level: -16.5,
    soft: 0.35,
    lean: true,
    make: v =>
      room(
        warm(
          all(
            0.9,
            [thump(38 + v, 0.18, 160), 2.4],
            [blast(0.7, 3600, 130, 0.05, 0.13, v + 1738), 2.8],
            [crunch(0.6, 60, 700 + v * 50, v + 1741, 1.4), 2],
            [bone(0.26, v + 1744), 0.8],
          ),
          6,
        ),
        0.18,
        1.2,
        0.4,
        1000,
      ),
  },
  /** Nine at once: a flat, dull burst with bone splinters flying off it. */
  scatter: {
    takes: 2,
    level: -16,
    soft: 0.25,
    make: v =>
      lowpass(
        warm(
          all(
            0.56,
            [blast(0.22, 2600, 300, 0.012, 0.04, v + 1760), 2.4],
            [thump(52 + v * 4, 0.08, 120), 1.6],
            [crunch(0.52, 40, 900, v + 1762, 1.2), 1.1, 0.015],
            [bone(0.4, v + 1764), 0.4, 0.03],
          ),
          4,
        ),
        2600,
      ),
  },
  /** The small one leaves: a knuckle flicked off, and a thin dry hiss after it. */
  seeker: {
    takes: 4,
    level: -19.5,
    soft: 0.6,
    make: v =>
      warm(
        all(
          0.22,
          [bone(0.86 + v * 0.06, v + 1748), 1.3],
          [thump(84 + v * 4, 0.025, 80), 0.9],
          [air(0.2, 1250 + v * 70, 1.1, t => min(1, t / 0.01) * exp(-t / 0.055), v + 1752), 1.8, 0.008],
        ),
        4,
      ),
  },
  seekerHit: {
    takes: 4,
    level: -17,
    soft: 0.4,
    lean: true,
    make: v =>
      warm(
        all(
          0.26,
          [crunch(0.05, 8, 1300 + v * 90, v + 1756), 2.4],
          [thump(62 + v * 3, 0.055, 120), 1.4],
          [blast(0.2, 3000, 400, 0.02, 0.035, v + 1760), 1.2],
          [bone(0.5, v + 1764), 0.6],
        ),
        5,
      ),
  },
  /** Every light and all air go into his chest: it swells, closes, and is shut off. */
  nukeDraw: {
    takes: 1,
    level: -17,
    deep: true,
    soft: 0.4,
    make: () =>
      all(
        0.45,
        [
          warm(
            lowpass(
              all(
                0.4,
                [
                  air(
                    0.4,
                    path([0, 900], [0.4, 240]),
                    0.6,
                    t => pow(t / 0.36, 1.8) * clamp((0.385 - t) * 40, 0, 1),
                    1768,
                  ),
                  2.6,
                ],
                [grind(0.4, 300, t => pow(t / 0.36, 2) * clamp((0.385 - t) * 40, 0, 1), 1769), 1.5],
                [hum(0.4, [41, 43.5, 61.5], t => pow(t / 0.36, 1.5) * clamp((0.385 - t) * 40, 0, 1)), 1.4],
              ),
              2000,
            ),
            4,
          ),
          1,
        ],
        [thump(70, 0.02, 20), 0.15, 0.385],
      ),
  },
  /** One heartbeat, enormous and dull: the first half knocks, the second is the weight. Then only the dark after it. */
  nuke: {
    takes: 1,
    level: -8,
    keep: true,
    deep: true,
    soft: 0.4,
    make: () =>
      room(
        warm(
          all(
            1.7,
            [thump(40, 0.2, 90), 2.4],
            [flesh(0.3, 260, 0.08, 1772), 1.8],
            [thump(29, 0.55, 110), 3, 0.24],
            [flesh(0.5, 200, 0.14, 1773), 2.4, 0.24],
            [blast(1.4, 900, 70, 0.12, 0.35, 1774), 3.4, 0.24],
            [crunch(1.3, 60, 520, 1775, 1.3), 1.4, 0.3],
            [hum(1.6, [36.7, 38.9, 55], fall(0.5, 0.05)), 1.2, 0.2],
          ),
          4,
        ),
        0.4,
        2.6,
        0.5,
        600,
      ),
  },
  /** It falls out of the dead, heavy, and it is still moving. */
  weaponDrop: {
    takes: 2,
    level: -18,
    soft: 0.5,
    make: v =>
      warm(
        all(
          0.62,
          [thump(48 + v * 2, 0.1, 90), 1.8],
          [bone(0.31 + v * 0.03, v + 1780), 1.1],
          [flesh(0.25, 380, 0.07, v + 1782), 1.1, 0.01],
          [bone(0.42, v + 1784), 0.5, 0.15],
          ...[0.27, 0.36, 0.42, 0.5].map((d, i): [Mono, number, number] => [
            flesh(0.07, 520 + i * 60, 0.018, v * 4 + i + 1786),
            0.8,
            d,
          ]),
        ),
        4,
      ),
  },
  /** It closes round his arm: fingers one after another, and a lock. */
  weaponTake: {
    takes: 1,
    level: -16.5,
    soft: 0.5,
    make: () =>
      warm(
        all(
          0.46,
          ...[0, 0.05, 0.095, 0.135].map((d, i): [Mono, number, number] => [bone(0.55 - i * 0.05, 1795 + i), 0.8, d]),
          [creak(0.18, t => 60 + 200 * t, 420, hold(0.18, 0.01, 0.02), 1799), 0.8],
          [thump(50, 0.09, 130), 1.9, 0.19],
          [crunch(0.06, 9, 1100, 1800), 1.5, 0.19],
          [iron(0.55, 1801, 0.45), 0.5, 0.19],
        ),
        5,
      ),
  },
  nukeTake: {
    takes: 1,
    level: -14,
    deep: true,
    soft: 0.35,
    make: () =>
      room(
        warm(
          all(
            1,
            ...[0, 0.08, 0.15].map((d, i): [Mono, number, number] => [bone(0.3 - i * 0.03, 1805 + i), 0.9, d]),
            [thump(38, 0.18, 120), 2.2, 0.26],
            [crunch(0.12, 14, 700, 1808), 1.3, 0.26],
            [iron(0.34, 1809, 0.8), 0.45, 0.26],
            [thump(43, 0.11, 30), 1, 0.62],
            [thump(38, 0.13, 30), 0.8, 0.78],
          ),
          4,
        ),
        0.25,
        1.6,
        0.5,
        700,
      ),
  },
  /** Nothing left in there: two dead knocks. */
  dry: {
    takes: 1,
    level: -24,
    soft: 0.5,
    make: () =>
      all(
        0.2,
        [bone(0.36, 1812), 1],
        [thump(64, 0.03, 40), 0.8],
        [bone(0.31, 1813), 0.7, 0.085],
        [thump(58, 0.03, 30), 0.6, 0.085],
      ),
  },
  // ---- The third zone: nothing is there until it is looked at
  /** Scraps from everywhere run together into one crack. The crack comes early: it answers a look. */
  collapse: {
    takes: 3,
    level: -15,
    make: v =>
      warm(
        all(
          0.36,
          [crunch(0.09, 16, 1900, v + 1300, 0.45), 1.1],
          [bone(0.5 + v * 0.05, v + 1303), 1.3, 0.075],
          [crunch(0.04, 8, 1500, v + 1306), 1.7, 0.075],
          [thump(52 + v * 2, 0.07, 150), 1.6, 0.075],
        ),
        5,
      ),
  },
  /** The same thing the other way round: one dull crack that comes apart and is nowhere. */
  smear: {
    takes: 3,
    level: -22,
    make: v =>
      lowpass(
        warm(
          all(
            0.62,
            [crunch(0.05, 6, 900, v + 1310), 1],
            ...[0.05, 0.11, 0.19, 0.29, 0.41].map((d, i): [Mono, number, number] => [
              crunch(0.07, 5, 820 - i * 90, v * 7 + i + 1313),
              0.8 - i * 0.12,
              d,
            ]),
            [lowpass(air(0.55, path([0, 700], [0.55, 220]), 0.6, fall(0.17, 0.02), v + 1335), 1100), 1.5],
          ),
          3,
        ),
        2100,
      ),
  },
  /** Stone takes its place under him. */
  solid: {
    takes: 3,
    level: -18,
    make: v =>
      warm(
        all(
          0.4,
          [grind(0.1, 620 + v * 40, t => pow(t / 0.1, 1.5), v + 1340), 1.2],
          [thump(58 - v * 2, 0.09, 90), 1.7, 0.085],
          [bone(0.27 + v * 0.02, v + 1343), 1.2, 0.085],
          [crunch(0.2, 12, 620, v + 1346), 0.8, 0.095],
        ),
        4,
      ),
  },
  /** Through the wall: the world goes deaf, and comes back with a crack. */
  tunnel: {
    takes: 2,
    level: -15,
    make: v =>
      warm(
        all(
          0.6,
          [thump(40, 0.12, 40), 1.6],
          [lowpass(grind(0.26, 330, hold(0.26, 0.02, 0.05), v + 1350), 700), 2],
          [crunch(0.05, 9, 2300, v + 1352), 1.6, 0.25],
          [blast(0.2, 5200, 700, 0.03, 0.05, v + 1354), 1.2, 0.25],
          [crunch(0.25, 14, 1100, v + 1356), 0.6, 0.27],
        ),
        5,
      ),
  },
  /** No way out: two slabs of bone meet and something drops across them. */
  lock: {
    takes: 1,
    level: -12,
    make: () =>
      room(
        warm(
          all(
            1,
            [thump(44, 0.14, 130), 1.7],
            [bone(0.24, 1360), 1.4],
            [crunch(0.3, 34, 780, 1361), 1.1],
            [thump(37, 0.2, 150), 2, 0.34],
            [bone(0.19, 1362), 1.5, 0.34],
            [grind(0.2, 420, t => t / 0.2, 1363), 1, 0.15],
            [crunch(0.4, 30, 560, 1364), 0.9, 0.36],
          ),
          5,
        ),
        0.22,
        1.4,
        0.7,
        1000,
      ),
  },
  /** It lets go, and the walls crumble back into nothing. */
  clear: {
    takes: 1,
    level: -16,
    make: () =>
      room(
        warm(
          all(
            1.8,
            [bone(0.3, 1370), 1.3],
            [thump(46, 0.12, 80), 1.3],
            [crunch(1.5, 100, 760, 1371), 1.1, 0.06],
            [lowpass(air(1.6, path([0, 620], [1.6, 170]), 0.6, fall(0.45, 0.08), 1372), 1000), 2.2, 0.05],
          ),
          3,
        ),
        0.25,
        1.6,
        0.8,
        900,
      ),
  },
  boneLand: {
    takes: 3,
    level: -15,
    make: v =>
      warm(
        all(
          0.4,
          [thump(50 + v * 2, 0.1, 130), 1.7],
          [bone(0.44 + v * 0.04, v + 1380), 1.2],
          [bone(0.66, v + 1383), 0.7, 0.03],
          [bone(0.53, v + 1386), 0.6, 0.075],
          [crunch(0.28, 20, 1000, v + 1389), 0.8, 0.02],
        ),
        5,
      ),
  },
  /** The Choir comes out of the wall: many small throats wake at different times, then all of them at once. */
  choirWake: {
    takes: 1,
    level: -11,
    deep: true,
    make: () =>
      room(
        warm(
          all(
            2.3,
            ...[0, 0.2, 0.37, 0.51, 0.62, 0.71].map((d, i): [Mono, number, number] => [
              demon(0.3, 60 + ((i * 17) % 40), 1400 + i, 0.08),
              0.5 + i * 0.08,
              d,
            ]),
            [crunch(0.9, 90, 900, 1410, 0.5), 1],
            [thump(36, 0.3, 150), 2.3, 0.9],
            [demon(1.3, 47, 1411, 0.4), 1.7, 0.9],
            [demon(1.3, 62, 1412, 0.4), 1.1, 0.92],
            [crunch(0.8, 80, 760, 1413), 1.1, 0.9],
          ),
          6,
        ),
        0.25,
        1.7,
        0.9,
        1000,
      ),
  },
  /** About to sing: two throats draw breath side by side, one slightly faster, so they beat against each other. */
  choirCall: {
    takes: 2,
    level: -14,
    make: v =>
      warm(
        all(
          1.1,
          ...[0, 1].map((k): [Mono, number, number] => [
            lowpass(
              throat(
                1.08,
                t => (54 + k * 5) * (1 + 0.5 * t),
                [420, 900, 1700],
                t => hold(1.08, 0.04, 0.05)(t) * (0.55 + 0.45 * sin(TAU * (9 + k * 1.5) * t)),
                { rough: 0.8, breath: 1.4, seed: v * 2 + k + 1420, drive: 8 },
              ),
              2000,
            ),
            1,
            k * 0.01,
          ]),
          [crunch(0.06, 9, 1200, v + 1425), 1.1],
          [
            air(
              1.08,
              t => 420 * pow(2, t * 1.3),
              1.2,
              t => 0.3 + 0.7 * t,
              v + 1427,
            ),
            1.3,
          ],
        ),
        5,
      ),
  },
  /** Fire through both openings, a hair apart, and then it burns where it fell. */
  choirFire: {
    takes: 1,
    level: -11,
    deep: true,
    make: () =>
      warm(
        all(
          3.4,
          [blast(0.6, 7000, 260, 0.05, 0.13, 1430), 2],
          [blast(0.6, 6200, 240, 0.05, 0.13, 1431), 1.7, 0.06],
          [thump(42, 0.16, 150), 2, 0],
          [thump(39, 0.16, 120), 1.5, 0.06],
          [crunch(3.2, 190, 950, 1432, 1), 0.75, 0.5],
          [
            lowpass(
              air(
                3.3,
                t => 330 + 60 * sin(t * 9),
                0.5,
                t => 0.55 * hold(3.3, 0.5, 0.35)(t) * (0.75 + 0.25 * sin(t * 23) * sin(t * 7)),
                1433,
              ),
              1500,
            ),
            2.2,
            0.05,
          ],
        ),
        5,
      ),
  },
  /** Its fire goes out: a gasp shut off, and the ground ticking as it cools. */
  choirEnd: {
    takes: 2,
    level: -20,
    make: v =>
      lowpass(
        warm(
          all(
            0.7,
            [lowpass(air(0.45, path([0, 620], [0.45, 210]), 0.7, fall(0.12, 0.01), v + 1470), 1200), 1.8],
            [bone(0.33, v + 1472), 0.7],
            ...[0.12, 0.2, 0.33, 0.47].map((d, i): [Mono, number, number] => [
              crunch(0.05, 4, 1200, v * 5 + i + 1474),
              0.7 - i * 0.12,
              d,
            ]),
          ),
          3,
        ),
        2600,
      ),
  },
  /** The last song breaks off: every throat is cut at a different moment, and the husk of it settles. */
  choirDie: {
    takes: 1,
    level: -10,
    deep: true,
    make: () =>
      room(
        warm(
          all(
            2.9,
            [crunch(0.06, 11, 1700, 1440), 2],
            [thump(38, 0.24, 160), 2.2],
            [blast(0.7, 5200, 180, 0.05, 0.16, 1441), 1.8],
            ...[0.15, 0.42, 0.62, 0.95, 1.4].map((d, i): [Mono, number, number] => [
              demon(0.4, 84 - i * 10, 1442 + i, 0.07),
              1.1 - i * 0.14,
              d,
            ]),
            [crunch(2.4, 200, 720, 1450), 1.4, 0.1],
            [thump(31, 0.4, 110), 1.9, 1.75],
            [bone(0.2, 1451), 0.9, 1.75],
          ),
          6,
        ),
        0.25,
        1.7,
        0.9,
        900,
      ),
  },
  /** The Vigil's clock: one dry knuckle, now and then a little lower. It slows and stops with the clock itself. */
  vigilTick: {
    takes: 4,
    level: -23,
    make: v =>
      warm(
        all(
          0.13,
          [bone([0.62, 0.5, 0.64, 0.48][v], v + 1460), 1.4],
          [thump(92 - (v % 2) * 16, 0.018, 70), 0.8],
          [crunch(0.02, 3, 1700, v + 1464), 0.7],
        ),
        4,
      ),
  },
  // ---- Under the cloth, seen from above. Nothing lives here; there are waves, and what they leave standing. So: deep beating tones for what is still a wave, bone and strained glass for what has become a body.
  /** A shot finds something while it is still a dent: the field splits. */
  tear: {
    takes: 3,
    level: -22,
    soft: 0.5,
    make: v =>
      highpass(
        warm(
          all(
            0.26,
            [grind(0.2, 760 + v * 90, t => min(1, t / 0.008) * exp(-t / 0.055), v + 2000), 2],
            [crunch(0.17, 16, 1250 + v * 120, v + 2003, 0.9), 1.1],
            [thump(88 + v * 5, 0.03, 60), 0.6],
          ),
          4,
        ),
        70,
      ),
  },
  /** 0.36 s. It draws its bones together. */
  coil: {
    takes: 3,
    level: -25,
    soft: 0.5,
    make: v =>
      highpass(
        creak(
          0.3,
          t => 60 + 420 * t,
          620 + v * 70,
          t => hold(0.3, 0.02, 0.03)(t) * (0.35 + 2.2 * t),
          v + 2006,
        ),
        90,
      ),
  },
  /** Out of the field and at him: a slap of air with a tooth in it. */
  leap: {
    takes: 3,
    level: -22.5,
    soft: 0.45,
    make: v =>
      highpass(
        warm(
          all(
            0.26,
            [bone(0.72 + v * 0.08, v + 2010), 0.9],
            [air(0.24, path([0, 420], [0.1, 1050 + v * 90], [0.24, 480]), 0.8, swell(0.24, 1.3), v + 2013), 2.4],
          ),
          3,
        ),
        80,
      ),
  },
  /** The small ones, a hundred times: a knuckle crushed, and a breath of the wave it goes back to. Nothing low in it. */
  gnawDie: {
    takes: 5,
    level: -17,
    soft: 0.45,
    make: v =>
      highpass(
        warm(
          all(
            0.34,
            [crunch(0.13, 18, 980 + ((v * 2) % 5) * 110, v + 2016, 1.5), 1.4],
            [bone(0.5 + ((v * 3) % 5) * 0.06, v + 2022), 0.9],
            [thump(86 + ((v * 2) % 5) * 7, 0.035, 90), 0.8],
            [lowpass(air(0.3, path([0, 800], [0.3, 260]), 0.7, fall(0.07, 0.03), v + 2028), 1100), 1.4, 0.02],
          ),
          4,
        ),
        76,
      ),
  },
  /** A great many of them under the floor at once, coming closer: a deep wave with knuckles in it. */
  flood: {
    takes: 2,
    level: -18,
    soft: 0.5,
    make: v =>
      lowpass(
        all(
          1.9,
          [hum(1.8, [72, 76.5, 109 + v * 4], swell(1.8, 1.2)), 1.5],
          [crunch(1.7, 150, 900 + v * 90, v + 2034, 0.75), 0.9, 0.05],
          [lowpass(air(1.8, path([0, 240], [1.2, 560], [1.8, 300]), 0.6, swell(1.8, 1.4), v + 2036), 1000), 1.6],
        ),
        2300,
      ),
  },
  /** The big one, still a wave: it heaves past under his feet, twice. */
  ramUnder: {
    takes: 2,
    level: -17,
    soft: 0.5,
    make: v =>
      lowpass(
        warm(
          all(
            1.5,
            [hum(1.45, [62, 65.5, 93 + v * 3], t => pow(abs(sin((PI * t) / 0.72)), 1.5) * (0.55 + 0.45 * t)), 1.7],
            [grind(1.45, 300, t => pow(abs(sin((PI * t) / 0.72)), 2) * (0.4 + 0.5 * t), v + 2040), 1.5],
          ),
          3,
        ),
        1500,
      ),
  },
  /** 0.8 s. Shoulders come through the floor, one and then the other. */
  ramWake: {
    takes: 2,
    level: -16,
    soft: 0.45,
    make: v =>
      room(
        warm(
          all(
            0.95,
            [grind(0.75, 420, t => hold(0.75, 0.1, 0.08)(t) * (0.4 + t), v + 2044), 1.5],
            ...[0.16, 0.47].flatMap((d, i): [Mono, number, number][] => [
              [bone(0.26 - i * 0.03, v * 2 + i + 2046), 1.2, d],
              [thump(66 - i * 6, 0.08, 80), 1.3, d],
            ]),
            [demon(0.6, 54 + v * 4, v + 2050, 0.2), 0.8, 0.3],
          ),
          4,
        ),
        0.18,
        1.1,
        0.3,
        1200,
      ),
  },
  /** 0.75 s. It lowers its head: a hoof rakes back twice, and then it holds its breath. */
  ramDraw: {
    takes: 2,
    level: -17,
    soft: 0.45,
    make: v =>
      warm(
        all(
          0.68,
          ...[0, 0.3].flatMap((d, i): [Mono, number, number][] => [
            [grind(0.24, 820 - i * 190 + v * 60, t => min(1, t / 0.02) * exp(-t / 0.1), v * 2 + i + 2054), 2, d],
            [thump(72 - i * 5, 0.04, 70), 0.9, d],
          ]),
          [
            throat(
              0.6,
              t => 52 + 30 * t,
              [320, 700, 1500],
              t => hold(0.6, 0.1, 0.05)(t) * t,
              { rough: 0.9, breath: 1.6, seed: v + 2060, drive: 8 },
            ),
            0.9,
          ],
        ),
        4,
      ),
  },
  /** One second of it, straight ahead: hooves too close together to count. */
  ramCharge: {
    takes: 2,
    level: -17,
    soft: 0.45,
    make: v =>
      lowpass(
        warm(
          all(
            1.05,
            ...Array.from({ length: 12 }, (_, i): [Mono, number, number] => [
              thump(74 + (i % 3) * 7, 0.035, 90),
              1 - i * 0.05,
              i * 0.082,
            ]),
            ...Array.from({ length: 12 }, (_, i): [Mono, number, number] => [
              crunch(0.06, 6, 820 + (i % 4) * 90, v * 12 + i + 2064),
              0.8 - i * 0.04,
              i * 0.082,
            ]),
            [grind(1, 480, t => min(1, t / 0.06) * exp(-t / 0.6), v + 2090), 1.4],
          ),
          4,
        ),
        2400,
      ),
  },
  /** It runs into a hole in the field and breaks on the rim. */
  ramCrash: {
    takes: 1,
    level: -14.5,
    soft: 0.45,
    make: () =>
      room(
        warm(
          all(
            1,
            [thump(52, 0.14, 140), 1.8],
            [bone(0.22, 2094), 1.5],
            [bone(0.31, 2095), 1, 0.06],
            [crunch(0.7, 90, 820, 2096), 1.5],
            [blast(0.3, 3000, 260, 0.03, 0.07, 2097), 1],
          ),
          5,
        ),
        0.2,
        1.2,
        0.4,
        1100,
      ),
  },
  ramDie: {
    takes: 1,
    level: -14.5,
    soft: 0.45,
    make: () =>
      room(
        warm(
          all(
            1.7,
            [bone(0.2, 2100), 1.4],
            [thump(50, 0.18, 120), 1.9],
            [crunch(0.8, 120, 780, 2101), 1.5],
            [demon(1, 46, 2102, 0.3), 1],
            [hum(1.4, [66, 70, 99], t => min(1, t / 0.2) * exp(-t / 0.4)), 1.4, 0.15],
          ),
          4,
        ),
        0.2,
        1.4,
        0.5,
        1000,
      ),
  },
  /** 0.7 s. Long thin legs unfold, joint after joint, each one higher up. */
  stiltWake: {
    takes: 2,
    level: -20,
    soft: 0.5,
    make: v =>
      warm(
        all(
          0.75,
          ...[0, 0.15, 0.28, 0.39, 0.48].map((d, i): [Mono, number, number] => [
            bone(0.5 + i * 0.13 + v * 0.03, v * 5 + i + 2106),
            1 - i * 0.1,
            d,
          ]),
          [creak(0.55, t => 60 + 130 * t, 900, hold(0.55, 0.05, 0.05), v + 2118), 0.5],
        ),
        3,
      ),
  },
  /** 0.6 s. Glass bent until it is about to go. It stops dead before the shot. */
  stiltDraw: {
    takes: 2,
    level: -20.5,
    soft: 0.5,
    make: v =>
      lowpass(
        creak(
          0.56,
          t => 45 + 520 * t * t,
          1300 + v * 120,
          t => hold(0.56, 0.02, 0.01)(t) * (0.35 + 1.2 * t),
          v + 2122,
        ),
        2600,
      ),
  },
  /** And it goes: a pane breaks, and the pieces are on their way. */
  stiltSpit: {
    takes: 3,
    level: -19,
    soft: 0.5,
    make: v =>
      highpass(
        lowpass(
          warm(
            all(
              0.3,
              [crunch(0.05, 9, 1800 + v * 150, v + 2126), 2.4],
              [bone(0.7 + v * 0.06, v + 2139), 1.3],
              [thump(84 + v * 5, 0.04, 110), 0.45],
              [blast(0.2, 2600, 420, 0.025, 0.04, v + 2129), 1.4],
              ...[0.05, 0.085, 0.13].map((d, i): [Mono, number, number] => [
                crunch(0.03, 3, 1700, v * 3 + i + 2132),
                0.5 - i * 0.1,
                d,
              ]),
            ),
            5,
          ),
          3400,
        ),
        66,
      ),
  },
  /** A shot is lost: on the rim of a hole, or on the spider when it has closed itself. A dull knock with nothing behind it. */
  stone: {
    takes: 3,
    level: -25,
    soft: 0.4,
    make: v =>
      highpass(
        lowpass(
          warm(
            all(
              0.18,
              [thump(96 - v * 6, 0.03, 60), 1],
              [bone(0.46 + v * 0.05, v + 2142), 1],
              [crunch(0.05, 5, 800, v + 2145), 0.6],
            ),
            3,
          ),
          1800,
        ),
        70,
      ),
  },
  /** A ridge comes from outside the picture: it swells for two seconds, goes by, and the field slaps flat behind it. Its edge is glass under load. It hurts, so it stands out. */
  crest: {
    takes: 1,
    level: -15,
    soft: 0.6,
    make: () => {
      const go = (t: number) =>
        t < 2.27 ? 0.05 * min(1, t / 0.02) + 0.95 * pow(t / 2.27, 2.2) : exp(-(t - 2.27) / 0.2);
      return lowpass(
        warm(
          all(
            3,
            [air(2.95, t => 260 + 620 * go(t), 0.5, go, 2146), 2.6],
            [grind(2.95, 380, go, 2147), 1.7],
            [hum(2.95, [68, 72.5, 102], go), 1.3],
            [
              creak(
                2.4,
                t => 30 + 300 * pow(t / 2.4, 3),
                1250,
                t => go(t) * 1.2,
                2149,
              ),
              1,
            ],
            [thump(64, 0.09, 80), 1.1, 2.3],
            [crunch(0.4, 34, 900, 2148), 0.8, 2.3],
          ),
          3,
        ),
        2800,
      );
    },
  },
  /** Everything that waved lies down at once, and it is far too quiet. */
  hushed: {
    takes: 1,
    level: -18,
    soft: 0.4,
    make: () =>
      room(
        lowpass(
          all(
            2,
            [hum(1.9, [92, 97, 138], t => min(1, t / 0.05) * exp(-t / 0.5), -0.16), 1.6],
            [crunch(1, 60, 760, 2152, 2.2), 0.9],
            [air(1.8, path([0, 700], [1.8, 160]), 0.6, t => min(1, t / 0.04) * exp(-t / 0.42), 2153), 1.8],
          ),
          1500,
        ),
        0.3,
        2,
        0.6,
        800,
      ),
  },
  /** His dash goes through a pack: they lose their hold on being something, and ring like cracked panes. Louder the more there are. */
  rush: {
    takes: 3,
    level: -19,
    soft: 0.5,
    make: v =>
      highpass(
        warm(
          all(
            0.42,
            [air(0.34, path([0, 1300], [0.34, 420]), 0.7, fall(0.08, 0.01), v + 2156), 2],
            ...[0, 0.035, 0.08, 0.14, 0.21].map((d, i): [Mono, number, number] => [
              crunch(0.045, 6, 1750 - i * 170, v * 5 + i + 2160),
              1.2 - i * 0.17,
              d,
            ]),
            [thump(78, 0.05, 80), 0.8],
          ),
          4,
        ),
        70,
      ),
  },
  /** 1.1 s. A cage of ribs pushes up out of nothing, and an eye turns over inside it. */
  knotWake: {
    takes: 2,
    level: -16.5,
    soft: 0.45,
    make: v =>
      room(
        warm(
          all(
            1.2,
            [hum(1.1, [74, 78.5, 117 + v * 4], t => pow(min(1, t / 0.95), 1.5) * clamp((1.1 - t) * 9, 0, 1)), 1.5],
            ...[0.1, 0.27, 0.42, 0.55, 0.66, 0.75].map((d, i): [Mono, number, number] => [
              bone(0.3 + i * 0.045, v * 6 + i + 2178),
              0.7 + i * 0.08,
              d,
            ]),
            [flesh(0.28, 430, 0.08, v + 2192), 1.5, 0.88],
            [thump(58, 0.08, 70), 1.1, 0.88],
          ),
          4,
        ),
        0.2,
        1.3,
        0.4,
        1100,
      ),
  },
  /** The cage gives way, and what it held back runs outwards as a ridge. */
  knotDie: {
    takes: 1,
    level: -13.5,
    soft: 0.45,
    make: () =>
      room(
        warm(
          all(
            2.2,
            [thump(48, 0.2, 140), 2],
            [crunch(0.06, 11, 1700, 2196), 1.6],
            ...[0.03, 0.09, 0.17, 0.28].map((d, i): [Mono, number, number] => [
              bone(0.22 + i * 0.05, 2197 + i),
              1.3 - i * 0.2,
              d,
            ]),
            [flesh(0.5, 380, 0.12, 2202), 1.6, 0.02],
            [crunch(0.9, 110, 860, 2203), 1.2],
            [
              air(
                1.9,
                path([0, 260], [0.35, 760], [1.9, 200]),
                0.6,
                t => min(1, t / 0.25) * exp(-max(0, t - 0.25) / 0.4),
                2204,
              ),
              2.4,
              0.1,
            ],
          ),
          4,
        ),
        0.22,
        1.5,
        0.5,
        1100,
      ),
  },
  /** One more of them squeezed out between the ribs. */
  pour: {
    takes: 3,
    level: -25,
    soft: 0.45,
    make: v =>
      highpass(
        warm(
          all(0.26, [flesh(0.2, 620 + v * 70, 0.045, v + 2208), 1.4], [bone(0.68 + v * 0.07, v + 2211), 0.6, 0.05]),
          3,
        ),
        76,
      ),
  },
  /** A part is over: the field comes to rest, one slow wave after the other. */
  stilled: {
    takes: 1,
    level: -20,
    soft: 0.4,
    make: () =>
      room(
        lowpass(
          all(
            2.3,
            ...[0, 0.62, 1.3].flatMap((d, i): [Mono, number, number][] => [
              [hum(0.95, [88 - i * 6, 92 - i * 6, 132 - i * 9], swell(0.95, 1.4)), 1.3 - i * 0.3, d],
              [air(0.9, 420 - i * 80, 0.7, swell(0.9, 1.5), 2216 + i), 1.1 - i * 0.25, d],
            ]),
            [bone(0.33, 2220), 0.7],
          ),
          1300,
        ),
        0.3,
        1.8,
        0.5,
        800,
      ),
  },
  // ---- The spider at the end of it. Its legs are bone, its voice is strained glass, and time is heard: what it takes back is the same blow, played backwards.
  /** Two deep waves begin to add up where it will stand. */
  spiderCome: {
    takes: 1,
    level: -17,
    soft: 0.45,
    make: () =>
      lowpass(
        all(
          2.1,
          [hum(2.05, [64, 68, 71.5, 103], t => pow(min(1, t / 1.9), 1.6) * clamp((2.05 - t) * 8, 0, 1)), 1.9],
          [
            creak(
              1.9,
              t => 9 + 30 * t,
              700,
              t => pow(t / 1.9, 2),
              2230,
            ),
            0.9,
            0.1,
          ],
          [air(2, path([0, 200], [2, 620]), 0.7, t => pow(t / 2, 2) * clamp((2 - t) * 10, 0, 1), 2231), 1.5],
        ),
        1700,
      ),
  },
  /** Eight legs come down around him, and then it opens its mouth. */
  spiderWake: {
    takes: 1,
    level: -13.5,
    soft: 0.4,
    make: () =>
      room(
        warm(
          all(
            2.3,
            ...[0, 0.05, 0.13, 0.18, 0.27, 0.31, 0.38, 0.44].flatMap((d, i): [Mono, number, number][] => [
              [bone(0.32 + ((i * 3) % 8) * 0.04, 2234 + i), 1, d],
              [thump(66 + (i % 3) * 6, 0.05, 90), 0.8, d],
            ]),
            ...[0, 1, 2].map((k): [Mono, number, number] => [
              lowpass(
                throat(
                  1.3,
                  t => (71 + k * 13) * (1 + 0.35 * sin(t * (29 + k * 5))) * exp(-t * 0.25),
                  [560, 1050, 1900],
                  t => hold(1.3, 0.06, 0.5)(t) * (0.5 + 0.5 * abs(sin(t * 47))),
                  { rough: 0.9, breath: 1.3, seed: 2244 + k, drive: 9 },
                ),
                2100,
              ),
              0.9,
              0.55,
            ]),
            [creak(1.3, t => 320 - 150 * t, 1250, hold(1.3, 0.08, 0.5), 2248), 0.9, 0.55],
          ),
          4,
        ),
        0.25,
        1.6,
        0.6,
        1200,
      ),
  },
  /** 0.4 to 0.5 s. It sinks between its knees and lays one blade along the other. */
  spiderDraw: {
    takes: 3,
    level: -19,
    soft: 0.5,
    make: v =>
      warm(
        all(
          0.4,
          [grind(0.37, 1150 + v * 100, t => pow(t / 0.37, 1.3) * clamp((0.37 - t) * 50, 0, 1), v + 2252), 1.9],
          [creak(0.36, t => 190 - 220 * t, 520, hold(0.36, 0.01, 0.04), v + 2255), 1],
          [thump(74, 0.04, 40), 0.7],
        ),
        4,
      ),
  },
  /** Both blades go through where he was going. Four takes, each a step higher: when its futures have run ahead, the n-th dart sounds like the n-th future. */
  spiderDart: {
    takes: 10,
    level: -16.5,
    soft: 0.45,
    make: v => {
      const f = STEP[v];
      return highpass(
        warm(
          all(
            0.46,
            [
              air(
                0.36,
                path([0, 480 * f], [0.07, 1150 * f], [0.36, 330 * f]),
                1.1,
                t => min(1, t / 0.02) * exp(-t / 0.11),
                v + 2260,
              ),
              3,
            ],
            [crunch(0.05, 9, 1100 * f, v + 2263), 1.3],
            [bone(0.42 * f, v + 2266), 1.4, 0.03],
            ...[0.09, 0.14, 0.19, 0.24].map((d, i): [Mono, number, number] => [
              bone(0.42 * f, v * 4 + i + 2270),
              0.7 - i * 0.1,
              d,
            ]),
            [thump(70, 0.05, 110), 0.9],
          ),
          4,
        ),
        62,
      );
    },
  },
  /** A leg goes up. One dry joint, and then nothing until it lands. */
  spiderLift: {
    takes: 3,
    level: -22,
    soft: 0.5,
    make: v =>
      highpass(
        warm(
          all(
            0.26,
            [bone(0.84 + v * 0.07, v + 2284), 1],
            [creak(0.22, t => 130 + 420 * t, 820, hold(0.22, 0.02, 0.04), v + 2287), 0.9, 0.02],
          ),
          3,
        ),
        90,
      ),
  },
  /** And comes down: through the field, and it stays split. */
  spiderStab: { takes: 4, level: -15.5, soft: 0.45, make: v => stab(v) },
  /** 0.45 s. It lets go of its shape and goes under. */
  spiderSink: {
    takes: 2,
    level: -17.5,
    soft: 0.4,
    make: v =>
      lowpass(
        warm(
          all(
            0.66,
            ...[0, 0.06, 0.13, 0.19].map((d, i): [Mono, number, number] => [
              bone(0.56 - i * 0.07, v * 4 + i + 2296),
              0.8,
              d,
            ]),
            [
              air(
                0.6,
                path([0, 1100], [0.45, 210]),
                0.7,
                t => min(1, t / 0.05) * clamp((0.58 - t) * 6, 0, 1),
                v + 2306,
              ),
              2.4,
            ],
            [hum(0.62, [104, 109, 156], t => min(1, t / 0.2) * clamp((0.62 - t) * 5, 0, 1), -0.55), 1.2],
          ),
          3,
        ),
        1900,
      ),
  },
  /** 1.25 s. A ripple runs to him. It beats faster and faster, and the place where it stands still is where it comes up. */
  spiderSwim: {
    takes: 1,
    level: -17,
    soft: 0.45,
    make: () => {
      const beat = (t: number) =>
        pow(abs(sin(PI * (3.2 * t + 3.4 * t * t))), 1.4) * (0.45 + 0.5 * t) * clamp((1.25 - t) * 20, 0, 1);
      return lowpass(
        warm(
          all(
            1.28,
            [hum(1.26, [70, 73.5, 105], beat), 1.9],
            [grind(1.26, 430, beat, 2310), 1.3],
            [crunch(1.2, 70, 1000, 2311, 0.55), 0.6],
          ),
          3,
        ),
        1700,
      );
    },
  },
  /** It stands where the ripple stood: eight legs out of the floor at once. */
  spiderRise: {
    takes: 2,
    level: -14.5,
    soft: 0.45,
    make: v =>
      room(
        warm(
          all(
            0.85,
            [thump(56, 0.13, 150), 1.9],
            [crunch(0.06, 11, 1700, v + 2314), 1.7],
            [grind(0.3, 700, t => exp(-t / 0.08), v + 2316), 1.8],
            ...[0.03, 0.06, 0.1, 0.15].map((d, i): [Mono, number, number] => [
              bone(0.36 + i * 0.07, v * 4 + i + 2318),
              1,
              d,
            ]),
            [crunch(0.6, 60, 900, v + 2328), 1],
          ),
          5,
        ),
        0.16,
        1,
        0.3,
        1200,
      ),
  },
  /** It lands, and the fold it has made runs away from it. */
  spiderLand: { takes: 2, level: -15.5, soft: 0.45, make: v => fold(v) },
  /** 0.4 s of held breath, and then the fold comes home: its landing, played backwards, with the blow at the end. */
  spiderTurn: {
    takes: 2,
    level: -16,
    soft: 0.45,
    make: v => {
      const b = reverse(fold(v)),
        n = floor(1.2 * SR),
        o = b.slice(max(0, b.length - n));
      for (let i = 0; i < o.length; i++) o[i] *= pow(min(1, i / (0.7 * SR)), 1.3);
      return o;
    },
  },
  /** 0.4 s. A hole remembers the leg that made it: the stab, backwards. */
  spiderStir: {
    takes: 2,
    level: -20,
    soft: 0.45,
    make: v => {
      const b = reverse(stab(v)),
        o = b.slice(max(0, b.length - floor(0.4 * SR)));
      for (let i = 0; i < o.length; i++) o[i] *= min(1, i / (0.12 * SR));
      return highpass(o, 74);
    },
  },
  /** And strikes again, from below. */
  spiderSpike: {
    takes: 3,
    level: -17.5,
    soft: 0.45,
    make: v =>
      highpass(
        warm(
          all(
            0.32,
            [crunch(0.045, 9, 1900 + v * 130, v + 2340), 1.7],
            [bone(0.72 + v * 0.06, v + 2343), 1.2],
            [thump(82, 0.045, 120), 1],
            [grind(0.2, 1000, fall(0.045), v + 2346), 1.2, 0.01],
          ),
          5,
        ),
        68,
      ),
  },
  /** 0.41 s. It crouches, and its plates fold over it one after another. */
  spiderRear: {
    takes: 1,
    level: -18,
    soft: 0.45,
    make: () =>
      warm(
        all(
          0.46,
          ...[0, 0.1, 0.19, 0.27, 0.34].flatMap((d, i): [Mono, number, number][] => [
            [iron(0.95 - i * 0.08, 2350 + i, 0.3), 0.45 + i * 0.07, d],
            [bone(0.46 - i * 0.03, 2358 + i), 0.8, d],
          ]),
          [
            throat(
              0.44,
              t => 50 + 60 * t,
              [420, 850, 1700],
              t => hold(0.44, 0.08, 0.05)(t) * (0.3 + t),
              { rough: 0.9, breath: 1.2, seed: 2366, drive: 8 },
            ),
            0.6,
          ],
        ),
        4,
      ),
  },
  /** The last plate. Dull and final: from here on nothing gets in. */
  spiderShut: {
    takes: 1,
    level: -15.5,
    soft: 0.3,
    make: () =>
      room(
        lowpass(
          warm(
            all(
              0.7,
              [thump(58, 0.1, 110), 1],
              [iron(0.5, 2368, 0.5), 1.7],
              [bone(0.24, 2369), 2.2],
              [crunch(0.2, 16, 600, 2370), 0.7],
            ),
            4,
          ),
          1300,
        ),
        0.2,
        0.9,
        0.3,
        800,
      ),
  },
  /** Two heels at a time, every 0.74 s, never quite together. Each leaves a wave behind. */
  spiderStomp: {
    takes: 7,
    level: -18,
    soft: 0.42,
    make: (v, r) => {
      const legs = [
        [0, 1],
        [0, 0.055],
        [0, 0.1, 0.02],
        [0, 0.04, 0.13],
        [0, 0.085],
        [0, 0.03, 0.07],
        [0, 0.12],
      ][v].map((a, i) => (v === 0 && i ? 0.02 : a));
      return highpass(
        warm(
          all(
            0.3,
            ...legs.flatMap((a, i): [Mono, number, number][] => {
              const g = (i ? 0.55 : 1) * (0.8 + r() * 0.4),
                f = 0.3 + r() * 0.14;
              return [
                [thump(66 + r() * 16, 0.032, 110), 0.75 * g, a],
                [bone(f, v * 3 + i + 2371), 2.2 * g, a],
                [crunch(0.06, 9, 950 + r() * 500, v * 3 + i + 3200), 2 * g, a],
              ];
            }),
          ),
          4,
        ),
        66,
      );
    },
  },
  /** Two waves meet and stand up: a pane pressed from both sides. It hurts, so it is thin and clear above the heels. */
  spiderCross: {
    takes: 4,
    level: -21,
    soft: 0.7,
    make: v =>
      highpass(
        lowpass(
          warm(
            all(
              0.4,
              [
                creak(
                  0.34,
                  t => 120 + 380 * t,
                  1350 + v * 90,
                  t => min(1, t / 0.04) * clamp((0.34 - t) * 9, 0, 1),
                  v + 2384,
                ),
                1.6,
              ],
              [crunch(0.05, 6, 1800, v + 2388), 1],
              [hum(0.36, [138 + v * 5, 146 + v * 5], swell(0.36, 1.1)), 0.9],
            ),
            3,
          ),
          3000,
        ),
        110,
      ),
  },
  /** Nobody broke it. It lets the plates go by itself and breathes out. */
  spiderOpen: {
    takes: 1,
    level: -19,
    soft: 0.4,
    make: () =>
      warm(
        all(
          0.8,
          ...[0, 0.09, 0.17, 0.26].map((d, i): [Mono, number, number] => [
            bone(0.34 + i * 0.05, 2394 + i),
            0.9 - i * 0.12,
            d,
          ]),
          [
            lowpass(
              air(0.7, path([0, 620], [0.7, 240]), 0.7, t => min(1, t / 0.06) * exp(-t / 0.2), 2398),
              1400,
            ),
            2.2,
            0.08,
          ],
        ),
        3,
      ),
  },
  /** Its young are dead and it hung by them: the plates are torn off, and it lies open. */
  spiderTorn: {
    takes: 1,
    level: -13.5,
    soft: 0.4,
    make: () =>
      room(
        warm(
          all(
            2,
            [crunch(0.06, 12, 1700, 2400), 1.8],
            [thump(50, 0.18, 150), 1.9],
            ...[0, 0.09, 0.2, 0.34].map((d, i): [Mono, number, number] => [
              iron(0.62 - i * 0.05, 2401 + i, 0.6),
              0.6 - i * 0.08,
              d,
            ]),
            [flesh(0.7, 420, 0.18, 2406), 1.7, 0.05],
            [
              lowpass(
                throat(
                  1.5,
                  t => 92 * exp(-t * 0.7),
                  [520, 980, 1800],
                  t => hold(1.5, 0.04, 0.9)(t) * (0.45 + 0.55 * abs(sin(t * 38))),
                  { rough: 0.95, breath: 1.4, seed: 2407, drive: 9 },
                ),
                1900,
              ),
              1.1,
              0.18,
            ],
            [crunch(0.9, 80, 820, 2408), 1, 0.05],
          ),
          4,
        ),
        0.22,
        1.4,
        0.5,
        1100,
      ),
  },
  /** 0.36 s. Where it is going to have been: its dart, heard through a wall and from the wrong end. It can't hurt. */
  // Two futures at once: one tears in two, backwards and far down, so it is never taken for a step of the row. Then both bodies cross.
  spiderTwin: {
    takes: 2,
    level: -19,
    soft: 0.4,
    make: v =>
      highpass(
        lowpass(
          reverse(
            all(
              0.36,
              ...[0.02, 0.075].map((t, i): [Mono, number, number] => [
                bone(0.25 - i * 0.05 + v * 0.01, v * 2 + i + 2910),
                2,
                t,
              ]),
              [grind(0.33, 240 + v * 20, t => min(1, t / 0.02) * exp(-t / 0.11), v + 2914), 1.8],
              [crunch(0.1, 12, 800, v + 2916), 1.4],
            ),
          ),
          1900,
        ),
        70,
      ),
  },
  spiderBoth: {
    takes: 3,
    level: -16,
    soft: 0.45,
    make: v =>
      highpass(
        warm(
          all(
            0.5,
            ...[0, 0.07].flatMap((t, i): [Mono, number, number][] => [
              [crunch(0.06, 12, 1150 - i * 250, v * 2 + i + 2920), 1.9, t],
              [bone(0.31 - i * 0.07 + v * 0.015, v * 2 + i + 2930), 1.9, t],
              [thump(68 - i * 10, 0.055, 130), 0.8, t],
            ]),
            [grind(0.4, 340 + v * 30, t => min(1, t / 0.03) * exp(-t / 0.11), v + 2938), 1.8, 0.02],
          ),
          4,
        ),
        60,
      ),
  },
  spiderPant: {
    takes: 1,
    level: -17.5,
    soft: 0.4,
    make: () => {
      const at = [0.02, 0.56, 1.16, 1.86];
      return warm(
        all(
          2.6,
          ...at.flatMap((t, i): [Mono, number, number][] => [
            [
              lowpass(
                throat(0.34, x => (66 - i * 5) * (1 - x * 0.5), [430, 820, 1650], swell(0.34, 1.1), {
                  rough: 0.9,
                  breath: 1.7,
                  seed: 2940 + i,
                  drive: 7,
                }),
                1700,
              ),
              1.2,
              t,
            ],
            [
              lowpass(
                air(
                  0.2,
                  path([0, 380], [0.2, 900]),
                  0.7,
                  t => pow(t / 0.17, 1.4) * clamp((0.195 - t) * 50, 0, 1),
                  2944 + i,
                ),
                1500,
              ),
              1.2,
              t + 0.36,
            ],
            [crunch(0.24, 16, 640, 2947 + i), 0.9, t + 0.03],
            [bone(0.25 + i * 0.03, 2950 + i), 0.7, t + 0.3],
          ]),
        ),
        3.5,
      );
    },
  },
  spiderFuture: {
    takes: 10,
    level: -21.5,
    soft: 0.35,
    make: v => {
      const f = STEP[v];
      return highpass(
        lowpass(
          reverse(
            all(
              0.38,
              [
                air(0.34, path([0, 1150 * f], [0.34, 330 * f]), 1.1, t => min(1, t / 0.03) * exp(-t / 0.12), v + 2412),
                2.4,
              ],
              [bone(0.42 * f, v + 2415), 1.5, 0.02],
              [bone(0.42 * f, v + 2419), 0.9, 0.11],
            ),
          ),
          800 + 500 * f,
        ),
        90,
      );
    },
  },
  /** 1.12 s until the blow. It falls, and everything it has done is dragged back into it, quicker and quicker. Then a gap. */
  spiderFall: {
    takes: 1,
    level: -15.5,
    soft: 0.4,
    make: () => {
      const o = all(
        1.06,
        ...[0.96, 0.84, 0.7, 0.53, 0.33, 0.1].flatMap((end, i): [Mono, number, number][] => {
          const b = reverse(stab(i % 4)).slice(-floor(0.1 * SR + i * 900));
          return [[b, 1 - i * 0.13, max(0, end - b.length / SR)]];
        }),
        [reverse(crunch(0.95, 130, 900, 2420, 2)), 1.1],
        [hum(0.98, [66, 70, 99], t => pow(t / 0.98, 2) * clamp((0.98 - t) * 30, 0, 1), 0.3), 1.5],
        [thump(54, 0.12, 120), 1.4],
      );
      return lowpass(warm(o, 3), 2200);
    },
  },
  /** It blows out of its own skin and stands there as something else. */
  spiderForm: {
    takes: 1,
    level: -12,
    deep: true,
    soft: 0.4,
    make: () =>
      room(
        warm(
          all(
            3,
            [thump(43, 0.28, 150), 2.3],
            [crunch(0.07, 14, 1700, 2424), 1.8],
            [blast(0.9, 3200, 160, 0.07, 0.18, 2425), 1.9],
            [crunch(1.6, 190, 820, 2426), 1.5],
            [hum(2.2, [55, 58.5, 82.5], t => min(1, t / 0.1) * exp(-t / 0.55)), 1.6, 0.05],
            ...[0.5, 0.62, 0.71, 0.83, 0.92, 1.04, 1.1, 1.22].map((d, i): [Mono, number, number] => [
              bone(0.28 + ((i * 3) % 8) * 0.04, 2427 + i),
              0.9,
              d,
            ]),
            ...[0, 1].map((k): [Mono, number, number] => [
              lowpass(
                throat(
                  1.4,
                  t => (58 + k * 15) * (1 + 0.3 * sin(t * (23 + k * 6))) * exp(-t * 0.3),
                  [480, 940, 1800],
                  t => hold(1.4, 0.08, 0.7)(t) * (0.5 + 0.5 * abs(sin(t * 41))),
                  { rough: 0.95, breath: 1.3, seed: 2437 + k, drive: 9 },
                ),
                1900,
              ),
              1.1,
              1.05,
            ]),
          ),
          4,
        ),
        0.28,
        1.8,
        0.8,
        1000,
      ),
  },
  /** 0.5 s. Where two of its waves cross, something small gets legs. */
  youngRise: {
    takes: 3,
    level: -21.5,
    soft: 0.5,
    make: v =>
      highpass(
        warm(
          all(
            0.46,
            [hum(0.3, [126 + v * 9, 133 + v * 9], swell(0.3, 1.3)), 0.9],
            ...[0.16, 0.2, 0.235, 0.265, 0.3].map((d, i): [Mono, number, number] => [
              bone(0.95 + ((i + v) % 3) * 0.13, v * 5 + i + 2446),
              0.7,
              d,
            ]),
          ),
          3,
        ),
        90,
      ),
  },
  youngCoil: {
    takes: 2,
    level: -25,
    soft: 0.5,
    make: v =>
      highpass(
        warm(
          all(
            0.32,
            ...[0, 0.05, 0.095, 0.135, 0.17, 0.2, 0.23].map((d, i): [Mono, number, number] => [
              crunch(0.02, 3, 1500 + (i % 2) * 250, v * 7 + i + 2462),
              0.5 + i * 0.08,
              d,
            ]),
          ),
          3,
        ),
        120,
      ),
  },
  youngLeap: {
    takes: 2,
    level: -22.5,
    soft: 0.5,
    make: v =>
      highpass(
        warm(
          all(
            0.24,
            [creak(0.16, t => 420 - 900 * t, 1250 + v * 100, fall(0.07, 0.01), v + 2478), 1.3],
            [air(0.22, path([0, 700], [0.08, 1400], [0.22, 700]), 0.8, swell(0.2, 1.2), v + 2480), 1.8],
          ),
          3,
        ),
        120,
      ),
  },
  /** It got him: two needles. */
  youngBite: {
    takes: 2,
    level: -19,
    soft: 0.5,
    make: v =>
      highpass(
        warm(
          all(
            0.24,
            [crunch(0.03, 6, 1800, v + 2494), 1.5],
            [crunch(0.03, 6, 1550, v + 2496), 1.3, 0.05],
            [flesh(0.18, 560, 0.04, v + 2498), 1.2, 0.05],
          ),
          4,
        ),
        80,
      ),
  },
  /** A small hard shell under a heel. */
  youngDie: {
    takes: 4,
    level: -19.5,
    soft: 0.45,
    make: v =>
      highpass(
        warm(
          all(
            0.3,
            [crunch(0.05, 9, 1700 + v * 100, v + 2484), 1.5],
            [bone(0.86 + v * 0.06, v + 2488), 0.9],
            [flesh(0.18, 760, 0.035, v + 2492), 1.1, 0.02],
            [thump(92, 0.03, 90), 0.7],
          ),
          4,
        ),
        78,
      ),
  },
  /** The last shot. It stands quite still, and a crack runs through it. */
  spiderDie: {
    takes: 1,
    level: -14,
    soft: 0.4,
    make: () =>
      room(
        warm(
          all(
            1,
            [crunch(0.07, 16, 1500, 2500), 3],
            [thump(50, 0.14, 160), 0.9],
            [bone(0.24, 2501), 2.6],
            [bone(0.34, 2503), 1.6, 0.03],
            [
              creak(
                0.9,
                t => 20 + 60 * t,
                900,
                t => hold(0.9, 0.05, 0.1)(t) * 0.8,
                2502,
              ),
              0.8,
              0.08,
            ],
          ),
          5,
        ),
        0.22,
        1.3,
        0.4,
        1100,
      ),
  },
  /** Another one, longer. */
  spiderCrack: {
    takes: 2,
    level: -17,
    soft: 0.45,
    make: v =>
      warm(
        all(
          0.5,
          [crunch(0.05, 10, 1600 - v * 200, v + 2506), 1.7],
          [crunch(0.42, 50, 1100, v + 2508, 0.7), 1],
          [bone(0.4 - v * 0.07, v + 2510), 1],
          [thump(68 - v * 8, 0.06, 110), 1],
        ),
        5,
      ),
  },
  /** What held it together lets go: legs, plates and glass come down, and then it is only waves again, slower and slower. */
  spiderGone: {
    takes: 1,
    level: -12,
    deep: true,
    soft: 0.4,
    make: () =>
      room(
        lowpass(
          warm(
            all(
              4.6,
              [thump(42, 0.3, 160), 2.3],
              [crunch(1.5, 260, 900, 2514), 1.7],
              [blast(0.9, 3400, 150, 0.06, 0.18, 2515), 1.7],
              ...[0.14, 0.24, 0.37, 0.46, 0.63, 0.8, 1.02, 1.3].map((d, i): [Mono, number, number] => [
                bone(0.26 + ((i * 3) % 8) * 0.045, 2516 + i),
                1.1 - i * 0.09,
                d,
              ]),
              [demon(1.9, 58, 2525, 0.5), 1, 0.08],
              ...[0.7, 1.45, 2.35, 3.4].map((d, i): [Mono, number, number] => [
                hum(1.15, [78 - i * 6, 82.5 - i * 6, 117 - i * 9], swell(1.15, 1.3)),
                1.7 - i * 0.34,
                d,
              ]),
            ),
            4,
          ),
          2600,
        ),
        0.3,
        2,
        0.9,
        900,
      ),
  },
  // ---- The spider between its forms. Each past self is pulled in and clacks home, one step higher than the last. Then iron shuts on it, trembles for 1.42 s and is cut dead; it cracks twice, and the second is worse; then it screams, deeper and shorter than when it dies
  spiderGather: {
    takes: 4,
    level: -18,
    soft: 0.4,
    make: v => {
      const f = pow(1.16, v);
      return highpass(
        warm(
          all(
            0.32,
            [
              reverse(
                all(
                  0.2,
                  [crunch(0.14, 15, 950 * f, v + 3100), 1.6],
                  [grind(0.19, 360 * f, t => exp(-t / 0.07), v + 3104), 1.8],
                  [bone(0.3 * f, v + 3108), 1.2],
                ),
              ),
              1,
            ],
            [bone(0.36 * f, v + 3112), 3.4, 0.2],
            [thump(58 + v * 5, 0.05, 110), 1, 0.2],
            [crunch(0.05, 7, 1500, v + 3116), 3, 0.2],
          ),
          4,
        ),
        58,
      );
    },
  },
  spiderLock: {
    takes: 1,
    level: -15.5,
    soft: 0.3,
    make: () => {
      const T = 1.42,
        on = (t: number) => (0.25 + 0.75 * pow(t / T, 1.6)) * min(1, t / 0.12) * clamp((T - t) / 0.02, 0, 1);
      return lowpass(
        warm(
          all(
            T,
            [thump(56, 0.1, 120), 1.1],
            [iron(0.46, 3120, 0.5), 1.6],
            [iron(0.38, 3121, 0.4), 1.1, 0.07],
            [bone(0.23, 3122), 2],
            [crunch(0.18, 16, 620, 3123), 0.9],
            [
              creak(
                T,
                t => 16 + 34 * t,
                520,
                t => on(t) * (0.6 + 0.4 * sin(TAU * (9 + 5 * t) * t)),
                3124,
              ),
              2,
            ],
            [hum(T, [74, 78.5, 111], on), 0.5],
            [grind(T, 230, t => on(t) * (0.5 + 0.5 * sin(TAU * (11 + 4 * t) * t)), 3125), 1.2],
          ),
          3.5,
        ),
        1700,
      );
    },
  },
  spiderSnap: {
    takes: 2,
    level: -14.5,
    soft: 0.42,
    make: v => {
      const n = v ? 7 : 3;
      return lowpass(
        warm(
          all(
            0.4 + v * 0.05,
            [crunch(0.05, 12 + v * 6, 1700, v + 3130), 4.5 + v * 1.5],
            [thump(60 - v * 9, 0.07 + v * 0.03, 150), 1.1 + v * 0.5],
            [iron(0.62 - v * 0.17, v + 3132, 0.5), 0.45 + v * 0.25],
            ...Array.from({ length: n }, (_, i): [Mono, number, number] => [
              bone(0.4 - v * 0.1 - i * 0.02, v * 10 + i + 3134),
              2.6 - i * 0.2,
              0.02 + i * (0.05 - v * 0.005),
            ]),
            [flesh(0.34, 420 - v * 130, 0.06 + v * 0.05, v + 3150), 0.5 + v * 1.1, 0.02],
            [crunch(0.36, 20 + v * 45, 1000 - v * 150, v + 3152), 1.3 + v * 0.9, 0.02],
          ),
          4 + v,
        ),
        3200,
      );
    },
  },
  spiderRage: {
    takes: 1,
    level: -16.5,
    soft: 0.45,
    make: () => {
      const T = 1.75,
        on = (t: number) => (t < 0.1 ? 0 : min(1, (t - 0.1) / 0.06) * clamp((T - 0.05 - t) / 0.3, 0, 1)),
        shake = (t: number) => 0.55 + 0.45 * sin(TAU * (26 + 9 * sin(t * 5)) * t),
        pitch = (k: number) => (t: number) =>
          k * (118 + 96 * min(1, max(0, t - 0.1) / 0.3) - 70 * pow(max(0, t - 0.9), 1.4)) * (1 + 0.04 * sin(t * 53));
      return room(
        lowpass(
          warm(
            all(
              T,
              ...[1, 1.09, 0.5].map((k, i): [Mono, number] => [
                throat(
                  T,
                  pitch(k),
                  [path([0, 480], [0.4, 860], [T, 520]), path([0, 900], [0.4, 1380], [T, 900]), 2100],
                  t => on(t) * shake(t),
                  { rough: 0.4, breath: 0.6, seed: 3160 + i, drive: 8 },
                ),
                [1.3, 0.9, 1.3][i],
              ]),
              [grind(T, 280, t => on(t) * shake(t), 3164), 1.1],
              [crunch(1.4, 60, 780, 3165), 0.6, 0.1],
            ),
            4,
          ),
          2900,
        ),
        0.18,
        1.1,
        0.35,
        1200,
      );
    },
  },
  // ---- The spider hunts. A strand is pulled tight for 1.05 s and trembles ever faster, then it tears. While it hides nearly everything is silent, and `spiderFeel` is the only hint
  spiderStrand: {
    takes: 3,
    level: -20,
    soft: 0.45,
    make: v => {
      const T = 1.05,
        f = 1 + v * 0.09,
        on = (t: number) => min(1, t / 0.04) * (0.35 + 0.65 * pow(t / T, 1.5)) * clamp((T - t) / 0.02, 0, 1),
        shake = (t: number) => 0.55 + 0.45 * sin(TAU * (9 + 11 * t) * t);
      return highpass(
        warm(
          all(
            T,
            [bone(0.33 * f, v + 3300), 1.4],
            [hum(T, [128 * f, 134 * f, 257 * f, 388 * f], t => on(t) * shake(t), 0.3), 1.1],
            [
              creak(
                T,
                t => 26 + 90 * pow(t / T, 2),
                760 * f,
                t => on(t) * shake(t),
                v + 3303,
              ),
              1.9,
            ],
            [grind(T, 520 * f, t => on(t) * shake(t) * 0.7, v + 3306), 0.9],
          ),
          3.5,
        ),
        80,
      );
    },
  },
  spiderRip: {
    takes: 3,
    level: -15.5,
    soft: 0.45,
    make: v =>
      highpass(
        warm(
          all(
            0.42,
            [crunch(0.04, 12, 1700, v + 3310), 4],
            [bone(0.42 + v * 0.05, v + 3313), 2.4],
            [bone(0.27 + v * 0.03, v + 3316), 1.7, 0.035],
            [thump(64 - v * 3, 0.05, 150), 0.9],
            [crunch(0.34, 70, 1150, v + 3319, 1.3), 1.7, 0.015],
            [grind(0.34, 560 - v * 50, t => min(1, t / 0.01) * exp(-t / 0.1), v + 3322), 2, 0.01],
          ),
          4.5,
        ),
        58,
      ),
  },
  // Her dance on the web (game/swarm/boss/harp.ts): strands that burn. One beat is 0.6 s.
  /** She climbs up into her web, leg over leg, and every thread takes her weight. */
  spiderClimb: {
    takes: 1,
    level: -17,
    moves: [
      [0, -4],
      [1.4, 0],
      [1.9, -10],
    ],
    soft: 0.42,
    make: () =>
      room(
        warm(
          all(
            1.9,
            ...[0, 0.19, 0.36, 0.52, 0.67, 0.81, 0.94, 1.06].flatMap((d, i): [Mono, number, number][] => [
              [bone(0.28 + ((i * 3) % 8) * 0.03, 3501 + i), 1, d],
              [thump(64 + (i % 3) * 5, 0.05, 80), 0.9, d],
            ]),
            [creak(1.6, t => 30 + 90 * t, 470, hold(1.6, 0.2, 0.3), 3511), 1.5, 0.1],
            [thump(48, 0.15, 90), 1.7, 1.38],
            [hum(0.5, [74, 78, 111], t => min(1, t / 0.03) * exp(-t / 0.15)), 1, 1.38],
          ),
          3.5,
        ),
        0.2,
        1.4,
        0.35,
        950,
      ),
  },
  /** Strands heat up: tighter, hotter and denser until they fire, two beats later or three. The blaze cuts it off. */
  harpTighten: {
    takes: 3,
    level: -21,
    moves: [
      [0, -12],
      [0.7, -6],
      [1.2, -1],
      [1.8, 0],
    ],
    lean: true,
    soft: 0.42,
    make: v => {
      const T = 1.82,
        out = (t: number) => clamp((T - t) / 0.04, 0, 1);
      return warm(
        all(
          T,
          [bone(0.36 + v * 0.03, v + 3521), 1],
          [
            creak(
              T,
              t => 22 + 70 * t * t,
              540 + v * 50,
              t => out(t) * min(1, t / 0.05),
              v + 3524,
            ),
            1.6,
          ],
          [air(T, path([0, 240], [1.2, 560], [T, 700]), 0.8, t => out(t) * min(1, t / 0.2), v + 3527), 2],
          [hum(T, [92 + v * 4, 96 + v * 4, 139], t => out(t) * min(1, t / 0.1), 0.22), 1.1],
        ),
        3,
      );
    },
  },
  /** They fire. A hot crack, the air between them burned through, and it is over at once. */
  harpSnap: {
    takes: 4,
    level: -16.5,
    moves: [
      [0, 0],
      [0.06, -1],
      [0.16, -6],
      [0.5, -14],
    ],
    lean: true,
    soft: 0.42,
    make: v =>
      warm(
        all(
          0.62,
          [crunch(0.05, 14, 1250 + v * 70, v + 3531), 2.4],
          [thump(60 - v * 2, 0.09, 150), 0.7],
          [blast(0.4, 2400, 260, 0.05, 0.09, v + 3535), 2.4],
          [air(0.5, path([0, 980 - v * 60], [0.5, 260]), 0.7, t => min(1, t / 0.005) * exp(-t / 0.11), v + 3539), 4.5],
          [grind(0.5, 420 + v * 30, t => min(1, t / 0.01) * exp(-t / 0.12), v + 3543), 2.8],
        ),
        4,
      ),
  },
  /** She draws a whole fan. Its knots of flesh tear open, and then the strain of all of it grows for five beats or six. */
  harpNet: {
    takes: 1,
    level: -18,
    moves: [
      [0, 0],
      [0.25, -3],
      [0.6, -10],
      [2.9, -2],
      [3.6, 0],
    ],
    deep: true,
    soft: 0.42,
    make: () => {
      const T = 3.64,
        out = (t: number) => clamp((T - t) / 0.04, 0, 1);
      return warm(
        all(
          T,
          ...[0, 0.06, 0.11, 0.19, 0.24, 0.33].map((d, i): [Mono, number, number] => [
            flesh(0.3, 230 + ((i * 3) % 6) * 30, 0.08, 3551 + i),
            1.7,
            d,
          ]),
          [thump(50, 0.14, 110), 1.8],
          [bone(0.24, 3558), 1.1],
          [
            creak(
              T,
              t => 12 + 9 * t * t,
              430,
              t => out(t) * min(1, t / 0.4),
              3559,
            ),
            1.9,
          ],
          [grind(T, 270, t => out(t) * min(1, t / 0.8), 3560), 1.6],
          [air(T, path([0, 180], [T, 640]), 0.7, t => out(t) * min(1, t / 0.6), 3561), 1.8],
          [hum(T, [66, 69.5, 99], t => out(t) * min(1, t / 0.5), 0.13), 1.5],
        ),
        3.5,
      );
    },
  },
  /** A whole fan fires. Lies over harpSnap: the weight under it, and the field on fire afterwards. */
  harpBlaze: {
    takes: 1,
    level: -14.5,
    moves: [
      [0, 0],
      [0.15, -3],
      [0.5, -9],
      [1.4, -16],
    ],
    deep: true,
    soft: 0.42,
    make: () =>
      room(
        warm(
          all(
            1.6,
            [thump(42, 0.24, 160), 2.6],
            [blast(0.8, 1900, 160, 0.09, 0.2, 3571), 1.9],
            [bone(0.2, 3572), 1.2],
            [crunch(0.3, 50, 950, 3573, 1.4), 1.5],
            [
              air(
                1.4,
                path([0, 760], [1.4, 180]),
                0.6,
                t => min(1, t / 0.01) * exp(-t / 0.34) * (0.78 + 0.22 * sin(t * 57 + 3 * sin(t * 21))),
                3574,
              ),
              2.5,
            ],
          ),
          4,
        ),
        0.22,
        1.6,
        0.5,
        950,
      ),
  },
  /** He shoots a knot through: it bursts, and a strand under that much strain lets go and whips away. */
  harpCut: {
    takes: 3,
    level: -16,
    moves: [
      [0, 0],
      [0.1, -2],
      [0.3, -6],
      [0.8, -12],
    ],
    lean: true,
    soft: 0.45,
    make: v =>
      warm(
        all(
          0.95,
          [flesh(0.3, 300 + v * 30, 0.07, v + 3581), 2.2],
          [crunch(0.06, 14, 1150, v + 3584), 2],
          [bone(0.3 + v * 0.04, v + 3587), 1.3],
          [thump(64 - v * 3, 0.09, 130), 1.6],
          [
            air(
              0.4,
              path([0, 1000 + v * 70], [0.14, 520], [0.4, 240]),
              0.7,
              t => min(1, t / 0.02) * exp(-t / 0.11),
              v + 3590,
            ),
            2.3,
            0.03,
          ],
          [
            creak(
              0.75,
              t => 170 * exp(-t * 4) + 9,
              480 + v * 40,
              t => min(1, t / 0.03) * exp(-t / 0.3),
              v + 3593,
            ),
            1.8,
            0.06,
          ],
        ),
        3.5,
      ),
  },
  /** One of her young at a cut strand, for 1.6 seconds: small hooks pull the ends together, again and again, faster. His cue to shoot it. */
  harpTying: {
    takes: 2,
    level: -19,
    moves: [
      [0, -5],
      [1.6, 0],
    ],
    lean: true,
    soft: 0.45,
    make: v =>
      warm(
        all(
          1.6,
          ...[0, 0.3, 0.57, 0.81, 1.02, 1.2, 1.35, 1.47].flatMap((d, i): [Mono, number, number][] => [
            [bone(0.46 + ((i + v) % 3) * 0.05, v * 8 + i + 3601), 0.9, d],
            [creak(0.12, t => 90 + 700 * t, 620 + i * 22, hold(0.12, 0.01, 0.03), v * 8 + i + 3621), 1.5, d + 0.01],
            [crunch(0.05, 5, 900, v * 8 + i + 3641), 0.8, d],
          ]),
        ),
        3,
      ),
  },
  /** It is whole again, and takes the strain with one dull, hard jerk. */
  harpTied: {
    takes: 2,
    level: -16.5,
    moves: [
      [0, 0],
      [0.1, -3],
      [0.5, -10],
    ],
    lean: true,
    soft: 0.42,
    make: v =>
      warm(
        all(
          0.7,
          [thump(58 + v * 3, 0.1, 110), 1.9],
          [bone(0.25 + v * 0.03, v + 3661), 1.4],
          [lowpass(iron(0.42 - v * 0.04, v + 3663, 0.5), 1500), 0.9],
          [crunch(0.07, 12, 900, v + 3665), 1.4],
          [
            creak(
              0.55,
              t => 40 + 170 * t,
              500,
              t => min(1, t / 0.02) * exp(-t / 0.18),
              v + 3667,
            ),
            1.6,
            0.03,
          ],
        ),
        3.5,
      ),
  },
  spiderFeel: {
    takes: 2,
    level: -27,
    soft: 0.6,
    make: v => {
      const T = 0.85,
        on = (t: number) => pow(sin(PI * clamp(t / T, 0, 1)), 0.8),
        shake = (t: number) => pow(0.5 + 0.5 * sin(TAU * (13 + 5 * t) * t), 2);
      return highpass(
        all(
          T,
          [hum(T, [236 + v * 14, 245 + v * 14, 489 + v * 20], t => on(t) * shake(t), 0.06), 1],
          [
            creak(
              T,
              t => 34 + 20 * t,
              980,
              t => on(t) * shake(t),
              v + 3330,
            ),
            1.5,
          ],
        ),
        140,
      );
    },
  },
  spiderLunge: {
    takes: 2,
    level: -14,
    soft: 0.42,
    make: v =>
      room(
        lowpass(
          warm(
            all(
              0.95,
              [crunch(0.06, 18, 1500, v + 3340), 3.2],
              [thump(52, 0.1, 170), 1.3],
              [bone(0.25, v + 3342), 2.2],
              ...[1, 1.11, 0.5].map((k, i): [Mono, number, number] => [
                throat(
                  0.72,
                  t => k * (150 + v * 14 + 90 * min(1, t / 0.1) - 110 * max(0, t - 0.3)),
                  [path([0, 560], [0.15, 900], [0.72, 430]), path([0, 1000], [0.15, 1420], [0.72, 800]), 2100],
                  t => min(1, t / 0.015) * exp(-max(0, t - 0.34) / 0.13) * (0.6 + 0.4 * sin(TAU * 37 * t)),
                  { rough: 0.5, breath: 0.8, seed: v * 3 + i + 3344, drive: 8 },
                ),
                [1.3, 0.9, 1.2][i],
                0.02,
              ]),
              [
                air(
                  0.75,
                  path([0, 420], [0.3, 1100], [0.75, 190]),
                  0.7,
                  t => pow(min(1, t / 0.3), 1.5) * exp(-max(0, t - 0.3) / 0.12),
                  v + 3352,
                ),
                2.6,
                0.1,
              ],
            ),
            4,
          ),
          2900,
        ),
        0.14,
        0.9,
        0.25,
        1100,
      ),
  },
  // ---- The holes. What goes in is never struck: it narrows, darkens and is shut off. The hum repeats from 1.5 to 4.5, so its tones count whole turns in three seconds
  holeTake: {
    takes: 4,
    level: -20,
    soft: 0.35,
    make: v =>
      highpass(
        warm(
          all(
            0.26,
            [
              air(
                0.24,
                path([0, 980 - v * 90], [0.17, 210], [0.24, 130]),
                1.2,
                t => min(1, t / 0.015) * (0.35 + 0.65 * pow(t / 0.17, 1.2)) * clamp((0.185 - t) * 45, 0, 1),
                v + 3000,
              ),
              3,
            ],
            [crunch(0.13, 11, 620 - v * 40, v + 3004, 0.8), 1.2, 0.02],
            [thump(66 - v * 3, 0.03, 50), 0.7, 0.165],
          ),
          4,
        ),
        62,
      ),
  },
  holeFall: {
    takes: 1,
    level: -14.5,
    soft: 0.35,
    make: () =>
      highpass(
        all(
          1.12,
          [
            warm(
              all(
                1.1,
                [
                  air(
                    1,
                    path([0, 420], [0.28, 1250], [0.96, 105]),
                    0.8,
                    t =>
                      (t < 0.3 ? 0.25 + 0.75 * pow(t / 0.3, 1.5) : 1 - (0.45 * (t - 0.3)) / 0.66) *
                      clamp((0.97 - t) * 30, 0, 1),
                    3010,
                  ),
                  3,
                ],
                [hum(1, [132, 139, 198], t => min(1, t / 0.2) * clamp((0.97 - t) * 30, 0, 1), -0.72), 1.3],
                [grind(0.95, 300, t => swell(0.95, 1.2)(t), 3011), 1.3],
                [crunch(0.9, 46, 700, 3012, 0.7), 0.8],
              ),
              4,
            ),
            1,
          ],
          [lowpass(thump(54, 0.05, 30), 300), 0.5, 0.985],
        ),
        48,
      ),
  },
  holeHum: {
    takes: 1,
    level: -22,
    soft: 0.3,
    make: () => {
      const turn = (n: number) => (t: number) => 0.68 + 0.32 * sin((TAU * n * t) / 3),
        tone = mono(4.7),
        x = air(4.2, 330, 0.8, () => 1, 3020).slice(floor(0.2 * SR)),
        wind = tone.map((_, i) => {
          const j = i % (3 * SR),
            k = SR / 2;
          return j < k ? x[j] * sin(((PI / 2) * j) / k) + x[j + 3 * SR] * Math.cos(((PI / 2) * j) / k) : x[j];
        });
      for (let i = 0; i < tone.length; i++) {
        const t = i / SR;
        tone[i] =
          [
            [186, 1, 2],
            [194, 0.9, 3],
            [278, 0.9, 5],
            [558, 0.9, 4],
            [836, 0.5, 1],
          ].reduce(
            (y, [n, g, m]) => y + sin((TAU * n * t) / 3 + 0.9 * sin((((TAU * n) / 2) * t) / 3)) * g * turn(m)(t),
            0,
          ) *
          0.25 *
          min(1, t / 0.3);
      }
      return lowpass(warm(all(4.7, [tone, 1], [wind, 1.6]), 2), 900);
    },
  },
  // ---- The end of act 3. What the picture can hang on: the screech climbs at 0.35, 1.05, 1.75 and 2.45; the flight passes gates at GATES, each wait shorter than the last by the golden ratio
  wail: {
    takes: 1,
    level: -17,
    soft: 0.5,
    make: () => {
      const S = [0.35, 1.05, 1.75, 2.45],
        n = (t: number) => (t < S[1] ? 0 : t < S[2] ? 1 : t < S[3] ? 2 : 3),
        on = (t: number) => {
          const k = n(t),
            x = t - S[k];
          return x < 0
            ? 0
            : min(1, x / 0.03) * (0.72 + 0.28 * exp(-x / 0.16)) * (0.7 + k * 0.1) * clamp((3.2 - t) / 0.05, 0, 1);
        },
        shake = (t: number) => 0.62 + 0.38 * sin(TAU * [17, 25, 38, 57][n(t)] * t),
        pitch = (k: number) => (t: number) =>
          k *
          [250, 333, 445, 594][n(t)] *
          (1 + 0.06 * exp(-max(0, t - S[n(t)]) / 0.05) + 0.018 * sin(t * 41)) *
          (t > 3.05 ? 1 - (t - 3.05) * 2.4 : 1);
      return room(
        lowpass(
          warm(
            all(
              3.3,
              [
                air(
                  0.36,
                  path([0, 500], [0.33, 1500]),
                  0.7,
                  t => pow(t / 0.33, 1.6) * clamp((0.345 - t) * 60, 0, 1),
                  2700,
                ),
                1.7,
              ],
              ...[1, 1.065, 0.5].map((k, i): [Mono, number] => [
                throat(
                  3.25,
                  pitch(k),
                  [t => 640 + n(t) * 130, t => 1080 + n(t) * 190, t => 1750 + n(t) * 200],
                  t => on(t) * shake(t),
                  { rough: 0.16, breath: 0.3, seed: 2701 + i, drive: 5 },
                ),
                [1.5, 1.05, 1.1][i],
              ]),
              [grind(3.25, 330, t => on(t) * shake(t), 2705), 0.9],
              [creak(3.25, t => [34, 50, 76, 114][n(t)], 900, on, 2706), 0.9],
              ...S.map((t, i): [Mono, number, number] => [
                all(0.3, [thump(54 + i * 5, 0.08, 120), 1.1], [crunch(0.12, 14, 900 + i * 120, 2707 + i), 1.2]),
                1,
                t,
              ]),
            ),
            3.5,
          ),
          3600,
        ),
        0.16,
        1.1,
        0.35,
        1300,
      );
    },
  },
  jesters: {
    takes: 1,
    level: -18,
    soft: 0.5,
    make: () => {
      const run = (from: number, step: number, tight: number) => {
          const o: number[] = [];
          for (let t = from, s = step; t < 2.05; t += s, s *= tight) if (o.length % 7 !== 6) o.push(t);
          return o;
        },
        end = [0, 1, 2, 3, 4, 5, 6].map(k => 2.12 + k * 0.125);
      return all(
        3,
        ...(
          [
            [0, 0.2, 0.985, 118, 690, 1150, 1],
            [0.42, 0.165, 1.01, 176, 820, 1420, 0.8],
            [0.8, 0.235, 0.96, 82, 560, 980, 1.05],
            [1.15, 0.145, 1, 221, 900, 1620, 0.62],
          ] as const
        ).map(([from, step, tight, p, a, b, g], i): [Mono, number] => [
          lowpass(
            laugh(
              3,
              [...run(from, step, tight), ...end],
              k => p * (1.18 - 0.055 * (k % 7)),
              [a, b, 2350],
              2720 + i * 31,
            ),
            3400,
          ),
          g,
        ]),
      );
    },
  },
  hurled: {
    takes: 1,
    level: -12,
    deep: true,
    soft: 0.4,
    make: () =>
      room(
        warm(
          all(
            1.7,
            [thump(50, 0.17, 170), 1.5],
            [crunch(0.1, 20, 1400, 2850), 4.5],
            [flesh(0.3, 300, 0.07, 2851), 1.6],
            [blast(0.8, 2600, 120, 0.07, 0.16, 2852), 2.6],
            [bone(0.24, 2853), 3, 0.01],
            [bone(0.33, 2855), 1.8, 0.05],
            [
              lowpass(
                air(
                  1.6,
                  path([0, 260], [0.22, 1050], [1.6, 170]),
                  0.6,
                  t => min(1, t / 0.14) * exp(-max(0, t - 0.14) / 0.33),
                  2854,
                ),
                1700,
              ),
              1.9,
              0.03,
            ],
          ),
          4,
        ),
        0.24,
        1.6,
        0.4,
        900,
      ),
  },
  dimensions: {
    takes: 1,
    level: -17,
    deep: true,
    soft: 0.5,
    make: () => {
      const T = 7.6,
        open = (t: number) => min(1, t / 0.35) * (t < 6 ? 1 : pow(clamp((T - t) / 1.6, 0, 1), 1.4));
      return room(
        all(
          T,
          [lowpass(warm(endless(T, 6, 42, 2.9, open), 3), path([0, 2200], [4.2, 2200], [T, 700])), 1],
          [
            lowpass(
              all(
                T,
                ...[0, 1, 2].map((j): [Mono, number] => [
                  air(
                    T,
                    t => 150 * pow(2, (((j - t / 1.45) % 3) + 3) % 3),
                    2.2,
                    t => open(t) * pow(sin((PI * ((((j - t / 1.45) % 3) + 3) % 3)) / 3), 2),
                    2860 + j,
                  ),
                  1,
                ]),
              ),
              1800,
            ),
            1.7,
          ],
          ...GATES.map((t, i): [Mono, number, number] => [
            lowpass(
              warm(
                all(
                  0.9,
                  [thump(50 + i * 4, 0.12, 110), 1.5],
                  [crunch(0.14, 12, 800, 2870 + i), 1],
                  [bone(0.24 + i * 0.03, 2880 + i), 0.9],
                  [air(0.85, path([0, 900], [0.85, 200]), 0.7, fall(0.22, 0.02), 2890 + i), 1.4],
                ),
                3,
              ),
              2400,
            ),
            0.64,
            t,
          ]),
          /* the mouth at 7: it breathes him in */ [
            lowpass(air(1.1, path([0, 190], [1.1, 520]), 0.7, swell(1.1, 1.5), 2899), 900),
            3.2,
            6.45,
          ],
        ),
        0.2,
        2,
        0.1,
        1100,
      );
    },
  },
  // ---- Menus and endings
  // ---- Act 3's cattle. Their makers are in recorded.ts: a real cow, slowed down.
  herd: { takes: 2, level: -20, make: RECORDED.herd },
  cowDraw: { takes: 3, level: -22, make: RECORDED.cowDraw },
  cowChop: { takes: 3, level: -19.5, make: RECORDED.cowChop },
  cowDie: { takes: 4, level: -18, make: RECORDED.cowDie },
  kingCome: { takes: 1, level: -15, make: RECORDED.kingCome },
  kingDraw: { takes: 2, level: -18, make: RECORDED.kingDraw },
  kingChop: { takes: 2, level: -15, make: RECORDED.kingChop },
  kingDie: { takes: 1, level: -15, make: RECORDED.kingDie },
  // ---- Act 3's great eye, what looks out of it, and the three that are sent: times in game/swarm/Gaze.ts and Horde.ts.
  /** It opens: dry lids tear apart in a third of a second, stand still with a blow, and the whole field is under pressure. At 0.95 the pupil draws together. */
  greatOpen: {
    takes: 1,
    level: -16,
    moves: [
      [0, -12],
      [0.3, -3],
      [0.33, 0],
      [0.45, -3],
      [0.9, -9],
      [1.4, -8],
      [1.9, -14],
    ],
    deep: true,
    soft: 0.45,
    make: () =>
      room(
        warm(
          all(
            1.9,
            [grind(0.42, 420, t => pow(min(1, t / 0.32), 1.6) * clamp((0.4 - t) / 0.07, 0, 1), 3001), 2.4],
            [crunch(0.36, 46, 900, 3002, 0.6), 1.3],
            [flesh(0.3, 260, 0.09, 3003), 1.8, 0.1],
            [thump(48, 0.16, 110), 2.2, 0.33],
            [flesh(0.3, 200, 0.08, 3004), 1.5, 0.33],
            [hum(1.5, [66, 69.5, 99], t => min(1, t / 0.03) * exp(-t / 0.5)), 1.5, 0.33],
            [
              lowpass(
                air(1.4, path([0, 620], [0.5, 300], [1.4, 170]), 0.6, t => min(1, t / 0.03) * exp(-t / 0.42), 3005),
                1000,
              ),
              2,
              0.33,
            ],
            [creak(0.55, t => 50 + 260 * t, 520, hold(0.55, 0.2, 0.05), 3006), 0.8, 0.95],
          ),
          3.5,
        ),
        0.25,
        1.7,
        0.5,
        950,
      ),
  },
  /** The same moment when it has lost a part: its veins burst open and it growls at him. Lies over the opening, the louder the more it has lost. */
  greatRage: {
    takes: 1,
    level: -16,
    moves: [
      [0.3, -3],
      [0.34, 0],
      [0.8, -3],
      [1.5, -12],
    ],
    deep: true,
    soft: 0.42,
    make: () =>
      room(
        warm(
          all(
            1.7,
            [crunch(0.5, 70, 980, 3011, 1.2), 1.5, 0.3],
            ...[0.34, 0.47, 0.58, 0.72].map((d, i): [Mono, number, number] => [
              bone(0.24 + i * 0.05, 3012 + i),
              0.9 - i * 0.12,
              d,
            ]),
            [
              grind(
                1.2,
                230,
                t => min(1, t / 0.08) * exp(-max(0, t - 0.4) / 0.28) * (0.62 + 0.38 * sin(TAU * 11 * t)),
                3017,
              ),
              3,
              0.34,
            ],
            [demon(1.1, 44, 3018, 0.3), 1, 0.36],
            [thump(44, 0.2, 120), 1.7, 0.34],
          ),
          4,
        ),
        0.2,
        1.5,
        0.4,
        900,
      ),
  },
  /** The nuke has burned it: skin splits and boils, and it draws itself together. */
  greatHurt: {
    takes: 1,
    level: -15,
    moves: [
      [0, 0],
      [0.25, -3],
      [1.2, -7],
      [2.2, -14],
    ],
    deep: true,
    soft: 0.42,
    make: () =>
      room(
        warm(
          all(
            2.3,
            [flesh(0.6, 240, 0.2, 3021), 2.2],
            [crunch(1.5, 150, 760, 3022, 1.1), 1.4],
            [
              grind(1.9, 300, t => min(1, t / 0.05) * exp(-t / 0.6) * (0.7 + 0.3 * sin(TAU * (9 - 3 * t) * t)), 3023),
              2.6,
            ],
            [demon(1.6, 41, 3024, 0.5), 1.1, 0.05],
            [demon(1.4, 55, 3025, 0.4), 0.7, 0.16],
            [thump(42, 0.24, 130), 2],
          ),
          4,
        ),
        0.25,
        1.8,
        0.6,
        900,
      ),
  },
  /** One blink: two heavy, dry lids. */
  eyeShut: {
    takes: 2,
    level: -19,
    lean: true,
    soft: 0.42,
    make: v =>
      warm(
        all(
          0.42,
          [flesh(0.2, 300 + v * 40, 0.05, v + 3031), 1.9],
          [thump(72 - v * 6, 0.07, 80), 1.5, 0.07],
          [crunch(0.12, 14, 760, v + 3033), 1, 0.07],
          [grind(0.18, 480, swell(0.18, 1.2), v + 3035), 1.1],
        ),
        3.5,
      ),
  },
  /** The last one. Down slowly, like a door that nobody has closed in a thousand years, and then all air is gone. */
  eyeLast: {
    takes: 1,
    level: -17,
    moves: [
      [0, -4],
      [0.33, -4],
      [0.35, 0],
      [0.45, -5],
      [1, -14],
    ],
    deep: true,
    soft: 0.42,
    make: () =>
      room(
        warm(
          all(
            1,
            [grind(0.42, 330, t => pow(min(1, t / 0.3), 1.4) * clamp((0.42 - t) / 0.06, 0, 1), 3041), 2.4],
            [creak(0.4, t => 90 - 110 * t, 420, hold(0.4, 0.05, 0.04), 3042), 1],
            [thump(40, 0.2, 90), 2.4, 0.35],
            [flesh(0.22, 170, 0.07, 3043), 1.9, 0.35],
            [crunch(0.16, 16, 620, 3044), 1, 0.35],
          ),
          3.5,
        ),
        0.15,
        1.2,
        0.25,
        800,
      ),
  },
  /** What looks out, 1: it unfolds. Little hard legs, more and more of them, and the tail goes up. */
  eyeCrawler: {
    takes: 1,
    level: -17,
    moves: [
      [0, -8],
      [0.9, -3],
      [1.05, -1],
      [1.08, 0],
      [1.5, -10],
    ],
    soft: 0.45,
    make: () =>
      room(
        warm(
          all(
            1.6,
            ...Array.from({ length: 17 }, (_, i): [Mono, number, number] => [
              bone(0.42 + ((i * 5) % 7) * 0.055, 3051 + i),
              0.45 + 0.03 * i,
              1.05 * (1 - pow(1 - i / 17, 1.7)),
            ]),
            [crunch(1.1, 90, 1050, 3070, 0.6), 1],
            [
              creak(
                0.7,
                t => 40 + 300 * t,
                640,
                t => hold(0.7, 0.1, 0.04)(t) * (0.3 + t),
                3071,
              ),
              1.3,
              0.4,
            ],
            [flesh(0.25, 320, 0.07, 3072), 1.6, 1.08],
            [thump(60, 0.1, 90), 1.4, 1.08],
          ),
          3.5,
        ),
        0.2,
        1.3,
        0.35,
        1100,
      ),
  },
  /** 2: the skull of the herd. Fire gets up in its sockets, and an iron jaw falls shut. */
  eyeSkull: {
    takes: 1,
    level: -16,
    moves: [
      [0, -8],
      [0.8, -6],
      [0.93, -9],
      [0.95, 0],
      [1.15, -4],
      [1.9, -12],
    ],
    deep: true,
    soft: 0.45,
    make: () =>
      room(
        warm(
          all(
            1.9,
            [
              air(
                1.2,
                path([0, 180], [0.9, 620], [1.2, 300]),
                0.6,
                t =>
                  pow(min(1, t / 0.9), 1.5) *
                  clamp((1.2 - t) / 0.25, 0, 1) *
                  (0.72 + 0.28 * sin(t * 57 + 3 * sin(t * 21))),
                3081,
              ),
              2.6,
            ],
            [crunch(1, 90, 760, 3082, 0.7), 0.9],
            [lowpass(iron(0.34, 3083, 1.1), 1500), 1.1, 0.95],
            [bone(0.2, 3084), 1.5, 0.95],
            [bone(0.27, 3085), 1, 1.03],
            [thump(46, 0.16, 120), 2.2, 0.95],
          ),
          3.5,
        ),
        0.25,
        1.6,
        0.5,
        950,
      ),
  },
  /** 3: teeth, ring behind ring. They turn against each other, and close. */
  eyeTeeth: {
    takes: 1,
    level: -16,
    moves: [
      [0, -8],
      [1, -4],
      [1.13, -12],
      [1.15, 0],
      [1.35, -3],
      [1.7, -12],
    ],
    deep: true,
    soft: 0.42,
    make: () =>
      room(
        warm(
          all(
            1.7,
            [
              grind(
                1.15,
                520,
                t =>
                  pow(min(1, t / 0.9), 1.2) * clamp((1.15 - t) / 0.06, 0, 1) * (0.6 + 0.4 * sin(TAU * (5 + 5 * t) * t)),
                3091,
              ),
              2.4,
            ],
            [creak(1.1, t => 26 + 120 * t, 560, hold(1.1, 0.15, 0.03), 3092), 1.3],
            ...[0, 0.035, 0.06, 0.1, 0.15].map((d, i): [Mono, number, number] => [
              bone(0.25 + ((i * 3) % 5) * 0.05, 3093 + i),
              1.2 - i * 0.12,
              1.15 + d,
            ]),
            [thump(50, 0.13, 130), 2, 1.15],
            [crunch(0.3, 34, 860, 3099), 1.3, 1.15],
          ),
          4,
        ),
        0.2,
        1.4,
        0.4,
        1000,
      ),
  },
  /** 4: a long black head without a face, still. Then it comes apart down the middle. */
  eyeSplit: {
    takes: 1,
    level: -16,
    moves: [
      [0, -10],
      [0.55, -6],
      [0.61, -12],
      [0.62, 0],
      [0.8, -4],
      [1.3, -10],
    ],
    soft: 0.45,
    make: () =>
      room(
        warm(
          all(
            1.7,
            [hum(0.75, [70, 74, 105], t => pow(min(1, t / 0.6), 1.5) * clamp((0.75 - t) / 0.06, 0, 1)), 1],
            [creak(0.7, t => 20 + 200 * t * t, 760, hold(0.7, 0.3, 0.03), 3101), 1],
            [crunch(0.07, 16, 1350, 3102), 2, 0.62],
            [crunch(0.55, 60, 1050, 3103, 1.2), 1.5, 0.62],
            [flesh(0.6, 300, 0.2, 3104), 2.2, 0.64],
            [grind(0.6, 380, t => min(1, t / 0.05) * exp(-t / 0.2), 3105), 1.8, 0.66],
            [thump(54, 0.13, 140), 1.9, 0.62],
          ),
          4,
        ),
        0.2,
        1.4,
        0.4,
        1050,
      ),
  },
  /** 5: every one it has left, out of the dark and outwards. */
  eyeAll: {
    takes: 1,
    level: -15.5,
    moves: [
      [0, -13],
      [1.15, -3],
      [1.2, 0],
      [1.4, -4],
      [2, -12],
    ],
    deep: true,
    soft: 0.42,
    make: () =>
      room(
        warm(
          all(
            2,
            [crunch(1.5, 260, 900, 3111, 0.65), 1.7],
            [grind(1.5, 340, t => pow(min(1, t / 1.15), 1.8) * clamp((1.5 - t) / 0.25, 0, 1), 3112), 2.6],
            ...Array.from({ length: 16 }, (_, i): [Mono, number, number] => [
              bone(0.24 + ((i * 5) % 9) * 0.045, 3113 + i),
              0.4 + 0.045 * i,
              1.25 * (1 - pow(1 - i / 16, 1.5)),
            ]),
            [demon(0.9, 48, 3130, 0.3), 0.9, 0.75],
            [demon(0.9, 63, 3131, 0.3), 0.6, 0.85],
            [thump(44, 0.22, 130), 2.3, 1.2],
            [flesh(0.4, 220, 0.12, 3132), 1.8, 1.2],
          ),
          4,
        ),
        0.25,
        1.7,
        0.5,
        950,
      ),
  },
  /** 6: who it has been all along. No voice: eight hard tips feel their way along the edge from inside, one after the other, and she leans against it. */
  eyeHer: {
    takes: 1,
    level: -16,
    moves: [
      [0, 0],
      [0.12, -7],
      [0.9, -6],
      [1.1, -3],
      [1.5, -10],
    ],
    deep: true,
    soft: 0.45,
    make: () =>
      room(
        warm(
          all(
            1.6,
            [flesh(0.25, 210, 0.07, 3141), 1.6],
            [thump(44, 0.16, 100), 1.8],
            ...[0.2, 0.26, 0.35, 0.4, 0.49, 0.53, 0.6, 0.64].flatMap((d, i): [Mono, number, number][] => [
              [bone(0.3 + ((i * 3) % 8) * 0.035, 3142 + i), 0.8, d],
              [crunch(0.05, 5, 1000, 3152 + i), 0.5, d],
            ]),
            [creak(0.8, t => 24 + 160 * t, 380, hold(0.8, 0.3, 0.1), 3161), 1.5, 0.3],
            [hum(1.2, [62, 65, 93], t => pow(min(1, t / 0.7), 1.5) * clamp((1.2 - t) / 0.35, 0, 1)), 1.6, 0.1],
          ),
          3.5,
        ),
        0.25,
        1.6,
        0.4,
        950,
      ),
  },
  /** A foot of hers slams down on the rim, and the rim gives. */
  spiderGrip: {
    takes: 4,
    level: -16,
    moves: [
      [0, 0],
      [0.1, -2],
      [0.3, -5],
    ],
    lean: true,
    soft: 0.42,
    make: v =>
      room(
        warm(
          all(
            0.85,
            [thump(56 - v * 3, 0.13, 140), 2],
            [bone(0.22 + v * 0.03, v + 3171), 1.6],
            [crunch(0.08, 14, 900 + v * 60, v + 3175), 1.7],
            [flesh(0.4, 250 + v * 25, 0.12, v + 3179), 1.9, 0.02],
            [
              creak(
                0.6,
                t => 130 - 110 * t,
                460 + v * 50,
                t => min(1, t / 0.05) * exp(-t / 0.2),
                v + 3183,
              ),
              1.4,
              0.06,
            ],
          ),
          4,
        ),
        0.15,
        1.1,
        0.3,
        900,
      ),
  },
  /** She comes through: the eye is pulled apart from end to end, bursts, and what is left of it rains down. */
  spiderBurst: {
    takes: 1,
    level: -12.5,
    moves: [
      [0, 0],
      [0.12, -2],
      [0.5, -5],
      [1, -10],
      [2.5, -18],
    ],
    deep: true,
    soft: 0.42,
    make: () =>
      room(
        warm(
          all(
            2.6,
            [flesh(0.9, 260, 0.34, 3191), 2.6],
            [grind(0.9, 420, t => min(1, t / 0.02) * exp(-t / 0.3), 3192), 2.3],
            [blast(0.9, 2600, 150, 0.07, 0.2, 3193), 2],
            [thump(38, 0.42, 160), 3],
            [bone(0.18, 3194), 1.6],
            [bone(0.24, 3195), 1.3, 0.05],
            [crunch(0.5, 90, 1000, 3196, 1.4), 1.8],
            [crunch(1.7, 80, 700, 3197, 1.1), 0.9, 0.5],
            [hum(1.8, [58, 61, 87], t => min(1, t / 0.03) * exp(-t / 0.5)), 1.3, 0.04],
          ),
          4.5,
        ),
        0.3,
        2,
        0.8,
        950,
      ),
  },
  /** His field tears loose and storms up past him into her world (game/swarm/Crossing.ts): gravel by the ton, drawn upwards, denser and denser, for 1.54 seconds. */
  webStorm: {
    takes: 1,
    level: -17,
    moves: [
      [0, -10],
      [0.5, -6],
      [1.3, -1],
      [1.54, 0],
    ],
    deep: true,
    soft: 0.42,
    make: () =>
      warm(
        all(
          1.54,
          [crunch(1.5, 420, 820, 3401, 0.7), 1.8],
          [grind(1.54, 300, t => pow(min(1, t / 1.4), 1.4) * clamp((1.54 - t) / 0.02, 0, 1), 3402), 2.4],
          [air(1.54, path([0, 170], [1.5, 820]), 0.6, t => min(1, t / 0.2) * clamp((1.54 - t) / 0.02, 0, 1), 3403), 2],
          [hum(1.54, [87, 91, 61], t => min(1, t / 0.3) * clamp((1.54 - t) / 0.03, 0, 1), -0.22), 1.3],
        ),
        3.5,
      ),
  },
  /** Time stops in that storm (game/swarm/slow.ts): it runs down like a tape in half a second. What is left for 5 seconds is a hold that is felt more than heard, and his heart. Then air is drawn in, and time is back. */
  webStill: {
    takes: 1,
    rate: 32,
    level: -19,
    deep: true,
    soft: 0.42,
    make: () => {
      const storm = all(
          1.5,
          [crunch(1.5, 420, 820, 3421, 1), 1.8],
          [grind(1.5, 300, () => 1, 3422), 2.4],
          [hum(1.5, [87, 91, 61], () => 1), 1.3],
        ),
        down = mono(1.1);
      for (let i = 0, p = 0; i < down.length; i++) {
        const u = i / down.length,
          n = floor(p);
        down[i] = mix(storm[n] ?? 0, storm[n + 1] ?? 0, p - n) * pow(1 - u, 0.8);
        p += max(0.06, pow(1 - u, 2));
      }
      const held = (t: number) => clamp(t / 0.6, 0, 1) * clamp((5.05 - t) / 0.25, 0, 1);
      return all(
        5.5,
        [warm(down, 3), 1.1],
        [thump(40, 0.5, 90), 1.2, 0.3],
        [hum(5.3, [55, 55.7, 73.6, 110.4], held), 1.3],
        [grind(5.3, 120, t => held(t) * (0.7 + 0.3 * sin(t * 1.9)), 3423), 1.5],
        ...[1.25, 2.5, 3.75].flatMap((t): [Mono, number, number][] => [
          [thump(52, 0.13, 50), 0.95, t],
          [thump(46, 0.11, 40), 0.7, t + 0.27],
        ]),
        [air(1, path([0, 160], [1, 1300]), 0.6, t => pow(t, 4) * clamp((1 - t) / 0.03, 0, 1), 3424), 6, 4.1],
      );
    },
  },
  /** And every grain of it snaps onto a strand, all at once. The whole web is tight, and groans. */
  webLock: {
    takes: 1,
    level: -14,
    moves: [
      [0, 0],
      [0.12, -3],
      [0.4, -8],
      [1.9, -14],
    ],
    deep: true,
    soft: 0.42,
    make: () =>
      room(
        warm(
          all(
            2,
            [crunch(0.1, 34, 1150, 3411, 1.2), 2.2],
            [bone(0.19, 3412), 1.5],
            [bone(0.25, 3413), 1.2, 0.03],
            [thump(41, 0.26, 160), 2.7],
            [iron(0.3, 3414, 1.2), 0.8],
            [
              creak(
                1.6,
                t => 150 * exp(-t * 1.6) + 12,
                420,
                t => min(1, t / 0.04) * exp(-t / 0.5),
                3415,
              ),
              1.9,
              0.05,
            ],
            [grind(1.2, 260, t => min(1, t / 0.03) * exp(-t / 0.3), 3416), 1.8, 0.03],
            [hum(1.7, [58, 61.5, 87], t => min(1, t / 0.03) * exp(-t / 0.5)), 1.5, 0.03],
          ),
          4,
        ),
        0.28,
        1.9,
        0.6,
        950,
      ),
  },
  /** Small ones, made of the field's own dots: legs drawn in, a jump like thrown gravel, and they fall back into grains. */
  crawlCoil: {
    takes: 3,
    level: -24,
    lean: true,
    soft: 0.45,
    make: v =>
      warm(
        all(
          0.34,
          ...[0, 0.05, 0.09, 0.14, 0.18].map((d, i): [Mono, number, number] => [
            bone(0.55 + ((i * 2 + v) % 5) * 0.05, v * 5 + i + 3201),
            0.4 + i * 0.1,
            d,
          ]),
          [creak(0.3, t => 50 + 300 * t, 560 + v * 60, hold(0.3, 0.05, 0.03), v + 3217), 0.9],
        ),
        3,
      ),
  },
  crawlLeap: {
    takes: 3,
    level: -21,
    lean: true,
    soft: 0.45,
    make: v =>
      warm(
        all(
          0.34,
          [crunch(0.05, 9, 1100 + v * 90, v + 3221), 1.4],
          [bone(0.44 + v * 0.05, v + 3224), 0.9],
          [air(0.3, path([0, 300], [0.12, 760 + v * 60], [0.3, 320]), 0.7, swell(0.3, 1.2), v + 3227), 2.4],
          [crunch(0.28, 26, 820, v + 3230, 1), 0.8, 0.03],
        ),
        3,
      ),
  },
  crawlDie: {
    takes: 5,
    level: -17.5,
    moves: [
      [0, 0],
      [0.08, -2],
      [0.14, -6],
      [0.4, -10],
    ],
    lean: true,
    soft: 0.45,
    make: v =>
      warm(
        all(
          0.46,
          [crunch(0.07, 15, 980 + ((v * 2) % 5) * 90, v + 3241), 1.7],
          [bone(0.36 + ((v * 3) % 5) * 0.05, v + 3246), 1.1],
          [thump(80 + ((v * 2) % 5) * 6, 0.05, 90), 1.2],
          [flesh(0.16, 380 + v * 20, 0.04, v + 3251), 1.2],
          [crunch(0.4, 34, 760 + (v % 3) * 80, v + 3256, 1.5), 1.1, 0.05],
        ),
        3.5,
      ),
  },
  /** The one that leads them, half man, half crawler. It climbs out of the field on bent legs, and its head catches fire. */
  reaperCome: {
    takes: 1,
    level: -14.5,
    moves: [
      [0, -7],
      [0.84, -4],
      [0.86, 0],
      [1, -3],
      [2, -12],
    ],
    deep: true,
    soft: 0.45,
    make: () =>
      room(
        warm(
          all(
            2.1,
            ...[0, 0.16, 0.29, 0.44, 0.55, 0.64].flatMap((d, i): [Mono, number, number][] => [
              [bone(0.24 + ((i * 2) % 5) * 0.04, 3261 + i), 0.9, d],
              [thump(60 - i * 2, 0.07, 90), 0.9, d],
            ]),
            [crunch(0.8, 70, 800, 3270, 0.7), 1.1],
            [blast(0.5, 1900, 180, 0.08, 0.14, 3271), 1.7, 0.86],
            [
              air(
                1.1,
                path([0, 700], [0.2, 420], [1.1, 240]),
                0.6,
                t => min(1, t / 0.02) * exp(-t / 0.36) * (0.75 + 0.25 * sin(t * 59 + 3 * sin(t * 23))),
                3272,
              ),
              2.4,
              0.86,
            ],
            [thump(42, 0.24, 130), 2.2, 0.86],
            [demon(1, 46, 3273, 0.35), 0.9, 0.9],
          ),
          4,
        ),
        0.22,
        1.6,
        0.5,
        950,
      ),
  },
  /** Its two blade arms are drawn along each other and lock open. The cut comes when they have gone quiet. */
  reaperDraw: {
    takes: 2,
    level: -18,
    moves: [
      [0, -6],
      [0.45, -3],
      [0.47, 0],
      [0.55, -4],
      [0.8, -10],
    ],
    soft: 0.42,
    make: v =>
      warm(
        all(
          0.8,
          [grind(0.5, 640 + v * 60, t => pow(min(1, t / 0.4), 1.3) * clamp((0.5 - t) / 0.05, 0, 1), v + 3281), 2.1],
          [creak(0.45, t => 70 + 260 * t, 700 + v * 60, hold(0.45, 0.06, 0.04), v + 3283), 1],
          [lowpass(iron(0.62 - v * 0.06, v + 3285, 0.5), 1700), 0.7, 0.47],
          [bone(0.34, v + 3287), 1, 0.47],
          [thump(66, 0.06, 80), 1, 0.47],
        ),
        3.5,
      ),
  },
  /** Both blades through the air and into the ground. */
  reaperCut: {
    takes: 2,
    level: -15,
    moves: [
      [0, -4],
      [0.065, -4],
      [0.07, 0],
      [0.2, -4],
      [0.5, -9],
    ],
    soft: 0.42,
    make: v =>
      room(
        warm(
          all(
            0.9,
            [air(0.16, path([0, 380], [0.08, 1100], [0.16, 420]), 0.7, swell(0.16, 1.2), v + 3291), 2.4],
            [crunch(0.07, 16, 1150, v + 3293), 2, 0.07],
            [bone(0.27 + v * 0.04, v + 3295), 1.6, 0.07],
            [bone(0.33 + v * 0.04, v + 3297), 1.2, 0.12],
            [thump(52, 0.14, 150), 2.1, 0.07],
            [grind(0.5, 480, t => min(1, t / 0.02) * exp(-t / 0.13), v + 3299), 1.9, 0.08],
          ),
          4,
        ),
        0.15,
        1.2,
        0.35,
        950,
      ),
  },
  /** It throws itself at him: the legs let go all at once, and it lands at 0.55. */
  reaperLeap: {
    takes: 1,
    level: -15,
    moves: [
      [0, -1],
      [0.12, -7],
      [0.5, -5],
      [0.545, -7],
      [0.55, 0],
      [0.75, -5],
      [1.3, -10],
    ],
    soft: 0.42,
    make: () =>
      room(
        warm(
          all(
            1.3,
            [crunch(0.09, 16, 1000, 3301), 1.6],
            [bone(0.3, 3302), 1.1],
            [thump(58, 0.09, 110), 1.4],
            [
              air(
                0.56,
                path([0, 260], [0.3, 760], [0.55, 420]),
                0.6,
                t => pow(min(1, t / 0.4), 1.4) * clamp((0.56 - t) / 0.05, 0, 1),
                3303,
              ),
              2.6,
            ],
            [thump(46, 0.18, 150), 2.3, 0.55],
            ...[0, 0.03, 0.07, 0.1].map((d, i): [Mono, number, number] => [
              bone(0.24 + i * 0.05, 3304 + i),
              1.1 - i * 0.15,
              0.55 + d,
            ]),
            [crunch(0.35, 40, 840, 3309), 1.4, 0.55],
          ),
          4,
        ),
        0.18,
        1.3,
        0.4,
        950,
      ),
  },
  /** It calls the others: the light in its chest opens, everything loose is drawn in and up, for 1.7 seconds. */
  reaperCall: {
    takes: 1,
    level: -17,
    moves: [
      [0, -9],
      [0.9, -8],
      [1.72, 0],
    ],
    deep: true,
    soft: 0.42,
    make: () =>
      warm(
        all(
          1.72,
          [flesh(0.3, 230, 0.09, 3311), 1.3],
          [grind(1.7, 300, t => 0.15 + 0.85 * pow(min(1, t / 1.6), 2) * clamp((1.7 - t) / 0.04, 0, 1), 3312), 2],
          [
            air(1.7, path([0, 160], [1.66, 760]), 0.6, t => pow(t / 1.7, 1.8) * clamp((1.7 - t) / 0.03, 0, 1), 3313),
            2.2,
          ],
          [creak(1.6, t => 14 + 60 * t * t, 420, hold(1.6, 0.3, 0.03), 3314), 1.2],
          [hum(1.7, [62, 65.5, 93], t => pow(min(1, t / 1.5), 1.6) * clamp((1.7 - t) / 0.04, 0, 1), 0.12), 1.3],
        ),
        3.5,
      ),
  },
  /** And lets it go: both blades into the field. The ridge he has to jump runs out from here, so this is the clearest of its sounds. */
  reaperCry: {
    takes: 1,
    level: -14,
    moves: [
      [0, 0],
      [0.15, -2],
      [0.4, -7],
      [1.2, -11],
      [1.8, -16],
    ],
    deep: true,
    soft: 0.45,
    make: () =>
      room(
        warm(
          all(
            1.8,
            [thump(42, 0.26, 160), 2.7],
            [bone(0.2, 3321), 1.7],
            [bone(0.26, 3322), 1.3, 0.04],
            [crunch(0.1, 20, 1100, 3323), 1.9],
            [blast(0.6, 2000, 170, 0.07, 0.16, 3324), 1.5],
            [demon(1.2, 52, 3325, 0.4), 1.3, 0.03],
            [air(1.3, path([0, 680], [1.3, 200]), 0.6, t => min(1, t / 0.05) * exp(-t / 0.4), 3326), 2.3, 0.04],
          ),
          4,
        ),
        0.25,
        1.7,
        0.5,
        950,
      ),
  },
  /** Its fire goes out, its legs fold the wrong way, and it falls to grains. */
  reaperDie: {
    takes: 1,
    level: -14,
    moves: [
      [0, 0],
      [0.2, -5],
      [0.88, -8],
      [0.92, -1],
      [1.1, -6],
      [2, -14],
    ],
    deep: true,
    soft: 0.42,
    make: () =>
      room(
        warm(
          all(
            2.5,
            [crunch(0.12, 24, 1000, 3331), 2],
            [bone(0.19, 3332), 1.6],
            [thump(48, 0.2, 150), 2.3],
            [demon(1, 50, 3333, 0.3), 1.1, 0.04],
            [air(0.9, path([0, 800], [0.9, 130]), 0.6, t => min(1, t / 0.02) * exp(-t / 0.24), 3334), 2.3],
            ...[0.3, 0.42, 0.57, 0.74].map((d, i): [Mono, number, number] => [
              bone(0.22 + ((i * 2) % 4) * 0.05, 3335 + i),
              1 - i * 0.1,
              d,
            ]),
            [thump(40, 0.26, 130), 2.2, 0.92],
            [crunch(1.3, 130, 700, 3340, 1.3), 1.5, 0.92],
          ),
          4,
        ),
        0.25,
        1.7,
        0.6,
        900,
      ),
  },
  /** The mouth's hunters, black glass in packs. One stands up out of the dark: thick glass under strain. */
  hunterWake: {
    takes: 3,
    level: -21,
    soft: 0.42,
    make: v =>
      warm(
        all(
          0.75,
          [creak(0.6, t => 24 + 110 * t, 520 + v * 70, hold(0.6, 0.15, 0.08), v + 3351), 1.4],
          [crunch(0.5, 22, 1050, v + 3354, 0.8), 0.9],
          [bone(0.34 + v * 0.05, v + 3357), 0.8, 0.5],
          [flesh(0.2, 300, 0.05, v + 3360), 0.9, 0.5],
        ),
        3.5,
      ),
  },
  /** It crouches, and its chest splits open. Quiet again before it jumps at 0.58. */
  hunterDraw: {
    takes: 3,
    level: -19,
    moves: [
      [0, 0],
      [0.05, -2],
      [0.3, -5],
      [0.5, -9],
    ],
    lean: true,
    soft: 0.42,
    make: v =>
      warm(
        all(
          0.5,
          [crunch(0.05, 10, 1250 + v * 80, v + 3371), 1.8],
          [flesh(0.34, 320 + v * 40, 0.1, v + 3374), 1.9, 0.02],
          [grind(0.36, 430 + v * 40, t => min(1, t / 0.1) * clamp((0.36 - t) / 0.12, 0, 1), v + 3377), 1.6],
          [thump(70, 0.06, 90), 1],
        ),
        3.5,
      ),
  },
  /** A long low leap, blades first. */
  hunterLeap: {
    takes: 3,
    level: -19,
    lean: true,
    soft: 0.42,
    make: v =>
      warm(
        all(
          0.48,
          [thump(66, 0.07, 120), 1.3],
          [crunch(0.05, 8, 1000, v + 3381), 1.1],
          [
            air(
              0.42,
              path([0, 280], [0.17, 900 + v * 70], [0.42, 300]),
              0.7,
              t => min(1, t / 0.06) * exp(-max(0, t - 0.12) / 0.1),
              v + 3384,
            ),
            3,
          ],
          [grind(0.3, 620, t => min(1, t / 0.05) * exp(-t / 0.08), v + 3387), 1, 0.04],
        ),
        3.5,
      ),
  },
  /** Thick glass breaks, and there was meat in it. */
  hunterDie: {
    takes: 4,
    level: -16.5,
    moves: [
      [0, 0],
      [0.1, -2],
      [0.3, -6],
      [0.6, -10],
    ],
    lean: true,
    soft: 0.45,
    make: v =>
      warm(
        all(
          0.7,
          [crunch(0.06, 16, 1300 - v * 60, v + 3391), 2.1],
          [bone(0.28 + ((v * 3) % 4) * 0.04, v + 3395), 1.3],
          [thump(62 + ((v * 3) % 4) * 4, 0.1, 130), 1.7],
          [flesh(0.3, 270 + v * 20, 0.08, v + 3399), 1.8, 0.01],
          [crunch(0.6, 44, 1000, v + 3403, 1.5), 1, 0.06],
        ),
        4,
      ),
  },
  select: { takes: 1, level: -25, make: () => all(0.1, [crunch(0.05, 4, 1300, 150), 1], [thump(78, 0.02, 50), 0.5]) },
  confirm: {
    takes: 1,
    level: -18,
    make: () =>
      room(
        warm(all(0.5, [crunch(0.18, 18, 950, 151), 1.2], [thump(46, 0.12, 130), 1.6], [iron(0.7, 152, 0.5), 0.4]), 4),
        0.25,
        1,
        0.4,
        1100,
      ),
  },
  /** The Saint has missed with all his strength: he drops, his ribs fall open one after another, and the breath is pressed out of him. */
  slump: {
    takes: 2,
    level: -14.5,
    deep: true,
    soft: 0.25,
    make: v =>
      room(
        warm(
          all(
            2,
            [thump(38, 0.24, 90), 2.2],
            [crunch(0.4, 34, 560, v + 1520), 1.2],
            [bone(0.2 + v * 0.02, v + 1522), 1],
            ...[0.16, 0.27, 0.36, 0.5].map((d, i): [Mono, number, number] => [
              bone(0.3 - i * 0.03, v * 4 + i + 1524),
              0.6 - i * 0.09,
              d,
            ]),
            [thump(46, 0.1, 60), 0.9, 0.36],
            [
              lowpass(
                air(
                  1.7,
                  path([0, 520], [0.5, 380], [1.7, 170]),
                  0.6,
                  t => min(1, t / 0.12) * exp(-max(0, t - 0.35) / 0.42),
                  v + 1532,
                ),
                1000,
              ),
              2.8,
              0.22,
            ],
            [demon(1.2, 36 + v * 3, v + 1534, 0.35), 0.5, 0.24],
          ),
          3,
        ),
        0.2,
        1.4,
        0.4,
        800,
      ),
  },
  /** The Saint is empty: four blows, each heavier, and then its last breath. */
  won: {
    takes: 1,
    level: -12,
    deep: true,
    make: () =>
      room(
        warm(
          all(
            4,
            ...[0, 0.49, 0.98, 1.72].flatMap((t, i): [Mono, number, number][] => [
              [thump(46 - i * 4, 0.13 + i * 0.07, 130), 1.2 + i * 0.35, t],
              [crunch(0.25 + i * 0.25, 20 + i * 34, 900 - i * 80, 153 + i), 0.9 + i * 0.2, t],
              [iron(0.7 - i * 0.12, 158 + i, 0.8 + i * 0.3), 0.3 + i * 0.12, t],
            ]),
            [lowpass(air(2, 300, 0.6, swell(2, 1.2), 163), 800), 1, 1.95],
          ),
          4,
        ),
        0.45,
        2.6,
        1.3,
        1000,
      ),
  },
  /** The hero stays down: a body dropped, a weight set on it, and something breathing close by. */
  lost: {
    takes: 1,
    level: -12,
    deep: true,
    make: () =>
      room(
        warm(
          all(
            3.4,
            [thump(42, 0.2, 110), 1.8],
            [crunch(0.7, 70, 700, 164), 1.3],
            [creak(1, t => 16 + 34 * t, 240, hold(1, 0.1, 0.03), 165), 0.9, 0.5],
            [thump(32, 0.4, 140), 2.2, 1.5],
            [crunch(0.9, 110, 560, 166), 1.4, 1.5],
            [demon(1.6, 34, 167, 0.5), 1, 1.75],
          ),
          4,
        ),
        0.4,
        2.4,
        1.2,
        950,
      ),
  },
};

/** Loud, but never painful: what is louder than -16 comes down by a third of what it is over, so the order between the blows stays, half its edge goes unless it says how much itself, and what it has under 70 Hz is thinned out (in makeSound). */
export const ease = (s: Sound): { level: number; soft?: number } =>
  s.keep || s.level <= -16 ? s : { level: -16 + (s.level + 16) * 0.65, soft: s.soft ?? 0.5 };
/** His own steps and guns, the nuke, the places, the menus, and the scream and laughter after act 3 keep their grit. Everything else is a monster or something a monster does. */
const AS_THEY_WERE =
  /^(shot|jump|land|step|hurt|death|respawn|pickup|dash|winded|claw\w+|vent|checkpoint|gate|warnTide|tide|weight|spark|last|grab|climb|slip|ropeSwing|worldTurn|throatFall|landHalo|flame|rocket|scatter|seeker|nuke\w*|weapon\w+|dry|smear|solid|tunnel|lock|clear|hole\w+|wail|jesters|hurled|dimensions|select|confirm|slump|won|lost|well\w+|hushed|stilled|rush)$/;
/** Takes the flutter out of a finished sound: where its level shivers faster than an ear can follow, it is drawn towards its own slower level, 6 dB at most. Blows keep their front. And a little off the very top. */
const calm = (b: Mono): Mono => {
  const ride = (ms: number) => {
    const k = 1 - exp(-1 / ((ms / 1000) * SR)),
      e = new Float32Array(b.length);
    let a = 0;
    for (let i = 0; i < b.length; i++) e[i] = a += (b[i] * b[i] - a) * k;
    a = e[b.length - 1] ?? 0;
    for (let i = b.length - 1; i >= 0; i--) e[i] = a += (e[i] - a) * k;
    return e;
  };
  const fast = ride(1.5),
    slow = ride(18),
    o = b.map((x, i) => x * pow(clamp((slow[i] + 1e-9) / (fast[i] + 1e-9), 0.25, 4), 0.45)),
    dark = lowpass(o, 2600);
  for (let i = 0; i < o.length; i++) o[i] = dark[i] + (o[i] - dark[i]) * 0.65;
  return o;
};
/** What he shoots with, what he hits and what dies of it has to be told apart from the music at once, and the music fills everything above 2000 Hz. So their blows keep their edge, and only what comes after a blow is dulled: how much of the top there is at the blow, where 1 is all of it. */
const EDGE: [RegExp, number][] = [
  [/^(hit|bone|clotHit)$/, 1.15],
  [/^(rocketBoom|rocket|blocked)$/, 0.8],
  // Not the great ones: they are loud, long and alone, and would be sharp.
  [/^(scatter|seekerHit|lungHurt|(clot|blister|moon)Pop|tickBurst|(gnaw|young|crawl|hunter|stilt|ram)Die)$/, 1.3],
];
/** Lets the top of a sound through for a moment wherever it is struck: where it jumps up to near its loudest. */
const struckAt = (b: Mono): Mono => {
  const o = new Float32Array(b.length),
    up = 1 - exp(-1 / (0.002 * SR)),
    trail = 1 - exp(-1 / (0.05 * SR)),
    gone = exp(-1 / (0.035 * SR));
  let fast = 0,
    slow = 0,
    most = 0,
    last = -SR,
    open = 0;
  const level = b.map(x => (fast += (x * x - fast) * up));
  for (const x of level) most = max(most, x);
  for (let i = 0; i < b.length; i++) {
    if (level[i] > most * 0.45 && level[i] > slow * 4 && i - last > 0.09 * SR) last = i;
    slow += (level[i] - slow) * trail;
    open = i - last < 0.004 * SR ? 1 : open * gone;
    o[i] = open;
  }
  // The edge belongs to the front of the blow, which has begun a little before it is this loud.
  const early = floor(0.003 * SR);
  return o.map((_, i) => o[min(o.length - 1, i + early)]);
};
/** One finished file: trimmed, faded, levelled. */
export function makeSound(name: string, take: number): Mono {
  if (RECORDED[name]) return finish(RECORDED[name](take), ease(SOUNDS[name]).level);
  smooth = !AS_THEY_WERE.test(name);
  const s = SOUNDS[name],
    { level, soft } = ease(s),
    r = random(take * 101 + name.length * 17 + name.charCodeAt(0));
  let b = s.make(take, r);
  const edge = EDGE.find(([who]) => who.test(name))?.[1] ?? 0,
    at = edge ? struckAt(b) : mono(b.length / SR + 0.01);
  if (smooth) b = calm(b);
  smooth = false;
  if (s.moves) {
    const way = path(...s.moves);
    b = b.map((x, i) => x * db(way(i / SR)));
  }
  b = highpass(b, s.lean ? 66 : s.deep ? (level < s.level ? 50 : 32) : 48);
  if (soft) {
    const low = lowpass(b, 1500);
    for (let i = 0; i < b.length; i++) b[i] = low[i] + (b[i] - low[i]) * (soft + max(0, edge - soft) * at[i]);
  }
  const under = lowpass(b, s.deep ? 70 : 105);
  for (let i = 0; i < b.length; i++) b[i] -= under[i] * (s.deep ? (level < s.level ? 0.8 : 0.55) : 0.72);
  const top = peak([b, b]);
  let end = b.length;
  while (end > 480 && abs(b[end - 1]) < top * 0.0015) end--;
  b = b.slice(0, end);
  const f = min(b.length >> 2, 960);
  for (let i = 0; i < f; i++) b[b.length - 1 - i] *= i / f;
  for (let i = 0; i < 24; i++) b[i] *= i / 24;
  scale(b, db(level - punch(b)));
  return peak([b, b]) > db(-1) ? limit([b, b], db(-1), 0.03)[0] : b;
}
/** A minute of the nave with nothing happening in it: breath, far metal, wind in ribs. Loops without a seam. */
export function ambience(seconds: number): [Mono, Mono] {
  const side = (n: number) => {
    const total = seconds + 4,
      b = mono(total),
      r = random(200 + n);
    layer(
      b,
      air(
        total,
        t => 240 + 90 * sin((TAU * t) / 11 + n) + 60 * sin((TAU * t) / 6.7),
        3.5,
        t => 0.5 + 0.5 * pow(sin((PI * t) / 5.5 + n * 0.4), 2),
        201 + n,
      ),
      0.5,
    );
    layer(
      b,
      air(
        total,
        t => 780 + 260 * sin((TAU * t) / 13 + n * 2),
        9,
        t => pow(sin((PI * t) / 9 + n), 4),
        203 + n,
      ),
      0.35,
    );
    layer(b, voice(PATCH.drone, 29, total - 1.5, { seed: 5 + n, cut: 0.8 }), 0.35);
    for (let i = 0; i < 9; i++) {
      const t = 1 + r() * (seconds - 3),
        k = floor(r() * 3);
      layer(
        b,
        lowpass(
          k === 0
            ? anvil(0.3 + r() * 0.3, i)
            : k === 1
              ? bone(0.3 + r() * 0.3, i)
              : throat(1.4, 40 + r() * 20, [240, 600, 1500], swell(1.4, 1.5), { rough: 0.9, breath: 0.7, seed: i + 9 }),
          900,
        ),
        0.12 + r() * 0.12,
        t,
      );
    }
    return b;
  };
  const x: [Mono, Mono] = [side(0), side(1)],
    w = reverb(x, 4, 2200, 1.4, 0.03),
    n = floor(seconds * SR),
    k = 3 * SR;
  return x.map((c, i) => {
    const y = new Float32Array(n + SR);
    const v = (j: number) => c[j] + w[i][j] * 0.7;
    for (let j = 0; j < n; j++) {
      const a = j < k ? sin(((PI / 2) * j) / k) : 1;
      y[j] = v(j) * a + (j < k ? v(j + n) * Math.cos(((PI / 2) * j) / k) : 0);
    }
    for (let j = 0; j < SR; j++) y[n + j] = y[j];
    return scale(y, 0.5);
  }) as [Mono, Mono];
}

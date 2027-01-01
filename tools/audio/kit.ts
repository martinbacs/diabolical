// The one set of instruments every DIABOLICAL track is played on, so they all sound like one machine room.
import {
  SR,
  bell,
  crush,
  layer,
  mono,
  random,
  reverb,
  svf,
  torn,
  warm,
  type Mono,
  type Patch,
  type Stereo,
} from './dsp.ts';
const { PI, sin, exp, pow, min, max } = Math,
  TAU = PI * 2;

// ---- Drums
export function kick(
  o: { low?: number; top?: number; fall?: number; decay?: number; drive?: number; click?: number } = {},
): Mono {
  const { low = 49, top = 260, fall = 0.022, decay = 0.26, drive = 2.2, click = 0.5 } = o,
    b = mono(decay * 2.2),
    r = random(3);
  let p = 0;
  for (let i = 0; i < b.length; i++) {
    const t = i / SR;
    p += (low + (top - low) * exp(-t / fall) + 900 * exp(-t / 0.002)) / SR;
    b[i] = sin(TAU * p) * exp(-pow(t / decay, 1.7)) + click * (r() * 2 - 1) * exp(-t / 0.0025);
  }
  return svf(warm(b, drive), 'hp', 28);
}
const metal = (t: number, base: number) => {
  let y = 0;
  for (const f of [2.053, 3.044, 3.696, 5.227, 5.4, 8]) y += (t * f * base) % 1 < 0.5 ? 1 : -1;
  return y / 6;
};
export function hat(decay: number, base = 131, seed = 1): Mono {
  const b = mono(max(0.06, decay * 4)),
    r = random(seed);
  for (let i = 0; i < b.length; i++) {
    const t = i / SR;
    b[i] = (metal(t, base) * 0.8 + (r() * 2 - 1) * 0.5) * exp(-t / decay) * min(1, t / 0.0006);
  }
  return svf(svf(svf(b, 'hp', 6800), 'hp', 5200), 'lp', 13500);
}
export function snare(o: { tone?: number; decay?: number; noise?: number; drive?: number; seed?: number } = {}): Mono {
  const { tone = 182, decay = 0.13, noise = 0.9, drive = 2.2, seed = 5 } = o,
    body = mono(0.45),
    hiss = mono(0.45),
    r = random(seed);
  let p = 0,
    q = 0;
  for (let i = 0; i < body.length; i++) {
    const t = i / SR,
      k = 1 + 0.9 * exp(-t / 0.011);
    p += (tone * k) / SR;
    q += (tone * 1.72 * k) / SR;
    body[i] = (sin(TAU * p) + 0.5 * sin(TAU * q)) * exp(-t / (decay * 0.62));
    hiss[i] = (r() * 2 - 1) * (exp(-t / decay) + 0.8 * exp(-t / 0.006));
  }
  return svf(crush(warm(layer(body, svf(svf(hiss, 'hp', 900), 'lp', 8200), noise), drive), 11, 27000), 'lp', 10500);
}
export function clap(seed = 7): Mono {
  const b = mono(0.4),
    r = random(seed);
  for (let i = 0; i < b.length; i++) {
    const t = i / SR;
    let e = exp(-t / 0.075) * 0.55;
    for (const s of [0, 0.011, 0.021, 0.034]) if (t >= s) e = max(e, exp(-(t - s) / 0.0045));
    b[i] = (r() * 2 - 1) * e;
  }
  return warm(svf(svf(b, 'bp', 1350, 1.1), 'hp', 600), 3);
}
export function tom(f: number, decay = 0.2): Mono {
  const b = mono(decay * 3),
    r = random(Math.round(f));
  let p = 0;
  for (let i = 0; i < b.length; i++) {
    const t = i / SR;
    p += (f * (1 + 1.1 * exp(-t / 0.03))) / SR;
    b[i] = sin(TAU * p) * exp(-t / decay) + (r() * 2 - 1) * 0.35 * exp(-t / 0.012);
  }
  return crush(warm(b, 2.6), 11, 26000);
}
/** Struck things: a list of ringing modes hit by a burst of noise. Bone, plate, bell, chain. */
export function struck(
  modes: [number, number, number][],
  seconds: number,
  o: { hit?: number; seed?: number; bend?: number; drive?: number } = {},
): Mono {
  const b = mono(seconds),
    r = random(o.seed ?? 1),
    ph = modes.map(() => r() * TAU);
  for (let i = 0; i < b.length; i++) {
    const t = i / SR;
    let y = (r() * 2 - 1) * exp(-t / 0.003) * (o.hit ?? 0.6);
    const k = o.bend ? 1 + o.bend * exp(-t / 0.05) : 1;
    for (let j = 0; j < modes.length; j++) {
      ph[j] += (TAU * modes[j][0] * k) / SR;
      y += sin(ph[j]) * modes[j][2] * exp(-t / modes[j][1]);
    }
    b[i] = y;
  }
  return o.drive ? warm(b, o.drive) : b;
}
export const bone = (f = 1, seed = 1) =>
  struck(
    [
      [820 * f, 0.022, 1],
      [1390 * f, 0.016, 0.7],
      [2310 * f, 0.011, 0.5],
      [3870 * f, 0.007, 0.3],
    ],
    0.16,
    { hit: 0.9, seed, bend: 0.25, drive: 1.6 },
  );
export const anvil = (f = 1, seed = 2) =>
  struck(
    [
      [311 * f, 0.35, 0.6],
      [523 * f, 0.28, 0.7],
      [871 * f, 0.3, 0.8],
      [1327 * f, 0.2, 0.6],
      [2213 * f, 0.16, 0.5],
      [3391 * f, 0.1, 0.4],
      [5077 * f, 0.07, 0.3],
    ],
    1.1,
    { hit: 1, seed, drive: 3 },
  );
export function crash(seconds = 1.8, seed = 11): Mono {
  const b = mono(seconds),
    r = random(seed);
  for (let i = 0; i < b.length; i++) {
    const t = i / SR;
    b[i] = ((r() * 2 - 1) * 0.8 + metal(t, 97) * 0.6) * (exp(-t / (seconds * 0.24)) + 0.6 * exp(-t / 0.03));
  }
  return svf(svf(b, 'hp', 2600), 'lp', 12500);
}
export function ride(seed = 13): Mono {
  const b = mono(0.5),
    r = random(seed);
  for (let i = 0; i < b.length; i++) {
    const t = i / SR;
    b[i] = metal(t, 163) * exp(-t / 0.13) + metal(t, 211) * 0.7 * exp(-t / 0.02) + (r() * 2 - 1) * 0.2 * exp(-t / 0.05);
  }
  return svf(svf(b, 'hp', 4300), 'lp', 12000);
}
/** Air drawn in, ending exactly at the end of the sound. */
export function inhale(seconds: number, from = 400, to = 7000, seed = 17): Mono {
  const b = mono(seconds),
    r = random(seed),
    n = b.length;
  for (let i = 0; i < n; i++) b[i] = (r() * 2 - 1) * pow(i / n, 2.6) * min(1, (n - i) / 200);
  return svf(b, 'bp', t => from * pow(to / from, t / seconds), 0.9);
}

/** Hardcore kick: driven until the tail itself is a note. */
export const HEAVY = { low: 47, top: 380, fall: 0.02, decay: 0.3, drive: 6.5, click: 1.1 };
/** A hard clip and a speaker cabinet, for the chugs. */
export const cabinet = (b: Stereo): Stereo =>
  b.map(x => svf(svf(bell(bell(torn(x, 6), 850, 3, 0.9), 2600, 4, 0.9), 'lp', 5600), 'hp', 105)) as Stereo;
/** A mouth that opens and shuts in time, `beats` to a turn. */
export const mouth =
  (bpm: number, beats: number) =>
  (b: Stereo): Stereo =>
    b.map((x, c) => {
      const t = torn(x, 3.5),
        open = (s: number) => pow(0.5 - 0.5 * Math.cos((TAU * (s - 0.25) * bpm) / 60 / beats + c * 0.5), 1.4),
        a = svf(t, 'bp', s => 260 + 700 * open(s), 2.4),
        e = svf(t, 'bp', s => 900 + 1900 * open(s), 3);
      for (let i = 0; i < a.length; i++) a[i] = a[i] * 1.2 + e[i] + t[i] * 0.25;
      return a;
    }) as Stereo;

/** Through an old sampler. */
export const crushed = (b: Mono) => crush(b, 10, 24000);
/** The snare's cut-off hall: big for a moment, then gone. */
export function gated(b: Stereo, hits: number[], open = 0.2): Stereo {
  const w = reverb(b, 1.6, 6500, 0.8, 0.004),
    g = new Float32Array(b[0].length),
    n = Math.floor(open * SR),
    f = Math.floor(0.035 * SR);
  for (const t of hits) {
    const s = Math.floor(t * SR);
    for (let i = 0; i < n + f && s + i < g.length; i++) g[s + i] = max(g[s + i], i < n ? 1 : 1 - (i - n) / f);
  }
  for (const c of w) for (let i = 0; i < c.length; i++) c[i] *= g[i];
  return w;
}

// ---- Synthesisers
const saw = (cents = 0, level = 1, semi = 0) => ({ wave: 'saw' as const, cents, level, semi }),
  pulse = (width = 0.5, cents = 0, level = 1, semi = 0, pwm = 0) => ({
    wave: 'pulse' as const,
    width,
    cents,
    level,
    semi,
    pwm,
  });
export const PATCH = {
  /** Zone bass: round, rubbery, warm. */
  bass: {
    osc: [saw(-5, 0.8), pulse(0.38, 6, 0.6), { wave: 'sine', level: 0.55 }],
    cutoff: 190,
    open: 2.7,
    res: 0.42,
    drive: 2,
    track: 0.35,
    amp: { a: 0.002, d: 0.32, s: 0.55, r: 0.07 },
    filter: { a: 0.001, d: 0.2, s: 0.12, r: 0.08 },
  },
  /** Boss bass: the same voice with its teeth out. */
  fang: {
    osc: [saw(-8, 0.9), saw(9, 0.7), pulse(0.3, 0, 0.6), { wave: 'sine', level: 0.5 }],
    cutoff: 260,
    open: 3.3,
    res: 0.5,
    drive: 3.4,
    track: 0.3,
    amp: { a: 0.001, d: 0.2, s: 0.5, r: 0.035 },
    filter: { a: 0.001, d: 0.12, s: 0.14, r: 0.04 },
  },
  /** Two saws grinding against each other. The mix sweeps a mouth across it. */
  growl: {
    osc: [saw(-19, 0.8), saw(17, 0.8), pulse(0.22, 0, 0.6, 12)],
    cutoff: 700,
    open: 2.2,
    res: 0.3,
    drive: 4,
    track: 0.4,
    amp: { a: 0.002, d: 0.3, s: 0.7, r: 0.04 },
    filter: { a: 0.002, d: 0.18, s: 0.35, r: 0.05 },
  },
  /** Power chord, choked with the palm. Torn apart by the mix. */
  chug: {
    osc: [saw(-7, 0.8), saw(8, 0.8), saw(0, 0.75, 7.02), saw(4, 0.5, 12)],
    cutoff: 900,
    open: 2.4,
    res: 0.12,
    drive: 3,
    track: 0.3,
    amp: { a: 0.001, d: 0.16, s: 0.25, r: 0.03 },
    filter: { a: 0.001, d: 0.09, s: 0.2, r: 0.03 },
  },
  /** The voice that carries the tunes in every track. */
  lead: {
    osc: [pulse(0.34, -4, 0.8, 0, 0.1), saw(5, 0.7), pulse(0.5, 0, 0.35, -12)],
    cutoff: 900,
    open: 1.9,
    res: 0.24,
    drive: 1.6,
    track: 0.5,
    vibrato: 0.13,
    amp: { a: 0.006, d: 0.5, s: 0.62, r: 0.16 },
    filter: { a: 0.004, d: 0.4, s: 0.4, r: 0.2 },
  },
  /** The same tune screamed. */
  scream: {
    osc: [{ wave: 'saw', level: 0.9, sync: 2.02 }, saw(-9, 0.7), saw(10, 0.6), pulse(0.4, 0, 0.4, -12)],
    cutoff: 1500,
    open: 1.8,
    res: 0.22,
    drive: 2.6,
    track: 0.5,
    vibrato: 0.2,
    amp: { a: 0.003, d: 0.4, s: 0.65, r: 0.1 },
    filter: { a: 0.002, d: 0.3, s: 0.45, r: 0.1 },
  },
  arp: {
    osc: [saw(-6, 0.7), pulse(0.25, 7, 0.7)],
    cutoff: 520,
    open: 2.8,
    res: 0.5,
    drive: 1.5,
    track: 0.5,
    amp: { a: 0.001, d: 0.15, s: 0.05, r: 0.09 },
    filter: { a: 0.001, d: 0.1, s: 0.05, r: 0.08 },
  },
  pad: {
    osc: [saw(-11, 0.6), saw(10, 0.6), pulse(0.5, 0, 0.4, 0, 0.3)],
    cutoff: 620,
    open: 0.8,
    res: 0.1,
    drive: 1.1,
    track: 0.3,
    drift: 0.09,
    amp: { a: 0.45, d: 2, s: 0.8, r: 0.9 },
    filter: { a: 1.2, d: 2, s: 0.7, r: 0.9 },
  },
  /** Cracked glass bell. */
  bell: {
    osc: [
      { wave: 'sine', level: 1 },
      { wave: 'sine', level: 0.35, semi: 12.13 },
    ],
    fm: { ratio: 3.51, index: 2.6, decay: 0.35 },
    cutoff: 6500,
    res: 0,
    drive: 1,
    track: 0,
    amp: { a: 0.001, d: 1.1, s: 0, r: 0.6 },
  },
  stab: {
    osc: [saw(-13, 0.7), saw(12, 0.7), pulse(0.5, 0, 0.5)],
    cutoff: 420,
    open: 3.2,
    res: 0.3,
    drive: 2.4,
    track: 0.3,
    amp: { a: 0.001, d: 0.24, s: 0.1, r: 0.09 },
    filter: { a: 0.001, d: 0.15, s: 0.05, r: 0.08 },
  },
  /** Something very large breathing below the floor. */
  drone: {
    osc: [saw(-14, 0.6), saw(13, 0.6), pulse(0.2, 0, 0.3, 7.02, 0.12)],
    noise: 0.12,
    cutoff: 150,
    open: 1.5,
    res: 0.35,
    drive: 2.2,
    track: 0.1,
    drift: 0.16,
    amp: { a: 1.2, d: 4, s: 0.9, r: 1.4 },
    filter: { a: 3, d: 3, s: 0.4, r: 1.4 },
  },
} satisfies Record<string, Patch>;
export type Instrument = keyof typeof PATCH;

// The instruments' building blocks: oscillators, filters, envelopes, effects and meters. Plain arithmetic on
// arrays, run in Node while developing. Nothing here is shipped. All randomness is seeded, so a render repeats exactly.
export const SR = 48000;
export type Mono = Float32Array;
export type Stereo = [Mono, Mono];
const { PI, sin, cos, tan, tanh, exp, abs, min, max, floor, pow, sqrt, log10 } = Math,
  TAU = PI * 2;

export function random(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const hz = (note: number) => 440 * pow(2, (note - 69) / 12);
export const db = (v: number) => pow(10, v / 20);
export const mono = (seconds: number): Mono => new Float32Array(Math.ceil(seconds * SR));
export const stereo = (seconds: number): Stereo => [mono(seconds), mono(seconds)];
export const clamp = (v: number, a: number, b: number) => max(a, min(b, v));
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;

/** Adds a mono sound to a stereo stem. */
export function put(to: Stereo, from: Mono, at: number, gain = 1, pan = 0) {
  const s = Math.round(at * SR),
    l = gain * cos(((pan + 1) * PI) / 4) * Math.SQRT2,
    r = gain * sin(((pan + 1) * PI) / 4) * Math.SQRT2;
  for (let i = max(0, -s); i < from.length && s + i < to[0].length; i++) {
    to[0][s + i] += from[i] * l;
    to[1][s + i] += from[i] * r;
  }
}
export function add(to: Stereo, from: Stereo, gain = 1, at = 0) {
  const s = Math.round(at * SR);
  for (let c = 0; c < 2; c++)
    for (let i = 0; i < from[c].length && i + s < to[c].length; i++) to[c][i + s] += from[c][i] * gain;
  return to;
}
export function layer(to: Mono, from: Mono, gain = 1, at = 0) {
  const s = Math.round(at * SR);
  for (let i = 0; i < from.length && i + s < to.length; i++) to[i + s] += from[i] * gain;
  return to;
}
export function scale<T extends Mono | Stereo>(b: T, g: number): T {
  for (const c of (b instanceof Float32Array ? [b] : b) as Mono[]) for (let i = 0; i < c.length; i++) c[i] *= g;
  return b;
}
export const each = (b: Stereo, f: (c: Mono) => Mono): Stereo => [f(b[0]), f(b[1])];
export const reverse = (b: Mono) => b.slice().reverse();

// ---- Filters
/** Two-pole state-variable filter. The frequency can follow a function of time. */
export function svf(b: Mono, kind: 'lp' | 'hp' | 'bp', f: number | ((t: number) => number), q = 0.707): Mono {
  const out = new Float32Array(b.length);
  let a = 0,
    c = 0,
    g = 0,
    k = 1 / q;
  for (let i = 0; i < b.length; i++) {
    if (!(i & 15)) g = tan((PI * clamp(typeof f === 'number' ? f : f(i / SR), 10, SR * 0.47)) / SR);
    const h = (b[i] - (g + k) * a - c) / (1 + g * (g + k)),
      bp = g * h + a,
      lp = g * bp + c;
    a = g * h + bp;
    c = g * bp + lp;
    out[i] = kind === 'lp' ? lp : kind === 'hp' ? h : bp * k;
  }
  return out;
}
/** Bell equaliser. */
export function bell(b: Mono, f: number, gain: number, q = 0.8): Mono {
  const p = svf(b, 'bp', f, q),
    g = db(gain) - 1,
    o = new Float32Array(b.length);
  for (let i = 0; i < b.length; i++) o[i] = b[i] + p[i] * g;
  return o;
}

/** Four-pole transistor-style ladder with a saturating input. One per voice. */
export class Ladder {
  private s = [0, 0, 0, 0];
  private g = 0;
  private G = 0;
  private b = 0;
  private k = 0;
  set(f: number, res: number) {
    this.g = tan((PI * clamp(f, 15, SR * 0.94)) / (SR * 2));
    this.G = this.g / (1 + this.g);
    this.b = 1 / (1 + this.g);
    this.k = res * 4;
  }
  run(x: number) {
    this.half(x);
    return this.half(x);
  }
  private half(x: number) {
    const { s, G, b, k } = this,
      S = b * (G * G * G * s[0] + G * G * s[1] + G * s[2] + s[3]);
    let u = tanh((x * (1 + k * 0.45) - k * S) / (1 + k * G * G * G * G));
    for (let i = 0; i < 4; i++) {
      const v = (u - s[i]) * G,
        y = v + s[i];
      s[i] = y + v;
      u = y;
    }
    return u;
  }
}

// ---- Voices
export interface Env {
  a: number;
  d: number;
  s: number;
  r: number;
}
/** Curved attack, decay, sustain and release, like a charging capacitor. */
export const env = (e: Env, t: number, held: number): number => {
  const on = (u: number) => (u < e.a ? 1 - pow(1 - u / e.a, 1.6) : e.s + (1 - e.s) * exp(-(u - e.a) / (e.d * 0.4)));
  return t < held ? on(t) : on(held) * exp(-(t - held) / (e.r * 0.25));
};
export interface Osc {
  wave: 'saw' | 'pulse' | 'tri' | 'sine';
  semi?: number;
  cents?: number;
  level?: number;
  width?: number;
  pwm?: number;
  sync?: number;
}
export interface Patch {
  osc: Osc[];
  /** Every note starts at the same point of the wave, so each one hits equally hard. */
  lock?: boolean;
  noise?: number;
  cutoff: number;
  track?: number;
  open?: number;
  res?: number;
  drive?: number;
  amp: Env;
  filter?: Env;
  vibrato?: number;
  drift?: number;
  fm?: { ratio: number; index: number; decay: number };
}
const blep = (p: number, d: number) => {
  if (p < d) {
    const t = p / d;
    return t + t - t * t - 1;
  }
  if (p > 1 - d) {
    const t = (p - 1) / d;
    return t * t + t + t + 1;
  }
  return 0;
};

/** One note of a subtractive synthesiser: drifting oscillators, saturating ladder filter, two envelopes. */
export function voice(
  p: Patch,
  note: number,
  held: number,
  o: { vel?: number; cut?: number; from?: number; glide?: number; seed?: number; bend?: (t: number) => number } = {},
): Mono {
  const out = mono(held + p.amp.r),
    r = random((o.seed ?? 1) * 7919 + note * 31),
    lad = new Ladder(),
    vel = o.vel ?? 1,
    F = p.filter ?? p.amp,
    dr = p.drive ?? 1;
  const ph = p.osc.map(() => (p.lock ? (r(), 0) : r())),
    sp = p.osc.map(() => 0),
    base = p.osc.map(q => (q.semi ?? 0) + (q.cents ?? 0) / 100),
    wob = p.osc.map(() => [r() * TAU, 0.2 + r() * 0.5, r() * TAU, 2 + r() * 3]);
  let inc = p.osc.map(() => 0),
    mod = 0,
    step = 0,
    level = 0,
    next = env(p.amp, 0, held);
  for (let i = 0; i < out.length; i++) {
    const t = i / SR;
    if (!(i & 7)) {
      level = next;
      next = env(p.amp, t + 8 / SR, held);
    }
    if (!(i & 15)) {
      const g = o.from === undefined ? note : note + (o.from - note) * exp(-t / (o.glide ?? 0.05)),
        v = (p.vibrato ?? 0) * sin(TAU * 5.3 * t) * clamp((t - 0.18) * 4, 0, 1),
        n = g + v + (o.bend?.(t) ?? 0);
      inc = p.osc.map(
        (_, j) =>
          hz(
            n +
              base[j] +
              (p.drift ?? 0.04) * (sin(wob[j][0] + TAU * wob[j][1] * t) + 0.3 * sin(wob[j][2] + TAU * wob[j][3] * t)),
          ) / SR,
      );
      step = hz(n) / SR;
      lad.set(
        p.cutoff *
          (o.cut ?? 1) *
          pow(2, (p.open ?? 0) * env(F, t, held) * (0.4 + 0.6 * vel) + ((p.track ?? 0.3) * (n - 48)) / 12),
        p.res ?? 0,
      );
    }
    let x = p.noise ? (r() * 2 - 1) * p.noise : 0,
      fm = 0;
    if (p.fm) {
      mod += step * p.fm.ratio;
      fm = (sin(TAU * mod) * p.fm.index * exp(-t / p.fm.decay)) / TAU;
    }
    for (let j = 0; j < p.osc.length; j++) {
      const q = p.osc[j],
        d = inc[j];
      let f = (ph[j] += d);
      if (f >= 1) {
        f -= 1;
        ph[j] = f;
        sp[j] = 0;
      }
      let y = 0;
      if (q.wave === 'saw') {
        if (q.sync) {
          const k = q.sync * (1 + 0.9 * env(F, t, held)),
            z = (f * k) % 1;
          y = z * 2 - 1 - blep(z, d * k);
        } else y = f * 2 - 1 - blep(f, d);
      } else if (q.wave === 'pulse') {
        const w = clamp((q.width ?? 0.5) + (q.pwm ?? 0) * sin(TAU * 0.37 * t + wob[j][0]), 0.06, 0.94),
          g = (f + 1 - w) % 1;
        y = (f < w ? 1 : -1) + blep(f, d) - blep(g, d) + 1 - 2 * w;
      } else if (q.wave === 'tri') y = 1 - 4 * abs(((f + 0.25) % 1) - 0.5);
      else y = sin(TAU * (f + fm));
      x += y * (q.level ?? 1);
    }
    out[i] = (lad.run(x * dr * 0.5) / sqrt(dr)) * (level + ((next - level) * (i & 7)) / 8) * (0.35 + 0.65 * vel);
  }
  return out;
}

// ---- Colour
const FIR = (() => {
  const n = 63,
    h: number[] = [];
  for (let i = 0; i < n; i++) {
    const x = i - 31,
      w = 0.42 - 0.5 * cos((TAU * i) / 62) + 0.08 * cos((2 * TAU * i) / 62);
    h.push((x ? sin(PI * x * 0.23) / (PI * x) : 0.23) * w);
  }
  const s = h.reduce((a, b) => a + b);
  return h.map(v => v / s);
})();
/** Runs a curve at four times the sample rate, so distortion adds harmonics and not digital whistling. */
export function shape(b: Mono, curve: (x: number) => number): Mono {
  const out = new Float32Array(b.length),
    up = new Float32Array(64),
    dn = new Float32Array(64);
  let u = 0,
    d = 0;
  for (let i = 0; i < b.length + 16; i++) {
    let y = 0;
    for (let k = 0; k < 4; k++) {
      up[(u = (u + 1) & 63)] = k ? 0 : (b[i] ?? 0) * 4;
      let x = 0;
      for (let j = (4 - k) % 4 ? k : 0; j < 63; j += 4) x += FIR[j] * up[(u - j) & 63];
      dn[(d = (d + 1) & 63)] = curve(x);
    }
    for (let j = 0; j < 63; j++) y += FIR[j] * dn[(d - j) & 63];
    if (i >= 15) out[i - 15] = y;
  }
  return out;
}
/** Valve-like: warm and slightly lopsided. */
export const warm = (b: Mono, k: number, skew = 0.12) => {
  const z = tanh(skew * k);
  return dc(shape(b, x => (tanh((x + skew) * k) - z) / tanh(k)));
};
/** Hard and torn. */
export const torn = (b: Mono, k: number) =>
  shape(b, x => {
    const v = x * k;
    return clamp(v / (1 + abs(v) * 0.35) + 0.18 * sin(v * 2.4), -1, 1);
  });
export const dc = (b: Mono) => {
  let x1 = 0,
    y = 0;
  const o = new Float32Array(b.length);
  for (let i = 0; i < b.length; i++) {
    y = b[i] - x1 + 0.9985 * y;
    x1 = b[i];
    o[i] = y;
  }
  return o;
};
/** An early sampler: few levels, slow clock. */
export function crush(b: Mono, bits: number, rate: number): Mono {
  const o = new Float32Array(b.length),
    q = pow(2, bits - 1);
  let h = 0,
    p = 1;
  for (let i = 0; i < b.length; i++) {
    p += rate / SR;
    if (p >= 1) {
      p -= 1;
      h = Math.round(b[i] * q) / q;
    }
    o[i] = h;
  }
  return o;
}

// ---- Space
export function chorus(b: Stereo, depth = 0.0025, rate = 0.5, wet = 0.5): Stereo {
  return b.map((c, n) => {
    const o = new Float32Array(c.length);
    for (let i = 0; i < c.length; i++) {
      const d = (0.007 + depth * (abs((((i / SR) * rate + n * 0.5) % 1) * 2 - 1) * 2 - 1)) * SR,
        k = i - d,
        j = floor(k);
      o[i] = c[i] * (1 - wet * 0.4) + (j >= 0 ? mix(c[j], c[j + 1] ?? 0, k - j) : 0) * wet;
    }
    return o;
  }) as Stereo;
}
/** Echo that crosses from side to side and gets darker and thinner each time. */
export function echo(b: Stereo, time: number, back = 0.45, lp = 2600, hp = 350): Stereo {
  const n = Math.round(time * SR),
    o: Stereo = [new Float32Array(b[0].length), new Float32Array(b[0].length)],
    line: Stereo = [new Float32Array(n), new Float32Array(n)],
    a = [0, 0],
    z = [0, 0],
    kl = 1 - exp((-TAU * lp) / SR),
    kh = 1 - exp((-TAU * hp) / SR);
  for (let i = 0; i < b[0].length; i++) {
    const j = i % n,
      y = [line[0][j], line[1][j]];
    for (let c = 0; c < 2; c++) {
      a[c] += (y[c] - a[c]) * kl;
      z[c] += (a[c] - z[c]) * kh;
      o[c][i] = tanh(a[c] - z[c]);
    }
    line[0][j] = (b[0][i] + b[1][i]) * 0.5 + o[1][i] * back;
    line[1][j] = o[0][i] * (back + 0.3);
  }
  return o;
}
/** Eight cross-fed delay lines: a hall that can be made small, large, dark or frozen. */
export function reverb(b: Stereo, seconds = 2, damp = 4000, size = 1, pre = 0.02): Stereo {
  const len = [1433, 1601, 1867, 2053, 2251, 2399, 2687, 2903].map(v => floor((v * size * SR) / 44100)),
    lines = len.map(n => new Float32Array(n + 64)),
    pos = len.map(() => 0),
    lp = len.map(() => 0),
    g = len.map(n => pow(10, (-3 * n) / SR / seconds)),
    k = 1 - exp((-TAU * damp) / SR),
    N = b[0].length,
    o: Stereo = [new Float32Array(N), new Float32Array(N)],
    P = floor(pre * SR),
    v = new Float32Array(8);
  const ap = [142, 107, 379, 277].map(n => ({ b: new Float32Array(floor((n * SR) / 44100)), i: 0 })),
    diff = (x: number, q: (typeof ap)[0]) => {
      const y = q.b[q.i],
        w = x - y * 0.65;
      q.b[q.i] = w;
      q.i = (q.i + 1) % q.b.length;
      return y + w * 0.65;
    };
  for (let i = 0; i < N; i++) {
    let l = i >= P ? b[0][i - P] : 0,
      r = i >= P ? b[1][i - P] : 0;
    l = diff(diff(l, ap[0]), ap[1]);
    r = diff(diff(r, ap[2]), ap[3]);
    let sum = 0;
    for (let j = 0; j < 8; j++) {
      const L = lines[j].length,
        m = j < 4 ? 8 + 7 * sin((TAU * (0.3 + j * 0.13) * i) / SR + j) : 0,
        q = pos[j] - len[j] - m + L * 2,
        f = floor(q),
        x = mix(lines[j][f % L], lines[j][(f + 1) % L], q - f);
      lp[j] += (x - lp[j]) * k;
      v[j] = lp[j] * g[j];
      sum += v[j];
    }
    for (let j = 0; j < 8; j++) {
      lines[j][pos[j]] = v[j] - sum * 0.25 + (j & 1 ? r : l) * 0.5;
      pos[j] = (pos[j] + 1) % lines[j].length;
    }
    o[0][i] = v[0] - v[2] + v[4] - v[6];
    o[1][i] = v[1] - v[3] + v[5] - v[7];
  }
  return o;
}

// ---- Dynamics and meters
/** Turns a stem down by `depth` at each time and lets it breathe back. */
export function duck(b: Stereo, times: number[], depth: number, release: number) {
  const n = b[0].length,
    g = new Float32Array(n).fill(1);
  for (const t of times) {
    const s = floor(t * SR),
      a = 96;
    for (let i = -a; i < release * 5 * SR && s + i < n; i++)
      if (s + i >= 0) {
        const v = i < 0 ? 1 - depth * (1 + i / a) : 1 - depth * exp(-pow(i / SR / release, 1.5));
        if (v < g[s + i]) g[s + i] = v;
      }
  }
  for (const c of b) for (let i = 0; i < n; i++) c[i] *= g[i];
  return b;
}
/** Slow bus compressor. */
export function glue(b: Stereo, threshold: number, ratio: number, attack = 0.02, release = 0.18): Stereo {
  const ka = 1 - exp(-1 / attack / SR),
    kr = 1 - exp(-1 / release / SR),
    key = each(b, c => svf(c, 'hp', 110));
  let e = 0;
  const o: Stereo = [new Float32Array(b[0].length), new Float32Array(b[0].length)];
  for (let i = 0; i < b[0].length; i++) {
    const x = max(abs(key[0][i]), abs(key[1][i]));
    e += (x - e) * (x > e ? ka : kr);
    const over = 20 * log10(max(e, 1e-6)) - threshold,
      g = over > 0 ? db(-over * (1 - 1 / ratio)) : 1;
    o[0][i] = b[0][i] * g;
    o[1][i] = b[1][i] * g;
  }
  return o;
}
/** Looks 4 ms ahead, so peaks never pass the ceiling. */
export function limit(b: Stereo, ceiling: number, release = 0.08): Stereo {
  const n = b[0].length,
    L = 192,
    need = new Float32Array(n + L).fill(1),
    kr = 1 - exp(-1 / release / SR),
    o: Stereo = [new Float32Array(n), new Float32Array(n)],
    q = new Int32Array(n + L);
  let h = 0,
    tl = 0,
    g = 1,
    sum = L;
  const box = new Float32Array(L).fill(1);
  for (let i = 0; i < n; i++) {
    const m = max(
      abs(b[0][i]),
      abs(b[1][i]),
      i ? abs(b[0][i] + b[0][i - 1]) * 0.52 : 0,
      i ? abs(b[1][i] + b[1][i - 1]) * 0.52 : 0,
    );
    need[i] = m > ceiling ? ceiling / m : 1;
  }
  for (let i = 0; i < n + L; i++) {
    while (tl > h && need[q[tl - 1]] >= need[i]) tl--;
    q[tl++] = i;
    while (q[h] <= i - L) h++;
    const w = need[q[h]];
    g = w < g ? w : g + (w - g) * kr;
    sum += g - box[i % L];
    box[i % L] = g;
    const j = i - L + 1;
    if (j >= 0 && j < n) {
      const v = sum / L;
      o[0][j] = b[0][j] * v;
      o[1][j] = b[1][j] * v;
    }
  }
  return o;
}
/** Loudness as broadcasters measure it (ITU-R BS.1770, gated), in LUFS. */
export function loudness(b: Stereo): number {
  const k = b.map(c => svf(shelf(c), 'hp', 38, 0.5)),
    W = floor(0.4 * SR),
    H = floor(0.1 * SR),
    p: number[] = [];
  for (let s = 0; s + W <= b[0].length; s += H) {
    let e = 0;
    for (const c of k) for (let i = s; i < s + W; i += 1) e += c[i] * c[i];
    p.push(e / W);
  }
  const lv = (e: number) => -0.691 + 10 * log10(max(e, 1e-12)),
    avg = (a: number[]) => a.reduce((x, y) => x + y, 0) / max(1, a.length),
    a = p.filter(e => lv(e) > -70);
  if (!a.length) return -99;
  const gate = lv(avg(a)) - 10;
  return lv(avg(a.filter(e => lv(e) > gate)));
}
/** Loudness of the loudest tenth of a second: how hard a short sound lands. */
export function punch(b: Mono): number {
  const k = svf(shelf(b), 'hp', 38, 0.5),
    W = SR / 10;
  let e = 0,
    m = 0;
  for (let i = 0; i < k.length; i++) {
    e += k[i] * k[i] - (i >= W ? k[i - W] ** 2 : 0);
    m = max(m, e);
  }
  return -0.691 + 10 * log10(max((2 * m) / W, 1e-12));
}
const shelf = (c: Mono) => {
  const h = svf(c, 'hp', 1500, 0.707),
    o = new Float32Array(c.length);
  for (let i = 0; i < c.length; i++) o[i] = c[i] + h[i] * 0.585;
  return o;
};
export const peak = (b: Stereo) => {
  let m = 0;
  for (const c of b) for (let i = 0; i < c.length; i++) m = max(m, abs(c[i]));
  return m;
};
export function wav(b: Stereo | Mono): Buffer {
  const ch = b instanceof Float32Array ? [b] : b,
    n = ch[0].length,
    c = ch.length,
    o = Buffer.alloc(44 + n * c * 2),
    r = random(9);
  o.write('RIFF', 0);
  o.writeUInt32LE(36 + n * c * 2, 4);
  o.write('WAVEfmt ', 8);
  o.writeUInt32LE(16, 16);
  o.writeUInt16LE(1, 20);
  o.writeUInt16LE(c, 22);
  o.writeUInt32LE(SR, 24);
  o.writeUInt32LE(SR * c * 2, 28);
  o.writeUInt16LE(c * 2, 32);
  o.writeUInt16LE(16, 34);
  o.write('data', 36);
  o.writeUInt32LE(n * c * 2, 40);
  for (let i = 0; i < n; i++)
    for (let j = 0; j < c; j++)
      o.writeInt16LE(
        clamp(Math.round(ch[j][i] * 32767 + (ch[j][i] ? r() - r() : 0)), -32768, 32767),
        44 + (i * c + j) * 2,
      );
  return o;
}

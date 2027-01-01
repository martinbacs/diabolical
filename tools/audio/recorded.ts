// The few sounds made from real recordings, played slowly and without distortion: the small monster's death, which the game's owner called perfect, and act 3's cattle.
// Where the recordings come from: recordings/SOURCES.md.
import { execFileSync } from 'node:child_process';
import { bone, struck } from './kit.ts';
import { SR, db, layer, mono, peak, punch, random, reverb, scale, svf, type Mono } from './dsp.ts';
const { abs, floor, max, min } = Math;
const all = (sec: number, ...parts: [Mono, number, number?][]) => {
  const b = mono(sec);
  for (const [p, g, t] of parts) layer(b, p, g, t ?? 0);
  return b;
};
const lp = (b: Mono, f: number) => svf(b, 'lp', f),
  hp = (b: Mono, f: number) => svf(b, 'hp', f);
const room = (b: Mono, wet: number, sec: number, tail: number, dark: number, size = 1) => {
  const x = new Float32Array(b.length + floor(tail * SR));
  x.set(b);
  const w = reverb([x, x], sec, dark, size, 0.012);
  for (let i = 0; i < x.length; i++) x[i] += (w[0][i] + w[1][i]) * 0.5 * wet;
  return x;
};
const shelf = new Map<string, Mono>();
const load = (name: string): Mono => {
  let b = shelf.get(name);
  if (!b) {
    const f = new URL(`./recordings/${name}.mp3`, import.meta.url).pathname;
    b = new Float32Array(
      new Uint8Array(
        execFileSync('ffmpeg', ['-v', 'error', '-i', f, '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-'], {
          maxBuffer: 1 << 28,
        }),
      ).buffer,
    );
    shelf.set(name, b);
  }
  return b;
};
/** A recording played slower (a rate under 1 is lower and longer), from a place for a while, with soft ends. */
export const tape = (name: string, rate: number, from = 0, len = 99, up = 0.004, down = 0.08): Mono => {
  const x = load(name);
  let m = 0;
  for (const v of x) m = max(m, abs(v));
  if (!from) {
    while (abs(x[floor(from)]) < m * 0.06) from++;
    from = max(0, from / SR - 0.002);
  }
  const n = floor(min(len, (x.length / SR - from) / rate) * SR),
    b = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const j = from * SR + i * rate,
      k = floor(j),
      u = j - k,
      t = i / SR;
    b[i] = (((x[k] ?? 0) * (1 - u) + (x[k + 1] ?? 0) * u) / m) * min(1, t / up) * min(1, (n / SR - t) / down);
  }
  return b;
};
/** What breaks in it: a handful of dry grains of noise in the first moment of a blow, no tone in any of them. Without it the recordings, which are dull, drown in the music. */
/** How loud that is. */
const DRY = 1.5;
const crack = (seed: number, body = 2400): Mono => {
  const b = mono(0.14),
    r = random(seed);
  for (const [t, g] of [
    [0, 1],
    [0.007 + r() * 0.006, 0.7],
    [0.024 + r() * 0.01, 0.5],
    [0.05 + r() * 0.02, 0.3],
  ])
    for (let i = floor(t * SR), k = 0; k < 0.03 * SR && i < b.length; i++, k++)
      b[i] += (r() * 2 - 1) * g * min(1, k / 20) * Math.exp(-k / SR / 0.006);
  return lp(hp(b, body * 0.42), body * 1.5);
};
/** Small bodies: a heavy punch and a dying voice, and over them the crack of what breaks. */
const die = (v: number) =>
  room(
    all(
      1,
      [
        lp(
          all(
            1,
            [tape(`impactPunch_heavy_${v}`, 0.8, 0, 0.6, 0.002, 0.3), 1],
            [tape(['zombie5', 'zombie3', 'zombie5'][v], [0.62, 0.58, 0.52][v], 0, 0.85, 0.03, 0.45), 0.5, 0.03],
          ),
          2800,
        ),
        1,
      ],
      [crack(v + 3401, 1900 + v * 150), DRY],
    ),
    0.25,
    1,
    0.4,
    1000,
  );
export const RECORDED: Record<string, (v: number) => Mono> = {
  enemyDie: die,
};
/** A cow, slowed down. `rate` may change while it plays: what falls, dies. */
const low = (sec: number, rate: (t: number) => number, from: number, up: number, down: number): Mono => {
  const x = tape('cow1', 1, from || 0.06, 1.12 - from, 0.002, 0.05),
    b = mono(sec);
  let j = 0;
  for (let i = 0; i < b.length; i++) {
    const k = floor(j),
      u = j - k,
      t = i / SR;
    b[i] = ((x[k] ?? 0) * (1 - u) + (x[k + 1] ?? 0) * u) * min(1, t / up) * max(0, min(1, (sec - t) / down));
    j += rate(t);
  }
  return b;
};
/** His bell: cracked iron, hung round the neck of something that stands on two legs. */
const bell = (seed: number) =>
  lp(
    struck(
      [
        [171, 0.9, 0.8],
        [263, 0.6, 0.6],
        [408, 0.42, 0.5],
        [655, 0.22, 0.35],
        [1040, 0.09, 0.2],
      ],
      2.4,
      { hit: 0.5, seed },
    ),
    2200,
  );
const fallen = (v: number) => tape(`impactPunch_heavy_${v % 3}`, 0.72, 0, 0.6, 0.002, 0.3);
Object.assign(RECORDED, {
  herd: (v: number) =>
    room(
      lp(
        all(
          2.1,
          [low(1.5, () => 0.66 + v * 0.04, 0, 0.15, 0.5), 0.9],
          [low(1.5, () => 0.52, 0, 0.2, 0.6), 1, 0.45 + v * 0.1],
          [low(1.1, () => 0.8 - v * 0.05, 0, 0.15, 0.5), 0.5, 0.85],
        ),
        850,
      ),
      0.7,
      2.2,
      0.5,
      900,
      1.2,
    ),
  cowDraw: (v: number) =>
    lp(
      low(0.55, t => [0.82, 0.74, 0.9][v] + 0.12 * min(1, t / 0.2), 0.38, 0.03, 0.22),
      1700,
    ),
  cowChop: (v: number) => lp(all(0.45, [fallen(v), 1], [bone(0.3 + v * 0.03, v + 3201), 0.5]), 2400),
  cowDie: (v: number) =>
    room(
      all(
        0.95,
        [
          lp(
            all(
              0.95,
              [fallen(v + 1), 1],
              [low(0.85, t => [0.84, 0.74, 0.92, 0.68][v] * (1 - 0.42 * t), 0.4, 0.03, 0.5), 0.95, 0.03],
            ),
            1700,
          ),
          1,
        ],
        [crack(v + 3411, 1700 + v * 100), DRY * 0.7],
      ),
      0.18,
      0.9,
      0.25,
      1000,
    ),
  kingCome: () =>
    room(
      lp(
        all(
          3.6,
          [low(3.1, t => 0.4 - 0.03 * t, 0, 0.3, 1.1), 1],
          [low(3.1, t => 0.3 - 0.02 * t, 0, 0.4, 1.2), 0.7, 0.05],
          [tape('roar1', 0.5, 0, 3, 0.3, 1.3), 0.3, 0.1],
          [bell(3210), 0.3, 0.1],
          [bell(3211), 0.22, 1.35],
        ),
        1700,
      ),
      0.45,
      2.6,
      0.8,
      900,
      1.3,
    ),
  kingDraw: (v: number) =>
    room(
      lp(
        all(
          0.75,
          [low(0.72, t => 0.5 + v * 0.05 + 0.1 * min(1, t / 0.3), 0.38, 0.03, 0.22), 1],
          [tape('roar1', 0.55 + v * 0.05, 0.3, 0.7, 0.05, 0.3), 0.35],
        ),
        1700,
      ),
      0.15,
      0.9,
      0.2,
      1000,
    ),
  kingChop: (v: number) =>
    room(
      lp(
        all(
          1.1,
          [tape(`impactPunch_heavy_${v}`, 0.5, 0, 1, 0.002, 0.5), 1],
          [tape('impactSoft_heavy_0', 0.42, 0, 1, 0.003, 0.5), 1],
          [bone(0.2, v + 3220), 0.5],
          [bell(v + 3222), 0.14],
        ),
        2000,
      ),
      0.25,
      1.2,
      0.4,
      900,
    ),
  kingDie: () =>
    room(
      lp(
        all(
          3.2,
          [low(2.9, t => 0.5 * (1 - 0.17 * t), 0.2, 0.05, 1.2), 1],
          [tape('impactPunch_heavy_0', 0.5, 0, 1, 0.002, 0.5), 0.9],
          [tape('impactSoft_heavy_0', 0.4, 0, 1.2, 0.003, 0.6), 1.2, 1.7],
          [bell(3230), 0.3, 1.72],
        ),
        1700,
      ),
      0.45,
      2.6,
      0.9,
      900,
      1.3,
    ),
});
/** The last step for a sound in RECORDED: no rumble, its silence cut off, at its level. */
export const finish = (b0: Mono, level: number): Mono => {
  let b = hp(hp(b0, 55), 45);
  const top = peak([b, b]);
  let end = b.length;
  while (end > 480 && abs(b[end - 1]) < top * 0.0015) end--;
  b = b.slice(0, end);
  const f = min(b.length >> 2, 960);
  for (let i = 0; i < f; i++) b[b.length - 1 - i] *= i / f;
  scale(b, db(level - punch(b)));
  const p = peak([b, b]);
  if (p > 0.89) scale(b, 0.89 / p);
  return b;
};

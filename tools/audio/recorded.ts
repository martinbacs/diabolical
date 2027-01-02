// The few sounds made from real recordings, played slowly and without distortion: the small monsters' deaths and attacks, and act 3's cattle.
// Where the recordings come from: recordings/SOURCES.md.
import { execFileSync } from 'node:child_process';
import { bone, struck } from './kit.ts';
import { SR, bell as peq, db, layer, mono, peak, punch, random, reverb, scale, svf, type Mono } from './dsp.ts';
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
/** Blows from real impacts, each over within a tenth of a second: nothing distorted, and no crackle after it. The game's owner chose this step, the softest of three, for what dies and what attacks. */
const CHOSEN = {
  /** Where the top of a blow ends, in Hz. */
  blow: 2600,
  knock: 0.55,
  cut: 0.22,
};
/** To the same strength, so that the numbers of a mix are the mix. */
const even = (b: Mono): Mono => {
  const n = floor(0.03 * SR);
  let e = 0;
  for (let i = 0; i < min(n, b.length); i++) e += b[i] * b[i];
  return scale(b, 0.25 / Math.sqrt(e / n + 1e-9));
};
const short = (b: Mono, sec: number): Mono =>
  b.slice(0, floor(sec * SR)).map((x, i) => x * min(1, (sec * SR - i) / (sec * 0.6 * SR)));
/** A fist into something heavy. */
const fist = (v: number, rate: number, sec: number) =>
  even(short(tape(`impactPunch_heavy_${v % 3}`, rate, 0, 0.4, 0.0005, 0.02), sec));
/** Bone: a dry knock, dead at once. */
const knock = (v: number, rate: number, sec: number) =>
  even(short(tape(`${v % 2 ? 'impactGeneric' : 'impactWood'}_light_${v % 5}`, rate, 0, 0.3, 0.0003, 0.02), sec));
/** A blade through it. */
const cut = (v: number, rate: number, sec: number) =>
  even(short(tape(v % 2 ? 'chopFood1' : 'chop', rate, 0, 0.2, 0.0003, 0.02), sec));
/** Less of what sounds like cardboard, and nothing above where a blow ends. */
const blow = (b: Mono) => peq(hp(lp(b, CHOSEN.blow), 70), 280, -3, 0.7);
const mouth = (b: Mono, top: number) => peq(peq(lp(b, top), 260, -3, 0.7), 1500, 2, 0.6);
/** A body that breaks: one blow and two smaller ones after it. `size` under 1 is a bigger body. */
const fall = (v: number, size = 1): Mono =>
  blow(
    all(
      0.3,
      [fist(v, 0.78 * size, 0.17), 1],
      [knock(v, 0.55 * size, 0.08), CHOSEN.knock],
      [cut(v, 0.7 * size, 0.05), CHOSEN.cut * 1.1],
      [knock(v + 1, 0.66 * size, 0.06), CHOSEN.knock * 0.6, 0.055],
      [cut(v + 1, 0.8 * size, 0.03), CHOSEN.cut * 0.55, 0.056],
      [knock(v + 2, 0.5 * size, 0.07), CHOSEN.knock * 0.4, 0.12],
    ),
  );
/** Something dies: it breaks, and its voice goes out under the blow. */
const dies = (v: number, voice: string, rate: number, sec: number, size = 1, loud = 0.42): Mono =>
  hp(all(sec + 0.12, [fall(v, size), 1], [mouth(tape(voice, rate, 0, sec, 0.02, sec * 0.58), 2400), loud, 0.025]), 65);
/** Something comes at him: a short snarl that begins with a snap of its jaw. */
const snarl = (v: number, voice: string, rate: number, from: number, sec: number, size = 1, loud = 0.6): Mono =>
  hp(
    all(
      sec + 0.06,
      [blow(all(0.15, [knock(v + 1, 0.6 * size, 0.06), CHOSEN.knock], [cut(v, 0.75 * size, 0.04), CHOSEN.cut])), 0.9],
      [mouth(tape(voice, rate, from, sec, 0.008, sec * 0.6), 2800), loud, 0.012],
    ),
    80,
  );
/** Each kind has its own size and throat, so that they can be told apart. */
export const RECORDED: Record<string, (v: number) => Mono> = {
  enemyDie: v => dies(v, ['zombie5', 'zombie3', 'zombie5'][v], [0.66, 0.62, 0.57][v], 0.6),
  enemyDive: v => snarl(v, ['zombie3', 'zombie4'][v], [0.86, 0.9][v], [0.02, 0][v], 0.34),
  enemyShot: v => snarl(v, 'zombie5', [0.98, 1.06, 0.92][v], 0.04, 0.2, 0.9, 0.45),
  enemyWake: v => snarl(v, ['zombie4', 'zombie3', 'zombie4'][v], [0.66, 0.6, 0.58][v], 0, 0.5, 0.75, 0.7),
  // Act 3: what bites is small and quick, what crawls is lower, the hunter is the biggest.
  gnawDie: v => dies(v, v % 2 ? 'zombie3' : 'zombie5', [1, 0.92, 1.08, 0.86, 0.95][v], 0.3, 1.25, 0.34),
  crawlDie: v => dies(v, v % 2 ? 'zombie4' : 'zombie5', [0.8, 0.84, 0.74, 0.76, 0.86][v], 0.4, 1.08, 0.38),
  hunterDie: v => dies(v, v % 2 ? 'zombie4' : 'zombie3', [0.56, 0.58, 0.5, 0.52][v], 0.66, 0.84, 0.46),
  leap: v => snarl(v, 'zombie3', [1.15, 1.25, 1.06][v], 0.03, 0.18, 1.2, 0.5),
  crawlLeap: v => snarl(v, 'zombie4', [1, 1.08, 0.92][v], 0.05, 0.26, 1),
  hunterDraw: v => snarl(v, 'zombie3', [0.62, 0.67, 0.58][v], 0, 0.44, 0.7, 0.7),
  hunterLeap: v => snarl(v, 'zombie4', [0.74, 0.8, 0.7][v], 0.06, 0.34, 0.8),
  // Act 2: what tells him how to dodge (the lash's high and low, the crouch, the lids) keeps its own material. Only the blows and the deaths are these.
  tickBurst: v => dies(v, 'zombie3', [1.1, 1.02][v], 0.26, 1.15, 0.4),
  lashCrack: v =>
    hp(
      blow(
        all(
          0.22,
          [cut(v, 0.95, 0.05), 0.6],
          [knock(v, 0.9, 0.06), 0.7],
          [fist(v, 1, 0.14), 0.9, 0.008],
          [cut(v + 1, 0.6, 0.06), 0.25, 0.05],
        ),
      ),
      70,
    ),
  molarLand: v => hp(all(0.34, [fall(v, 0.72), 1], [fist(v + 1, 0.5, 0.26), 0.6, 0.012]), 60),
  moonThrow: v => snarl(v, 'zombie5', [0.72, 0.66][v], 0.05, 0.3, 0.8, 0.55),
  moonPop: v => hp(all(0.26, [fall(v, 1.1), 1], [cut(v, 0.55, 0.06), 0.2, 0.02]), 65),
  blisterPop: v => dies(v, 'zombie4', [0.52, 0.47][v], 0.7, 0.85, 0.5),
  gluttonSpit: v => snarl(v, 'zombie3', [0.5, 0.46][v], 0, 0.6, 0.6, 0.8),
  implode: v =>
    room(
      hp(
        all(
          1.1,
          [dies(v, 'zombie4', 0.6, 0.46).reverse(), 0.8],
          [fall(v, 0.6), 1.1, 0.58],
          [fist(1, 0.42, 0.36), 0.8, 0.59],
        ),
        55,
      ),
      0.2,
      1,
      0.5,
      900,
    ),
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
        [blow(all(0.15, [knock(v, 0.55, 0.08), CHOSEN.knock], [cut(v, 0.7, 0.05), CHOSEN.cut])), 0.9],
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

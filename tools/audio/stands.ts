// The giant stands up (game/colossus/Stands.ts, same times): four long sounds, mixed from the game's own finished ones, slower and duller, because what makes them is larger and further away.
// The music is cut dead by the last hit, and the wind is all there is until the blow.
import { SR, layer, mono, reverb, svf, type Mono } from './dsp.ts';
import { air, makeSound, path, swell, type Sound } from './sounds.ts';
const { min, max, floor } = Math;
const dull = (b: Mono, f: number) => svf(svf(b, 'lp', f), 'lp', f);
/** Lower and longer. */
const slow = (b: Mono, k: number): Mono => {
  const o = new Float32Array(floor(b.length * k));
  for (let i = 0; i < o.length; i++) {
    const j = i / k,
      n = floor(j);
    o[i] = b[n] + ((b[n + 1] ?? 0) - b[n]) * (j - n);
  }
  return o;
};
/** The size of the place. */
const far = (b: Mono, wet: number): Mono => {
  const x = new Float32Array(b.length + floor(1.8 * SR));
  x.set(b);
  const w = reverb([x, x], 2.6, 1400, 1.4, 0.03);
  return x.map((v, i) => v * (1 - wet * 0.5) + (w[0][i] + w[1][i]) * 0.5 * wet);
};
const ends = (b: Mono, up: number, down: number): Mono =>
  b.map((x, i) => x * min(1, i / SR / up) ** 2 * min(1, (b.length - i) / SR / down) ** 2);
const mixed = (seconds: number, ...parts: [Mono, number, number][]): Mono => {
  const b = mono(seconds);
  for (const [p, t, gain] of parts) layer(b, p.subarray(0, max(0, floor((seconds - t) * SR))), 10 ** (gain / 20), t);
  return ends(b, 0.001, 0.15);
};
const of = (name: string, take = 1, f = 20000) => dull(makeSound(name, take - 1), min(f, 16000));
export const STANDS: Record<string, Sound> = {
  /** It falls together, far off. Near silence, one beat of its heart, and then the strain of something that has not moved for an age. A breath of nothing before the blow. */
  stands: {
    takes: 1,
    level: -15,
    deep: true,
    soft: 0.5,
    rate: 64,
    make: () =>
      mixed(
        4.9,
        [far(of('slump', 1, 1800), 0.5), 0, 0],
        [far(of('weight', 1, 700), 0.4), 0, -6],
        [far(of('giantHeart', 1, 400), 0.3), 2.05, -7],
        [ends(slow(of('giantWake', 1, 1100), 1.25).slice(0, floor(SR * 1.9)), 1.5, 0.12), 2.9, -10],
        [of('rubble', 1, 1500), 3.6, -5],
        [of('rubble', 2, 1500), 4.25, -3],
      ),
  },
  /** One blow, and the air of a whole mountain that rises. At 2.25 its robe tears from top to bottom, and at 3.35 it puts its weight down. */
  standUp: {
    takes: 1,
    level: -11,
    deep: true,
    soft: 0.5,
    rate: 64,
    make: () =>
      mixed(
        4.9,
        [far(of('slam'), 0.45), 0, -1],
        [far(slow(of('blast', 1, 900), 1.35), 0.35), 0, -4],
        [far(ends(slow(of('giantWake', 1, 1300), 1.15).slice(floor(SR * 0.9)), 0.1, 1), 0.4), 0.25, -5],
        [air(3.3, path([0, 210], [1.5, 560], [3.3, 200]), 0.6, swell(3.3, 1.4), 1871), 0.1, -9],
        [far(slow(of('caulTear', 1, 2200), 1.25), 0.4), 2.2, 0],
        [far(of('blastCrack', 2, 1600), 0.4), 2.25, -4],
        [of('rubble', 3, 1600), 2.75, -4],
        [of('rubble', 1, 1400), 3.2, -7],
        [far(of('slam', 2, 420), 0.5), 3.35, -5],
      ),
  },
  /** Its eye opens; then its heart catches, and it roars far up there. */
  standKindle: {
    takes: 1,
    level: -14,
    deep: true,
    soft: 0.5,
    rate: 64,
    make: () =>
      mixed(
        3.9,
        [far(of('eyeOpen', 1, 1500), 0.45), 0, -3],
        [far(ends(of('kindle', 1, 1300), 0.001, 1), 0.35), 0.75, -6],
        [far(ends(slow(of('giantRoar', 1, 1000), 1.25), 0.05, 0.8), 0.55), 0.95, -4],
        ...[1.35, 2.25, 3.15].map((t, i): [Mono, number, number] => [far(of('giantHeart', 1, 420), 0.35), t, -6 - i]),
      ),
  },
  /** The air on the way up to him again, and it has seen him. */
  standLook: {
    takes: 1,
    level: -17,
    deep: true,
    soft: 0.5,
    rate: 64,
    make: () =>
      mixed(
        3.3,
        [air(2.6, path([0, 300], [1.2, 420], [2.6, 220]), 0.6, swell(2.6, 1.6), 1872), 0, -10],
        [far(ends(of('giantGroan', 1, 900), 0.1, 0.1), 0.35), 1.4, -3],
      ),
  },
};

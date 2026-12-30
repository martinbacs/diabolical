// The stand-in music: one tight, dark beat that repeats. Clean kick, a muted low bass, a dry clap, small hats. Nothing else.
// zone.ts and boss.ts play the same beat; the boss only adds pieces. To swap a track, replace that file and keep its section names.
import { SR, bell as eq, each, layer, mono, random, svf, warm, type Mono, type Patch } from './dsp.ts';
import { clap, hat, struck, tom } from './kit.ts';
import type { Channel, Song } from './song.ts';
const { PI, sin, exp, pow } = Math, TAU = 2 * PI, G = 31;
const KICK = (() => { const b = mono(0.32), n = mono(0.32), r = random(5); let p = 0; for (let i = 0; i < b.length; i++) { const t = i / SR; p += (52 + 85 * exp(-t / 0.02) + 230 * exp(-t / 0.004)) / SR; b[i] = sin(TAU * p) * exp(-pow(t / 0.13, 2)); n[i] = (r() * 2 - 1) * exp(-t / 0.0018); } layer(b, svf(svf(n, 'hp', 1500), 'lp', 7000), 1.6); return eq(eq(warm(b, 2, 0.05), 50, -4, 0.8), 105, 4, 0.8); })();
const CLAP: Mono = (() => { const b = svf(clap(), 'lp', 5200); for (let i = 0; i < b.length; i++) b[i] *= exp(-i / SR / 0.09); return b; })();
const HAT = [hat(0.011, 131, 1), hat(0.013, 134, 2)], OPEN = hat(0.05, 127, 4), TICK = struck([[1240, 0.011, 1], [1890, 0.007, 0.5]], 0.07, { hit: 0.4 }), TOM = svf(tom(74, 0.09), 'lp', 900);
/** Round and choked: more a thud with a pitch than a synth. */
const BASS: Patch = { osc: [{ wave: 'sine', level: 1 }, { wave: 'tri', level: 0.8 }, { wave: 'pulse', width: 0.5, level: 0.5 }, { wave: 'tri', level: 0.4, semi: 12 }], lock: true, drift: 0, cutoff: 240, open: 2.1, res: 0.15, drive: 1.8, track: 0.3, amp: { a: 0.002, d: 0.18, s: 0.45, r: 0.035 }, filter: { a: 0.001, d: 0.07, s: 0.05, r: 0.03 } };

export const RIFF = ['--0--0--0-0---0-', '--0--0--0-0---0-', '--0--0--0-0---0-', '--0--0--0-0--1--'];
export const FULL = ['-00-00-00-00-00-', '-00-00-00-00-0-0', '-00-00-00-00-00-', '-00-00-00-00-1-1'];
/** One bar. `weight` 0 is the bare pulse, 4 the end of the boss fight. */
export function bar(s: Song, b: number, weight: number, riff: string) {
  const last = b % 4 === 3; s.beat('kick', KICK, b, weight > 2 && last ? 'x---x---x---x-x-' : 'x---x---x---x---');
  for (let k = 0; k < 16; k++) if (riff[k] !== '-') s.play('bass', BASS, b, k, G + Number(riff[k]), 0.85, { vel: k % 4 === 2 ? 1 : 0.85 });
  s.beat('hat', k => HAT[k & 1], b, weight < 2 ? '--x---x---x---x-' : 'o.x.o.x.o.x.o.x.', 1, -0.12);
  if (weight > 0) s.beat('clap', CLAP, b, '----x-------x---'); if (weight > 0) s.beat('tick', TICK, b, weight > 2 ? '---x--x----x--x-' : '-------x------x-', 1, 0.3);
  if (weight > 1 && last) s.beat('tom', TOM, b, '-----------o-ox-', 1, 0.1); if (weight > 3) s.beat('open', OPEN, b, '--x---x---x---x-', 1, 0.12);
}
export const desk = (): Record<string, Channel> => ({
  kick: { lufs: -15, hp: 36 }, bass: { lufs: -15, duck: 0.8, hp: 44, fx: b => each(b, x => eq(eq(warm(x, 2, 0.1), 52, -5, 0.8), 260, 5, 0.6)) }, clap: { lufs: -23, hall: -15 }, hat: { lufs: -29.5 }, open: { lufs: -29 }, tick: { lufs: -32, hall: -10 }, tom: { lufs: -26, hall: -14 },
});

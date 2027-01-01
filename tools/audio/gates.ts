// "Two Gates", the third zone, where nothing is settled until it is looked at. One muted note goes through two gates, 64
// times on the left while 63 on the right. They drift apart and back, loud where they agree and faint where they don't.
// For now it plays through the whole game: zone.ts and boss.ts are the same tune at the speed of the road and of the bosses.
// It is rendered twice, bar for bar the same. Seen: every hit is one hard hit in one place. Unseen: it is in several
// places at once, soft and smeared. The game fades between the two with the player's gaze.
import { SR, bell as eq, chorus, each, layer, mono, random, svf, warm, type Mono, type Patch } from './dsp.ts';
import { bone, clap, snare as snap } from './kit.ts';
import { crunch, hum } from './sounds.ts';
import type { Channel, Song, Track } from './song.ts';
const { PI, sin, cos, exp, pow, min, max, floor } = Math, TAU = 2 * PI;

// ---- Few sounds, all heavy
const BOOM = (() => { const b = mono(0.95); let p = 0; for (let i = 0; i < b.length; i++) { const t = i / SR; p += (43 + 120 * exp(-t / 0.016) + 320 * exp(-t / 0.004)) / SR; b[i] = sin(TAU * p) * (0.75 * exp(-pow(t / 0.1, 2)) + 0.55 * exp(-t / 0.2)); } layer(b, crunch(0.05, 7, 1300, 3), 0.35); return eq(warm(b, 2, 0.05), 95, 3, 0.8); })();
const SLAB = (() => { const b = mono(0.6); layer(b, snap({ tone: 142, decay: 0.16, noise: 0.7, drive: 2 })); layer(b, clap(11), 0.5, 0.004); layer(b, bone(0.36, 5), 0.6); return eq(svf(warm(b, 1.8), 'lp', 6500), 190, 4, 0.8); })();
const KNOCK = [0, 1, 2].map(i => svf(bone(0.7 + i * 0.16, 30 + i), 'lp', 4200));
const saw = (cents: number, level = 0.8, semi = 0) => ({ wave: 'saw' as const, cents, level, semi });
/** Fat and still: no filter sweep, no melody. */
const MASS: Patch = { osc: [{ wave: 'sine', level: 1.1 }, saw(-9, 0.55), saw(9, 0.55), { wave: 'pulse', width: 0.5, level: 0.4 }], drift: 0.02, cutoff: 260, open: 1.1, res: 0.1, drive: 2.2, track: 0.3, amp: { a: 0.004, d: 0.9, s: 0.8, r: 0.07 }, filter: { a: 0.002, d: 0.25, s: 0.35, r: 0.07 } };
const PLUCK: Patch = { osc: [{ wave: 'tri', level: 1 }, { wave: 'pulse', width: 0.5, level: 0.6 }, saw(0, 0.4)], lock: true, drift: 0, cutoff: 300, open: 2.6, res: 0.18, drive: 2, track: 0.4, amp: { a: 0.001, d: 0.14, s: 0.12, r: 0.04 }, filter: { a: 0.001, d: 0.06, s: 0.05, r: 0.04 } };

/** What a sound is before anyone looks: no edge, only its body. */
const veiled = new Map<Mono, Mono>(); const veil = (x: Mono) => { let v = veiled.get(x); if (!v) { v = svf(svf(x, 'lp', 900), 'lp', 1400); for (let i = 0; i < min(v.length, 1900); i++) v[i] *= pow(i / 1900, 1.5); veiled.set(x, v); } return v; };
class Room {
  private s: Song; private seen: boolean; private r = random(99); constructor(s: Song, seen: boolean) { this.s = s; this.seen = seen; }
  /** Seen: one hit. Unseen: five fainter ones around the place where it would be. */
  hit(name: string, x: Mono, bar: number, step: number, vel = 1, pan = 0, spread = 1) { if (this.seen) return this.s.hit(name, x, bar, step, vel, pan); for (let i = 0; i < 5; i++) this.s.hit(name, veil(x), bar, max(0, step + (i - 2) * 0.42 * spread + (this.r() - 0.5) * 0.3), vel * [0.3, 0.55, 0.7, 0.55, 0.3][i], (i - 2) * 0.4); }
  low(bar: number, step: number, note: number, len: number, o: { bend?: (t: number) => number; vel?: number } = {}) { this.s.play('mass', MASS, bar, step, note, len, this.seen ? o : { ...o, cut: 0.4 }); if (!this.seen) for (const d of [-0.31, 0.27]) this.s.play('mass', MASS, bar, step + 0.5, note + d, len, { cut: 0.35, vel: 0.5, bend: t => 0.12 * sin(t * 5) }); }
}
const desk = (seen: boolean) => (): Record<string, Channel> => seen ? {
  boom: { lufs: -13.5 }, slab: { lufs: -17, hall: -13 }, knock: { lufs: -24, hall: -14 }, left: { lufs: -20.5, hp: 70 }, right: { lufs: -20.5, hp: 70 }, bed: { lufs: -31, hp: 60 },
  mass: { lufs: -16.5, hp: 36, fx: b => each(b, x => eq(eq(warm(x, 1.8, 0.1), 210, 4, 0.7), 700, 2, 0.7)) },
} : {
  boom: { lufs: -20, hall: -10 }, slab: { lufs: -23, hall: -4 }, knock: { lufs: -27, hall: -4 }, left: { lufs: -24, hall: -6, hp: 70 }, right: { lufs: -24, hall: -6, hp: 70 }, bed: { lufs: -25, hall: -10, hp: 60 },
  mass: { lufs: -19, hp: 36, hall: -14, fx: b => chorus(b, 0.004, 0.4, 0.7) },
};
const bed = (s: Song, notes: number[]) => { const n = s.bars * 240 / s.bpm, step = 4, len = n / Math.round(n / step); for (let i = 0; i * len < n - 0.1; i++) { const h = hum(len * 1.5, notes, t => pow(sin(PI * t / (len * 1.5)), 1.2)); s.hit('bed', h, 0, i * len * s.bpm / 15, 1, i % 2 ? 0.4 : -0.4); } };

const IN = 4, LOOP = 16, E = 28, root = (step: number) => E + [0, 0, 1, -2][floor(step / 32) % 4];
const score = (seen: boolean) => (s: Song) => {
  const r = new Room(s, seen); bed(s, [41.2, 43.7, 61.7, 82.4]);
  const pulse = (side: string, pan: number, step: number, note: number, agree: number, i: number) => { const v = 0.22 + 0.78 * agree; for (const k of seen ? [0] : [-0.5, 0, 0.5]) s.play(side, PLUCK, 0, max(0, step + k), note + (i % 8 === 5 ? 24 : 12), 1.1, { pan: seen ? pan : pan * 0.4 + k * 0.7, vel: seen ? v : v * 0.5, cut: seen ? 0.7 + agree * 0.7 : 0.45 }); };
  // The opening: one gate, then both in step, and the first blows under them.
  for (let i = 0; i < 32; i++) { pulse('left', -0.75, i * 2, E, 0.25 + i / 45, i); if (i > 15) pulse('right', 0.75, i * 2, E, 0.25 + i / 45, i); }
  r.hit('boom', BOOM, 0, 0); r.hit('boom', BOOM, 2, 0, 0.9); r.hit('boom', BOOM, 3, 0); r.hit('boom', BOOM, 3, 10, 0.85); r.hit('slab', SLAB, 3, 14, 0.7);
  for (const [side, count, pan] of [['left', 64, -0.75], ['right', 63, 0.75]] as const) for (let c = 0; c < 2; c++) for (let i = 0; i < count; i++) { const step = c * 128 + i * 128 / count; pulse(side, pan, IN * 16 + step, root(step), pow(cos(PI * i / count), 2), i); }
  for (let n = 0; n < LOOP; n++) { const b = n + IN, i = n % 4;
    r.hit('boom', BOOM, b, 0); r.hit('boom', BOOM, b, i % 2 ? 11 : 10, 0.85); if (i === 3) r.hit('boom', BOOM, b, 14, 0.7); r.hit('slab', SLAB, b, 8); if (n > 7) { r.hit('knock', KNOCK[n % 3], b, 3, 0.8, -0.4); r.hit('knock', KNOCK[(n + 1) % 3], b, 13, 0.7, 0.4); }
    r.low(b, 0, root(n * 16), i === 3 ? 6 : 7.5); r.low(b, i % 2 ? 11 : 10, root(n * 16), 4); }
};
/** The tune at any speed. Every version has the same bars, so the game can go from one to another in the middle. */ export const make = (seen: boolean, bpm = 100): Track => ({ name: 'Two Gates', bpm, bars: IN + LOOP, swing: 0, dark: true, target: seen ? -13 : -17.5, sections: [{ name: 'intro', from: 0, to: IN }, { name: 'gates', from: IN, to: IN + LOOP }], score: score(seen), desk: desk(seen) });
export const unseen = make(false);
export default make(true);

// A small sequencer and mixing desk. Tracks write notes into stems; each stem is set to a measured loudness, so the
// balance between instruments is a list of numbers and not a guess.
import { SR, add, bell, db, duck, each, echo, glue, limit, loudness, put, random, reverb, scale, stereo, svf, torn, voice, warm, type Mono, type Patch, type Stereo } from './dsp.ts';

export interface Section { name: string; from: number; to: number }
export interface Channel { lufs: number; echo?: number; hall?: number; duck?: number; /** Send to the crusher, in dB. */ grit?: number; hp?: number; lp?: number; width?: number; fx?: (b: Stereo) => Stereo }
export interface Track { name: string; bpm: number; bars: number; swing: number; target: number; sections: Section[]; /** Loudness from a bar onwards, in dB: rooms to breathe in and walls to run into. */ lift?: [number, number][]; /** Holes: bar, first step, last step. Only echoes sound in them. */ stops?: [number, number, number][]; /** Black room: no added sparkle, a longer and duller hall, less squeezing. */ dark?: boolean; /** Tight and dry: a short room, no tape, no crusher, hardly any squeezing. */ clean?: boolean; score(s: Song): void; desk(s: Song): Record<string, Channel> }
/** Silence before bar 0. A single tick inside it lets the game find the exact start in any browser. */
export const LEAD_IN = 0.25, TICK = 0.05;

export class Song {
  stems = new Map<string, Stereo>(); kicks: number[] = []; hits = new Map<string, number[]>(); readonly seconds: number; private human = random(77); private count = 0;
  readonly bpm: number; readonly bars: number; readonly swing: number;
  /** Which stems to really play. The render shares them out between processor cores. */ mine: (stem: string) => boolean = () => true; readonly track: Track;
  constructor(t: Track) { const { bpm, bars } = t; this.track = t; this.bpm = bpm; this.bars = bars; this.swing = t.swing; this.seconds = LEAD_IN + bars * 240 / bpm + 1.5; }
  /** Seconds of a sixteenth, counted from the start of a bar. */
  at(bar: number, step = 0) { const s = bar * 16 + step, w = Math.floor(s) % 2 ? this.swing : 0; return LEAD_IN + (s + w) * 15 / this.bpm; }
  stem(name: string) { let s = this.stems.get(name); if (!s) this.stems.set(name, s = stereo(this.seconds)); return s; }
  hit(name: string, sound: Mono, bar: number, step: number, vel = 1, pan = 0) { const t = this.at(bar, step); if (this.mine(name)) put(this.stem(name), sound, t, vel, pan); if (name === 'kick') this.kicks.push(t); let h = this.hits.get(name); if (!h) this.hits.set(name, h = []); h.push(t); }
  /** A bar of drums as text: x loud, o medium, . soft, - nothing. */
  beat(name: string, sound: Mono | ((i: number) => Mono), bar: number, text: string, gain = 1, pan = 0) { const t = text.replace(/ /g, ''); for (let i = 0; i < t.length; i++) { const v = { x: 1, o: 0.6, '.': 0.32 }[t[i]]; if (v) this.hit(name, typeof sound === 'function' ? sound(i) : sound, bar, i * 16 / t.length, v * gain * (0.95 + this.human() * 0.1), pan); } }
  play(name: string, p: Patch, bar: number, step: number, note: number, steps: number, o: Parameters<typeof voice>[3] & { gain?: number; pan?: number; wide?: boolean } = {}) {
    const t = this.at(bar, step), held = Math.max(0.02, steps * 15 / this.bpm), n = this.count++; if (!this.mine(name)) return; const s = this.stem(name);
    if (o.wide) { const l = voice(p, note, held, { ...o, seed: n * 2 + 1 }), r = voice(p, note, held, { ...o, seed: n * 2 + 2 }); put(s, l, t, (o.gain ?? 1), -0.75); put(s, r, t, (o.gain ?? 1), 0.75); }
    else put(s, voice(p, note, held, { ...o, seed: n + 1 }), t, o.gain ?? 1, o.pan ?? 0);
  }
  /** Effects and level for every stem that was played here. */
  finish(): [string, Stereo][] {
    const desk = this.track.desk(this);
    return [...this.stems].map(([name, raw]) => {
      const c = desk[name]; if (!c) throw new Error(`No channel for ${name}`); let b = c.fx ? c.fx(raw) : raw;
      if (c.hp) b = each(b, x => svf(x, 'hp', c.hp!)); if (c.lp) b = each(b, x => svf(x, 'lp', c.lp!));
      scale(b, db(c.lufs - loudness(b))); if (c.duck) duck(b, this.kicks, c.duck, 0.085); return [name, b];
    });
  }
  /** Sums finished stems, adds the shared echo and hall, and masters the result. Needs the score to have been played, for the kick times. */
  mix(stems: [string, Stereo][]) {
    const N = this.seconds, { target, sections } = this.track, desk = this.track.desk(this), bus = stereo(N), hall = stereo(N), delay = stereo(N), grit = stereo(N);
    for (const [name, b] of stems) { const c = desk[name]; add(bus, b); if (c.echo) add(delay, b, db(c.echo)); if (c.hall) add(hall, b, db(c.hall)); if (c.grit !== undefined) add(grit, b, db(c.grit)); }
    // The crusher: everything sent here is flattened and torn together, then tucked under the clean sound.
    const crushed = each(glue(grit, -30, 6, 0.004, 0.09), x => svf(svf(torn(x, 9), 'hp', 130), 'lp', 7500)); add(bus, crushed, db(-21.5 - loudness(crushed)));
    for (const [bar, a, z] of this.track.stops ?? []) { const i0 = Math.round(this.at(bar, a) * SR), i1 = Math.round(this.at(bar, z) * SR); for (const c of bus) for (let i = i0; i < i1; i++) c[i] *= Math.max(0, 1 - (i - i0) / 500); }
    const e = echo(delay, 45 / this.bpm, 0.42); add(hall, e, 0.35); duck(e, this.kicks, 0.35, 0.09); add(bus, e);
    const h = each(reverb(hall, this.track.dark ? 3.4 : this.track.clean ? 0.9 : 2.3, this.track.dark ? 1500 : 3600, this.track.dark ? 1.5 : 1.15, 0.025), x => svf(x, 'hp', this.track.dark ? 120 : 260)); duck(h, this.kicks, 0.4, 0.1); add(bus, h, 0.55);
    let m = bus; for (let i = 0; i < m[0].length; i++) { const s = (m[0][i] - m[1][i]) / 2; m[0][i] -= s; m[1][i] = s; }
    m[1] = svf(m[1], 'hp', 130); for (let i = 0; i < m[0].length; i++) { const a = m[0][i], s = m[1][i] * 1.35; m[0][i] = a + s; m[1][i] = a - s; }
    if (this.track.clean) m = each(m, x => { const y = svf(x, 'hp', 30), air = svf(x, 'hp', 7000, 0.6); for (let i = 0; i < y.length; i++) y[i] += air[i] * 0.3; return y; }); else if (this.track.dark) m = each(m, x => bell(bell(bell(svf(x, 'hp', 36), 42, -6, 0.8), 300, -1.5, 0.8), 2600, 2, 0.5)); else m = each(m, x => { const y = bell(bell(bell(svf(x, 'hp', 30), 44, -3.5, 0.9), 320, -1.5, 0.7), 3200, 1.5, 0.6), air = svf(x, 'hp', 5200, 0.6); for (let i = 0; i < y.length; i++) y[i] += air[i] * 0.42; return y; }); scale(m, db(-17 - loudness(m)));
    (this.track.lift ?? []).forEach(([bar, v], k, all) => { const from = Math.round(this.at(bar) * SR), to = k + 1 < all.length ? Math.round(this.at(all[k + 1][0]) * SR) : m[0].length; for (const c of m) for (let i = from; i < to; i++) c[i] *= db(v); });
    m = this.track.clean ? glue(m, -12, 1.5, 0.03, 0.1) : this.track.dark ? glue(m, -13, 1.7, 0.04, 0.12) : glue(m, -16, 2, 0.025, 0.16); if (!this.track.clean) m = each(m, x => svf(warm(x, 1.15, 0.05), 'lp', 16500));
    // Tape breath under everything.
    const r = random(4242); if (!this.track.clean) for (const c of m) { let l = 0; for (let i = 0; i < c.length; i++) { l += (r() * 2 - 1 - l) * 0.35; c[i] += l * 0.0011; } }
    let g = target - loudness(m), out = m; for (let k = 0; k < 3; k++) { out = limit(scale([m[0].slice(), m[1].slice()], db(g)), db(-1.4)); g += target - loudness(out); }
    // Every section begins and ends on a 4 ms breath, so the game can jump between them without a click.
    for (const bar of new Set(sections.flatMap(s => [s.from, s.to]))) { const s = Math.round(this.at(bar) * SR), n = 192; for (const c of out) { for (let i = 0; i < n; i++) if (s - i >= 0) c[s - i] *= i / n; for (let i = 0; i < 24; i++) c[s + i] *= i / 24; } }
    const start = Math.round((LEAD_IN - 0.004) * SR); for (const c of out) { c.fill(0, 0, start); c[Math.round(TICK * SR)] = 0.8; }
    return out;
  }
}

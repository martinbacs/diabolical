// The sound system: three buses into one master, short sounds with a limited number of voices, and music that
// changes section on a bar line. It knows nothing about the game. It must be created inside a click or key press.
import { findTick, nextBar, place, position, type Section } from './timing';

export type Bus = 'music' | 'effects' | 'ambience';
export interface Song {
  /** Files that are heard on top of each other, bar for bar the same length. */
  layers: Record<string, string>;
  bpm: number;
  /** The speed the files were made at. At another bpm they are played faster or slower, and so a little higher or deeper. */
  made?: number;
  sections: Section[];
  /** Songs with the same tune have the same bars at another speed. One takes over from the other where it is, at a bar line. */
  tune?: string;
  /** It can go out of focus, as if heard through a wall: while focus is 0. */
  veiled?: boolean;
}
export interface Effect {
  urls: string[];
  /** Seconds before the same sound may start again. */
  gap?: number;
  /** How many may overlap. */
  voices?: number;
  /** Keeps its exact pitch, because the pitch tells something. */
  steady?: boolean;
  /** Sounds that start over with their first take, so that two lists can be heard in the same order. */
  again?: string[];
  /** How far the music steps back, 0 to 1. */
  duck?: number;
  /** Seconds it stays back. Left out, it follows the length of the sound. */
  hold?: number;
  /** Plays in the middle whatever its place. */
  centre?: boolean;
  bus?: Bus;
  /** Repeats from the second to the first of these seconds until another sound stops it, or at most this long: [from, to, longest]. */
  loop?: [number, number, number];
  /** Sounds that end when this one begins. */
  stops?: string[];
}
interface Playing {
  id: string;
  song: Song;
  parts: { name: string; buffer: AudioBuffer; source: AudioBufferSourceNode; gain: GainNode }[];
  gain: GainNode;
  veil: BiquadFilterNode | null;
  began: number;
  offset: number;
  section: number;
}

/** Where a song that grows out of silence begins and ends, in hertz. */
const DULL = 150,
  CLEARED = 20000;
/** Hertz: where a song that is out of focus is cut off, and one that is sharp. */
const BLUR = 420,
  CLEAR = 20000;

export class AudioEngine {
  readonly ctx: AudioContext;
  private buses: Record<Bus, GainNode>;
  private master: GainNode;
  private ducker: GainNode;
  private calm: GainNode;
  private hushed = false;
  private veil: BiquadFilterNode;
  readonly meter: AnalyserNode;
  private buffers = new Map<string, Promise<AudioBuffer | null>>();
  private effects = new Map<
    string,
    {
      spec: Effect;
      takes: { buffer: AudioBuffer; skip: number }[];
      last: number;
      turn: number;
      live: Map<AudioBufferSourceNode, GainNode>;
    }
  >();
  private now: Playing | null = null;
  private wanted = 0;
  private bed: { source: AudioBufferSourceNode; gain: GainNode } | null = null;
  /** Before the music's volume: 0 while it rests. */
  private still: GainNode;
  private dawnDull: BiquadFilterNode;
  private dawnLoud: GainNode;
  private dawnAt = { from: 0, long: 0 };
  view = { x: 0, half: 192 };

  constructor() {
    const c = (this.ctx = new AudioContext({ latencyHint: 'interactive' })),
      gain = (to: AudioNode, v = 1) => {
        const g = c.createGain();
        g.gain.value = v;
        g.connect(to);
        return g;
      };
    // A last safety net. Files are mastered with room to spare, so it only works when many loud things land together.
    const net = c.createDynamicsCompressor();
    net.threshold.value = -7;
    net.knee.value = 5;
    net.ratio.value = 12;
    net.attack.value = 0.002;
    net.release.value = 0.14;
    this.meter = c.createAnalyser();
    this.meter.fftSize = 2048;
    net.connect(this.meter);
    this.meter.connect(c.destination);
    this.master = gain(net);
    this.calm = gain(this.master);
    this.ducker = gain(this.calm);
    this.veil = c.createBiquadFilter();
    this.veil.type = 'lowpass';
    this.veil.frequency.value = 20000;
    this.veil.connect(this.ducker);
    this.buses = { music: gain(this.veil), effects: gain(this.master), ambience: gain(this.veil) };
    this.dawnLoud = gain(this.buses.music);
    this.dawnDull = c.createBiquadFilter();
    this.dawnDull.type = 'lowpass';
    this.dawnDull.frequency.value = CLEARED;
    this.dawnDull.connect(this.dawnLoud);
    this.still = gain(this.dawnDull);
  }
  /** Browsers may start silent. Call from a click or key press. */
  resume() {
    return this.ctx.resume();
  }
  sleep() {
    return this.ctx.suspend();
  }
  close() {
    return this.ctx.close();
  }
  volume(bus: Bus | 'master', v: number) {
    (bus === 'master' ? this.master : this.buses[bus]).gain.setTargetAtTime(v, this.ctx.currentTime, 0.03);
  }

  /** Loads and decodes once. A file that fails gives null: the game goes on without that sound. */
  load(url: string): Promise<AudioBuffer | null> {
    let p = this.buffers.get(url);
    if (!p) {
      p = fetch(url)
        .then(r => {
          if (!r.ok) throw new Error(`${r.status}`);
          return r.arrayBuffer();
        })
        .then(d => this.ctx.decodeAudioData(d))
        .catch(e => {
          console.warn(`Sound ${url} did not load`, e);
          this.buffers.delete(url);
          return null;
        });
      this.buffers.set(url, p);
    }
    return p;
  }
  async define(name: string, spec: Effect) {
    const loaded = (await Promise.all(spec.urls.map(u => this.load(u)))).filter(b => b !== null);
    if (loaded.length)
      this.effects.set(name, {
        spec,
        takes: loaded.map(buffer => {
          const d = buffer.getChannelData(0);
          let i = 0;
          while (i < d.length && Math.abs(d[i]) < 0.002) i++;
          return { buffer, skip: Math.max(0, i / buffer.sampleRate - 0.001) };
        }),
        last: -9,
        turn: 0,
        live: new Map(),
      });
  }
  /** Plays a short sound at a place in the world. Returns false when it was held back or is not loaded. */
  play(name: string, x = this.view.x, level = 1): boolean {
    const e = this.effects.get(name),
      c = this.ctx;
    if (!e || c.state !== 'running') return false;
    const { spec } = e,
      t = c.currentTime;
    if (t - e.last < (spec.gap ?? 0.03)) return false;
    e.last = t;
    for (const n of spec.again ?? []) {
      const o = this.effects.get(n);
      if (o) o.turn = 0;
    }
    // Past the limit the oldest one gives way, so the newest event is always heard.
    if (e.live.size >= (spec.voices ?? 4)) {
      // Faded out, not cut off: a cut clicks.
      const [old, loud] = e.live.entries().next().value!;
      loud.gain.setTargetAtTime(0, t, 0.012);
      old.stop(t + 0.07);
      e.live.delete(old);
    }
    const s = c.createBufferSource(),
      g = c.createGain(),
      p = c.createStereoPanner(),
      at = spec.centre ? { pan: 0, gain: 1 } : place(x, this.view.x, this.view.half),
      take = e.takes[e.turn++ % e.takes.length];
    s.buffer = take.buffer;
    s.playbackRate.value = spec.centre || spec.steady ? 1 : 0.97 + Math.random() * 0.06;
    g.gain.value = at.gain * level;
    p.pan.value = at.pan;
    s.connect(g);
    g.connect(p);
    p.connect(this.buses[spec.bus ?? 'effects']);
    e.live.set(s, g);
    s.onended = () => {
      e.live.delete(s);
      p.disconnect();
    };
    s.start(t, take.skip);
    if (spec.loop) {
      s.loop = true;
      s.loopStart = spec.loop[0];
      s.loopEnd = spec.loop[1];
      s.stop(t + spec.loop[2]);
    }
    for (const n of spec.stops ?? []) this.stop(n);
    if (spec.duck) {
      const d = this.ducker.gain,
        hold = spec.hold ?? Math.min(1.2, take.buffer.duration * 0.4);
      d.cancelScheduledValues(t);
      d.setTargetAtTime(1 - spec.duck, t, 0.012);
      d.setTargetAtTime(1, t + hold, 0.28);
    }
    return true;
  }

  /** Takes everything but the effects down to almost nothing, slowly, and back quickly. */
  hush(on: boolean) {
    if (on === this.hushed) return;
    this.hushed = on;
    this.calm.gain.setTargetAtTime(on ? 0.05 : 1, this.ctx.currentTime, on ? 0.15 : 0.06);
  }
  private held = new Map<string, { source: AudioBufferSourceNode; gain: GainNode; level: number }>();
  /** Keeps a repeating sound at a level, for as long as the level is above 0. Call it as often as the level changes. */
  hold(name: string, level: number) {
    const e = this.effects.get(name),
      c = this.ctx,
      t = c.currentTime,
      v = Math.min(1, Math.max(0, level));
    let h = this.held.get(name);
    if (!h && (v < 0.01 || !e?.spec.loop || c.state !== 'running')) return;
    if (v < 0.01) {
      h!.gain.gain.setTargetAtTime(0, t, 0.1);
      h!.source.stop(t + 0.6);
      this.held.delete(name);
      return;
    }
    if (!h) {
      const s = c.createBufferSource(),
        g = c.createGain();
      s.buffer = e!.takes[0].buffer;
      s.loop = true;
      s.loopStart = e!.spec.loop![0];
      s.loopEnd = e!.spec.loop![1];
      g.gain.value = 0;
      s.connect(g);
      g.connect(this.buses[e!.spec.bus ?? 'effects']);
      s.onended = () => g.disconnect();
      s.start(t, s.loopStart);
      this.held.set(name, (h = { source: s, gain: g, level: 0 }));
    }
    if (Math.abs(v - h.level) > 0.01) {
      h.level = v;
      h.gain.gain.setTargetAtTime(v, t, 0.08);
    }
  }
  letGo() {
    for (const n of [...this.held.keys()]) this.hold(n, 0);
  }
  /** Fades out every voice of a sound. */
  stop(name: string, fade = 0.12) {
    const e = this.effects.get(name),
      t = this.ctx.currentTime;
    if (!e) return;
    for (const [s, g] of e.live) {
      g.gain.setTargetAtTime(0, t, fade / 3);
      s.stop(t + fade * 1.5);
    }
    e.live.clear();
  }

  /** Starts a song from its first section, which leads into the second and repeats that; or straight from another one. Null stops the music. */
  async music(id: string | null, song: Song | null, fade = 0.6) {
    const ticket = ++this.wanted;
    if (!song || !id) {
      this.drop(fade);
      return;
    }
    this.level(1, fade);
    if (this.now?.id === id) return;
    const files = (
      await Promise.all(
        Object.entries(song.layers).map(async ([name, url]) => ({ name, buffer: await this.load(url) })),
      )
    ).filter((p): p is { name: string; buffer: AudioBuffer } => !!p.buffer);
    if (!files.length || ticket !== this.wanted) return;
    const n = this.now;
    if (n && song.tune && n.song.tune === song.tune) {
      const one = 240 / n.song.bpm,
        q = n.song.sections[n.section],
        t = nextBar(this.ctx.currentTime, n.began, one),
        at = Math.round(position(t - n.began, n.offset, q.from * one, q.to * one) / one);
      this.fade(n, t + 0.004, 0.008);
      this.begin(id, song, files, t, at >= q.to ? q.from : at, n.section);
      return;
    }
    this.drop(fade);
    this.begin(
      id,
      song,
      files,
      this.ctx.currentTime + 0.05,
      song.sections[0].from,
      Math.min(1, song.sections.length - 1),
    );
  }
  /** Silence, with the song running on underneath. The next call of `music` brings it back where it would have been. */
  rest(fade = 0.6) {
    this.level(0, fade);
  }
  /** The song grows out of silence: first low and dull, open and at full strength after so many seconds. */
  dawn(long: number) {
    const t = this.ctx.currentTime,
      f = this.dawnDull.frequency,
      g = this.dawnLoud.gain;
    this.dawnAt = { from: t, long };
    f.cancelScheduledValues(t);
    f.setValueAtTime(DULL, t);
    f.exponentialRampToValueAtTime(CLEARED, t + long);
    g.cancelScheduledValues(t);
    g.setValueAtTime(0, t);
    g.linearRampToValueAtTime(0.5, t + long * 0.25);
    g.linearRampToValueAtTime(1, t + long);
  }
  /** What is left of that growing happens now. */
  daybreak(fade = 0.5) {
    const t = this.ctx.currentTime,
      { from, long } = this.dawnAt,
      k = long ? (t - from) / long : 1;
    if (k >= 1) return;
    this.dawnAt = { from: 0, long: 0 };
    // Where it stands is worked out here: not every browser tells it in the middle of a ramp.
    const at = (p: AudioParam, v: number, to: number) => {
      p.cancelScheduledValues(t);
      p.setValueAtTime(v, t);
      p.exponentialRampToValueAtTime(to, t + fade);
    };
    at(this.dawnDull.frequency, DULL * (CLEARED / DULL) ** k, CLEARED);
    at(this.dawnLoud.gain, Math.max(0.01, k < 0.25 ? k * 2 : 0.5 + ((k - 0.25) / 0.75) * 0.5), 1);
  }
  private level(v: number, fade: number) {
    const g = this.still.gain,
      t = this.ctx.currentTime;
    g.cancelScheduledValues(t);
    g.setTargetAtTime(v, t, Math.max(0.01, fade / 3));
  }
  /** How far the song is into its beat, as heard, 0 to 1. Before a change of speed it already counts towards the new first beat. */
  beat() {
    const n = this.now;
    if (!n) return null;
    const b = ((this.ctx.currentTime - (this.ctx.outputLatency || 0) - n.began + n.offset) * n.song.bpm) / 60;
    return ((b % 1) + 1) % 1;
  }
  /** Moves to another section of the song at the next bar line. Returns the time it happens. */
  section(index: number): number {
    const n = this.now;
    if (!n || !n.song.sections[index] || index === n.section) return this.ctx.currentTime;
    const t = nextBar(this.ctx.currentTime, n.began, 240 / n.song.bpm);
    this.fade(n, t, 0.006);
    this.begin(n.id, n.song, n.parts, t, n.song.sections[index].from, index);
    return t;
  }
  /** Jumps to a bar at once, for listening and testing. */
  jump(bar: number) {
    const n = this.now;
    if (!n) return;
    const i = n.song.sections.findIndex(q => bar >= q.from && bar < q.to);
    if (i < 0) return;
    const t = this.ctx.currentTime + 0.03;
    this.fade(n, t, 0.02);
    this.begin(n.id, n.song, n.parts, t, bar, i === 0 ? Math.min(1, n.song.sections.length - 1) : i);
  }
  /** What is playing: song, section and bar. */
  where() {
    const n = this.now;
    if (!n) return null;
    const bar = 240 / n.song.bpm,
      s = n.song.sections[n.section],
      p =
        position(
          Math.max(0, this.ctx.currentTime - (this.ctx.outputLatency || 0) - n.began),
          n.offset,
          s.from * bar,
          s.to * bar,
        ) / bar;
    return { id: n.id, bar: p, section: n.song.sections.findIndex(q => p >= q.from && p < q.to) };
  }
  private begin(
    id: string,
    song: Song,
    files: { name: string; buffer: AudioBuffer }[],
    t: number,
    fromBar: number,
    section: number,
  ) {
    const c = this.ctx,
      bar = 240 / song.bpm,
      pace = song.bpm / (song.made ?? song.bpm),
      long = bar * pace,
      g = c.createGain(),
      loop = song.sections[section];
    if (fromBar !== loop.from) {
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(1, t + 0.003);
    }
    let veil: BiquadFilterNode | null = null;
    if (song.veiled) {
      veil = c.createBiquadFilter();
      veil.type = 'lowpass';
      veil.frequency.value = CLEAR * (BLUR / CLEAR) ** (1 - this.look);
      g.connect(veil);
      veil.connect(this.still);
    } else g.connect(this.still);
    const parts = files.map(({ name, buffer }) => {
      const s = c.createBufferSource(),
        v = c.createGain(),
        start = findTick(buffer.getChannelData(0), buffer.sampleRate) + this.leadIn;
      v.gain.value = this.blended[name] ?? 1;
      v.connect(g);
      s.buffer = buffer;
      s.playbackRate.value = pace;
      s.loop = true;
      s.loopStart = start + loop.from * long;
      s.loopEnd = start + loop.to * long;
      s.connect(v);
      s.start(t, start + fromBar * long);
      return { name, buffer, source: s, gain: v };
    });
    this.now = { id, song, parts, gain: g, veil, began: t, offset: fromBar * bar, section };
  }
  private blended: Record<string, number> = {};
  /** How loud each layer of the song is, 1 when it isn't named. What grows comes in on the next beat, what shrinks leaves slowly. */
  blend(levels: Record<string, number>) {
    const was = this.blended,
      n = this.now;
    this.blended = { ...levels };
    if (!n) return;
    const now = this.ctx.currentTime,
      t = nextBar(now, n.began, 60 / n.song.bpm, 0.02);
    for (const p of n.parts) {
      const to = levels[p.name] ?? 1,
        from = was[p.name] ?? 1;
      if (to === from) continue;
      p.gain.gain.cancelScheduledValues(now);
      p.gain.gain.setTargetAtTime(to, Math.max(now, t - 0.012), to > from ? 0.004 : 0.9);
    }
  }
  private look = 0;
  /** For a song that can go out of focus: 1 is sharp, 0 is blurred. Sharp comes at once and leaves slowly. */
  focus(v: number) {
    const to = Math.min(1, Math.max(0, v));
    if ((Math.abs(to - this.look) < 0.01 && to !== 0 && to !== 1) || to === this.look) return;
    const pace = to > this.look ? 0.03 : 0.3;
    this.look = to;
    const f = this.now?.veil?.frequency;
    if (!f) return;
    f.cancelScheduledValues(this.ctx.currentTime);
    f.setTargetAtTime(CLEAR * (BLUR / CLEAR) ** (1 - to), this.ctx.currentTime, pace);
  }
  /** Seconds from the hidden tick to bar 0. Set by whoever knows how the files were made. */
  leadIn = 0.2;
  private fade(n: Playing, end: number, len: number) {
    const g = n.gain.gain,
      from = Math.max(this.ctx.currentTime, end - len);
    g.setValueAtTime(1, from);
    g.linearRampToValueAtTime(0, end);
    for (const p of n.parts) p.source.stop(end + 0.02);
    n.parts[0].source.onended = () => {
      n.gain.disconnect();
      n.veil?.disconnect();
    };
  }
  private drop(len: number) {
    if (this.now) this.fade(this.now, this.ctx.currentTime + Math.max(0.02, len), Math.max(0.02, len));
    this.now = null;
  }

  /** A quiet bed that repeats for ever, or null for none. */
  async ambience(url: string | null, seconds = 0, fade = 2) {
    const c = this.ctx,
      old = this.bed;
    if (!url) {
      if (old) {
        old.gain.gain.setTargetAtTime(0, c.currentTime, fade / 3);
        old.source.stop(c.currentTime + fade * 2);
      }
      this.bed = null;
      return;
    }
    if (old) return;
    const s = c.createBufferSource(),
      g = c.createGain(),
      mine = (this.bed = { source: s, gain: g }),
      b = await this.load(url);
    if (!b || this.bed !== mine) {
      if (this.bed === mine) this.bed = null;
      return;
    }
    s.buffer = b;
    const a = findTick(b.getChannelData(0), b.sampleRate) + this.leadIn;
    s.loop = true;
    s.loopStart = a;
    s.loopEnd = a + seconds;
    g.gain.value = 0;
    g.gain.setTargetAtTime(1, c.currentTime, fade / 3);
    s.connect(g);
    g.connect(this.buses.ambience);
    s.start(0, a);
  }
  /** Behind a wall: for a paused game or a menu. */
  muffle(on: boolean) {
    this.veil.frequency.setTargetAtTime(on ? 380 : 20000, this.ctx.currentTime, on ? 0.08 : 0.15);
  }
}

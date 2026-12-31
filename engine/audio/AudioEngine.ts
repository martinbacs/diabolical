// The sound system: three buses into one master, short sounds with a limited number of voices, and music that
// changes section on a bar line. It knows nothing about the game. It must be created inside a click or key press.
import { findTick, nextBar, place, position, type Section } from './timing';

export type Bus = 'music' | 'effects' | 'ambience';
export interface Song { url: string; bpm: number; sections: Section[] }
export interface Effect { urls: string[]; /** Seconds before the same sound may start again. */ gap?: number; /** How many may overlap. */ voices?: number; /** How far the music steps back, 0 to 1. */ duck?: number; /** Seconds it stays back. Left out, it follows the length of the sound. */ hold?: number; /** Plays in the middle whatever its place. */ centre?: boolean; bus?: Bus; /** Repeats from the second to the first of these seconds until another sound stops it, or at most this long: [from, to, longest]. */ loop?: [number, number, number]; /** Sounds that end when this one begins. */ stops?: string[] }
interface Playing { id: string; song: Song; buffer: AudioBuffer; start: number; source: AudioBufferSourceNode; gain: GainNode; began: number; offset: number; section: number }

export class AudioEngine {
  readonly ctx: AudioContext; private buses: Record<Bus, GainNode>; private master: GainNode; private ducker: GainNode; private veil: BiquadFilterNode; readonly meter: AnalyserNode;
  private buffers = new Map<string, Promise<AudioBuffer | null>>(); private effects = new Map<string, { spec: Effect; takes: { buffer: AudioBuffer; skip: number }[]; last: number; turn: number; live: Map<AudioBufferSourceNode, GainNode> }>();
  private now: Playing | null = null; private wanted = 0; private bed: { source: AudioBufferSourceNode; gain: GainNode } | null = null;
  view = { x: 0, half: 192 };

  constructor() {
    const c = this.ctx = new AudioContext({ latencyHint: 'interactive' }), gain = (to: AudioNode, v = 1) => { const g = c.createGain(); g.gain.value = v; g.connect(to); return g; };
    // A last safety net. Files are mastered with room to spare, so it only works when many loud things land together.
    const net = c.createDynamicsCompressor(); net.threshold.value = -7; net.knee.value = 5; net.ratio.value = 12; net.attack.value = 0.002; net.release.value = 0.14;
    this.meter = c.createAnalyser(); this.meter.fftSize = 2048; net.connect(this.meter); this.meter.connect(c.destination);
    this.master = gain(net); this.ducker = gain(this.master); this.veil = c.createBiquadFilter(); this.veil.type = 'lowpass'; this.veil.frequency.value = 20000; this.veil.connect(this.ducker);
    this.buses = { music: gain(this.veil), effects: gain(this.master), ambience: gain(this.veil) };
  }
  /** Browsers may start silent. Call from a click or key press. */
  resume() { return this.ctx.resume(); }
  sleep() { return this.ctx.suspend(); }
  close() { return this.ctx.close(); }
  volume(bus: Bus | 'master', v: number) { (bus === 'master' ? this.master : this.buses[bus]).gain.setTargetAtTime(v, this.ctx.currentTime, 0.03); }

  /** Loads and decodes once. A file that fails gives null: the game goes on without that sound. */
  load(url: string): Promise<AudioBuffer | null> {
    let p = this.buffers.get(url);
    if (!p) { p = fetch(url).then(r => { if (!r.ok) throw new Error(`${r.status}`); return r.arrayBuffer(); }).then(d => this.ctx.decodeAudioData(d)).catch(e => { console.warn(`Sound ${url} did not load`, e); this.buffers.delete(url); return null; }); this.buffers.set(url, p); }
    return p;
  }
  async define(name: string, spec: Effect) {
    const loaded = (await Promise.all(spec.urls.map(u => this.load(u)))).filter(b => b !== null);
    if (loaded.length) this.effects.set(name, { spec, takes: loaded.map(buffer => { const d = buffer.getChannelData(0); let i = 0; while (i < d.length && Math.abs(d[i]) < 0.002) i++; return { buffer, skip: Math.max(0, i / buffer.sampleRate - 0.001) }; }), last: -9, turn: 0, live: new Map() });
  }
  /** Plays a short sound at a place in the world. Returns false when it was held back or is not loaded. */
  play(name: string, x = this.view.x, level = 1): boolean {
    const e = this.effects.get(name), c = this.ctx; if (!e || c.state !== 'running') return false;
    const { spec } = e, t = c.currentTime; if (t - e.last < (spec.gap ?? 0.03)) return false; e.last = t;
    // Past the limit the oldest one gives way, so the newest event is always heard.
    if (e.live.size >= (spec.voices ?? 4)) { const old = e.live.keys().next().value!; old.stop(); e.live.delete(old); }
    const s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(), at = spec.centre ? { pan: 0, gain: 1 } : place(x, this.view.x, this.view.half), take = e.takes[e.turn++ % e.takes.length];
    s.buffer = take.buffer; s.playbackRate.value = spec.centre ? 1 : 0.97 + Math.random() * 0.06; g.gain.value = at.gain * level; p.pan.value = at.pan; s.connect(g); g.connect(p); p.connect(this.buses[spec.bus ?? 'effects']);
    e.live.set(s, g); s.onended = () => { e.live.delete(s); p.disconnect(); }; s.start(t, take.skip); if (spec.loop) { s.loop = true; s.loopStart = spec.loop[0]; s.loopEnd = spec.loop[1]; s.stop(t + spec.loop[2]); }
    for (const n of spec.stops ?? []) this.stop(n);
    if (spec.duck) { const d = this.ducker.gain, hold = spec.hold ?? Math.min(1.2, take.buffer.duration * 0.4); d.cancelScheduledValues(t); d.setTargetAtTime(1 - spec.duck, t, 0.012); d.setTargetAtTime(1, t + hold, 0.28); }
    return true;
  }

  /** Fades out every voice of a sound. */
  stop(name: string, fade = 0.12) { const e = this.effects.get(name), t = this.ctx.currentTime; if (!e) return; for (const [s, g] of e.live) { g.gain.setTargetAtTime(0, t, fade / 3); s.stop(t + fade * 1.5); } e.live.clear(); }

  /** Starts a song from its first section, which leads into the second and repeats that. Null stops the music. */
  async music(id: string | null, song: Song | null, fade = 0.6) {
    const ticket = ++this.wanted; if (!song || !id) { this.drop(fade); return; } if (this.now?.id === id) return;
    const buffer = await this.load(song.url); if (!buffer || ticket !== this.wanted) return; this.drop(fade);
    this.begin(id, song, buffer, this.ctx.currentTime + 0.05, 0, Math.min(1, song.sections.length - 1));
  }
  /** Moves to another section of the song at the next bar line. Returns the time it happens. */
  section(index: number): number {
    const n = this.now; if (!n || !n.song.sections[index] || index === n.section) return this.ctx.currentTime;
    const t = nextBar(this.ctx.currentTime, n.began, 240 / n.song.bpm); this.fade(n, t, 0.006); this.begin(n.id, n.song, n.buffer, t, n.song.sections[index].from, index); return t;
  }
  /** Jumps to a bar at once, for listening and testing. */
  jump(bar: number) { const n = this.now; if (!n) return; const i = n.song.sections.findIndex(q => bar >= q.from && bar < q.to); if (i < 0) return; const t = this.ctx.currentTime + 0.03, one = 240 / n.song.bpm; this.fade(n, t, 0.02); this.begin(n.id, n.song, n.buffer, t, bar, i === 0 ? Math.min(1, n.song.sections.length - 1) : i); }
  /** What is playing: song, section and bar. */
  where() { const n = this.now; if (!n) return null; const bar = 240 / n.song.bpm, s = n.song.sections[n.section], p = position(Math.max(0, this.ctx.currentTime - n.began), n.offset, s.from * bar, s.to * bar) / bar; return { id: n.id, bar: p, section: n.song.sections.findIndex(q => p >= q.from && p < q.to) }; }
  private begin(id: string, song: Song, buffer: AudioBuffer, t: number, fromBar: number, section: number) {
    const c = this.ctx, bar = 240 / song.bpm, s = c.createBufferSource(), g = c.createGain(), start = findTick(buffer.getChannelData(0), buffer.sampleRate) + this.leadIn, loop = song.sections[section];
    s.buffer = buffer; s.loop = true; s.loopStart = start + loop.from * bar; s.loopEnd = start + loop.to * bar; s.connect(g); g.connect(this.buses.music); s.start(t, start + fromBar * bar);
    this.now = { id, song, buffer, start, source: s, gain: g, began: t, offset: fromBar * bar, section };
  }
  /** Seconds from the hidden tick to bar 0. Set by whoever knows how the files were made. */ leadIn = 0.2;
  private fade(n: Playing, end: number, len: number) { const g = n.gain.gain, from = Math.max(this.ctx.currentTime, end - len); g.setValueAtTime(1, from); g.linearRampToValueAtTime(0, end); n.source.stop(end + 0.02); n.source.onended = () => n.gain.disconnect(); }
  private drop(len: number) { if (this.now) this.fade(this.now, this.ctx.currentTime + Math.max(0.02, len), Math.max(0.02, len)); this.now = null; }

  /** A quiet bed that repeats for ever, or null for none. */
  async ambience(url: string | null, seconds = 0, fade = 2) {
    const c = this.ctx, old = this.bed; if (!url) { if (old) { old.gain.gain.setTargetAtTime(0, c.currentTime, fade / 3); old.source.stop(c.currentTime + fade * 2); } this.bed = null; return; }
    if (old) return; const s = c.createBufferSource(), g = c.createGain(), mine = this.bed = { source: s, gain: g }, b = await this.load(url); if (!b || this.bed !== mine) { if (this.bed === mine) this.bed = null; return; }
    s.buffer = b; const a = findTick(b.getChannelData(0), b.sampleRate) + this.leadIn; s.loop = true; s.loopStart = a; s.loopEnd = a + seconds; g.gain.value = 0; g.gain.setTargetAtTime(1, c.currentTime, fade / 3); s.connect(g); g.connect(this.buses.ambience); s.start(0, a);
  }
  /** Behind a wall: for a paused game or a menu. */
  muffle(on: boolean) { this.veil.frequency.setTargetAtTime(on ? 380 : 20000, this.ctx.currentTime, on ? 0.08 : 0.15); }
}

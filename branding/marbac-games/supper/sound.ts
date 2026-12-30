// The whole soundtrack, synthesised: four serious notes, a slurp, the same tune misremembered, and a fifth note over black.
import { CUES as c } from './timeline';
const TUNE = [392, 523.25, 659.25, 587.33, 783.99]; // G C E D G. The last one waits for the end.
/** Schedules every sound so that the intro begins at `t0` on the context's clock. Returns a function that silences it. */
export function score(ctx: BaseAudioContext, out: AudioNode, t0: number): () => void {
  const master = ctx.createGain(), limit = ctx.createDynamicsCompressor(), at = (t: number) => t0 + t, all: AudioScheduledSourceNode[] = [];
  limit.threshold.value = -8; limit.ratio.value = 12; limit.attack.value = .002; limit.release.value = .1; master.gain.value = .5; master.connect(limit).connect(out);
  let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 1073741823.5 - 1;
  const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); { const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = rnd(); }
  const tail = ctx.createBuffer(2, ctx.sampleRate * 2.4, ctx.sampleRate); for (let k = 0; k < 2; k++) { const d = tail.getChannelData(k); let s = 0; for (let i = 0; i < d.length; i++) { const x = i / d.length; s += (rnd() - s) * (.6 - .4 * x); d[i] = s * (1 - x) ** 3; } }
  const gain = (to: AudioNode[], pts: [number, number][]) => { const g = ctx.createGain(); g.gain.setValueAtTime(0, t0); pts.forEach(([t, v], i) => i ? g.gain.linearRampToValueAtTime(v, at(t)) : g.gain.setValueAtTime(v, at(t))); to.forEach(n => g.connect(n)); return g; };
  const filter = (type: BiquadFilterType, f: number, q: number, to: AudioNode, db = 0) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.gain.value = db; b.connect(to); return b; };
  const osc = (type: OscillatorType, f: number, a: number, b: number, to: AudioNode) => { const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, at(a)); o.connect(to); o.start(at(a)); o.stop(at(b)); all.push(o); return o; };
  const hiss = (a: number, b: number, to: AudioNode, offset = 0) => { const s = ctx.createBufferSource(); s.buffer = noise; s.loop = true; s.connect(to); s.start(at(a), offset); s.stop(at(b)); all.push(s); return s; };

  const room = ctx.createConvolver(); room.buffer = tail;
  // 1. Serious. The echo stops when the camera reaches the man, and comes back for the last note.
  const hall = gain([master], [[0, 1], [c.pull, 1], [c.up, 0], [c.cut - .01, 0], [c.cut, 1]]), send = gain([room], [[0, .5], [c.up, .5], [c.up + .01, 0], [c.cut - .01, 0], [c.cut, .6]]); room.connect(hall);
  /** A struck string with a soft hammer: a piano, seen from far away. */
  const key = (t: number, f: number, v: number, len: number) => { [1, 2, 3, 4, 5, 6.02].forEach((m, i) => osc('sine', f * m * (1 + i * i * .0004), t, t + len / (1 + i * .5), gain([hall, send], [[t, 0], [t + .005 + .004 / m, v * [1, .5, .24, .13, .07, .04][i]], [t + len * .22 / (1 + i * .5), v * [1, .5, .24, .13, .07, .04][i] * .33], [t + len / (1 + i * .5), 0]]))); hiss(t, t + .03, filter('lowpass', 900, .7, gain([hall, send], [[t, v * .3], [t + .025, 0]]))); };
  /** Strings, swelling between two moments. */
  const strings = (notes: number[], a: number, b: number, v: [number, number][], bright: [number, number]) => { const f = filter('lowpass', bright[0], .5, gain([hall, send], v)); f.frequency.setValueAtTime(bright[0], at(a)); f.frequency.exponentialRampToValueAtTime(bright[1], at(b)); notes.forEach((n, i) => { for (const d of [-7, 1, 8]) { const o = osc('sawtooth', n, a, b, f); o.detune.value = d + i; } }); };
  c.chimes.forEach((t, i) => { key(t, TUNE[i] / 2, .3, 2.6); key(t + .012, TUNE[i], .13, 2); if (i % 2 === 0) key(t, [65.41, 0, 49][i], .3, 3); });
  strings([65.41, 98, 130.8], .05, c.up, [[.05, 0], [.8, .04], [c.pull, .06], [c.up, 0]], [260, 1300]); strings([196, 246.9, 293.7, 392], .9, c.up, [[.9, 0], [c.pull, .045], [c.up, 0]], [400, 2600]);

  // 2. Wet things.
  const blob = (s: number, f: number, v: number, up = 2.6) => osc('sine', f, s, s + .08, gain([master], [[s, 0], [s + .008, v], [s + .075, 0]])).frequency.exponentialRampToValueAtTime(f * up, at(s + .07));
  const wet = (a: number, b: number, from: number, to: number, v: number, q = 6, rate = 23) => { const g = gain([master], [[a, 0], [a + .04, v], [b - .05, v * .8], [b, 0]]), trem = ctx.createGain(); trem.gain.value = .6; trem.connect(g); const l = ctx.createGain(); l.gain.value = .4; l.connect(trem.gain); osc('sawtooth', rate, a, b, l); const f = filter('bandpass', from, q, trem); f.frequency.setValueAtTime(from, at(a)); f.frequency.exponentialRampToValueAtTime(to, at(b)); hiss(a, b, f, a % 1); };
  // the M and the E slide past each other, and the piano notices
  { const o = osc('triangle', 293.7, c.gaems, c.gaems + .55, gain([master], [[c.gaems, 0], [c.gaems + .03, .13], [c.gaems + .55, 0]])); o.frequency.linearRampToValueAtTime(320, at(c.gaems + .18)); o.frequency.linearRampToValueAtTime(262, at(c.gaems + .55)); blob(c.gaems + .1, 240, .2); blob(c.gaems + .28, 310, .16); }

  // 3. A man, a plate, and the same tune as a machine remembers it: right notes, wrong everything else.
  { const g = gain([master], [[c.up, 0], [c.up + .05, .6], [c.cut - .06, .6], [c.cut - .01, 0]]), f = filter('bandpass', 900, .7, g); const wow = ctx.createGain(); wow.gain.value = 55; osc('sine', 3.1, c.up, c.cut, wow); const wow2 = ctx.createGain(); wow2.gain.value = 38; osc('sine', 7.7, c.up, c.cut, wow2);
    [0, 1, 2, 1, 3, 2, 0, 3, 1, 2, 3, 2, 0].forEach((n, i) => { const t = c.up + .04 + i * .25; for (const [m, v] of [[.5, 1], [1, .6], [1.26, .35]]) { const o = osc('triangle', TUNE[n] * m, t, Math.min(c.cut, t + .32), gain([f], [[t, 0], [t + .015, v], [t + .3, 0]])); wow.connect(o.detune); wow2.connect(o.detune); } });
    hiss(c.up, c.cut, filter('bandpass', 450, .6, gain([master], [[c.up, .05], [c.cut - .01, .05], [c.cut, 0]])), .1);
    for (const [a, b] of c.slurps) { wet(a, b, 480, 3400, 5.2, 5, 31); osc('sine', 280, b - .26, b + .03, gain([master], [[b - .26, 0], [b - .05, .12], [b + .02, 0]])).frequency.exponentialRampToValueAtTime(1500, at(b + .02)); blob(b + .01, 620, .4, 2.2); }
    // chewing, and a voice that is nearly saying something
    for (const [i, s] of c.chews.entries()) { hiss(s, s + .07, filter('lowpass', 700, 4, gain([master], [[s, 1.1], [s + .065, 0]])), i * .2); const v = gain([master], [[s, 0], [s + .03, .95], [s + .12, .75], [s + .17, 0]]), a = filter('bandpass', 420, 5, v), b = filter('bandpass', 1000, 7, v); a.frequency.linearRampToValueAtTime([700, 380, 640, 300][i % 4], at(s + .15)); const o = osc('sawtooth', 104 - i * 3, s, s + .18, a); o.connect(b); o.frequency.linearRampToValueAtTime(92, at(s + .17)); } }

  // 4. Black, and the fifth note, as if nothing had happened.
  { const t = c.cut; key(t, TUNE[4] / 2, .26, .78); key(t + .012, TUNE[4], .14, .76); key(t, 65.41, .28, .78); key(t + .02, 261.63, .2, .76); key(t + .03, 329.63, .16, .75); }
  return () => { const now = ctx.currentTime; master.gain.cancelScheduledValues(now); master.gain.setTargetAtTime(0, now, .04); all.forEach(s => { try { s.stop(now + .3); } catch { /* already over */ } }); };
}

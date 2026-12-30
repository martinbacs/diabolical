// The whole soundtrack, synthesised: four serious notes, spaghetti, and a very late fifth.
import { CUES as c } from './timeline';
const TUNE = [392, 523.25, 659.25, 587.33, 783.99]; // G C E D G. The last one is due exactly when the hand is.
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
  // 1. Serious. Everything here, echo included, goes through one tap that the hand shuts and the ending opens again.
  const hall = gain([master], [[0, 1], [c.slap - .004, 1], [c.slap, 0], [c.lockup - .01, 0], [c.lockup, 1]]), send = gain([room], [[0, .5], [c.slap - .01, .5], [c.slap, 0], [c.lockup - .01, 0], [c.lockup, .6]]); room.connect(hall);
  /** A struck string with a soft hammer: a piano, seen from far away. */
  const key = (t: number, f: number, v: number, len: number) => { [1, 2, 3, 4, 5, 6.02].forEach((m, i) => osc('sine', f * m * (1 + i * i * .0004), t, t + len / (1 + i * .5), gain([hall, send], [[t, 0], [t + .005 + .004 / m, v * [1, .5, .24, .13, .07, .04][i]], [t + len * .22 / (1 + i * .5), v * [1, .5, .24, .13, .07, .04][i] * .33], [t + len / (1 + i * .5), 0]]))); hiss(t, t + .03, filter('lowpass', 900, .7, gain([hall, send], [[t, v * .3], [t + .025, 0]]))); };
  /** Strings, swelling between two moments. */
  const strings = (notes: number[], a: number, b: number, v: [number, number][], bright: [number, number]) => { const f = filter('lowpass', bright[0], .5, gain([hall, send], v)); f.frequency.setValueAtTime(bright[0], at(a)); f.frequency.exponentialRampToValueAtTime(bright[1], at(b)); notes.forEach((n, i) => { for (const d of [-7, 1, 8]) { const o = osc('sawtooth', n, a, b, f); o.detune.value = d + i; } }); };
  c.chimes.forEach((t, i) => { key(t, TUNE[i] / 2, .3, 2.6); key(t + .012, TUNE[i], .13, 2); if (i % 2 === 0) key(t, [65.41, 0, 49][i], .3, 3); });
  strings([65.41, 98, 130.8], .2, c.slap, [[.2, 0], [1.6, .03], [c.slap, .06]], [220, 1100]); strings([196, 246.9, 293.7, 392], 2, c.slap, [[2, 0], [c.slap - .05, .045], [c.slap, .045]], [400, 3000]);
  hiss(c.slap - .26, c.slap, filter('bandpass', 700, 1.5, gain([master], [[c.slap - .26, 0], [c.slap - .02, .5], [c.slap, 0]])));

  // 2. Spaghetti, at speed.
  const blob = (s: number, f: number, v: number, up = 2.6) => osc('sine', f, s, s + .08, gain([master], [[s, 0], [s + .008, v], [s + .075, 0]])).frequency.exponentialRampToValueAtTime(f * up, at(s + .07));
  const wet = (a: number, b: number, from: number, to: number, v: number, q = 6, rate = 23) => { const g = gain([master], [[a, 0], [a + .04, v], [b - .05, v * .8], [b, 0]]), trem = ctx.createGain(); trem.gain.value = .6; trem.connect(g); const l = ctx.createGain(); l.gain.value = .4; l.connect(trem.gain); osc('sawtooth', rate, a, b, l); const f = filter('bandpass', from, q, trem); f.frequency.setValueAtTime(from, at(a)); f.frequency.exponentialRampToValueAtTime(to, at(b)); hiss(a, b, f, a % 1); };
  { const t = c.slap; hiss(t, t + .09, filter('bandpass', 1300, .7, gain([master], [[t, 1.7], [t + .018, .8], [t + .09, 0]])), .2);
    osc('sine', 170, t, t + .6, gain([master], [[t, 1], [t + .12, .5], [t + .55, 0]])).frequency.exponentialRampToValueAtTime(38, at(t + .28));
    const w = filter('lowpass', 2600, 7, gain([master], [[t + .02, .5], [t + .2, .35], [t + .5, 0]])); w.frequency.setValueAtTime(2600, at(t + .02)); w.frequency.exponentialRampToValueAtTime(240, at(t + .4)); hiss(t + .02, t + .5, w, .7);
    [[.14, 210, .3], [.21, 290, .24], [.3, 180, .22], [.62, 260, .12], [.86, 330, .1]].forEach(([d, f, v]) => blob(t + d, f, v)); wet(c.lift, c.lift + .42, 420, 1900, .9); wet(c.lift + .4, c.man, 260, 420, .4, 3, 9);
    // the letters slide past each other, and the piano forgets which note it was
    for (const [s, f] of [[c.gaems, 659.25], [c.marbca, 587.33]]) { const o = osc('triangle', f / 2, s, s + .5, gain([master], [[s, 0], [s + .02, .16], [s + .5, 0]])); o.frequency.linearRampToValueAtTime(f / 2 * 1.09, at(s + .16)); o.frequency.linearRampToValueAtTime(f / 2 * .9, at(s + .5)); } }

  // 3. A man, a plate, and the same tune as a machine remembers it: right notes, wrong everything else.
  { const g = gain([master], [[c.man, 0], [c.man + .05, .6], [c.lockup - .06, .6], [c.lockup - .01, 0]]), f = filter('bandpass', 900, .7, g); const wow = ctx.createGain(); wow.gain.value = 55; osc('sine', 3.1, c.man, c.lockup, wow); const wow2 = ctx.createGain(); wow2.gain.value = 38; osc('sine', 7.7, c.man, c.lockup, wow2);
    [0, 1, 2, 1, 3, 2, 0, 3].forEach((n, i) => { const t = c.man + .04 + i * .25; for (const [m, v] of [[.5, 1], [1, .6], [1.26, .35]]) { const o = osc('triangle', TUNE[n] * m, t, Math.min(c.lockup, t + .32), gain([f], [[t, 0], [t + .015, v], [t + .3, 0]])); wow.connect(o.detune); wow2.connect(o.detune); } });
    hiss(c.man, c.lockup, filter('bandpass', 450, .6, gain([master], [[c.man, .05], [c.lockup - .01, .05], [c.lockup, 0]])), .1);
    for (const s of c.slurps) { wet(s, s + .34, 520, 3400, 3.6, 5, 31); osc('sine', 300, s + .1, s + .37, gain([master], [[s + .1, 0], [s + .3, .12], [s + .36, 0]])).frequency.exponentialRampToValueAtTime(1500, at(s + .36)); blob(s + .35, 620, .4, 2.2); }
    // chewing, and a voice that is nearly saying something
    for (const [i, s] of c.chews.entries()) { hiss(s, s + .07, filter('lowpass', 700, 4, gain([master], [[s, 1.1], [s + .065, 0]])), i * .2); const v = gain([master], [[s, 0], [s + .03, .95], [s + .12, .75], [s + .17, 0]]), a = filter('bandpass', 420, 5, v), b = filter('bandpass', 1000, 7, v); a.frequency.linearRampToValueAtTime([700, 380, 640, 300][i], at(s + .15)); const o = osc('sawtooth', 104 - i * 5, s, s + .18, a); o.connect(b); o.frequency.linearRampToValueAtTime(92, at(s + .17)); } }

  // 4. The fifth note, as if nothing had happened.
  { const t = c.lockup; key(t, TUNE[4] / 2, .26, 2.8); key(t + .012, TUNE[4], .14, 2.4); key(t, 65.41, .28, 2.8); key(t, 32.7, .16, 2.8); key(t + .02, 261.63, .2, 2.6); key(t + .03, 329.63, .16, 2.6);
    osc('sine', 62, t, t + 1.4, gain([hall, send], [[t, 0], [t + .008, .26], [t + .3, .12], [t + 1.35, 0]])).frequency.linearRampToValueAtTime(58, at(t + .5));
    strings([65.41, 130.8, 196, 261.6, 329.6, 392], t, c.end, [[t, 0], [t + .5, .055], [c.fade, .04], [c.end - .1, 0]], [2600, 700]); key(c.fix + .15, TUNE[4] * 2, .06, 1.3); }
  return () => { const now = ctx.currentTime; master.gain.cancelScheduledValues(now); master.gain.setTargetAtTime(0, now, .04); all.forEach(s => { try { s.stop(now + .3); } catch { /* already over */ } }); };
}

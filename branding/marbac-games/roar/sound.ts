// The whole soundtrack, synthesised. Works the same on a live AudioContext and on an offline one.
import { CUES, type Cues } from './timeline';
/** Schedules every sound so that the intro begins at `t0` on the context's clock. Returns a function that silences it. */
export function score(ctx: BaseAudioContext, out: AudioNode, t0: number, c: Cues = CUES): () => void {
  const master = ctx.createGain(),
    limit = ctx.createDynamicsCompressor(),
    at = (t: number) => t0 + t,
    all: AudioScheduledSourceNode[] = [];
  limit.threshold.value = -9;
  limit.ratio.value = 12;
  limit.attack.value = 0.002;
  limit.release.value = 0.12;
  master.gain.value = 0.58;
  master.connect(limit).connect(out);
  // Repeatable noise, and a big dark room made from it.
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 1073741823.5 - 1;
  const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  {
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = rnd();
  }
  const room = ctx.createConvolver(),
    tail = ctx.createBuffer(2, ctx.sampleRate * 2.2, ctx.sampleRate);
  for (let k = 0; k < 2; k++) {
    const d = tail.getChannelData(k);
    let s = 0;
    for (let i = 0; i < d.length; i++) {
      const x = i / d.length;
      s += (rnd() - s) * (0.5 - 0.42 * x);
      d[i] = s * (1 - x) ** 3;
    }
  }
  room.buffer = tail;
  const wet = ctx.createGain();
  wet.gain.value = 0.5;
  room.connect(wet).connect(master);
  const gain = (to: AudioNode[], pts: [number, number][]) => {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t0);
    pts.forEach(([t, v], i) => (i ? g.gain.linearRampToValueAtTime(v, at(t)) : g.gain.setValueAtTime(v, at(t))));
    to.forEach(n => g.connect(n));
    return g;
  };
  const filter = (type: BiquadFilterType, f: number, q: number, to: AudioNode) => {
    const b = ctx.createBiquadFilter();
    b.type = type;
    b.frequency.value = f;
    b.Q.value = q;
    b.connect(to);
    return b;
  };
  const osc = (type: OscillatorType, f: number, a: number, b: number, to: AudioNode) => {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f, at(a));
    o.connect(to);
    o.start(at(a));
    o.stop(at(b));
    all.push(o);
    return o;
  };
  const hiss = (a: number, b: number, to: AudioNode, offset = 0) => {
    const s = ctx.createBufferSource();
    s.buffer = noise;
    s.loop = true;
    s.connect(to);
    s.start(at(a), offset);
    s.stop(at(b));
    all.push(s);
    return s;
  };

  // 1. Something enormous is in the room.
  {
    const g = gain(
        [master],
        [
          [0, 0],
          [c.eyes, 0.1],
          [c.inhale, 0.11],
          [c.hold - 0.02, 0.2],
          [c.hold, 0],
        ],
      ),
      f = filter('lowpass', 110, 3, g);
    f.frequency.linearRampToValueAtTime(240, at(c.inhale));
    f.frequency.linearRampToValueAtTime(900, at(c.hold));
    for (const [n, d] of [
      [36.7, 0],
      [36.7, 11],
      [55, -7],
      [73.4, 5],
    ]) {
      const o = osc('sawtooth', n, 0, c.hold, f);
      o.detune.value = d;
      o.frequency.setValueAtTime(n, at(c.inhale));
      o.frequency.exponentialRampToValueAtTime(n * 1.5, at(c.hold));
    }
  }
  // Eyes: a low bell, a semitone sour.
  for (const [f, v] of [
    [110, 0.2],
    [116.5, 0.12],
    [277, 0.06],
    [415, 0.03],
  ]) {
    const g = gain(
      [master, room],
      [
        [c.eyes, 0],
        [c.eyes + 0.01, v],
        [c.eyes + 0.3, v * 0.4],
        [c.inhale + 0.6, 0],
      ],
    );
    osc('sine', f, c.eyes, c.inhale + 0.7, g);
  }
  // 2. The breath: air, a throat, and a growl that promises a great deal.
  for (const [a, b, q, v] of [
    [260, 1500, 1.4, 0.5],
    [700, 3600, 2.5, 0.3],
  ]) {
    const g = gain(
        [master, room],
        [
          [c.inhale, 0],
          [c.inhale + 0.5, v * 0.4],
          [c.hold - 0.02, v],
          [c.hold, 0],
        ],
      ),
      f = filter('bandpass', a, q, g);
    f.frequency.setValueAtTime(a, at(c.inhale));
    f.frequency.exponentialRampToValueAtTime(b, at(c.hold));
    hiss(c.inhale, c.hold, f, a / 1000);
  }
  {
    const g = gain(
        [master],
        [
          [c.inhale + 0.3, 0],
          [c.hold - 0.02, 0.3],
          [c.hold, 0],
        ],
      ),
      chop = ctx.createGain();
    chop.gain.value = 0.5;
    chop.connect(filter('bandpass', 420, 1.2, g));
    const l = ctx.createGain();
    l.gain.value = 0.5;
    l.connect(chop.gain);
    const w = osc('square', 13, c.inhale, c.hold, l);
    w.frequency.linearRampToValueAtTime(31, at(c.hold));
    const o = osc('sawtooth', 48, c.inhale, c.hold, chop);
    o.frequency.exponentialRampToValueAtTime(105, at(c.hold));
  }
  // 3. The roar.
  const squeak = (t: number, pitch: number, v: number) => {
    const puff = (s: number, d: number, f: number[], vol: number) => {
      const g = gain(
          [master],
          [
            [s, 0],
            [s + 0.012, vol],
            [s + d * 0.6, vol * 0.8],
            [s + d, 0],
          ],
        ),
        body = filter('peaking', 1900 * pitch, 3, g);
      body.gain.value = 9;
      const o = osc('triangle', f[0] * pitch, s, s + d, body),
        p = osc(
          'square',
          f[0] * pitch,
          s,
          s + d,
          gain(
            [body],
            [
              [s, 0.16],
              [s + d, 0.1],
            ],
          ),
        );
      for (const x of [o, p]) {
        x.frequency.linearRampToValueAtTime(f[1] * pitch, at(s + d * 0.45));
        x.frequency.linearRampToValueAtTime(f[2] * pitch, at(s + d));
      }
      hiss(
        s,
        s + d,
        filter(
          'highpass',
          3500,
          1,
          gain(
            [master],
            [
              [s, 0],
              [s + 0.01, vol * 0.18],
              [s + d, 0],
            ],
          ),
        ),
      );
    };
    puff(t, 0.17, [880, 1560, 1240], v);
    puff(t + 0.2, 0.1, [980, 820, 640], v * 0.45);
  };
  squeak(c.squeak, 1, 0.4);
  // The eyes look around. In this silence you can hear them do it.
  for (const [t, f] of [
    [c.left, 900],
    [c.right, 1120],
    [c.front, 1000],
  ])
    osc(
      'triangle',
      f,
      t,
      t + 0.03,
      gain(
        [master],
        [
          [t, 0.07],
          [t + 0.025, 0],
        ],
      ),
    );
  // 4. The slam: jaw, stone, metal.
  {
    const t = c.slam,
      o = osc(
        'sine',
        150,
        t,
        t + 1.6,
        gain(
          [master],
          [
            [t, 0],
            [t + 0.004, 1],
            [t + 0.35, 0.5],
            [t + 1.5, 0],
          ],
        ),
      );
    o.frequency.exponentialRampToValueAtTime(31, at(t + 0.3));
    hiss(
      t,
      t + 0.5,
      filter(
        'lowpass',
        2600,
        0.7,
        gain(
          [master, room],
          [
            [t, 0.7],
            [t + 0.06, 0.3],
            [t + 0.45, 0],
          ],
        ),
      ),
      0.3,
    );
    for (let i = 0; i < 5; i++) {
      const s = t + i * i * 0.009;
      hiss(
        s,
        s + 0.03,
        filter(
          'bandpass',
          1500 + 700 * i,
          5,
          gain(
            [master, room],
            [
              [s, 0.8 - i * 0.12],
              [s + 0.025, 0],
            ],
          ),
        ),
        i * 0.2,
      );
    }
    for (const [f, v] of [
      [73.4, 0.2],
      [110, 0.15],
      [155.6, 0.11],
      [233, 0.07],
      [369, 0.045],
      [622, 0.025],
    ]) {
      const g = gain(
          [master, room],
          [
            [t, 0],
            [t + 0.008, v],
            [t + 0.5, v * 0.45],
            [c.end, 0],
          ],
        ),
        l = filter('lowpass', 1800, 1, g);
      l.frequency.setValueAtTime(1800, at(t));
      l.frequency.exponentialRampToValueAtTime(200, at(t + 1.4));
      osc('sawtooth', f, t, c.end, l);
      osc('sawtooth', f * 1.006, t, c.end, l);
    }
  }
  // 5. GAMES arrives like a dropped plank, then is told to stand up straight.
  for (const [d, f, v] of [
    [0, 330, 0.5],
    [0.09, 390, 0.25],
    [0.15, 420, 0.13],
  ]) {
    const t = c.games + d,
      o = osc(
        'triangle',
        f,
        t,
        t + 0.09,
        gain(
          [master, room],
          [
            [t, v],
            [t + 0.08, 0],
          ],
        ),
      );
    o.frequency.exponentialRampToValueAtTime(f * 0.55, at(t + 0.08));
  }
  squeak(c.fix, 1.5, 0.16);
  return () => {
    const now = ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setTargetAtTime(0, now, 0.04);
    all.forEach(s => {
      try {
        s.stop(now + 0.3);
      } catch {
        /* already over */
      }
    });
  };
}

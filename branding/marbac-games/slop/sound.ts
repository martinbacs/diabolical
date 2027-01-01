// The whole soundtrack, synthesised: five notes with taste, a splat, and the same five notes without.
import { CUES as c } from './timeline';
const TUNE = [392, 523.25, 659.25, 587.33, 783.99]; // G C E D G. The last one is due exactly when the hand is.
/** Schedules every sound so that the intro begins at `t0` on the context's clock. Returns a function that silences it. */
export function score(ctx: BaseAudioContext, out: AudioNode, t0: number): () => void {
  const master = ctx.createGain(),
    limit = ctx.createDynamicsCompressor(),
    at = (t: number) => t0 + t,
    all: AudioScheduledSourceNode[] = [];
  limit.threshold.value = -8;
  limit.ratio.value = 12;
  limit.attack.value = 0.002;
  limit.release.value = 0.1;
  master.gain.value = 0.5;
  master.connect(limit).connect(out);
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 1073741823.5 - 1;
  const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  {
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = rnd();
  }
  const tail = ctx.createBuffer(2, ctx.sampleRate * 2.4, ctx.sampleRate);
  for (let k = 0; k < 2; k++) {
    const d = tail.getChannelData(k);
    let s = 0;
    for (let i = 0; i < d.length; i++) {
      const x = i / d.length;
      s += (rnd() - s) * (0.6 - 0.4 * x);
      d[i] = s * (1 - x) ** 3;
    }
  }
  const gain = (to: AudioNode[], pts: [number, number][]) => {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t0);
    pts.forEach(([t, v], i) => (i ? g.gain.linearRampToValueAtTime(v, at(t)) : g.gain.setValueAtTime(v, at(t))));
    to.forEach(n => g.connect(n));
    return g;
  };
  const filter = (type: BiquadFilterType, f: number, q: number, to: AudioNode, db = 0) => {
    const b = ctx.createBiquadFilter();
    b.type = type;
    b.frequency.value = f;
    b.Q.value = q;
    b.gain.value = db;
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

  // 1. Taste. Everything here, echo included, goes through one tap that the hand shuts.
  const hall = gain(
      [master],
      [
        [0, 1],
        [c.slap - 0.004, 1],
        [c.slap, 0],
      ],
    ),
    room = ctx.createConvolver();
  room.buffer = tail;
  const wet = ctx.createGain();
  wet.gain.value = 0.55;
  room.connect(wet).connect(hall);
  c.chimes.forEach((t, i) => {
    for (const [m, v, d] of [
      [1, 0.26, 2.4],
      [2, 0.1, 1.6],
      [3.01, 0.05, 0.9],
      [5.4, 0.03, 0.4],
    ])
      osc(
        'sine',
        TUNE[i] * m,
        t,
        t + d,
        gain(
          [hall, room],
          [
            [t, 0],
            [t + 0.006, v],
            [t + d * 0.3, v * 0.35],
            [t + d, 0],
          ],
        ),
      );
  });
  {
    const f = filter(
      'lowpass',
      300,
      0.6,
      gain(
        [hall, room],
        [
          [0.1, 0],
          [1.4, 0.05],
          [c.slap - 0.1, 0.1],
          [c.slap, 0.11],
        ],
      ),
    );
    f.frequency.setValueAtTime(300, at(0.1));
    f.frequency.exponentialRampToValueAtTime(3800, at(c.slap));
    // C major, leaning ever harder on the G that never comes
    for (const [n, a] of [
      [65.4, 0.1],
      [130.8, 0.1],
      [196, 0.5],
      [261.6, 0.5],
      [329.6, 1.2],
      [392, 1.8],
      [493.9, 2.4],
      [587.3, 2.4],
    ])
      for (const d of [-6, 5]) osc('sawtooth', n, a, c.slap, f).detune.value = d;
  }
  hiss(
    c.slap - 0.28,
    c.slap,
    filter(
      'bandpass',
      700,
      1.5,
      gain(
        [master],
        [
          [c.slap - 0.28, 0],
          [c.slap - 0.02, 0.5],
          [c.slap, 0],
        ],
      ),
    ),
  ).playbackRate.setValueAtTime(1, t0);

  // 2. The hand.
  {
    const t = c.slap;
    hiss(
      t,
      t + 0.09,
      filter(
        'bandpass',
        1500,
        0.7,
        gain(
          [master],
          [
            [t, 1.7],
            [t + 0.018, 0.8],
            [t + 0.09, 0],
          ],
        ),
      ),
      0.2,
    );
    osc(
      'sine',
      190,
      t,
      t + 0.5,
      gain(
        [master],
        [
          [t, 0.95],
          [t + 0.12, 0.5],
          [t + 0.45, 0],
        ],
      ),
    ).frequency.exponentialRampToValueAtTime(42, at(t + 0.25));
    const w = filter(
      'lowpass',
      3200,
      9,
      gain(
        [master],
        [
          [t + 0.02, 0.55],
          [t + 0.2, 0.4],
          [t + 0.55, 0],
        ],
      ),
    );
    w.frequency.setValueAtTime(3200, at(t + 0.02));
    w.frequency.exponentialRampToValueAtTime(260, at(t + 0.3));
    w.frequency.exponentialRampToValueAtTime(900, at(t + 0.55));
    hiss(t + 0.02, t + 0.56, w, 0.7);
    const blob = (s: number, f: number, v: number, up = 2.6) =>
      osc(
        'sine',
        f,
        s,
        s + 0.08,
        gain(
          [master],
          [
            [s, 0],
            [s + 0.008, v],
            [s + 0.075, 0],
          ],
        ),
      ).frequency.exponentialRampToValueAtTime(f * up, at(s + 0.07));
    [
      [0.12, 240, 0.4],
      [0.2, 330, 0.34],
      [0.25, 210, 0.3],
      [0.36, 420, 0.22],
      [0.47, 300, 0.2],
      [0.6, 520, 0.13],
    ].forEach(([d, f, v]) => blob(t + d, f, v));
    // peeling off, a drip, then two eyes
    {
      const s = c.lift,
        f = filter(
          'bandpass',
          500,
          7,
          gain(
            [master],
            [
              [s, 0],
              [s + 0.1, 0.5],
              [s + 0.38, 0.2],
              [s + 0.4, 0],
            ],
          ),
        );
      f.frequency.setValueAtTime(420, at(s));
      f.frequency.exponentialRampToValueAtTime(2300, at(s + 0.4));
      hiss(s, s + 0.4, f, 0.4);
    }
    blob(c.eyeA, 380, 0.55, 2.9);
    blob(c.eyeB, 520, 0.5, 2.9);
    for (const [s, f] of [
      [c.left, 700],
      [c.right, 860],
      [c.front, 780],
    ])
      osc(
        'triangle',
        f,
        s,
        s + 0.03,
        gain(
          [master],
          [
            [s, 0.1],
            [s + 0.025, 0],
          ],
        ),
      );
  }

  // 3. The same tune, by somebody holding a kazoo for the first time.
  const kazoo = (t: number, f: number, len: number, off: number) => {
    const g = gain(
        [master],
        [
          [t, 0],
          [t + 0.02, 0.34],
          [t + len * 0.8, 0.3],
          [t + len, 0],
        ],
      ),
      nose = filter('peaking', 1150, 2.2, filter('peaking', 2700, 3, filter('highpass', 330, 0.7, g), 11), 13),
      rasp = ctx.createWaveShaper();
    rasp.curve = Float32Array.from({ length: 513 }, (_, i) => {
      const x = i / 256 - 1;
      return Math.tanh(x * 5) * 0.5 + Math.sin(x * 21) * 0.16;
    });
    rasp.connect(nose);
    const pre = ctx.createGain();
    pre.gain.value = 0.55;
    pre.connect(rasp);
    const o = osc('sawtooth', f * 0.84, t, t + len, pre);
    o.frequency.exponentialRampToValueAtTime(f * off, at(t + 0.055));
    o.frequency.setValueAtTime(f * off, at(t + len * 0.85));
    o.frequency.linearRampToValueAtTime(f * off * 0.93, at(t + len));
    const vib = ctx.createGain();
    vib.gain.value = f * 0.022;
    vib.connect(o.frequency);
    osc('sine', 6.4, t, t + len, vib);
    hiss(
      t,
      t + len,
      filter(
        'bandpass',
        3000,
        1,
        gain(
          [master],
          [
            [t, 0.03],
            [t + len, 0],
          ],
        ),
      ),
    );
  };
  TUNE.forEach((f, i) => {
    const t = c.kazoo[i];
    kazoo(t, f / 2, i < 4 ? 0.235 : 0.85, [1, 1.012, 0.985, 1.02, 0.972][i]);
    osc(
      'sine',
      i % 2 ? 98 : 65.4,
      t,
      t + 0.16,
      gain(
        [master],
        [
          [t, 0.5],
          [t + 0.15, 0],
        ],
      ),
    );
    if (i)
      hiss(
        t - 0.135,
        t - 0.1,
        filter(
          'highpass',
          6000,
          1,
          gain(
            [master],
            [
              [t - 0.135, 0.16],
              [t - 0.1, 0],
            ],
          ),
        ),
      );
  });
  // Thumb up.
  for (const [f, d] of [
    [2093, 0],
    [2637, 0.05],
  ])
    for (const m of [1, 2.76])
      osc(
        'sine',
        f * m,
        c.ding + d,
        c.cut,
        gain(
          [master],
          [
            [c.ding + d, 0],
            [c.ding + d + 0.003, 0.13 / m],
            [c.cut - 0.05, 0],
          ],
        ),
      );

  // 4. Black. Dignity. Then this.
  {
    const t = c.burp,
      g = gain(
        [master],
        [
          [t, 0],
          [t + 0.03, 2.1],
          [t + 0.3, 1.7],
          [t + 0.42, 2],
          [t + 0.55, 0],
        ],
      ),
      a = filter('bandpass', 420, 3.5, g),
      b = filter('bandpass', 1050, 5, g),
      chop = ctx.createGain();
    chop.gain.value = 0.6;
    chop.connect(a);
    chop.connect(b);
    a.frequency.setValueAtTime(330, at(t));
    a.frequency.linearRampToValueAtTime(640, at(t + 0.2));
    a.frequency.linearRampToValueAtTime(300, at(t + 0.55));
    const o = osc('sawtooth', 96, t, t + 0.56, chop);
    o.frequency.linearRampToValueAtTime(118, at(t + 0.15));
    o.frequency.linearRampToValueAtTime(61, at(t + 0.55));
    const j = ctx.createGain();
    j.gain.value = 0.45;
    j.connect(chop.gain);
    osc('square', 37, t, t + 0.56, j).frequency.linearRampToValueAtTime(21, at(t + 0.55));
    const j2 = ctx.createGain();
    j2.gain.value = 30;
    hiss(t, t + 0.56, filter('lowpass', 90, 1, j2));
    j2.connect(o.frequency);
  }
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

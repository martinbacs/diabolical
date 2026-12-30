// "The Saint Opens": the first boss. 146 beats a minute, F minor with a poisoned second note, F sharp at the end.
// Three loops, one per phase of the fight. Each is heavier than the last and the game moves on at a bar line.
import { bell as eqBell, chorus, db, each, torn, warm } from './dsp.ts';
import { PATCH, anvil, bone, clap, crash, gated, hat, inhale, kick, ride, snare, tom } from './kit.ts';
import type { Section, Song, Track } from './song.ts';
import { LAMENT, MOTIF, fit } from './zone.ts';
const NAME = 'The Saint Opens', BPM = 146, BARS = 100;
const SECTIONS: Section[] = [{ name: 'intro', from: 0, to: 4 }, { name: 'phase1', from: 4, to: 36 }, { name: 'phase2', from: 36, to: 68 }, { name: 'phase3', from: 68, to: 100 }];
type Line = [number, number, number][];
/** The zone's tune with the patience taken out: same notes, twice the attack. */
const BITE: Line[] = [[[0, 72, 1], [2, 72, 1], [3, 72, 2], [6, 68, 1], [7, 68, 1], [8, 67, 2], [10, 68, 2], [12, 65, 3]], [[0, 72, 1], [2, 72, 1], [3, 72, 2], [6, 73, 2], [8, 72, 2], [10, 68, 2], [12, 67, 2], [14, 65, 2]], [[0, 73, 1], [2, 73, 1], [3, 73, 2], [6, 70, 1], [7, 70, 1], [8, 73, 2], [10, 72, 2], [12, 70, 3]], [[0, 72, 1], [2, 72, 1], [3, 72, 2], [6, 68, 2], [8, 67, 2], [10, 64, 2], [12, 67, 2], [14, 76, 2]]];
/** Phase two: a slow scream that slides over a tritone. */
const WAIL: Line[] = [[[0, 77, 10], [10, 78, 3], [13, 77, 3]], [[0, 71, 12], [12, 72, 4]], [[0, 73, 6], [6, 72, 6], [12, 70, 4]], [[0, 72, 7], [8, 71, 4], [12, 66, 4]]];

function score(s: Song) {
  const K = kick({ low: 56, top: 330, fall: 0.016, decay: 0.19, drive: 3.4, click: 0.9 }), S = snare({ tone: 196, decay: 0.12, noise: 1.1, drive: 3.4 }), G = snare({ tone: 230, decay: 0.05, noise: 0.8 }), C = clap(), H = [hat(0.017, 131, 1), hat(0.02, 134, 2), hat(0.015, 128, 3)], O = hat(0.1, 129, 4), R = ride(), T = [tom(172, 0.17), tom(128, 0.18), tom(92, 0.24)], B = [bone(1, 1), bone(0.8, 2), bone(1.25, 3)], A = [anvil(1), anvil(0.71, 5), anvil(1.4, 6)], X = crash();
  const F = 29, Gb = 30, Db = 25, Cc = 24, Bb = 34, Bn = 35;
  const RIFF = [F, F, Gb, Cc], SINK = [F, Bn, Bb, Gb], RISE = [F, Db, Bb, Cc], SAD = [Bb, F, Gb, Cc];
  const CHORD: Record<number, number[]> = { [F]: [53, 56, 60], [Db]: [53, 56, 61], [Bb]: [53, 58, 61], [Gb]: [54, 58, 61], [Cc]: [52, 55, 60], [Bn]: [53, 59, 62] };
  for (let b = 0; b < BARS; b++) {
    const phase = b < 4 ? 0 : 1 + Math.floor((b - 4) / 32), q = b < 4 ? b : (b - 4) % 32, i = q % 4, last = q % 8 === 7, up = phase === 3 ? 1 : 0;
    const table = phase === 1 ? (q >= 16 && q < 24 ? RISE : RIFF) : phase === 2 ? SINK : phase === 3 ? (q >= 16 && q < 24 ? SAD : RISE) : [F, F, F, F], r = table[i], hold = phase === 1 && q >= 24 && q < 28 || phase === 2 && q >= 16 && q < 20;
    // Bass
    const line = phase === 0 ? '00c00c00c00c0011' : phase === 1 ? ['00c00c0c00c00131', '00c00c0c00c0a70c'][b % 2] : phase === 2 ? '-000-0c0-000-c0c' : ['0c00c00c0c00c0ac', '0c00c00c0c00c731'][b % 2];
    const cut = phase === 0 ? 0.35 + b * 0.22 : (hold ? 0.55 + (q % 4) * 0.16 : [1, 1.15, 1.45][phase - 1]) * (1 + 0.2 * Math.sin(q / 8 * Math.PI * 2));
    if (!(phase === 0 && b === 3)) for (let k = 0; k < 16; k++) if (line[k] !== '-') { const v = fit(parseInt(line[k], 13), r); s.play('bass', PATCH.fang, b, k, r + up + 12 + v, 0.74, { vel: k % 4 === 0 || v === 12 ? 1 : 0.72, cut }); }
    for (const k of phase === 2 ? [2, 6, 10, 14] : [0, 6, 12]) if (phase) s.play('sub', PATCH.bass, b, k, r + up + (r < 29 ? 12 : 0), phase === 2 ? 1.8 : 3.4, { cut: 0.5, vel: 0.5 });
    // Drums
    if (phase === 0) { s.beat('kick', K, b, ['x---------------', 'x-------x-------', 'x---x---x---x---', 'x-x-x-xxx-------'][b]); if (b === 3) s.beat('snare', S, b, '....ooooxxxx----'); s.hit('metal', A[b % 3], b, 0, 1, b % 2 ? 0.5 : -0.5); if (b < 3) s.beat('hat', k => H[k % 3], b, 'o.o.o.o.o.o.o.o.', 0.8, 0.2); }
    else {
      s.beat('kick', K, b, last ? 'x---x---x-x-x---' : hold ? 'x-------x-----x-' : phase === 1 ? ['x---x---x---x---', 'x---x---x---x-x-'][b % 2] : phase === 2 ? 'x---x---x---x---' : ['x-x-x---x-x-x---', 'x-x-x---x--xx-x-'][b % 2]);
      s.beat('snare', S, b, last ? '----x---x-xoxxxx' : hold ? '--------x-------' : phase === 3 && q >= 24 ? '--x---x---x---x-' : '----x-------x---'); if (!hold && phase > 1) s.beat('ghost', G, b, ['-------.-.-----.', '--.----.-.----.-'][b % 2], 1, -0.12);
      if (!hold) s.beat('clap', C, b, '----x-------x---', 1, 0.1);
      s.beat('hat', k => H[k % 3], b, phase === 3 ? 'x.o.x.o.x.o.x.o.' : hold ? '--o---o---o---o-' : '..o...o...o...o.', 1, 0.22); if (!hold) s.beat('open', O, b, '--x---x---x---x-', 1, 0.22);
      if (phase > 1 && !hold) s.beat('ride', R, b, phase === 3 ? 'x-o-x-o-x-o-x-o-' : 'x---x---x---x---', 1, -0.35);
      s.beat('bone', k => B[k % 3], b, ['x--x--x---x-x---', '--x--x--x-x---xx'][b % 2], phase === 2 ? 1 : 0.7, b % 2 ? 0.5 : -0.5);
      if (hold) { s.beat('metal', k => A[k % 3], b, 'x--x--x---x--x--', 1, 0.3); } else if (phase === 2 || i === 0) s.beat('metal', A[b % 3], b, phase === 2 ? '------x-------x-' : 'x---------------', 0.7, b % 2 ? 0.55 : -0.55);
      if (last) for (const [k, t] of [[9, 0], [10, 0], [11, 1], [13, 1], [14, 2], [15, 2]]) s.hit('tom', T[t], b, k, 0.9, t * 0.5 - 0.5);
      if (q % 8 === 0 || q === 20 || q === 28) s.hit('crash', X, b, 0, q === 0 ? 1.2 : 0.8, -0.25); if (last) s.hit('crash', inhale(240 / BPM, 500, 8000), b, 0, 0.8, 0.25);
    }
    // Arpeggio: sixteen notes a bar in groups of three, pulling against the drums.
    if (phase && !(phase === 1 && q < 4)) { const c = CHORD[r], fig = phase === 2 ? [0, 1, 2, 1, 0, 2, 1] : [0, 1, 2], oct = phase === 3 ? 12 : phase === 2 ? 12 : 0; for (let k = 0; k < 16; k++) { const n = (q * 16 + k) % fig.length; s.play('arp', PATCH.arp, b, k, c[fig[n]] + up + oct + (phase === 3 && k % 8 > 3 ? 12 : 0), 0.7, { vel: n === 0 ? 1 : 0.55, cut: (phase === 1 ? 0.7 + q * 0.018 : 1.2) * (phase === 3 ? 0.9 : 1), pan: k % 2 ? 0.55 : -0.55 }); } }
    // Stabs
    if (phase === 0 && b < 3) for (const n of [53, 54, 60]) s.play('stab', PATCH.stab, b, 0, n, 5, { wide: true }); if (phase === 0 && b === 3) for (const n of [41, 53, 54, 60]) s.play('stab', PATCH.stab, b, 8, n, 2, { wide: true });
    if (phase === 1 && !hold && q >= 4 || phase === 3) for (const k of phase === 3 ? [3, 6, 11, 14] : [6, 14]) for (const n of CHORD[r]) s.play('stab', PATCH.stab, b, k, n + up, 1, { vel: 0.8, pan: k % 4 ? 0.3 : -0.3 });
    if (phase === 2 && q < 16) for (const n of [r + 24, r + 25, r + 31]) s.play('stab', PATCH.stab, b, 0, n, 2.5, { wide: true });
    if (phase === 3 || phase === 2 && q >= 16) for (const n of CHORD[r]) s.play('pad', PATCH.pad, b, 0, n + up + 12, 15, { wide: true, cut: 1.6 });
    // Tunes
    const sing = (l: Line, stem: string, patch: 'lead' | 'scream' | 'bell', add = 0, vel = 0.9, glide = 0.012) => l.forEach(([k, n, d], j) => s.play(stem, PATCH[patch], b, k, n + add + up, d * 0.85, patch === 'bell' ? { vel, pan: k % 4 ? 0.4 : -0.4 } : { vel, from: j ? l[j - 1][1] + add + up : undefined, glide }));
    if (phase === 1 && q >= 8 && q < 24) { const l = q >= 16 ? (MOTIF[[0, 2, 1, 3][i]]) : BITE[i]; sing(l, 'lead', 'scream', q >= 16 && i === 2 ? 5 : 0); if (q >= 12) sing(l, 'high', 'lead', 12 + (q >= 16 && i === 2 ? 5 : 0), 0.6); }
    if (hold && phase === 1) sing(MOTIF[i], 'bell', 'bell', 12); if (phase === 1 && q >= 28) for (let k = 0; k < 16; k += q >= 30 ? 1 : 2) s.play('lead', PATCH.scream, b, k, [65, 66, 65, 64][i] + (k % 4 === 0 ? 12 : 0), 0.7, { vel: 0.5 + (q - 28) * 0.1 });
    if (phase === 2 && (q >= 4 && q < 16 || q >= 20)) sing(WAIL[i], 'lead', 'scream', 0, 0.9, 0.07); if (phase === 2 && q >= 24) sing(WAIL[i], 'high', 'lead', -5, 0.7, 0.09);
    if (phase === 3) { const n = q >= 16 && q < 24 ? LAMENT[i] : [MOTIF[0], MOTIF[2], [[0, 70, 3], [3, 70, 3], [6, 73, 5], [12, 72, 2], [14, 70, 2]] as Line, MOTIF[3]][i]; sing(n, 'lead', 'scream'); sing(n, 'high', 'lead', 12, 0.7); if (q >= 8 && q < 16 || q >= 24) sing([[[0, 60, 8], [8, 63, 7]], [[0, 61, 8], [8, 65, 7]], [[0, 61, 8], [8, 58, 7]], [[0, 60, 8], [8, 64, 7]]][i] as Line, 'under', 'scream', 0, 0.7); }
    if (q % 8 === 0) for (const n of [29, 36, 41]) s.play('drone', PATCH.drone, b, 0, n + up, b < 4 ? 62 : 126, { wide: true, cut: 1.3 });
  }
}
const eq = (hz: number, g: number) => (x: Float32Array) => eqBell(x, hz, g);
const desk: Track['desk'] = s => ({
    kick: { lufs: -17.5, fx: b => each(b, eq(3600, 3)) }, sub: { lufs: -28, duck: 0.85, lp: 140 },
    bass: { lufs: -18.5, duck: 0.65, hp: 50, fx: b => each(b, x => { const w = warm(x, db(10), 0.2), t = torn(x, 3.2), o = new Float32Array(x.length); for (let i = 0; i < o.length; i++) o[i] = w[i] * 0.7 + t[i] * 0.4; return o; }) },
    snare: { lufs: -21, hall: -20, fx: b => { const g = gated(b, s.hits.get('snare')!, 0.15); for (let c = 0; c < 2; c++) for (let i = 0; i < b[c].length; i++) b[c][i] += g[c][i] * 0.5; return b; } }, ghost: { lufs: -31 }, clap: { lufs: -28, hall: -12 },
    hat: { lufs: -32 }, open: { lufs: -31 }, ride: { lufs: -34 }, tom: { lufs: -25, hall: -12 }, bone: { lufs: -32, echo: -10, hall: -12 }, metal: { lufs: -32, hall: -7, echo: -12, hp: 300 }, crash: { lufs: -29, hall: -12 },
    arp: { lufs: -26, duck: 0.45, echo: -9, hall: -14, hp: 200 }, pad: { lufs: -28, duck: 0.6, hall: -9, hp: 220, fx: b => chorus(b, 0.003, 0.5, 0.6) }, stab: { lufs: -26, duck: 0.35, echo: -12, hall: -10, hp: 170, fx: b => each(b, x => warm(x, 3)) },
    lead: { lufs: -20.5, duck: 0.2, echo: -12, hall: -13, hp: 220, fx: b => chorus(each(b, x => warm(x, 3.2)), 0.0014, 0.8, 0.35) }, high: { lufs: -28.5, echo: -9, hall: -9, hp: 450, fx: b => chorus(b, 0.003, 0.7, 0.6) }, under: { lufs: -27.5, duck: 0.3, hall: -10, hp: 200, fx: b => chorus(b, 0.003, 0.5, 0.6) },
    bell: { lufs: -26, echo: -7, hall: -5 }, drone: { lufs: -30, duck: 0.5, hp: 60 },
});
export default { name: NAME, bpm: BPM, bars: BARS, swing: 0, target: -12, sections: SECTIONS, score, desk } satisfies Track;

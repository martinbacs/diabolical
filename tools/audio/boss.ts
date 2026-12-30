// "The Saint Opens": the first boss. 116 beats a minute, a step above the zone, F minor with a poisoned second
// note, F sharp at the end. Heavy instead of fast. Three loops, one per phase of the fight: a gallop, a breakdown
// where everything hits together, then both at once. The game moves on at a bar line.
import { bell as eqBell, chorus, db, each, torn, warm } from './dsp.ts';
import { HEAVY, PATCH, anvil, bone, cabinet, clap, crash, gated, hat, inhale, kick, mouth, ride, snare, tom } from './kit.ts';
import type { Section, Song, Track } from './song.ts';
import { LAMENT, MOTIF, fit } from './zone.ts';
const NAME = 'The Saint Opens', BPM = 116, BARS = 76;
const SECTIONS: Section[] = [{ name: 'intro', from: 0, to: 4 }, { name: 'phase1', from: 4, to: 28 }, { name: 'phase2', from: 28, to: 52 }, { name: 'phase3', from: 52, to: 76 }];
type Line = [number, number, number][];
/** The zone's tune with the patience taken out: same notes, twice the attack. */
const BITE: Line[] = [[[0, 72, 1], [2, 72, 1], [3, 72, 2], [6, 68, 1], [7, 68, 1], [8, 67, 2], [10, 68, 2], [12, 65, 3]], [[0, 72, 1], [2, 72, 1], [3, 72, 2], [6, 73, 2], [8, 72, 2], [10, 68, 2], [12, 67, 2], [14, 65, 2]], [[0, 73, 1], [2, 73, 1], [3, 73, 2], [6, 70, 1], [7, 70, 1], [8, 73, 2], [10, 72, 2], [12, 70, 3]], [[0, 72, 1], [2, 72, 1], [3, 72, 2], [6, 68, 2], [8, 67, 2], [10, 64, 2], [12, 67, 2], [14, 76, 2]]];
/** Phase two: a slow scream that slides over a tritone. */
const WAIL: Line[] = [[[0, 77, 10], [10, 78, 3], [13, 77, 3]], [[0, 71, 12], [12, 72, 4]], [[0, 73, 6], [6, 72, 6], [12, 70, 4]], [[0, 72, 7], [8, 71, 4], [12, 66, 4]]];

function score(s: Song) {
  const K = kick(HEAVY), Q = kick({ ...HEAVY, decay: 0.13 }), S = snare({ tone: 176, decay: 0.17, noise: 1.3, drive: 5.5 }), G = snare({ tone: 230, decay: 0.05, noise: 0.8 }), C = clap(), H = [hat(0.02, 131, 1), hat(0.024, 134, 2), hat(0.018, 128, 3)], O = hat(0.12, 129, 4), R = ride(), T = [tom(172, 0.17), tom(128, 0.18), tom(92, 0.24)], B = [bone(1, 1), bone(0.8, 2), bone(1.25, 3)], A = [anvil(1), anvil(0.71, 5), anvil(1.4, 6)], X = crash();
  const F = 29, Gb = 30, Db = 25, Cc = 24, Bb = 34, Bn = 35, RIFF = [F, F, Gb, Cc], SINK = [F, Bn, Bb, Gb], RISE = [F, Db, Bb, Cc], SAD = [Bb, F, Gb, Cc];
  const CHORD: Record<number, number[]> = { [F]: [53, 56, 60], [Db]: [53, 56, 61], [Bb]: [53, 58, 61], [Gb]: [54, 58, 61], [Cc]: [52, 55, 60], [Bn]: [53, 59, 62] };
  // The breakdown: kick, bass and chugs hit the same steps. Two bars, then an answer.
  const WALL = ['x--x--x-----x-x-', 'x--x--x---xx----', 'x--x--x-----x-x-', 'x-xx-xx-x-x-xxxx'];
  for (let b = 0; b < BARS; b++) {
    const phase = b < 4 ? 0 : 1 + Math.floor((b - 4) / 24), q = b < 4 ? b : (b - 4) % 24, i = q % 4, last = q % 8 === 7, up = phase === 3 ? 1 : 0, wall = phase === 2 && (q < 8 || q >= 16) || phase === 3 && q >= 20;
    const table = phase === 1 ? (q >= 16 ? RISE : RIFF) : phase === 2 ? SINK : phase === 3 ? (q >= 8 && q < 16 ? SAD : RISE) : [F, F, F, F], r = table[i], W = WALL[i];
    // Bass and its growl
    const line = phase === 0 ? '0-0-0-0-0-0-0-11' : wall ? W.replace(/x/g, '0') : phase === 1 ? ['0-0c0-0c-00c0-ac', '0-0c0-0c-0c0a731'][b % 2] : ['0c00c00c0c00c0ac', '0c00c00c0c00c731'][b % 2];
    const cut = phase === 0 ? 0.35 + b * 0.25 : [0.95, 1.2, 1.4][phase - 1] * (1 + 0.25 * Math.sin(q / 8 * Math.PI * 2));
    if (b !== 3) for (let k = 0; k < 16; k++) if (line[k] !== '-') { let n = 1; while (k + n < 16 && line[k + n] === '-' && n < (wall ? 3 : 1)) n++; const v = fit(parseInt(line[k], 13), r), o = { vel: k % 4 === 0 || v === 12 ? 1 : 0.7, cut }; s.play('bass', PATCH.fang, b, k, r + up + 12 + v, n * 0.8, o); if (phase) s.play('growl', PATCH.growl, b, k, r + up + 12 + v, n * 0.85, { ...o, wide: true }); }
    if (phase) for (const k of wall ? [0, 6, 12] : [0, 8]) s.play('sub', PATCH.bass, b, k, r + up + (r < 29 ? 12 : 0), 4, { cut: 0.5, vel: 0.6 });
    // Drums
    if (phase === 0) { s.beat('kick', K, b, ['x---------------', 'x-------x-------', 'x---x---x---x---', 'x-x-x-x-x-------'][b]); if (b === 2) s.beat('snare', S, b, '------------x-x-'); if (b === 3) s.beat('snare', S, b, 'o-o-oooox-------'); s.hit('metal', A[b % 3], b, 0, 1, b % 2 ? 0.5 : -0.5); if (b < 3) s.beat('hat', k => H[k % 3], b, 'o.o.o.o.o.o.o.o.', 0.8, 0.2); }
    else {
      const kicks = last ? 'x---x--xx-xx----' : wall ? W : phase === 1 ? ['x---x--xx---x---', 'x---x--xx-x-x-xx'][b % 2] : phase === 2 ? 'x---x---x---x---' : ['x-x-x-x-x-x-x-x-', 'x-x-x-xxx-x-xxxx'][b % 2];
      for (let k = 0; k < 16; k++) if (kicks[k] === 'x') s.hit('kick', kicks[k + 1] === 'x' || kicks[k - 1] === 'x' ? Q : K, b, k, kicks[k - 1] === 'x' ? 0.85 : 1);
      s.beat('snare', S, b, last ? '----x---x-xxxxxx' : wall ? '--------x-------' : '----x-------x---'); s.beat('clap', C, b, wall ? '--------x-------' : '----x-------x---', 1, 0.1); if (!wall) s.beat('ghost', G, b, ['-------.-.-----.', '--.----.-.----.-'][b % 2], 1, -0.12);
      s.beat('hat', k => H[k % 3], b, wall ? 'x---x---x---x---' : phase === 3 ? 'x.o.x.o.x.o.x.o.' : 'o.x.o.x.o.x.o.x.', 1, 0.22); if (!wall) s.beat('open', O, b, '--x---x---x---x-', 1, 0.22);
      if (phase === 3) s.beat('ride', R, b, 'x-o-x-o-x-o-x-o-', 1, -0.35); s.beat('bone', k => B[k % 3], b, ['x--x--x---x-x---', '--x--x--x-x---xx'][b % 2], 0.8, b % 2 ? 0.5 : -0.5);
      if (wall) s.beat('metal', k => A[k % 3], b, i % 2 ? '----x-------x---' : 'x-----------x---', 1, 0.35); else if (i === 0) s.hit('metal', A[b % 3], b, 0, 0.7, -0.5);
      if (last) for (const [k, t] of [[4, 0], [5, 0], [7, 1], [9, 1], [11, 2], [12, 2]]) s.hit('tom', T[t], b, k, 1, t * 0.5 - 0.5);
      if (q % 8 === 0 || wall && i === 0) s.hit('crash', X, b, 0, q === 0 ? 1.2 : 0.8, -0.25); if (last) s.hit('crash', inhale(240 / BPM, 500, 8000), b, 0, 0.8, 0.25);
    }
    // Chugs
    if (phase && !(phase === 1 && q < 4)) { const p = wall ? W : phase === 3 ? 'x-oox-oox-oox-oo' : ['x-oo--oox-oo--o-', 'x-oo--oox-ooxx-x'][b % 2]; for (let k = 0; k < 16; k++) if (p[k] !== '-') s.play('chug', PATCH.chug, b, k, r + up + (r < 29 ? 24 : 12) + (wall && k > 11 && i % 2 ? 1 : 0), wall ? (p[k + 1] === '-' || p[k + 1] === undefined ? 1.8 : 0.7) : 0.6, { wide: true, vel: p[k] === 'x' ? 1 : 0.65 }); }
    if (phase === 0) for (const n of [29, 41]) s.play('chug', PATCH.chug, b, 0, n, b === 3 ? 8 : 12, { wide: true });
    // Arpeggio: groups of three, pulling against the drums. Silent under the first wall.
    if (phase && !(phase === 1 && q < 8) && !(phase === 2 && q < 8)) { const c = CHORD[r]; for (let k = 0; k < 16; k++) { const n = (q * 16 + k) % 3; s.play('arp', PATCH.arp, b, k, c[n] + up + (phase === 1 ? 0 : 12), 0.7, { vel: n === 0 ? 1 : 0.55, cut: phase === 1 ? 0.8 + q * 0.02 : 1.15, pan: k % 2 ? 0.55 : -0.55 }); } }
    // Stabs and air
    if (phase === 0) for (const n of [53, 54, 60]) s.play('stab', PATCH.stab, b, b === 3 ? 8 : 0, n, b === 3 ? 3 : 6, { wide: true });
    if (phase === 1 && q >= 8 || phase === 3 && !wall) for (const k of phase === 3 ? [3, 6, 11, 14] : [6, 14]) for (const n of CHORD[r]) s.play('stab', PATCH.stab, b, k, n + up, 1, { vel: 0.8, pan: k % 4 ? 0.3 : -0.3 });
    if (wall) for (const n of [r + 24, r + 25, r + 31]) s.play('stab', PATCH.stab, b, 0, n + up, 2.5, { wide: true });
    if (phase === 3 || phase === 2 && q >= 8) for (const n of CHORD[r]) s.play('pad', PATCH.pad, b, 0, n + up + 12, 15, { wide: true, cut: 1.6 });
    // Tunes
    const sing = (l: Line, stem: string, patch: 'lead' | 'scream' | 'bell', add = 0, vel = 0.9, glide = 0.012) => l.forEach(([k, n, d], j) => s.play(stem, PATCH[patch], b, k, n + add + up, d * 0.85, patch === 'bell' ? { vel, pan: k % 4 ? 0.4 : -0.4 } : { vel, from: j ? l[j - 1][1] + add + up : undefined, glide }));
    if (phase === 1 && q >= 8) { const l = q >= 16 ? MOTIF[[0, 2, 1, 3][i]] : BITE[i], add = q >= 16 && i === 2 ? 5 : 0; sing(l, 'lead', 'scream', add); if (q >= 12) sing(l, 'high', 'lead', 12 + add, 0.6); }
    if (phase === 2 && q >= 8) { sing(WAIL[i], 'lead', 'scream', 0, 0.9, 0.07); if (q >= 16) sing(WAIL[i], 'high', 'lead', -5, 0.7, 0.09); }
    if (phase === 2 && q < 8 && i % 2) for (const [k, n] of [[8, 77], [10, 78], [13, 71]]) s.play('bell', PATCH.bell, b, k, n, 2, { pan: 0.35 });
    if (phase === 3) { const n = q >= 8 && q < 16 ? LAMENT[i] : q >= 20 ? BITE[[0, 1, 2, 3][i]] : [MOTIF[0], MOTIF[2], [[0, 70, 3], [3, 70, 3], [6, 73, 5], [12, 72, 2], [14, 70, 2]] as Line, MOTIF[3]][i]; sing(n, 'lead', 'scream'); sing(n, 'high', 'lead', 12, 0.7); if (q < 8 || q >= 16) sing([[[0, 60, 8], [8, 63, 7]], [[0, 61, 8], [8, 65, 7]], [[0, 61, 8], [8, 58, 7]], [[0, 60, 8], [8, 64, 7]]][i] as Line, 'under', 'scream', 0, 0.7); }
    if (q % 8 === 0) for (const n of [29, 36, 41]) s.play('drone', PATCH.drone, b, 0, n + up, b < 4 ? 62 : 126, { wide: true, cut: 1.3 });
  }
}
const eq = (hz: number, g: number) => (x: Float32Array) => eqBell(x, hz, g);
const desk: Track['desk'] = s => ({
    kick: { lufs: -16, grit: -4, fx: b => each(b, x => eq(3600, 3)(eq(70, 4)(x))) }, sub: { lufs: -25.5, duck: 0.85, lp: 140 },
    bass: { lufs: -18.5, duck: 0.75, grit: -12, hp: 50, fx: b => each(b, x => { const w = warm(x, db(10), 0.2), t = torn(x, 3.2), o = new Float32Array(x.length); for (let i = 0; i < o.length; i++) o[i] = w[i] * 0.7 + t[i] * 0.4; return eq(190, -2.5)(o); }) },
    snare: { lufs: -19, grit: -2, hall: -20, fx: b => { const g = gated(b, s.hits.get('snare')!, 0.2); for (let c = 0; c < 2; c++) for (let i = 0; i < b[c].length; i++) b[c][i] += g[c][i] * 0.5; return b; } }, ghost: { lufs: -31 }, clap: { lufs: -28, hall: -12 },
    hat: { lufs: -31, grit: -8 }, open: { lufs: -31 }, ride: { lufs: -34 }, tom: { lufs: -22.5, grit: -3, hall: -12 }, bone: { lufs: -31, grit: -6, echo: -10, hall: -12 }, metal: { lufs: -29, grit: -6, hall: -7, echo: -12, hp: 300 }, crash: { lufs: -29, hall: -12 },
    arp: { lufs: -26, duck: 0.45, echo: -9, hall: -14, hp: 200 }, pad: { lufs: -28, duck: 0.6, hall: -9, hp: 220, fx: b => chorus(b, 0.003, 0.5, 0.6) }, stab: { lufs: -26, duck: 0.35, echo: -12, hall: -10, hp: 170, fx: b => each(b, x => warm(x, 3)) },
    growl: { lufs: -22, duck: 0.65, hp: 180, fx: mouth(BPM, 1.5) }, chug: { lufs: -20.5, duck: 0.45, hall: -20, fx: cabinet },
    lead: { lufs: -20.5, grit: -14, duck: 0.2, echo: -12, hall: -13, hp: 220, fx: b => chorus(each(b, x => warm(x, 3.2)), 0.0014, 0.8, 0.35) }, high: { lufs: -28.5, echo: -9, hall: -9, hp: 450, fx: b => chorus(b, 0.003, 0.7, 0.6) }, under: { lufs: -27.5, duck: 0.3, hall: -10, hp: 200, fx: b => chorus(b, 0.003, 0.5, 0.6) },
    bell: { lufs: -26, echo: -7, hall: -5 }, drone: { lufs: -30, duck: 0.5, hp: 60 },
});
export default { name: NAME, bpm: BPM, bars: BARS, swing: 0, target: -11, sections: SECTIONS,
  lift: [[0, -2], [4, -0.5], [12, 0.5], [28, 0], [36, -1], [44, 1], [52, 1]], stops: [[3, 11, 16], [11, 14, 16], [27, 14, 16], [35, 13, 16], [43, 14, 16], [51, 14, 16], [71, 14, 16]], score, desk } satisfies Track;

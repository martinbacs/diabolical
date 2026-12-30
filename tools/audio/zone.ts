// "Low Procession": the first zone. 104 beats a minute, F minor. Hypnotic, warm, a little sad.
import { bell as eqBell, chorus, db, each, warm } from './dsp.ts';
import { PATCH, anvil, bone, clap, HEAVY, cabinet, crash, gated, hat, inhale, kick, mouth, snare, tom } from './kit.ts';
import type { Section, Song, Track } from './song.ts';
const NAME = 'Low Procession', BPM = 104, BARS = 68;
const SECTIONS: Section[] = [{ name: 'intro', from: 0, to: 4 }, { name: 'zone', from: 4, to: 68 }];
/** The tune of the whole game, [step, note, steps]. Bars of F minor, F minor, D flat, C. The boss track bites it apart. */
export const MOTIF: [number, number, number][][] = [[[0, 72, 3], [3, 72, 3], [6, 68, 5], [12, 67, 2], [14, 68, 2]], [[0, 65, 6], [8, 67, 2], [10, 68, 2], [12, 67, 3]], [[0, 72, 3], [3, 72, 3], [6, 73, 5], [12, 72, 2], [14, 68, 2]], [[0, 67, 6], [8, 68, 2], [10, 67, 2], [12, 64, 4]]];
/** The second tune, long and falling. B flat minor, F minor, G flat, C. */
export const LAMENT: [number, number, number][][] = [[[0, 77, 8], [8, 75, 4], [12, 73, 4]], [[0, 72, 12], [12, 68, 4]], [[0, 70, 8], [8, 73, 8]], [[0, 72, 8], [8, 76, 7]]];

/** Major chords want a major third, and D flat and G flat a sixth, where the minor ones take a minor third and a seventh. */
export const fit = (v: number, root: number) => root === 25 || root === 30 ? (v === 10 ? 9 : v === 3 ? 4 : v === 1 ? 2 : v) : root === 24 && v === 3 ? 4 : v;
function score(s: Song) {
  const K = kick({ ...HEAVY, low: 50, drive: 5 }), S = snare({ tone: 172, decay: 0.16, noise: 1.2, drive: 4.5 }), C = clap(), H = [hat(0.022, 131, 1), hat(0.026, 134, 2), hat(0.019, 128, 3)], O = hat(0.14, 129, 4), T = [tom(150), tom(112), tom(84, 0.26)], B = [bone(1, 1), bone(0.84, 2), bone(1.19, 3)], A = anvil(0.8), X = crash();
  // Which root each bar stands on. F is 29.
  const F = 29, Db = 25, Bb = 34, Gb = 30, Cc = 24, HOOK = [F, F, Db, Cc], SAD = [Bb, F, Gb, Cc], PEDAL = [F, F, F, Gb], SLOW = [F, F, Db, Db, Bb, Bb, Cc, Cc];
  const root = (b: number) => b < 12 ? PEDAL[b % 4] : b < 20 ? HOOK[b % 4] : b < 28 ? SLOW[(b - 20) % 8] : b < 36 ? HOOK[b % 4] : b < 44 ? HOOK[b % 4] : b < 52 ? SAD[b % 4] : b < 60 ? HOOK[b % 4] : PEDAL[b % 4];
  const CHORD: Record<number, number[]> = { [F]: [53, 56, 60, 63], [Db]: [53, 56, 61, 60], [Bb]: [53, 58, 61, 65], [Gb]: [54, 58, 61, 65], [Cc]: [52, 55, 60, 58] };
  const drums = (b: number) => b >= 4 && !(b >= 28 && b < 34);
  for (let b = 0; b < BARS; b++) {
    const r = root(b), full = b >= 36 && b < 60, last = b % 8 === 7, i = b % 4;
    // Bass: octaves that lean over the bar line. The filter opens and closes over eight bars.
    const cut = (b < 4 ? 0.45 + b * 0.14 : b >= 28 && b < 36 ? 0.4 + (b - 28) * 0.1 : full ? 1.25 : 0.95) * (1 + 0.28 * Math.sin((b % 8) / 8 * Math.PI * 2));
    const line = b >= 28 && b < 32 ? '0-------0-----7-' : full ? ['0-00-0c-0-00-ac-', '0-00-0c-0-0c-0ac'][b % 2] : ['0-00-0c-0-00-ac-', '0-00-0c-0-00-7-a', '0-00-0c-0-00-ac-', '0-00-0c-0-0c-731'][i];
    for (let k = 0; k < 16; k++) if (line[k] !== '-') { let n = 1; while (k + n < 16 && line[k + n] === '-' && n < 2) n++; const v = fit(parseInt(line[k], 13), r); s.play('bass', PATCH.bass, b, k, r + 12 + (v === 12 ? 12 : v), n * 0.86, { vel: k % 8 === 0 ? 1 : v === 12 ? 0.95 : 0.68, cut }); if (b >= 12 && !(b >= 28 && b < 36)) s.play('growl', PATCH.growl, b, k, r + 12 + (v === 12 ? 12 : v), n * 0.8, { wide: true, vel: k % 8 === 0 ? 1 : 0.7, cut }); if (k % 8 === 0) s.play('sub', PATCH.bass, b, k, r + (r < 29 ? 12 : 0), 3.4, { cut: 0.5, vel: 0.5 }); }
    // Drums
    if (drums(b)) {
      const kickLine = full || b >= 20 && b < 28 ? (b % 2 ? 'x--xx---x-x-x-xx' : 'x--xx---x-x-x---') : (b % 2 ? 'x-----x-x-x-----' : 'x-----x-x-----o-');
      s.beat('kick', K, b, last ? 'x-----x-x-------' : kickLine); s.beat('snare', S, b, last ? '----x---x-xxxxxx' : i === 3 ? '----x--.----x--.' : '----x-------x---');
      if (b >= 12) s.beat('clap', C, b, '----x-------x---', 1, 0.12);
      if (last) { s.hit('tom', T[0], b, 10, 0.9, -0.4); s.hit('tom', T[1], b, 13, 0.9, 0.1); s.hit('tom', T[2], b, 14, 1, 0.45); }
    } else if (b >= 30) { s.beat('kick', K, b, 'x-------x-------', 0.8); if (b === 33) for (let k = 0; k < 16; k += 2) s.hit('tom', T[k >> 2 & 1], b, k, 0.35 + k * 0.04, k / 16 - 0.5); }
    if (b >= 2) s.beat('hat', k => H[k % 3], b, b >= 28 && b < 32 ? '--.---.---.---.-' : full ? 'x.o.x.o.x.o.x.o.' : '..o...o...o...o.', 1, 0.22); if (b >= 12 && drums(b)) s.beat('open', O, b, full ? '--o---o---o---o-' : '--------------o-', 1, 0.22);
    if (b >= 8) s.beat('bone', k => B[k % 3], b, ['---x--.---x---.-', '---x--.-.--x--x-'][b % 2], 1, b % 2 ? -0.5 : -0.35);
    if (b % 8 === 4) s.hit('metal', A, b, 0, 1, 0.4); if (b % 4 === 2 && b > 12) s.hit('metal', A, b, 7, 0.5, -0.5);
    if ([4, 12, 20, 36, 44, 52, 60].includes(b)) s.hit('crash', X, b, 0, b === 36 || b === 52 ? 1 : 0.6, -0.2);
    if ([11, 19, 35, 43, 51, 59].includes(b)) s.hit('crash', inhale(240 / BPM), b, 0, 0.9, 0.2);
    // Pulse: a five-note figure over four beats, so it never lands the same way twice.
    if (b >= 6 && !(b >= 60 && b < 64)) { const c = CHORD[r], fig = [0, 2, 1, 3, 2], up = full && b % 8 > 3 ? 12 : 0, open = b < 12 ? 0.5 + (b - 6) * 0.05 : b >= 28 && b < 36 ? 0.7 + (b - 28) * 0.14 : 0.95; for (let k = 0; k < 16; k++) if (full || k % 4 !== 3) s.play('arp', PATCH.arp, b, k, c[fig[(b * 16 + k) % 5] % c.length] + up, 0.8, { vel: k % 4 === 0 ? 0.95 : 0.6, cut: open, pan: k % 2 ? 0.45 : -0.45 }); }
    // Chugs: short torn power chords that lock to the kick and leave the snare alone.
    if (full || b >= 16 && b < 20 || b >= 34 && b < 36) { const p = b % 2 ? 'x-ox--ox-xo---xx' : 'x-ox--o-x-ox--o-'; for (let k = 0; k < 16; k++) if (p[k] !== '-') s.play('chug', PATCH.chug, b, k, r + (r < 29 ? 24 : 12), k === 0 ? 1.7 : 0.62, { wide: true, vel: p[k] === 'x' ? 1 : 0.65 }); }
    // Chords
    if (b >= 20 && b < 36 || b >= 44 && b < 60) for (const n of CHORD[r]) s.play('pad', PATCH.pad, b, 0, n + (n < 55 ? 12 : 0), 15, { wide: true, cut: b >= 28 && b < 36 ? 0.75 : 1 });
    if (full && b < 44 || b >= 52 && b < 60) for (const k of [6, 14]) for (const n of CHORD[r].slice(0, 3)) s.play('stab', PATCH.stab, b, k, n, 1.2, { vel: 0.7, cut: 0.8, pan: k === 6 ? -0.3 : 0.3 });
    // Tunes
    const sing = (line: [number, number, number][], stem: string, up = 0, vel = 0.85) => line.forEach(([k, n, l], j) => s.play(stem, PATCH.lead, b, k, n + up, l * 0.9, { vel, from: j ? line[j - 1][1] + up : undefined, glide: 0.018 }));
    if (b >= 12 && b < 20 || b >= 36 && b < 44 || b >= 52 && b < 60) sing(MOTIF[i], 'lead'); if (b >= 52 && b < 60) sing(MOTIF[i], 'high', 12, 0.6);
    if (b >= 44 && b < 52) sing(LAMENT[i], 'lead', 0, 0.8); if (b >= 24 && b < 28) sing([[[0, 65, 7], [8, 68, 7]], [[0, 70, 10]], [[0, 67, 7], [8, 72, 7]], [[0, 76, 12]]][b - 24] as [number, number, number][], 'lead', 0, 0.6);
    if (b >= 28 && b < 36) for (const [k, n, l] of MOTIF[i]) if (b >= 32 || k % 6 === 0) s.play('bell', PATCH.bell, b, k, n + 12, l, { vel: 0.8, pan: k % 4 ? 0.4 : -0.4 });
    if (b >= 60 && b < 68 && i % 2 === 0) s.play('bell', PATCH.bell, b, 6, [84, 85][i >> 1], 6, { vel: 0.7, pan: 0.3 });
    if (b % 8 === 0) for (const n of [29, 36]) s.play('drone', PATCH.drone, b, 0, n, 126, { wide: true });
  }
}
const dry = (hz: number, g: number) => (x: Float32Array) => eqBell(x, hz, g);
const desk: Track['desk'] = s => ({
    kick: { lufs: -17, grit: -5, fx: b => each(b, x => dry(3200, 3)(dry(72, 4)(x))) }, sub: { lufs: -26, duck: 0.75, lp: 130 },
    bass: { lufs: -19.5, duck: 0.72, grit: -12, hp: 48, fx: b => each(b, x => dry(190, -2.5)(warm(x, db(9), 0.18))) },
    snare: { lufs: -20, grit: -3, hall: -17, fx: b => { const g = gated(b, s.hits.get('snare')!); for (let c = 0; c < 2; c++) for (let i = 0; i < b[c].length; i++) b[c][i] += g[c][i] * 0.55; return b; } }, clap: { lufs: -28, hall: -9 },
    hat: { lufs: -31, grit: -8 }, open: { lufs: -32.5 }, tom: { lufs: -23, grit: -4, hall: -10 }, bone: { lufs: -31, grit: -6, echo: -7, hall: -9 }, metal: { lufs: -34, hall: -4, echo: -8, hp: 300 }, crash: { lufs: -31, hall: -8 },
    arp: { lufs: -27.5, duck: 0.35, echo: -6, hall: -12, hp: 170 }, pad: { lufs: -26.5, duck: 0.45, hall: -7, hp: 180, fx: b => chorus(b, 0.003, 0.45, 0.6) }, stab: { lufs: -29, duck: 0.3, echo: -9, hall: -8, hp: 160 },
    growl: { lufs: -24, duck: 0.6, hp: 180, fx: mouth(BPM, 3) }, chug: { lufs: -23, duck: 0.45, hall: -18, fx: cabinet },
    lead: { lufs: -21, grit: -14, duck: 0.15, echo: -10, hall: -11, hp: 200, fx: b => chorus(each(b, x => warm(x, 1.8)), 0.0016, 0.7, 0.4) }, high: { lufs: -30, echo: -7, hall: -7, hp: 400, fx: b => chorus(b, 0.003, 0.6, 0.6) },
    bell: { lufs: -27, echo: -5, hall: -3 }, drone: { lufs: -31, duck: 0.3, hp: 60 },
});
export default { name: NAME, bpm: BPM, bars: BARS, swing: 0.1, target: -12.5, sections: SECTIONS,
  lift: [[0, 0], [4, -0.5], [12, 0], [28, -1], [34, -0.5], [36, 1.5], [60, -1]], stops: [[11, 14, 16], [19, 14, 16], [35, 12, 16], [43, 15, 16], [51, 13, 16]], score, desk } satisfies Track;

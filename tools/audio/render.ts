// Makes every audio file in assets/audio, and the timing sheet the game reads. Needs ffmpeg for the mp3 files.
//   npm run audio              everything (about two minutes)
//   npm run audio -- zone      only what is named: zone, boss, gates, ambience, sounds, or one sound such as shot
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { SR, loudness, peak, wav, type Mono, type Stereo } from './dsp.ts';
import { LEAD_IN, TICK, type Track } from './song.ts';
import { SOUNDS, ambience, makeSound } from './sounds.ts';
import { render } from './track.ts';
import zone from './zone.ts';
import boss from './boss.ts';
import gates from './gates.ts';

const OUT = new URL('../../assets/audio/', import.meta.url).pathname, TRACKS: Record<string, Track> = { zone, boss, gates }, asked = process.argv.slice(2), want = (n: string) => !asked.length || asked.includes(n);
const mp3 = (b: Stereo | Mono, file: string, rate: number) => execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'wav', '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', `${rate}k`, file], { input: wav(b) });
const SHEET = new URL('../../game/audio/tracks.json', import.meta.url), old = existsSync(SHEET) ? JSON.parse(readFileSync(SHEET, 'utf8')) : null, shapes: Record<string, string> = {}; for (const id in TRACKS) shapes[id] = old?.tracks[id]?.shape ?? '';
/** The picture of a track: 240 loudness steps, two digits each. */
const outline = (b: Stereo, t: Track) => { const from = LEAD_IN * SR, n = Math.floor(t.bars * 240 / t.bpm * SR / 240), v = Array.from({ length: 240 }, (_, i) => { let e = 0; for (let j = 0; j < n; j++) e += b[0][from + i * n + j] ** 2; return Math.sqrt(e / n); }), top = Math.max(...v); return v.map(x => String(Math.round((x / top) ** 1.5 * 99)).padStart(2, '0')).join(''); };
mkdirSync(`${OUT}sfx`, { recursive: true });
for (const id in TRACKS) if (want(id)) { const b = await render(id); shapes[id] = outline(b, TRACKS[id]); mp3(b, `${OUT}${id}.mp3`, id === 'gates' ? 128 : 192); console.log(`${id}: ${loudness(b).toFixed(1)} LUFS, peak ${(20 * Math.log10(peak(b))).toFixed(1)} dB`); }
// The same track as nobody hears it: blurred. The game plays both at once.
if (want('gates')) { const b = await render('gates#unseen'); mp3(b, `${OUT}gatesUnseen.mp3`, 96); console.log(`gates, unseen: ${loudness(b).toFixed(1)} LUFS`); }
const AIR = 48;
if (want('ambience')) { const a = ambience(AIR), pad = Math.round(LEAD_IN * SR), b = a.map(c => { const o = new Float32Array(c.length + pad); o.set(c, pad); o[Math.round(TICK * SR)] = 0.8; return o; }) as Stereo; mp3(b, `${OUT}ambience.mp3`, 128); console.log(`ambience: ${loudness(a).toFixed(1)} LUFS`); }
for (const n in SOUNDS) if (want('sounds') || want(n)) {
  for (const f of readdirSync(`${OUT}sfx`)) if (f.replace(/\d+\.\w+$/, '') === n) rmSync(`${OUT}sfx/${f}`);
  for (let i = 0; i < SOUNDS[n].takes; i++) { const b = makeSound(n, i); if (!b.every(Number.isFinite)) throw new Error(`${n} is broken`); if (b.length > SR * 0.4) mp3(b, `${OUT}sfx/${n}${i + 1}.mp3`, 96); else writeFileSync(`${OUT}sfx/${n}${i + 1}.wav`, wav(b)); }
}
const sheet = Object.fromEntries(Object.entries(TRACKS).map(([id, t]) => [id, { name: t.name, bpm: t.bpm, sections: t.sections, shape: shapes[id], ...(id === 'gates' && { unseen: 'gatesUnseen' }) }]));
writeFileSync(SHEET, JSON.stringify({ leadIn: LEAD_IN, tick: TICK, ambience: AIR, tracks: sheet }, null, 2) + '\n');

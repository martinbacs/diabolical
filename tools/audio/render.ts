// Makes every sound effect and the air in assets/audio. Needs ffmpeg for the mp3 files. The music is made by combat.py.
//   npm run audio              everything
//   npm run audio -- shot      only what is named: ambience, sounds, or one sound such as shot
import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { SR, loudness, wav, type Mono, type Stereo } from './dsp.ts';
import sheet from '../../game/audio/tracks.json' with { type: 'json' };
import { SOUNDS, ambience, makeSound } from './sounds.ts';

const OUT = new URL('../../assets/audio/', import.meta.url).pathname,
  asked = process.argv.slice(2),
  want = (n: string) => !asked.length || asked.includes(n);
const mp3 = (b: Stereo | Mono, file: string, rate: number) =>
  execFileSync(
    'ffmpeg',
    [
      '-v',
      'error',
      '-y',
      '-f',
      'wav',
      '-i',
      '-',
      '-map_metadata',
      '-1',
      '-c:a',
      'libmp3lame',
      '-b:a',
      `${rate}k`,
      file,
    ],
    { input: wav(b) },
  );
mkdirSync(`${OUT}sfx`, { recursive: true });
if (want('ambience')) {
  const a = ambience(sheet.ambience),
    pad = Math.round(sheet.leadIn * SR),
    b = a.map(c => {
      const o = new Float32Array(c.length + pad);
      o.set(c, pad);
      o[Math.round(sheet.tick * SR)] = 0.8;
      return o;
    }) as Stereo;
  mp3(b, `${OUT}ambience.mp3`, 96);
  console.log(`ambience: ${loudness(a).toFixed(1)} LUFS`);
}
for (const n in SOUNDS)
  if (want('sounds') || want(n)) {
    for (const f of readdirSync(`${OUT}sfx`)) if (f.replace(/\d+\.\w+$/, '') === n) rmSync(`${OUT}sfx/${f}`);
    for (let i = 0; i < SOUNDS[n].takes; i++) {
      const b = makeSound(n, i);
      if (!b.every(Number.isFinite)) throw new Error(`${n} is broken`);
      if (b.length > SR * 0.2 || SOUNDS[n].packed) mp3(b, `${OUT}sfx/${n}${i + 1}.mp3`, SOUNDS[n].rate ?? 96);
      else writeFileSync(`${OUT}sfx/${n}${i + 1}.wav`, wav(b));
    }
  }

// The first zone: the bare beat, over and over.
import { RIFF, bar, desk } from './beat.ts';
import type { Track } from './song.ts';
export default { name: 'Grave Pulse', bpm: 108, bars: 20, swing: 0, clean: true, target: -13, sections: [{ name: 'intro', from: 0, to: 4 }, { name: 'zone', from: 4, to: 20 }],
  score: s => { for (let b = 0; b < 20; b++) bar(s, b, b < 4 ? 0 : b < 12 ? 1 : 2, RIFF[b % 4]); }, desk } satisfies Track;

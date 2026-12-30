// The first boss: the same beat, a tad faster, with one more piece for each phase.
import { FULL, RIFF, bar, desk } from './beat.ts';
import type { Track } from './song.ts';
export default { name: 'Grave Pulse, Boss', bpm: 114, bars: 28, swing: 0, clean: true, target: -12, sections: [{ name: 'intro', from: 0, to: 4 }, { name: 'phase1', from: 4, to: 12 }, { name: 'phase2', from: 12, to: 20 }, { name: 'phase3', from: 20, to: 28 }],
  score: s => { for (let b = 0; b < 28; b++) bar(s, b, b < 4 ? 1 : b < 12 ? 2 : b < 20 ? 3 : 4, (b < 12 ? RIFF : FULL)[b % 4]); }, desk } satisfies Track;

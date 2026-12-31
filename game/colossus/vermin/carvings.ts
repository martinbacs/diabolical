// What came off the giant and went on living, carved like the Saint's children: the shapes are in engine/shaders/sculpt/relic.glsl. Few lines, because they are large and plain.
import type { Sculpture } from '../../../engine/renderer/Carvings';
const relic = (piece: number, box: Sculpture['box'], lines: number): Sculpture => ({ program: 'relic', piece, box, range: [-1.6, 1.6], zScale: 14, lines });
export const RELICS: Record<string, Sculpture> = {
  fingertip: relic(0, [.6, 0, 1.15, .62], 130), fingermid: relic(1, [.55, 0, 1.15, .62], 130), fingerroot: relic(2, [-.05, 0, 1.75, .66], 140),
  pray: relic(3, [.55, .1, 1.05, 2.05], 250), eyeball: relic(4, [0, 0, .62, .62], 120),
  shedshut: relic(5, [0, -.2, 1.05, 1.55], 240), shedsigh: relic(6, [0, -.2, 1.05, 1.75], 260), shedscream: relic(7, [0, -.3, 1.05, 1.75], 260),
};

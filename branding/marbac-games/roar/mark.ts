// The sculptures of the studio mark. After changing sculpt/mark.glsl, carve them again with tools/bake on the dev server.
import type { Sculpture } from '../../../engine/renderer/Carvings';
export const MARK: Record<string, Sculpture> = {
  crown: { program: 'mark', piece: 0, box: [0, 0.15, 1.75, 1.95], range: [-1.5, 1.5], zScale: 34, lines: 640 },
  jaw: { program: 'mark', piece: 1, box: [0, 0.03, 0.85, 1.13], range: [-1.5, 1.5], zScale: 34, lines: 390 },
  name: { program: 'mark', piece: 2, box: [0, -0.05, 3.6, 1.05], range: [-1, 1], zScale: 34, lines: 320 },
  games: { program: 'mark', piece: 3, box: [0, 0, 2.9, 0.85], range: [-1, 1], zScale: 34, lines: 160 },
};

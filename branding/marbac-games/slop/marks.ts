// The sculptures of the AI SLOP intro. After changing sculpt/slop.glsl, carve them again with tools/bake on the dev server.
import type { Sculpture } from '../../../engine/renderer/Carvings';
const one = (piece: number, box: Sculpture['box'], lines: number): Sculpture => ({
  program: 'slop',
  piece,
  box,
  range: [-2, 2],
  zScale: 34,
  lines,
});
export const SLOP_MARKS: Record<string, Sculpture> = {
  marbac: one(0, [0, 0, 3.8, 0.9], 330),
  games: one(1, [0, 0, 3.2, 0.9], 330),
  slop: one(2, [0, -0.1, 2.95, 2.15], 760),
  slap: one(3, [0, -0.45, 1.75, 2.5], 860),
  thumb: one(4, [0, -0.5, 1.25, 2.3], 620),
};

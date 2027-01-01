// The sculptures of the Spaghetti intro. After changing sculpt/spaghetti.glsl, carve them again with tools/bake on the dev server.
import type { Sculpture } from '../../../engine/renderer/Carvings';
const one = (piece: number, box: Sculpture['box'], lines: number): Sculpture => ({
  program: 'spaghetti',
  piece,
  box,
  range: [-2, 2],
  zScale: 34,
  lines,
});
export const SPAGHETTI_MARKS: Record<string, Sculpture> = {
  marbac: one(0, [0, 0, 3.8, 0.9], 330),
  games: one(1, [0, 0, 3.2, 0.9], 330),
  aislop: one(5, [0, 0, 4.4, 0.9], 330),
  slop: one(2, [0, -0.1, 2.95, 2.1], 800),
  slap: one(3, [0, -0.45, 1.75, 2.5], 860),
  fork: one(4, [0, -0.15, 1.1, 2.3], 560),
  plate: one(6, [0, -0.1, 2.6, 0.95], 300),
  ...Object.fromEntries([0, 1, 2, 3].map(i => [`man${'abcd'[i]}`, one(7 + i, [0, -0.35, 1.9, 1.95], 640)])),
};

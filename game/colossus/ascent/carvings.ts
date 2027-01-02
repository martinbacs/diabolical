// The lava bats that live inside the arm. Very small, so carved at few lines. The shapes: engine/shaders/sculpt/lavabat.glsl.
import type { Sculpture } from '../../../engine/renderer/Carvings';
import { BROOD } from '../../enemies/carvings';
const one = (piece: number, box: Sculpture['box'], lines: number): Sculpture => ({
  program: 'lavabat',
  piece,
  box,
  range: [-1, 1],
  zScale: 12,
  lines,
});
export const LAVABAT: Record<string, Sculpture> = {
  lavabat: one(0, [-0.25, 0, 1.4, 0.6], 90),
  lavabathead: one(1, [0.1, 0.08, 1.1, 0.65], 90),
  lavabatjaw: one(2, [0.4, 0, 0.6, 0.3], 50),
  lavabatwing: one(3, [0.5, -0.35, 0.75, 0.75], 90),
  lavabattip: one(4, [0.48, -0.45, 0.65, 0.7], 90),
};
/** Every carving act 2 draws, on its road and on the climb. Loaded before the act begins. */
export const ARM = [...Object.keys(BROOD), ...Object.keys(LAVABAT), 'hide'];

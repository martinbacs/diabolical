// What lives in the skin of the arm. Very small, so carved at few lines. The shapes: engine/shaders/sculpt/clinger.glsl.
import type { Sculpture } from '../../../engine/renderer/Carvings';
import { BROOD } from '../../enemies/carvings';
const one = (piece: number, box: Sculpture['box'], lines: number): Sculpture => ({
  program: 'clinger',
  piece,
  box,
  range: [-1, 1],
  zScale: 12,
  lines,
});
export const CLINGERS: Record<string, Sculpture> = {
  reaper: one(0, [-0.05, 0, 1.2, 0.6], 90),
  reaperthigh: one(1, [0.55, 0.05, 0.75, 0.3], 50),
  reaperblade: one(2, [0.5, -0.25, 0.7, 0.5], 80),
  reaperleg: one(3, [0.5, 0.05, 0.65, 0.25], 50),
  spinelink: one(4, [0, 0, 0.55, 1.15], 130),
  spinehead: one(5, [0.4, 0, 1.05, 0.65], 100),
  spinetail: one(6, [-0.4, 0, 1, 0.3], 50),
  hanged: one(7, [-0.1, 0, 1, 0.65], 100),
  hangedhead: one(8, [0.5, 0, 0.85, 0.6], 90),
  hangedupper: one(9, [0.5, 0, 0.7, 0.2], 40),
  hangedlower: one(10, [0.55, 0, 0.75, 0.35], 60),
};
/** Every carving act 2 draws, on its road and on the climb. Loaded before the act begins. */
export const ARM = [...Object.keys(BROOD), ...Object.keys(CLINGERS), 'hide'];

// Every sculpture the game uses. After changing a shape, open tools/bake/ on the dev server to carve it again.
import type { Sculpture } from '../engine/renderer/Carvings';
import { SAINT } from './bosses/PelvicSaint';
import { BROOD } from './enemies/carvings';
import { ROAD } from './zone/carvings';
import { CLINGERS } from './colossus/ascent/carvings';
const nave = (ruin: number, flesh: number): Sculpture => ({
  program: 'nave',
  piece: 0,
  box: [0, 2.9, 7.6, 3.4],
  range: [5, 34],
  persp: 7,
  zScale: 33,
  lines: 860,
  params: { uRuin: ruin, uFlesh: flesh },
});
export const CARVINGS: Record<string, Sculpture> = {
  ...SAINT,
  ...BROOD,
  ...ROAD,
  ...CLINGERS,
  ledge: { program: 'nave', piece: 1, box: [0, -1.2, 4.35, 1.5], range: [-2, 2], zScale: 34, lines: 420 },
  frame: { program: 'nave', piece: 2, box: [0, 0, 5.6, 3.15], range: [-2, 2], zScale: 34, lines: 540 },
  /** The giant's skin. Repeats every 8 units both ways. */
  hide: {
    program: 'hide',
    piece: 0,
    box: [4, 4, 4, 4],
    range: [-1.4, 1.4],
    zScale: 34,
    lines: 768,
  },
  ossuary: nave(0, 0),
  ultraviolet: nave(1, 0),
  womb: nave(0, 1),
};
/** Where the finished files are. The bundler rewrites these paths, so the game runs from any folder. */
export const FILES = Object.fromEntries(
  Object.entries(
    import.meta.glob<string>('../assets/carvings/*.webp', { eager: true, query: '?url', import: 'default' }),
  ).map(([p, u]) => [p.split('/').pop()!.replace('.webp', ''), u]),
);

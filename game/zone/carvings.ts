// The Procession: the road to the Saint. choir and columns repeat sideways; their widths are whole numbers of cells.
import type { Sculpture } from '../../engine/renderer/Carvings';
export const ROAD: Record<string, Sculpture> = {
  choir: { program: 'road', piece: 0, box: [7.5, 2.75, 7.5, 3.25], range: [-2.2, 3.5], zScale: 34, lines: 620 },
  columns: { program: 'road', piece: 1, box: [9, 2.75, 9, 3.25], range: [-2, 2], zScale: 34, lines: 700 },
  slab: { program: 'road', piece: 2, box: [0, -0.42, 1.4, 0.85], range: [-1.2, 1.2], zScale: 34, lines: 300 },
  gate: { program: 'road', piece: 3, box: [0, 2.7, 2.9, 3], range: [-1.6, 1.2], zScale: 34, lines: 800 },
};

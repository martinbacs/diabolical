import { readFileSync } from 'node:fs';
import type { Mesh } from '../engine/renderer/Deep';
/** How many triangles a body of the third zone takes. */
export const size = (body: Mesh[]) =>
  body.reduce((n, m) => {
    const b = readFileSync(`assets/gaze/${m.mesh}.bin`);
    return n + new DataView(b.buffer, b.byteOffset, b.byteLength).getUint32(4, true) * 2;
  }, 0);

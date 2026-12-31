// npm run gaze            carves every mesh of the third zone
// npm run gaze -- stray   only what you name
import { mkdirSync, writeFileSync } from 'node:fs'; import { mesh } from '../colossus/mesh.ts'; import { PARTS } from './shapes.ts';
mkdirSync('assets/gaze', { recursive: true }); const only = process.argv.slice(2);
for (const [name, part] of Object.entries(PARTS)) { if (only.length && !only.includes(name)) continue; const t = Date.now(), m = mesh(part); writeFileSync(`assets/gaze/${name}.bin`, m.file); console.log(`${name}: ${m.verts} points, ${m.tris} triangles, ${(m.file.length / 1e6).toFixed(2)} MB, ${((Date.now() - t) / 1000).toFixed(1)} s`); }

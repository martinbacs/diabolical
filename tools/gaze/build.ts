// npm run gaze            carves every mesh of the third zone's creatures
// npm run gaze -- mask    only what you name
import { mkdirSync, writeFileSync } from 'node:fs'; import { mesh } from '../colossus/mesh.ts'; import * as Undecided from './undecided.ts'; import * as Vigil from './vigil.ts';
mkdirSync('assets/gaze', { recursive: true }); const only = process.argv.slice(2);
for (const [name, part] of Object.entries({ ...Undecided.PARTS, ...Vigil.PARTS })) { if (only.length && !only.includes(name)) continue; const m = mesh(part); writeFileSync(`assets/gaze/${name}.bin`, m.file); console.log(`${name}: ${m.verts} points, ${m.tris} triangles, ${(m.file.length / 1e3).toFixed(0)} kB`); }

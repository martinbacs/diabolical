// npm run gaze            carves every mesh of the third zone
// npm run gaze -- mask    only what you name
import { mkdirSync, writeFileSync } from 'node:fs'; import { mesh } from '../colossus/mesh.ts'; import * as Place from './shapes.ts'; import * as Undecided from './undecided.ts'; import * as Vigil from './vigil.ts'; import * as Choir from './choir.ts'; import * as Vow from './vow.ts'; import * as Watcher from './watcher.ts'; import * as Dark from './dark.ts';
mkdirSync('assets/gaze', { recursive: true }); const only = process.argv.slice(2);
for (const [name, part] of Object.entries({ ...Place.PARTS, ...Undecided.PARTS, ...Vigil.PARTS, ...Choir.PARTS, ...Vow.PARTS, ...Watcher.PARTS, ...Dark.PARTS })) { if (only.length && !only.includes(name)) continue; const m = mesh(part); writeFileSync(`assets/gaze/${name}.bin`, m.file); console.log(`${name}: ${m.verts} points, ${m.tris} triangles, ${(m.file.length / 1e3).toFixed(0)} kB`); }

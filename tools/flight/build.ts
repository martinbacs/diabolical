// npm run flight            carves the bike, the shaft and what lives in it
// npm run flight -- bike    only what you name
import { mkdirSync, writeFileSync } from 'node:fs';
import { mesh } from '../colossus/mesh.ts';
import { PARTS } from './shapes.ts';
mkdirSync('assets/flight', { recursive: true });
const only = process.argv.slice(2);
for (const [name, part] of Object.entries(PARTS)) {
  if (only.length && !only.includes(name)) continue;
  const m = mesh(part);
  writeFileSync(`assets/flight/${name}.bin`, m.file);
  console.log(`${name}: ${m.verts} points, ${m.tris} triangles, ${(m.file.length / 1e3).toFixed(0)} kB`);
}

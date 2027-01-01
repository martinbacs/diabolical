// npm run spider            carves the spider that ends the level seen from above
// npm run spider -- body    only what you name
import { mkdirSync, writeFileSync } from 'node:fs';
import { mesh } from '../colossus/mesh.ts';
import { PARTS } from './shapes.ts';
mkdirSync('assets/spider', { recursive: true });
const only = process.argv.slice(2);
for (const [name, part] of Object.entries(PARTS)) {
  if (only.length && !only.includes(name)) continue;
  const m = mesh(part);
  writeFileSync(`assets/spider/${name}.bin`, m.file);
  console.log(`${name}: ${m.verts} points, ${m.tris} triangles, ${(m.file.length / 1e3).toFixed(0)} kB`);
}

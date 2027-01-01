// npm run giant            carves every mesh of the second zone
// npm run giant -- skull   only what you name
import { mkdirSync, writeFileSync } from 'node:fs';
import { mesh } from './mesh.ts';
import { PARTS as GIANT } from './shapes.ts';
import { VERMIN } from './vermin.ts';
import { FACE } from './face.ts';
import { STANDS } from './stands.ts';
const PARTS = { ...GIANT, ...VERMIN, ...FACE, ...STANDS };
mkdirSync('assets/colossus', { recursive: true });
const only = process.argv.slice(2);
for (const [name, part] of Object.entries(PARTS)) {
  if (only.length && !only.includes(name)) continue;
  const t = Date.now(),
    m = mesh(part);
  writeFileSync(`assets/colossus/${name}.bin`, m.file);
  console.log(
    `${name}: ${m.verts} points, ${m.tris} triangles, ${(m.file.length / 1e6).toFixed(2)} MB, ${((Date.now() - t) / 1000).toFixed(1)} s`,
  );
}

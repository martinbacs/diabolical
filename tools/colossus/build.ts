// npm run giant            carves every mesh of the second zone
// npm run giant -- skull   only what you name
import { mkdirSync, writeFileSync } from 'node:fs';
import { mesh } from './mesh.ts';
import { PARTS as GIANT } from './shapes.ts';
import { VERMIN } from './vermin.ts';
import { FACE } from './face.ts';
import { STANDS } from './stands.ts';
import { ASCENT } from './ascent.ts';
import { HOLD } from './hold.ts';
import { STARE } from './stare.ts';
import { ROUND } from './round.ts';
const PARTS = {
  ...GIANT,
  ...VERMIN,
  ...FACE,
  ...STANDS,
  ...ASCENT,
  ...HOLD,
  ...STARE,
  ...ROUND,
};
/** What only one place shows lies apart, so that nobody fetches it who isn't there. */
const folder = (name: string) =>
  `assets/${name in ASCENT ? 'ascent' : name in HOLD ? 'hold' : name in STARE ? 'stare' : name in ROUND ? 'round' : 'colossus'}`;
for (const f of ['assets/colossus', 'assets/ascent', 'assets/hold', 'assets/stare', 'assets/round'])
  mkdirSync(f, { recursive: true });
const only = process.argv.slice(2);
for (const [name, part] of Object.entries(PARTS)) {
  if (only.length && !only.includes(name)) continue;
  const t = Date.now(),
    m = mesh(part);
  writeFileSync(`${folder(name)}/${name}.bin`, m.file);
  console.log(
    `${name}: ${m.verts} points, ${m.tris} triangles, ${(m.file.length / 1e6).toFixed(2)} MB, ${((Date.now() - t) / 1000).toFixed(1)} s`,
  );
}

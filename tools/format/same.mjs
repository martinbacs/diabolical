// Proves that two versions of the code are the same program:  node tools/format/same.mjs <commit> [<commit>]
// Scripts are compared after the compiler has taken out comments and layout, shaders word by word (brackets apart, which the formatter leaves out where they change nothing). Without a second commit, with the files as they are.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { minify, transformWithOxc } from 'vite';
import { ours, words } from './format.mjs';

const git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 1e9 });
const [from, to] = process.argv.slice(2);
const list = at => git('ls-tree', '-r', '--name-only', at).trim().split('\n').filter(ours);
const script = async (text, path) => {
  const { code } = await transformWithOxc(text, path.replace(/mjs$/, 'ts'), { target: 'esnext' });
  const out = await minify('a.js', code, { mangle: false, compress: false });
  if (out.errors?.length) throw new Error(`${path}: ${out.errors[0].message}`);
  return out.code.replace(/"(\w+)":/g, '$1:'); // a name in quotes is the same name
};
const a = list(from);
const b = to ? list(to) : git('ls-files').trim().split('\n').filter(ours);
const both = a.filter(f => b.includes(f));
let changed = 0;
for (const f of both) {
  const old = git('show', `${from}:${f}`);
  const now = to ? git('show', `${to}:${f}`) : readFileSync(f, 'utf8');
  if (old === now) continue;
  const read = f.endsWith('.glsl') ? text => words(text).join('\n') : script;
  if ((await read(old, f)) === (await read(now, f))) continue;
  changed++;
  console.log(`not the same: ${f}`);
}
for (const f of a.filter(f => !b.includes(f))) console.log(`gone: ${f}`);
for (const f of b.filter(f => !a.includes(f))) console.log(`new: ${f}`);
console.log(`${both.length} files compared, ${changed} are not the same program.`);
if (changed) process.exitCode = 1;

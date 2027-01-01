// One way of writing for all code: one statement to a line, so that two changes only meet where they touch the same thing.
//   npm run format             writes every file the way it should be
//   npm run format -- --check  only says which files are not
//   npm run format -- --merge  from now on git formats both sides before it merges them (see README)
// Nothing it does changes what the code does; tools/format/same.mjs proves that for any two versions.
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as prettier from 'prettier';
import * as glsl from 'prettier-plugin-glsl';

const SCRIPT = { parser: 'typescript', singleQuote: true, arrowParens: 'avoid', printWidth: 120 };
const SHADER = { parser: 'glsl-parser', plugins: [glsl], printWidth: 120 };
// What a name means, written before it on the same line, gets a line of its own.
const notes = text => text.replace(/^([ \t]*)(\/\*\*(?:(?!\*\/).)*\*\/) (?=\S)/gm, '$1$2\n$1');

// 1. and 1.0 are the same number. Lines that begin with # have to stay lines.
const WORD =
  /^[ \t]*#.*$|[A-Za-z_]\w*|(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?[uUfF]?|<<=|>>=|\+\+|--|[-+*/%&|^<>=!]=|&&|\|\||\^\^|<<|>>|\S/gm;
const NUMBERS = /(?<![\w.])(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?[uUfF]?/g;
const number = n => `${parseFloat(n)}${/[.eE]/.test(n) ? 'f' : ''}${/[uU]$/.test(n) ? 'u' : ''}`;
/** What a shader says, word by word, without comments, layout and brackets. */
export const words = text =>
  (
    text
      .replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, ' ')
      .replace(/\\\n/g, ' ')
      .match(WORD) ?? []
  )
    .map(w => {
      if (/^\s*#/.test(w)) return w.replace(NUMBERS, number).replace(/[\s()]+/g, '');
      return /^\.?\d/.test(w) ? number(w) : w;
    })
    .filter(w => !/^[()]$/.test(w));
// The shader formatter takes out brackets that change nothing. Apart from those, every word has to be where it was.
async function shader(text) {
  // It puts an #endif behind an else, where it means nothing.
  const now = (await prettier.format(text, SHADER)).replace(/^(\s*)else (#endif)/gm, '$1else\n$1$2');
  const a = words(text);
  const b = words(now);
  const at = a.findIndex((w, i) => w !== b[i]);
  if (at >= 0 || a.length !== b.length) throw new Error(`the formatter would change ${a.slice(at, at + 9).join(' ')}`);
  return now;
}

export const ours = path => /\.(ts|mjs|glsl)$/.test(path);
const once = async (text, path) =>
  path.endsWith('.glsl') ? shader(text) : prettier.format(notes(await prettier.format(text, SCRIPT)), SCRIPT);
/** The formatter sometimes needs a second look at its own work before it is happy with it. */
export async function format(text, path) {
  for (let i = 0; i < 5; i++) {
    const now = await once(text, path);
    if (now === text) break;
    text = now;
  }
  return text;
}

async function main([mode, ...rest]) {
  const git = (...a) => execFileSync('git', a, { encoding: 'utf8' });
  // git calls this for a file both sides have changed: base, mine, theirs, its path.
  if (mode === '--driver') {
    const [base, mine, theirs, path] = rest;
    for (const f of [base, mine, theirs]) {
      try {
        writeFileSync(f, await format(readFileSync(f, 'utf8'), path));
      } catch {
        // A version that can't be read as code is merged as it is.
      }
    }
    try {
      execFileSync('git', ['merge-file', '-L', 'mine', '-L', 'base', '-L', 'theirs', mine, base, theirs]);
    } catch (e) {
      process.exitCode = e.status > 0 && e.status < 128 ? 1 : 2;
    }
    return;
  }
  if (mode === '--merge') {
    // Kept beside git's own files, so that it is there on every branch, also on one that is older than this tool.
    const home = resolve(git('rev-parse', '--git-common-dir').trim());
    const at = join(home, 'format');
    const { prettier, 'prettier-plugin-glsl': plugin } = JSON.parse(
      readFileSync('package.json', 'utf8'),
    ).devDependencies;
    mkdirSync(at, { recursive: true });
    copyFileSync(fileURLToPath(import.meta.url), join(at, 'format.mjs'));
    writeFileSync(
      join(at, 'package.json'),
      JSON.stringify({ private: true, dependencies: { prettier, 'prettier-plugin-glsl': plugin } }),
    );
    execFileSync('npm', ['install', '--silent', '--no-audit', '--no-fund'], { cwd: at, stdio: 'inherit' });
    git('config', 'merge.format.name', 'formats both sides, then merges');
    git('config', 'merge.format.driver', `node "${join(at, 'format.mjs')}" --driver %O %A %B %P`);
    const rules = join(home, 'info', 'attributes');
    const had = existsSync(rules) ? readFileSync(rules, 'utf8') : '';
    mkdirSync(join(home, 'info'), { recursive: true });
    if (!had.includes('merge=format'))
      writeFileSync(rules, `${had}*.ts merge=format\n*.mjs merge=format\n*.glsl merge=format\n`);
    console.log('From now on git formats both sides before it merges them.');
    return;
  }
  let off = 0;
  for (const f of git('ls-files', '-z', '--cached', '--others', '--exclude-standard').split('\0').filter(ours)) {
    if (!existsSync(f)) continue;
    const was = readFileSync(f, 'utf8');
    let now = was;
    try {
      now = await format(was, f);
    } catch (e) {
      console.warn(`${f} is left alone: ${String(e.message).split('\n')[0]}`);
    }
    if (now === was) continue;
    off++;
    if (mode === '--check') console.log(f);
    else writeFileSync(f, now);
  }
  console.log(mode === '--check' ? `${off} files are not formatted.` : `${off} files written.`);
  if (mode === '--check' && off) process.exitCode = 1;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main(process.argv.slice(2));

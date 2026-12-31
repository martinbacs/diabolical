// No graphics card here, so this only catches what a careless merge does: a file left out, or a setting used that nothing declares.
// It reads the files itself, because the test runner may keep an older copy of a shader when only a file that it includes has changed.
import { expect, it } from 'vitest'; import { readFileSync, readdirSync } from 'node:fs'; import { dirname, resolve } from 'node:path';
const read = (file: string, seen = new Set<string>()): string => { if (seen.has(file)) return ''; seen.add(file); return readFileSync(file, 'utf8').replace(/^#include "(.+)"$/gm, (_, f) => read(resolve(dirname(file), f), seen)); };
const DIR = 'engine/shaders/passes', whole = readdirSync(DIR).filter(f => f.endsWith('.glsl')).map(f => [f, read(resolve(DIR, f)).replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '')]).filter(([, s]) => /void\s+main\s*\(/.test(s));
it('every shader declares each setting before it uses it, and only once', () => {
  expect(whole.length).toBeGreaterThan(8);
  for (const [name, s] of whole) { const told = new Map<string, number>(), twice: string[] = []; for (const u of s.matchAll(/uniform\s+(?:(?:low|medium|high)p\s+)?\w+\s+([^;]+);/g)) for (const q of u[1].split(',')) { const n = q.trim().replace(/\[.*/, ''); if (told.has(n)) twice.push(n); else told.set(n, u.index); } expect(twice, name).toEqual([]); expect([...new Set([...s.matchAll(/\bu[A-Z]\w*/g)].filter(m => m.index < (told.get(m[0]) ?? 1e9)).map(m => m[0]))], name).toEqual([]); }
});

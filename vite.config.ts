import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vite';

// Lets .glsl files share code with  #include "file.glsl"
function glsl(): Plugin {
  const load = (file: string, seen: Set<string>, watch: (f: string) => void): string => {
    if (seen.has(file)) return '';
    seen.add(file);
    watch(file);
    return readFileSync(file, 'utf8').replace(/^#include "(.+)"$/gm, (_, f) =>
      load(resolve(dirname(file), f), seen, watch),
    );
  };
  return {
    name: 'glsl-include',
    enforce: 'pre',
    load(id) {
      if (id.endsWith('.glsl'))
        return `export default ${JSON.stringify(load(id, new Set(), f => this.addWatchFile(f)))}`;
    },
  };
}
// Lets the carving page (tools/bake) save its images while the dev server runs.
const carvings = (): Plugin => ({
  name: 'save-carvings',
  apply: 'serve',
  configureServer(server) {
    server.middlewares.use('/__hero', (req, res) => {
      const name = /^\/((?:hero|round)\.(?:webp|json))$/.exec(req.url ?? '')?.[1],
        own = !req.headers.origin || new URL(req.headers.origin).host === req.headers.host;
      if (!name || !own || req.method !== 'POST') {
        res.statusCode = 400;
        res.end('Bad hero file');
        return;
      }
      const parts: Buffer[] = [];
      req.on('data', d => parts.push(d));
      req.on('end', () => {
        writeFileSync(resolve('assets/hero', name), Buffer.concat(parts));
        server.moduleGraph.invalidateAll();
        res.end('ok');
      });
    });
    server.middlewares.use('/__cover', (req, res) => {
      const name = /^\/([a-z-]+)$/.exec(req.url ?? '')?.[1],
        own = !req.headers.origin || new URL(req.headers.origin).host === req.headers.host;
      if (!name || !own || req.method !== 'POST') {
        res.statusCode = 400;
        res.end('Bad layer');
        return;
      }
      const parts: Buffer[] = [];
      req.on('data', d => parts.push(d));
      req.on('end', () => {
        writeFileSync(resolve('assets/cover', `${name}.webp`), Buffer.concat(parts));
        res.end('ok');
      });
    });
    server.middlewares.use('/__carving', (req, res) => {
      const [, mark, name] = /^\/(?:(roar|slop|spaghetti|supper)\/)?([a-z]+)$/.exec(req.url ?? '') ?? [],
        own = !req.headers.origin || new URL(req.headers.origin).host === req.headers.host;
      if (!name || !own || req.method !== 'POST') {
        res.statusCode = 400;
        res.end('Bad carving');
        return;
      }
      const parts: Buffer[] = [];
      req.on('data', d => parts.push(d));
      req.on('end', () => {
        writeFileSync(
          resolve(
            mark ? `branding/marbac-games/${mark}/carvings` : name === 'hearts' ? 'assets' : 'assets/carvings',
            `${name}.webp`,
          ),
          Buffer.concat(parts),
        );
        res.end('ok');
      });
    });
  },
});
// A relative base lets one build run from any folder, including a GitHub Pages project path.
export default defineConfig({
  base: './',
  build: { rollupOptions: { input: ['index.html', 'scene.html', 'lab.html', 'ident.html', 'sound.html'] } },
  plugins: [glsl(), carvings()],
  server: {
    port: 8200,
    watch: {
      ignored: [
        '**/assets/carvings/**',
        '**/assets/cover/**',
        '**/assets/hearts.webp',
        '**/assets/hero/**',
        '**/marbac-games/*/carvings/**',
      ],
    },
  },
});

import { Renderer } from './engine/renderer/Renderer';
import { DEFAULTS } from './engine/renderer/settings';
import { CARVINGS, FILES } from './game/carvings';
import { HERO } from './game/player/sheet';
import { Encounter } from './game/Encounter';
const q = new URLSearchParams(location.search),
  c = document.querySelector('canvas')!,
  r = new Renderer(c, CARVINGS, FILES, ['body', 'skull', 'jaw', 'upper', 'fore', 'ledge', 'frame'], HERO),
  e = new Encounter(),
  s = { ...DEFAULTS, ...JSON.parse(q.get('s') || '{}') };
const W = +(q.get('w') || 1280),
  H = +(q.get('h') || 720);
r.resize(W, H, 1);
while (r.prepare(s.theme) < 1) await new Promise(r => setTimeout(r, 10));
const t = +(q.get('t') || 6);
for (let i = 0; i < t * 60; i++)
  e.step(1 / 60, { right: q.has('run') && i > t * 60 - 40, strike: q.has('fire') && i > t * 60 - 30 }, r.base[2]);
const n = +(q.get('n') || 1);
(window as any).go = (k: number) => {
  for (let i = 0; i < k; i++) e.step(1 / 60, { right: q.has('run'), strike: q.has('fire') }, r.base[2]);
  r.render(e.frame(s, r.base[2]), s);
};
for (let i = 0; i < n; i++) (window as any).go(2);
const u = new Uint8Array(4);
r.gl.readPixels(0, 0, 1, 1, r.gl.RGBA, r.gl.UNSIGNED_BYTE, u);
console.log('gl', r.gl.getError());
document.body.dataset.ok = '1';

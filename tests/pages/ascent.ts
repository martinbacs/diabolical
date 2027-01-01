// The ascent without its page: ?rest=2 or ?film=1. go(seconds, keys or 'bot'), then draw(). Nothing moves by itself.
import { Renderer } from '../../engine/renderer/Renderer';
import { DEFAULTS } from '../../engine/renderer/settings';
import { CARVINGS, FILES } from '../../game/carvings';
import { HERO } from '../../game/player/sheet';
import { Ascent } from '../../game/colossus/ascent/Ascent';
import { dodger } from '../dodger';
const q = new URLSearchParams(location.search),
  W = window as any,
  r = new Renderer(document.querySelector('canvas')!, CARVINGS, FILES, ['ledge', 'frame'], HERO),
  look = { ...DEFAULTS, lamp: 0, ...JSON.parse(q.get('look') ?? '{}') };
let w: Ascent,
  i = 0;
const start = (from: { rest?: number; film?: boolean; end?: boolean } = {}) => {
  w = W.world = new Ascent('normal', from);
  w.onHit = (x, y, cold) =>
    r.splash(x, y, cold === 1 ? 9 : cold === 3 ? 14 : 20, w.time, 70, cold === 4 ? 3 : cold === 3 ? 2 : !!cold);
  i = 0;
  r.settle();
};
start({ rest: +(q.get('rest') ?? 0), film: q.has('film'), end: q.has('end') });
r.resize(+(q.get('w') ?? 1280), +(q.get('h') ?? 720), 1);
while (r.prepare(w!.places, w!.meshes, w!.skies) < 1) await new Promise(f => setTimeout(f, 5));
W.start = start;
W.go = (s: number, keys: any = {}) => {
  const heard: string[] = [];
  for (let n = Math.round(s * 60); n > 0; n--, i++) {
    w.step(1 / 60, keys === 'bot' ? dodger(w, i) : keys, 192);
    W.log = [...(W.log ?? []), ...w.heard.map(e => ({ t: w.time, kind: e.kind, x: e.x, level: e.level }))];
    heard.push(...w.heard.map(e => e.kind));
    w.heard.length = 0;
  }
  return heard.filter(k => !/shot|hit/.test(k)).join(' ');
};
W.draw = () => {
  r.render(w.frame(look, 192), look);
  const u = new Uint8Array(4);
  r.gl.readPixels(0, 0, 1, 1, r.gl.RGBA, r.gl.UNSIGNED_BYTE, u);
  return `${r.gl.getError()} ${(r as any).deep.drawn} triangles ${w.scene} ${w.rules.kind} x=${Math.round(w.hero.x)} y=${Math.round(w.hero.y)} on=${w.hero.on} health=${w.health} t=${w.since.toFixed(1)}`;
};
console.log(W.draw());
document.body.dataset.ok = '1';

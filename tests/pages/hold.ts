// The hold without its page: start({ cut: [0], film: true }). go(seconds, keys or 'bot'), then draw(). Nothing moves by itself.
import { Renderer } from '../../engine/renderer/Renderer';
import { DEFAULTS } from '../../engine/renderer/settings';
import { CARVINGS, FILES as ALL } from '../../game/carvings';
import { HERO } from '../../game/player/sheet';
import { FILES, Hold } from '../../game/colossus/hold/Hold';
import { cutter } from '../cutter';
const q = new URLSearchParams(location.search),
  W = window as any,
  files = { ...ALL, ...FILES },
  r = new Renderer(document.querySelector('canvas')!, CARVINGS, files, ['ledge', 'frame'], HERO),
  look = { ...DEFAULTS, lamp: 0, ...JSON.parse(q.get('look') ?? '{}') };
let w: Hold,
  i = 0;
const start = (from: { cut?: number[]; film?: boolean } = {}) => {
  w = W.world = new Hold('normal', from);
  w.onHit = (x, y, cold) =>
    r.splash(x, y, cold === 1 ? 9 : cold === 3 ? 14 : 20, w.time, 70, cold === 4 ? 3 : cold === 3 ? 2 : !!cold);
  i = 0;
  r.settle();
};
start({ film: q.has('film') });
r.resize(+(q.get('w') ?? innerWidth * devicePixelRatio), +(q.get('h') ?? innerHeight * devicePixelRatio), 1);
while (r.prepare(w!.places, w!.meshes, w!.skies) < 1) await new Promise(f => setTimeout(f, 5));
W.start = start;
W.go = (s: number, keys: any = {}) => {
  const heard: string[] = [];
  for (let n = Math.round(s * 60); n > 0; n--, i++) {
    w.step(1 / 60, keys === 'bot' ? cutter(w, i) : keys, 192);
    W.log = [
      ...(W.log ?? []),
      ...w.heard.map(e => ({
        t: w.time,
        kind: e.kind,
        x: e.x,
        level: e.level,
      })),
    ];
    heard.push(...w.heard.map(e => e.kind));
    w.heard.length = 0;
  }
  return heard.filter(k => !/shot|hit/.test(k)).join(' ');
};
W.draw = () => {
  r.render(w.frame(look, 192), look);
  const u = new Uint8Array(4);
  r.gl.readPixels(0, 0, 1, 1, r.gl.RGBA, r.gl.UNSIGNED_BYTE, u);
  return `${r.gl.getError()} ${(r as any).deep.drawn} triangles ${w.scene} cuts=${w.rules.cuts} x=${Math.round(w.hero.x)} y=${Math.round(w.hero.y)} on=${w.hero.on} health=${w.health} slope=${w.rules.slope.toFixed(3)} t=${w.since.toFixed(1)}`;
};
console.log(W.draw());
document.body.dataset.ok = '1';

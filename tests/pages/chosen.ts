// The chosen without its page: ?run=2&scene=zero. go(seconds, keys or { bot: 'foes' | 'number' }), at(x), then draw().
import { Renderer } from '../../engine/renderer/Renderer';
import { DEFAULTS } from '../../engine/renderer/settings';
import { CARVINGS, FILES } from '../../game/carvings';
import { HERO } from '../../game/player/sheet';
import { Chosen } from '../../game/chosen/Chosen';
import { keys as bot } from '../picked';
const q = new URLSearchParams(location.search),
  W = window as any,
  r = new Renderer(document.querySelector('canvas')!, CARVINGS, FILES, ['ledge', 'frame'], HERO),
  look = { ...DEFAULTS, lamp: 0, ...JSON.parse(q.get('look') ?? '{}') };
let w: Chosen;
const start = (run = 0, more: any = {}) => {
  w = W.world = new Chosen('normal', 7, { run, ...more });
  w.onHit = (x, y, cold) => r.splash(x, y, cold ? 9 : 20, w.time, 70, cold === 4 ? 3 : (cold ?? false));
  r.settle();
};
start(+(q.get('run') ?? 0), q.has('scene') ? { scene: q.get('scene') } : {});
r.resize(+(q.get('w') ?? 1280), +(q.get('h') ?? 720), 1);
while (r.prepare(w!.places, w!.meshes, w!.skies) < 1) await new Promise(f => setTimeout(f, 5));
W.start = start;
W.go = (s: number, keys: any = {}) => {
  for (let i = Math.round(s * 60); i > 0; i--) {
    w.step(1 / 60, { ...(keys.bot ? bot(w, keys.bot) : keys), ...(keys.at ? { aim: w.aim(keys.at) } : {}) }, 192);
    W.log = [...(W.log ?? []), ...w.heard.map(e => ({ t: w.time, kind: e.kind, x: e.x, level: e.level }))];
    w.heard.length = 0;
  }
};
W.at = (x: number) => {
  w.hero.x = x;
  w.hero.y = Math.max(0, w.floor(x, 200));
  w.hero.vy = 0;
  w.cam = Math.max(192, x + 30);
  w.lid = 0;
  w.counter.x = w.cam + 62;
};
W.draw = () => {
  r.render(w.frame(look, 192), look);
  const u = new Uint8Array(4);
  r.gl.readPixels(0, 0, 1, 1, r.gl.RGBA, r.gl.UNSIGNED_BYTE, u);
  return `${r.gl.getError()} ${w.scene} run=${w.run} score=${w.score} x=${w.hero.x.toFixed(0)} y=${w.hero.y.toFixed(0)} health=${w.health}`;
};
console.log(W.draw());
document.body.dataset.ok = '1';

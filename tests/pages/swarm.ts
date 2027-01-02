// Under the cloth without its page: ?checkpoint=2. go(seconds, keys or 'bot'), then draw().
import { Renderer } from '../../engine/renderer/Renderer';
import { DEFAULTS } from '../../engine/renderer/settings';
import { CARVINGS, FILES } from '../../game/carvings';
import { HERO } from '../../game/player/sheet';
import { Swarm } from '../../game/swarm/Swarm';
import { measure } from './hand';
import { fighter } from '../fighter';
const q = new URLSearchParams(location.search),
  W = window as any,
  r = new Renderer(document.querySelector('canvas')!, CARVINGS, FILES, ['ledge', 'frame'], HERO),
  look = { ...DEFAULTS, lamp: 0 };
let w: Swarm;
const start = (c: number) => {
  w = W.world = new Swarm('normal', +(q.get('seed') ?? 1), c);
  w.straight = q.has('dance');
  w.onHit = (x, y, cold) => r.splash(x, y, cold ? 9 : 26, w.time, 70, cold ?? false);
};
start(+(q.get('checkpoint') ?? 0));
r.resize(+(q.get('w') ?? 1280), +(q.get('h') ?? 720), 1);
while (r.prepare(w!.places, w!.meshes, w!.skies) < 1) await new Promise(f => setTimeout(f, 5));
W.start = start;
W.go = (s: number, keys: any = {}, immune = false) => {
  if (immune) w.cheats = { ...w.cheats, immune: true };
  const t = performance.now();
  for (let n = Math.round(s * 60); n > 0; n--) {
    const k = keys === 'bot' ? fighter(w, 'good') : keys;
    w.pointer = null;
    w.step(1 / 60, k, 192);
    w.heard.length = 0;
  }
  return ((performance.now() - t) / (s * 60)).toFixed(2) + ' ms a step';
};
W.hand = () => measure(r, look, () => w.frame(look, 192));
W.draw = () => {
  r.render(w.frame(look, 192), look);
  const u = new Uint8Array(4);
  r.gl.readPixels(0, 0, 1, 1, r.gl.RGBA, r.gl.UNSIGNED_BYTE, u);
  return `${r.gl.getError()} t=${w.time.toFixed(1)} foes=${w.horde.foes.length} health=${w.health} deaths=${w.deaths} kills=${w.horde.kills} best=${w.horde.best}`;
};
W.bot = () => fighter(w, 'good');
console.log(W.draw());
document.body.dataset.ok = '1';

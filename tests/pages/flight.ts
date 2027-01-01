// The flight without its page: ?leg=1. go(seconds, keys or 'bot'), then draw(). &calm: the pilot never shoots, only throws back.
import { Renderer } from '../../engine/renderer/Renderer';
import { DEFAULTS } from '../../engine/renderer/settings';
import { CARVINGS, FILES } from '../../game/carvings';
import { HERO } from '../../game/player/sheet';
import { Ride } from '../../game/flight/Ride';
import { pilot } from '../flyer';
const q = new URLSearchParams(location.search),
  W = window as any,
  r = new Renderer(document.querySelector('canvas')!, CARVINGS, FILES, ['ledge', 'frame'], HERO),
  look = { ...DEFAULTS, lamp: 0, ...JSON.parse(q.get('look') ?? '{}') };
let w: Ride,
  n = 0,
  k: any = {};
W.jump = (t: number) => {
  w.f.t = t;
  w.f.cues = w.f.cues.filter(c => c.t > t);
  w.f.blows = [];
};
const start = (leg: number) => {
  w = W.world = new Ride('normal', +(q.get('seed') ?? 1), leg);
  w.onHit = (x, y, cold) => r.splash(x, y, cold ? 9 : 20, w.time, 70, cold === 4 ? 3 : (cold ?? false));
  k = {};
};
start(+(q.get('leg') ?? 0));
r.resize(+(q.get('w') ?? 1280), +(q.get('h') ?? 720), 1);
while (r.prepare(w!.places, w!.meshes, w!.skies) < 1) await new Promise(f => setTimeout(f, 5));
W.start = start;
W.go = (s: number, keys: any = {}) => {
  for (let i = Math.round(s * 60); i > 0; i--) {
    if (keys === 'bot' && n++ % 4 === 0) k = { ...pilot(w.f), ...(q.has('calm') ? { fire: false } : {}) };
    w.step(1 / 60, keys === 'bot' ? k : keys, 192);
    W.log = [...(W.log ?? []), ...w.heard.map(e => ({ t: w.time, kind: e.kind, x: e.x, level: e.level }))];
    w.heard.length = 0;
  }
};
W.draw = () => {
  r.render(w.frame(look, 192), look);
  const u = new Uint8Array(4);
  r.gl.readPixels(0, 0, 1, 1, r.gl.RGBA, r.gl.UNSIGNED_BYTE, u);
  return `${r.gl.getError()} leg=${w.f.leg} t=${w.f.t.toFixed(1)} tip=${w.f.tip} health=${w.health} deaths=${w.deaths}`;
};
console.log(W.draw());
document.body.dataset.ok = '1';

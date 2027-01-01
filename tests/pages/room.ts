// The third zone's first rooms without their page: ?checkpoint=2. go(seconds, keys, [gaze x, y] on the road) plays on by hand, or go(seconds, 'bot').
import { Renderer } from '../../engine/renderer/Renderer';
import { DEFAULTS } from '../../engine/renderer/settings';
import { CARVINGS, FILES } from '../../game/carvings';
import { HERO } from '../../game/player/sheet';
import { Unseen } from '../../game/gaze/Unseen';
import { seer } from '../seer';
const q = new URLSearchParams(location.search),
  W = window as any,
  r = new Renderer(document.querySelector('canvas')!, CARVINGS, FILES, ['ledge', 'frame'], HERO),
  look = { ...DEFAULTS, lamp: 0 };
let w: Unseen;
const start = (c: number, seed = 1) => {
  w = W.world = new Unseen('normal', seed, c);
  w.onHit = (x, y) => r.splash(x, y, 26, w.time);
};
start(+(q.get('checkpoint') ?? 0), +(q.get('seed') ?? 1));
r.resize(+(q.get('w') ?? 1280), +(q.get('h') ?? 720), 1);
while (r.prepare(w!.places, w!.meshes) < 1) await new Promise(f => setTimeout(f, 5));
W.start = start;
W.go = (s: number, keys: any = {}, at?: [number, number], god = true) => {
  const heard: string[] = [];
  for (let n = Math.round(s * 60); n > 0; n--) {
    if (god) w.health = w.max;
    w.step(
      1 / 60,
      keys === 'bot' ? seer(w) : at ? { ...keys, aim: [at[0] - w.hero.x, at[1] - w.hero.y - 24] } : keys,
      192,
    );
    heard.push(...w.heard.map(e => e.kind));
    w.heard.length = 0;
  }
  return heard.filter(k => !/shot|step|hit|land$|jump/.test(k)).join(' ');
};
W.draw = () => {
  r.render(w.frame(look, 192), look);
  const u = new Uint8Array(4);
  r.gl.readPixels(0, 0, 1, 1, r.gl.RGBA, r.gl.UNSIGNED_BYTE, u);
  return `${r.gl.getError()} ${(r as any).deep.drawn} triangles x=${Math.round(w.hero.x)} y=${Math.round(w.hero.y)} t=${w.time.toFixed(1)} strays=${w.room.strays.map(f => f.state)} choir=${w.room.choir.t.toFixed(1)}/${w.room.choir.hp} watcher=${w.room.watcher ? [w.room.watcher.phase, w.room.watcher.bar, w.room.watcher.clock.toFixed(2), w.room.watcher.open > 0, ...w.room.watcher.attacks.map(a => a.kind)] : '-'}`;
};
console.log(W.draw());
document.body.dataset.ok = '1';

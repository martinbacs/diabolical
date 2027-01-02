// The second zone without its page: ?from=climb&checkpoint=1, ?from=crown&phase=2, ?from=fall, ?from=tips or ?from=ends for where the arm tips and the end of the climb, &raised=1 for the stretch in store. go(seconds, keys) plays on by hand, or go(seconds, 'bot'). Nothing moves by itself.
import { Renderer } from '../../engine/renderer/Renderer';
import { DEFAULTS } from '../../engine/renderer/settings';
import { CARVINGS, FILES } from '../../game/carvings';
import { HERO } from '../../game/player/sheet';
import { Colossus, type From } from '../../game/colossus/Colossus';
import { climber } from '../climber';
import { clarity } from './clear';
const q = new URLSearchParams(location.search),
  W = window as any,
  r = new Renderer(document.querySelector('canvas')!, CARVINGS, FILES, ['ledge', 'frame'], HERO),
  look = { ...DEFAULTS, lamp: 0 };
let w: Colossus,
  i = 0;
const start = (f: From) => {
  w = W.world = new Colossus('normal', f);
  w.onHit = (x, y, cold) =>
    r.splash(
      x,
      y,
      cold === 1 ? 9 : cold === 3 ? 14 : cold ? 20 : 26,
      w.time,
      cold === 2 ? 120 : 70,
      cold === 4 ? 3 : cold === 3 ? 2 : !!cold,
    );
  i = 0;
};
start(
  q.get('from') === 'blast'
    ? { blast: true }
    : q.get('from') === 'heart'
      ? { heart: +(q.get('phase') ?? 0) }
      : q.get('from') === 'fall'
        ? { fall: true }
        : q.get('from') === 'crown'
          ? { crown: +(q.get('phase') ?? 0) }
          : /^(tips|ends)$/.test(q.get('from') ?? '')
            ? { arm: q.get('from') as 'tips' }
            : { checkpoint: +(q.get('checkpoint') ?? 0), raised: q.has('raised') },
);
r.resize(+(q.get('w') ?? 1280), +(q.get('h') ?? 720), 1);
while (r.prepare(w!.places, w!.meshes) < 1) await new Promise(f => setTimeout(f, 5));
W.start = start;
W.go = (s: number, keys: any = {}, god = true) => {
  const heard: string[] = [];
  for (let n = Math.round(s * 60); n > 0; n--, i++) {
    if (god) w.health = w.max;
    w.step(1 / 60, keys === 'bot' ? climber(w, i) : keys, 192);
    heard.push(...w.heard.map(e => e.kind));
    w.heard.length = 0;
  }
  return heard.filter(k => !/shot|step|hit|land$|jump/.test(k)).join(' ');
};
W.draw = () => {
  r.render(w.frame(look, 192), look);
  const u = new Uint8Array(4);
  r.gl.readPixels(0, 0, 1, 1, r.gl.RGBA, r.gl.UNSIGNED_BYTE, u);
  return `${r.gl.getError()} ${(r as any).deep.drawn} triangles ${w.scene} ${w.climb.part} x=${Math.round(w.hero.x)} y=${Math.round(w.hero.y)} t=${w.since.toFixed(1)}`;
};
console.log(W.draw());
document.body.dataset.ok = '1';
/** How clearly what threatens him now stands out: every mesh that is keen, and all the blood when blood is given. */
W.clarity = (blood = false, own?: (m: string) => boolean, pieces = false) => {
  const f = w.frame(look, 192),
    is = own ?? (() => false),
    g = {
      ...f,
      pieces: pieces ? [] : f.pieces,
      blood: blood ? { ...f.blood!, n: 0 } : f.blood,
      scene: { ...f.scene!, meshes: f.scene!.meshes.filter(m => !(is(m.mesh) || m.keen)) },
    } as typeof f;
  return clarity(r, look, f, g);
};

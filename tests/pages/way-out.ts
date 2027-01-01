// From the Saint's last breath to the first step on the arm, as the game joins them. ?x=-60: where he stands. go(seconds, keys) plays on by hand, draw() draws. ?last keeps the last shot.
import { Renderer } from '../../engine/renderer/Renderer';
import { DEFAULTS } from '../../engine/renderer/settings';
import { CARVINGS, FILES } from '../../game/carvings';
import { HERO } from '../../game/player/sheet';
import { Run } from '../../game/Run';
import { Colossus, SKIES } from '../../game/colossus/Colossus';
const q = new URLSearchParams(location.search),
  W = window as any,
  c = document.querySelector('canvas')!,
  r = new Renderer(c, CARVINGS, FILES, ['body', 'skull', 'jaw', 'upper', 'fore', 'ledge', 'frame'], HERO),
  look = { ...DEFAULTS, lamp: 0 },
  pause = () => new Promise(f => setTimeout(f, 5));
let w: Run | Colossus = new Run('normal', { saint: true, phase: 2 });
const meet = () => {
  w.onHit = (x, y, cold) => r.splash(x, y, cold === 1 ? 9 : cold ? 20 : 26, w.time, cold === 2 ? 120 : 70, !!cold);
  W.world = w;
};
meet();
r.resize(+(q.get('w') ?? 1280), +(q.get('h') ?? 720), 1);
while (r.prepare(w.places!) < 1) await pause();
const next = new Colossus('normal');
while (r.ahead(next.places, next.meshes, SKIES) < 1) await pause();
W.heard = [];
const step = (keys: object) => {
  if (w instanceof Run && w.finished) {
    W.draw();
    w = new Colossus('normal', { cast: w.grasp?.skipped ? 'skip' : 'whole' });
    while (r.prepare(w.places!, w.meshes, w.skies) < 1);
    r.settle();
    meet();
  }
  w.step(1 / 60, keys, 192);
  W.heard.push(...w.heard.splice(0).map(e => [W.n / 60, e.kind, e.level ?? 1]));
  W.n++;
};
W.n = 0;
W.go = (s: number, keys = {}) => {
  for (let i = Math.round(s * 60); i > 0; i--) step(keys);
};
W.draw = () => {
  const f = w.frame(look, 192);
  if (q.has('old')) f.breach = undefined;
  else f.shards = undefined;
  r.render(f, look);
  const u = new Uint8Array(4);
  r.gl.readPixels(0, 0, 1, 1, r.gl.RGBA, r.gl.UNSIGNED_BYTE, u);
  return `${r.gl.getError()} ${w.scene} ${w instanceof Run ? w.grasp?.t.toFixed(2) : w.since.toFixed(2)} x=${Math.round(w.hero.x)}`;
};
{
  const run = w as Run,
    h = run.hero,
    x = +(q.get('x') ?? -60);
  run.fight!.hp = 1;
  for (let i = 0; i < 900 && !run.last && run.scene !== 'won'; i++) {
    run.health = 3;
    h.x = x;
    run.step(1 / 60, { strike: true, aim: [-h.x, 67 - h.y - 24] }, 192);
  }
  if (!q.has('last')) {
    for (let i = 0; i < 1500 && !run.grasp; i++) run.step(1 / 60, {}, 192);
  }
  run.heard.length = 0;
}
document.body.dataset.ok = '1';

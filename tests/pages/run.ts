// Draws chosen moments of a run, for stills and for checking by eye. window.go(steps, keys) moves on; window.show() draws.
// ?from=checkpoint &saint &phase=1 &only=bite &level=hard &torn &w=1280 &h=720
import { Renderer } from '../../engine/renderer/Renderer';
import { DEFAULTS } from '../../engine/renderer/settings';
import { CARVINGS, FILES } from '../../game/carvings';
import { HERO } from '../../game/player/sheet';
import { Run } from '../../game/Run';
import { BROOD } from '../../game/enemies/carvings';
import { bot } from '../bot';
import { clarity, without } from './clear';
const q = new URLSearchParams(location.search),
  W = window as any,
  c = document.querySelector('canvas')!,
  r = new Renderer(c, CARVINGS, FILES, ['body', 'skull', 'jaw', 'upper', 'fore', 'ledge', 'frame'], HERO),
  run = new Run((q.get('level') ?? 'normal') as any, {
    checkpoint: +(q.get('from') ?? 0),
    saint: q.has('saint'),
    phase: +(q.get('phase') ?? 0),
  }),
  look = { ...DEFAULTS, ...JSON.parse(q.get('s') ?? '{}') };
if (q.has('torn')) run.cheats = { ...run.cheats, torn: true };
if (q.has('solo')) run.fight!.solo = +q.get('solo')!;
if (q.has('only')) run.fight!.only = q.get('only') as any;
run.onHit = (x, y, cold) =>
  r.splash(x, y, cold === 1 ? 9 : cold ? 20 : 26, run.time, cold === 2 ? 120 : 70, cold === 4 ? 3 : !!cold);
r.resize(+(q.get('w') ?? 1280), +(q.get('h') ?? 720), 1);
while (r.prepare(run.places) < 1) await new Promise(f => setTimeout(f, 10));
W.run = run;
W.go = (n: number, keys = {}) => {
  for (let i = 0; i < n; i++) {
    run.step(1 / 60, keys, 192);
    if (i % 3 === 0) run.frame(look, 192);
  }
};
let n = 0;
W.play = (k: number) => {
  for (let i = 0; i < k; i++) run.step(1 / 60, bot(run, n++), 192);
};
W.show = () => {
  r.render(run.frame(look, 192), look);
  const u = new Uint8Array(4);
  r.gl.readPixels(0, 0, 1, 1, r.gl.RGBA, r.gl.UNSIGNED_BYTE, u);
  return r.gl.getError();
};
/** How clearly these pieces, or the fires, stand out right now. */
W.clarity = (pieces: string[], fires = false, side = 0) => {
  const f = run.frame(look, 192);
  return clarity(
    r,
    look,
    f,
    without(f, p => pieces.includes(p.piece) && (!side || p.mirror === -side), fires),
  );
};
/** The same for every creature on the road that is in the picture. */
W.creatures = () => {
  const f = run.frame(look, 192),
    ox = -run.cam;
  return run.foes
    .filter(o => Math.abs(o.x + ox) < 170 && !(o.depth > 0.3) && o.y < 170)
    .sort((a, b) => Math.abs(a.x - run.hero.x) - Math.abs(b.x - run.hero.x))
    .slice(0, 3)
    .map(o => ({
      kind: o.kind,
      mode: o.mode,
      x: Math.round(o.x),
      ...clarity(
        r,
        look,
        f,
        without(f, p => p.piece in BROOD && Math.hypot(p.x - o.x - ox, p.y - run.ground - o.y - 14) < 34, false),
      ),
    }));
};
document.body.dataset.ok = '1';

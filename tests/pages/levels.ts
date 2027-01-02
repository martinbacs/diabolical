// Any place admin mode can jump to, played by the test players: for the pictures of the Levels screen, see tools/cover/levels.cjs.
// ?spot=Saint 1 (the beginning of its name is enough) or ?zone=4 for what has no spots. go(seconds), then draw().
import { Renderer } from '../../engine/renderer/Renderer';
import { DEFAULTS } from '../../engine/renderer/settings';
import { CARVINGS, FILES } from '../../game/carvings';
import { HERO } from '../../game/player/sheet';
import { SPOTS } from '../../game/admin/spots';
import { Run } from '../../game/Run';
import { Colossus } from '../../game/colossus/Colossus';
import { Swarm } from '../../game/swarm/Swarm';
import { Unseen } from '../../game/gaze/Unseen';
import { Ride } from '../../game/flight/Ride';
import { Chosen } from '../../game/chosen/Chosen';
import { bot } from '../bot';
import { climber } from '../climber';
import { fighter } from '../fighter';
import { seer } from '../seer';
import { pilot } from '../flyer';
import { keys as picked } from '../picked';
// The same every time: some places draw their luck from the clock.
Date.now = () => 7;
const q = new URLSearchParams(location.search),
  W = window as any,
  r = new Renderer(document.querySelector('canvas')!, CARVINGS, FILES, ['ledge', 'frame'], HERO),
  look = { ...DEFAULTS, lamp: 0 },
  spot = SPOTS.find(s => s.name.startsWith(q.get('spot') ?? '-')),
  w: any = spot
    ? spot.start('normal')
    : q.get('zone') === '5'
      ? new Chosen('normal', 7, { run: +(q.get('run') ?? 0) })
      : new Ride('normal', 1, +(q.get('leg') ?? 0));
w.onHit = (x: number, y: number, cold?: number) =>
  r.splash(
    x,
    y,
    cold === 1 ? 9 : cold === 3 ? 14 : cold ? 20 : 26,
    w.time,
    cold === 2 ? 120 : 70,
    cold === 4 ? 3 : cold === 3 ? 2 : !!cold,
  );
r.resize(+(q.get('w') ?? 960), +(q.get('h') ?? 540), 1);
while (r.prepare(w.places, w.meshes, w.skies) < 1) await new Promise(f => setTimeout(f, 5));
let i = 0,
  held = {};
const keys = () =>
  w instanceof Run
    ? bot(w, i)
    : w instanceof Colossus
      ? climber(w, i)
      : w instanceof Swarm
        ? fighter(w, 'good')
        : w instanceof Unseen
          ? seer(w)
          : w instanceof Ride
            ? (held = i % 4 ? held : pilot(w.f))
            : picked(w as Chosen, 'foes');
/** Plays on. Every third step is drawn small, so that what flows goes on flowing. */
W.go = (s: number, flows = false) => {
  for (let n = Math.round(s * 60); n > 0; n--, i++) {
    w.health = w.max;
    w.step(1 / 60, keys(), 192);
    w.heard.length = 0;
    if (flows && i % 3 === 0) r.render(w.frame({ ...look, detailRes: 180 }, 192), { ...look, detailRes: 180 });
  }
};
W.draw = () => {
  r.render(w.frame(look, 192), look);
  return r.canvas.toDataURL('image/png').split(',')[1];
};
W.world = w;
document.body.dataset.ok = '1';

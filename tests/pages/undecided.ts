// Zone 3's creatures beside the hero, for judging its poses. draw(poses, half, x, y): poses as in game/gaze/undecided.ts, half: how much is seen; clocks: poses of the Vigil; vows: of the Vow.
import { Renderer, type Light } from '../../engine/renderer/Renderer';
import { DEFAULTS } from '../../engine/renderer/settings';
import { CARVINGS, FILES } from '../../game/carvings';
import { HERO } from '../../game/player/sheet';
import { Hero } from '../../game/player/Hero';
import { Limbs } from '../../game/player/Limbs';
import { Marks } from '../../game/Marks';
import { colours } from '../../game/Encounter';
import { lin } from '../../game/levels/themes';
import * as G from '../../game/colossus/giant';
import { Camera, type Spot } from '../../game/colossus/space';
import * as U from '../../game/gaze/undecided';
import * as V from '../../game/gaze/Vigil';
import * as O from '../../game/gaze/Vow';
const W = window as any,
  r = new Renderer(document.querySelector('canvas')!, CARVINGS, FILES, ['ledge', 'frame'], HERO),
  look = { ...DEFAULTS, lamp: 0 },
  cam = new Camera(),
  hero = new Hero(),
  S: Spot = { p: [0, 0, 0], t: [1, 0, 0], u: [0, 1, 0], n: [0, 0, 1] };
r.resize(1280, 720, 1);
while (r.prepare(['husk', 'hide'], U.FILES) < 1) await new Promise(f => setTimeout(f, 5));
W.U = U;
W.draw = (poses: U.Pose[], half = 60, x = 0, y = 40, bones = false, clocks: V.Pose[] = [], vows: O.Pose[] = []) => {
  cam.aim(S, { half, x, y, yaw: -0.08, pitch: 0.05, roll: 0 }, 16 / 9);
  const k = 108 / half,
    to = (a: number, b: number) => cam.see([a, b, 0]),
    l: Light[] = [
      { at: [-190, 240, 90], range: 620, color: lin('#b9a8ff'), k: 2, air: 0.0001 },
      { at: [210, 150, -60], range: 520, color: lin('#ff5a8a'), k: 1.6, air: 0.0001 },
    ],
    limbs = new Limbs(),
    foes = new Limbs();
  for (const p of poses)
    if (p.state !== 'ghost') {
      const c = U.chest(p),
        q = to(...c);
      l.push({ at: [q.x, q.y, 60], range: 34 * k, color: lin('#ff7a4a'), k: 1.6, air: 0.2 });
    }
  if (bones)
    for (const p of poses)
      for (const [a, b] of U.blades(p)) {
        const A = to(...a),
          B = to(...b);
        foes.part([A.x, A.y, 90], 1, [B.x, B.y, 90], 1, 3);
      }
  for (const p of clocks)
    if (p.open > 0) {
      const q = to(...V.weight(p));
      l.push({ at: [q.x, q.y, 50], range: 60 * k, color: lin('#ff7a4a'), k: 2 * p.open, air: 0.3 });
    }
  for (const p of vows)
    for (const i of [0, 1]) {
      const q = to(...O.heart(p, i));
      l.push({ at: [q.x, q.y, 50], range: 60 * k, color: lin('#ff7a4a'), k: 0.4 + 2 * p.open[i], air: 0.15 });
    }
  const sprites = hero.sprites(1, 0).map(p => {
    const q = to(p.x, p.y);
    return { ...p, x: q.x, y: q.y, scale: p.scale * q.k, z: 44 * k };
  });
  r.render(
    {
      time: 1,
      cam: 0,
      ground: -9999,
      pieces: [],
      limbs,
      foes,
      sprites,
      marks: new Marks(),
      lights: l.slice(0, 8),
      colours: { ...colours('giant'), win: [0, 9999] },
      hurt: 0,
      beat: 0,
      focus: [0, 108],
      calm: 0,
      scene: G.scene(cam, [...poses.flatMap(U.undecided), ...clocks.flatMap(V.vigil), ...vows.flatMap(O.vow)], 0, true),
    },
    look,
  );
  return r.gl.getError();
};
W.hero = hero;
document.body.dataset.ok = '1';

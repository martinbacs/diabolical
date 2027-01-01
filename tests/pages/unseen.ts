// How things look unwatched, half settled and real, without a game. On the console, draw({ solid: .5, look: [60, 40], open: 1, t: 3 }) draws again. solid may be a list: skull, claw, idol, bridge.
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
import { Camera } from '../../game/colossus/space';
import type { Mesh } from '../../engine/renderer/Deep';
const q = new URLSearchParams(location.search),
  W = window as any,
  c = document.querySelector('canvas')!,
  r = new Renderer(c, CARVINGS, FILES, ['ledge', 'frame'], HERO),
  look = { ...DEFAULTS, ...JSON.parse(q.get('look') ?? '{}') };
r.resize(+(q.get('w') ?? 1280), +(q.get('h') ?? 720), 1);
while (r.prepare(['husk', 'hide'], G.FILES) < 1) await new Promise(f => setTimeout(f, 5));
let o: any = { t: 3, look: [70, 90], reach: 60, open: 0, solid: 0, half: 108, x: 0, y: 108, yaw: 0, hero: -90 };
const cam = new Camera(),
  hero = new Hero(),
  limbs = new Limbs();
const small = (mesh: string, x: number, y: number, k: number, turn = 0, tile = 150): Mesh => ({
  mesh,
  model: G.place(
    [x, y, 0],
    [Math.cos(turn), 0, -Math.sin(turn)],
    [0, 1, 0],
    [Math.sin(turn), 0, Math.cos(turn)],
    [k, k, k],
  ),
  tile,
});
W.draw = (more = {}) => {
  o = { ...o, ...more };
  const s = (i: number) => (Array.isArray(o.solid) ? o.solid[i] : o.solid),
    t0 = performance.now();
  cam.aim(
    { p: [0, 0, 0], t: [1, 0, 0], u: [0, 1, 0], n: [0, 0, 1] } as any,
    { half: o.half, x: o.x, y: o.y, yaw: o.yaw, pitch: 0, roll: 0 },
    r.base[2] / r.base[3],
  );
  const meshes: Mesh[] = [
    { ...small('skull', 78, 88, 0.046, -0.35), heat: [s(0), s(0), s(0), s(0)], solid: s(0) },
    { ...small('claw', -8, 62, 0.075, 0.5), solid: s(1), spread: [16, 6, 0] },
    { ...small('idol', 160, 26, 0.017, -0.3), solid: s(2) },
    { ...G.limb([-200, 30, 0], [-40, 30, 0], 0.06), tile: 60 },
    { ...G.limb([-40, 30, 0], [60, 30, 0], 0.06), tile: 60, solid: s(3), spread: [0, 5, 0] },
    { ...G.limb([60, 30, 0], [220, 30, 0], 0.06), tile: 60 },
  ];
  meshes.forEach((m, i) => {
    m.fades = !!o.fades?.[[0, 1, 2, -1, 3][i]];
  });
  const see = cam.see([o.hero, 38, 0]),
    l: Light[] = [
      { at: [see.x + 9, see.y + 34 * see.k, 66], range: 62 * see.k, color: lin('#59e6ff'), k: 1, air: 0.3 },
    ];
  hero.x = 0;
  hero.y = 0;
  r.render(
    {
      time: o.t,
      cam: 0,
      ground: -9999,
      pieces: [],
      limbs,
      sprites: hero
        .sprites(o.t, 0)
        .map(p => ({ ...p, x: see.x + p.x * see.k, y: see.y + p.y * see.k, scale: p.scale * see.k, z: 44 })),
      marks: new Marks(),
      lights: l,
      colours: colours('unseen'),
      hurt: 0,
      beat: 0,
      focus: [0, 108],
      calm: 0,
      scene: {
        ...G.scene(cam, meshes),
        fog: [-9998, -9999],
        unseen: { gaze: [o.look[0], o.look[1], 0], reach: o.reach, open: o.open },
      },
    },
    look,
  );
  const u = new Uint8Array(4);
  r.gl.readPixels(0, 0, 1, 1, r.gl.RGBA, r.gl.UNSIGNED_BYTE, u);
  return `${r.gl.getError()} ${Math.round(performance.now() - t0)} ms`;
};
W.shot = (n: string, more = {}) => W.draw(more);
console.log(W.draw());
document.body.dataset.ok = '1';

// The giant without a game: ?shot=reveal, or any of SHOTS below. Everything can be changed: ?shot=crown&s=300&half=200&y=90&yaw=.3&pitch=0&roll=0&jaw=1&face=0&fore=0&elbow=.8&t=3&w=1280&h=720
// Look settings: ?look={"haze":1}. On the console, draw({ yaw: .2 }) changes some and draws again.
import { Renderer, type Light } from '../../engine/renderer/Renderer';
import { DEFAULTS } from '../../engine/renderer/settings';
import { CARVINGS, FILES } from '../../game/carvings';
import { HERO } from '../../game/player/sheet';
import { Hero } from '../../game/player/Hero';
import { Limbs } from '../../game/player/Limbs';
import { Marks } from '../../game/Marks';
import { colours } from '../../game/Encounter';
import { THEMES, lin } from '../../game/levels/themes';
import * as G from '../../game/colossus/giant';
import { Camera, onArm, onHalo } from '../../game/colossus/space';
import { gullet } from '../../game/colossus/throat';
export const SHOTS: Record<string, Record<string, number | string>> = {
  ridge: { s: 230, half: 75, y: 42, x: 20, yaw: -0.25, pitch: 0.05 },
  play: { s: 760, half: 118, y: 66 },
  play2: { s: 1300, half: 118, y: 66, yaw: 0.3, pitch: 0.1 },
  wide: { s: 800, half: 700, y: 200, yaw: -0.3, pitch: 0.12 },
  reveal: { s: 600, half: 3300, x: 1500, y: 900 },
  slap: { s: 700, half: 190, y: 90, slap: 0 },
  up: { s: 1300, half: 230, y: 90, fore: 1.5, elbow: -0.5 },
  elbow: { s: 1930, half: 190, y: 80, fore: 1.2, elbow: -0.9 },
  shoulder: { s: 3300, half: 240, y: 100, yaw: 0.35, pitch: 0.1 },
  crown: { at: 'halo', s: 0, half: 172, y: 108 },
  side: { at: 'halo', s: 700, half: 172, y: 108, jaw: 0.8 },
  face: { at: 'halo', s: 0, half: 620, y: 120, jaw: 0.3 },
  orbit: { at: 'halo', s: 500, half: 420, y: 160, yaw: 0.7, pitch: 0.25 },
  throat: { at: 'throat', s: 0 },
  sun: { at: 'throat', s: 0, trip: 0.5, roll: 0 },
};
const q = new URLSearchParams(location.search),
  num = (o: URLSearchParams) => Object.fromEntries([...o].map(([k, v]) => [k, isNaN(+v) ? v : +v])),
  W = window as any,
  c = document.querySelector('canvas')!,
  r = new Renderer(c, CARVINGS, FILES, ['ledge', 'frame'], HERO),
  look = { ...DEFAULTS, ...JSON.parse(q.get('look') ?? '{}') };
r.resize(+(q.get('w') ?? 1280), +(q.get('h') ?? 720), 1);
while (r.prepare(['husk', 'hide'], G.FILES) < 1) await new Promise(f => setTimeout(f, 5));
let o: any = {};
const cam = new Camera(),
  hero = new Hero(),
  limbs = new Limbs(),
  th = THEMES.giant;
W.draw = (more = {}) => {
  o = {
    s: 0,
    half: 118,
    x: 0,
    y: 66,
    yaw: 0,
    pitch: 0,
    roll: 0,
    jaw: 0.1,
    face: 0,
    nod: 0,
    fore: 0,
    elbow: 0.82,
    t: 3,
    heat: 1,
    heart: 1,
    ...o,
    ...more,
  };
  const pose = { fore: o.fore, elbow: o.elbow },
    halo = o.at === 'halo',
    deep = o.at === 'throat',
    spot = halo
      ? onHalo(o.s)
      : deep
        ? ({ p: [0, 0, 0], t: [1, 0, 0], u: [0, 1, 0], n: [0, 0, 1] } as any)
        : onArm(o.s, pose);
  cam.aim(spot, deep ? { half: 150, x: 0, y: 0, yaw: 0, pitch: 0, roll: 0 } : o, r.base[2] / r.base[3]);
  const see = cam.see(spot.p),
    k = see.k,
    l: Light[] = deep
      ? [{ at: [see.x, see.y + 34 * k, 66], range: 62 * k, color: lin('#59e6ff'), k: 1.2, air: 0.3 }]
      : [
          { at: [-150, 260, -200], range: 640, color: lin(th.key), k: 2.4, air: 0.0001 },
          { at: [-210, 215, 85], range: 430, color: lin(th.key), k: 1.1, air: 0.0001 },
          { at: [240, 40, -10], range: 360, color: lin(th.fill), k: 1.9, air: 0.02 },
          { at: [see.x + 9, see.y + 34 * k, 66], range: Math.max(26, 62 * k), color: lin('#59e6ff'), k: 1.2, air: 0.5 },
        ];
  const pose3 = {
    yaw: o.face,
    pitch: o.nod,
    roll: 0,
    jaw: o.jaw,
    eyes: [o.heat, o.heat, o.heat] as [number, number, number],
  };
  if (halo) l.push(G.breath(cam, pose3, o.heart, o.t));
  const meshes = o.bare
    ? []
    : 'trip' in o
      ? [0, 1, 2, 3, 4].map(i => ({
          mesh: ['idol', 'palm', 'skull', 'claw', 'jaw'][i],
          model: G.place(
            [[-260, 330, -210, 700, 60][i], [130, 60, -150, -300, 260][i], [-900, -300, -500, -1700, -1100][i]],
            [1, 0, 0],
            [0, 1, 0],
            [0, 0, 1],
            [1, 1, 1].map(() => [0.05, 0.13, 0.13, 0.5, 0.3][i]) as any,
          ),
          tile: 150,
        }))
      : deep
        ? gullet(
            o.s,
            [
              { at: o.s + 420, kind: 'gulp', angle: 0 },
              { at: o.s + 1300, kind: 'flap', angle: 1 },
            ].slice(+(o.gate ?? 0)) as any,
          )
        : [
            G.body(o.heart),
            ...G.head(pose3, o.heart),
            ...G.arm(pose),
            ...G.OTHERS,
            ...(halo ? G.halo(i => i === 5) : []),
            ...('slap' in o ? G.slap(spot, o.slap, 0) : []),
          ];
  hero.x = 0;
  hero.y = 0;
  const sprites = hero.sprites(o.t, 0).map(p => ({
      ...p,
      x: see.x + p.x * k,
      y: see.y + p.y * k,
      scale: p.scale * k,
      z: 44 * k,
      angle: cam.lean(spot),
    })),
    t0 = performance.now();
  r.render(
    {
      time: o.t,
      cam: 0,
      ground: -9999,
      pieces: [],
      limbs,
      sprites: deep && !('trip' in o) ? [] : sprites,
      marks: new Marks(),
      lights: l,
      colours: { ...colours('giant'), win: deep ? [0, 9999] : G.sunAt(cam) },
      hurt: 0,
      beat: 0,
      focus: [0, 108],
      calm: 0,
      scene: {
        ...G.scene(cam, meshes, 0.15, deep),
        ...('trip' in o ? { trip: { k: o.trip, travel: o.s, roll: o.roll, seed: 3 } } : {}),
      },
    },
    look,
  );
  const u = new Uint8Array(4);
  r.gl.readPixels(0, 0, 1, 1, r.gl.RGBA, r.gl.UNSIGNED_BYTE, u);
  return `${r.gl.getError()} ${Math.round(performance.now() - t0)} ms`;
};
W.shot = (n: string, more = {}) => {
  o = {};
  return W.draw({ ...SHOTS[n], ...more });
};
console.log(W.shot(q.get('shot') ?? 'reveal', num(q)));
document.body.dataset.ok = '1';

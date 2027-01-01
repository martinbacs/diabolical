// One sculpture alone, or the chest put together, to look at while carving. ?mesh=fang&half=200. On the console: draw({ yaw: .4 }).
import { Renderer } from '../../engine/renderer/Renderer';
import { DEFAULTS } from '../../engine/renderer/settings';
import { CARVINGS, FILES } from '../../game/carvings';
import { HERO } from '../../game/player/sheet';
import { Limbs } from '../../game/player/Limbs';
import { Marks } from '../../game/Marks';
import { colours } from '../../game/Encounter';
import { lin } from '../../game/levels/themes';
import * as G from '../../game/colossus/giant';
import { Camera } from '../../game/colossus/space';
const q = new URLSearchParams(location.search),
  W = window as any,
  r = new Renderer(document.querySelector('canvas')!, CARVINGS, FILES, ['ledge', 'frame'], HERO),
  cam = new Camera(),
  num = Object.fromEntries([...q].map(([k, v]) => [k, isNaN(+v) ? v : +v]));
r.resize(960, 540, 1);
while (r.prepare(['husk', 'hide'], G.FILES) < 1) await new Promise(f => setTimeout(f, 5));
let o: any = {};
W.draw = (more = {}) => {
  o = {
    mesh: 'core',
    half: 180,
    x: 0,
    y: 0,
    yaw: 0,
    pitch: 0,
    roll: 0,
    dim: 1,
    heart: 1,
    tile: 120,
    ...num,
    ...o,
    ...more,
  };
  cam.aim({ p: [0, 0, 0], t: [1, 0, 0], u: [0, 1, 0], n: [0, 0, 1] }, o, 16 / 9);
  const meshes = String(o.mesh)
    .split(',')
    .flatMap((m: string) =>
      Array.from({ length: m === 'chest' ? 12 : 1 }, (_, i) => {
        const c = Math.cos((i * Math.PI) / 6),
          s = Math.sin((i * Math.PI) / 6);
        return {
          mesh: m,
          model: G.place([0, 0, 0], [c, s, 0], [-s, c, 0]),
          heat: [1, 1, 1, o.heart] as any,
          dim: o.dim,
          tile: o.tile,
        };
      }),
    );
  r.render(
    {
      time: 3,
      cam: 0,
      ground: -9999,
      pieces: [],
      limbs: new Limbs(),
      sprites: [],
      marks: new Marks(),
      lights: [
        { at: [-120, 200, 120], range: 420, color: lin('#ff8450'), k: 2.4, air: 0.0001 },
        { at: [150, 30, 90], range: 330, color: lin('#8a5cff'), k: 2, air: 0.0001 },
      ],
      colours: { ...colours('giant'), win: [0, 9999] },
      hurt: 0,
      beat: 0,
      focus: [0, 108],
      calm: 0,
      scene: G.scene(cam, meshes, 0.15, true),
    },
    { ...DEFAULTS },
  );
  const u = new Uint8Array(4);
  r.gl.readPixels(0, 0, 1, 1, r.gl.RGBA, r.gl.UNSIGNED_BYTE, u);
  return `${(r as any).deep.drawn} triangles`;
};
console.log(W.draw());
document.body.dataset.ok = '1';

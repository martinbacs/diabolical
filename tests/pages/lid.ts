// A film of a new way out of act 1, not in the game: W.shoot(second). First the real hall after the Saint's death, then game/bosses/Lid.ts, then the last seconds of game/colossus/Cast.ts. ?w=1280&h=720&x=where he stands
import { Renderer, type Frame, type Light } from '../../engine/renderer/Renderer';
import { DEFAULTS } from '../../engine/renderer/settings';
import { CARVINGS, FILES } from '../../game/carvings';
import { Hero } from '../../game/player/Hero';
import { Limbs } from '../../game/player/Limbs';
import { Marks } from '../../game/Marks';
import { HERO } from '../../game/player/sheet';
import { Run } from '../../game/Run';
import { ease } from '../../game/combat';
import * as Lid from '../../game/bosses/Lid';
import { Colossus, SKIES } from '../../game/colossus/Colossus';
import { scene, sunAt } from '../../game/colossus/giant';
import { Camera } from '../../game/colossus/space';
import { lin } from '../../game/levels/themes';
import { colours } from '../../game/Encounter';
const q = new URLSearchParams(location.search),
  W = window as any,
  r = new Renderer(
    document.querySelector('canvas')!,
    CARVINGS,
    FILES,
    ['body', 'skull', 'jaw', 'upper', 'fore', 'ledge', 'frame'],
    HERO,
  ),
  look = { ...DEFAULTS, lamp: 0 },
  pause = () => new Promise(f => setTimeout(f, 5)),
  DT = 1 / 60,
  X = +(q.get('x') ?? -60);
r.resize(+(q.get('w') ?? 1280), +(q.get('h') ?? 720), 1);
const run = new Run('normal', { saint: true, phase: 2 }),
  next = new Colossus('normal', { cast: 'whole' }),
  solo = q.has('solo');
run.onHit = (x, y, cold) => r.splash(x, y, cold ? 20 : 26, run.time, 70, !!cold);
if (!solo) {
  while (r.prepare(run.places!) < 1) await pause();
  run.fight!.hp = 1;
  for (let i = 0; i < 900 && !run.last && run.scene !== 'won'; i++) {
    run.health = 3;
    run.hero.x = X;
    run.step(DT, { strike: true, aim: [-run.hero.x, 67 - run.hero.y - 24] }, 192);
  }
  for (let i = 0; i < 1500 && !run.grasp; i++) run.step(DT, {}, 192);
}
/** Seconds of the film: the hall goes dark, then the lid, then the fall. */
const LID = solo ? 0 : 1,
  CAST = LID + Lid.END,
  FROM = 3.5;
const files = {
    ...next.meshes,
    ...Object.fromEntries(
      ['hall', 'ground', 'grasp', 'limb'].map(n => [
        n,
        new URL(`../../assets/colossus/${n}.bin`, import.meta.url).href,
      ]),
    ),
  },
  cam = new Camera(),
  hero = new Hero(),
  limbs = new Limbs(400),
  marks = new Marks();
hero.x = solo ? X : run.hero.x;
hero.dir = 1;
W.hero = hero;
let now = 0,
  from: number | undefined,
  turn = 0,
  at = 0,
  place = 0;
const ready = async (n: number) => {
  if (place === n) return;
  place = n;
  if (n === 0) while (r.prepare(run.places!) < 1) await pause();
  else while (r.prepare(next.places, files, SKIES) < 1) await pause();
};
await ready(solo ? 1 : 0);
function lidFrame(t: number): Frame {
  const C = colours('giant'),
    s = Lid.shot(t),
    l: Light[] = Lid.lights(t),
    j = Lid.shake(t);
  cam.aim(Lid.spot(at), s, 16 / 9);
  marks.clear();
  limbs.n = 0;
  hero.build(limbs, 0, 0);
  const sprites = hero.sprites(t, 0, 0);
  for (const p of sprites) {
    const a = p.x - hero.x,
      b = p.y - hero.y - 24,
      o = cam.see([
        hero.x + a * Math.cos(turn) - b * Math.sin(turn),
        hero.y + 24 + a * Math.sin(turn) + b * Math.cos(turn),
        0,
      ]);
    p.angle = (p.angle ?? 0) + turn;
    p.x = o.x;
    p.y = o.y;
    p.scale *= o.k;
    p.z *= Math.min(1.4, o.k);
  }
  for (let i = 0; i < limbs.n * 12; i += 4) {
    if (i % 12 === 8) continue;
    const d = limbs.data,
      o = cam.see([d[i], d[i + 1], 0]);
    d[i] = o.x;
    d[i + 1] = o.y;
    d[i + 2] *= o.k;
    d[i + 3] *= o.k;
  }
  const h = cam.see([hero.x, hero.y + 26, 0]);
  l.unshift({ at: [h.x, h.y, 62], range: 95 * h.k, color: lin('#59e6ff'), k: 2.6, air: 0.12 });
  return {
    marks,
    time: 40 + t,
    cam: 0,
    ground: -9999,
    pieces: [],
    limbs,
    sprites,
    lights: l,
    colours: { ...C, win: sunAt(cam, Lid.SUN.at) },
    hurt: 0,
    beat: 0,
    focus: [h.x, h.y],
    calm: 0,
    ash: 1,
    grand: true,
    scene: {
      ...scene(cam, Lid.stage(t), Lid.SUN.size),
      sun: Lid.SUN.at,
      fog: [-900, -1600],
      day: Lid.day(t, [hero.x, hero.y, 0]),
    },
    fade: Lid.dark(t),
    shake: [Math.sin(t * 91) * j, Math.cos(t * 73) * j * 0.6],
  };
}
W.shoot = async (t: number) => {
  while (now < t - 1e-6) {
    now += DT;
    if (now < LID) run.step(DT, {}, 192);
    else if (now < CAST) {
      const u = now - LID,
        was = hero.x;
      hero.update(DT, Lid.keys(u), 4000, now);
      hero.x += DT * Lid.carry(u, hero.x, (hero.x - was) / DT);
      const y = Lid.thrown(u);
      if (y) {
        from ??= hero.x;
        hero.x = from + y[0];
        hero.y = y[1];
        hero.grounded = false;
        turn = -9 * (u - Lid.SLAM);
      }
      at += (hero.x - at) * (1 - Math.exp(-DT * (u < Lid.SLIP ? 1.6 : 9)));
    } else if (next.since < FROM) while (next.since < FROM) next.step(DT, {}, 192);
    else next.step(DT, {}, 192);
  }
  let f: Frame;
  if (t < LID) {
    await ready(0);
    f = run.frame(look, 192);
    f.fade = Math.max(f.fade ?? 0, ease(t / (LID - 0.05)));
    f.outside = undefined;
  } else {
    await ready(1);
    if (t < CAST) f = lidFrame(t - LID);
    else {
      f = next.frame(look, 192);
      f.shards = undefined;
      f.fade = Math.max(f.fade ?? 0, 1 - ease((t - CAST) / 0.5));
    }
  }
  r.render(f, look);
  const n = r.gl.getError();
  return { url: document.querySelector('canvas')!.toDataURL('image/jpeg', 0.95), n, x: hero.x };
};
document.body.dataset.ok = '1';

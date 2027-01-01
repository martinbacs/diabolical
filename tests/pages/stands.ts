// The giant stands up, as the game itself plays it from the last hit on its second form: W.shoot(second) steps there and returns the picture. ?w=1280&h=720&still&x=where he stands&skip=second&win (the last form is beaten at once, and it swallows him)
import { Renderer } from '../../engine/renderer/Renderer';
import { DEFAULTS } from '../../engine/renderer/settings';
import { CARVINGS, FILES } from '../../game/carvings';
import { HERO } from '../../game/player/sheet';
import { wound } from '../../game/colossus/CrownFight';
import { Colossus } from '../../game/colossus/Colossus';
const q = new URLSearchParams(location.search),
  W = window as any,
  r = new Renderer(document.querySelector('canvas')!, CARVINGS, FILES, ['ledge', 'frame'], HERO),
  look = { ...DEFAULTS, lamp: 0 },
  w = new Colossus('normal', { crown: 1 } as any) as any,
  x = +(q.get('x') ?? 0),
  skip = +(q.get('skip') ?? -1);
r.resize(+(q.get('w') ?? 1280), +(q.get('h') ?? 720), 1);
while (r.prepare(w.places, w.meshes) < 1) await new Promise(f => setTimeout(f, 5));
const DT = 1 / 60,
  walk = () => ({ left: w.hero.x > x + 6, right: w.hero.x < x - 6 });
w.still = q.has('still');
W.heard = [];
for (let i = 0; i < 340; i++) {
  w.health = w.max;
  w.step(DT, walk(), 192);
}
w.fight.hp = 1;
/* the last hit */ for (let i = 0; i < 900 && w.tall === null; i++) {
  w.health = w.max;
  w.fight.hp = Math.min(w.fight.hp, 1);
  const [ex, ey] = w.seen(w.face.hole(w.fight) ?? w.face.eye(w.fight));
  w.step(DT, { aim: [ex - w.hero.x, ey - w.hero.y - 24], strike: true, ...walk() }, 192);
}
let now = 0;
W.world = w;
W.shoot = (t: number) => {
  while (now < t - 1e-6) {
    now += DT;
    w.health = w.max;
    if (q.has('win') && w.scene === 'crown' && !w.rising && !w.fight.won) wound(w.fight, 1e6);
    w.step(DT, { ...(w.rising ? {} : walk()), jump: skip >= 0 && now > skip && now < skip + 0.1 }, 192);
    for (const e of w.heard) W.heard.push([+now.toFixed(2), e.kind]);
    w.heard.length = 0;
  }
  r.render(w.frame(look, 192), look);
  const n = r.gl.getError();
  return { url: document.querySelector('canvas')!.toDataURL('image/jpeg', 0.95), n, scene: `${w.scene} ${w.tall}` };
};
document.body.dataset.ok = '1';

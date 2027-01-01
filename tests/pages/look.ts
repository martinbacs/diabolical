// The same moment of the game under several looks, for comparing them by eye and by number.
// ?act=road&from=2 (act 1), saint&phase=1, crown&phase=1, heart&phase=1, swarm&checkpoint=1. &w=1280&h=720
// go(seconds) plays on with the test player. shot(look) draws this very moment and returns a PNG. pixels(look, dt) the raw picture.
import { Renderer, type Frame } from '../../engine/renderer/Renderer';
import { DEFAULTS, type Look } from '../../engine/renderer/settings';
import { CARVINGS, FILES } from '../../game/carvings';
import { HERO } from '../../game/player/sheet';
import { Run } from '../../game/Run';
import { Colossus } from '../../game/colossus/Colossus';
import { Swarm } from '../../game/swarm/Swarm';
import { clarity } from './clear';
import { bot } from '../bot';
import { climber } from '../climber';
import { fighter } from '../fighter';
const q = new URLSearchParams(location.search),
  W = window as any,
  act = q.get('act') ?? 'saint',
  phase = +(q.get('phase') ?? 0),
  from = +(q.get('from') ?? 0),
  base: Look = { ...DEFAULTS, lamp: 0 };
const w: any =
  act === 'road'
    ? new Run('normal', { checkpoint: from })
    : act === 'saint'
      ? new Run('normal', { saint: true, phase })
      : act === 'swarm'
        ? new Swarm('normal', 1, from)
        : new Colossus(
            'normal',
            act === 'crown' ? { crown: phase } : act === 'heart' ? { heart: phase } : { checkpoint: from },
          );
const r = new Renderer(
  document.querySelector('canvas')!,
  CARVINGS,
  FILES,
  ['body', 'skull', 'jaw', 'upper', 'fore', 'ledge', 'frame'],
  HERO,
);
w.onShred = (s: any) => r.shred(s, w.time);
w.onHit = (x: number, y: number, cold?: number) =>
  r.splash(
    x,
    y,
    cold === 1 ? 9 : cold === 3 ? 14 : cold ? 20 : 26,
    w.time,
    cold === 2 ? 120 : 70,
    cold === 4 ? 3 : cold === 3 ? 2 : !!cold,
  );
r.resize(+(q.get('w') ?? 1280), +(q.get('h') ?? 720), 1);
while (r.prepare(w.places, w.meshes, w.skies) < 1) await new Promise(f => setTimeout(f, 5));
let i = 0,
  now: Frame | null = null;
const drive = () => (w instanceof Run ? bot(w, i) : w instanceof Swarm ? fighter(w, 'good') : climber(w, i));
/** Steps of 1/60 s. */
W.go = (n: number) => {
  for (; n > 0; n--, i++) {
    w.health = w.max;
    w.step(1 / 60, drive(), 192);
    w.heard.length = 0;
  }
  now = null;
  return `${w.scene ?? ''} t=${w.time.toFixed(1)} ${w.boss?.phase ?? ''}`;
};
/** A nuke, as the player sets one off. */
W.nuke = () => {
  w.kit.nukes = 3;
  w.step(1 / 60, { nuke: true }, 192);
  now = null;
};
const draw = (s: Look) => {
  const look = { ...base, ...s };
  now ??= w.frame(look, 192) as Frame;
  r.render(now, look);
};
/** He does just this for so many steps, and the picture is drawn small every other one, so that what flows goes on flowing. */
W.press = (keys: object, n: number, s: Look | null = {}) => {
  for (let k = 0; k < n; k++) {
    w.health = w.max;
    w.step(1 / 60, keys, 192);
    w.heard.length = 0;
    now = null;
    if (s && k & 1) draw({ detailRes: 180, ...s });
  }
};
W.shotless = (s: Look = {}) => draw(s);
W.shot = (s: Look = {}) => {
  draw(s);
  return r.canvas.toDataURL('image/png').split(',')[1];
};
W.world = w;
W.r = r;
W.pixels = (s: Look = {}, dt = 0) => {
  now ??= w.frame({ ...base, ...s }, 192) as Frame;
  const t = now!.time;
  now!.time = t + dt;
  draw(s);
  now!.time = t;
  const a = new Uint8Array(r.canvas.width * r.canvas.height * 4);
  r.gl.bindFramebuffer(r.gl.FRAMEBUFFER, null);
  r.gl.readPixels(0, 0, r.canvas.width, r.canvas.height, r.gl.RGBA, r.gl.UNSIGNED_BYTE, a);
  return a;
};
/** How long a picture takes, in ms, everything finished. */
W.cost = (s: Look = {}, n = 20) => {
  const p = new Uint8Array(4),
    t = performance.now();
  for (let k = 0; k < n; k++) {
    draw(s);
    r.gl.readPixels(0, 0, 1, 1, r.gl.RGBA, r.gl.UNSIGNED_BYTE, p);
  }
  return (performance.now() - t) / n;
};
/** How clearly all that threatens him now stands out, see game/clear.ts: what is keen, blood, fire, and the horde. null: nothing does. */
W.clarity = (s: Look = {}) => {
  const look = { ...base, ...s };
  now ??= w.frame(look, 192) as Frame;
  const f = now,
    hot = f.pieces.some(p => p.keen) || f.scene?.meshes.some(m => m.keen) || f.marks.n > 4 || f.blood?.n || f.fabric?.n;
  if (!hot) return null;
  return clarity(r, look, f, {
    ...f,
    pieces: f.pieces.filter(p => !p.keen),
    marks: { ...f.marks, n: 0 },
    blood: f.blood && { ...f.blood, n: 0 },
    scene: f.scene && { ...f.scene, meshes: f.scene.meshes.filter(m => !m.keen) },
    fabric: f.fabric && { ...f.fabric, n: 0, behind: 0 },
  });
};
document.body.dataset.ok = '1';

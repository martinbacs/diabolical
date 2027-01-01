// Development only: plays a scripted run through the real game and hands out frames for stills and video.
import { Renderer } from '../../engine/renderer/Renderer';
import { DEFAULTS } from '../../engine/renderer/settings';
import { CARVINGS, FILES } from '../../game/carvings';
import { HERO } from '../../game/player/sheet';
import { Encounter } from '../../game/Encounter';
import type { Keys } from '../../game/player/Hero';
const q = new URLSearchParams(location.search),
  c = document.querySelector('canvas')!,
  r = new Renderer(c, CARVINGS, FILES, ['body', 'skull', 'jaw', 'upper', 'fore', 'ledge', 'frame'], HERO),
  e = new Encounter(),
  look = { ...DEFAULTS, ...JSON.parse(q.get('s') || '{}') };
r.resize(+(q.get('w') || 1280), +(q.get('h') || 720), 1);
while (r.prepare(look.theme) < 1) await new Promise(k => setTimeout(k, 10));
e.onHit = (x, y) => r.splash(x, y, 26, e.time);
/** Each line: start, end, keys held. L R U D = directions, J jump, X fire, Y second weapon, H hold, S slide or dash, F sprint; @x,y aims there from the shoulder. "hit" and "die" call the hero's own reactions. */
const SCRIPT: [number, number, string][] = JSON.parse(q.get('script') || 'null') ?? [
  [0.5, 1.3, 'R'],
  [1.3, 2.2, 'RX'],
  [2.2, 2.8, 'RUX'],
  [2.8, 3.2, 'UX'],
  [3.2, 3.6, 'LUX'],
  [3.6, 4.4, 'LX'],
  [4.4, 5, 'LDX'],
  [5.2, 5.3, 'RJ'],
  [5.3, 6.3, 'R'],
  [6.4, 6.5, 'LJ'],
  [6.5, 6.8, 'L'],
  [6.8, 7.3, 'LDX'],
  [7.5, 7.55, 'LS'],
  [7.55, 8, 'L'],
  [8, 8.05, 'R'],
  [8.1, 9.1, 'DX'],
  [9.2, 9.4, 'HRX'],
  [9.4, 9.65, 'HRUX'],
  [9.65, 9.9, 'HUX'],
  [9.9, 10.15, 'HLUX'],
  [10.15, 10.35, 'HLX'],
  [10.6, 10.62, 'hit'],
  [11.6, 11.62, 'die'],
];
const NAMES: Record<string, Exclude<keyof Keys, 'aim'>> = {
  L: 'left',
  R: 'right',
  U: 'up',
  D: 'down',
  J: 'jump',
  X: 'strike',
  Y: 'strike2',
  H: 'hold',
  S: 'dash',
  F: 'sprint',
  E: 'claw',
};
let n = 0;
const done = new Set<number>();
const step = () => {
  const t = n++ / 60,
    k: Keys = {};
  SCRIPT.forEach(([a, b, s], i) => {
    if (t < a || t >= b) return;
    if (s === 'hit' || s === 'die') {
      if (!done.has(i)) {
        done.add(i);
        s === 'hit' ? e.player.hit(e.player.x + 10) : e.player.die();
      }
    } else {
      const [held, at] = s.split('@');
      for (const x of held) k[NAMES[x]] = true;
      if (at) k.aim = at.split(',').map(Number) as [number, number];
    }
  });
  if (n % 4 === 0) e.frame(look, r.base[2]);
  e.step(1 / 60, k, r.base[2]);
};
const w = window as any;
w.hero = e.player;
w.seek = (t: number) => {
  while (n < Math.round(t * 60)) step();
  r.render(e.frame(look, r.base[2]), look);
  r.gl.readPixels(0, 0, 1, 1, r.gl.RGBA, r.gl.UNSIGNED_BYTE, new Uint8Array(4));
  return [e.player.x, e.player.y].map(Math.round);
};
w.grab = (t: number) => {
  w.seek(t);
  return c.toDataURL('image/jpeg', 0.95);
};
w.seek(+(q.get('t') || 1));
console.log('gl', r.gl.getError());
document.body.dataset.ok = '1';

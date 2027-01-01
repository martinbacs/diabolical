// A simple player for the ascent, for proving that it can be climbed and for filming it. He looks a little ahead at a few ways to move and takes the one that stays unhurt and gets him highest.
import type { Ascent } from '../game/colossus/ascent/Ascent';
import type { Keys } from '../game/player/Hero';
import { copy, target } from './bot';
const MOVES: Keys[] = [
  { up: true },
  {},
  { left: true },
  { right: true },
  { left: true, up: true },
  { right: true, up: true },
  { down: true },
  { left: true, down: true },
];
let held: Keys = {};
export function dodger(w: Ascent, i: number, shoots = true): Keys {
  const h = w.hero;
  if (w.scene !== 'climb') return {};
  if (i % 6 === 0) {
    let top = -1e9;
    for (const a of MOVES)
      for (const b of MOVES.slice(0, 6)) {
        const q = structuredClone({ ...w.rules, soft: null, floor: null }) as any;
        Object.setPrototypeOf(q, Object.getPrototypeOf(w.rules));
        q.soft = soften(q);
        const p = copy(h);
        p.grip = (x, y) => (q.soft(x, y) ? 'wall' : null);
        p.floor = w.rules.floor;
        p.shots = [];
        p.safe = 0;
        let n = 0,
          hit = false;
        const t = target(p, () => {
          hit = true;
        });
        for (; n < 72 && !hit; n++) {
          p.update(1 / 60, n < 20 ? a : b, 300, n / 60);
          q.step(1 / 60, t, false, true, []);
        }
        /* Under a row of bone that is still whole he goes to where it will strike, and waits. */
        const v = n * 100 + p.y * 2 - Math.abs(p.x) * 0.12;
        if (v > top) {
          top = v;
          held = a;
        }
      }
  }
  const gap = w.rules.plates.filter(p => p.off >= 0 && p.y > h.y + 20 && p.y < h.y + 90)[0];
  let k = { ...held };
  if (gap && !w.rules.nails.some(n => n.t - n.warn < 0.1 && n.t > 0) && Math.abs(gap.x - h.x) > 6)
    k = { [gap.x > h.x ? 'right' : 'left']: true };
  const j = shoots ? w.soft()[0] : null;
  return j ? { ...k, aim: [j[0] - h.x, j[1] - h.y - 24], strike: true } : k;
}
const soften = (q: any) => (x: number, y: number) =>
  Math.abs(x) < 138 &&
  y > -34 &&
  y < 960 &&
  !q.plates.some((p: any) => p.off < 0 && Math.abs(x - p.x) <= 20 && Math.abs(y - p.y) < 21);

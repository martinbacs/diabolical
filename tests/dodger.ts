// A simple player for the ascent, for proving that it can be climbed and for filming it. He looks a little ahead at a few ways to move and takes the one that stays unhurt and gets him highest.
import type { Ascent } from '../game/colossus/ascent/Ascent';
import type { Keys } from '../game/player/Hero';
import { TOP } from '../game/colossus/ascent/shape';
import { OFF } from '../game/colossus/ascent/Flank';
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
  { jump: true },
  { jump: true, left: true },
  { jump: true, right: true },
];
let held: Keys = {};
export function dodger(w: Ascent, i: number, shoots = true): Keys {
  const h = w.hero;
  if (w.scene !== 'climb') return {};
  if (w.flank) return aside(w, i, shoots);
  if (i % 6 === 0) {
    const gap = w.rules.plates.filter(p => p.off >= 0 && p.y > h.y + 20 && p.y < h.y + 90)[0];
    let top = -1e9;
    for (const a of MOVES)
      for (const b of [MOVES[0], MOVES[1], MOVES[2], MOVES[3], MOVES[8]]) {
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
          p.update(
            1 / 60,
            n < 6 ? a : n < 20 ? { ...a, jump: false } : n < 26 ? b : { ...b, jump: false },
            300,
            n / 60,
          );
          if (!p.on && p.vy > 0 && p.y > q.roof(p.x, p.y)) p.vy = 0;
          q.step(1 / 60, t, false, true, [], p.on === 'wall');
        }
        /* Under a row of bone that is still whole he goes to where it will strike, and waits. */
        const v = n * 100 + p.y * 2 - Math.abs(p.x - (gap?.x ?? 0)) * (gap ? 1.2 : 0.12);
        if (v > top) {
          top = v;
          held = a;
        }
      }
  }
  const k = { ...held };
  const over = w.rules.plates
    .filter(p => p.off < 0 && p.y > h.y + 20 && p.y < h.y + 110 && Math.abs(p.x - h.x) < 34)
    .sort((a, b) => Math.abs(a.x - h.x) - Math.abs(b.x - h.x))[0];
  const j = shoots ? (w.soft()[0] ?? (over && [over.x, over.y])) : null;
  return j ? { ...k, aim: [j[0] - h.x, j[1] - h.y - 24], strike: true } : k;
}
/** On the side there is only up and down. He looks further ahead, because a claw is long in coming. */
function aside(w: Ascent, i: number, shoots: boolean): Keys {
  const h = w.hero,
    f = w.flank!;
  if (i % 6 === 0) {
    let top = -1e9;
    for (const a of ASIDE)
      for (const b of ASIDE)
        for (const cut of [10, 24, 40]) {
          const q = structuredClone({ ...f, soft: null }) as any;
          Object.setPrototypeOf(q, Object.getPrototypeOf(f));
          q.soft = (x: number, y: number) =>
            x > -40 && y > 1386 && y < 2874 && !q.plates.some((p: any) => p.off < 0 && Math.abs(y - p.y) < 21);
          const p = copy(h);
          p.grip = (_x, y) => (q.soft(0, y) ? 'wall' : null);
          p.floor = () => -Infinity;
          p.bounds = [-OFF, -OFF];
          p.x = -OFF;
          p.shots = [];
          p.safe = 0;
          let n = 0,
            hit = false;
          const t = target(p, () => {
            hit = true;
          });
          for (; n < 90 && !hit; n++) {
            p.update(1 / 60, n < cut ? a : b, 300, n / 60);
            q.step(1 / 60, t, false, true, []);
          }
          const v = n * 100 + p.y * 2 + p.stamina * 4;
          if (v > top) {
            top = v;
            held = a;
          }
        }
  }
  const over = f.plates.find(p => p.off < 0 && p.y > h.y && p.y < h.y + 130),
    j = shoots ? (w.soft()[0] ?? (over && [h.x + 8, over.y])) : null;
  return j ? { ...held, aim: [j[0] - h.x, j[1] - h.y - 24], strike: true } : { ...held };
}
const ASIDE: Keys[] = [{ up: true }, {}, { down: true }, { up: true, sprint: true }];
const soften = (q: any) => (x: number, y: number) =>
  Math.abs(x) < 138 &&
  y > -34 &&
  y < TOP &&
  !q.plates.some((p: any) => p.off < 0 && Math.abs(x - p.x) <= 20 && Math.abs(y - p.y) < 21);

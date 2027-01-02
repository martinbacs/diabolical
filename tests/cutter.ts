// A simple player for the hold, for proving that it can be read and finished, and for filming it. He looks a little ahead at a few ways to move, and takes the one that stays unhurt and keeps him up on the fingers.
import type { Hold } from '../game/colossus/hold/Hold';
import { KNUCKLE, REACH } from '../game/colossus/hold/shape';
import type { Keys } from '../game/player/Hero';
import { copy, target } from './bot';
const MOVES: Keys[] = [
  {},
  { up: true },
  { left: true },
  { right: true },
  { left: true, jump: true },
  { right: true, jump: true },
  { jump: true },
  { down: true },
  { left: true, up: true },
  { right: true, up: true },
];
const AHEAD = 66;
let held: Keys = {};
export function cutter(w: Hold, i: number, shoots = true): Keys {
  const h = w.hero,
    r = w.rules;
  if (w.scene !== 'fight' || w.dying) return {};
  /* nothing strikes before he has touched the hand: straight to a finger, and up */
  if (r.woken < 0) {
    const d = r.left.map(f => f.x - h.x).sort((a, b) => Math.abs(a) - Math.abs(b))[0];
    return Math.abs(d) > 9 && h.on !== 'wall' ? (d > 0 ? { right: true } : { left: true }) : { up: true };
  }
  if (i % 7 === 0) {
    let top = -1e9;
    /* up on a finger that isn't about to strike, beside one that could be cut */
    const safe = r.left.filter(f => r.holds(f) && f.t < 0),
      goal = safe.sort(
        (a, b) => Math.abs(a.x - h.x) + 20 * +(a.pull < 0.1) - Math.abs(b.x - h.x) - 20 * +(b.pull < 0.1),
      )[0];
    for (const a of MOVES)
      for (const b of MOVES) {
        const q = structuredClone(JSON.parse(JSON.stringify(r)));
        Object.setPrototypeOf(q, Object.getPrototypeOf(r));
        rebind(q);
        const p = copy(h);
        p.grip = (x, y) => (q.soft(x, y) ? 'wall' : null);
        p.floor = (x, y) => q.floor(x, y, p.on === 'wall');
        p.shots = [];
        p.safe = 0;
        let n = 0,
          hit = false;
        const t = target(p, () => {
          hit = true;
        });
        for (; n < AHEAD && !hit; n++) {
          const k = n < 14 ? a : b;
          p.update(1 / 60, k.jump ? { ...k, jump: n % 14 < 10 } : k, 300, n / 60);
          q.step(1 / 60, t, true, []);
          if (Math.abs(p.x) > REACH - 16) break;
        }
        const v =
          n * 100 -
          (goal ? Math.abs(p.x - goal.x) * 0.6 : 0) +
          Math.min(p.y, q.high(goal ?? q.fingers[0], KNUCKLE)) * 0.8 -
          (a.jump ? 3 : 0);
        if (v > top) {
          top = v;
          held = a;
        }
      }
  }
  const s = w.soft().sort((a, b) => Math.hypot(a[0] - h.x, a[1] - h.y) - Math.hypot(b[0] - h.x, b[1] - h.y))[0],
    k = { ...held, ...(held.jump ? { jump: i % 7 < 5 } : {}) };
  return s && shoots ? { ...k, aim: [s[0] - h.x, s[1] - h.y - 24], strike: true } : k;
}
/** The rules' own arrows look at the original, so a copy gets new ones. */
function rebind(q: any) {
  const fresh = Object.getPrototypeOf(q).constructor,
    o = new fresh(q.level);
  for (const k of Object.keys(o))
    if (typeof o[k] !== 'function') {
      o[k] = q[k];
    }
  for (const k of Object.keys(o)) if (typeof o[k] === 'function') q[k] = o[k];
  /* they close over o, so let o be a view of q */
  for (const k of Object.keys(o))
    if (typeof o[k] !== 'function') Object.defineProperty(o, k, { get: () => q[k], set: v => (q[k] = v) });
}

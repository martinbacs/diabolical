// A test player for the level he was picked for: runs to the post, or stays and shoots the number down. It sees what a player sees, a moment late.
import { Chosen } from '../game/chosen/Chosen';
import { T, onGround } from '../game/chosen/level';
import { out } from '../game/chosen/Reach';
import type { Keys } from '../game/player/Hero';
export const DT = 1 / 60;
export interface Played {
  w: Chosen;
  hits: string[];
  kinds: Record<string, number>;
  seconds: number;
}
export function keys(w: Chosen, shoot: 'foes' | 'number' | 'none', late = 0): Keys {
  const h = w.hero,
    c = w.counter,
    k: Keys & { aim?: [number, number] } = {};
  if (w.scene === 'zero') {
    // up the steps, to the hole
    const u = w.apart;
    if (u < 3.4) {
      k.left = h.x > w.last - 126;
      k.right = h.x < w.last - 134;
      return k;
    }
    const X = h.x - w.last,
      next = [
        [-96, 32],
        [-44, 66],
        [8, 100],
        [56, 130],
        [92, 158],
      ].find(([sx], i) => (h.y < 30 && !i) || (h.y >= 30 && sx > X + (h.grounded || h.vy > 0 ? 24 : -12))) ?? [92, 158];
    k.right = X < next[0] - 4;
    k.left = X > next[0] + 4;
    k.jump = h.vy > 0 || (h.grounded && Math.abs(X - next[0]) < 62 && Math.floor(u * 60) % 4 < 2);
    return k;
  }
  const foe = w.strung
    .filter(s => s.mode !== 'free' && Math.abs(s.x - h.x) < 190)
    .sort((a, b) => Math.abs(a.x - h.x) - Math.abs(b.x - h.x))[0];
  const close = foe && Math.abs(foe.x - h.x) < (shoot === 'number' ? 85 : 190);
  if (shoot !== 'none' && (close || shoot === 'number')) {
    k.strike = true;
    k.aim = close ? w.aim([foe.x - w.cam, w.ground + foe.y + 20]) : w.aim([c.x - w.cam, w.ground + c.y]);
  }
  const arm = w.reaches.find(r => r.x > h.x - 20 && r.x - h.x < 125 && (out(r) > 0 || r.mode === 'tell')),
    nail = w.nails.find(n => Math.hypot(n.x - h.x, n.y - h.y - 18) < 60 && n.vy < 0),
    wall = h.bounds && h.bounds[1] - h.x < 16,
    over = !onGround(h.x) || !onGround(h.x + 14),
    pit = h.grounded && w.floor(h.x + 12, h.y) < h.y - 20 && !onGround(h.x + 34);
  if (shoot === 'number') {
    // stays where the ground is whole, steps out from under it
    const home = 51.5 * T;
    if (((c.mode === 'shake' && c.t > late) || c.mode === 'fall') && Math.abs(h.x - c.x) < 78) {
      k.left = h.x < c.x || h.x > 60 * T;
      k.right = !k.left;
      k.sprint = true;
    } else if (Math.abs(h.x - home) > 60) {
      k.right = h.x < home;
      k.left = !k.right;
    }
    k.jump = h.grounded ? !!nail && Math.floor(w.time * 60) % 3 === 0 : h.vy > 0;
    return k;
  }
  if (h.x > 42 * T && h.x < 49 * T) k.sprint = true;
  // Put back at the edge of a pit, in the air: lands first.
  if (h.safe > 1.4 && !h.grounded && h.vy < 0 && h.y < 32 && onGround(h.x) && !onGround(h.x + 40)) return k;
  k.right = (over && !h.grounded) || !(arm && (arm.x - h.x > 20 || h.y < arm.top));
  if (arm && arm.x - h.x < 95 && !k.right) k.left = true;
  const thrown = w.strung.find(s => (s.mode === 'pull' && Math.abs(s.x - h.x) < 110) || s.mode === 'fling');
  if (thrown && !pit && !wall) {
    k.sprint = true;
  }
  k.jump = h.grounded
    ? Math.floor(w.time * 60) % 3 === 0 && ((wall && (h.y < 1 || w.floor(h.x + 20, h.y + 90) > h.y)) || pit || !!nail)
    : h.vy > 0 && (over || (!onGround(h.x + 40) && h.y > 60) || !!nail || h.y < w.floor(h.x + 20, h.y + 90) + 12);
  return k;
}
export function play(
  from: { run?: number; score?: number },
  shoot: 'foes' | 'number' | 'none',
  until: (w: Chosen) => boolean,
  { seed = 7, limit = 90, x = 0, late = 0, every = 1 } = {},
): Played {
  const w = new Chosen('normal', seed, from),
    hits: string[] = [],
    kinds: Record<string, number> = {};
  if (x) {
    w.hero.x = x;
    w.hero.y = 0;
    w.cam = x;
  }
  w.cheats = {
    ...w.cheats,
    immune: false,
    struck: what => {
      hits.push(what);
      w.health = Math.max(w.health, 2);
    },
  };
  let s = 0,
    k: Keys = {};
  for (let i = 0; s < limit && !until(w); i++) {
    if (i % every === 0) k = keys(w, shoot, late);
    w.step(DT, k, 192);
    for (const e of w.heard) kinds[e.kind] = (kinds[e.kind] ?? 0) + 1;
    w.heard.length = 0;
    s += DT;
  }
  return { w, hits, kinds, seconds: s };
}

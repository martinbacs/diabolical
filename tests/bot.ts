// A simple player, for proving the run can be finished and for filming it.
import type { Run } from '../game/Run';
import { Hero, type Keys } from '../game/player/Hero';
import { heart } from '../game/enemies/Brood';
import { floorAt, furnace, CHASE, FURNACE, LUNGS, RINGS, SEGMENTS } from '../game/zone/level';
import { THROW } from '../game/zone/lungs';
import { step, targets, MOUTH } from '../game/bosses/SaintFight';
import type { Target } from '../game/combat';
const DT = 1 / 60;
export const target = (h: Hero, blow: () => void): Target => ({
  feet: h,
  get x() {
    return h.x;
  },
  get y() {
    return h.y;
  },
  get vx() {
    return h.vx;
  },
  get box() {
    return h.box;
  },
  get shots() {
    return h.shots;
  },
  blow: () => {
    if (h.immune) return false;
    blow();
    return true;
  },
});
export const copy = (h: Hero): Hero => {
  const c = Object.create(Hero.prototype);
  for (const [k, v] of Object.entries(h)) c[k] = typeof v === 'function' ? v : structuredClone(v);
  return c;
};
const PIT = LUNGS.filter(l => floorAt(l.x, 0) === -Infinity),
  BRIDGE = CHASE.at[0] - 110;
/** How far to steer, over a pit of lungs: to the lung he can come down on, or past the edge. */
export function cross(h: Hero) {
  const up = Math.max(0, h.vy),
    high = h.y + (up * up) / 1240 - 6,
    left = up / 620 + (Math.sqrt(Math.min(0, h.vy) ** 2 + 1520 * Math.max(0, high)) + Math.min(0, h.vy)) / 760,
    reach = h.x + (h.swift ? 134 : 105) * left,
    edge = SEGMENTS.map(s => s[0] + 12).find(e => e > h.x - 6)!;
  return (
    (edge <= reach
      ? edge
      : (PIT.map(l => l.x)
          .filter(x => x <= reach + 24 && x < edge)
          .at(-1) ??
        PIT.find(l => l.x > h.x)?.x ??
        edge)) - h.x
  );
}
/** Over the lungs. On the bridge he makes for the next one, sprinting. Under the flocks he goes on only when he is thrown, and otherwise waits for that on the lung he is on. */
export class Crosser {
  private goal = 0;
  private was = 0;
  keys(h: Hero, sprint = true, wrong = 0): Keys {
    const over = !h.grounded && floorAt(h.x, h.y) === -Infinity,
      edge = h.grounded && floorAt(h.x + 12, h.y + 1) === -Infinity,
      jump = edge || (!h.grounded && h.vy > 0);
    let d = 9;
    if (over && h.x > BRIDGE) d = cross(h) + wrong;
    else if (over) {
      const l = [...PIT].sort((a, b) => Math.abs(a.x - h.x) - Math.abs(b.x - h.x))[0];
      if (h.x < l.x - 60) this.goal = l.x;
      else if (h.vy > 150 && this.was <= 0)
        this.goal = h.vy > THROW - 30 ? (PIT.find(q => q.x > l.x && q.x < l.x + 110)?.x ?? l.x + 80) : l.x;
      d = this.goal - h.x + wrong;
    }
    this.was = h.vy;
    return { right: d > 3, left: d < -3, jump, sprint: sprint && h.x > BRIDGE && h.x < CHASE.at.at(-1)! };
  }
}
/** Over the pits with iron rings: throws the claw from the edge, winds up, swings, and goes from ring to ring. Before the furnace he waits until it has just burned, unless told not to. */
export function swing(r: Run, wait = true): Keys | null {
  const h = r.hero,
    i = SEGMENTS.findIndex(
      ([a, b], n) => n >= SEGMENTS.length - 3 && n < SEGMENTS.length - 1 && h.x > b - 40 && h.x < SEGMENTS[n + 1][0],
    );
  if (i < 0) return null;
  const a = SEGMENTS[i][1],
    b = SEGMENTS[i + 1][0],
    hot = a === FURNACE.a;
  if (h.on === 'rope') {
    const ring = RINGS.find(q => q.id === h.claw!.id)!,
      next = RINGS.find(q => q.x > ring.x && q.x < b),
      far = h.x > ring.x + 25 && h.vx > 40,
      k: Keys = { up: hot, claw: false, right: h.vx >= 0 || h.x < ring.x - 50, left: h.vx < 0 && h.x > ring.x - 50 };
    if (next) return far && r.hero.aimed === next.id ? { right: true, up: true, claw: true } : { ...k, claw: false };
    return far && b - h.x < 95 ? { right: true, jump: true } : k;
  }
  if (!h.grounded) return { right: true, jump: h.vy > 0, claw: h.y < 60 && !h.claw && h.x < b - 60 };
  if (h.x < a - 12) return { right: true };
  return hot && wait && furnace(r.time) > -0.97 ? {} : { claw: !h.claw, right: false };
}
let held: Keys = {},
  crosser = new Crosser();
// In the boss room it looks a second ahead at six ways to move, twice, and takes the one that stays unhurt longest.
function look(r: Run): Keys {
  const moves: Keys[] = [
    {},
    { left: true },
    { right: true },
    { jump: true },
    { left: true, jump: true },
    { right: true, jump: true },
  ];
  let top = -1e9,
    pick = moves[0];
  for (const a of moves)
    for (const b of moves) {
      const q = structuredClone(r.fight!),
        h = copy(r.hero);
      let i = 0,
        hit = false;
      h.shots = [];
      const t = target(h, () => {
        hit = true;
      });
      for (; i < 66 && !hit; i++) {
        h.update(DT, i < 14 ? a : b, 192, q.t);
        step(q, t, DT);
      }
      const v = i * 100 - Math.abs(Math.abs(h.x) - 60 - (r.deaths % 3) * 25) * 0.1;
      /* whoever has died tries another place, or he would die the same way for ever */ if (v > top) {
        top = v;
        pick = a;
      }
    }
  return pick;
}
// Not clever: runs right, shoots the nearest thing, jumps over pits, runners and bolts, steps off marks.
export function bot(r: Run, i: number): Keys {
  const h = r.hero,
    k: Keys = {},
    road = r.scene === 'road';
  if (road) {
    const near = r.foes
        .map(f => ({ f, o: heart(f) }))
        .filter(q => q.o && Math.abs(q.o[0] - h.x) < 190)
        .sort((a, b) => Math.abs(a.f.x - h.x) - Math.abs(b.f.x - h.x))[0],
      wide = h.x > -110 && h.x < 90,
      pit = h.grounded && floorAt(h.x + (wide ? 7 : 16), h.y + 1, r.time) === -Infinity;
    const threat =
      r.foes.some(
        f => f.kind !== 'moth' && f.kind !== 'cocoon' && Math.abs(f.x - h.x) < 34 && Math.abs(f.y - h.y) < 25,
      ) || r.bolts.some(b => Math.abs(b.x - h.x) < 45 && Math.abs(b.y - h.y - 12) < 30);
    if (near?.o) {
      k.aim = [near.o[0] - h.x, near.o[1] - h.y - 24];
      k.strike = near.o[3];
    }
    const blocked =
      near && near.f.kind === 'throat' && near.f.x > h.x && near.f.x - h.x < 70 && Math.abs(near.f.y - h.y) < 30;
    if (r.locked) {
      if (h.x < 1768) k.right = true;
      else if (h.x > 1888) k.left = true;
      else k[Math.floor(i / 50) % 2 ? 'left' : 'right'] = true;
    } else if (!blocked || !h.grounded) k.right = true;
    k.jump = h.grounded ? (pit && wide) || ((pit || threat) && i % 8 < 5) : h.vy > 0;
    k.sprint = wide;
    // Over the lungs, and along the bridge.
    if (i === 0) crosser = new Crosser();
    const c = crosser.keys(h);
    if (
      (!h.grounded && floorAt(h.x, h.y, r.time) === -Infinity && PIT.some(l => Math.abs(l.x - h.x) < 100)) ||
      (h.x > BRIDGE && h.x < CHASE.at.at(-1)!)
    )
      Object.assign(k, c);
    const s = swing(r);
    if (s) {
      delete k.right;
      delete k.left;
      delete k.jump;
      Object.assign(k, s);
    }
  } else if (r.fight) {
    const f = r.fight,
      o = targets(f)[0] ?? [...MOUTH, 1];
    if (i % 6 === 0) held = look(r);
    Object.assign(k, held);
    k.aim = [o[0] - h.x, o[1] - h.y - 24];
    k.strike = true;
  }
  return k;
}

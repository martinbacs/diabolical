// A simple player for the second zone, for proving it can be finished and for filming it.
import type { Colossus } from '../game/colossus/Colossus';
import type { Keys } from '../game/player/Hero';
import { heart } from '../game/enemies/Brood';
import * as Up from '../game/colossus/Climb';
import * as Crown from '../game/colossus/CrownFight';
import * as Down from '../game/colossus/Fall';
import { HANGS, WOUNDS } from '../game/colossus/shape';
import { copy, target } from './bot';
import { dodger } from './dodger';
import { ANSWERS, dodge } from './vermin.answers';
import { both } from './crown.solve';
import { both as beat } from './heart.solve';
import * as Heart from '../game/colossus/Heart';
import { inside } from '../game/colossus/Depths';
let held: Keys = {};
/** Looks a second ahead at a few ways to move, twice, and takes the one that stays unhurt longest. */
function ahead(w: Colossus): Keys {
  const moves: Keys[] = [
    {},
    { left: true },
    { right: true },
    { jump: true },
    { left: true, jump: true },
    { right: true, jump: true },
    ...(w.fight!.trial ? [{ down: true }] : []),
  ];
  let top = -1e9,
    pick = moves[0];
  for (const a of moves)
    for (const b of moves) {
      const q = structuredClone(w.fight!),
        h = copy(w.hero);
      let i = 0,
        hit = false;
      h.shots = [];
      h.safe = 0;
      const t = target(h, () => {
        hit = true;
      });
      for (; i < 66 && !hit; i++) {
        both(q, h, t, i < 14 ? a : b);
        if (h.y < -8) hit = true;
      }
      const v = i * 100 - (a === moves[0] ? 0 : 1);
      if (v > top) {
        top = v;
        pick = a;
      }
    }
  return pick;
}
function reader(w: Colossus, i: number): Keys {
  const f = w.fight!,
    h = w.hero;
  if (i % 6 === 0) held = ahead(w);
  const o = Crown.targets(f)[0] ?? [h.x, 200];
  return { ...held, aim: [o[0] - h.x, o[1] - h.y - 24], strike: true };
}
/** The same for the fight in its chest. */
/** Whether he goes for its vessels, or only ever shoots at its face. Both have to win. */
export const habit = {
  veins: true,
};
function deeper(w: Colossus): Keys {
  const f0 = w.heart!,
    moves: Keys[] = [
      {},
      { left: true },
      { right: true },
      { jump: true },
      { left: true, jump: true },
      { right: true, jump: true },
      { left: true, sprint: true },
      { right: true, sprint: true },
    ],
    still: Keys[] = [{}, { left: true }, { right: true }, { right: true, jump: true }, { left: true, jump: true }];
  let top = -1e9,
    pick = moves[0];
  // Closed: he goes where the nearest vessel is that still holds. In the last phase he keeps to one until it is cut.
  const on = f0.vessels
      .filter(v => v.live && v.grown >= 1)
      .sort((a, b) => Math.abs(Heart.way(a.x, w.hero.x)) - Math.abs(Heart.way(b.x, w.hero.x)))[0],
    off = on ? Heart.way(on.x, w.hero.x) : 0,
    want = habit.veins && Heart.shut(f0) && on && Math.abs(off) > 130 ? on : null;
  for (const a of moves)
    for (const b of still) {
      const q = structuredClone(f0),
        h = copy(w.hero);
      let i = 0,
        hit = false;
      h.shots = [];
      h.safe = 0;
      const t = target(h, () => {
        hit = true;
      });
      for (; i < 84 && !hit; i++) beat(q, h, t, i < 12 ? a : b);
      const v = i * 100 - (want ? Math.abs(Heart.way(h.x, want.x)) * 0.5 : a === moves[0] ? 0 : 1);
      if (v > top) {
        top = v;
        pick = a;
      }
    }
  return pick;
}
function diver(w: Colossus, i: number): Keys {
  const f = w.heart!,
    h = w.hero;
  if (f.won || f.change !== null) return {};
  if (i % 6 === 0) held = deeper(w);
  const s = inside(h.x),
    all = Heart.targets(f),
    knots = habit.veins ? all.filter(o => o[3] === 2) : [],
    o = (knots.length ? knots : all.filter(o => o[3] < 2)).sort(
      (a, b) => Math.hypot(a[0] - s.p[0], a[1] - s.p[1]) - Math.hypot(b[0] - s.p[0], b[1] - s.p[1]),
    )[0];
  if (!o) return { ...held, aim: [0, 100] };
  const X = o[0] - s.p[0],
    Y = o[1] - s.p[1];
  return { ...held, aim: [X * s.t[0] + Y * s.t[1], X * s.u[0] + Y * s.u[1] - 24], strike: true };
}
export function climber(w: Colossus, i: number): Keys {
  if (w.ascent) return dodger(w.ascent, i);
  const h = w.hero,
    k: Keys = {};
  if (w.scene === 'climb') {
    const c = w.climb,
      near = w.foes
        .map(f => ({ f, o: heart(f) }))
        .filter(q => q.o && Math.abs(q.o[0] - h.x) < 240)
        .sort((a, b) => Math.abs(a.f.x - h.x) - Math.abs(b.f.x - h.x))[0],
      chased = c.rake !== null,
      pit = h.grounded && Up.floorAt(h.x + (chased ? 12 : 16)) === -Infinity;
    const threat =
      w.foes.some(f => f.kind !== 'moth' && Math.abs(f.x - h.x) < 34 && Math.abs(f.y - h.y) < 25) ||
      w.bolts.some(b => Math.abs(b.x - h.x) < 45 && Math.abs(b.y - h.y - 12) < 30);
    // In store: with the claw he hangs above the hand that wipes the road.
    const p = c.wipe;
    if (p) {
      if (h.on === 'rope') {
        k.up = true;
        if (p.x < HANGS[0] - 520 && p.x + Up.WIPE.wide < HANGS[0] - 60) k.jump = i % 8 < 4;
        return k;
      }
      if (Math.abs(h.x - HANGS[0]) > 30 && h.grounded) k[h.x < HANGS[0] ? 'right' : 'left'] = true;
      else if (p.x + Up.WIPE.wide > h.x) k.claw = i % 12 < 6;
      return k;
    }
    if (near?.o) {
      k.aim = [near.o[0] - h.x, near.o[1] - h.y - 24];
      k.strike = near.o[3];
    }
    const s = c.slap;
    if (s && s.t > s.warn - Up.SWAT.lock && s.t < s.warn + 0.15) {
      const off = Up.FINGERTIPS.map(f => h.x - s.x - f).sort((a, b) => Math.abs(a) - Math.abs(b))[0];
      if (Math.abs(off) < 36) k[off >= 0 ? 'right' : 'left'] = true;
      k.jump = h.grounded ? Up.floorAt(h.x + Math.sign(off || 1) * 16) === -Infinity && i % 8 < 5 : h.vy > 0;
      return k;
    }
    const twin = w.foes.find(f => f.kind === 'twin' && f.mode === 'walk' && Math.abs(f.x - h.x) < 120);
    if (twin) {
      const s = (0.5 - twin.from[0]) * twin.vy,
        d = h.x - twin.aim[1];
      k.jump = (s > 0 && s < 0.32) || (!h.grounded && h.vy > 0);
      if (Math.abs(d) > 14) k[d > 0 ? 'left' : 'right'] = true;
      return k;
    }
    if (c.part === 'swat' && !c.slap && !c.slaps && h.x > 1340) {
      k.left = true;
      k.jump = threat && i % 8 < 5;
      return k;
    }
    // With nothing behind him he stops and shoots first.
    const ahead = w.foes.filter(f => f.mode !== 'shut' && f.x > h.x - 60 && f.x < h.x + 190),
      stand =
        c.part === 'scraping' && !chased && h.grounded && h.x < 2815 && ahead.length > 0 && Up.floorAt(h.x - 40) === 0;
    if (c.locked || stand) {
      const by = [...w.foes].sort((a, b) => Math.abs(a.x - h.x) - Math.abs(b.x - h.x)),
        f = by.find(f => /clench|burst|stare|rear|crack|leap|inhale/.test(f.mode)),
        a = (f && ANSWERS[f.kind]?.(w, f, i)) || dodge(w);
      if (a && Object.values(a).some(Boolean)) return { ...a, aim: k.aim, strike: k.strike };
      const n = by[0];
      if (n && Math.abs(n.x - h.x) < 48 && n.y < 60)
        return {
          ...((n.x > h.x && h.x > Up.ARENA.x - 150) || h.x > Up.ARENA.x + 150 ? { left: true } : { right: true }),
          jump: threat && i % 8 < 5,
          aim: k.aim,
          strike: k.strike,
        };
    }
    if (c.locked) {
      if (h.x < Up.ARENA.x - 70) k.right = true;
      else if (h.x > Up.ARENA.x + 70) k.left = true;
      else k[Math.floor(i / 50) % 2 ? 'left' : 'right'] = true;
    } else if (stand && !pit) {
      if (ahead.some(f => f.x - h.x < 80 && f.y < 60)) k.left = true;
    } else if (!(near && near.f.kind === 'throat' && near.f.x > h.x && near.f.x - h.x < 78) || !h.grounded || chased)
      k.right = true;
    k.jump = h.grounded ? (pit || threat) && i % 8 < 5 : h.vy > 0;
    // A fire that will stand up before he is over: he waits for it at the very edge, where the coals don't land.
    const fire = h.grounded && Up.FIRES.find(f => f.b > h.x && f.a - h.x < 24);
    if (fire) {
      const free = (u: number) => (fire.shy && chased) || Up.blazeAt(fire, c.tide + u) < -0.2,
        d = fire.a - h.x;
      if (![0.1, 0.3, 0.5, 0.7, 0.8].every(free)) {
        k.jump = false;
        k.right = d > 9 && h.vx < 30;
        k.left = d < 3 || h.vx > 45;
      }
    }
    // A wide wound wants a sprint.
    if (WOUNDS.some(([a, b]) => b - a > 90 && h.x > a - 90 && h.x < b)) k.sprint = true;
    // The last wound is wider than a plain jump is sure to clear with the hand behind him.
    if (chased && (h.grounded ? h.x - c.rake! < 130 || (h.x > 3130 && h.x < 3214) : h.x > 3190)) k.sprint = true;
  } else if (w.scene === 'crown' && w.fight) return reader(w, i);
  else if (w.scene === 'chest' && w.heart) return diver(w, i);
  else if (w.scene === 'fall' && w.fall) {
    // He looks at the next things in the way as they will stand when he gets there, and goes to the nearest place that is free in the first and not far from free in the ones after it.
    const f = w.fall,
      far = Down.travel(f.t),
      next = f.gates
        .filter(g => g.at > far && Down.when(g.at) - f.t < 3)
        .slice(0, 3)
        .map(g => ({ ...g, left: Down.when(g.at) - f.t, lead: 0, angle: g.spin ? (g.home ?? g.angle) : g.angle })),
      open = (g: (typeof next)[number], x: number, y: number, m: number) =>
        g.kind === 'caul' ||
        (g.kind === 'clench' && Math.hypot(x, y) < 130 && g.parts!.every(p => p.hp > 0)) ||
        [
          [0, 0],
          [m, 0],
          [-m, 0],
          [0, m],
          [0, -m],
        ].every(([a, b]) => !Down.solid(g, x + a, y + b));
    let gx = h.x,
      gy = h.y,
      top = 1e9;
    for (let x = -130; x <= 130; x += 10)
      for (let y = -130; y <= 130; y += 10) {
        const d = Math.hypot(x - h.x, y - h.y);
        if (Math.hypot(x, y) > 132) continue;
        let cost = d;
        next.forEach((g, n) => {
          if (!open(g, x, y, 11)) cost += n ? 60 / n : 900;
          if (!open(g, x, y, 2)) cost += n ? 30 / n : 900;
        });
        if (cost < top) {
          top = cost;
          gx = x;
          gy = y;
        }
      }
    if (gx - h.x > 5) k.right = true;
    else if (gx - h.x < -5) k.left = true;
    if (gy - h.y > 5) k.up = true;
    else if (gy - h.y < -5) k.down = true;
    k.strike = !!Down.shut(f);
  }
  return k;
}

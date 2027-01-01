// Plays the third zone's first rooms by itself, the way someone would who has understood it: look at the ground ahead, look away from walls, look at what creeps up, shoot what is real and step out of its way.
import type { Unseen } from '../game/gaze/Unseen';
import type { Keys } from '../game/player/Hero';
import { CHOIR, SLABS, SOLID, WALLS } from '../game/gaze/shape';
import { SONG, fire, song } from '../game/gaze/Room';
import { pose, weight } from '../game/gaze/Vigil';
import { blow, heart, hurts, pose as pair } from '../game/gaze/Vow';
import { core, open } from '../game/gaze/Many';
import { wise } from './watcher';
const clever = new WeakMap<object, { who: ReturnType<typeof wise>; i: number }>();
export function seer(w: Unseen): Keys {
  const eye = w.room.watcher;
  if (eye && !eye.won && !w.dying) {
    let c = clever.get(eye);
    if (!c) clever.set(eye, (c = { who: wise(), i: 0 }));
    const { gaze, ...k } = c.who(eye, w.hero, c.i++);
    return gaze ? { ...k, aim: [gaze[0] - w.hero.x, gaze[1] - w.hero.y - 24] } : k;
  }
  const h = w.hero,
    r = w.room,
    k: Keys = {},
    x = h.x,
    look = (a: number, y: number) => {
      k.aim = [a - x, y - h.y - 24];
    },
    go = (d: number) => {
      k.right = d > 0;
      k.left = d < 0;
    },
    held = r.hall.on || (r.many.on && r.many.over < 2.6) || (r.choir.on && !r.choir.over),
    [lo, hi] = r.bounds;
  look(x + 60, 60);
  if (!held) go(1);
  // Ground: what is under him, and what comes next.
  const on = SOLID.find(([a, b]) => x >= a && x <= b),
    under = SLABS.findIndex(([m, s]) => Math.abs(x - m) <= s),
    end = on ? on[1] : under >= 0 ? SLABS[under][0] + SLABS[under][1] : x,
    next = SLABS.findIndex(([m, s]) => m - s >= end - 4 && m - s < end + 40),
    bridge = under >= 0 || (next >= 0 && end - x < 130);
  const wall = WALLS.findIndex(q => x > q - 90 && x < q + 14),
    foes = r.strays.filter(f => f.state !== 'dead' && f.y > -30),
    real = foes.filter(f => !f.spots.length).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x)),
    ghosts = foes.flatMap(f => f.spots).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x) || b.p - a.p);
  if (wall >= 0 && !real.length) {
    look(x - 90, 30);
    if (r.walls[wall].solid >= 0.5 && WALLS[wall] - x < 40) go(0);
    if (x > WALLS[wall] - 13) go(1);
  }
  if (bridge && !(wall >= 0 && x < WALLS[wall] + 13)) {
    if (!h.grounded) {
      const t = SLABS.findIndex(([m, s]) => x + h.vx * 0.25 < m + s);
      if (t >= 0 && !(on && x + 40 < on[1])) look(SLABS[t][0], SLABS[t][2] - 4);
      go(1);
    } else {
      const here = under >= 0 ? r.slabs[under] : null,
        there = next >= 0 ? r.slabs[next] : null;
      if (there) {
        look(SLABS[next][0] - 12, SLABS[next][2] - 4);
        if (here && here.keep < 0.45) look(SLABS[under][0], SLABS[under][2] - 4);
        if (end - x < 16) {
          if (there.solid > 0.95 && there.keep > 0.9) {
            go(1);
            k.jump = true;
          } else go(0);
        }
      } else if (here && here.keep < 0.5) look(SLABS[under][0], SLABS[under][2] - 4);
      if (!there && end - x < 14) k.jump = true;
      const loose = ghosts.find(g => !g.high && Math.abs(g.x - x) < 210 && r.floorAt(g.x, 10) === -Infinity);
      if (loose && (!here || here.keep > 0.6)) {
        look(loose.x, loose.y + 20);
        if (Math.abs(loose.x - x) < 130) (go(0), (k.jump = false));
      }
      const f = real[0];
      if (f && Math.abs(f.x - x) < 200 && (!here || here.keep > 0.5)) {
        look(f.x, f.y + 18);
        k.strike = true;
        k.jump = false;
        go(0);
        if (f.state === 'leap' && Math.abs(f.x - x) < 60) {
          go(f.x > x ? 1 : -1);
          k.dash = true;
        }
      }
    }
    return k;
  }
  const aside = (from: number) => {
    go(x >= from ? 1 : -1);
    if (x > hi - 26) go(-1);
    if (x < lo + 26) go(1);
  };
  if (real.length) {
    const f = real[0];
    look(f.x, f.y + 18);
    k.strike = true;
    go(0);
    for (const q of real)
      if (q.state === 'wind' || q.state === 'leap') {
        if (q.high) aside(q.aim[0]);
        else {
          go(Math.sign(q.x - x) || 1);
          if (Math.abs(q.x - x) < 46 && q.state === 'wind') go(-(Math.sign(q.x - x) || 1));
          if (q.state === 'leap' && !w.hero.immune && Math.abs(q.x - x) < 60) k.dash = h.stamina > 0.4 && h.since > 0.1;
        }
      }
  } else if (ghosts.length && Math.abs(ghosts[0].x - x) < 230) {
    const s = ghosts[0];
    look(s.x, s.y + 20);
    if (!held) go(Math.abs(s.x - x) < 90 ? 0 : 1);
  }
  // The clock: hold the look beyond the weight, on the line from him to it, and stay out of its reach. When it comes too near, stare.
  const v = r.vigils.find(q => !q.dead);
  if (v && !real.length && !(ghosts.length && Math.abs(ghosts[0].x - x) < 90)) {
    const [wx, wy] = weight(pose(v)),
      dx = wx - x,
      dy = wy - h.y - 24,
      l = Math.hypot(dx, dy) || 1,
      near = Math.abs(v.x - x);
    look(x + (dx / l) * (l + 62), h.y + 24 + (dy / l) * (l + 62));
    k.strike = true;
    go(near < 105 ? x - v.x || 1 : 0);
    if ((x > hi - 14 && near < 100) || (x < lo + 14 && near < 100)) {
      go(0);
      if (near < 82) look(wx, wy);
      if (near < 82 && v.held > 0.4) go(v.x - x);
    }
    if (near < 70) {
      look(wx, wy);
      go(v.x < (lo + hi) / 2 ? 1 : -1);
    }
  }
  // The two that are one: watch and shoot whichever is open, and answer the blow both of them show.
  const w2 = r.vow;
  if (w2 && !w2.dead) {
    const p = pair(w2, r.level),
      i = w2.open[0] > 0.1 ? 0 : w2.open[1] > 0.1 ? 1 : 0;
    if (w2.come >= 1) {
      const [a, b] = heart(p, i);
      look(a, b);
      k.strike = true;
    }
    if (p.told >= 1 && p.u > 0 && p.u < 2) {
      const b = blow(w2);
      if (b === 'clasp') k.down = true;
      else if (b === 'fall') {
        if (Math.abs(x - w2.x) < 62) go((x < w2.x && x - 66 > lo) || x + 66 > hi ? -1 : 1);
      } else {
        const near = Math.min(...hurts(p).map(c => Math.abs(c[0] - x)), 1e9);
        if (near < 46) k.jump = true;
      }
    } else if (p.u === 0 && Math.abs(w2.x - x) > 12) go(w2.x - x);
  }
  const f = r.rift;
  if (f && x > f.a - 16 && x < f.b + 16) {
    if (f.thing.keep < 0.5 && !real.length) look(x, -4);
    go((x < (f.a + f.b) / 2 && f.a - 30 > lo) || f.b + 30 > hi ? -1 : 1);
  } else if (f && ((k.right && x < f.a && x > f.a - 30) || (k.left && x > f.b && x < f.b + 30))) go(0);
  // The sea: stand where it is calm, look at the highest swell, shoot the open flower, and be away from where it falls.
  const q = r.many;
  if (q.on && !q.over) {
    const c = core(q, r.level);
    go(0);
    const away = (from: number, far: number) => {
      const d = x >= from ? 1 : -1;
      if (Math.abs(x - from) < far) go((d > 0 && from + far > hi) || (d < 0 && from - far < lo) ? -d : d);
    };
    if (q.phase === 'build') {
      const near = [...q.places].sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0],
        best = [...q.places].sort((a, b) => b.p - a.p)[0];
      away(near.x, 58);
      if (q.t > 0.9 && Math.abs(near.x - x) > 48) look(best.x, 20);
      else look(x, 190);
    } else if (q.phase === 'gather' || q.phase === 'stab' || q.phase === 'rise') {
      away(q.x, 60);
      look(q.x, 60);
    } else if (open(q, r.level) > 0.3) {
      look(...c);
      k.strike = true;
      if (q.phase === 'up') away(q.x, 74);
    }
    if (q.phase === 'bow' || q.phase === 'slam') {
      const land = q.x + q.reach,
        d = Math.sign(q.reach);
      if (land + d * 46 > hi || land + d * 46 < lo) {
        go(-d);
        if ((x - q.x) * d > -30 && Math.abs(x - q.x) < 60) k.dash = h.stamina > 0.3;
      } else if ((land + d * 46 - x) * d > 0) go(d);
    }
    for (const e of q.runs) if ((e.x - x) * e.way < 0 && Math.abs(e.x - x) < 40) k.jump = true;
  }
  if (r.choir.on && !r.choir.over && !real.length) {
    const c = r.choir,
      s = song(c);
    if (!ghosts.length || Math.abs(ghosts[0].x - x) > 70) {
      look(CHOIR.x, CHOIR.high);
      k.strike = s.open > 0.4;
    }
    go(0);
    if (c.t > SONG.rest + 0.4) {
      let best = x,
        low = 1e9;
      for (let q = lo + 6; q < hi - 6; q += 3) {
        const v = fire(c, q) * 90 + Math.abs(q - x) * 0.3;
        if (v < low) {
          low = v;
          best = q;
        }
      }
      if (Math.abs(best - x) > 3) go(best - x);
    }
  }
  return k;
}

// Test players for the level seen from above. They see only what a player sees, a few steps late.
import type { Swarm } from '../game/swarm/Swarm';
import type { Keys } from '../game/player/Hero';
import { BURROW, CREST, KINDS, SPEW, cleaves, cuts, REAP, PACK, PULL, ahead } from '../game/swarm/Horde';
import { POOL } from '../game/swarm/boss/pool';
import { DANCE, SCORE, lead, DIVE, HOLE, STAB, RIP, Spider } from '../game/swarm/boss/Spider';
export type Skill = 'still' | 'circle' | 'poor' | 'fair' | 'good' | 'human' | 'masher';
const { hypot, cos, sin, PI, abs, atan2 } = Math;
/** No hole where a dash that way would end. */
const clear = (w: Swarm, [X, Z]: [number, number]) =>
  !w.horde.spires(w.x + X * 72, w.z + Z * 72, 40).some(s => hypot(s.x - w.x - X * 72, s.z - w.z - Z * 72) < s.r * 2.6);
const memory = new WeakMap<
  Swarm,
  { n: number; keys: Keys; dash: number; jump: number; way: [number, number]; goal?: [number, number] }
>();
/** What a person knows: how it stood .3 s ago. And he makes up his mind five times a second. */
export const HUMAN = {
  late: 18,
  thinks: 12,
};
const pasts = new WeakMap<Swarm, Spider[]>();
const before = (w: Swarm): Spider => {
  let P = pasts.get(w);
  if (!P) pasts.set(w, (P = []));
  const s = w.spider!,
    o = Object.assign(Object.create(Spider.prototype), s) as Spider;
  for (const k of ['young', 'stabs', 'holes', 'strands'] as const) (o[k] as object[]) = s[k].map(q => ({ ...q }));
  P.push(o);
  if (P.length > HUMAN.late) P.shift();
  return P[0];
};
const rides = new WeakMap<
  Swarm,
  { way: number; jump: boolean; fast: boolean; air: number; will: { way: number; jump: boolean; fast: boolean }[] }
>();
const WAYS = Array.from({ length: 16 }, (_, i) => [cos((i / 8) * PI), sin((i / 8) * PI)]).concat([[0, 0]]);
/** Whether they hold Shift in the air. */
export const SHIFT = { on: true };
/** He sees the whirlpool, makes up his mind ten times a second, and does it so much later. */
function ride(w: Swarm, skill: Skill, k: Keys, m: { n: number }): Keys {
  const s = w.spider!,
    g = s.pool!,
    late = { good: 0, fair: 1, poor: 4, human: 3, masher: 0, still: 0, circle: 0 }[skill],
    V = 112;
  if (skill === 'masher') {
    const a = Math.floor(m.n / 30) * 2.4;
    return {
      ...k,
      right: cos(a) > 0.38,
      left: cos(a) < -0.38,
      down: sin(a) > 0.38,
      up: sin(a) < -0.38,
      jump: m.n % 50 < 12,
      dash: m.n % 45 === 20,
    };
  }
  let r = rides.get(w);
  if (!r) rides.set(w, (r = { way: 16, jump: false, fast: false, air: 99, will: [] }));
  const R = r;
  R.air += 1 / 60;
  if (w.hero.grounded && R.air > 0.3) R.air = 99;
  if (m.n % 6 === 1) {
    const up = (t: number) => (t > 0.06 && t < 0.66 ? 30 : 0);
    let best = 1e9,
      go = { way: 16, jump: false, fast: false },
      x0 = w.x,
      z0 = w.z;
    for (const a of R.will) {
      x0 += WAYS[a.way][0] * V * 0.1;
      z0 += WAYS[a.way][1] * V * 0.1;
    }
    for (let n = 0; n < 34; n++)
      for (const j of R.air > 5 && !R.will.some(a => a.jump) ? [false, true] : [false])
        for (const stop of [0.2, 0.45, 0.8]) {
          const d = n % 17,
            // In the air he can hold Shift and get a little further.
            fast = n > 16;
          if (fast && (!SHIFT.on || d === 16 || w.hero.stamina < 0.3 || !(j || R.air < 5))) continue;
          let c = (d === R.way ? 0 : 1) + (j ? 6 : 0) + (fast ? 1 : 0);
          for (let t = 0; t <= 1; t += 0.05) {
            const q = Math.min(t, stop) * (fast ? 1.2 : 1),
              x = x0 + WAYS[d][0] * V * q,
              z = z0 + WAYS[d][1] * V * q,
              b = s.beats + (t + late * 0.1) / POOL.beat,
              h = j ? up(t) : R.air < 5 ? up(R.air + late * 0.1 + t) : 0,
              e = g.hurts(x, z, b, 3);
            if (b < POOL.lit && g.on(x, z, POOL.lit) < 0) c += 2;
            if (e && h < e) c += 30 / (0.25 + t);
            for (const a of g.aims) {
              const [X, Z] = g.at(a.i, b);
              if (h < 6 && b > a.b - 0.25 && hypot(x - X, z - Z) < g.wide(a.i, a.b - 0.01)) c += 25;
            }
            for (const y of s.young) c += Math.max(0, 26 - hypot(x - y.x, z - y.z)) * 0.4;
            c += Math.max(0, 45 - hypot(x - s.x, z - s.z)) * 0.1;
          }
          if (c < best) {
            best = c;
            go = { way: d, jump: j, fast };
          }
        }
    R.will.push(go);
    if (R.will.length > late) {
      const a = R.will.shift()!;
      R.way = a.way;
      R.fast = a.fast;
      if (a.jump && R.air > 5) R.air = 0;
    }
  }
  const [X, Z] = WAYS[R.way];
  return {
    ...k,
    right: X > 0.38,
    left: X < -0.38,
    down: Z > 0.38,
    up: Z < -0.38,
    jump: R.air < 0.3,
    sprint: R.fast && !w.hero.grounded,
  };
}
/** Against the spider. It knows what a player has learned after a few tries: where the dart goes, that the ripple stands still before it comes up, and that a ridge that stands is about to come back. */
function duel(
  w: Swarm,
  skill: Skill,
  m: { n: number; keys: Keys; dash: number; jump: number; way: [number, number]; goal?: [number, number] },
): Keys {
  const s = skill === 'human' || skill === 'masher' ? before(w) : w.spider!,
    k: Keys = {},
    y = s.young
      .filter(y => hypot(y.x - w.x, y.z - w.z) < (s.act === 'whirl' ? 110 : 75))
      .sort((a, b) => hypot(a.x - w.x, a.z - w.z) - hypot(b.x - w.x, b.z - w.z))[0],
    at = y ?? s,
    p = w.see(at.x + at.vx * 0.1, at.z + at.vz * 0.1, 9),
    wob =
      skill === 'poor'
        ? 16 * sin(m.n * 0.09)
        : skill === 'fair' || skill === 'human' || skill === 'masher'
          ? 9 * sin(m.n * 0.11)
          : 0;
  k.aim = w.aim([p.x + wob, p.y - wob * 0.6]);
  k.strike = !!y || s.solid;
  if (skill === 'still') return k;
  const steer = (x: number, z: number) => {
    if (x > 0.38) k.right = true;
    if (x < -0.38) k.left = true;
    if (z > 0.38) k.down = true;
    if (z < -0.38) k.up = true;
  };
  if (skill === 'circle') {
    const a = (m.n / 60) * 1.1;
    steer(cos(a), sin(a));
    return k;
  }
  const late =
    skill === 'human' || skill === 'masher' ? HUMAN.thinks : skill === 'poor' ? 26 : skill === 'fair' ? 13 : 6;
  if (m.n % late === 0) {
    let best = -1e9;
    for (let i = 0; i <= 16; i++) {
      const a = (i / 16) * 2 * PI,
        X = i < 16 ? cos(a) : 0,
        Z = i < 16 ? sin(a) : 0;
      let v = (X * m.way[0] + Z * m.way[1]) * 0.8;
      for (const T of [0.12, 0.28, 0.45]) {
        const x = w.x + X * 116 * T,
          z = w.z + Z * 116 * T,
          d = hypot(x - s.x, z - s.z);
        if (s.act === 'dart' && (s.set || s.t >= 0)) {
          const A = sin(s.yaw),
            B = cos(s.yaw),
            along = (x - s.x) * A + (z - s.z) * B,
            off = abs((x - s.x) * B - (z - s.z) * A);
          if (along > -10 && off < 26) v -= 30 - off;
        }
        if (s.act === 'rise' && s.t < DIVE.hurts && d < DIVE.r + 9) v -= s.set || s.t > -0.5 ? 40 - d * 0.5 : 8;
        for (const y of s.young) {
          if (y.act === 'coil' || y.act === 'leap') {
            const along = (x - y.x) * y.dx + (z - y.z) * y.dz,
              off = abs((x - y.x) * y.dz - (z - y.z) * y.dx);
            if (along > -5 && along < 85 && off < 16) v -= 18;
          } else v -= 14 / (hypot(x - y.x, z - y.z) + 8);
        }
        for (const q of s.strands)
          if (q.kind === 'rip' && q.t < RIP.shows + RIP.hurts) {
            const A = sin(q.yaw),
              B = cos(q.yaw),
              along = (x - q.x) * A + (z - q.z) * B,
              off = abs((x - q.x) * B - (z - q.z) * A);
            if (along > -10 && off < RIP.r + 10) v -= 45 - off;
          }
        for (const q of s.stabs) if (q.t > -0.34 && q.t < 0.1 && hypot(x - q.x, z - q.z) < STAB.r + 7) v -= 24;
        for (const h of s.holes)
          if (h.t !== null && h.t < HOLE.comes + HOLE.hurts && hypot(x - h.x, z - h.z) < HOLE.r + 7) v -= 24;
        v -= abs(d - (s.act === 'turn' ? 62 : 82)) * 0.025;
        for (const r of w.horde.spires(x, z, 75)) {
          const D = hypot(r.x - x, r.z - z),
            R = r.r * PULL.reach * 0.75;
          if (D < R) v -= 90 * (1 - D / R);
        }
      }
      if (v > best) {
        best = v;
        m.way = [X, Z];
      }
    }
  }
  // The floor whirls: he rides an eddy and leaves it before her leg comes down.
  if (s.act === 'whirl' && w.spider!.pool) return ride(w, skill, k, m);
  // It plays: into the lane that lies still when the next strands snap, and already towards the one after that. Who mashes only dashes about.
  if (s.act === 'play') {
    // Her young come over the strands: whoever can spare a look shoots the nearest.
    const y = w
      .spider!.young.filter(y => y.act !== 'rise')
      .sort((a, b) => hypot(a.x - w.x, a.z - w.z) - hypot(b.x - w.x, b.z - w.z))[0];
    k.strike = !!y;
    if (y) {
      const e = w.see(y.x, y.z, 9);
      k.aim = w.aim([e.x, e.y]);
      if (y.act === 'leap' && y.t > (skill === 'good' ? 0 : 0.05)) k.jump = true;
    }
    if (skill === 'masher') {
      steer(...m.way);
      if (m.n % 8 === 0) k.dash = true;
      return k;
    }
    if (m.n % late === 0) {
      const now = s.beats + (s === w.spider ? 0 : HUMAN.late / 60 / DANCE.beat),
        next = SCORE.filter(q => q[0] > now - 0.35 && q[0] - lead(q[0]) < s.beats);
      let best = -1e9;
      for (let i = 0; i <= 16; i++)
        for (const R of i < 16 ? [22, 44, 70] : [0]) {
          const a = (i / 16) * 2 * PI,
            X = w.x + cos(a) * R,
            Z = w.z + sin(a) * R;
          let v = -R * 0.12;
          for (const [at, way, n] of next) {
            const u = at < now ? 0.13 : (at - now) * DANCE.beat + 0.05,
              q = R ? Math.min(1, (u * 105) / R) : 0,
              [c, off] = s.note(w.x + (X - w.x) * q, w.z + (Z - w.z) * q, way);
            if (n.includes(c)) v -= (60 + (24 - abs(off)) * -1) / (0.5 + u);
            else v += ((24 - abs(off)) * 0.25) / (0.5 + u);
          }
          if (v > best) {
            best = v;
            m.way = R ? [X - w.x, Z - w.z] : [0, 0];
            m.goal = [X, Z];
          }
        }
    }
    const g = m.goal;
    if (g) {
      const X = g[0] - w.x,
        Z = g[1] - w.z,
        L = hypot(X, Z);
      if (L > 5) steer(X / L, Z / L);
    }
    return k;
  }
  // It lunges: one dash across its way. Who mashes dashes whenever he can, and never learns.
  if (s.act === 'lunge' && skill !== 'masher') {
    const A = sin(s.yaw),
      B = cos(s.yaw),
      e = (w.x - s.x) * B - (w.z - s.z) * A < 0 ? -1 : 1;
    if (m.dash < 0) {
      m.dash = 40;
      k.dash = true;
    }
    steer(B * e, -A * e);
    return k;
  }
  if (skill === 'masher' && m.n % 8 === 0) k.dash = true;
  steer(...m.way);
  const [bx, bz] = s.point,
    near = s.young.some(y => y.act === 'leap' && hypot(y.x + y.vx * 0.1 - w.x, y.z + y.vz * 0.1 - w.z) < 16),
    soon =
      near ||
      (s.darting &&
        (w.x - s.x) * sin(s.yaw) + (w.z - s.z) * cos(s.yaw) > 0 &&
        hypot(w.x - bx, w.z - bz) < 55 &&
        abs((w.x - s.x) * cos(s.yaw) - (w.z - s.z) * sin(s.yaw)) < 22);
  if (soon && s.act !== 'hide' && m.dash < 0 && skill !== 'poor' && clear(w, m.way)) {
    k.dash = true;
    m.dash = 30;
  }
  if (
    w.horde.crests.some(c => {
      const o = ahead(c, w.x, w.z) * (c.back ? -1 : 1);
      return (
        !c.still && o > 0 && o < CREST.half + CREST.speed * (skill === 'good' ? 0.2 : skill === 'fair' ? 0.27 : 0.32)
      );
    })
  )
    k.jump = true;
  return k;
}
/** still: stands and fires. circle: runs round and round and fires at the nearest. poor, fair, good: weigh sixteen ways to go, look at danger, and are slow, less slow or quick about it. */
export function fighter(w: Swarm, skill: Skill): Keys {
  let m = memory.get(w);
  if (!m) memory.set(w, (m = { n: 0, keys: {}, dash: 0, jump: 0, way: [0, 0] }));
  m.n++;
  m.dash--;
  m.jump--;
  if (skill !== 'still' && skill !== 'circle' && m.n % (skill === 'poor' ? 9 : 4) === 0 && m.dash < 10) {
    const [a, b] = w.horde.pull(w.x, w.z),
      q = hypot(a, b);
    if (q > 78) {
      m.dash = 30;
      return {
        dash: true,
        jump: true,
        left: a / q > 0.38,
        right: a / q < -0.38,
        up: b / q > 0.38,
        down: b / q < -0.38,
      };
    }
  }
  if (w.spider) return duel(w, skill, m);
  const H = w.horde,
    late = skill === 'poor' ? 34 : skill === 'fair' ? 16 : 7,
    k: Keys = { strike: true };
  const seen = H.foes
      .map(f => ({ f, d: hypot(f.x - w.x, f.z - w.z) }))
      .filter(q => q.d < 195 && !(skill === 'good' && q.f.state === 'under' && q.d > 150))
      .sort((a, b) => a.d - b.d),
    up = seen.filter(q => q.f.state !== 'under');
  let t = skill === 'good' ? (up.find(q => q.f.act === 'coil' && q.d < 90) ?? up[0] ?? seen[0]) : seen[0];
  const knot = H.knots.map(f => ({ f, d: hypot(f.x - w.x, f.z - w.z) })).sort((a, b) => a.d - b.d)[0];
  if (knot && knot.d < 175 && !up.some(q => q.d < (skill === 'poor' ? 30 : 48) && q.f.kind !== 'knot')) t = knot;
  if (t) {
    const p = w.see(t.f.x + t.f.vx * 0.12, t.f.z + t.f.vz * 0.12, 9),
      wob = skill === 'poor' ? 14 * sin(m.n * 0.09) : skill === 'fair' ? 5 * sin(m.n * 0.11) : 0;
    k.aim = w.aim([p.x + wob, p.y - wob * 0.6]);
  } else k.strike = false;
  // Everyone who has played it once knows what the flood asks for.
  if (
    H.flood > (skill === 'poor' ? 5 : skill === 'fair' ? 3.5 : 2.4) &&
    skill !== 'still' &&
    skill !== 'circle' &&
    w.kit.nukes > 0
  )
    k.nuke = true;
  const gift = w.kit.drops
    .filter(d => (d.what === 'nuke' ? w.kit.nukes < (H.flood > 0 || H.storm ? 1 : 2) : !w.hero.weapons[1]))
    .map(d => ({ d, far: hypot(d.x - w.x, d.y - w.z) }))
    .sort((a, b) => a.far - b.far)[0];
  if (skill === 'still') return k;
  const steer = (x: number, z: number) => {
    if (x > 0.38) k.right = true;
    if (x < -0.38) k.left = true;
    if (z > 0.38) k.down = true;
    if (z < -0.38) k.up = true;
  };
  if (skill === 'circle') {
    const a = (m.n / 60) * 1.1;
    steer(cos(a), sin(a));
    return k;
  }
  if (m.n % late === 0) {
    let best = -1e9;
    for (let i = 0; i <= 16; i++) {
      const a = (i / 16) * 2 * PI,
        X = i < 16 ? cos(a) : 0,
        Z = i < 16 ? sin(a) : 0;
      let v = 0;
      for (const T of [0.18, 0.42]) {
        const x = w.x + X * 116 * T,
          z = w.z + Z * 116 * T;
        for (const { f, d } of seen) {
          if (d > (skill === 'poor' ? 75 : 130)) continue;
          const D = hypot(f.x + f.vx * T - x, f.z + f.vz * T - z),
            r = KINDS[f.kind].r + 8;
          v -= ((f.state === 'under' ? 0.35 : 1) * 40) / (D + 6);
          if ((f.kind === 'cow' || f.kind === 'king') && f.state === 'up') {
            const c = cleaves(f);
            if (skill !== 'poor' && f.act !== 'walk' && f.act !== 'rest' && hypot(c.x - x, c.z - z) < c.r + 6) v -= 40;
          } else if (f.kind === 'reaper') {
            if (skill === 'poor' || f.way === 'call' || (f.act !== 'coil' && f.act !== 'strike')) continue;
            const c = cuts(f),
              along = (x - f.x) * f.dx + (z - f.z) * f.dz,
              off = abs((x - f.x) * f.dz - (z - f.z) * f.dx);
            if (f.way === 'pounce' ? along > -5 && along < 175 && off < c.r + 7 : hypot(c.x - x, c.z - z) < c.r + 7)
              v -= 45;
          } else if (f.dive) {
            if (f.dive > 2 && hypot(f.x - x, f.z - z) < BURROW.wide + 6) v -= 45;
          } else if (skill !== 'poor' && f.kind !== 'spitter' && (f.act === 'strike' || f.act === 'coil')) {
            const along = (x - f.x) * f.dx + (z - f.z) * f.dz,
              off = abs((x - f.x) * f.dz - (z - f.z) * f.dx),
              far = f.kind === 'ram' ? 300 : f.kind === 'hunter' ? 150 : f.long ? 185 : 75;
            if (f.kind !== 'stilt' && along > -5 && along < far && off < (f.kind === 'hunter' ? PACK.broad + 9 : r + 7))
              v -= 30;
          }
        }
        for (const b of H.bolts) {
          const D = hypot(b.x + b.vx * T - x, b.z + b.vz * T - z);
          if (b.to ? hypot(b.to[0] - x, b.to[1] - z) < SPEW.wide + 7 : D < 17) v -= 26;
        }
        for (const s of H.spires(x, z, 75)) {
          const D = hypot(s.x - x, s.z - z),
            R = s.r * PULL.reach * 0.75;
          if (D < R) v -= 110 * (1 - D / R);
        }
      }
      v += (X * m.way[0] + Z * m.way[1]) * 0.7;
      if (knot && knot.d > 85) v += ((X * (knot.f.x - w.x) + Z * (knot.f.z - w.z)) / knot.d) * 1.6;
      if (gift && gift.far < 200) v += ((X * (gift.d.x - w.x) + Z * (gift.d.y - w.z)) / (gift.far + 1)) * 2.2;
      if (v > best) {
        best = v;
        m.keys = {};
        m.way = [X, Z];
      }
    }
  }
  steer(...m.way);
  if (skill !== 'poor' || m.n % 3 === 0) {
    const soon =
      up.some(
        ({ f, d }) =>
          f.kind === 'reaper' &&
          f.way !== 'call' &&
          (f.act === 'strike' || (f.act === 'coil' && f.at < 0.1)) &&
          (hypot(cuts(f).x - w.x, cuts(f).z - w.z) < cuts(f).r + 3 ||
            (f.way === 'pounce' &&
              d < 75 &&
              (w.x - f.x) * f.dx + (w.z - f.z) * f.dz > 0 &&
              abs((w.x - f.x) * f.dz - (w.z - f.z) * f.dx) < REAP.pounce.wide + 4)),
      ) ||
      up.some(
        ({ f }) =>
          (f.kind === 'cow' || f.kind === 'king') &&
          (f.act === 'strike' || (f.act === 'coil' && f.at < 0.1)) &&
          hypot(cleaves(f).x - w.x, cleaves(f).z - w.z) < cleaves(f).r + 2,
      ) ||
      up.some(
        ({ f, d }) =>
          f.kind !== 'cow' &&
          f.kind !== 'king' &&
          f.kind !== 'reaper' &&
          f.kind !== 'spitter' &&
          !f.dive &&
          f.act === 'strike' &&
          d < (f.kind === 'ram' ? 70 : f.kind === 'hunter' || f.long ? 48 : 34) &&
          (w.x - f.x) * f.dx + (w.z - f.z) * f.dz > 0 &&
          abs((w.x - f.x) * f.dz - (w.z - f.z) * f.dx) < KINDS[f.kind].r + 7,
      ) ||
      up.some(({ f, d }) => f.dive === 3 && f.at < 0.1 && d < BURROW.wide + 3) ||
      H.bolts.some(b => hypot(b.x + b.vx * 0.12 - w.x, b.z + b.vz * 0.12 - w.z) < 14);
    if (soon && m.dash < 0 && clear(w, m.way)) {
      k.dash = true;
      m.dash = skill === 'good' ? 20 : 45;
    }
    const crest = H.crests.some(c => {
      const o = ahead(c, w.x, w.z),
        X = c.from ? w.x - c.from[0] : c.nx,
        Z = c.from ? w.z - c.from[1] : c.nz,
        closing = CREST.speed - (116 * (m!.way[0] * X + m!.way[1] * Z)) / (hypot(X, Z) || 1);
      return o > 0 && o < CREST.half + closing * (skill === 'good' ? 0.2 : 0.24);
    });
    // Held for as long as he climbs, or it is only a hop.
    if (crest && m.jump < -2) m.jump = 20;
    if (m.jump > 0 && (skill === 'good' || crest)) k.jump = true;
    // Too late for a jump, or he is just coming down from one: then he goes through it in a dash.
    if (
      skill !== 'poor' &&
      m.dash < 0 &&
      w.hero.y < CREST.high + 4 &&
      w.hero.vy <= 0 &&
      H.crests.some(c => {
        const o = ahead(c, w.x, w.z);
        return o > 0 && o < CREST.half + CREST.speed * 0.07;
      })
    ) {
      k.dash = true;
      m.dash = 20;
    }
  }
  void atan2;
  return k;
}

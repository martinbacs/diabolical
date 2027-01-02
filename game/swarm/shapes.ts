// What can hurt him seen from above, and what he can hurt, as shapes that lie on the field, for admin mode: x to the right, y is z. A blow lands when the point he stands on is inside and he is not above it.
import type { Point, Shape } from '../admin/shapes';
import {
  BURROW,
  SPEW,
  cleaves,
  cuts,
  CREST,
  REAP,
  PACK,
  rakes,
  KINDS,
  faces,
  rods,
  type Crest,
  type Foe,
} from './Horde';
import type { Swarm } from './Swarm';
import { DANCE, DART, LUNGE, RIP, DIVE, HOLE, STAB, YOUNG, spike } from './boss/Spider';
import { POOL } from './boss/pool';
const { sin, cos } = Math,
  LONG = 420;
/** How wide a blow is for the point he stands on, and how high he must be to be over it. */
const GNAW = {
    r: KINDS.gnaw.r * 0.8 + 6,
    high: 15,
  },
  RAM = { r: KINDS.ram.r * 0.8 + 6, high: 20 },
  BOLT = { r: 9, high: 24 };
export function dangers(w: Swarm): Shape[] {
  const out: Shape[] = [],
    up = w.hero.y,
    H = w.horde,
    s = w.spider,
    ring = (name: string, x: number, y: number, r: number, high: number, coming = false) => {
      out.push({ name, by: 'feet', circle: [x, y, r], coming: coming || up >= high });
    },
    lane = (name: string, x: number, y: number, dx: number, dy: number, long: number, r: number) => {
      out.push({
        name,
        by: 'feet',
        area: [
          [x - dy * r, y + dx * r],
          [x + dy * r, y - dx * r],
          [x + dx * long + dy * r, y + dy * long - dx * r],
          [x + dx * long - dy * r, y + dy * long + dx * r],
        ],
        coming: true,
      });
    };
  const ridge = (c: Crest) => {
    const coming =
      up >= CREST.high || c.hit || (!!c.quiet && !c.back && c.d < c.quiet) || (!!c.theirs && c.d > c.end - 30);
    if (c.from)
      out.push({
        name: 'The crest',
        by: 'feet',
        circle: [...c.from, c.d + CREST.half],
        hole: Math.max(0, c.d - CREST.half),
        coming,
      });
    else {
      const x = c.nx * c.d,
        y = c.nz * c.d,
        k = -w.x * c.nz + w.z * c.nx,
        a = x - c.nz * k,
        b = y + c.nx * k,
        h = CREST.half,
        p = (d: number, l: number): [number, number] => [a + c.nx * d - c.nz * l, b + c.nz * d + c.nx * l];
      out.push({ name: 'The crest', by: 'feet', area: [p(-h, -LONG), p(h, -LONG), p(h, LONG), p(-h, LONG)], coming });
    }
  };
  H.crests.forEach(ridge);
  for (const b of H.bolts)
    if (b.to) ring("A spitter's shot", ...b.to, SPEW.wide, SPEW.high, b.t < b.falls! - 0.02);
    else ring("A stilt's spit", b.x, b.z, BOLT.r, BOLT.high);
  for (const f of H.foes)
    if ((f.kind === 'cow' || f.kind === 'king') && (f.act === 'coil' || f.act === 'strike')) {
      const c = cleaves(f);
      const name = f.kind === 'king' ? 'The one that leads the herd' : 'A butcher';
      ring(name, c.x, c.z, c.r, 22, f.act === 'coil');
      if (f.act === 'strike') ring(name, (c.x + f.x) / 2, (c.z + f.z) / 2, c.r, 22);
    }
  for (const f of H.foes)
    if (f.kind === 'reaper' && f.way !== 'call' && (f.act === 'coil' || f.act === 'strike')) {
      const c = cuts(f),
        name = 'What the crawlers grow into';
      if (f.way === 'pounce' && f.act === 'coil')
        lane(name, f.x, f.z, f.dx, f.dz, REAP.pounce.speed * REAP.pounce.lasts, c.r);
      else {
        ring(name, c.x, c.z, c.r, 22, f.act === 'coil');
        if (f.act === 'strike') ring(name, (c.x + f.x) / 2, (c.z + f.z) / 2, c.r, 22);
      }
    }
  for (const f of H.foes)
    if (f.kind === 'hunter' && f.state === 'up') {
      const c = rakes(f);
      if (f.dive) {
        if (f.dive > 2) ring('A hunter from below', f.x, f.z, BURROW.wide, BURROW.high, f.dive < 4);
      } else if (f.act === 'strike') ring('A hunter', c.x, c.z, c.r, 16);
      else if (f.act === 'coil') lane('A hunter', f.x, f.z, f.dx, f.dz, PACK.speed * PACK.lasts, c.r);
    }
  for (const f of H.foes)
    if (f.kind === 'gnaw' || f.kind === 'shade' || f.kind === 'ram') {
      const k = f.kind === 'ram' ? RAM : GNAW,
        name = f.kind === 'ram' ? 'A ram' : f.kind === 'shade' ? 'A crawler' : 'A gnaw';
      if (f.act === 'strike' && f.state === 'up') ring(name, f.x, f.z, k.r, k.high);
      else if (f.act === 'coil' && (f.dx || f.dz)) lane(name, f.x, f.z, f.dx, f.dz, f.kind === 'ram' ? 285 : 70, k.r);
    }
  if (!s) return out;
  if (s.act === 'play')
    s.keys.forEach(([tight, hits], i) => {
      if (!tight && hits < 1) return;
      const way = i < 3 ? 0 : 1,
        a = DANCE.way + (way * Math.PI) / 2,
        mid = Math.round(((w.x - s.harp[0]) * cos(a) - (w.z - s.harp[1]) * sin(a)) / DANCE.wide),
        along = (w.x - s.harp[0]) * sin(a) + (w.z - s.harp[1]) * cos(a);
      for (let n = mid - 7; n <= mid + 7; n++)
        if (((n % 3) + 3) % 3 === i % 3) {
          const c = n * DANCE.wide,
            p = (u: number, l: number): [number, number] => [
              s.harp[0] + u * cos(a) + (along + l) * sin(a),
              s.harp[1] - u * sin(a) + (along + l) * cos(a),
            ],
            h = DANCE.half;
          out.push({
            name: 'A strand it plays',
            by: 'feet',
            area: [p(c - h, -260), p(c + h, -260), p(c + h, 260), p(c - h, 260)],
            coming: hits < 1,
          });
        }
    });
  if (s.act === 'whirl' && s.pool) {
    const q = s.pool,
      b = s.beats;
    for (const d of q.rings(b))
      out.push({
        name: 'The ring',
        by: 'feet',
        circle: [q.x, q.z, d + POOL.half],
        hole: d - POOL.half,
        coming: up >= POOL.over,
      });
    // All of it burns but the eddies, and so it counts as soon as he stands in none of them.
    out.push({
      name: 'The burning floor',
      by: 'feet',
      circle: [w.x, w.z, LONG],
      coming: b < POOL.lit || up >= POOL.low || q.on(w.x, w.z, b) >= 0,
    });
    q.eddies.forEach((_, i) =>
      out.push({ name: 'Dark: safe', by: 'feet', circle: [...q.at(i, b), q.wide(i, b)], coming: true }),
    );
  }
  for (const y of s.young) {
    if (y.act === 'leap') ring('Its young', y.x, y.z, 11, YOUNG.high);
    else if (y.act === 'coil') lane('Its young', y.x, y.z, y.dx, y.dz, 75, 11);
  }
  for (const q of s.strands)
    if (q.kind === 'rip' && q.t < RIP.shows + RIP.hurts)
      lane('A strand of its web', q.x, q.z, sin(q.yaw), cos(q.yaw), q.long, RIP.r);
  if (s.act === 'lunge') ring('Its lunge', s.x, s.z, LUNGE.r, 1e9);
  else if (s.darting) ring('Its two blades', ...s.point, DART.r, 1e9);
  else if (s.act === 'dart') {
    const a = sin(s.yaw),
      b = cos(s.yaw);
    lane('Its two blades', s.x, s.z, a, b, DART.ahead + 160, DART.r);
  }
  for (const q of s.stabs) if (q.t < 0.1) ring('Its leg', q.x, q.z, STAB.r, STAB.high, q.t < 0);
  if (s.act === 'rise' && s.t < DIVE.hurts) ring('Its rising', s.x, s.z, DIVE.r, 1e9, s.t < 0);
  for (const h of s.holes) ring('What its leg left behind', h.x, h.z, HOLE.r, STAB.high, spike(h) < 1);
  return out;
}
/** All of the spider that his shots hurt right now, piece by piece. */
export const hull = (w: Swarm): Point[][] => (w.spider ? (w.spider.hull?.edges ?? []) : []);
/** What a shot meets of a creature, see RODS: rows of circles from its legs to its head. */
const body = (w: Swarm, f: Foe): [number, number, number][] => {
  const all = rods(f);
  if (!all) return [[f.x, f.z, KINDS[f.kind].r]];
  return all.flatMap(t =>
    [0, 0.33, 0.67, 1].map((u): [number, number, number] => [
      f.x + faces(f, w.x) * (t[0] + (t[3] - t[0]) * u),
      f.z - (t[1] + (t[4] - t[1]) * u) / sin(w.horde.slant),
      t[2] + (t[5] - t[2]) * u,
    ]),
  );
};
/** Circles his shots hurt right now. */
export const weak = (w: Swarm): [number, number, number][] => [
  ...w.horde.foes.filter(f => f.hp > 0 && Math.hypot(f.x - w.x, f.z - w.z) < 300).flatMap(f => body(w, f)),
  ...(w.spider?.young.map(y => [y.x, y.z, YOUNG.r + 1] as [number, number, number]) ?? []),
];

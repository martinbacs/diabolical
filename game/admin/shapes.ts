// What can hurt him, and what he can hurt, as shapes on the flat road. Read from the state of a run; it changes nothing.
// The rules test some attacks against his body and others against the point between his feet, so each shape says which one counts.
// tests/admin.test.ts plays both zones and fails when a hit lands where no shape with its name was.
import { Ride } from '../flight/Ride';
import type { Ascent } from '../colossus/ascent/Ascent';
import { Hold } from '../colossus/hold/Hold';
import { BLOW, RUN, SHAKE } from '../colossus/hold/rules';
import { COMB, NAIL, POUR, RIP, WAVE } from '../colossus/ascent/rules';
import { REAP, STAB } from '../colossus/ascent/Flank';
import { BAT } from '../colossus/ascent/Bats';
import { HALF, ROUND } from '../colossus/ascent/shape';
import { COUNT, Chosen } from '../chosen/Chosen';
import { touch } from '../chosen/Strung';
import { out as reached, spine } from '../chosen/Reach';
import { LEVELS, touches, type Level, type Target } from '../combat';
import { MATRON, flesh, heart, limbs, type Bolt, type Bone, type Foe } from '../enemies/Brood';
import { Run } from '../Run';
import { Unseen } from '../gaze/Unseen';
import { Swarm } from '../swarm/Swarm';
import * as Field from '../swarm/shapes';
import { SONG, fire, song } from '../gaze/Room';
import { CHOIR } from '../gaze/shape';
import * as Vigil from '../gaze/Vigil';
import * as Vow from '../gaze/Vow';
import { hurts as watched, looks } from '../gaze/eye';
import { bites } from '../gaze/Many';
import { Colossus } from '../colossus/Colossus';
import * as Zone from '../zone/level';
import * as Lungs from '../zone/lungs';
import * as Saint from '../bosses/SaintFight';
import * as Up from '../colossus/Climb';
import * as Crown from '../colossus/CrownFight';
import * as Down from '../colossus/Fall';
import { OVER } from '../colossus/throat';
import * as Heart from '../colossus/Heart';
import { isPest } from '../colossus/vermin/Vermin';
import { isBat } from '../colossus/vermin/Flock';
import { pests } from '../colossus/vermin/shapes';
import { HANGS } from '../colossus/shape';
export type Point = [number, number];
export interface Shape {
  name: string;
  /** 'body': must touch his box. 'feet': the point he stands on must be inside. */
  by: 'body' | 'feet';
  /** A circle, or the corners of an area. */
  circle?: [number, number, number];
  area?: Point[];
  /** Everything outside it. */
  outside?: boolean;
  /** A ring: inside this it is safe. */
  hole?: number;
  /** Not dangerous yet, but about to be here. */
  coming?: boolean;
}
const TALL = 220,
  box = (x0: number, x1: number, y0: number, y1: number): Point[] => [
    [x0, y0],
    [x1, y0],
    [x1, y1],
    [x0, y1],
  ];
const ball = (name: string, x: number, y: number, r: number, more: Partial<Shape> = {}): Shape => ({
  name,
  by: 'body',
  circle: [x, y, r],
  ...more,
});
const spot = (name: string, x: number, wide: number, y0: number, y1: number, coming = false): Shape => ({
  name,
  by: 'feet',
  area: box(x - wide, x + wide, y0, y1),
  coming,
});
/** A bone, as the circles along it. */
const bone = (name: string, [a, b, c, d, r]: Bone): Shape[] =>
  (a === c && b === d ? [0] : [0, 0.5, 1]).map(k => ball(name, a + (c - a) * k, b + (d - b) * k, r));
const brood = (foes: readonly Foe[], bolts: readonly Bolt[], level: Level = 'normal'): Shape[] => [
  ...foes.flatMap(f =>
    isPest(f.kind)
      ? pests(f, level, foes)
      : isBat(f.kind)
        ? [ball('Lava bat', f.x, f.y, 7)]
        : f.kind === 'husk'
          ? limbs(f, level).flatMap(b => bone('Husk', b))
          : f.kind === 'bearer'
            ? limbs(f, level).flatMap(b => bone('Bearer', b))
            : f.kind === 'matron'
              ? [
                  ...limbs(f, level).flatMap(b => bone('Matron', b)),
                  ...(f.mode === 'rear'
                    ? [
                        spot(
                          "The matron's hands",
                          f.x + f.dir * MATRON.reach,
                          MATRON.half,
                          -80,
                          f.y + MATRON.high,
                          f.t < MATRON.rear * LEVELS[level].warn - 0.05,
                        ),
                      ]
                    : []),
                ]
              : f.kind === 'throat'
                ? [ball('Throat', f.x, f.y + 11, 8)]
                : f.kind === 'cocoon'
                  ? [ball('Cocoon', f.x, f.y - 21, 9.5)]
                  : f.mode === 'swoop'
                    ? [ball('Flock', f.x, f.y, 5.5)]
                    : f.mode !== 'far'
                      ? [ball('Moth', f.x, f.y, 5.5)]
                      : f.depth < 0.45
                        ? [spot('Moth from the background', f.aim[0], 17, f.aim[1] - 38, f.aim[1] + 10, true)]
                        : [],
  ),
  ...bolts.map(b => ball(b.what ?? 'Throat spit', b.x, b.y, b.r)),
];

function road(r: Run): Shape[] {
  const out = brood(r.foes, r.bolts, r.level);
  for (const c of r.coals) out.push(spot('Falling coal', c.x, 14, -80, 20, true));
  for (const f of r.fires) out.push(spot('Fire on the floor', f.x, 11, -80, 7, f.t <= 0.1));
  for (const x of Zone.VENTS) {
    const c = r.vent(x);
    if (c > 1.2 && c < 2.35)
      out.push(
        spot(
          'Fire vent',
          x,
          Zone.FLARE.half,
          -80,
          Math.max(4, Zone.FLARE.hurts * Zone.flare(c) - 2),
          Zone.flare(c) < 0.05,
        ),
      );
  }
  Zone.LUNGS.forEach((l, i) => {
    const s = r.lungs[i],
      y = Lungs.top(l, r.time, s);
    const high = Lungs.scorch(s);
    if (high > 0) out.push(spot('Burning lung', l.x, Lungs.SCORCH.half, y - 8, y + Math.max(high - 4, 1), high <= 4));
    if (s.ash >= 0) out.push(spot('Burning ash', l.x, Lungs.ASH.half + 5, y - 8, y + Lungs.ASH.high * Lungs.ashes(s)));
    else if (s.cough >= 0) out.push(spot('Burning ash', l.x, Lungs.ASH.half + 5, y - 8, y + Lungs.ASH.high, true));
  });
  {
    const F = Zone.FURNACE,
      k = Zone.furnace(r.time);
    if (k > -0.7)
      out.push({
        name: 'The furnace',
        by: 'feet',
        area: box(F.a + 6, F.b - 6, -80, F.high * Math.max(k, 0.02)),
        coming: k <= 0,
      });
  }
  const s = r.slam;
  if (s) {
    const u = s.t - s.at;
    if (u > -0.27 && u < 0.2)
      out.push(
        spot(
          s.nth === undefined ? 'Hand from above' : 'Hand on the bridge',
          u < 0 ? s.x : s.hx,
          25,
          -80,
          (u < 0 ? 0 : s.hy) + 14,
          u < 0,
        ),
      );
  }
  return out;
}
function saint(f: Saint.Fight): Shape[] {
  const out: Shape[] = f.bolts.map(b => ball(b.ring ? 'Ring of fire' : 'Spit', b.x, b.y, b.r));
  for (const q of f.drops)
    out.push(ball('Burning rubble', q.x, Saint.fallen(q.t), Saint.RUBBLE.r, { coming: q.t <= 0 }));
  for (const c of f.coals) out.push(spot('Falling coal', c.x, 15, -80, 20, true));
  for (const q of f.fires) out.push(spot('Fire on the floor', q.x, 12, -80, 7, q.t <= 0.1));
  for (const w of f.waves)
    out.push(spot(w.fire ? 'Skull fire' : 'Floor wave', w.x, w.fire ? 13 : 10, -80, w.fire ? 14 : 10));
  for (const a of f.attacks) {
    const u = a.t - a.warn;
    if (a.kind === 'hand' && u > -0.27 && u < 0.2)
      out.push(spot('Hand slam', a.x, 25, -80, (u < 0 ? 0 : f.hands[a.side].y) + 14, u < 0));
    if (a.kind === 'toll') {
      const every = (a.every ?? 4) * Saint.BEAT,
        v = u - Math.min(a.n, a.times! - 1) * every,
        x = f.hands[a.side].x;
      if (v > -0.27 && v < 0.2) out.push(spot('Bell hand', x, 25, -80, (v < 0 ? 0 : f.hands[a.side].y) + 14, v < 0));
    }
    if (a.kind === 'sweep' && u > -0.4 && u < 1.2)
      for (const d of [-1, 1]) out.push(spot('Sweeping hands', f.hands[d].x, 22, -80, 24, u < 0));
    if (a.kind === 'tide') out.push(spot('Wall of ash', a.x, Saint.TIDE.half, -80, Saint.TIDE.high, u < 0));
    if (a.kind === 'offering' && a.n < a.times!) {
      const v = u - a.n * (a.every ?? 4) * Saint.BEAT;
      if (v > -1)
        for (const [p, q] of [
          [-240, a.x - Saint.OFFER.half],
          [a.x + Saint.OFFER.half, 240],
        ])
          out.push({
            name: 'His whole weight',
            by: 'feet',
            area: box(p, q, -80, TALL),
            coming: v < 0,
          });
    }
    if (a.kind === 'bite' && u > -Saint.SKULL.still && u < 0.12)
      out.push(spot('Falling skull', a.gap, Saint.SKULL.half + 5, -80, TALL, u < 0));
  }
  return out;
}
function climb(w: Colossus): Shape[] {
  const c = w.climb,
    out = brood(w.foes, w.bolts, w.level),
    s = c.slap;
  for (const f of Up.FIRES)
    if (Math.abs(f.a - w.hero.x) < 420) {
      const k = c.blaze(f);
      if (k > -0.99)
        out.push({
          name: 'Fire from the wound',
          by: 'feet',
          area: box(f.a + 6, f.b - 6, -70, Up.FIRE.high * Math.max(k, 0.1)),
          coming: k <= 0,
        });
    }
  if (s) {
    const u = s.t - s.warn;
    if (u > -Up.SWAT.lock && u < 0.12)
      for (const f of Up.FINGERTIPS) out.push(spot('Slapping hand', s.x + f, Up.WIDE + 4, -80, TALL, u < 0));
  }
  const p = c.wipe;
  if (p && p.t > p.warn * 0.4 && p.x > HANGS[0] - 420)
    out.push({
      name: 'Wiping hand',
      by: 'feet',
      area: box(p.x, p.x + Up.WIPE.wide, -80, Up.WIPE.low),
      coming: !p.landed,
    });
  if (c.rake !== null)
    out.push({
      name: 'Hand that chases',
      by: 'feet',
      area: box(c.rake - 260, c.rake + 9, -80, TALL),
    });
  return out;
}
function crown(w: Colossus): Shape[] {
  const f = w.fight!,
    out: Shape[] = [];
  for (const q of f.fingers) {
    const u = q.t - q.warn;
    if (q.on && u > -0.6 && u < Crown.STAB.hurts) out.push(spot('Finger', q.x, Crown.STAB.r + 5, -80, TALL, u < 0));
  }
  if (f.moat > 0.5) {
    const a = f.side * (Crown.EDGE - Crown.MOAT.wide),
      b = f.side * (Crown.EDGE + 9);
    out.push({
      name: 'Blood from its mouth',
      by: 'feet',
      area: box(Math.min(a, b), Math.max(a, b), -80, Crown.MOAT.high),
      coming: f.moat < 1,
    });
  }
  for (const s of f.spits) out.push(ball('Spat blood', s.x, s.y, Crown.SPIT.r - 1));
  for (const s of f.waves)
    out.push({
      name: 'What it brings up',
      by: 'feet',
      area: box(
        Math.min(s.x + s.dir * 5, s.x - s.dir * (Crown.WAVE.long + 5)),
        Math.max(s.x + s.dir * 5, s.x - s.dir * (Crown.WAVE.long + 5)),
        -8,
        Crown.WAVE.high,
      ),
    });
  for (const s of f.clots)
    out.push(
      ball('Blood from its eye', s.x, s.y, Crown.CLUTCH.r - 2),
      spot('Blood from its eye', s.to, Crown.CLUTCH.land + 5, -8, Crown.CLUTCH.low, true),
    );
  for (const b of f.burns)
    out.push(
      spot('Burning blood', b.x, Crown.CLUTCH.land * (1 - (0.5 * b.t) / Crown.CLUTCH.burn) + 5, -8, Crown.CLUTCH.low),
    );
  for (const a of f.attacks) {
    const u = a.t - a.warn,
      p = Crown.point(f, a),
      x = a.x - f.side * -5;
    if (a.kind === 'bite' && u > -Crown.BITE.lock && u < Crown.BITE.hurts)
      out.push({
        name: 'Its teeth',
        by: 'feet',
        area: box(f.side < 0 ? -240 : x, f.side < 0 ? x : 240, -80, TALL),
        coming: u < 0,
      });
    if (!p) continue;
    const r = Crown.CLAW.r + 5,
      S = Crown.SPEAR;
    if (a.kind === 'impale' && (!a.hit || u < (a.times - 1) * Crown.CLAW.again * Crown.BEAT + Crown.CLAW.hurts))
      out.push(spot('Its great claw', p[0], r, -80, TALL, p[1] > 1));
    if (a.kind === 'thrust' && u > -0.6 && u < Crown.THRUST.up + Crown.THRUST.hold)
      out.push(spot('Its claw from below', p[0], Crown.THRUST.r + 5, -80, u < 0 ? Crown.THRUST.top : p[1], u < 0));
    if (a.kind === 'spear' && u > -0.6 && u < S.go + S.hold)
      for (let d = 0; d <= S.long; d += S.r)
        out.push(ball('Its claw from the side', p[0] - a.dir * d, S.y, S.r, { coming: u < 0 }));
  }
  return out;
}
// The next thing across the throat, drawn where he is.
function fall(f: Down.Fall): Shape[] {
  const now = Down.travel(f.t),
    g = f.gates.find(q => q.at > now);
  if (!g || g.at - now > 1500) return [];
  const coming = g.at - now > 60,
    name = Down.WHAT[g.kind],
    c = Math.cos(g.angle),
    s = Math.sin(g.angle),
    L = 260,
    turn = ([x, y]: Point): Point => [x * c - y * s, x * s + y * c],
    area = (a: Point[]): Shape => ({
      name,
      by: 'feet',
      area: a.map(turn),
      coming,
    });
  if (g.kind === 'flap')
    return [
      area([
        [-L, OVER - 7],
        [L, OVER - 7],
        [L, -L],
        [-L, -L],
      ]),
    ];
  if (g.kind === 'gulp') {
    const edge: Point[] = [];
    for (let i = 0; i < 24; i++) {
      const a = (i / 12) * Math.PI,
        e = (r: number): Point => [78 + r * Math.cos(a), r * Math.sin(a)];
      let r = 20;
      while (r < 110 && !Down.solid({ ...g, angle: 0 }, ...e(r))) r += 2;
      edge.push(e(r));
    }
    return [{ ...area(edge), outside: true }];
  }
  // A rib: a bar that ends in a splinter.
  const bone = (tip: number): Point[] => {
    const w = Down.WIDE.rib,
      d = (w - 9) / 0.28;
    return [
      [-w, -L],
      [w, -L],
      [w, tip - d],
      [9, tip],
      [-9, tip],
      [-w, tip - d],
    ];
  };
  if (g.kind === 'rib') return [area(bone(Down.WIDE.tip))];
  if (g.kind === 'spokes')
    return Array.from({ length: g.n! }, (_, i) => {
      const a = (i / g.n!) * 2 * Math.PI;
      return area(
        bone(Down.WIDE.spoke).map(([x, y]): Point => [
          x * Math.cos(a) - y * Math.sin(a),
          x * Math.sin(a) + y * Math.cos(a),
        ]),
      );
    });
  if (g.kind === 'clots')
    return g
      .parts!.filter(p => p.hp > 0)
      .map(p => {
        const [x, y] = turn([p.x, p.y]);
        return { name, by: 'feet', circle: [x, y, Down.CLOT], coming } as Shape;
      });
  if (g.kind === 'caul') return Down.solid(g, 0, 0) ? [area(box(-L, L, -L, L))] : [];
  return g.parts!.filter(p => p.hp > 0).map(p => area(box(p.x - Down.FANG / 2 + 3, p.x + Down.FANG / 2 - 3, -L, L)));
}
/** The last fight: everything on the ground he stands on. */
function chest(f: Heart.Fight, at: number): Shape[] {
  if (f.won || f.change !== null) return [];
  const out: Shape[] = [],
    home = (x: number) => at + Heart.way(x, at);
  for (const q of f.waves) out.push(spot('Wave of blood', home(q.x), Heart.WAVE.r + 5, -8, Heart.WAVE.high));
  for (const s of f.spears) {
    const u = s.t - s.warn;
    if (u > -Heart.SPEAR.lock && u < 0.14) out.push(spot('Its claws', home(s.x), Heart.SPEAR.r + 5, -8, TALL, u < 0));
  }
  for (const s of f.souls) {
    const [x, y] = Heart.ground(s.X, s.Y);
    out.push(ball('Screaming dead', home(x), y, Heart.SOULS.r - 2));
  }
  for (const s of f.flames) {
    const [x, y] = Heart.ground(s.X, s.Y);
    out.push(ball('Flaming blood', home(x), y, Heart.FOUNT.r - 1));
  }
  for (const q of f.drops) out.push(ball('Spat blood', home(q.x), q.y, Heart.SPIT.r - 1));
  for (const v of f.vessels)
    if (v.plant !== null && v.plant < 0.9)
      out.push({
        name: 'Its vein',
        by: 'feet',
        area: box(home(v.x) - Heart.ROUSE.r - 5, home(v.x) + Heart.ROUSE.r + 5, -8, Heart.ROUSE.high),
        coming: v.plant > 0.05,
      });
  for (const a of f.attacks) {
    const u = a.t - a.warn;
    if (a.kind === 'jet' && u < a.long) out.push(spot('Its artery', home(a.x), Heart.JET.r + 5, -8, TALL, u < 0));
    if (a.kind === 'wave' && u < 0.14) out.push(spot('Its fist', home(a.x), Heart.WAVE.hand + 5, -8, TALL, u < 0));
    if (a.kind === 'bite' && u > -Heart.BITE.lock && u < Heart.BITE.stuck)
      out.push(spot('Its jaws', home(a.x), Heart.BITE.r + 5, -8, Heart.BITE.high, u < -0.05));
    if (a.kind === 'clench') {
      const c = Heart.clench(a);
      if (c)
        for (let i = -5; i <= 5; i++) {
          const p = Math.floor(at / Heart.PLATE) + i;
          if (((p % 2) + 2) % 2 === c.odd)
            out.push({
              name: 'Stabbing ribs',
              by: 'feet',
              area: box(p * Heart.PLATE, (p + 1) * Heart.PLATE, -8, Heart.CLENCH.high),
              coming: !c.hurts,
            });
        }
    }
  }
  return out;
}
function unseen(w: Unseen): Shape[] {
  const r = w.room,
    out: Shape[] = [];
  if (r.watcher && !r.watcher.won)
    for (const [x, y, d] of looks(r.watcher)) out.push(ball('Its burning look', x, y, d));
  if (r.watcher && !r.watcher.won)
    for (const q of watched(r.watcher))
      out.push({
        name: q.name,
        by: 'feet',
        area: box(q.x0, q.x1, -80, q.y1),
        coming: q.coming,
      });
  if (r.choir.over) return out;
  for (const v of r.vigils)
    if (!v.dead) {
      const [x, y] = Vigil.weight(Vigil.pose(v));
      out.push(
        ball('The Vigil', x, y, Vigil.SIZE, {
          coming: v.run <= 0.3 || v.come < 1,
        }),
      );
    }
  if (r.vow) for (const [x, y, d] of Vow.hurts(Vow.pose(r.vow, w.level))) out.push(ball('The Vow', x, y, d));
  for (const [x, y, d] of bites(r.many, w.level)) out.push(ball('The Many', x, y, d));
  for (const [x, y, d, coming] of r.edges()) out.push(ball('The Undecided', x, y, d, { coming }));
  if (r.choir.on) {
    const c = r.choir,
      burn = song(c, LEVELS[w.level].warn).burn;
    if (burn > 0) {
      let from: number | null = null;
      for (let x = CHOIR.x - 260; x <= CHOIR.x + 260; x += 2) {
        const on = fire(c, x) > SONG.deep;
        if (on && from === null) from = x;
        if (!on && from !== null) {
          out.push({
            name: 'The Choir',
            by: 'feet',
            area: box(from, x, -80, 46),
            coming: burn <= 0.9,
          });
          from = null;
        }
      }
    }
  }
  return out;
}
function picked(w: Chosen): Shape[] {
  if (w.scene !== 'play') return [];
  const c = w.counter,
    H = COUNT.half,
    V = COUNT.tall;
  return [
    ...w.strung.flatMap(s =>
      touch(s).map(([x, y, r]) => ball(s.mode === 'fling' ? 'A thrown puppet' : 'A strung one', x, y, r)),
    ),
    ...w.reaches
      .filter(r => reached(r) >= 0.35)
      .flatMap(r =>
        spine(r, w.time)
          .slice(1)
          .map(([x, y]) => ball('The arm in the pipe', x, y, 5)),
      ),
    ...w.nails.map(n => ball('A nail', n.x, n.y, 2.6)),
    ...(c.mode === 'fall' || c.mode === 'shake'
      ? [
          {
            name: 'The number comes down',
            by: 'body' as const,
            area: box(c.x - H, c.x + H, c.y - V, c.y + V),
            coming: c.mode === 'shake',
          },
        ]
      : []),
  ];
}
/** The nails where they strike, and the fire that runs out of its wounds. */
function climbing(w: Ascent): Shape[] {
  if (w.scene !== 'climb') return [];
  const r = w.rules;
  const f = w.flank;
  if (f) {
    const means = f.mode === 'rear' || (f.mode === 'stuck' && f.t < STAB.hurts) || f.mode === 'reap';
    return [
      ...(means
        ? [
            ball('The claw', w.hero.on ? w.hero.x : -ROUND - 17, f.y, f.mode === 'reap' ? REAP.r : STAB.r, {
              coming: f.mode === 'rear',
            }),
          ]
        : []),
      ...f.spits.map(s => ball('Spat fire', s.x - ROUND, s.y, BAT.r)),
    ];
  }
  return [
    ...r.nails.flatMap(n => {
      const u = n.t - n.warn;
      return n.t > 0 && u < NAIL.hurts
        ? [ball('Nail', n.x, n.y, n.r, { coming: u < 0 })]
        : n.rip && n.torn < 2 * RIP.edge && u > 0
          ? [ball('Claw torn across', n.x, n.y, RIP.r, { coming: !n.torn })]
          : n.drag >= 0 && n.drag < COMB.far && u > 0
            ? [ball('Claws dragged down', n.x, n.y, COMB.r, { coming: u < COMB.after })]
            : [];
    }),
    ...r.waves
      .filter(v => v.t > 0 && !v.spent)
      .map(v => ({
        name: 'The arm shook him off',
        by: 'body' as const,
        area: box(-HALF, HALF, v.y - WAVE.r, v.y + WAVE.r),
        coming: w.hero.on !== 'wall',
      })),
    ...r.wounds.flatMap(o => {
      const p = r.pour(o);
      return p
        ? [
            {
              name: 'Fire from a wound',
              by: 'body' as const,
              area: box(o.x - POUR.r, o.x + POUR.r, p[0], p[1] - 8),
            },
          ]
        : [];
    }),
  ];
}
/** The nails of both hands, and the blood that runs down the halo. */
function holding(w: Hold): Shape[] {
  if (w.scene !== 'fight') return [];
  const r = w.rules;
  return [
    ...r.left
      .filter(f => f.t > SHAKE && f.t - f.warn < BLOW.hurts)
      .map(f =>
        ball('A finger of the hand', f.tx, f.ty, BLOW.r, {
          coming: f.t < f.warn,
        }),
      ),
    ...r.nails
      .filter(n => n.t > 0 && n.t - n.warn < BLOW.hurts)
      .map(n => ball('The other hand', n.x, n.y, BLOW.r, { coming: n.t < n.warn })),
    ...r.runs
      .filter(q => q.t >= 0)
      .map(q => {
        const tail = q.x - q.dir * RUN.long,
          y = r.top(q.x);
        return {
          name: 'Blood that runs down the halo',
          by: 'body' as const,
          area: box(Math.min(q.x, tail), Math.max(q.x, tail), y - 6, y + RUN.high * r.heat(q)),
        };
      }),
  ];
}
export type World = Run | Colossus | Unseen | Swarm | Ride | Chosen | Hold;
export function dangers(w: World): Shape[] {
  if (w instanceof Hold) return holding(w);
  if (w instanceof Chosen) return picked(w);
  if (w instanceof Ride) return [];
  if (w instanceof Swarm) return Field.dangers(w);
  if (w instanceof Unseen) return unseen(w);
  if (w instanceof Run) return w.fight ? (w.fight.won ? [] : saint(w.fight)) : w.scene === 'road' ? road(w) : [];
  if (w.ascent) return climbing(w.ascent);
  return w.scene === 'climb'
    ? climb(w)
    : w.scene === 'crown' && !w.fight!.won
      ? crown(w)
      : w.scene === 'fall'
        ? fall(w.fall!)
        : w.scene === 'chest'
          ? chest(w.heart!, w.hero.x)
          : [];
}
/** Circles his shots hurt right now. */
/** Areas his shots hurt right now. */
export const open = (w: World): Point[][] => (w instanceof Swarm ? Field.hull(w) : []);
export function weak(w: World): [number, number, number][] {
  if (w instanceof Hold || w instanceof Chosen) return w.soft();
  if (w instanceof Colossus && w.ascent) return w.ascent.soft();
  if (w instanceof Ride) return [];
  if (w instanceof Swarm) return Field.weak(w);
  if (w instanceof Unseen) return w.room.soft();
  const foes = w.foes.flatMap(f => {
    const o = heart(f),
      b = flesh(f);
    return o?.[3]
      ? [[o[0], o[1], o[2]] as [number, number, number], ...(b ? bone('', b).map(q => q.circle!) : [])]
      : [];
  });
  return w instanceof Run
    ? w.fight
      ? Saint.targets(w.fight).map(([x, y, r]) => [x, y, r])
      : foes
    : w.scene === 'crown'
      ? Crown.targets(w.fight!).map(([x, y, r]) => [x, y, r])
      : w.scene === 'climb'
        ? foes
        : w.scene === 'chest'
          ? Heart.targets(w.heart!).map(([X, Y, r]) => {
              const [x, y] = Heart.ground(X, Y);
              return [w.hero.x + Heart.way(x, w.hero.x), y, r];
            })
          : [];
}
/** Would this shape hit him? slack widens it, for things that moved since. */
export function hits(s: Shape, h: Pick<Target, 'x' | 'y' | 'box'>, slack = 0): boolean {
  if (s.circle) {
    const [x, y, r] = s.circle,
      d = s.by === 'body' ? 0 : Math.hypot(h.x - x, h.y - y);
    if (s.hole && d < s.hole - slack) return false;
    return s.outside ? d > r - slack : s.by === 'body' ? touches(h as Target, x, y, r + slack) : d < r + slack;
  }
  const a = s.area!,
    inside = (by: number) =>
      a.every(([x, y], i) => {
        const [X, Y] = a[(i + 1) % a.length],
          l = Math.hypot(X - x, Y - y),
          side = ((X - x) * (h.y - y) - (Y - y) * (h.x - x)) / l,
          m = a[(i + 2) % a.length],
          in_ = Math.sign((X - x) * (m[1] - y) - (Y - y) * (m[0] - x));
        return side * in_ > -by;
      });
  return s.outside ? !inside(-slack) : inside(slack);
}

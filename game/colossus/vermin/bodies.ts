// The bodies of the giant's vermin, and how they behave when they are not striking: they climb out of the skin, notice him, follow him with their heads, wince, open their jaws when he bleeds, and die like something that was alive.
// Reads their rules, never changes them. What hurts is drawn from the same numbers the rules use.
import type { Mesh } from '../../../engine/renderer/Deep';
import type { Foe } from '../../enemies/Brood';
import type { Spot, V3 } from '../space';
import { LEVELS, clamp, ease, type Level } from '../../combat';
import { CANTOR, GLUTTON, TWIN, turned } from './Stars';
import type { Limbs } from '../../player/Limbs';
import { Spurt, chunk, settle, type Chunk } from '../../Remains';
import { BLISTER, BONES, LASH, MOLAR, STY, TICK, spikes, whip, isPest, type Pest } from './Vermin';
const { sin, cos, PI, max, min, abs, atan2, hypot, sign } = Math,
  mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** A place with its own directions: forward, up, and the side that is towards the camera when it faces right. */
interface Frame {
  p: V3;
  x: V3;
  y: V3;
  z: V3;
}
const go = (f: Frame, [a, b, c]: V3): V3 => [0, 1, 2].map(i => f.p[i] + f.x[i] * a + f.y[i] * b + f.z[i] * c) as V3,
  sum = (u: V3, a: number, v: V3, b: number): V3 => [u[0] * a + v[0] * b, u[1] * a + v[1] * b, u[2] * a + v[2] * b];
/** a: turned up in the picture; b: towards the camera; c: leaning over its own nose. */
function at(f: Frame, o: V3, a = 0, b = 0, c = 0): Frame {
  let x = sum(f.x, cos(a), f.y, sin(a)),
    y = sum(f.y, cos(a), f.x, -sin(a)),
    z = f.z;
  [x, z] = [sum(x, cos(b), z, sin(b)), sum(z, cos(b), x, -sin(b))];
  [y, z] = [sum(y, cos(c), z, sin(c)), sum(z, cos(c), y, -sin(c))];
  return { p: go(f, o), x, y, z };
}
interface Life {
  f: Foe;
  age: number;
  /** Smells his blood: 1.3 seconds from the moment he is hit. */
  thirst: number;
}
/** How large each is drawn. Their bones are carved for a body as tall as he is. */
export const SIZE: Record<Pest, number> = {
  tick: 0.8,
  sty: 0.84,
  lash: 0.92,
  molar: 0.8,
  blister: 0.8,
  cantor: 0.78,
  twin: 0.8,
  glutton: 0.82,
};
type Horn = [mesh: 'p-horn' | 'p-curl', x: number, y: number, z: number, back: number, out: number, size: number];
/** Which piece of the body a mesh belongs to when it comes apart: the head with its jaw and horns, each arm or leg as a whole, the rest. */
type Part = string;
class Rig {
  out: Mesh[] = [];
  /** The same length as out. */
  of: Part[] = [];
  part: Part = 'body';
  private limbs = 0;
  heat = 1;
  /** Only what hurts burns. */
  glow = 0;
  put(mesh: string, f: Frame, k: V3 | number = 1, heat = this.heat) {
    const [a, b, c] = typeof k === 'number' ? [k, k, k] : k;
    this.of.push(mesh === 'p-wing' ? `wing${this.limbs++}` : (WHOLE[mesh] ?? this.part));
    this.out.push({
      mesh,
      model: [
        f.x[0] * a,
        f.x[1] * a,
        f.x[2] * a,
        0,
        f.y[0] * b,
        f.y[1] * b,
        f.y[2] * b,
        0,
        f.z[0] * c,
        f.z[1] * c,
        f.z[2] * c,
        0,
        ...f.p,
        1,
      ],
      heat: [heat, heat, heat, heat],
      tile: 46,
      own: 1,
      glow: this.glow,
    });
  }
  /** A bone from one point of a frame to another. long: how long its mesh is. */
  link(mesh: string, f: Frame, a: V3, b: V3, long = 10, thick = 1) {
    const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
      l = hypot(...d) || 1,
      flat = hypot(d[0], d[1]) || 1e-3,
      y: V3 = [-d[0] / l, -d[1] / l, -d[2] / l],
      x: V3 = [-d[1] / flat, d[0] / flat, 0],
      z: V3 = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]],
      w = (v: V3): V3 => [0, 1, 2].map(i => f.x[i] * v[0] + f.y[i] * v[1] + f.z[i] * v[2]) as V3;
    this.put(mesh, { p: go(f, a), x: w(x), y: w(y), z: w(z) }, [thick, l / long, thick]);
  }
  /** An arm or a leg: knee is how far the joint in the middle is pushed out, and where to. */
  limb(f: Frame, a: V3, b: V3, knee: V3, thick = 1, hand = 0) {
    this.part = `limb${this.limbs++}`;
    const m: V3 = [(a[0] + b[0]) / 2 + knee[0], (a[1] + b[1]) / 2 + knee[1], (a[2] + b[2]) / 2 + knee[2]];
    this.link('p-bone', f, a, m, 10, thick * 1.4);
    this.link('p-bone', f, m, b, 10, thick * 1.15);
    if (hand) {
      const d = hypot(b[0] - m[0], b[1] - m[1], b[2] - m[2]) || 1,
        k = (10 * hand) / d;
      this.link(
        'p-hand',
        f,
        b,
        [b[0] + (b[0] - m[0]) * k, b[1] + (b[1] - m[1]) * k, b[2] + (b[2] - m[2]) * k],
        10,
        hand,
      );
    }
    this.part = 'body';
  }
  /** A hind leg with one joint more than ours: knee forward, heel up. */
  shank(f: Frame, a: V3, b: V3, thick = 1) {
    this.part = `limb${this.limbs++}`;
    const h = a[1] - b[1],
      k: V3 = [mix(a[0], b[0], 0.35) + 4.5, a[1] - h * 0.36, mix(a[2], b[2], 0.5) + sign(b[2]) * 1.2],
      q: V3 = [b[0] - 4.2, b[1] + h * 0.34 + 0.8, b[2]];
    this.link('p-bone', f, a, k, 10, thick * 1.5);
    this.link('p-bone', f, k, q, 10, thick * 1.2);
    this.link('p-hand', f, q, [b[0] + 0.6, b[1], b[2]], 10, thick * 0.8);
    this.part = 'body';
  }
  /** A tail of bone, or anything else that swings: from a, n links of length l, each turned further. */
  tail(f: Frame, a: V3, n: number, l: number, from: number, bend: (i: number) => number, thick = 0.5) {
    let p = a,
      u = from;
    this.part = 'tail';
    for (let i = 0; i < n; i++) {
      u += bend(i);
      const q: V3 = [p[0] + cos(u) * l, p[1] + sin(u) * l, p[2]];
      this.link('p-vert', f, q, p, 10, thick * (1 - (0.6 * i) / n));
      p = q;
    }
    this.part = 'body';
  }
  /** Skull or snout, with its jaw, horns and eyes. open: how far the jaw hangs, 0 to 1. lid: 0 shut, 1 open. */
  head(f: Frame, kind: 'p-skull' | 'p-snout', k: number, open: number, horns: Horn[], lid: number, eye = 1.6) {
    const g: Frame = {
        p: f.p,
        x: f.x.map(v => v * k) as V3,
        y: f.y.map(v => v * k) as V3,
        z: f.z.map(v => v * k) as V3,
      },
      long = kind === 'p-snout';
    this.part = 'head';
    this.put(kind, g);
    this.put(
      'p-jaw',
      at(g, long ? [0.6, 0.4, 0] : [-0.2, 1.6, 0], -0.08 - 0.85 * open - (long ? 0.3 : 0)),
      long ? [1.75, 1.2, 0.85] : 1,
    );
    for (const [mesh, x, y, z, back, out, size] of horns)
      for (const e of [-1, 1])
        this.put(mesh, at(g, [x, y, e * z], back, 0, e * out), [size, size, mesh === 'p-curl' ? size * e : size]);
    this.eyes(g, long ? 4.1 : 5.2, long ? 5.1 : 5.6, long ? 2.9 : 2.1, lid, 0.5, 0.95, eye * this.heat);
    this.part = 'body';
  }
  /** Two burning eyes. open 0..1, cross: brows down. */
  eyes(f: Frame, x: number, y: number, z: number, open: number, cross: number, size = 1, heat = 1.5) {
    for (const s of [-1, 1])
      this.put('p-eye', at(f, [x, y, s * z], 0, s * 0.25, -s * cross), [size, size * max(0.12, open), size], heat);
  }
}
/** What is a piece of its own wherever it sits. 'none': what strikes, which goes out with it. */
const WHOLE: Record<string, Part> = {
    'p-monstrance': 'eye',
    'p-gulp-up': 'head',
    'p-spike': 'none',
  },
  /** How each is thrown: away from him, up, and how fast it turns. */
  THROWN: Record<string, V3> = {
    head: [84, 130, 5.5],
    body: [16, 40, 2.2],
    tail: [-30, 70, 3],
    lash: [44, 60, -2.6],
    eye: [60, 110, 5],
    shell: [34, 95, 2.4],
    wing: [30, 70, 1.5],
  },
  /** The road is flat for what falls on it. What hangs beside it falls past. */
  ROAD = () => 0;
/** The two ends of a mesh in the world, to know how large a piece is. */
const ends = ({ mesh, model: m }: Mesh): V3[] => {
  const l = mesh === 'p-bone' || mesh === 'p-hand' ? -10 : mesh === 'p-vert' ? 10 : mesh === 'p-ribs' ? 16 : 0,
    p: V3 = [m[12], m[13], m[14]];
  return l ? [p, [p[0] + m[4] * l, p[1] + m[5] * l, p[2] + m[6] * l]] : [p];
};
/** One heavy piece of a body, in the place where it came off. */
interface Piece {
  c: Chunk;
  meshes: Mesh[];
  mid: V3;
  was: Spot;
  /** How far towards the camera. */
  deep: number;
}
/** Knows since when each has been there, and what it feels. */
export class Keeper {
  private lives = new Map<number, Life>();
  /** Slain, and still whole: the next picture knows how it stood. */
  private slain: Life[] = [];
  private pieces: Piece[] = [];
  private blood = new Spurt();
  private struck = 0;
  /** hurt: 1 at the moment he is hit, falling. */
  step(foes: readonly Foe[], dt: number, hurt: number) {
    const hit = hurt > 0.9 && this.struck <= 0.9;
    this.struck = hurt;
    for (const f of foes) {
      if (!isPest(f.kind)) continue;
      const l = this.lives.get(f.id);
      if (l) {
        l.age += dt;
        l.thirst = hit ? 1.3 : max(0, l.thirst - dt);
      } else this.lives.set(f.id, { f, age: 0, thirst: 0 });
    }
    for (const [id, l] of this.lives)
      if (l.f.gone || !foes.includes(l.f)) {
        if (l.f.slain) this.slain.push(l);
        this.lives.delete(id);
      }
    this.pieces = settle(this.pieces, dt, ROAD);
    this.blood.step(dt, ROAD);
  }
  clear() {
    this.lives.clear();
    this.slain = [];
    this.pieces = [];
    this.blood.clear();
  }
  /** Comes apart at its joints, in the pose it died in. */
  private part(l: Life, spot: (x: number) => Spot, him: [number, number], t: number, level: Level) {
    const r = new Rig(),
      f = { ...l.f, pain: 0 },
      q = spot(f.x),
      by = new Map<Part, Mesh[]>(),
      away = sign(f.x - him[0]) || -f.dir,
      big = f.kind === 'glutton' || f.kind === 'molar';
    this.body(r, { ...l, f, age: max(l.age, 1), thirst: 0 }, spot, him, t, level);
    r.out.forEach((m, i) => {
      const k = r.of[i];
      if (k !== 'none') by.set(k, [...(by.get(k) ?? []), m]);
    });
    /* Two arms or legs fly for themselves. The others stay on its ribs: a few large pieces, not a rain of bones. */
    const limbs = [...by.keys()].filter(k => k.startsWith('limb')),
      body = by.get('body') ?? [];
    limbs.slice(2).forEach(k => {
      body.push(...by.get(k)!);
      by.delete(k);
    });
    if (body.length) by.set('body', body);
    let i = 0;
    for (const [k, meshes] of by) {
      const at: V3[] = meshes.flatMap(ends),
        mid = [0, 1, 2].map(j => at.reduce((n, p) => n + p[j], 0) / at.length) as V3,
        flat = (p: V3): [number, number] => [
          (p[0] - q.p[0]) * q.t[0] + (p[1] - q.p[1]) * q.t[1] + (p[2] - q.p[2]) * q.t[2],
          (p[0] - q.p[0]) * q.u[0] + (p[1] - q.p[1]) * q.u[1] + (p[2] - q.p[2]) * q.u[2],
        ],
        m = flat(mid),
        n = at.map(p => flat(p)).map(([x, y]) => [x - m[0], y - m[1]]),
        /* Which way it is longest. */ tilt =
          atan2(
            n.reduce((s, [x, y]) => s + 2 * x * y, 0),
            n.reduce((s, [x, y]) => s + x * x - y * y, 0),
          ) / 2,
        reach = (a: number) => max(...n.map(([x, y]) => abs(x * cos(a) + y * sin(a)))),
        some = (j: number) => ((f.id * 0.618 + i * 0.37 + j * 0.21) % 1) - 0.5,
        [vx, vy, spin] =
          THROWN[k.startsWith('wing') ? 'wing' : k] ??
          (k.startsWith('limb') ? [i % 2 ? 74 : -22, 120, i % 2 ? 9 : -8] : THROWN.body);
      this.pieces.push({
        meshes,
        mid,
        was: q,
        deep: (mid[0] - q.p[0]) * q.n[0] + (mid[1] - q.p[1]) * q.n[1] + (mid[2] - q.p[2]) * q.n[2],
        c: chunk({
          x: f.x + m[0],
          y: m[1],
          tilt,
          long: k === 'head' ? 6 : min(22, reach(tilt)),
          thick: k === 'head' ? 4 : k.startsWith('limb') ? 1.6 : min(big ? 9 : 6, 1.5 + reach(tilt + PI / 2)),
          late: k === 'body' ? 0.1 : 0,
          light: k.startsWith('wing') ? 1 : 0,
          vx: away * vx * (1 + some(1) * 0.5) + clamp(f.vx, -90, 90) * 0.35,
          vy: vy * (1 + some(2) * 0.4) * (f.y > 60 ? 0.4 : 1),
          spin: -away * spin * (1 + some(3) * 0.5),
        }),
      });
      i++;
    }
    this.blood.add(
      f.x,
      f.y + (f.y > 60 ? 4 : 22),
      PI / 2 - away * 0.8,
      big ? 3 : 2,
      big ? 210 : 165,
      big ? 2.3 : 1.7,
      f.id,
    );
  }
  /** The blood of the slain: dark, and gone when it reaches the ground. What burns here hurts, so this must not. */
  bleed(F: Limbs) {
    this.blood.draw(F);
  }
  private remains(spot: (x: number) => Spot): Mesh[] {
    const out: Mesh[] = [];
    for (const { c, meshes, mid, was, deep } of this.pieces) {
      const q = spot(c.x),
        y = c.y - c.sunk,
        to = [0, 1, 2].map(i => q.p[i] + q.u[i] * y + q.n[i] * deep),
        a = cos(c.a),
        b = sin(c.a),
        /* turned in the plane of the road */ turn = (v: ArrayLike<number>): V3 => {
          const s = v[0] * was.t[0] + v[1] * was.t[1] + v[2] * was.t[2],
            w = v[0] * was.u[0] + v[1] * was.u[1] + v[2] * was.u[2],
            n = v[0] * was.n[0] + v[1] * was.n[1] + v[2] * was.n[2],
            S = s * a - w * b,
            W = s * b + w * a;
          return [0, 1, 2].map(i => q.t[i] * S + q.u[i] * W + q.n[i] * n) as V3;
        },
        out1 = max(0, 1 - c.t * 5),
        /* Cold and grey like the ground before it lies there: what still is pale is alive. */ cold = ease(
          (c.t - 0.1) / 0.5,
        );
      for (const m of meshes) {
        const M = m.model,
          x = turn([M[0], M[1], M[2]]),
          u = turn([M[4], M[5], M[6]]),
          z = turn([M[8], M[9], M[10]]),
          p = turn([M[12] - mid[0], M[13] - mid[1], M[14] - mid[2]]),
          h = (m.heat?.[0] ?? 0) * out1;
        out.push({
          ...m,
          model: [...x, 0, ...u, 0, ...z, 0, p[0] + to[0], p[1] + to[1], p[2] + to[2], 1],
          heat: [h, h, h, h],
          glow: 0,
          own: 1 - 0.55 * cold,
          dim: 1 - 0.5 * cold,
          quick: undefined,
        });
      }
    }
    return out;
  }
  /** spot: the place on the giant under a point of the road. him: where he is, on the flat road. */
  draw(spot: (x: number) => Spot, him: [number, number], t: number, level: Level): Mesh[] {
    const r = new Rig();
    for (const l of this.slain) this.part(l, spot, him, t, level);
    this.slain = [];
    for (const l of this.lives.values()) this.body(r, l, spot, him, t, level);
    return [...r.out, ...this.remains(spot)];
  }
  private body(r: Rig, l: Life, spot: (x: number) => Spot, him: [number, number], t: number, level: Level) {
    const f = l.f,
      q = spot(f.x),
      d = f.dir,
      S = SIZE[f.kind as Pest],
      neg = (v: V3): V3 => (d < 0 ? [-v[0], -v[1], -v[2]] : v),
      big = (v: V3): V3 => [v[0] * S, v[1] * S, v[2] * S];
    let root: Frame = { p: q.p, x: neg(q.t), y: q.u, z: neg(q.n) };
    root = at(root, [f.pain * sin(t * 70) * 1.2, f.y, 0]);
    if (f.kind !== 'blister' && f.kind !== 'cantor') {
      const e = ease(l.age / 0.5);
      if (e < 1) root = at(root, [0, -34 * (1 - e), 0], 0.5 * (1 - e));
    }
    BODY[f.kind as Pest](
      r,
      { p: root.p, x: big(root.x), y: big(root.y), z: big(root.z) },
      f,
      l,
      (d * (him[0] - f.x)) / S,
      (him[1] + 24 - f.y) / S,
      t + f.id * 1.7,
      level,
      d,
      root,
    );
  }
}
/** o: its own place, in the measure its bones are carved in. hx, hy: him, seen from there. d: 1 when its near side is +z. flat: the same place in the measure of the road, for what the rules count in. */
type Body = (
  r: Rig,
  o: Frame,
  f: Foe,
  l: Life,
  hx: number,
  hy: number,
  t: number,
  level: Level,
  d: number,
  flat: Frame,
) => void;
/** How it turns its head to him, never further than a neck allows. */
const nod = (hx: number, hy: number, y: number) => clamp(atan2(hy - y, max(12, hx)), -0.75, 0.75);
/** Slits: they shut in pain, and are wide when it has just seen him. */
const lids = (f: Foe, l: Life, usual = 0.9) => (f.pain > 0.4 ? 0.2 : usual + 0.5 * (1 - ease((l.age - 0.4) / 0.5)));
/** Hunger: his blood makes the jaws drop and shiver. */
const crave = (l: Life, t: number) => min(1, l.thirst * 2) * (0.8 + 0.2 * sin(t * 37));
const BODY: Record<Pest, Body> = {
  tick(r, o, f, l, hx, hy, t, level, d, flat) {
    // The hound: long skull low over the ground, a comb of bone along its back.
    const L = LEVELS[level],
      ph = f.from[0] * 0.15,
      want = crave(l, t),
      s = spikes(f),
      horns: Horn[] = [['p-horn', -1.6, 7, 2.6, 0.95, 0.3, 0.85]];
    if (f.mode === 'crawl' || f.mode === 'dive') {
      const run = min(1, abs(f.vx) / 60),
        k = f.mode === 'dive' ? clamp(f.t / TICK.dive, 0, 1) : -1,
        sit = k < 0 ? ease((f.t - 0.25) / 0.45) * ease(1 - f.cool * 3) * (abs(hx) < TICK.near ? 1 : 0) : 0,
        y = (k < 0 ? 13 + 1.4 * sin(ph * 2) * run : 13) - 4 * sit,
        q = at(
          o,
          [0, 0, 0],
          k < 0 ? 0.05 * sin(ph * 2 + 1) * run - 0.16 * sit : 0.85 - (f.n ? 1.5 : 2.5) * k,
          0.22 * d,
        ),
        b = at(q, [-10, y + 1.5 * sit, 0], -PI / 2 + 0.1);
      r.put('p-ribs', b, [1.05, 1, 0.95]);
      r.head(
        at(
          q,
          [6.5, y + 2 + sin(ph * 2 + 0.8) * run, 0],
          k < 0 ? -0.2 + 0.5 * nod(hx, hy, 14) - 0.2 * sit : -0.1,
          0.35 * d,
        ),
        'p-snout',
        1.2,
        k < 0 ? 0.25 + 0.35 * sit + 0.15 * abs(sin(ph * 2)) * run + 0.4 * want : 0.8,
        horns,
        lids(f, l),
      );
      r.tail(q, [-11, y + 1, 0], 6, 4.4, 2.6 - 0.3 * sit, i => 0.16 * sin(t * 4 - i * 0.8) - 0.12, 0.55);
      for (const e of [-1, 1]) {
        const a = ph * 2 + (e > 0 ? 0 : PI);
        r.limb(
          q,
          [4, y + 0.5, e * 4.6],
          k < 0 ? [9 + 7 * cos(a) * run + 3 * sit, 1 + 4.5 * max(0, sin(a)) * run, e * 6.5] : [15, y + 5, e * 6],
          [-3.4, 1.5, e * 2.4],
          1.15,
          0.62,
        );
        r.shank(
          q,
          [-10, y, e * 3],
          k < 0 ? [-10 - 7 * cos(a + 0.7) * run, 0.6 + 4 * max(0, -sin(a + 0.7)) * run, e * 5.4] : [-20, y - 6, e * 5],
          1.1,
        );
      }
      return;
    }
    if (f.mode === 'under') return;
    const thorns = [
      [0, 0, 1],
      [-10, 0.19, 0.84],
      [10, -0.19, 0.84],
      [-4, 0.07, 0.66],
      [5, -0.09, 0.7],
    ] as const;
    if (f.mode === 'clench') {
      // Nothing but thorns comes up through the skin, shivering, higher and higher.
      const k = f.t / (TICK.clench * L.warn),
        up = ease(k * 1.6),
        j = sin(t * 61) * (0.2 + 0.7 * k);
      r.glow = 0.3 + 0.5 * k;
      for (const [x, a, z] of thorns)
        r.put('p-spike', at(flat, [x + j, -4, (abs(x) > 9 ? 0 : 5) * d], a), [0.72, 0.26 * up * z, 0.72]);
      r.glow = 0;
      return;
    }
    if (s > 0) {
      r.glow = 0.35 + 0.65 * s;
      for (const [x, a, k] of thorns)
        r.put('p-spike', at(flat, [x, -1, (abs(x) === 10 ? 0 : 5) * d], a), [0.8, (s * k * TICK.high) / 61, 0.8]);
      r.glow = 0;
      return;
    }
    // Out as far as the hips and stuck: it claws at the air and at the ground.
    const out = f.mode === 'out' ? ease(f.t / 0.2) : 1,
      free = f.mode === 'climb' ? ease(f.t / TICK.sink) : 0,
      w = sin(t * 9),
      y = 14 * out - 13 + 6 * free,
      b = at(o, [-4 - 5 * free, y, 0], -0.25 - 1.1 * free + 0.08 * w - 0.2 * f.pain, 0.3 * d);
    r.put('p-ribs', b, 1);
    r.head(
      at(b, [1, 16, 0], 0.25 + 0.9 * free + 0.5 * nod(hx, hy, 26) + 0.14 * sin(t * 6.3) + 0.5 * f.pain, 0.3 * d),
      'p-snout',
      1.2,
      0.55 + 0.35 * abs(sin(t * 7)) * (1 - free),
      horns,
      lids(f, l),
    );
    for (const e of [-1, 1]) {
      const q = t * 10 + (e > 0 ? 0 : PI);
      r.limb(o, [1, y + 14, e * 4.8], [15 + 3 * cos(q), 3 + 9 * max(0, sin(q)) * out, e * 7], [1, 5, e * 4], 1.15, 0.8);
    }
  },
  sty(r, o, f, l, hx, hy, t, level, d) {
    // The priest on its knees. It doesn't look; it lifts up what looks.
    const S = SIZE.sty,
      L = LEVELS[level],
      tired = f.mode === 'tired' ? ease(f.t / 0.4) : 0,
      open =
        f.mode === 'shut'
          ? 1 - ease(f.t / 0.3)
          : f.mode === 'open'
            ? ease(f.t / (STY.open * L.warn * 0.6))
            : 1 - 0.45 * tired,
      stare = f.mode === 'stare' ? 1 : 0,
      want = crave(l, t),
      sway = 0.04 * sin(t * 1.4);
    const b = at(o, [-8, 8, 0], -0.16 + sway + 0.2 * open - 0.14 * tired + 0.16 * f.pain, 0.35 * d);
    r.put('p-ribs', b, [1, 1.05, 1]);
    r.head(
      at(b, [0.4, 16, 0], -0.55 + 0.95 * open - 0.5 * tired + 0.5 * f.pain + 0.06 * sin(t * 31) * stare, 0.3 * d),
      'p-skull',
      1.15,
      0.15 + 0.85 * stare + 0.3 * want + 0.2 * tired,
      [['p-horn', -1.4, 9.6, 2.6, 0.35, 0.34, 1.12]],
      lids(f, l, 0.7),
    );
    const Y = STY.eye / S,
      E: V3 = [7, mix(Y - 5, Y, open) + sin(t * 47) * 0.5 * (f.mode === 'open' ? 1 : 0) - 4 * tired, 0],
      gx = f.mode === 'shut' ? max(20, hx) : max(8, ((f.aim[0] - f.x) * f.dir) / S),
      gy = f.mode === 'shut' ? hy - E[1] : -E[1],
      look = f.mode === 'shut' ? clamp(atan2(gy, gx), -0.6, 0.5) : atan2(gy, gx);
    const m = at(o, E, look * 0.55, 0.8 * d * (1 - 0.3 * stare));
    r.put('p-monstrance', m, 0.92, (0.12 + 1.5 * open * (1 - 0.7 * tired) + 0.9 * stare) * r.heat);
    for (const e of [-1, 1]) {
      r.limb(o, [-8, 9, e * 3], [3, 1.6, e * 5], [0, 1.5, e], 1.25);
      r.link('p-bone', o, [3, 1.8, e * 5], [-11, 1.4, e * 5.6], 10, 1);
      for (const [x, u] of [
        [-9, 0.1],
        [-5, -0.12],
        [-1, -0.3],
      ] as const)
        r.put('p-rag', at(b, [x + 6, 1.5, e * 3.4], u + 0.06 * sin(t * 1.9 + x + e), 0, e * 0.12), [0.9, 0.5, 1]);
      r.limb(
        o,
        [-7 + 3 * open, 22.4, e * 5],
        [E[0] - 1.5, E[1] - 10.5, e * 2.4],
        [-1.5, -5 + 2 * open, e * 5],
        1.15,
        0.5,
      );
    }
  },
  lash(r, o, f, l, hx, hy, t, level, d, flat) {
    // Bent over backwards until the head hangs upside down, it goes on hands and feet, belly up. The whip is its own gut and spine.
    const L = LEVELS[level],
      wind = f.mode === 'rear' ? ease(f.t / (LASH.rear * L.warn * 0.45)) : f.mode === 'crack' ? 1 - ease(f.t / 0.1) : 0,
      hit = f.mode === 'crack' ? ease(f.t / 0.1) : f.mode === 'back' ? 1 - ease(f.t / 0.4) : 0,
      high = f.n === 1,
      ph = f.from[0] * 0.24,
      walk = f.mode === 'stalk' ? 1 : 0,
      want = crave(l, t),
      y = 20.5 + 0.6 * sin(t * 2.2) + wind * (high ? 2.5 : -3) - 2 * hit + f.pain,
      a = wind * (high ? 0.3 : -0.2) - 0.16 * hit + 0.05 * sin(ph * 2) * walk;
    const q = at(o, [0, y, 0], a, 0.18 * d),
      b = at(at(q, [-11, 0, 0], -PI / 2 + 0.06), [0, 0, 0], 0, PI);
    r.put('p-ribs', b, [1.15, 1.02, 1]);
    r.head(
      at(
        q,
        [6, -0.6, 0],
        PI + 0.35 - 0.3 * nod(hx, hy, 14) - 0.5 * wind + 0.3 * f.pain + 0.12 * sin(t * 3.1),
        PI + 0.3 * d,
      ),
      'p-skull',
      1.05,
      0.35 + 0.65 * max(wind, hit) + 0.4 * want,
      [['p-horn', -1.4, 9.4, 2.6, 0.9, 0.35, 0.8]],
      lids(f, l),
    );
    for (const [i, x, fx] of [
      [0, 4, 13],
      [1, 3, 7],
      [2, -10, -13],
      [3, -11, -19],
    ] as const) {
      const e = i % 2 ? -1 : 1,
        u = ph * 2 + (i === 0 || i === 3 ? 0 : PI);
      r.limb(
        o,
        [x * cos(a), y + x * sin(a), e * 4.6],
        [fx + 5 * cos(u) * walk, 2.6 + 4 * max(0, sin(u)) * walk, e * 8],
        [x > 0 ? 4 : -4, 9, e * 3],
        1.1,
        0.55,
      );
    }
    r.glow = max(0.75 * wind * (f.mode === 'rear' ? 1 : 0), f.mode === 'crack' ? 1 : hit * 0.8);
    const p = whip(f, level);
    for (let i = p.length - 2; i >= 0; i--) {
      r.part = i < 5 ? 'tail' : 'lash';
      const A = p[i],
        B = p[i + 1];
      r.link('p-bone', flat, [A[0] * f.dir, A[1], 0], [B[0] * f.dir, B[1], 0], 10, 0.7 - 0.035 * i);
      r.link(
        'p-vert',
        flat,
        [B[0] * f.dir, B[1], 0],
        [A[0] * f.dir, A[1], 0],
        10,
        BONES[i] * (0.052 + 0.026 * min(1, r.glow * 1.6)),
      );
    }
    r.part = 'lash';
    const u = atan2(p[10][1] - p[9][1], (p[10][0] - p[9][0]) * f.dir);
    r.put('p-horn', at(flat, [p[10][0] * f.dir, p[10][1], 0], u - PI / 2), [0.55, 0.62, 0.55]);
    r.part = 'body';
    r.glow = 0;
  },
  molar(r, o, f, l, hx, hy, t, level, d) {
    // The bearer: starved, and bent under the skull of something far larger. The skull stops everything; what carries it doesn't.
    const S = SIZE.molar,
      c = f.mode === 'crouch' ? ease(f.t / 0.2) : 0,
      air = f.mode === 'leap' ? 1 : 0,
      land = f.mode === 'land' ? 1 : 0,
      ph = f.from[0] / 5,
      walk = f.mode === 'walk' ? 1 : 0,
      want = crave(l, t),
      shock = land * (1 - ease((f.t - 0.1) / 0.4)),
      by = MOLAR.hip / S + walk * abs(sin(ph)) * 1.5 - c * 6 - shock * 7,
      up = f.vy > 0 ? 1 : -1,
      tilt = air ? 0.22 * up : walk * 0.05 * sin(ph) - 0.12 * c + shock * 0.16 * cos(f.t * 30);
    const m = at(o, [0, by + 2 + 2 * air + c * sin(t * 50) * 0.5, 0], tilt + 0.1 * f.pain, 0.42 * d);
    r.part = 'shell';
    r.put('p-shell', m, 0.98);
    for (const e of [-1, 1]) r.put('p-horn', at(m, [-1, 21, e * 9], 1.15, 0, e * 0.7), [1.7, 1.45, 1.7]);
    r.eyes(m, 11.4, 13.6, 6.4, 1, 0.4, 1.5, air || c ? 1.5 : 0.5);
    r.part = 'body';
    r.head(
      at(o, [6 + 2 * c, by - 4.6 + c, 0], 0.3 * nod(hx, hy, 14) + tilt - 0.1, 0.5 * d),
      'p-skull',
      0.95,
      0.2 + 0.7 * air + 0.5 * want + 0.5 * shock,
      [],
      shock > 0.2 ? 0.2 : lids(f, l),
    );
    r.put('p-ribs', at(at(o, [-8, by - 1.5, 0], tilt, 0.2 * d), [0, 0, 0], -PI / 2 + 0.16), 0.82);
    for (const [i, x, e] of [
      [0, 6, 1],
      [1, 6, -1],
      [2, -8, 1],
      [3, -8, -1],
    ] as const) {
      const q = ph + (i === 0 || i === 3 ? 0 : PI),
        k = air ? sin(t * 19 + i * 2) * 2 : 0;
      r.limb(
        o,
        [x, by - 1, e * 5],
        [
          x * (1.5 + 0.5 * c + 0.6 * shock) + 5 * cos(q) * walk + k,
          air ? 1 - 4 * up + k : 2.4 + 4 * max(0, sin(q)) * walk,
          e * (8 + 3 * c),
        ],
        [x > 0 ? 4.5 : -4.5, 2 + 6 * c, e * 3],
        1.25,
        0.75,
      );
    }
  },
  blister(r, o, f, l, hx, hy, t, level, d) {
    // A gargoyle that can keep nothing down. Before it lets go, its head sinks and its ribs heave.
    const L = LEVELS[level],
      k = f.mode === 'float' ? ease((f.n - BLISTER.every * (0.5 + 0.55 * L.rest)) / (BLISTER.swell * L.warn)) : 0,
      wake = f.mode === 'hang' ? 0.12 : ease(f.t / 0.5),
      beat = sin(t * 11),
      want = crave(l, t),
      heave = k * sin(t * 44) * 0.4,
      b = at(
        o,
        [-2, -9 + beat * 0.9 * wake + heave, 0],
        clamp(-f.vx * f.dir * 0.004, -0.3, 0.3) - 0.3 - 0.3 * k,
        0.35 * d,
      );
    r.put('p-ribs', b, [1 + 0.16 * k, 0.98, 1 + 0.1 * k]);
    r.head(
      at(b, [0.6, 16, 0], (wake > 0.5 ? 0.2 + nod(hx, hy, 6) * (1 - k) : -0.7) - 0.55 * k + 0.5 * f.pain, 0.4 * d),
      'p-skull',
      1.25,
      0.12 + 0.88 * k + 0.4 * want,
      [['p-horn', -1.2, 9.6, 2.8, 0.1, 0.62, 0.72]],
      wake < 0.5 ? 0.1 : lids(f, l),
    );
    r.tail(b, [-0.6, 0, 0], 6, 4.6, -1.3, i => 0.22 * sin(t * 3.4 - i * 0.9) + 0.12, 0.5);
    for (const e of [-1, 1]) {
      r.put(
        'p-wing',
        at(b, [-3, 13, e * 4], 0.5 - 1.1 * (1 - wake), 0, e * (wake > 0.5 ? 0.5 + 0.6 * beat : -0.1)),
        1.3,
      );
      r.shank(b, [0, 0, e * 3], [1.5 + 1.5 * sin(t * 2.3 + e), -13 + 2 * k, e * 4.4], 0.9);
      r.limb(b, [0.6, 14, e * 5], [8 - 2 * k, 5 - 2 * k, e * (6 - 3 * k)], [-1, -4, e * 3], 0.95, 0.7);
    }
  },
  cantor(r, o, f, l, hx, hy, t, level, d) {
    // The cantor hangs in the air as if nailed there. It throws its head back to sing, and lifts one claw to the drop it is about to throw.
    const want = crave(l, t),
      low = f.mode === 'drink' ? 1 : 0,
      cast = f.mode === 'throw' ? ease((f.t - CANTOR.gap + CANTOR.back) / CANTOR.back) : 0,
      sing = f.mode === 'sing' ? 0.5 + 0.5 * sin(t * 3.1) : 0,
      b = at(
        o,
        [0, -10 + sin(t * 2.1) * 1.2, 0],
        clamp(-f.vx * f.dir * 0.004, -0.35, 0.35) - 0.5 * low - 0.14 * cast,
        0.4 * d,
      );
    r.put('p-ribs', b, [0.95, 1.05, 0.95]);
    r.head(
      at(
        b,
        [0, 16.6, 0],
        0.1 + 0.75 * sing - 0.5 * low + 0.6 * nod(hx, hy, 8) * (1 - sing) + 0.5 * f.pain,
        0.35 * d,
        0.06 * sin(t * 1.7),
      ),
      'p-snout',
      1.1,
      0.2 + 0.7 * sing + 0.5 * cast + 0.3 * want + 0.5 * low,
      [['p-horn', -1.4, 7.4, 2.4, 0.3, 0.22, 1.3]],
      lids(f, l),
    );
    for (const [x, z, k] of [
      [1.6, 2.6, 1.15],
      [-1.4, -2.6, 1.35],
      [0, 0, 1.6],
    ] as const)
      r.put('p-rag', at(b, [x, 1.4, z], -0.1 + clamp(f.vx * f.dir * 0.006, -0.5, 0.5) + 0.1 * sin(t * 2.3 + x * 2)), [
        1.1,
        k,
        1,
      ]);
    for (const e of [-1, 1]) {
      const up = e === d ? cast : 0,
        q = f.from[0] + (e > 0 ? 0 : PI),
        h: V3 = [9 + 3 * cos(q) - 13 * up, 14 + 4 * sin(q) * (1 - low) + 12 * up - 16 * low, e * (12 + 2 * sin(q))];
      r.limb(b, [0, 14.4, e * 5], h, [-2, -4 + 5 * up, e * 3], 1.05, 0.9);
      r.put('p-rag', at(b, [h[0] * 0.5, 11.5 + 3 * up, e * 8], 0.1 * sin(t * 2.7 + e)), [0.6, 0.55, 1]);
    }
  },
  twin(r, o, f, l, hx, hy, t, level, d) {
    // Two imps with one gut between them. The one that is left alone runs at him on all it has.
    const S = SIZE.twin,
      ph = f.from[1] * 0.2,
      k = turned(f.from[0]),
      two = f.mode === 'walk',
      want = crave(l, t),
      run = f.mode === 'rush' ? 1 : 0,
      stun = f.mode === 'pulled' ? 1 - ease((f.t - TWIN.stun + 0.5) / 0.5) : 0,
      bob = abs(sin(ph)) * 1.4 + (two ? 3.2 * cos(k) : 0),
      y = 13.5 + bob - 8 * stun - 2 * run,
      b = at(
        o,
        [-3 - 3 * stun, y, 0],
        (two ? -0.3 + 0.38 * cos(k) : run ? -0.85 : -0.3) + 0.2 * f.pain - 0.5 * stun,
        0.35 * d,
      );
    r.put('p-ribs', b, [0.95, 0.92, 0.95]);
    r.head(
      at(b, [0.6, 15, 0], (two ? 0.2 : run ? 0.8 : 0.1) + 0.4 * nod(hx, hy, 28) + 0.5 * f.pain - 0.3 * stun, 0.35 * d),
      'p-skull',
      1.25,
      (two ? 0.2 + 0.15 * sin(k) : 0.85) + 0.4 * want - 0.2 * stun,
      [['p-curl', -1.4, 8.6, 3.2, 0, 0.1, 0.9]],
      lids(f, l) * (1 - 0.8 * stun),
    );
    for (const e of [-1, 1]) {
      const q = ph + (e > 0 ? 0 : PI),
        go1 = two || run ? 1 : 0;
      r.shank(
        o,
        [-3 - 3 * stun, y, e * 3],
        [-2 + 7 * cos(q) * go1 + 6 * stun, 0.6 + 4 * max(0, sin(q)) * go1, e * 4.6],
        1.1,
      );
      const hold: V3 = [8 + 2 * sin(k), (TWIN.hand + TWIN.heave * cos(k)) / S, e * 2];
      r.limb(
        o,
        [two ? 0 : 6 * run, y + 12.5 - 5 * run, e * 4.6],
        two && e === d
          ? hold
          : two
            ? [7, y + 5, e * 7]
            : [run ? 17 + 3 * sin(t * 17 + e) : 8, run ? 10 + 5 * cos(t * 17 + e) : 3, e * 6],
        [-2, -3, e * 3],
        1,
        0.75,
      );
    }
    r.tail(b, [-0.6, 0, 0], 5, 4, 3.4, i => 0.2 * sin(t * 3 - i) - 0.1, 0.45);
  },
  glutton(r, o, f, l, hx, hy, t, level, d) {
    // Hardly more than a pair of jaws from hip to shoulder, and what little body it needs to carry them.
    const L = LEVELS[level],
      gape = f.mode === 'gape' ? ease(f.t / (GLUTTON.gape * L.warn)) : 0,
      pull = f.mode === 'inhale' ? 1 : 0,
      full = f.mode === 'full' ? ease(f.t / 0.2) : 0,
      out = f.mode === 'belch' ? 1 - ease(f.t / 0.4) : 0,
      ph = f.from[0] * 0.22,
      want = crave(l, t),
      wide =
        0.1 +
        0.55 * gape +
        pull * (0.95 + 0.04 * sin(t * 31)) +
        0.7 * out +
        0.15 * want +
        0.04 * sin(t * 2.3) -
        0.08 * full,
      shake = pull * sin(t * 43) * 0.4 + full * sin(t * 57) * 0.8,
      H = GLUTTON.mouth / SIZE.glutton - 2 + abs(sin(ph)) * 1.4 * (f.mode === 'waddle' ? 1 : 0) - 1.5 * pull;
    const b = at(o, [-7 + shake, H, 0], 0.05 * sin(ph) + 0.1 * out + 0.1 * f.pain, 0.2 * d),
      upper = at(b, [0, 0, 0], 0.95 * wide),
      fat = 1 + 0.08 * full;
    r.put('p-gulp-low', at(b, [0, 0, 0], -0.42 * wide), [1, fat, fat], 1.4);
    r.put('p-gulp-up', upper, [1, fat, fat], 1.4);
    /* Its gullet is the way in: raw and brown, it bulges out between the plates, and lies open when the jaws do. */ {
      const k = 1 + 0.03 * sin(t * 2.3) + 0.1 * full + 0.08 * pull;
      r.put('p-gut', at(b, [0, 0, 0], -0.2 * wide), [1, k, k], 0);
      for (const m of r.out.slice(-3)) m.quick = { at: [[...go(b, [0, 0, 0]), 60]], cold: 0.01, cord: 7 };
    }
    r.head(
      at(upper, [5, 13, 0], 0.3 * nod(hx, hy, 42) - 0.8 * wide, 0.3 * d),
      'p-skull',
      1.1,
      0.1 + 0.6 * wide,
      [['p-horn', -1.4, 8.8, 3, -0.25, 0.95, 1.25]],
      lids(f, l),
    );
    for (const e of [-1, 1]) {
      const q = ph + (e > 0 ? 0 : PI);
      r.shank(o, [-9, H - 8, e * 5], [-7 + 4 * cos(q), 0.6 + 3 * max(0, sin(q)), e * 9], 1.4);
      const g = max(gape, pull);
      r.limb(
        b,
        [-1, 9, e * 9],
        [mix(15, 11, g), mix(-15, -13, g) + 1.5 * sin(t * 2.3 + e), e * mix(12, 15, g)],
        [-2, 1, e * 5],
        1.35,
        1.05,
      );
    }
  },
};

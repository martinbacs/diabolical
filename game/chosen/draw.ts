// What the level he was picked for looks like. Reads the rules, never changes them.
// Three kinds of drawing: tiles and things (shaders/passes/thing.*), the strung and the arms out of limbs like himself, and what lies over the whole picture (chosenover.glsl, outside.glsl).
import type { Frame, Light } from '../../engine/renderer/Renderer';
import type { Look } from '../../engine/renderer/settings';
import { Things, type Picked } from '../../engine/renderer/Picked';
import { clamp, ease } from '../combat';
import { colours } from '../Encounter';
import { THEMES, lin } from '../levels/themes';
import { Limbs, type V } from '../player/Limbs';
import { Marks } from '../Marks';
import { bombLook, drawKit, kitLights } from '../player/shots';
import type { Chosen } from './Chosen';
import { COUNT, STEPS, WAY_OUT } from './Chosen';
import { END, GROUND, POLE, T } from './level';
import type { Strung } from './Strung';
import { FLING, PULL } from './Strung';
import { out, spine, type Reach } from './Reach';
const { sin, cos, PI, abs, max, min, floor, hypot, atan2 } = Math,
  pick = (n: number) => {
    const v = sin(n * 127.1 + 11.7) * 43758.5453;
    return v - floor(v);
  },
  mix = (a: number[], b: number[], k: number) => a.map((v, i) => v + (b[i] - v) * k);
/** Numbers the shader knows its things by. */
const K = {
  ground: 0,
  brick: 1,
  eye: 2,
  pipe: 3,
  coin: 4,
  digit: 5,
  stone: 6,
  post: 7,
  skin: 8,
  hill: 9,
  cloud: 10,
  hung: 11,
  chip: 12,
};
/** What the limbs are made of here. 1, 3, 5 and 6 are his and stay. */
const WEAR = {
  dark: 1,
  hide: 2,
  bone: 3,
  rag: 4,
  light: 6,
  deep: 7,
};
/** Air and light of the three times: night blue that could still pass for a sky, then bile, then dried blood. */
const AIR = [
  { in: '#4f7f98', out: '#0a1420', amb: '#3c4c60', key: '#b9cfe0', fill: '#2f5a7c' },
  { in: '#7c7350', out: '#12130f', amb: '#4a4638', key: '#d9cfa0', fill: '#4c5a3c' },
  { in: '#8a2f28', out: '#12060a', amb: '#47303a', key: '#e0a890', fill: '#5a2434' },
].map(
  a =>
    Object.fromEntries(Object.entries(a).map(([k, v]) => [k, lin(v)])) as Record<
      'in' | 'out' | 'amb' | 'key' | 'fill',
      number[]
    >,
);
/** Two bones of one length between two points: where the joint is. */
const joint = (a: V, b: V, l: number, side: number): V => {
  const X = b[0] - a[0],
    Y = b[1] - a[1],
    d = max(0.01, hypot(X, Y)),
    h = Math.sqrt(max(0, l * l - (d * d) / 4));
  return [(a[0] + b[0]) / 2 - (Y / d) * h * side, (a[1] + b[1]) / 2 + (X / d) * h * side, (a[2] + b[2]) / 2];
};

export class Painter {
  private back = new Things(160);
  private front = new Things(240);
  private limbs = new Limbs();
  private foes = new Limbs(700);
  private marks = new Marks(64);
  private rot = 0;
  private at = 0;
  frame(w: Chosen, look: Look, _half: number): Frame {
    const T_ = THEMES.chosen,
      base = colours('chosen'),
      G = w.ground,
      h = w.hero,
      t = w.time,
      at = floor(t * look.animFps) / look.animFps,
      cam = w.cam,
      ox = -cam,
      dt = t - this.at;
    this.at = t;
    this.rot += (w.rot - this.rot) * (w.lid > 0.95 || dt < 0 || dt > 0.3 ? 1 : min(1, dt * 3));
    const rot = this.rot,
      zero = w.apart;
    const a = rot * 2,
      lo = AIR[min(1, floor(a))],
      hi = AIR[min(2, floor(a) + 1)],
      f = a >= 2 ? 1 : a - floor(a),
      air = (k: keyof typeof lo) => mix(lo[k], hi[k], f),
      C = { ...base, hazeIn: air('in'), hazeOut: air('out'), amb: air('amb'), mats: mats() };
    const B = this.back,
      F = this.front,
      L = this.foes,
      l: Light[] = [],
      m = this.marks;
    B.n = F.n = L.n = 0;
    m.clear();
    const outside = w.scene === 'out' ? w.t : undefined;
    const X = (x: number) => x + ox,
      see = (x: number, r = 30) => abs(X(x)) < 200 + r,
      cord = (x: number, y: number, z = 20, wide = 0.55) =>
        L.part([x, y, z], wide, [x + 0.4 * sin(at * 1.3 + x * 0.1), 236, z], wide * 0.8, WEAR.deep);

    // Far away: heads under the ground that pass for hills, lungs that pass for clouds, and everyone who was picked before.
    const behind = (
      kind: number,
      n: number,
      step: number,
      share: number,
      z: number,
      make: (i: number, x: number, r: number) => void,
    ) => {
      const off = cam * share;
      for (let i = floor((off - 300) / step); i * step < off + 300; i++)
        make(i, i * step - off + (pick(i * 3.1 + z) - 0.5) * step * 0.5, pick(i * 1.7 + z));
      void n;
      void kind;
    };
    behind(K.hill, 0, 230, 0.16, -420, (i, x, r) =>
      B.add(K.hill, x, G + 2, 88 + 40 * r, 70 + 40 * r, {
        seed: r,
        z: -420,
        state: clamp(rot * 1.6 - r * 0.5, 0, 1),
        extra: 0.5,
      }),
    );
    behind(K.cloud, 0, 150, 0.1, -360, (i, x, r) => {
      const y = 152 + 34 * r + 2 * sin(at * 0.5 + i);
      B.add(K.cloud, x, y, 30 + 16 * r, 15 + 5 * r, {
        seed: r,
        z: -360,
        state: 0.5 + 0.5 * sin(at * (0.7 + r) + i * 2),
      });
    });
    behind(K.hung, 0, 64, 0.3, -240, (i, x, r) => {
      if (pick(i * 5.3) > 0.22 + 0.5 * rot) return;
      const s = 0.55 + 0.25 * r,
        long = 120 + 60 * pick(i * 2.9),
        g = 0.05 * sin(at * (0.6 + r * 0.5) + i * 1.9),
        px = x + sin(g) * long,
        py = 232 - cos(g) * long;
      B.add(K.hung, px, py, 9 * s, 20 * s, { seed: r, z: -240, angle: g });
      B.add(K.hung, (x + px) / 2, (232 + py) / 2 + 9 * s, 1.2, long / 2 - 9 * s, {
        seed: r,
        z: -241,
        angle: g,
        state: 1,
      });
    });
    behind(K.hill, 0, 170, 0.42, -150, (i, x, r) =>
      B.add(K.hill, x + 60, G + 1, 46 + 26 * r, 24 + 26 * r, {
        seed: r + 0.3,
        z: -150,
        state: clamp(rot * 1.9 - r, 0, 1),
        extra: 0,
      }),
    );

    // The road itself. When nothing holds it together any more, the gaps close and only the road is left.
    const shut = zero < 0 ? 0 : ease(zero / 1.2);
    for (const [p, q] of GROUND) {
      const x0 = p * T - (shut ? 40 * shut : 0),
        x1 = q * T + 40 * shut;
      if (X(x1) < -210 || X(x0) > 210) continue;
      const u = max(x0, cam - 230),
        v = min(x1, cam + 230);
      B.add(K.ground, X((u + v) / 2), G - 30, (v - u) / 2, 34, {
        z: 0,
        seed: cam,
        state: x0,
        angle: 0,
        extra: x1,
        spin: (u + v) / 2,
      });
    }
    if (see(POLE, 90)) this.post(w, X(POLE), G, at, B);

    const fall = (x: number) => (zero < 0 ? 0 : max(0, zero - 0.1 - abs(x - w.last) * 0.0035) ** 2 * 420);
    for (const s of w.solids) {
      const x = X((s.x0 + s.x1) / 2),
        hw = (s.x1 - s.x0) / 2,
        d = fall(s.x0),
        y = G + (s.y0 + s.y1) / 2 - d;
      if (abs(x) > 196 + hw || y < -60) continue;
      const jump = s.struck < 0.16 ? 3.2 * sin((s.struck / 0.16) * PI) : 0,
        spin = d ? (pick(s.seed * 9) - 0.5) * d * 0.02 : 0;
      const look2 = clamp((h.x - (s.x0 + s.x1) / 2) / 60, -1, 1),
        kind = s.kind === 'brick' ? K.brick : s.kind === 'eye' ? K.eye : s.kind === 'pipe' ? K.pipe : K.stone;
      F.add(kind, x, y + jump, hw + (s.kind === 'pipe' ? 2 : 0), (s.y1 - s.y0) / 2, {
        z: 4,
        seed: s.seed,
        state:
          s.kind === 'eye'
            ? s.spent
              ? 2
              : s.open
            : s.kind === 'pipe'
              ? sin(at * 1.6 + s.seed * 9)
              : clamp(1 - s.hp / 14, 0, 1),
        angle: spin,
        extra: s.kind === 'stone' ? (s.seed === 0 ? 1 : 0) : look2,
      });
    }
    for (const r of w.reaches) if (see(r.x, 100) && zero < 0) this.arm(r, ox, G, at, L);
    for (const s of w.strung) if (see(s.x)) this.puppet(s, ox, G, at, L, cord, h.x);

    for (const c of w.coins)
      if (see(c.x, 10) && !(c.loose && c.t > 5.4 && sin(c.t * 34) > 0.2))
        F.add(K.coin, X(c.x), G + c.y + (c.loose ? 0 : 1.4 * sin(at * 2.2 + c.seed * 7)), 6, 6, {
          z: 9,
          seed: c.seed,
          state: at * (c.loose ? 7 : 3) + c.seed * 9,
          glow: w.run > 1 ? 1 : 0.6,
        });
    for (const b of w.bits) {
      const size = b.kind === 2 ? 4.5 : 3.2;
      F.add(K.chip, X(b.x), G + b.y, size * (0.7 + b.seed * 0.7), size * (0.5 + b.seed * 0.6), {
        z: 12,
        seed: b.seed,
        state: b.kind,
        angle: b.a,
      });
    }
    for (const n of w.nails) {
      m.bolt(X(n.x), G + n.y, n.vx, n.vy, 3.4);
    }

    const c = w.counter;
    if (zero < 0) this.number(w, X(c.x), G + c.y, at, F, cord);
    else this.steps(w, ox, G, at, F, cord);

    const g = h.build(this.limbs, G, ox);
    if (outside !== undefined) this.limbs.n = 0;
    else drawKit(w.kit, this.limbs, m, h.shots, ox, G, at);
    const light = (x: number, y: number, z: number, range: number, color: number[], k: number, far: number) => {
        if (l.length < 8) l.push({ at: [x, y, z], range, color, k, air: far });
      },
      cy = lin('#59e6ff'),
      gold = lin(T_.fire);
    for (const [x, y, r, k, q] of kitLights(w.kit, h)) light(X(x), G + y, 60, r, cy, k, q);
    if (outside === undefined) light(g.slit[0] + h.dir * 9, g.slit[1], 66, 62, cy, 0.7 + h.fire * 1.5, 0.16);
    const shot = h.shots[h.shots.length - 1];
    if (shot) light(X(shot.x), G + shot.y, 58, 80, cy, 1.7, 0.38);
    light(-180, 250, 90, 470, air('key'), 3.6, 0.0001);
    light(215, 60, -10, 340, air('fill'), 2.8, 0.05);
    if (zero < 0 && c.mode !== 'hide')
      light(X(c.x), G + c.y - 6, 48, 92 + 50 * c.pain, gold, 1.3 + 2.4 * c.pain + (c.mode === 'shake' ? 2 : 0), 0.22);
    if (zero >= 0) {
      const k = ease((zero - 0.35) / 1.2);
      light(WAY_OUT.x, G + WAY_OUT.y, 40, 260, lin('#d8f0ff'), 2.6 * k, 0.5);
    }
    const near = w.solids
      .filter(s => s.kind === 'eye' && !s.spent && see(s.x0))
      .sort((p, q) => abs(p.x0 - h.x) - abs(q.x0 - h.x))[0];
    if (near && zero < 0) light(X((near.x0 + near.x1) / 2), G + near.y0 + 8, 40, 60, gold, 0.25 + 1 * near.open, 0.12);
    const coin = w.coins.filter(q => see(q.x, 0)).sort((p, q) => abs(p.x - h.x) - abs(q.x - h.x))[0];
    if (coin) light(X(coin.x), G + coin.y, 40, 46, gold, 0.8, 0.15);

    const jolt = w.still ? 0 : w.jolt,
      lid = clamp(w.lid, 0, 1),
      stare = zero >= 0 ? 1 : clamp(rot * 1.1 + 0.25 * w.counter.pain, 0, 1);
    const picked: Picked = {
      back: B,
      front: F,
      rot,
      stare,
      gaze: [clamp(X(h.x) / 190, -1, 1), clamp(h.y / 150, 0, 1), this.blink(t)],
      lid: [X(h.x), G + h.y + 20, lid],
      crack: [
        WAY_OUT.x,
        G + WAY_OUT.y,
        zero < 0
          ? 0
          : w.still
            ? ease((zero - 0.3) / 2)
            : ease((zero - 0.25) / 0.25) * 0.45 + ease((zero - 1.4) / 0.5) * 0.55,
        max(0, zero),
      ],
      outside,
    };
    return {
      picked,
      soft: w.soft().map(([x, y, r]) => [...w.place(x, y), r]),
      marks: m,
      ash: outside === undefined ? 1 : 0,
      time: t,
      cam: 0,
      ground: G,
      pieces: [],
      limbs: this.limbs,
      foes: L,
      sprites: outside === undefined ? h.sprites(t, G, ox) : [],
      lights: l,
      colours: C,
      hurt: min(1, w.hurt),
      beat: 0,
      focus: [X(h.x), G + h.y + 24],
      calm: 0,
      fade: w.dark,
      shake: [sin(t * 91) * jolt * 0.6, cos(t * 73) * jolt * 0.4],
      ...bombLook(w.kit, h, (x, y) => w.place(x, y), w.still),
    };
  }
  private blink(t: number) {
    const u = t % 5.3;
    return u < 0.22 ? abs(u / 0.11 - 1) : 1;
  }

  /** The number, hung up by its ends. As it loses weight the front figures go out. */
  private number(
    w: Chosen,
    x: number,
    y: number,
    at: number,
    F: Things,
    cord: (x: number, y: number, z?: number, wide?: number) => void,
  ) {
    const c = w.counter;
    if (c.mode === 'hide' && y > 232) return;
    const shake = c.mode === 'shake' ? 1.8 * sin(w.time * 47) : 0,
      tilt = w.still ? 0 : 0.03 * sin(at * 1.1) + 0.05 * c.pain * sin(w.time * 50) + (c.mode === 'lie' ? 0.05 : 0),
      text = String(Math.round(c.shown / 10) * 10).padStart(5, '0'),
      hot = c.mode === 'shake' || c.mode === 'fall' ? 1 : c.angry > 0 ? 0.5 : 0;
    for (const d of [-1, 1]) cord(x + d * 33, y + COUNT.tall - 2, 26, 0.9);
    let lead = true;
    [...text].forEach((n, i) => {
      if (n !== '0') lead = false;
      const u = (i - 2) * 16,
        j = c.pain * 1.4 * sin(w.time * 60 + i * 2);
      F.add(K.digit, x + u * cos(tilt) + shake, y + u * sin(tilt) + j, 8.2, 12, {
        z: 30,
        seed: i * 0.21,
        state: +n,
        angle: tilt,
        glow: (lead && i < 4 ? 0.12 : 0.75 + 0.25 * hot) + c.pain * 0.5,
        extra: hot,
        spin: w.rot,
      });
    });
  }
  /** What is left of it: noughts on their cords, each a little higher. */
  private steps(
    w: Chosen,
    ox: number,
    G: number,
    at: number,
    F: Things,
    cord: (x: number, y: number, z?: number, wide?: number) => void,
  ) {
    void at;
    STEPS.forEach(([sx], i) => {
      if (w.apart < 1.4 + i * 0.22) return;
      const x = w.last + sx + ox,
        y = G + w.step_(i);
      for (const d of [-1, 1]) cord(x + d * 13, y - 4, 26, 0.9);
      F.add(K.digit, x, y - 11, 17, 11, { z: 6, seed: i * 0.31, state: 0, glow: 0.1, extra: 0, spin: 1 });
    });
  }
  /** The post at the end: a gallows, and the skin that hangs from it. */
  private post(w: Chosen, x: number, G: number, at: number, B: Things) {
    const k = w.scene === 'post' ? w.t : 0,
      down = ease((k - 0.1) / 0.7);
    B.add(K.post, x, G + 74, 3.4, 76, { z: -2, seed: 0.3 });
    B.add(K.post, x + 17, G + 146, 24, 3, { z: -3, seed: 0.7, state: 1 });
    B.add(K.post, x + 9, G + 133, 2, 15, { z: -4, seed: 0.1, angle: -0.72 });
    const on = ease((k - 0.5) / 0.5);
    (on > 0 ? this.front : B).add(K.skin, x + 21 - 28 * on, G + 118 - 78 * down - 17 * on, 17 - 3 * down - 2 * on, 23, {
      z: on > 0 ? 70 : -1,
      seed: 0.5,
      state: at * 2.3,
      spin: w.rot,
    });
  }
  /** One who was picked before: long and thin, held by the scalp, its feet only brushing the ground. */
  private puppet(
    s: Strung,
    ox: number,
    G: number,
    at: number,
    L: Limbs,
    cord: (x: number, y: number, z?: number, wide?: number) => void,
    hero: number,
  ) {
    const x = s.x + ox,
      y = G + s.y,
      z = 30,
      far = WEAR.deep,
      near = s.own ? WEAR.dark : WEAR.hide,
      side = hero < s.x ? -1 : 1,
      p = s.pain;
    if (s.mode === 'heap' || s.mode === 'free') {
      // Let go: everything folds where it stands. Freed, it also sinks away.
      const k = ease(s.t / 0.28),
        gone = s.mode === 'free' ? ease((s.t - 0.7) / 0.8) : 0,
        w = 1 - gone,
        head: V = [x - 9 * k, y + 34 - 28 * k - gone * 8, z + 2],
        hip: V = [x + 3, y + 21 - 17 * k - gone * 6, z],
        chest: V = [x - 4 * k, y + 29 - 23 * k - gone * 7, z];
      if (w < 0.05) return;
      L.part(hip, 2.6 * w, chest, 3.3 * w, near, 4);
      L.part(chest, 1.4 * w, head, 1.2 * w, WEAR.hide);
      this.head(L, head, w, p, s.own, side, 0.9 * k);
      for (const d of [-1, 1]) {
        const foot: V = [x + 4 + d * 8 * k, y + 1, z + d],
          knee: V = [x + 8 + d * 3, y + 3 + 8 * (1 - k), z + d];
        L.part(hip, 1.7 * w, knee, 1.3 * w, near);
        L.part(knee, 1.3 * w, foot, 0.7 * w, near);
        const hand: V = [x - 12 * k + d * 5, y + 1.5 + 14 * (1 - k), z + 3 * d];
        L.part(chest, 1.3 * w, hand, 0.7 * w, d > 0 ? near : far);
      }
      if (s.mode === 'heap') cord(x - 9 * k, y + 12, 24);
      return;
    }
    const thrown = s.mode === 'fling' ? ease(s.t / 0.12) : 0,
      up = s.mode === 'pull' ? ease(s.t / PULL) : 0,
      limp = max(up, s.mode === 'fling' ? 1 - thrown : 0),
      q = (floor(s.stride * 8) / 8) * PI * 2,
      lean = -2.6 - 3 * thrown * -side,
      jerk = 0.8 * abs(sin(q));
    const top: V = [x + lean * 0.6, y + 43 + jerk, z],
      head: V = [x + lean - 1.5 + side * 5 * thrown, y + 37 + jerk - 2 * limp, z + 4],
      chest: V = [x + lean * 0.6, y + 30 + jerk, z],
      hip: V = [x - side * 7 * thrown, y + 20 + jerk * 0.6 + 4 * thrown, z];
    cord(top[0], top[1] + 1, 24, up > 0 ? 0.8 : 0.55);
    void top;
    L.part([top[0], top[1] + 2, 24], 0.5, [head[0], head[1] + 2, z], 0.5, far);
    L.part(hip, 2.3, chest, 3.5, near, 4);
    L.part([chest[0], chest[1] - 1, z - 1], 3, [hip[0] + 1, hip[1] - 7, z - 2], 1.5, WEAR.rag, 3);
    L.part(chest, 1.3, head, 1.1, WEAR.hide);
    this.head(L, head, 1, p, s.own, side, -0.25 * (1 - thrown));
    for (const d of [-1, 1]) {
      const c = q + (d > 0 ? PI : 0),
        mat = d > 0 ? near : far,
        zz = z + d * 2,
        walk = 1 - max(limp, thrown),
        foot: V = [
          x + cos(c) * 8 * walk + d * 2.2 * limp - side * (9 + d * 4) * thrown,
          y + 1 + max(0, sin(c)) * 5 * walk - 2 * limp + 9 * thrown,
          zz,
        ],
        knee = joint(hip, foot, 11.2, side * -1);
      L.part(hip, 1.9, knee, 1.45, mat, 1);
      L.part(knee, 1.45, foot, 0.75, mat);
      L.part(foot, 0.8, [foot[0] - 3.4, foot[1] - 0.2, zz], 0.5, mat);
      // Its arms hang, until it is thrown: then they are all that matters, and only the nails are hot.
      const swing = cos(c + PI) * 3.4 * walk,
        hand: V = thrown
          ? [x + side * (15 + d * 2), y + 27 + d * 6, zz + 6]
          : [chest[0] - 2.5 + swing + d * 3 * limp, y + 10 + jerk - 1.5 * limp, zz + 4],
        elbow = joint([chest[0], chest[1] + 1, zz], hand, 11.4, side);
      L.part([chest[0], chest[1] + 1, zz], 1.5, elbow, 1.15, mat);
      L.part(elbow, 1.15, hand, 0.8, mat);
      const o = thrown ? atan2(s.to[1] + 15 - s.y - 27, s.to[0] - s.x + side) : -PI / 2;
      for (const e of [-0.45, 0, 0.45]) {
        const v = (o * (thrown ? 0.35 : 1) + (thrown && side < 0 ? PI - 0.7 * 0 : 0)) * 1 + e,
          hx = thrown ? side * cos(e) : cos(v),
          hy = thrown ? sin(e) - 0.25 : sin(v);
        L.part(
          hand,
          0.7,
          [hand[0] + hx * 6.5, hand[1] + hy * 6.5, zz + 5],
          0.3,
          thrown ? WEAR.rag : mat,
          0,
          thrown ? 0.95 : 0,
        );
      }
    }
    void FLING;
  }
  /** A shroud with nothing in it but a blank face of bone. His own keeps the slit of his visor. */
  private head(L: Limbs, at: V, k: number, pain: number, own: boolean, side: number, tip: number) {
    const [x, y, z] = at,
      c = cos(tip),
      s = sin(tip),
      p = (a: number, b: number, q = 0): V => [x + (-a * c - b * s) * 1, y + (-a * s + b * c), z + q];
    void side;
    L.part(p(-1.6, 1.5), 3.3 * k, p(-2.4, -3), 2.3 * k, own ? WEAR.dark : WEAR.deep);
    L.part(p(0.9, 1.4, 2), 2.7 * k, p(1.7, -3.2, 2), 1.35 * k, own ? WEAR.dark : WEAR.bone, 0, pain * 0.2);
    if (own) L.part(p(2.6, 1, 5), 0.6 * k, p(0.4, 1.3, 5), 0.6 * k, WEAR.light, 0, 0.55);
    else L.part(p(2.6, 0.9, 5), 0.75 * k, p(1.4, 0.7, 5), 0.75 * k, WEAR.deep);
  }

  private arm(r: Reach, ox: number, G: number, at: number, L: Limbs) {
    const k = out(r),
      X = r.x + ox,
      Y = G + r.top,
      struck = r.mode === 'strike' ? 1 : 0,
      p = r.pain;
    // Before anything else its fingers feel for the rim, one after the other.
    if (r.mode === 'tell' || (r.mode === 'torn' && r.t < 0.4)) {
      const u = r.mode === 'tell' ? ease(r.t / 0.35) * (1 - ease((r.t - 0.6) / 0.1)) : 1 - r.t / 0.4;
      for (let i = 0; i < 5; i++) {
        const g = ease(u * 2.4 - i * 0.28),
          x = X + (i - 2) * 6.4 + (i === 0 ? -2 : 0),
          tall = [3, 8, 9.5, 8.5, 6][i] * g,
          tap = 1.2 * max(0, sin(at * 13 - i * 1.1)) * g,
          kn: V = [x + 0.8, Y + tall + tap, 9];
        if (g <= 0) continue;
        L.part([x + 0.4, Y - 7, 3], 1.9, kn, 2, WEAR.hide, 1);
        L.part(kn, 1.95, [x - 1.5, Y + tall * 0.35 + tap * 0.4, 13], 1.35, WEAR.hide, 1);
        L.part([x - 1.5, Y + tall * 0.35 + tap * 0.4, 14], 1.1, [x - 2.1, Y - 3 * g, 15], 0.5, WEAR.bone);
      }
      return;
    }
    if (k < 0.03) return;
    const s = spine(r, at, 11).map(([x, y]): V => [x + ox, G + y, 1.5]);
    for (let i = 1; i < s.length; i++) {
      const a = s[i - 1],
        b = s[i],
        u = i / s.length,
        w = 4.1 - 1.9 * u,
        X2 = b[0] - a[0],
        Y2 = b[1] - a[1],
        n = max(0.1, hypot(X2, Y2)),
        nx = -Y2 / n,
        ny = X2 / n;
      L.part(a, w, b, w * 0.8, WEAR.hide, 1, p * 0.15);
      for (const d of [-1, 1])
        L.part(
          [b[0], b[1], 3],
          1.1,
          [b[0] + nx * d * (w + 3) - (X2 / n) * 2, b[1] + ny * d * (w + 3) - (Y2 / n) * 2, 2],
          0.35,
          WEAR.bone,
        );
    }
    const e = s[s.length - 1],
      q = s[s.length - 3],
      a = atan2(e[1] - q[1], e[0] - q[0]),
      shut = struck ? ease((r.t - 0.12) / 0.12) : 0,
      wide = (0.95 - 0.55 * shut) * (r.mode === 'up' ? 0.75 + 0.25 * ease(r.t / 0.4) : 1);
    L.part(e, 3.5, [e[0] + cos(a) * 4, e[1] + sin(a) * 4, 4], 3.9, WEAR.hide);
    for (let i = 0; i < 5; i++) {
      const g = a + ((i - 2) / 2) * wide,
        b = g - Math.sign(i - 2 || 1) * (0.25 + 0.5 * shut),
        l1 = i === 2 ? 11 : 9.5,
        root: V = [e[0] + cos(a) * 3, e[1] + sin(a) * 3, 5],
        mid: V = [root[0] + cos(g) * l1, root[1] + sin(g) * l1, 7],
        tip: V = [mid[0] + cos(b) * 10, mid[1] + sin(b) * 10, 8];
      L.part(root, 1.7, mid, 1.45, WEAR.bone, 0, p * 0.2);
      L.part(
        mid,
        1.45,
        tip,
        0.35,
        struck ? WEAR.rag : WEAR.bone,
        0,
        struck ? 0.95 * (1 - ease((r.t - 0.6) / 0.15)) : p * 0.2,
      );
    }
  }
}
const mats = (() => {
  let own: Float32Array | null = null;
  return () =>
    (own ??= new Float32Array(
      ['#000000', '#15121c', '#3f3530', '#c9bea4', '#5a3a1c', '#17545c', '#5ff2ff', '#0b080d'].flatMap(lin),
    ));
})();
void END;

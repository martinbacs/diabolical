// How the Watcher looks: one shut eye in a crown of bone rays between two masks; then the eye open between them like between two doors; then two eyes that can't agree; then one. Reads the fight, decides nothing.
import type { Mesh } from '../../engine/renderer/Deep';
import type { Strand } from '../../engine/renderer/Renderer';
import { ease } from '../combat';
import type { Marks } from '../Marks';
import {
  ASH,
  brow,
  glance,
  EYE,
  FACE,
  FIRE,
  HALL,
  LAST,
  NAIL,
  STARE,
  TILE,
  TILES,
  WAKE,
  fire,
  middle,
  place,
  pupil,
  slumped,
  targets,
  type Act,
  type Fight,
} from './Watcher';
import { WATCH } from './shape';
import { along } from './waves';
type V3 = [number, number, number];
const { sin, cos, min, max, abs, PI, floor } = Math,
  X = WATCH.x,
  mix = (a: number, b: number, k: number) => a + (b - a) * k,
  k01 = (v: number) => max(0, min(1, v));
export type Lamp = (
  x: number,
  y: number,
  z: number,
  range: number,
  color: 'hot' | 'pale',
  k: number,
  air: number,
) => void;
/** a: leaning to the camera, b: round the upright, c: in the picture. */
const turned = (a: number, b: number, c: number): [V3, V3, V3] => {
  const f = (x: number, y: number, z: number): V3 => {
    [y, z] = [y * cos(a) - z * sin(a), y * sin(a) + z * cos(a)];
    [x, z] = [x * cos(b) + z * sin(b), z * cos(b) - x * sin(b)];
    return [x * cos(c) - y * sin(c), x * sin(c) + y * cos(c), z];
  };
  return [f(1, 0, 0), f(0, 1, 0), f(0, 0, 1)];
};
const RAYS = 18;
/** Where a mask hangs in each phase: from the middle, height, turn, lean in the picture, size. The living one is on the right. */
const WORN: [number, number, number, number, number][] = [
  [FACE.x, FACE.y, 0, 0, 1],
  [74, EYE.y - 2, 0.82, -0.05, 1.05],
  [156, 150, 0.5, -0.38, 0.95],
  [150, -60, 1.2, -1.2, 0.95],
];
/** The two outlines a mask has while nobody has looked at it. */
const OUTLINE: [number, number][] = Array.from({ length: 15 }, (_, i) => {
  const a = (i / 14) * PI * 2 + PI / 2,
    y = sin(a) * 40;
  return [(cos(a) * 28) / (1 + 0.32 * k01(-y / 42)), y];
});
export interface Shown {
  meshes: Mesh[];
  strands: Strand[];
}
/** over: seconds since it has been seen through, 0 before. */
export function watcher(
  f: Fight,
  t: number,
  m: Marks,
  lamp: Lamp,
  see: (x: number, y: number) => { x: number; y: number; k: number },
  /** Where it looks. */
  focus: [number, number] = [X, 24],
  over = 0,
): Shown {
  const out: Mesh[] = [],
    strands: Strand[] = [],
    gone = over > 0 ? ease(over / 2.2) : 0,
    flick = 0.85 + 0.15 * sin(t * 9) * sin(t * 5.3),
    here = 1 - gone,
    woke = f.phase || f.bar >= 0 ? 1 : ease((WAKE - f.wait) / (WAKE - 0.6)),
    sag = slumped(f),
    P = f.phase,
    go = f.phase ? ease(1 - f.change / 1.9) : 1,
    shake = f.pain * 1.5 * sin(t * 90) + (f.change > 1.5 ? 3 * sin(t * 70) : 0);
  const put = (mesh: string, at: V3, a = 0, b = 0, c = 0, k = 1, more: Partial<Mesh> = {}) => {
    const q = turned(a, b, c);
    out.push({
      mesh,
      model: [...q[0].map(v => v * k), 0, ...q[1].map(v => v * k), 0, ...q[2].map(v => v * k), 0, ...at, 1],
      tile: 60,
      dim: 1,
      own: 0.75,
      ...(here < 1 ? { solid: here, fades: true, spread: [22 * gone, 9 * gone, 0] as V3 } : {}),
      ...more,
    });
  };
  const nails = f.attacks.filter(a => a.kind === 'nail'),
    acts = (k: Act['kind']) => f.attacks.filter(a => a.kind === k),
    burn = acts('fire')[0];
  // The eyes: one, or two that drift apart out of the one.
  const eye = (x: number, y: number, k: number, open: number, heat: number, id: number) => {
    const v = k01(open),
      shut = 0.5 * (1 - v) - 0.1 * v,
      e = 0.62 * k,
      Y = y - 9 * sag + 2 * sin(t * 0.8 + id),
      H: [number, number, number, number] = [heat, heat, heat, 1],
      more: Partial<Mesh> = { heat: H, own: 0, tile: 90 },
      X0 = x + shake;
    put(
      'o-socket',
      [X0, Y, 0],
      0.05 * sin(t * 0.6 + id),
      0.05 * sin(t * 0.43 + id),
      0.03 * sin(t * 0.5) + 0.06 * sag * (id ? -1 : 1),
      k,
    );
    {
      const dx = focus[0] - X0,
        dy = focus[1] - Y;
      put(
        'o-ball',
        [X0, Y, 0],
        max(-0.7, min(0.4, Math.atan2(-dy, 150))),
        max(-0.75, min(0.75, Math.atan2(dx, 130))) + 0.02 * sin(t * 2.1 + sin(t * 5.3)),
        0,
        k,
        { heat: [0, 0, 0, 0.35 + 0.75 * heat], tile: 90 },
      );
    }
    put('lid', [X0, Y, 0], shut, 0, 0, e, more);
    put('lid', [X0, Y, 0], shut * 0.8, 0, PI, e, more);
    if (v > 0.05) lamp(X0, Y, 66, 150 * k, 'hot', (1.4 + 2.6 * heat) * v * flick * here, 0.16 + 0.3 * v * heat);
  };
  // Its crown. A ray that has been pulled out is missing until it has grown again.
  const crown = (x: number, y: number, k: number, from: number, to: number, spin: number, id: number) => {
    for (let i = 0; i < RAYS; i++) {
      const u = (i + 0.5) / RAYS + spin / (PI * 2),
        a = u * PI * 2,
        s = sin(a),
        c = cos(a);
      if (cos(a - from) < to) continue;
      const taken = nails.some((n, j) => ((floor(n.x * 7 + j * 5) % RAYS) + RAYS) % RAYS === i),
        long = (0.62 + 0.2 * (i % 2) + 0.1 * sin(i * 2.7)) * k * woke,
        l = 50 * k;
      if (taken) continue;
      const down = -0.55 * sag * sin(a),
        breath = 0.03 * sin(t * 1.3 + i);
      put(
        'o-ray',
        [x + shake + c * l * 1.12, y - 9 * sag + s * l, -16],
        -0.12,
        0,
        a + PI / 2 + breath + down * (c > 0 ? -1 : 1) * 0.5,
        long,
      );
    }
    void id;
  };
  const slow = t * 0.07;
  if (P === 0) {
    const lid =
      woke < 1
        ? 0.12 * sin(t * 23) * ease((woke - 0.5) / 0.3) * ease((1 - woke) / 0.2)
        : 0.05 + 0.05 * sin(t * 0.7) + 0.25 * f.pain;
    eye(X, EYE.y + 16 + 90 * (1 - woke), 0.8, lid, 0.12, 0);
    crown(X, EYE.y + 16 + 90 * (1 - woke), 0.8, 0, -2, slow, 0);
  } else if (P === 1) {
    const k = mix(0.8, 1, go),
      y = mix(EYE.y + 16, EYE.y, go);
    eye(X, y, k, go * (1 - f.lid) * (1 - 0.25 * sag), 0.75 + 0.25 * f.pain, 0);
    crown(X, y, k, 0, -2, slow, 0);
  } else if (P === 2)
    for (const i of [0, 1]) {
      const [px, py] = pupil(i),
        w = burn ? k01(burn.t / burn.warn) : 0,
        know = f.told;
      eye(
        mix(X, px, go),
        mix(EYE.y, py, go),
        mix(1, 0.8, go),
        0.72 + 0.28 * w - 0.2 * sag,
        0.45 + 0.55 * w + 0.2 * know * w,
        i,
      );
      crown(mix(X, px, go), py, 0.8, i ? 0 : PI, -0.15, slow * (i ? 1 : -1) * 0 + 0.06 * sin(t * 0.5), i);
    }
  else {
    const k = mix(0.8, 1.35, go) * (1 + (0.25 * f.into) / LAST.long + 0.5 * gone),
      y = mix(FIRE.y, LAST.y, go);
    if (go < 1)
      for (const s of [-1, 1]) eye(X + s * FIRE.x * (1 - go), FIRE.y, k * (1 - 0.3 * go), 1, 0.7, s > 0 ? 1 : 0);
    else eye(X, y, k, 1, 0.55 + (0.45 * f.into) / LAST.long, 0);
    crown(X, y, k, 0, -2, slow + f.t * 0.02 + 0.5 * (f.into / LAST.long) ** 2, 0);
  }
  // Its two masks.
  const A = WORN[max(0, P - 1)],
    B = WORN[P],
    both = acts('face').find(a => a.both),
    hang = [0, 1, 2, 3, 4].map(i => mix(A[i], B[i], P ? go : 1));
  for (const i of [0, 1]) {
    const s = i ? 1 : -1,
      dead = i === 1,
      left = P === 0 && f.hp[i] <= 0,
      face = acts('face').find(a => a.both || P > 0 || f.real === i || f.real === null),
      sees = face && (face.both || f.real === i || P > 0),
      wind = face && sees ? k01(face.t / face.warn) : 0,
      after = face && face.t > face.warn ? 1 : 0,
      hot = !face ? 0 : dead ? wind ** 2 * (face!.t < face!.warn + 0.5 ? 1 : 0) : wind ** 2 * (after ? 1 : 0.75),
      solid = P === 0 ? f.solid[i] : 1;
    if ((left && f.solid[i] <= 0) || (P === 3 && go >= 1)) continue;
    const [hx, hy, turn, lean, k] = hang,
      up = 110 * (1 - woke),
      fall = P === 0 && f.hp[i] <= 0 ? (1 - f.solid[i]) * 70 : 0,
      x = X + s * hx + shake * (P ? 0.4 : f.real === i ? 1 : 0),
      y = hy + up - fall - 12 * sag + 2.5 * sin(t * 0.9 + i * 2),
      lunge = wind > 0.7 && !after ? (wind - 0.7) / 0.3 : 0;
    const more: Partial<Mesh> =
        solid < 1 && !gone
          ? { solid: max(0.12, solid), spread: [9 * (1 - solid), 4 * (1 - solid), 0], fades: P === 0 && f.real !== i }
          : {},
      tilt = 0.16 * sag * s + 0.03 * sin(t * 0.7 + i),
      nod = 0.1 * lunge + 0.22 * sag - 0.05,
      glow = hot > 0.02 ? { glow: 0.55 * hot * flick } : {};
    put(
      dead ? 'o-dead' : 'o-live',
      [x, y, 18 + 6 * lunge],
      nod,
      s * turn + 0.05 * sin(t * 0.5 + i),
      s * lean + tilt,
      k,
      { ...more, ...glow },
    );
    // The jaw falls, and what it held runs out along the ground.
    if (dead) {
      const ash = acts('ash')[0],
        gape = max(
          after ? k01(1 - (face!.t - face!.warn) / 0.9) : ease(wind) * 0.75,
          ash ? ease(ash.t / ash.warn) : 0,
          0.8 * sag,
          f.pain * 0.3,
        ),
        q = turned(nod, s * turn, s * lean + tilt),
        o: V3 = [0, -10, 0],
        at = [x, y, 18].map((v, j) => v + o[1] * q[1][j] * k) as V3;
      put('o-jaw', at, nod + 0.75 * gape, s * turn, s * lean + tilt, k, { ...more, ...glow });
      if (gape > 0.1 && solid > 0.5) lamp(at[0], at[1] - 14, 60, 80, 'hot', 3 * gape * flick, 0.35 * gape);
    } else if (solid > 0.5) {
      const eyes = max(0.25, hot, sag * 0.3);
      for (const e of [-1, 1]) {
        const ex = x + (e * 11 * cos(turn) + s * 8 * sin(turn)) * k;
        put('ball', [ex, y + 4, 10], 0, 0, 0, 0.14 * k, { heat: [eyes, eyes, eyes, 1], own: 0, tile: 90, ...more });
      }
      lamp(x, y + 4, 62, 85, 'hot', (0.8 + 4 * hot) * flick, 0.12 + 0.4 * hot);
    }
    if (P === 0 && f.hp[i] > 0 && f.solid[i] < 0.98 && woke >= 1)
      strands.push(
        ...along(
          OUTLINE.map(([a, b]) => [x + a, y + b] as [number, number]),
          5 + 3 * sin(t * 1.4 + i * PI),
          12,
          0.95 * (1 - f.solid[i]),
          i * 2.1,
          see,
          min(1, f.seen[i] / 0.12),
        ),
      );
    if (!dead && face?.stare != null) {
      m.beam(...brow(f), face.stare, 0, 7.5, 1);
      m.fire(face.stare, -3, STARE.r - 3, 26, 3);
      lamp(face.stare, 12, 62, 90, 'hot', 4 * flick, 0.5);
    }
  }
  // Nails: out of the crown, over the place where he stood, a moment of stillness, down.
  for (const a of nails) {
    const k = a.t / a.warn,
      u = a.t - a.warn,
      fly = ease(k / 0.42),
      i = ((floor(a.x * 7) % RAYS) + RAYS) % RAYS,
      g = ((i + 0.5) / RAYS) * PI * 2 + slow,
      side = P === 2 ? (a.x > X ? 1 : -1) : 0,
      x0 = X + side * FIRE.x + cos(g) * 56,
      y0 = EYE.y + sin(g) * 50,
      top = 168,
      lift = 10 * ease((k - 0.5) / 0.35),
      drop = ease((k - 0.9) / 0.1) ** 2,
      y = u >= 0 ? 90 - 26 * k01((u - 0.25) / 0.25) : mix(mix(y0, top, fly) + lift, 90, drop),
      x = mix(x0, a.x, fly) + (k > 0.5 && k < 0.9 ? 1.2 * sin(t * 80) * (k - 0.5) : 0),
      turn = mix(g + PI / 2, g > PI * 1.5 ? PI * 2 : g < PI / 2 ? 0 : g + PI / 2 > PI ? PI * 2 : 0, fly),
      sink = k01((u - 0.22) / 0.26);
    put('o-ray', [x, y, 4], 0, t * 0, turn, mix(0.8, 1, fly), {
      glow: u < NAIL.hurts ? 0.9 * k01((k - 0.3) / 0.5) : max(0, 0.5 - u),
      ...(sink > 0 ? { solid: 1 - sink, fades: true, spread: [2, 6, 0] as V3 } : {}),
    });
    if (k > 0.5) lamp(x, max(8, y - 90), 58, 66, 'hot', 3 * k01((k - 0.5) * 3) * max(0, 1 - u * 3), 0.3);
    if (u >= 0 && u < 0.3 && f.phase !== 1)
      for (const s of [-1, 1]) m.fire(a.x + s * (6 + u * 30), -3, 5, 20 * (1 - u / 0.3), s * 5 + 9);
  }
  // Ash: a low burning wave. Before it comes, the ground at that wall begins to smoulder.
  for (const a of f.ash) {
    for (let i = 0; i < 4; i++) m.fire(a.x - a.d * i * 8, -3, 8, [27, 22, 15, 8][i], i * 3 + (a.d > 0 ? 1 : 0));
    lamp(a.x, 10, 60, 70, 'hot', 3 * flick, 0.35);
  }
  const smoulder = (d: number, k: number) => {
    const wall = X - d * (HALL + 6);
    for (let i = 0; i < 3; i++) m.fire(wall + d * i * 7, -3, 6, 5 + 24 * k * (1 - i * 0.25), i * 2 + d + 3);
    lamp(wall, 16, 60, 90, 'hot', 3.5 * k * flick, 0.4 * k);
  };
  for (const a of acts('ash')) if (!a.n) smoulder(a.dir, k01(a.t / a.warn));
  for (const a of acts('face'))
    if (!a.n && (a.both || f.real === 1)) for (const d of [-1, 1]) smoulder(d, k01((a.t / a.warn - 0.35) / 0.65));
  // Fire through both pupils: rings that cross, and on the ground it stands where two crests met.
  if (burn) {
    const u = burn.t - burn.warn,
      w = k01(burn.t / burn.warn),
      stand = u < 0 ? 0.16 * k01((u + 0.7) / 0.6) : k01(u / 0.1) * k01((burn.long - u) / 0.2);
    for (let x = X - HALL + 4; x <= X + HALL - 4; x += 9) {
      const v = fire(f, x);
      if (v > FIRE.deep - 0.12 && stand > 0.02) m.fire(x, -3, 7, 4 + 44 * stand * k01((v - FIRE.deep + 0.12) / 0.5), x);
    }
    if (u < burn.long)
      for (const i of [0, 1]) {
        const [px, py] = pupil(i);
        for (let r = 0; r < 4; r++) {
          const R = ((t * 1.5 + r / 4) % 1) * (py - 6) * (u < 0 ? w : 1);
          if (R < 18) continue;
          const n = 4 + floor(R / 12);
          for (let j = 0; j <= n; j++) {
            const g = -PI / 2 + (j / n - 0.5) * PI * (0.95 - 0.8 * f.told),
              qx = px + cos(g) * R * (1 - 0.5 * f.told),
              qy = py + sin(g) * R;
            if (qy < 6) continue;
            m.bolt(qx, qy, cos(g), sin(g), (u < 0 ? 0.7 : 1.1) + (0.9 * R) / 140);
          }
        }
      }
    if (stand > 0.5)
      for (const x of f.told > 0.5 ? [-FIRE.x, FIRE.x] : [-1, 0, 1].map(i => f.shift + i * FIRE.apart))
        lamp(X + x, 14, 62, 90, 'hot', 2.2 * flick, 0.35);
  }
  // Where it looks when it looks back: pale, it holds the floor and does no harm.
  if (P === 1 && f.lid < 0.9 && f.open <= 0) lamp(f.look, 18, 46, 105, 'pale', 2.6 * (1 - f.lid) * go, 0.5);
  // Bone and horn, and raw flesh where it can be hurt: round an eye that is open. At first only its masks can be hurt: the one that is real has warm skin of its own.
  const at = targets(f)
    .map(([x, y, r]) => [x + shake, y - 9 * sag, 4, r * 1.75] as [number, number, number, number])
    .slice(0, 3);
  for (const q of out)
    if (q.mesh.startsWith('o-') && q.mesh !== 'o-ball' && !q.glow && (P || !/live|dead|jaw/.test(q.mesh)))
      q.quick = { at, cold: 0.75 * here, cord: 7 };
  return { meshes: out, strands };
}
/** The hall's floor: six loose stones while it looks back, before and after that the road goes on. k: how much of the road is there. */
export const stones = (f: Fight): Mesh[] =>
  f.phase !== 1
    ? []
    : f.floor.map((q, i) => ({
        mesh: 'slab',
        model: [TILE / 100 + 0.004, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, middle(i), 0, 0, 1],
        tile: 70,
        solid: q.solid,
        fades: q.keep <= 0,
        spread: [0, 5, 0] as V3,
      }));
/** For admin mode. */
export function hurts(f: Fight): { name: string; x0: number; x1: number; y1: number; coming: boolean }[] {
  const out: ReturnType<typeof hurts> = [],
    add = (name: string, x: number, r: number, y1: number, coming = false) => {
      out.push({ name, x0: x - r, x1: x + r, y1, coming });
    };
  for (const a of f.attacks) {
    const u = a.t - a.warn;
    if (a.kind === 'nail' && u < NAIL.hurts) add('Nail', a.x, NAIL.r + 5, 220, u < 0);
    if (a.kind === 'face') {
      if (a.stare !== null) add('Its burning look', a.stare, STARE.r + 5, 20);
      else if (u < 0 && u > -0.4 && (a.both || f.real === 0)) add('Its burning look', a.x, STARE.r + 5, 220, true);
    }
    if (a.kind === 'fire' && u > -0.5) {
      let from: number | null = null;
      for (let x = X - HALL; x <= X + HALL; x += 2) {
        const on = fire(f, x) > FIRE.deep;
        if (on && from === null) from = x;
        if (from !== null && (!on || x >= X + HALL)) {
          out.push({ name: 'Its fire', x0: from, x1: x, y1: FIRE.high, coming: u < 0 });
          from = null;
        }
      }
    }
  }
  for (const a of f.ash) add('Wave of ash', a.x, ASH.r + 5, ASH.high);
  return out;
}
/** For admin mode: the look itself, as balls. */
export const looks = (f: Fight): [number, number, number][] =>
  f.attacks.flatMap(a =>
    a.stare === null ? [] : glance(f, a.stare).map(([x, y]) => [x, y, STARE.thin] as [number, number, number]),
  );
void abs;
void TILES;
void place;

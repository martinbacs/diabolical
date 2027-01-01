// What the hero's shots have done to the Saint: a map of wounds on every part of his body, and what has come off.
// Only looks. The rules in SaintFight.ts neither read it nor change with it.
import MASKS from './masks.json';
import type { Wound } from '../../engine/renderer/Wounds';
import type { Event } from '../combat';
import type { Limbs } from '../player/Limbs';
import { SAINT, type Pose } from './PelvicSaint';
import { HEART, MOUTH, height, type Fight } from './SaintFight';
/** Texels along each side of a wound map. */
export const SIZE = 128;
/** How deep plain shots can go. Past .93 there is a hole. A hand is a weapon, so it is stripped but never loses its shape. */
const DEEPEST = 204,
  HAND = 150;
/** Bits lying about at once. */
const BITS = 60,
  FALL = 420;
interface Bit {
  x: number;
  y: number;
  vx: number;
  vy: number;
  long: number;
  wide: number;
  turn: number;
  spin: number;
  mat: number;
  t: number;
}
/** A large piece that has come off: the whole sculpture with everything but the piece cut away. */
interface Shard {
  pose: Pose;
  vx: number;
  vy: number;
  spin: number;
  t: number;
}
/** A place where a part gives way. How far inside it a point is, in the sculpture's own units. */
type Break = {
  key: string;
  inside: (x: number, y: number) => number;
  vx: number;
  vy: number;
  spin: number;
};
const jag = (v: number) => 0.05 * Math.sin(v * 17) + 0.035 * Math.sin(v * 41 + 1.3) + 0.02 * Math.sin(v * 83);
/** What each ending costs him: a horn, his ribs on one side, and at last half his face. Outside the teeth, so the falling skull still looks as wide as it crushes. */
export const BREAKS: Break[][] = [
  [{ key: 'skull', inside: (x, y) => Math.min(-x - 0.74 + jag(y), y - 0.42 + jag(x)), vx: -46, vy: 130, spin: 2.1 }],
  [
    {
      key: 'body',
      inside: (x, y) => Math.min(x - 0.52 + jag(y), 0.72 - y + jag(x), y + 1.18 + jag(x + 2), 1.4 - x),
      vx: 60,
      vy: 95,
      spin: -1.5,
    },
    { key: 'skull', inside: (x, y) => Math.min(x - 0.95 + jag(y + 1), y - 0.8 + jag(x)), vx: 70, vy: 150, spin: -2.6 },
  ],
  [{ key: 'skull', inside: (x, y) => -x + jag(y) + 0.02, vx: -38, vy: 120, spin: 1.2 }],
];
export const keyOf = (p: Pose) => (p.piece === 'upper' || p.piece === 'fore' ? p.piece + p.mirror : p.piece);
/** From the stage to the sculpture's own units. */
export const inward = (p: Pose, x: number, y: number): [number, number] => {
  const c = Math.cos(p.angle),
    s = Math.sin(p.angle),
    a = x - p.x,
    b = y - p.y;
  return [((a * c + b * s) / p.scale) * p.mirror, (b * c - a * s) / p.scale];
};
/** Is there anything of this part at a point on the stage? */
export function solid(p: Pose, x: number, y: number) {
  const [a, b] = inward(p, x, y),
    [u, v, w, h] = SAINT[p.piece].box,
    rows = MASKS[p.piece as keyof typeof MASKS],
    n = rows.length,
    i = Math.floor((((a - u) / w) * 0.5 + 0.5) * n),
    j = Math.floor((((b - v) / h) * 0.5 + 0.5) * n);
  return rows[j]?.[i] === '#';
}
/** Which parts a hit at this point belongs to, the likeliest first. The same places the fight says can be hurt. */
export function partsAt(f: Fight, x: number, y: number): { keys: string[]; x: number; y: number } | null {
  let best = 1e9,
    out: { keys: string[]; x: number; y: number } | null = null;
  const at = (cx: number, cy: number, r: number, keys: string[]) => {
    const d = Math.hypot(x - cx, y - cy) - r;
    if (d < best) {
      best = d;
      out = { keys, x: cx, y: cy };
    }
  };
  const hand = (d: number) => at(f.hands[d].x, f.hands[d].y + 8, 20, [`fore${-d}`, `upper${-d}`]);
  const low = height(f);
  at(HEART[0], HEART[1] + low, 22, ['body']);
  if (!f.attacks.some(a => a.kind === 'bite')) at(MOUTH[0], MOUTH[1] + low, 17, ['jaw', 'skull']);
  for (const a of f.attacks) {
    if (a.kind === 'bite') at(a.gap, 66, 34, ['skull', 'jaw']);
    if (a.kind === 'hand' || a.kind === 'toll' || a.kind === 'tide') hand(a.side);
    if (a.kind === 'sweep') {
      hand(-1);
      hand(1);
    }
  }
  return out;
}
export class Flesh {
  wounds: Record<string, Wound> = {};
  bits: Bit[] = [];
  shards: Shard[] = [];
  private seed = 7;
  private kept: Record<string, Uint8Array> = {};
  constructor() {
    for (const k of ['body', 'skull', 'jaw', 'upper1', 'upper-1', 'fore1', 'fore-1'])
      this.wounds[k] = { data: new Uint8Array(SIZE * SIZE), size: SIZE, version: 0, bare: k.startsWith('fore') };
  }
  private random() {
    this.seed = (this.seed * 48271) % 2147483647;
    return this.seed / 2147483647;
  }
  /** Remembers him as he is now, for the next time the hero has to start here again. */
  keep() {
    for (const [k, w] of Object.entries(this.wounds)) this.kept[k] = w.data.slice();
  }
  /** Back to how he was when this part of the fight began. */
  back() {
    for (const [k, w] of Object.entries(this.wounds)) {
      this.kept[k] ? w.data.set(this.kept[k]) : w.data.fill(0);
      w.version++;
    }
    this.bits = [];
    this.shards = [];
  }
  /** A shot has hit. Follows its path into the body until it meets flesh, tears it there, and returns that place. x, y is on the stage. */
  tear(
    poses: Pose[],
    keys: string[],
    e: Event,
    x: number,
    y: number,
    middle: [number, number],
    power = 1,
  ): [number, number] {
    const parts = keys.map(k => poses.find(p => keyOf(p) === k)!).filter(Boolean);
    let dx = e.vx ?? 0,
      dy = e.vy ?? 0;
    const L = Math.hypot(dx, dy) || 1;
    dx /= L;
    dy /= L;
    if (!parts.length) return [x, y];
    const meet = (X: number, Y: number) => parts.find(p => solid(p, X, Y));
    let hit: Pose | undefined,
      X = x,
      Y = y;
    for (let i = 0; i < 30 && !hit; i++) {
      hit = meet(X, Y);
      if (!hit) {
        X += dx * 1.5;
        Y += dy * 1.5;
      }
    }
    // A shot that only brushed the open space around a part is drawn towards its middle.
    for (let i = 0; i <= 20 && !hit; i++) {
      X = x + ((middle[0] - x) * i) / 20;
      Y = y + ((middle[1] - y) * i) / 20;
      hit = meet(X, Y);
    }
    if (!hit) return [x, y];
    const deep = this.random() * this.random() * 16,
      A = X + dx * deep,
      B = Y + dy * deep;
    if (meet(A, B) === hit) {
      X = A;
      Y = B;
    }
    this.gouge(
      hit,
      X,
      Y,
      dx,
      dy,
      (4.6 + 3 * this.random()) * Math.min(1.5, 0.85 + 0.15 * power),
      54 * Math.min(3, power),
    );
    this.spill(X, Y, -dx, -dy, 2 + Math.floor(this.random() * 2));
    return [X, Y];
  }
  /** A ragged crater, longer along the shot. */
  private gouge(p: Pose, x: number, y: number, dx: number, dy: number, r: number, much: number) {
    const w = this.wounds[keyOf(p)],
      [u, v, bw, bh] = SAINT[p.piece].box,
      [cx, cy] = inward(p, x, y),
      [ex, ey] = inward(p, x + dx, y + dy),
      ax = (ex - cx) * p.scale,
      ay = (ey - cy) * p.scale,
      sx = SIZE / (2 * bw),
      sy = SIZE / (2 * bh),
      R = (r * 1.7) / p.scale,
      turn = this.random() * 6.28,
      top = p.piece === 'fore' ? HAND : DEEPEST;
    const i0 = Math.max(0, Math.floor((cx - R - u + bw) * sx)),
      i1 = Math.min(SIZE - 1, Math.ceil((cx + R - u + bw) * sx)),
      j0 = Math.max(0, Math.floor((cy - R - v + bh) * sy)),
      j1 = Math.min(SIZE - 1, Math.ceil((cy + R - v + bh) * sy));
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const a = ((i + 0.5) / sx + u - bw - cx) * p.scale,
          b = ((j + 0.5) / sy + v - bh - cy) * p.scale,
          along = a * ax + b * ay,
          off = b * ax - a * ay,
          g = Math.atan2(off, along) + turn,
          d = Math.hypot(along / 1.45, off) / (r * (1 + 0.22 * Math.sin(g * 3) + 0.14 * Math.sin(g * 7 + turn)));
        if (d < 1) {
          const q = j * SIZE + i,
            now = w.data[q];
          if (now < top) w.data[q] = Math.min(top, now + much * (1 - d * d));
        }
      }
    w.version++;
  }
  /** Bone and meat thrown out of a wound. */
  spill(x: number, y: number, dx: number, dy: number, n: number, force = 1) {
    for (let i = 0; i < n; i++) {
      const a = Math.atan2(dy, dx) + (this.random() - 0.5) * 2.2,
        v = (45 + 95 * this.random()) * force,
        bone = this.random() < 0.45;
      this.bits.push({
        x,
        y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v + 50,
        long: 1.4 + 2.6 * this.random() * force,
        wide: bone ? 0.9 : 1.3,
        turn: a,
        spin: (this.random() - 0.5) * 22,
        mat: bone ? 3 : 4,
        t: 0,
      });
    }
    if (this.bits.length > BITS) this.bits.splice(0, this.bits.length - BITS);
  }
  /** Large pieces come off. Without poses they are simply gone, for a fight that begins later. */
  part(phase: number, poses?: Pose[]) {
    for (const b of BREAKS[phase] ?? []) {
      const w = this.wounds[b.key],
        piece = b.key,
        [u, v, bw, bh] = SAINT[piece].box,
        cut = new Uint8Array(SIZE * SIZE);
      let ox = 0,
        oy = 0,
        n = 0;
      for (let j = 0; j < SIZE; j++)
        for (let i = 0; i < SIZE; i++) {
          const x = u + bw * (((i + 0.5) / SIZE) * 2 - 1),
            y = v + bh * (((j + 0.5) / SIZE) * 2 - 1),
            d = b.inside(x, y),
            q = j * SIZE + i,
            was = w.data[q],
            lost = Math.max(0, Math.min(1, (d + 0.16) / 0.16)),
            left = Math.max(0, Math.min(1, 1 - d / 0.12));
          cut[q] = Math.max(was, left * 255);
          w.data[q] = Math.max(was, lost * 255);
          if (d > 0 && was < 237) {
            ox += x;
            oy += y;
            n++;
          }
        }
      w.version++;
      const p = poses?.find(p => keyOf(p) === b.key);
      if (!p || !n) continue;
      ox /= n;
      oy /= n;
      this.shards.push({
        pose: { ...p, z: p.z + 6, flail: 0, wound: { data: cut, size: SIZE, version: 1 }, pivot: [ox, oy] },
        vx: b.vx,
        vy: b.vy,
        spin: b.spin,
        t: 0,
      });
      const c = Math.cos(p.angle),
        s = Math.sin(p.angle),
        X = ox * p.mirror * p.scale,
        Y = oy * p.scale;
      this.spill(p.x + c * X - s * Y, p.y + s * X + c * Y, b.vx, b.vy, 16, 1.5);
    }
  }
  step(dt: number, ground: number) {
    for (const b of this.bits) {
      b.t += dt;
      if (b.vx === 0 && b.vy === 0) continue;
      b.vy -= FALL * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.turn += b.spin * dt;
      if (b.y < ground + 1 && b.vy < 0) {
        b.y = ground + 1;
        if (b.vy > -90) {
          b.vx = b.vy = 0;
          b.turn = Math.round(b.turn / Math.PI) * Math.PI + 0.15;
        } else {
          b.vy *= -0.35;
          b.vx *= 0.5;
          b.spin *= 0.4;
        }
      }
    }
    this.bits = this.bits.filter(b => b.t < 6 && Math.abs(b.x) < 220);
    for (const s of this.shards) {
      const p = s.pose,
        [a, b] = p.pivot!,
        turn = s.spin * dt,
        arm = (g: number) => {
          const c = Math.cos(g),
            q = Math.sin(g),
            X = a * p.mirror * p.scale,
            Y = b * p.scale;
          return [c * X - q * Y, q * X + c * Y];
        },
        [x0, y0] = arm(p.angle),
        [x1, y1] = arm(p.angle + turn);
      s.t += dt;
      s.vy -= FALL * 0.7 * dt;
      p.x += s.vx * dt + x0 - x1;
      p.y += s.vy * dt + y0 - y1;
      p.angle += turn;
    }
    this.shards = this.shards.filter(s => s.t < 3);
  }
  /** Lays the wounds on the poses that are about to be drawn. */
  dress(poses: Pose[]) {
    for (const p of poses) p.wound = this.wounds[keyOf(p)];
    poses.push(...this.shards.map(s => s.pose));
  }
  draw(F: Limbs) {
    for (const b of this.bits) {
      const k = Math.min(1, (6 - b.t) / 0.8),
        x = Math.cos(b.turn) * b.long * k,
        y = Math.sin(b.turn) * b.long * k;
      F.part([b.x - x, b.y - y, 40], b.wide * k, [b.x + x, b.y + y, 40], b.wide * 0.5 * k, b.mat);
    }
  }
}

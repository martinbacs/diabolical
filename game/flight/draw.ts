// How the flight looks. Reads the rules, never changes them. Lengths as in the rules; the camera turns them into the stage's.
import type { Mesh, Scene } from '../../engine/renderer/Deep';
import { place } from '../colossus/giant';
import { Camera, T as TAN, type V3 } from '../colossus/space';
import { BIKE, HALF, LEGS, OPENS, TIP, gape, hole, own, put, sight, type Flight } from './Flight';
import { ease } from '../combat';
const { sin, cos, max, min, floor, PI, abs } = Math;
export const FILES = Object.fromEntries(
  Object.entries(
    import.meta.glob<string>('../../assets/flight/*.bin', { eager: true, query: '?url', import: 'default' }),
  ).map(([p, u]) => [`flight-${p.split('/').pop()!.replace('.bin', '')}`, u]),
);
/** One length of the shaft. */
const RUN = 240;
/** The bike as carved is a little larger than the room he needs. */
const SIZE = 0.8;
/** How far the star hangs behind his middle, carved. */
const STAR: [number, number] = [-22, -3];
const flat = (x: number, y: number, z: number, a: number, k: V3 = [1, 1, 1]) =>
  place([x, y, z], [cos(a), sin(a), 0], [-sin(a), cos(a), 0], [0, 0, 1], k);
const none: Mesh['heat'] = [0, 0, 0, 0];
/** The same number for the same thing, 0..1. */
const pick = (n: number) => {
  const v = sin(n * 127.1 + 11.7) * 43758.5453;
  return v - floor(v);
};
/** How he holds the bike: eased, so that it leans into what it does. */
export interface Lean {
  tilt: number;
  aim: number;
  lag: number;
}
export const camera = (half: number) => {
  const c = new Camera();
  c.aim(
    { p: [0, 0, 0], t: [1, 0, 0], u: [0, 1, 0], n: [0, 0, 1] },
    { half: HALF, x: 0, y: 0, yaw: 0, pitch: 0, roll: 0 },
    half / 108,
  );
  return c;
};
const scene = (c: Camera, meshes: Mesh[], more: Partial<Scene> = {}): Scene => ({
  meshes,
  pv: c.pv,
  turn: [...c.right, ...c.up, ...c.back],
  eye: c.eye,
  far: c.far,
  unit: 108 / (c.far * TAN),
  lens: TAN,
  sun: [0, 1, 0],
  sunSize: 0,
  fog: [1e6, 1e6 + 1],
  eyes: [0, 0, 0, 0, 0, 0, 0, 0, 0],
  ...more,
});
export function shaft(f: Flight, c: Camera, time: number, lean: Lean): Scene {
  const m: Mesh[] = [],
    a = f.way,
    reach = sight(f) + RUN * 0.9,
    at = (u: number, w: number, z: number, turn: number, k: V3 = [1, 1, 1]) => {
      const [x, y] = put(f, u, w);
      return flat(x, y, z, a + turn, k);
    };
  for (let i = floor((f.far - reach) / RUN); i * RUN < f.far + reach + RUN; i++) {
    const u = i * RUN - f.far;
    if (abs(u) < reach) {
      m.push(
        { mesh: 'flight-wall', model: at(u, -f.room, 0, 0), tile: 120, dim: 0.62, heat: none },
        { mesh: 'flight-wall', model: at(u, f.room, 0, PI), tile: 120, dim: 0.62, heat: none },
      );
    }
  }
  for (let i = floor((f.far * 0.999 - reach) / RUN) - 1; i * RUN < f.far + reach * 1.4 + RUN; i++) {
    const u = i * RUN - f.far;
    if (abs(u) < reach * 1.5)
      m.push({ mesh: 'flight-back', model: at(u, 0, -96, 0), tile: 170, dim: 0.42, heat: none });
  }
  // Chains hang down the screen whatever the shaft does: they tell which way is down before anything falls.
  for (let i = floor((f.far - reach) / 96); i * 96 < f.far + reach; i++) {
    const [x, y] = put(f, i * 96 - f.far + 30 * pick(i), (pick(i + 0.3) * 1.5 - 0.75) * f.room),
      q = 0.05 * sin(time * 1.1 + i) + lean.lag * (0.8 + 0.4 * pick(i * 3)),
      long = 0.7 + 0.7 * pick(i * 7);
    m.push({
      mesh: 'flight-chain',
      model: flat(x, y + 46, -66 - 14 * pick(i * 2), q, [1.15, long, 1.15]),
      tile: 40,
      dim: 0.55,
      heat: none,
    });
  }
  for (const g of f.gates) {
    const u = g.at - f.far,
      w = hole(g, f.room),
      h = gape(g, f.t);
    m.push(
      { mesh: 'flight-gate', model: at(u, w + h, 0, 0), tile: 60, own: 0.55, dim: 1.5, heat: none },
      { mesh: 'flight-gate', model: at(u, w - h, 0, PI), tile: 60, own: 0.55, dim: 1.5, heat: none },
    );
  }
  for (const q of f.foes) {
    const k = q.open > 0 ? 1 - q.open / (q.kind === 'maw' ? OPENS.maw : OPENS.censer) : 0,
      heat: Mesh['heat'] = [0, 0, 0, 0.25 + 1.5 * k + q.pain],
      glow = max(q.pain * 0.8, 0.12 * k),
      more = { heat, tile: 50, own: 1, glow, dim: 1.15 };
    if (q.kind === 'moth') {
      const b = sin(time * 15 + q.seed * 9) > 0,
        face = a + PI;
      m.push({
        mesh: b ? 'flight-moth-a' : 'flight-moth-b',
        model: place(
          [q.x, q.y, 0],
          [cos(face), sin(face), 0],
          [-sin(face) * (cos(face) < -0.5 ? -1 : 1), cos(face) * (cos(face) < -0.5 ? -1 : 1), 0],
          [0, 0.5, 0.86],
          [1.15, 1.15, 1.15],
        ),
        ...more,
        heat: [0, 0, 0, 0.8 + q.pain],
      });
    } else if (q.kind === 'censer') {
      const [x, y] = put(f, q.u - f.far, q.w);
      m.push(
        { mesh: 'flight-chain', model: flat(x, y, 0, q.swing, [1.1, 0.36, 1.1]), tile: 40, dim: 0.9, heat: none },
        { mesh: 'flight-censer', model: flat(q.x, q.y, 0, q.swing, [1 + 0.1 * k, 1 + 0.1 * k, 1]), ...more },
      );
    } else {
      const s = q.w > 0 ? 1 : -1,
        big = 1 + 0.22 * ease(k) * (1 + 0.1 * sin(time * 50));
      m.push({
        mesh: 'flight-maw',
        model: at(q.u - f.far, q.w, 4, s > 0 ? PI : 0, [big, 1.1 - 0.2 * ease(k), big]),
        ...more,
      });
    }
  }
  for (const r of f.wrecks)
    m.push({
      mesh: r.kind === 'moth' ? 'flight-moth-a' : r.kind === 'maw' ? 'flight-maw' : 'flight-censer',
      model: flat(r.x, r.y, 6, r.spin * r.t, [0.95, 0.95, 0.95]),
      tile: 50,
      own: 1,
      dim: 0.35,
      heat: none,
    });
  return scene(c, m, { shaft: true });
}
/** Where his star is, in the rules' lengths. Crushed, it is where he is. */
export function star(f: Flight, lean: Lean): [number, number] {
  const k = f.size * SIZE,
    s = mirrored(f, lean),
    a = lean.tilt;
  return [f.x + (STAR[0] * cos(a) - STAR[1] * s * sin(a)) * k, f.y + (STAR[0] * sin(a) + STAR[1] * s * cos(a)) * k];
}
/** He always sits on the upper side; on the way up and down, his back is to the left. */
const mirrored = (_f: Flight, _l: Lean) => 1;
export function rider(f: Flight, c: Camera, lean: Lean, time: number): Scene | undefined {
  if (f.ward > 0 && f.tip === null && f.ward < 1.45 && sin(time * 38) > 0.45) return undefined;
  const k = f.size * SIZE * (1 + 0.1 * max(0, 1 - f.burst / 0.16)),
    a = lean.tilt,
    cs = cos(a),
    sn = sin(a),
    M: V3 = [k, k, k],
    roll = 0.22 * sin(time * 1.3) * 0.3,
    z: V3 = [0, 0, 1],
    X: V3 = [cs, sn, 0],
    Y: V3 = [-sn * cos(roll), cs * cos(roll), sin(roll)],
    Z: V3 = [sn * sin(roll), -cs * sin(roll), cos(roll)];
  void z;
  const sh: V3 = [f.x + (9 * cs - 22 * sn) * k, f.y + (9 * sn + 22 * cs) * k, 8 * k],
    g = lean.aim,
    turned = cos(g - a) < 0 ? -1 : 1,
    heat: Mesh['heat'] = [1, 1, 1, 1];
  return scene(c, [
    { mesh: 'flight-bike', model: place([f.x, f.y, 0], X, Y, Z, M), tile: 46, own: 0.5, dim: 1.05, heat },
    {
      mesh: 'flight-gun',
      model: place(sh, [cos(g), sin(g), 0], [-sin(g) * turned, cos(g) * turned, 0], [0, 0, 1], M),
      tile: 46,
      own: 0.5,
      dim: 1.05,
      heat,
    },
  ]);
}

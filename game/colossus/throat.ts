// The way down. travel: how far he has fallen.
import type { Mesh } from '../../engine/renderer/Deep';
import { RIB } from './shape';
import { place } from './giant';
import type { V3 } from './space';
/** parts: the knots of a skin or the teeth of a clenched mouth, in the gate's own axes; one with no hp is broken. torn: seconds since a skin burst. */
export interface Gate {
  /** how far down */
  at: number;
  kind: 'gulp' | 'flap' | 'caul' | 'clench' | 'clots' | 'rib' | 'spokes';
  /** seconds until he is there */
  lead?: number;
  angle: number;
  /** how fast it turns, and how it stands when he passes it */
  spin?: number;
  home?: number;
  parts?: { x: number; y: number; hp: number; pain: number }[];
  torn?: number;
  /** how many ribs stand in a turning hoop */
  n?: number;
}
/** How bright what stands in the way is. mesh.frag.glsl knows it by this number and gives it the skin of the walls. */
const WAY = 1.3;
/** How much of a flap's half lies past the middle. */
export const OVER = 36;
/** A rib that stabs out of the wall: how long it takes, and how many seconds before he is there it is all the way out. */
export const STAB = { take: 0.22, early: 0.62 };
/** A rib's root lies this far from the middle when it is out. In the wall, only its point shows: so far from the middle. */
const ROOT = 308,
  POINT = 142;
/** 0 in the wall, 1 all the way out. */
export const stabbed = (lead: number) => Math.max(0, Math.min(1, (STAB.early + STAB.take - lead) / STAB.take));
const wind = (z: number): [number, number] => [
  Math.sin(z * 0.00115) * 150 + Math.sin(z * 0.0031 + 1) * 30,
  Math.cos(z * 0.00093 + 0.6) * 140 + Math.sin(z * 0.0027) * 34,
];
/** How far the throat has bent aside at a depth below him. The same sum is in mesh.vert.glsl. */
export function winding(travel: number, deep: number): [number, number] {
  const a = wind(travel),
    b = wind(travel + 1),
    c = wind(travel + deep);
  return [c[0] - a[0] - (b[0] - a[0]) * deep, c[1] - a[1] - (b[1] - a[1]) * deep];
}
/** The fire in something small moves in small patches. */
const lit = (m: Mesh): Mesh => ({ ...m, tile: 62 });
/** Sinews from a clot outwards, u, v: which way. left: how much of them, when it has burst they have sprung back to the wall. */
function tie(
  g: Gate,
  z: number,
  bend: Mesh['bend'],
  from: [number, number],
  u: number,
  v: number,
  long: number,
  left: number,
): Mesh {
  const c = Math.cos(g.angle),
    s = Math.sin(g.angle),
    x = from[0] + u * long * (1 - left),
    y = from[1] + v * long * (1 - left),
    U = u * c - v * s,
    V = u * s + v * c;
  return {
    mesh: 'tether',
    model: place([x * c - y * s, x * s + y * c, z - 6], [V, -U, 0], [U, V, 0], [0, 0, 1], [1, (long * left) / 200, 1]),
    bend,
    tile: 60,
    dim: WAY,
  };
}
/** One rib and the wound it stands in. It is there like the others, but it trembles, and then it is out. Past him it is pulled back, or it would cover what comes next. */
function stabbing(
  g: Gate,
  z: number,
  angle: number,
  long: number,
  bend: Mesh['bend'],
  time: number,
  lips = 252,
): Mesh[] {
  const lead = g.lead ?? 9,
    k = stabbed(lead) * Math.max(0, Math.min(1, 1.3 + lead / 0.09)),
    near = Math.max(0, Math.min(1, (2.2 - lead) / 1.2)),
    shiver = k ? 0 : near * 4 * Math.sin(time * 70),
    c = Math.cos(angle),
    s = Math.sin(angle),
    X: V3 = [c, s, 0],
    Y: V3 = [-s, c, 0],
    at = (x: number, y: number): V3 => [x * c - y * s, x * s + y * c, z],
    skin = { bend, tile: 80, dim: WAY },
    w = 0.94 + 0.1 * k;
  return [
    {
      mesh: 'rib',
      model: place(
        at(shiver, -ROOT - (300 * long - POINT) * (1 - k) + 14 * near * (1 - k)),
        X,
        Y,
        [0, 0, 1],
        [1.15, long, 1.15],
      ),
      ...skin,
      heat: [1, 1, 1, 0],
    },
    { mesh: 'gash', model: place(at(0, -lips), X, Y, [0, 0, 1], [w, 1, w]), ...skin },
  ];
}
export function gullet(travel: number, gates: Gate[] = [], time = 0): Mesh[] {
  const out: Mesh[] = [],
    bend: [number, number, number, number] = [3, travel, 0, 0],
    first = Math.floor((travel - 500) / RIB);
  for (let i = first; i < first + 14; i++) {
    const a = i * 1.1,
      c = Math.cos(a),
      s = Math.sin(a);
    out.push({
      mesh: 'gullet',
      model: place([0, 0, travel - i * RIB], [c, s, 0], [-s, c, 0]),
      bend,
      tile: 150,
      /* The walls sink into the dark, ring after ring. */
      dim: 0.34 * Math.exp(-Math.max(0, i * RIB - travel) / 2000),
    });
  }
  for (const g of gates)
    if (g.at > travel - 400 && g.at < travel + 3600) {
      const c = Math.cos(g.angle),
        s = Math.sin(g.angle),
        X: V3 = [c, s, 0],
        Y: V3 = [-s, c, 0],
        z = travel - g.at,
        put = (mesh: string, x = 0, y = 0, dz = 0, k: V3 = [1, 1, 1], flip = 1, heat = 1, dim = WAY): Mesh => ({
          mesh,
          model: place(
            [x * c - y * s, x * s + y * c, z + dz],
            [X[0] * flip, X[1] * flip, 0],
            [Y[0] * flip, Y[1] * flip, 0],
            [0, 0, 1],
            k,
          ),
          bend,
          tile: 130,
          dim,
          heat: [1, 1, 1, heat],
        });
      if (g.kind === 'clots')
        for (const p of g.parts!) {
          // Each hangs from the wall in its sinews, the one in the middle from the others. When it has burst a stump is left.
          const r = Math.hypot(p.x, p.y),
            full = p.hp > 0;
          if (r > 1) out.push(tie(g, z, bend, [p.x, p.y], p.x / r, p.y / r, 262 - r, full ? 1 : 0.45));
          else if (full)
            for (const q of g.parts!) {
              const l = Math.hypot(q.x, q.y);
              if (q.hp > 0 && l > 1) out.push(tie(g, z, bend, [0, 0], q.x / l, q.y / l, l, 1));
            }
          if (!full) continue;
          const b = 0.78 + 0.06 * Math.sin(time * 5 + p.x) + 0.2 * p.pain;
          out.push(lit(put('knot', p.x, p.y, 0, [b, b, b * 1.25], 1, 1 + 1.5 * p.pain)));
        }
      else if (g.kind === 'caul') {
        // It strains outwards with every beat; once burst, its rags fly aside.
        const u = g.torn;
        if (u === undefined) {
          out.push(put('caul', 0, 0, 0, [1, 1, 1 + 0.3 * Math.sin(time * 5)]));
          for (const p of g.parts!)
            if (p.hp > 0) {
              const b = 1.4 + 0.12 * Math.sin(time * 9 + p.x) + 0.25 * p.pain;
              out.push(
                lit(
                  put(
                    'knot',
                    p.x,
                    p.y,
                    22 - 46 * (1 - (p.x * p.x + p.y * p.y) / 67600),
                    [b, b, b],
                    1,
                    0.95 + 1.5 * p.pain,
                  ),
                ),
              );
            }
        } else {
          const k = 1 + 0.55 * Math.min(1, u * 5) ** 0.5;
          out.push(put('torn', 0, 0, -40 * Math.min(1, u * 4), [k, k, 1]));
        }
      } else if (g.kind === 'clench') {
        // They stand in gums of the same muscle as the rest of the way.
        out.push(put('gums', 0, 0, -30));
        g.parts!.forEach((p, i) => {
          const up = i % 2 ? -1 : 1,
            jerk = 4 * p.pain * Math.sin(time * 80);
          out.push(put(p.hp > 0 ? 'fang' : 'stump', p.x + jerk, -168 * up, -10 * (i % 2), [1.02, 1.1, 1], up, 0));
        });
      } else if (g.kind === 'flap') out.push(put('flap', 0, OVER));
      else if (g.kind === 'rib') out.push(...stabbing(g, z, g.angle, 1.3, bend, time));
      else if (g.kind === 'spokes') {
        // A hoop of the throat itself that turns, with the ribs in it.
        out.push(put('gums', 0, 0, -34, [1.16, 1.16, 1]));
        for (let i = 0; i < g.n!; i++)
          out.push(...stabbing(g, z, g.angle + (i / g.n!) * 2 * Math.PI, 1.04, bend, time + i, 214));
      } else out.push(put(g.kind));
    }
  return out;
}

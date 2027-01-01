// The way down. travel: how far he has fallen.
import type { Mesh } from '../../engine/renderer/Deep';
import { RIB } from './shape';
import { place } from './giant';
import type { V3 } from './space';
/** parts: the knots of a skin or the teeth of a clenched mouth, in the gate's own axes; one with no hp is broken. torn: seconds since a skin burst. */
export interface Gate {
  /** how far down */
  at: number;
  kind: 'gulp' | 'flap' | 'caul' | 'clench' | 'clots' | 'rib' | 'gush';
  /** seconds until he is there */
  lead?: number;
  angle: number;
  /** how fast it turns, and how it stands when he passes it */
  spin?: number;
  home?: number;
  parts?: { x: number; y: number; hp: number; pain: number }[];
  torn?: number;
}
/** How much of a flap's half lies past the middle. */
export const OVER = 36;
/** A rib that stabs out of the wall: how long it takes, and how many seconds before he is there it is all the way out. */
export const STAB = { take: 0.22, early: 0.62 };
/** 0 in the wall, 1 all the way out. */
export const stabbed = (lead: number) => Math.max(0, Math.min(1, (STAB.early + STAB.take - lead) / STAB.take));
const wind = (z: number): [number, number] => [
  Math.sin(z * 0.00115) * 330 + Math.sin(z * 0.0031 + 1) * 70,
  Math.cos(z * 0.00093 + 0.6) * 300 + Math.sin(z * 0.0027) * 80,
];
/** How far the throat has bent aside at a depth below him. The same sum is in mesh.vert.glsl. */
export function winding(travel: number, deep: number): [number, number] {
  const a = wind(travel),
    b = wind(travel + 1),
    c = wind(travel + deep);
  return [c[0] - a[0] - (b[0] - a[0]) * deep, c[1] - a[1] - (b[1] - a[1]) * deep];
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
      dim: 0.45,
    });
  }
  for (const g of gates)
    if (g.at > travel - 400 && g.at < travel + 3600) {
      const c = Math.cos(g.angle),
        s = Math.sin(g.angle),
        X: V3 = [c, s, 0],
        Y: V3 = [-s, c, 0],
        z = travel - g.at,
        put = (mesh: string, x = 0, y = 0, dz = 0, k: V3 = [1, 1, 1], flip = 1, heat = 1, dim = 1.3): Mesh => ({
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
          if (p.hp > 0) {
            const b = 0.78 + 0.06 * Math.sin(time * 5 + p.x) + 0.2 * p.pain;
            out.push(put('knot', p.x, p.y, 0, [b, b, b * 1.25], 1, 1.2 + 1.5 * p.pain));
          }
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
                put('knot', p.x, p.y, 22 - 46 * (1 - (p.x * p.x + p.y * p.y) / 67600), [b, b, b], 1, 1 + 1.5 * p.pain),
              );
            }
        } else {
          const k = 1 + 0.55 * Math.min(1, u * 5) ** 0.5;
          out.push(put('torn', 0, 0, -40 * Math.min(1, u * 4), [k, k, 1]));
        }
      } else if (g.kind === 'clench') {
        /* They stand in gums, a ring of the same muscle as the rest of the way. */ out.push(
          put('iris', 0, 0, -30, [1.75, 1.75, 1]),
        );
        g.parts!.forEach((p, i) => {
          const up = i % 2 ? -1 : 1,
            jerk = 4 * p.pain * Math.sin(time * 80);
          out.push(
            put('fang', p.x + jerk, -168 * up, -10 * (i % 2), p.hp > 0 ? [1.02, 1.1, 1] : [1.02, 0.2, 1], up, 0),
          );
        });
      } else if (g.kind === 'flap') out.push(put('flap', 0, OVER));
      else if (g.kind === 'rib') {
        // It stands in the wall like the others, but it trembles, and then it is out.
        const lead = g.lead ?? 9,
          k =
            stabbed(lead) *
            Math.max(0, Math.min(1, 1.3 + lead / 0.09)) /* past him it's pulled back, or it would cover the next one */,
          near = Math.max(0, Math.min(1, (2.2 - lead) / 1.2)),
          shiver = k ? 0 : near * 5 * Math.sin(time * 70),
          m = put('fang', shiver, -310, 0, [0.72 + 0.28 * k, 0.5 + 0.06 * near + 0.79 * k, 0.72 + 0.28 * k], 1, 0);
        m.keen = Math.max(0.35 * near, k);
        out.push(m);
        const w = 1.45 + 0.25 * k;
        out.push({
          ...put('teat'),
          model: place([290 * s, -290 * c, z], Y, [-X[0], -X[1], 0], [0, 0, 1], [0.95, w, w]),
        }); // the lips of the wound it comes out of
      } else if (g.kind === 'gush')
        for (const side of [1, -1]) {
          const b = 1 + 0.06 * Math.sin(time * 9 + side);
          out.push(put('teat', -282 * side, 0, 0, [1, b, b], side, 1, 1.35));
        }
      else out.push(put(g.kind));
    }
  return out;
}

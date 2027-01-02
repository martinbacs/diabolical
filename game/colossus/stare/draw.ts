// Where the great eye, its lids and the spires are. Reads the rules, never changes them.
import type { Mesh } from '../../../engine/renderer/Deep';
import { clamp, ease } from '../../combat';
import * as Giant from '../giant';
import { HALO_Y, RING, TILE, TILES } from '../shape';
import { HEAD, add, onHalo, sub, type Camera, type V3 } from '../space';
import { BALL, EVERY, R, SPIRE } from './shape';
import { STANDS, type Stare } from './rules';
const { sin, cos, exp, max } = Math;
export const FILES: Record<string, string> = {
  ...Giant.FILES,
  ...Object.fromEntries(
    Object.entries(
      import.meta.glob<string>('../../../assets/stare/*.bin', {
        eager: true,
        query: '?url',
        import: 'default',
      }),
    ).map(([p, u]) => [p.split('/').pop()!.replace('.bin', ''), u]),
  ),
};
/** How the great eye is: how far its lids are torn open (0 shut, 1 as wide as they go), where it looks, its pupil, how hot it is. */
export interface Great {
  open: number;
  look: [number, number];
  pupil: number;
  split: number;
  heat: number;
}
const axes = (h: Giant.Head, f: (p: V3) => V3 = p => p): [V3, V3, V3] => {
  const o = Giant.onHead(h, [0, 0, 0]);
  return [
    sub(Giant.onHead(h, f([1, 0, 0])), o),
    sub(Giant.onHead(h, f([0, 1, 0])), o),
    sub(Giant.onHead(h, f([0, 0, 1])), o),
  ];
};
/** A point of the ball, turned that far to the side and up. */
export const onBall = (h: Giant.Head, [a, b]: [number, number]): V3 =>
  Giant.onHead(h, [BALL[0] + R * sin(a) * cos(b), BALL[1] + R * sin(b), BALL[2] + R * cos(a) * cos(b)]);
/** Which way it has to look for its pupil to stand at a place of the picture. */
export function aimed(h: Giant.Head, cam: Camera, x: number, y: number): [number, number] {
  const q: [number, number] = [0, 0];
  for (let i = 0; i < 12; i++) {
    const p = cam.see(onBall(h, q)),
      k = p.k * R * 0.9;
    q[0] = clamp(q[0] + (x - p.x) / k, -1.1, 1.1);
    q[1] = clamp(q[1] + (y - p.y) / k, -0.9, 0.9);
  }
  return q;
}
export function great(h: Giant.Head, g: Great): Mesh[] {
  const c = Giant.onHead(h, BALL),
    k = R / 49,
    roll = (a: number) => axes(h, ([x, y, z]) => [x, y * cos(a) - z * sin(a), y * sin(a) + z * cos(a)]) as [V3, V3, V3],
    heat: [number, number, number, number] = [g.heat, g.heat, g.heat, 0.5];
  return [
    {
      mesh: 'ball',
      model: Giant.place(c, ...axes(h), [k, k, k]),
      heat,
      look: [g.look[0], g.look[1], g.pupil, g.split],
      tile: 400,
      boss: 1,
    },
    {
      mesh: 'great-up',
      model: Giant.place(c, ...roll(-0.74 * g.open)),
      heat,
      tile: 130,
      boss: 1,
    },
    {
      mesh: 'great-low',
      model: Giant.place(c, ...roll(0.52 * g.open)),
      heat,
      tile: 130,
      boss: 1,
    },
  ];
}
export function halo(): Mesh[] {
  return Array.from({ length: TILES }, (_, i) => ({
    mesh: 'halo',
    model: Giant.place([i * TILE, HEAD[1] + HALO_Y, 0]),
    bend: [2, RING, HEAD[0], HEAD[2]] as [number, number, number, number],
    tile: 120,
  }));
}
/** The spires on his side are those of the rules; round the back they only stand there. */
export function spires(r: Stare, t: number, all: boolean): Mesh[] {
  const out: Mesh[] = [],
    put = (mesh: string, x: number, lean: number, k: number, more: Partial<Mesh>) => {
      const q = onHalo(x),
        u = add([q.u[0] * cos(lean), q.u[1] * cos(lean), q.u[2] * cos(lean)], q.t, sin(lean)),
        s = add([q.t[0] * cos(lean), q.t[1] * cos(lean), q.t[2] * cos(lean)], q.u, -sin(lean));
      out.push({
        mesh,
        model: Giant.place(add(q.p, q.n, -SPIRE.back), s, u, q.n, [1, k, 1]),
        /* a trace over 1, by which its gaze knows what throws a shadow */
        boss: 2.2,
        tile: 46,
        ...more,
      });
    };
  for (const s of r.spires) {
    const shake = s.t < 0.5 ? 0.03 * sin(s.t * 70) * (1 - s.t * 2) : 0,
      worn = STANDS - s.hp;
    if (s.hp > 0) put('spire', s.x, s.lean + shake, 1, { dim: 1 - 0.3 * worn });
    else {
      put('snag', s.x, 0, 1, { dim: 0.35, boss: 0 });
      if (s.t < 1.4)
        put('spire', s.x, s.lean + 1.7 * ease(s.t / 1.1) ** 2 * (s.i % 2 ? 1 : -1), 1, { dim: 0.3, boss: 0 });
    }
  }
  if (all) for (let i = 7; i < TILES / EVERY - 7; i++) put('spire', (i + 0.5) * EVERY * TILE, 0.06 * sin(i * 7), 1, {});
  void t;
  void exp;
  void max;
  return out;
}

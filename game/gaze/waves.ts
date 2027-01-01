// How the zone's creatures look while nobody has looked at them: as a wave. It only draws; Room.ts decides.
// One wave runs through every place a creature might be in and swells where it is most likely, so the highest swell is the best place to look. A look tightens it; when it collapses, all of it rushes into the body.
import type { Strand } from '../../engine/renderer/Renderer';
import type { Spot, Stray } from './Room';
const { sqrt, atan2, hypot, min, max, abs } = Math;
/** Half the length of a swell, how high the likeliest one could swing, and the wavelength: unwatched, and just before it breaks. */
export const SWELL = { half: 40, high: 29, long: 15, tight: 6 };
interface Swell {
  x: number;
  y: number;
  high: number;
  focus: number;
  at: Spot | null;
  born: number;
}
interface Song {
  swells: Swell[];
  seed: number;
  /** Where the body stands, once there is one. */
  into: [number, number] | null;
  t: number;
}
export class Waves {
  private songs = new Map<number, Song>();
  private time = 0;
  step(dt: number, strays: Stray[]) {
    this.time += dt;
    const seen = new Set<number>();
    for (const f of strays) {
      seen.add(f.id);
      let s = this.songs.get(f.id);
      if (!s) {
        if (f.state !== 'ghost') continue;
        this.songs.set(f.id, (s = { swells: [], seed: f.id * 2.399, into: null, t: 0 }));
      }
      if (f.state === 'ghost') {
        s.into = null;
        const sum = f.spots.reduce((a, q) => a + q.p, 0);
        for (const q of f.spots) {
          let w = s.swells.find(v => v.at === q);
          if (!w) s.swells.push((w = { x: f.x || q.x, y: f.y + 20, high: 0, focus: 0, at: q, born: 0 }));
          w.born += dt;
          const go = min(1, dt * (w.born < 0.7 ? 7 : 30));
          w.x += (q.x - w.x) * go;
          w.y += (q.y + 21 - w.y) * go;
          w.high += (SWELL.high * sqrt(q.p / sum) - w.high) * min(1, dt * 6);
          w.focus += (min(1, q.seen / 0.12) - w.focus) * min(1, dt * 22);
        }
        for (const w of s.swells) if (w.at && !f.spots.includes(w.at)) w.at = null;
      } else if (!s.into) {
        s.into = [f.x, f.y + 20];
        for (const w of s.swells) w.at = null;
      }
    }
    for (const [id, s] of this.songs) {
      s.t += dt;
      for (const w of s.swells)
        if (!w.at) {
          if (s.into) {
            const go = min(1, dt * 15);
            w.x += (s.into[0] - w.x) * go;
            w.y += (s.into[1] - w.y) * go;
            w.focus = min(1, w.focus + dt * 9);
          }
          w.high -= w.high * min(1, dt * (s.into ? 9 : 13)) + dt * 4;
        }
      s.swells = s.swells.filter(w => w.at || w.high > 0.4);
      if (!s.swells.length && (!seen.has(id) || s.into)) this.songs.delete(id);
    }
  }
  /** see: from the road's plane to the stage, with how large things are there. */
  strands(see: (x: number, y: number) => { x: number; y: number; k: number }): Strand[] {
    const out: Strand[] = [];
    for (const s of this.songs.values()) {
      const l = [...s.swells].sort((a, b) => a.x - b.x);
      // The string between two places: hardly there, but it is one creature, not three.
      for (let i = 1; i < l.length; i++) {
        const a = l[i - 1],
          b = l[i],
          p = see(a.x, a.y),
          q = see(b.x, b.y),
          d = hypot(q.x - p.x, q.y - p.y);
        if (d > 6)
          out.push({
            x: (p.x + q.x) / 2,
            y: (p.y + q.y) / 2,
            half: d / 2,
            high: min(3, a.high * 0.22) * p.k,
            end: min(3, b.high * 0.22) * q.k,
            angle: atan2(q.y - p.y, q.x - p.x),
            long: SWELL.long * p.k,
            string: true,
            focus: max(a.focus, b.focus) * 0.5,
            phase: 0,
            bright: 0.5 * min(1, min(a.high, b.high) / 6),
            seed: s.seed,
          });
      }
      for (const w of l) {
        const p = see(w.x, w.y);
        out.push({
          x: p.x,
          y: p.y,
          half: SWELL.half * (1 - 0.45 * w.focus) * p.k,
          high: w.high * (1 + 0.15 * w.focus) * p.k,
          end: 0,
          angle: 0,
          long: (SWELL.long + (SWELL.tight - SWELL.long) * w.focus) * p.k,
          string: false,
          focus: w.focus,
          phase: 0,
          bright: min(1, w.high / 5) * (0.55 + (0.55 * w.high) / SWELL.high),
          seed: s.seed,
        });
      }
    }
    return out;
  }
}
/** A wave along a bent line, such as an arm that has not decided which blow it is. */
export function along(
  line: [number, number][],
  high: number,
  long: number,
  bright: number,
  seed: number,
  see: (x: number, y: number) => { x: number; y: number; k: number },
  focus = 0,
): Strand[] {
  const out: Strand[] = [];
  let run = 0;
  for (let i = 1; i < line.length; i++) {
    const p = see(...line[i - 1]),
      q = see(...line[i]),
      d = hypot(q.x - p.x, q.y - p.y),
      n = line.length - 1,
      swing = (k: number) => high * p.k * (0.25 + 0.75 * Math.sin(Math.PI * min(1, k * 1.15 + 0.02)));
    if (d < 0.5) continue;
    out.push({
      x: (p.x + q.x) / 2,
      y: (p.y + q.y) / 2,
      half: d / 2,
      high: abs(swing((i - 1) / n)),
      end: abs(swing(i / n)),
      angle: atan2(q.y - p.y, q.x - p.x),
      long: long * p.k,
      string: true,
      focus,
      phase: (run * 6.2832) / (long * p.k),
      bright,
      seed,
    });
    run += d;
  }
  return out;
}

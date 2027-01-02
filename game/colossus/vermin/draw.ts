// The light and the blood of the giant's vermin. Their bodies are in bodies.ts. Nothing drawn here points at a place: only their own bodies do.
import type { Blood } from '../../Blood';
import type { Foe } from '../../enemies/Brood';
import { LEVELS, ease, type Level } from '../../combat';
import { BLISTER } from './Vermin';
import { CANTOR, GLUTTON, TWIN, mate, moons, rope } from './Stars';
const { sin, cos } = Math;
/** How strongly its own light burns: 1 when it is about to strike. */
export function menace(f: Foe): number {
  if (f.kind === 'tick')
    return f.mode === 'clench' ? ease(f.t / 0.3) : f.mode === 'burst' ? 1 : f.mode === 'dive' ? 0.6 : 0;
  if (f.kind === 'lavabat' || f.kind === 'swift') return f.mode === 'swell' ? 0.9 : 0;
  if (f.kind === 'cantor') return f.mode === 'throw' ? 0.8 : 0;
  if (f.kind === 'glutton')
    return f.mode === 'gape' ? ease(f.t / 0.4) : f.mode === 'inhale' || f.mode === 'full' ? 1 : 0;
  if (f.kind === 'twin') return 0;
  if (f.kind === 'sty') return f.mode === 'open' ? ease(f.t / 0.5) : f.mode === 'stare' ? 1.2 : 0;
  if (f.kind === 'lash') return f.mode === 'rear' || f.mode === 'crack' ? ease(f.t / 0.3) : 0;
  if (f.kind === 'molar') return f.mode === 'crouch' || f.mode === 'leap' ? 0.8 : 0;
  if (f.kind === 'blister') return f.mode === 'float' ? ease((f.n - BLISTER.every * 0.8) / 0.4) * 0.7 : 0;
  return f.mode === 'coil' || f.mode === 'lock' || f.mode === 'open' || f.mode === 'tear' ? ease(f.t / 0.3) : 0;
}
/** The blood that they handle: what a sty looks at boils up, a cantor's drops, the rope between two imps, what a glutton drinks. */
export function bleed(foes: readonly Foe[], g: Blood, t: number, level: Level = 'normal') {
  for (const f of foes) {
    if (f.kind === 'sty' && f.mode === 'stare') {
      const s = f.vx;
      g.spout(f.aim[0], -2, 7, 21 + 3 * sin(t * 21), f.id);
      for (let i = 1; i < 4; i++)
        if ((f.aim[0] - s * i * 13 - f.x) * f.dir > 12) g.spout(f.aim[0] - s * i * 13, -2, 5, 11 - i * 3, f.id + i * 3);
    }
    if (f.kind === 'blister' && f.mode === 'float') {
      const L = LEVELS[level],
        k = (f.n - BLISTER.every * (0.5 + 0.55 * L.rest)) / (BLISTER.swell * L.warn);
      if (k > 0.1) g.clot(f.x + f.dir * 3 * (1 - k), f.y - 12 - 6 * k * k, BLISTER.drop * k, k, false, f.id);
    } // It gathers in its jaws before it falls.
    if (f.kind === 'cantor') {
      for (const q of moons(f)) g.clot(q.x, q.y, CANTOR.size * 0.8, q.drawn, false, f.id * 3 + q.i);
      if (f.mode === 'drink') g.stream(f.x, 0, f.x, f.y - 26, 2.6, 0.6, f.id);
    }
    if (f.kind === 'twin') {
      const m = mate(f, foes);
      if (m && f.x < m.x) {
        const { points: p, heat } = rope(f, m);
        for (let i = 0; i < p.length - 1; i++)
          g.stream(p[i][0], p[i][1], p[i + 1][0], p[i + 1][1], TWIN.r * (0.6 + 0.5 * heat), heat - 1, f.id);
      }
    }
    if (f.kind === 'glutton' && f.mode === 'inhale')
      for (let i = 0; i < 16; i++) {
        const c = (t * 1.4 + i * 0.618) % 1,
          r = (1 - c) * (1 - c) * 120 + 10,
          a = ((i * 2.4) % 1.7) - 0.85,
          x = f.x + f.dir * (12 + r * cos(a)),
          y = f.y + GLUTTON.mouth + r * sin(a) * 0.7;
        if (y > 2) g.drop(x, y, -f.dir * cos(a) * 260, -sin(a) * 180, 1.3 + 1.2 * c, f.id * 7 + i);
      }
  }
}

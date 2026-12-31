// The light and the fire of the giant's vermin. Their bodies are in bodies.ts. Nothing drawn here points at a place: only their own bodies do.
import type { Marks } from '../../Marks'; import type { Foe } from '../../enemies/Brood'; import { ease } from '../../combat'; import { BLISTER } from './Vermin';
const { sin } = Math;
/** How strongly its own light burns: 1 when it is about to strike. */
export function menace(f: Foe): number {
  if (f.kind === 'tick') return f.mode === 'clench' ? ease(f.t / .3) : f.mode === 'burst' ? 1 : f.mode === 'dig' ? .15 : 0; if (f.kind === 'sty') return f.mode === 'open' ? ease(f.t / .5) : f.mode === 'stare' ? 1.2 : 0;
  if (f.kind === 'lash') return f.mode === 'rear' || f.mode === 'crack' ? ease(f.t / .3) : 0; if (f.kind === 'molar') return f.mode === 'crouch' || f.mode === 'leap' ? .8 : 0; if (f.kind === 'blister') return f.mode === 'float' ? ease((f.n - BLISTER.every * .8) / .4) * .7 : 0;
  return f.mode === 'coil' || f.mode === 'lock' || f.mode === 'open' || f.mode === 'tear' ? ease(f.t / .3) : 0;
}
/** The ground that a sty is looking at. */
export function burn(f: Foe, m: Marks, t: number) { if (f.kind === 'sty' && f.mode === 'stare') { const s = f.vx; m.fire(f.aim[0], -2, 11, 30 + 4 * sin(t * 21), f.id); for (let i = 1; i < 4; i++) if ((f.aim[0] - s * i * 13 - f.x) * f.dir > 12) m.fire(f.aim[0] - s * i * 13, -2, 8, 13 - i * 3, f.id + i * 3); } }

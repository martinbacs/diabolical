// What a player would try on seeing each of the giant's vermin strike. For the tests, and for filming.
import type { Colossus } from '../game/colossus/Colossus'; import { ARENA } from '../game/colossus/Climb'; import type { Foe } from '../game/enemies/Brood'; import { LASH } from '../game/colossus/vermin/Vermin'; import type { Keys } from '../game/player/Hero'; import type { Kind } from '../game/zone/level';
const X = ARENA.x;
const away = (w: Colossus, x: number): Keys => { const side = Math.abs(w.hero.x - x) < 3 ? (x > X ? -1 : 1) : w.hero.x > x ? 1 : -1, s = w.hero.x > X + 140 ? -1 : w.hero.x < X - 140 ? 1 : side; return s > 0 ? { right: true } : { left: true }; };
export const ANSWERS: Partial<Record<Kind, (w: Colossus, f: Foe, i: number) => Keys>> = {
  tick: (w, f) => { if (f.mode !== 'clench' && f.mode !== 'burst') { way = null; return {}; } return way ??= away(w, f.x); },
  sty: (w, f) => { const d = Math.abs(w.hero.x - f.aim[0]); return { jump: f.mode === 'stare' && (d < 34 || !w.hero.grounded && w.hero.vy > 0) }; },
  lash: (w, f) => f.mode === 'crack' || f.mode === 'rear' && f.t > LASH.rear * .5 ? f.n ? { down: true } : { jump: f.mode === 'crack' || !w.hero.grounded } : {},
  molar: (w, f) => { const dx = f.x - w.hero.x; if (w.bolts.some(b => Math.abs(b.x - w.hero.x) < 40 && Math.sign(w.hero.x - b.x) === Math.sign(b.vx)) || !w.hero.grounded && w.hero.vy > 0) return { jump: true }; if (f.mode === 'leap') return Math.sign(dx) === Math.sign(f.vx) || Math.abs(f.vx) < 9 ? {} : dx > 0 ? { right: true } : { left: true }; return f.mode === 'walk' && Math.abs(dx) < 60 ? away(w, f.x) : {}; },
  blister: w => { const b = w.bolts.filter(b => Math.abs(b.x - w.hero.x) < 22 && b.y > 0).sort((a, b) => a.y - b.y)[0]; return b ? away(w, b.x) : {}; },
};
let way: Keys | null = null;

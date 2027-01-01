// What a player would try on seeing each of the giant's vermin strike. For the tests, and for filming.
import type { Colossus } from '../game/colossus/Colossus';
import { ARENA } from '../game/colossus/Climb';
import type { Foe } from '../game/enemies/Brood';
import { LASH } from '../game/colossus/vermin/Vermin';
import type { Keys } from '../game/player/Hero';
import type { Kind } from '../game/zone/level';
const X = ARENA.x;
const away = (w: Colossus, x: number): Keys => {
  const side = Math.abs(w.hero.x - x) < 3 ? (x > X ? -1 : 1) : w.hero.x > x ? 1 : -1,
    s = w.hero.x > X + 140 ? -1 : w.hero.x < X - 140 ? 1 : side;
  return s > 0 ? { right: true } : { left: true };
};
export const ANSWERS: Partial<Record<Kind, (w: Colossus, f: Foe, i: number) => Keys>> = {
  tick: (w, f) => {
    if (f.mode !== 'clench' && f.mode !== 'burst') {
      way = null;
      return {};
    }
    return (way ??= away(w, f.x));
  },
  sty: (w, f) => {
    const d = Math.abs(w.hero.x - f.aim[0]);
    return { jump: f.mode === 'stare' && (d < 34 || (!w.hero.grounded && w.hero.vy > 0)) };
  },
  lash: (w, f) =>
    f.mode === 'crack' || (f.mode === 'rear' && f.t > LASH.rear * 0.5)
      ? f.n
        ? { down: true }
        : { jump: f.mode === 'crack' || !w.hero.grounded }
      : {},
  molar: (w, f) => {
    const dx = f.x - w.hero.x;
    if (
      w.bolts.some(b => Math.abs(b.x - w.hero.x) < 40 && Math.sign(w.hero.x - b.x) === Math.sign(b.vx)) ||
      (!w.hero.grounded && w.hero.vy > 0)
    )
      return { jump: true };
    if (f.mode === 'leap')
      return Math.sign(dx) === Math.sign(f.vx) || Math.abs(f.vx) < 9 ? {} : dx > 0 ? { right: true } : { left: true };
    return f.mode === 'walk' && Math.abs(dx) < 60 ? away(w, f.x) : {};
  },
  blister: w => {
    const b = w.bolts.filter(b => Math.abs(b.x - w.hero.x) < 22 && b.y > 0).sort((a, b) => a.y - b.y)[0];
    return b ? away(w, b.x) : {};
  },
  cantor: w => dodge(w) ?? {},
  twin: (w, f) => {
    const s = (0.5 - f.from[0]) * f.vy,
      d = w.hero.x - f.aim[1];
    return {
      jump: f.mode === 'walk' && ((s > 0 && s < 0.32) || (!w.hero.grounded && w.hero.vy > 0)),
      left: f.mode === 'walk' && d > 14,
      right: f.mode === 'walk' && d < -14,
    };
  },
  glutton: (w, f) => {
    if (f.mode === 'inhale')
      return Math.abs(w.hero.x - f.x) > 62 ? {} : f.x > w.hero.x ? { left: true } : { right: true };
    /* What it throws up flies over whoever stands close under its chin. */ const d = Math.abs(w.hero.x - f.x),
      to: Keys = f.x > w.hero.x ? { right: true } : { left: true };
    return d < 44 ? away(w, f.x) : d > 58 ? to : {};
  },
};
/** Which way to go so that nothing in the air touches him: he looks a second ahead along each. Null when he may do as he likes. */
export function dodge(w: Colossus): Keys | null {
  const h = w.hero,
    ways: [Keys, number, boolean][] = [
      [{}, 0, false],
      [{ left: true }, -105, false],
      [{ right: true }, 105, false],
      [{ jump: true }, 0, true],
      [{ left: true, jump: true }, -105, true],
      [{ right: true, jump: true }, 105, true],
    ],
    clear = (v: number, up: boolean) => {
      for (let t = 0.03; t < 1.2; t += 0.03) {
        const x = Math.max(X - 160, Math.min(X + 160, h.x + v * t)),
          y = Math.max(0, h.grounded ? (up ? 286 * t - 310 * t * t : 0) : h.y + h.vy * t - 310 * t * t);
        if (
          w.bolts.some(b => {
            const bx = b.x + b.vx * t,
              by = b.y + b.vy * t - ((b.g ?? 0) * t * t) / 2;
            return by > -4 && Math.abs(bx - x) < b.r + 12 && by > y - b.r - 2 && by < y + 40 + b.r;
          }) ||
          w.foes.some(f => {
            const fx = f.x + f.vx * t;
            return Math.abs(fx - x) < 24 && y < f.y + 40 && y + 38 > f.y - 8;
          })
        )
          return t;
      }
      return 9;
    };
  if (!w.bolts.length || clear(0, false) > 1.1) return h.grounded || h.vy <= 0 ? null : { jump: true };
  let top = -1,
    pick: Keys = {};
  for (const [k, v, up] of ways) {
    const t = clear(v, up);
    if (t > top + 0.05) {
      top = t;
      pick = k;
    }
  }
  return !h.grounded && h.vy > 0 ? { ...pick, jump: true } : pick;
}
let way: Keys | null = null;

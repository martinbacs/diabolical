// Where the giant's vermin hurt, for admin mode.
import type { Shape } from '../../admin/shapes';
import type { Foe } from '../../enemies/Brood';
import { LEVELS, type Level } from '../../combat';
import { CANTOR, TWIN, mate, moons, rope } from './Stars';
import { LASH, MOLAR, STY, TICK, whip, type Pest } from './Vermin';
const ball = (name: string, x: number, y: number, r: number, coming = false): Shape => ({
    name,
    by: 'body',
    circle: [x, y, r],
    coming,
  }),
  spot = (name: string, x: number, wide: number, high: number, coming = false): Shape => ({
    name,
    by: 'feet',
    area: [
      [x - wide, -20],
      [x + wide, -20],
      [x + wide, high],
      [x - wide, high],
    ],
    coming,
  });
export function pests(f: Foe, level: Level, foes: readonly Foe[] = []): Shape[] {
  switch (f.kind as Pest) {
    case 'tick':
      return f.mode === 'crawl' || f.mode === 'dive'
        ? [ball('Tick', f.x, f.y + 9, 8)]
        : (f.mode === 'clench' && f.t > TICK.clench * LEVELS[level].warn - 0.25) ||
            (f.mode === 'burst' && f.t < TICK.strike)
          ? [spot('Bursting tick', f.x, TICK.half + 5, TICK.high, f.mode === 'clench')]
          : [];
    case 'sty':
      return [
        ball('Sty', f.x, f.y + 13, 9),
        ...(f.mode === 'stare' ? [spot('Boiling stare', f.aim[0], STY.half + 5, STY.high)] : []),
      ];
    case 'lash':
      return [
        ball('Lash', f.x, f.y + 11, 10),
        ...(f.mode === 'crack'
          ? whip(f, level)
              .slice(1)
              .map(([x, y]) => ball(f.n ? 'High lash' : 'Low lash', f.x + x, f.y + y, LASH.r))
          : []),
      ];
    case 'molar':
      return [ball('Molar', f.x, f.y + MOLAR.hip + 13, 13), ball('Molar', f.x, f.y + 8, 8)];
    case 'cantor':
      return [ball('Cantor', f.x, f.y, 8), ...moons(f).map(q => ball('Circling drop', q.x, q.y, CANTOR.size))];
    case 'twin': {
      const m = mate(f, foes),
        r = m && f.x < m.x && f.mode === 'walk' ? rope(f, m) : null;
      return [
        ball('Twin', f.x, f.y + 16, 8),
        ...(r?.bites ? r.points.slice(1, -1).map(([x, y]) => ball('Skipping rope', x, y, TWIN.r)) : []),
      ];
    }
    case 'glutton':
      return [ball('Glutton', f.x, f.y + 18, 14)];
    case 'blister':
      return [ball('Blister', f.x, f.y, 9)];
  }
}

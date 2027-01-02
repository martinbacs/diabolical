// Proves that a stretch of the giant's arm can be played without a scratch by someone who reacts like a person: whenever he is hit, he goes back a moment, at least `react` seconds, and tries one other simple thing there.
import { Colossus } from '../game/colossus/Colossus';
import type { Keys } from '../game/player/Hero';
import type { Level } from '../game/combat';
const DT = 1 / 60;
export interface Plan {
  from: number;
  to: number;
  keys: Keys;
}
const OTHER: [string, Keys][] = [
  ['stop', { right: false }],
  ['back', { right: false, left: true }],
  ['jump', { jump: true }],
  ['stay down', { jump: false }],
  ['hurry', { sprint: true }],
  ['dash', { dash: true }],
  ['dash back', { dash: true, right: false, left: true }],
];
export function solve(
  level: Level,
  checkpoint: number,
  habit: (w: Colossus, i: number) => Keys,
  done: (w: Colossus) => boolean,
  react = 0.35,
  most = 60 * 40,
) {
  const play = (plans: Plan[]) => {
    const w = new Colossus(level, { checkpoint });
    let hit = '',
      i = 0;
    w.cheats = { ...w.cheats, immune: true, struck: (s: string) => (hit ||= `${s} at ${Math.round(w.hero.x)}`) };
    for (; i < most && !hit && !done(w); i++) {
      const p = plans.find(p => i >= p.from && i < p.to);
      w.step(DT, { ...habit(w, i), ...p?.keys }, 192);
    }
    return { i, hit, ok: !hit && i < most, x: w.hero.x };
  };
  const plans: Plan[] = [],
    told: string[] = [];
  let now = play(plans);
  for (let n = 0; n < 25 && !now.ok && now.hit; n++) {
    let best = now,
      pick: Plan | null = null;
    for (const back of [react, react + 0.15, react + 0.35, react + 0.6])
      for (const long of [0.2, 0.4])
        for (const [, keys] of OTHER) {
          const from = now.i - Math.round(back * 60);
          if (plans.some(p => from < p.to && from + long * 60 > p.from)) continue;
          const plan = { from, to: from + Math.round(long * 60), keys },
            r = play([...plans, plan]);
          if (r.ok || (r.i > best.i && !best.ok)) {
            best = r;
            pick = plan;
          }
        }
    if (!pick) break;
    told.push(`${now.hit}: ${OTHER.find(o => o[1] === pick!.keys)![0]}`);
    plans.push(pick);
    now = best;
  }
  return { ...now, told, plans };
}

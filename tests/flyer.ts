// Flies the shaft by looking a moment ahead: it tries each way to hold the keys on a copy of the flight and takes the one that goes best. late: seconds between two thoughts.
import { HALF, LEGS, WIDE, begin, hole, own, put, step, type Flight } from '../game/flight/Flight';
import type { Keys } from '../game/player/Hero';
const WAYS: Keys[] = [];
for (const jump of [false, true])
  for (const x of [0, -1, 1])
    for (const y of [0, -1, 1]) WAYS.push({ jump, left: x < 0, right: x > 0, up: y > 0, down: y < 0 });
const copy = (f: Flight): Flight => ({
  ...f,
  aim: [...f.aim],
  caught: f.caught.map(c => ({ ...c })),
  shots: f.shots.map(c => ({ ...c })),
  foes: f.foes.map(c => ({ ...c })),
  gates: f.gates.map(c => ({ ...c })),
  bolts: [],
  wrecks: [],
  cues: [...f.cues],
  blows: [],
  events: [],
});
/** Where it wants to be: in line with the next hole, */
const goal = (f: Flight): [number, number] => {
  const g = f.gates.find(g => g.at > f.far + own(f, f.x, f.y)[0] - 12),
    L = LEGS[f.leg];
  return put(f, L.start, g ? hole(g, f.room) : 0);
};
export function pilot(f: Flight, options: { crush?: boolean; shoots?: boolean } = {}): Keys {
  const far = 52,
    tries = WAYS.filter(k => options.crush !== false || !k.jump);
  let best = -1e9,
    take: Keys = {};
  for (const first of tries)
    for (const n of [5, 11, 18])
      for (const then of [{}, { jump: true }, { up: true }, { down: true }] as Keys[])
        for (const again of first.jump && !then.jump ? [99, 8, 16] : [99]) {
          if (then.jump && options.crush === false) continue;
          const q = copy(f);
          let score = 0;
          for (let i = 0; i < far && !q.done; i++) {
            step(q, i < n ? first : i >= n + again ? { jump: true } : then, 1 / 60);
            if (q.hit) {
              score -= 1000 - i * 8;
              break;
            }
          }
          const [gx, gy] = goal(q);
          score -=
            Math.hypot(q.x - gx, q.y - gy) * 0.35 +
            (q.was ? 6 : 0) +
            (q.spent ? 30 : 0) +
            (1 - q.breath) * 12 +
            (Math.abs(q.y) > HALF - 30 ? 12 : 0) +
            (Math.abs(q.x) > WIDE - 30 ? 12 : 0);
          if (score > best) {
            best = score;
            take = first;
          }
        }
  const prey = f.foes
    .filter(q => Math.abs(q.x) < WIDE && Math.abs(q.y) < HALF)
    .sort((a, b) => Math.hypot(a.x - f.x, a.y - f.y) - Math.hypot(b.x - f.x, b.y - f.y))[0];
  return { ...take, strike: options.shoots !== false && !!prey, aim: prey ? [prey.x - f.x, prey.y - f.y] : null };
}
/** Plays one stretch. Returns what hit him, and when. */
export function fly(
  leg: number,
  seed: number,
  options: Parameters<typeof pilot>[1] & { level?: Flight['level']; every?: number } = {},
) {
  const f = begin(options.level ?? 'normal', leg, seed),
    hits: string[] = [];
  let k: Keys = {};
  for (let i = 0; i < 60 * 45 && f.leg === leg && f.tip === null && !f.done; i++) {
    if (i % (options.every ?? 6) === 0) k = pilot(f, options);
    step(f, k, 1 / 60);
    if (f.hit) hits.push(`${f.hit} ${f.t.toFixed(1)}`);
  }
  return { f, hits };
}

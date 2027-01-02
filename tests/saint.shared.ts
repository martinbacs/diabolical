// Plays one attack of the Saint with the real hero, from standing still, to prove it can be dodged and that it is not harmless.
import { expect, it } from 'vitest';
import { Hero, type Keys } from '../game/player/Hero';
import { begin, step, LUNGS, SPREAD, WARN, type Attack, type Fight } from '../game/bosses/SaintFight';
import { copy, target } from './bot';
import type { Level } from '../game/combat';
const DT = 1 / 60,
  REACT = 0.3;
export const STARTS = Array.from({ length: 21 }, (_, i) => -170 + i * 17);
type Plan = (u: number, s: Fight, h: Hero) => Keys;
const hero = (x: number) => {
  const h = new Hero();
  h.x = x;
  h.bounds = [-176, 176];
  return h;
};
export function survives(level: Level, kind: Attack, x: number, plan: Plan, lungs = true) {
  const s = begin(level, 0, kind),
    h = hero(x);
  let hit = false,
    began = -1;
  const t = target(h, () => {
    hit = true;
  });
  s.wait = 0;
  if (!lungs) t.feet = undefined;
  for (let i = 0; i < 60 * 14; i++) {
    const u = began < 0 ? -1 : (i - began) * DT - REACT;
    h.update(DT, u >= 0 ? plan(u, s, h) : {}, 192, s.t);
    step(s, t, DT);
    s.wait = 99;
    if (hit) return false;
    if (began < 0 && s.attacks.length) began = i;
    if (
      began >= 0 &&
      !s.attacks.length &&
      !s.bolts.length &&
      !s.coals.length &&
      !s.fires.length &&
      !s.waves.length &&
      !s.drops.length
    )
      return true;
  }
  return true;
}
const go = (d: number): Keys => (d < 0 ? { left: true } : d > 0 ? { right: true } : {}),
  jumps: (number | null)[] = [null];
for (let t = 0; t < 3; t += 0.1) jumps.push(t);
// Stand in the opening of the next ring that has not passed yet. The attack ends as its last ring leaves, so its openings are remembered.
let rings: { x: number; at: number }[] = [],
  from = 0;
const follow: Plan = (_, s, h) => {
  const a = s.attacks[0];
  if (a?.rings) {
    rings = a.rings;
    from = s.t - a.t;
  }
  const r = rings.find(r => s.t - from < r.at + Math.hypot(r.x, 56) / SPREAD + 0.12);
  return r ? go(Math.abs(r.x - h.x) < 4 ? 0 : r.x - h.x) : {};
};
// Looks 1.2 seconds ahead, for attacks no fixed plan answers.
function ahead(): Plan {
  let n = 0,
    pick: Keys = {};
  const moves = [-1, 0, 1].flatMap(d => [{ ...go(d) }, { ...go(d), jump: true }]);
  return (_, s, h) => {
    if (n++ % 6) return pick;
    let top = -1;
    for (const a of moves)
      for (const b of moves)
        for (const c of moves) {
          const q = structuredClone(s),
            g = copy(h);
          let hit = false,
            i = 0;
          const t = target(g, () => {
            hit = true;
          });
          for (; i < 75 && !hit; i++) {
            g.update(DT, i < 9 ? a : i < 24 ? b : i < 45 ? c : {}, 192, q.t);
            step(q, t, DT);
          }
          if (i > top) {
            top = i;
            pick = a;
            if (i === 75 && !hit) return pick;
          }
        }
    return pick;
  };
}
// The way of the road: onto the nearer lung, and wait. And at full speed to the hand he holds out.
const near = (h: Hero, x: number, more: Keys = {}): Keys => ({ ...go(Math.abs(x - h.x) < 5 ? 0 : x - h.x), ...more });
const onLung: Plan = (_, s, h) => (s.attacks[0]?.kind === 'tide' ? near(h, h.x < 0 ? LUNGS[0] : LUNGS[1]) : {}),
  toHand: Plan = (_, s, h) => (s.attacks[0]?.kind === 'offering' ? near(h, s.attacks[0].x, { sprint: true }) : {});
function* plans(): Generator<Plan> {
  rings = [];
  yield onLung;
  yield toHand;
  yield follow;
  for (const a of [-1, 1, 0])
    for (const t of [0.15, 0.3, 0.45, 0.6, 0.9, 1.3, 2, 9])
      for (const b of [0, -a || 1])
        for (const j of jumps)
          for (const j2 of [null, 1, 1.4]) {
            if (j === null && j2) continue;
            yield u => ({
              ...go(u < t ? a : b),
              jump: j !== null && ((u >= j && u < j + 0.3) || (!!j2 && u >= j + j2 && u < j + j2 + 0.3)),
            });
          }
  for (const p of [0.5, 0.8, 1.2]) for (const a of [-1, 1]) yield u => go(Math.floor(u / p) % 2 ? -a : a);
  yield ahead();
}
export function fair(level: Level) {
  for (const kind of Object.keys(WARN) as Attack[]) {
    it(`${level} ${kind}: can be dodged from every spot after ${REACT} s`, () => {
      const bad = STARTS.filter(x => {
        for (const p of plans()) if (survives(level, kind, x, p)) return false;
        return true;
      });
      expect(bad).toEqual([]);
    }, 120000);
    it(`${level} ${kind}: hits a player who stands still`, () => {
      /* unless what he stands on throws him over the wall */ expect(
        STARTS.filter(
          x => !(kind === 'tide' && LUNGS.some(l => Math.abs(x - l) < 30)) && survives(level, kind, x, () => ({})),
        ),
      ).toEqual([]);
    });
  }
}
/** What the road teaches is asked for here, and nothing else will do. */
export function lessons(level: Level) {
  it(`${level}: the wall of ash is passed on either lung, from everywhere, and by no jump, dash or run`, () => {
    for (const x of STARTS) expect(survives(level, 'tide', x, onLung), `lung from ${x}`).toBe(true);
    for (const x of [-170, -30, 0, 30, 170])
      for (const at of [0.9, 1.2, 1.5, 1.8, 2.1, 2.4, 2.7])
        for (const lag of [0.1, 0.25, 0.4])
          for (const d of [-1, 1])
            expect(
              survives(
                level,
                'tide',
                x,
                u => ({
                  jump: u > at && u < at + 0.4,
                  dash: u > at + lag && u < at + lag + 0.1,
                  ...(u > at + lag - 0.05 && u < at + lag + 0.1 ? go(d) : {}),
                }),
                false,
              ),
              `jump and dash from ${x}, ${at}, ${lag}`,
            ).toBe(false);
  });
  it(`${level}: his weight is escaped at a sprint and not at a run`, () => {
    for (const x of STARTS) {
      expect(survives(level, 'offering', x, toHand), `sprint from ${x}`).toBe(true);
      expect(
        survives(level, 'offering', x, (u, s, h) => ({ ...toHand(u, s, h), sprint: false })),
        `run from ${x}`,
      ).toBe(false);
    }
  });
}

// A simple player, for proving the run can be finished and for filming it.
import type { Run } from '../game/Run'; import { Hero, type Keys } from '../game/player/Hero'; import { heart } from '../game/enemies/Brood'; import { floorAt } from '../game/zone/level'; import { step, targets, MOUTH } from '../game/bosses/SaintFight'; import type { Target } from '../game/combat';
const DT = 1 / 60;
export const target = (h: Hero, blow: () => void): Target => ({ get x() { return h.x; }, get y() { return h.y; }, get vx() { return h.vx; }, get box() { return h.box; }, get shots() { return h.shots; }, blow: () => { if (h.immune) return false; blow(); return true; } });
export const copy = (h: Hero): Hero => { const c = Object.create(Hero.prototype); for (const [k, v] of Object.entries(h)) c[k] = typeof v === 'function' ? v : structuredClone(v); return c; };
let held: Keys = {};
// In the boss room it looks a second ahead at six ways to move, twice, and takes the one that stays unhurt longest.
function look(r: Run): Keys {
  const moves: Keys[] = [{}, { left: true }, { right: true }, { jump: true }, { left: true, jump: true }, { right: true, jump: true }]; let top = -1e9, pick = moves[0];
  for (const a of moves) for (const b of moves) { const q = structuredClone(r.fight!), h = copy(r.hero); let i = 0, hit = false; h.shots = []; const t = target(h, () => { hit = true; }); for (; i < 66 && !hit; i++) { h.update(DT, i < 14 ? a : b, 192, q.t); step(q, t, DT); } const v = i * 100 - Math.abs(Math.abs(h.x) - 60) * .1; if (v > top) { top = v; pick = a; } } return pick;
}
// Not clever: runs right, shoots the nearest thing, jumps over pits, runners and bolts, steps off marks.
export function bot(r: Run, i: number): Keys {
  const h = r.hero, k: Keys = {}, road = r.scene === 'road';
  if (road) {
    const near = r.foes.map(f => ({ f, o: heart(f) })).filter(q => q.o && Math.abs(q.o[0] - h.x) < 190).sort((a, b) => Math.abs(a.f.x - h.x) - Math.abs(b.f.x - h.x))[0], pit = h.grounded && floorAt(h.x + 16, h.y + 1, r.time) === -Infinity;
    const threat = r.foes.some(f => f.kind !== 'moth' && f.kind !== 'cocoon' && Math.abs(f.x - h.x) < 34 && Math.abs(f.y - h.y) < 25) || r.bolts.some(b => Math.abs(b.x - h.x) < 45 && Math.abs(b.y - h.y - 12) < 30);
    if (near?.o) { k.aim = [near.o[0] - h.x, near.o[1] - h.y - 24]; k.strike = near.o[3]; } const blocked = near && near.f.kind === 'throat' && near.f.x > h.x && near.f.x - h.x < 70 && Math.abs(near.f.y - h.y) < 30;
    if (r.locked) { if (h.x < 1640) k.right = true; else if (h.x > 1760) k.left = true; else k[Math.floor(i / 50) % 2 ? 'left' : 'right'] = true; } else if (!blocked || !h.grounded) k.right = true; k.jump = h.grounded ? (pit || threat) && i % 8 < 5 : h.vy > 0;
  } else if (r.fight) {
    const f = r.fight, o = targets(f)[0] ?? [...MOUTH, 1]; if (i % 6 === 0) held = look(r); Object.assign(k, held); k.aim = [o[0] - h.x, o[1] - h.y - 24]; k.strike = true;
  } return k;
}

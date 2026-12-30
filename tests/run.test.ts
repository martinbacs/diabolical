import { expect, it } from 'vitest'; import { copy, target } from './saint.shared';
import { Run } from '../game/Run'; import type { Keys } from '../game/player/Hero'; import { heart } from '../game/enemies/Brood'; import { floorAt, SEGMENTS, SLABS, SPAWNS, GATE } from '../game/zone/level'; import { step, targets, MOUTH } from '../game/bosses/SaintFight';
const DT = 1 / 60;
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
    if (r.locked) { if (h.x < 1640) k.right = true; else if (h.x > 1760) k.left = true; else k[Math.floor(i / 50) % 2 ? 'left' : 'right'] = true; } else if (!blocked || !h.grounded) k.right = true; k.jump = (pit || threat) && i % 8 < 5;
  } else if (r.fight) {
    const f = r.fight, o = targets(f)[0] ?? [...MOUTH, 1]; if (i % 6 === 0) held = look(r); Object.assign(k, held); k.aim = [o[0] - h.x, o[1] - h.y - 24]; k.strike = true;
  } return k;
}
it('gives the same run for the same input', () => { const go = () => { const r = new Run('hard'); for (let i = 0; i < 3000; i++) { r.step(DT, bot(r, i), 192); if (i % 7 === 0) r.frame({ animFps: 15 }, 192); } return JSON.stringify([r.hero.x, r.hero.y, r.health, r.foes, r.bolts]); }; expect(go()).toBe(go()); });
it('can be finished, from the first step to the empty Saint', () => { const r = new Run('normal'), seen = new Set<string>(); let i = 0, gate = 0, hits = 0; const where: string[] = []; const died: string[] = []; for (; i < 60 * 900 && r.scene !== 'won'; i++) { const d = r.deaths; r.step(DT, bot(r, i), 192); r.heard.forEach(e => { seen.add(e.kind); if (e.kind === 'hurt') { hits++; where.push(`${r.scene} ${Math.round(e.x)}`); } }); r.heard.length = 0; if (r.deaths > d) died.push(`${r.scene} ${Math.round(r.hero.x)}`); if (!gate && r.fight) gate = i / 60; } console.log('bot reached the Saint after', gate, 's, finished after', i / 60, 's, deaths', died.join(', '), 'hurt', where.join(', '), [...seen].sort().join(' ')); expect(r.scene).toBe('won'); }, 60000);
it('has no pit wider than a jump without a slab, and nothing standing over a pit', () => { for (let i = 1; i < SEGMENTS.length; i++) { const edges = [SEGMENTS[i - 1][1], ...SLABS.filter(s => s.x > SEGMENTS[i - 1][1] && s.x < SEGMENTS[i][0]).flatMap(s => [s.x - 35, s.x + 35]), SEGMENTS[i][0]]; for (let j = 0; j < edges.length; j += 2) expect(edges[j + 1] - edges[j]).toBeLessThan(75); } for (const s of SPAWNS) if (s.kind === 'throat') expect(floorAt(s.x, (s.y ?? 0) + 6)).toBeGreaterThan(-9); expect(GATE).toBeGreaterThan(SPAWNS.at(-1)!.x); });
it('falling costs one hit and puts him back on the road', () => { const r = new Run('normal'); r.hero.x = 570; r.hero.y = -5; r.hero.grounded = false; const was = r.health; for (let i = 0; i < 90; i++) r.step(DT, {}, 192); expect(r.health).toBe(was - 1); expect(r.hero.y).toBeGreaterThanOrEqual(0); });

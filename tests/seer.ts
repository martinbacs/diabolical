// Plays the third zone's first rooms by itself, the way someone would who has understood it: look at the ground ahead, look away from walls, look at what creeps up, shoot what is real and step out of its way.
import type { Unseen } from '../game/gaze/Unseen'; import type { Keys } from '../game/player/Hero'; import { CHOIR, SLABS, SOLID, WALLS } from '../game/gaze/shape'; import { SONG, fire, song } from '../game/gaze/Room';
export function seer(w: Unseen): Keys {
  const h = w.hero, r = w.room, k: Keys = {}, x = h.x, look = (a: number, y: number) => { k.aim = [a - x, y - h.y - 24]; }, go = (d: number) => { k.right = d > 0; k.left = d < 0; }, held = r.hall.on || r.choir.on && !r.choir.over, [lo, hi] = r.bounds;
  look(x + 60, 60); if (!held) go(1);
  // Ground: what is under him, and what comes next.
  const on = SOLID.find(([a, b]) => x >= a && x <= b), under = SLABS.findIndex(([m, s]) => Math.abs(x - m) <= s), end = on ? on[1] : under >= 0 ? SLABS[under][0] + SLABS[under][1] : x, next = SLABS.findIndex(([m, s]) => m - s >= end - 4 && m - s < end + 40), bridge = under >= 0 || next >= 0 && end - x < 130;
  const wall = WALLS.findIndex(q => x > q - 90 && x < q + 14), foes = r.strays.filter(f => f.state !== 'dead' && f.y > -30), real = foes.filter(f => !f.spots.length).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x)), ghosts = foes.flatMap(f => f.spots).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x) || b.p - a.p);
  if (wall >= 0 && !real.length) { look(x - 90, 30); if (r.walls[wall].solid >= .5 && WALLS[wall] - x < 40) go(0); if (x > WALLS[wall] - 13) go(1); }
  if (bridge && !(wall >= 0 && x < WALLS[wall] + 13)) {
    if (!h.grounded) { const t = SLABS.findIndex(([m, s]) => x + h.vx * .25 < m + s); if (t >= 0 && !(on && x + 40 < on[1])) look(SLABS[t][0], SLABS[t][2] - 4); go(1); }
    else { const here = under >= 0 ? r.slabs[under] : null, there = next >= 0 ? r.slabs[next] : null; if (there) { look(SLABS[next][0] - 12, SLABS[next][2] - 4); if (here && here.keep < .45) look(SLABS[under][0], SLABS[under][2] - 4); if (end - x < 16) { if (there.solid > .95 && there.keep > .9) { go(1); k.jump = true; } else go(0); } } else if (here && here.keep < .5) look(SLABS[under][0], SLABS[under][2] - 4); if (!there && end - x < 14) k.jump = true; const loose = ghosts.find(g => !g.high && Math.abs(g.x - x) < 210 && r.floorAt(g.x, 10) === -Infinity); if (loose && (!here || here.keep > .6)) { look(loose.x, loose.y + 20); if (Math.abs(loose.x - x) < 130) go(0), k.jump = false; } const f = real[0]; if (f && Math.abs(f.x - x) < 200 && (!here || here.keep > .5)) { look(f.x, f.y + 18); k.strike = true; k.jump = false; go(0); if (f.state === 'leap' && Math.abs(f.x - x) < 60) { go(f.x > x ? 1 : -1); k.dash = true; } } }
    return k;
  }
  const aside = (from: number) => { go(x >= from ? 1 : -1); if (x > hi - 26) go(-1); if (x < lo + 26) go(1); };
  if (real.length) { const f = real[0]; look(f.x, f.y + 18); k.strike = true; go(0); for (const q of real) if (q.state === 'wind' || q.state === 'leap') { if (q.high) aside(q.aim[0]); else { go(Math.sign(q.x - x) || 1); if (Math.abs(q.x - x) < 46 && q.state === 'wind') go(-(Math.sign(q.x - x) || 1)); if (q.state === 'leap' && !w.hero.immune && Math.abs(q.x - x) < 60) k.dash = h.stamina > .4 && h.since > .1; } } }
  else if (ghosts.length && Math.abs(ghosts[0].x - x) < 230) { const s = ghosts[0]; look(s.x, s.y + 20); if (!held) go(Math.abs(s.x - x) < 90 ? 0 : 1); }
  const f = r.rift; if (f && x > f.a - 16 && x < f.b + 16) { if (f.thing.keep < .5 && !real.length) look(x, -4); go(x < (f.a + f.b) / 2 && f.a - 30 > lo || f.b + 30 > hi ? -1 : 1); } else if (f && (k.right && x < f.a && x > f.a - 30 || k.left && x > f.b && x < f.b + 30)) go(0);
  if (r.choir.on && !r.choir.over && !real.length) { const c = r.choir, s = song(c); if (!ghosts.length || Math.abs(ghosts[0].x - x) > 70) { look(CHOIR.x, CHOIR.high); k.strike = s.open > .4; } go(0); if (c.t > SONG.rest + .4) { let best = x, low = 1e9; for (let q = lo + 6; q < hi - 6; q += 3) { const v = fire(c, q) * 90 + Math.abs(q - x) * .3; if (v < low) { low = v; best = q; } } if (Math.abs(best - x) > 3) go(best - x); } }
  return k;
}

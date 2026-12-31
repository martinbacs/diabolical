// How the giant's vermin move. Reads their rules, never changes them. Nothing drawn here points at a place: only their own bodies do.
import type { Limbs } from '../../player/Limbs'; import type { Marks } from '../../Marks'; import type { Foe } from '../../enemies/Brood'; import { LEVELS, ease, type Level } from '../../combat';
import { BLISTER, BONES, MOLAR, STY, TICK, spikes, whip, type Pest } from './Vermin';
const { sin, cos, PI, max, min, abs, atan2 } = Math;
type Put = (piece: string, x: number, y: number, angle: number, z: number, mirror?: number, scale?: number, flail?: number) => void;
/** How strongly its own light burns: 1 when it is about to strike. */
export function menace(f: Foe): number {
  if (f.kind === 'tick') return f.mode === 'clench' ? ease(f.t / .3) : f.mode === 'burst' ? 1 : f.mode === 'dig' ? .15 : 0; if (f.kind === 'sty') return f.mode === 'open' ? ease(f.t / .5) : f.mode === 'stare' ? 1.2 : 0;
  if (f.kind === 'lash') return f.mode === 'rear' || f.mode === 'crack' ? ease(f.t / .3) : 0; if (f.kind === 'molar') return f.mode === 'crouch' || f.mode === 'leap' ? .8 : 0; if (f.kind === 'blister') return f.mode === 'float' ? ease((f.n - BLISTER.every * .8) / .4) * .7 : 0;
  return f.mode === 'coil' || f.mode === 'lock' || f.mode === 'open' || f.mode === 'tear' ? ease(f.t / .3) : 0;
}
export function drawPest(f: Foe, ox: number, G: number, t: number, level: Level, put: Put, limbs: Limbs) {
  const L = LEVELS[level], x = f.x + ox + f.pain * sin(t * 70) * 1.6, y = G + f.y, d = f.dir;
  switch (f.kind as Pest) {
    case 'tick': {
      const c = f.mode === 'clench' ? f.t / (TICK.clench * L.warn) : 0, out = f.mode === 'out' ? ease(f.t / .18) : f.mode === 'sink' ? 1 - ease(f.t / TICK.sink) : 0, s = spikes(f);
      if (f.mode === 'dig' || f.mode === 'clench') { const run = min(1, abs(f.vx) / 60); put('mound', x + sin(t * 63) * c * 1.3, y - 1 + sin(f.from[0] * .28) * .9 * run - ease(c * 2) * 2.5 + ease((c - .55) / .4) * 6, sin(f.from[0] * .14) * .07 * run, 44, d, 19 + 5 * ease((c - .5) / .5)); }
      else { put('mound', x, y - 5, 0, 36, d, 21); if (s > 0) for (const [k, a, l] of [[0, 0, 1], [-1, .16, .86], [1, -.16, .86]] as const) put('spike', x + k * 7, y - 2, a, 46 - abs(k), k || d, 26 * s * l); if (out > 0) { const b = sin(t * 7) * .06 + sin(t * 31) * .03; put('tick', x, y + 13 * out - 3, b * d + .1 * d, 48, d, 17 * (.55 + .45 * out)); } }
      break;
    }
    case 'sty': {
      const open = f.mode === 'shut' ? 1 - ease(f.t / .22) : f.mode === 'open' ? ease(f.t / (STY.open * L.warn * .55)) : f.mode === 'tired' ? 1 - .25 * ease(f.t / STY.tired) : 1, S = 17, sway = sin(t * 1.4 + f.id) * .045, ex = x - sin(sway) * STY.eye, ey = y + STY.eye;
      // The eye looks at the very spot that burns.
      const gx = f.mode === 'shut' ? d * 60 : f.aim[0] - f.x, gy = -STY.eye, m = gx < 0 ? -1 : 1, look = atan2(gy, abs(gx)), jit = f.mode === 'open' ? sin(t * 47) * .06 : 0;
      put('sty', x, y - .5, sway, 34, d, S); put('orb', ex, ey, (look + jit) * m, 42, m, S * (1 + .06 * open)); for (const u of [1, -1]) put('lid', ex, ey + u * open * 3.4, (u > 0 ? 0 : PI) + (u * open * .5 + .1 * sin(t * 2 + f.id) * (1 - open)) * d, 46, 1, S * (1.03 - .1 * open)); break;
    }
    case 'lash': {
      const step = f.mode === 'stalk' ? sin(f.from[0] * .35) : 0, low = f.mode === 'rear' ? ease(f.t / .3) * (f.n ? -1.5 : 2.2) : 0, p = whip(f, level); put('lash', x, y + abs(step) * 1.6 - low, step * .07 - (f.mode === 'crack' ? .12 * d : 0), 40, d, 14);
      for (let i = p.length - 2; i >= 0; i--) { const [ax, ay] = p[i], [bx, by] = p[i + 1]; put('barb', x + ax, y + ay - low * .5, atan2(by - ay, bx - ax) - PI / 2, 47 - i * .2, i % 2 ? d : -d, BONES[i] * 1.08); } break;
    }
    case 'molar': {
      const c = f.mode === 'crouch' ? ease(f.t / .2) : f.mode === 'land' ? 1 - ease((f.t - .15) / .3) : 0, air = f.mode === 'leap', ph = f.from[0] / 7, bob = f.mode === 'walk' ? abs(sin(ph)) * 2 : 0, by = y + MOLAR.hip + bob - c * 7, tilt = air ? -f.vx * .0016 * (f.vy > 0 ? 1 : -.6) : f.mode === 'walk' ? sin(ph) * .09 : sin(t * 50) * .03 * c;
      for (const [k, off, z] of [[0, -8, 30], [1, 7, 31], [2, -4, 43], [3, 10, 44]]) { const a = air ? (off > 0 ? -.35 : .35) + sin(t * 17 + k * 2) * .3 : c > 0 ? (off > 0 ? 1.0 : -1.0) * c : sin(ph + k * PI * .9) * .42; put('root', x + d * off * cos(tilt), by + 2, a * (air ? 1 : d), z, off > 0 ? d : -d, 9.4); }
      put('molar', x, by, tilt, 40, d, 16.5); if (air) for (let i = 0; i < 3; i++) limbs.part([x - 4 + i * 4, by, 45], 1.1, [x - 6 + i * 5 - f.vx * .03, by - 9 - 3 * sin(t * 13 + i * 2), 45], .2, 4, 3, .5); break;
    }
    case 'blister': {
      const k = f.mode === 'float' ? ease((f.n - BLISTER.every * (.5 + .55 * L.rest)) / (BLISTER.swell * L.warn)) : 0, br = sin(t * 2.4 + f.id) * .03, S = 19 * (1 + br + .13 * k), a = -f.vx * .003 + sin(t * 1.3 + f.id) * .06;
      if (f.mode === 'hang') limbs.part([x, y + 60, 24], 1.4, [x, y + 16, 26], 1, 1, 9); else for (const s of [-1, 0, 1]) { let px = x + s * 5, py = y + 13; for (let i = 0; i < 5; i++) { const qx = px - f.vx * .035 + sin(t * 3 - i * .9 + s * 2 + f.id) * 2.4, qy = py + 6.5; limbs.part([px, py, 34 + s], 1.1 - i * .2, [qx, qy, 34 + s], .9 - i * .2, 4, 2, .1); px = qx; py = qy; } }
      put('blister', x, y - 3 * k, a, 42, d, S); if (k > 0) limbs.part([x, y - 17, 46], 2.4 * k, [x, y - 19 - 7 * k, 46], 3.4 * k, 4, 0, .9 * k); break;
    }
  }
}
/** The ground that a sty is looking at. */
export function burn(f: Foe, m: Marks, t: number) { if (f.kind === 'sty' && f.mode === 'stare') { const s = f.vx; m.fire(f.aim[0], -2, 11, 30 + 4 * sin(t * 21), f.id); for (let i = 1; i < 4; i++) if ((f.aim[0] - s * i * 13 - f.x) * f.dir > 12) m.fire(f.aim[0] - s * i * 13, -2, 8, 13 - i * 3, f.id + i * 3); } }

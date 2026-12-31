// How the giant's own lost parts move: a finger that crawls, two hands that pray, a face that was shed. Reads their rules, never changes them.
// Everything is given on the flat road; Colossus.flatten bends it.
import type { putter } from '../../enemies/draw'; import type { Foe } from '../../enemies/Brood'; import { LEVELS, clamp, ease, type Level } from '../../combat'; import { BLISTER, STY, TICK, spikes } from './Vermin';
const { sin, cos, PI, max, min, abs, atan2, sqrt, floor } = Math, mix = (a: number, b: number, k: number) => a + (b - a) * k; type Put = ReturnType<typeof putter>;
/** One bone of a finger, in the sculpture's own measure. */ const BONE = 1.12, PARTS = ['fingerroot', 'fingermid', 'fingertip'];
export const RELIC = (k: string) => k === 'tick' || k === 'sty' || k === 'blister';
/** A finger from its root: each angle is that of one bone, 0 ahead of it, up is positive. */
function finger(put: Put, x: number, y: number, d: number, angles: number[], S: number, z: number, from = 0) { for (let i = 0; i < angles.length; i++) { const a = angles[i]; put(PARTS[from + i], x, y, a * d, z + i, d, S); x += cos(a) * BONE * S * d; y += sin(a) * BONE * S; } return [x, y]; }
/** thirst: 0 to 1, right after he was hit. dead: 0 alive, up to 1. */
export function drawRelic(put: Put, f: Foe, him: [number, number], t: number, level: Level, dead: number, age: number) {
  const L = LEVELS[level], d = f.dir, x = f.x + f.pain * sin(t * 70) * 1.5, dx = (him[0] - f.x) * d;
  if (f.kind === 'tick') {
    const S = 12, l = BONE * S; if (dead) { const u = ease(dead * 2); finger(put, x - 16 * d, f.y + 6 + 26 * sin(PI * min(1, dead * 1.6)) - 34 * max(0, dead - .6), d, [mix(.9, .05, u), mix(.2, -.1, u), mix(-.8, .25, u)], S, 38); return; }
    if (f.mode === 'crawl') { // It walks as a caterpillar does, and stops to point at him.
      const near = 1.05 * l, step = 1.6 * l, u = f.from[0] / step % 1, tip = (min(1, 2 * u) - u) * step + near / 2, end = (max(0, 2 * u - 1) - u) * step - near / 2, D = tip - end, b = clamp((D - l) / 2 / l, -1, 1), up = Math.acos(b), sit = ease((f.t - .2) / .4) * ease(1 - f.cool * 3) * (abs(dx) < TICK.near ? 1 : 0), aim = clamp(atan2(him[1] + 24 - f.y - 26, max(20, dx)), -.5, .6), q = .07 * sin(t * 31) * sit;
      finger(put, x + end * d, f.y + 5.5, d, [mix(up, 1.45, sit), mix(0, .7, sit) + q, mix(-up, aim, sit) + q], S, 38); return; }
    if (f.mode === 'dive') { const k = clamp(f.t / TICK.dive, 0, 1), a = mix(1.1, f.n ? -.9 : -1.75, ease(k)); finger(put, x - cos(a) * 1.6 * l * d, f.y + 12 - sin(a) * 1.6 * l, d, [a + .35 * (1 - k), a, a - .5 * (1 - k)], S, 38); return; }
    if (f.mode === 'under') return;
    // And then the rest of the hand comes up round him, and closes.
    const warn = f.mode === 'clench' ? ease(f.t / (TICK.clench * L.warn) * 1.4) : 0, s = spikes(f), H = warn ? .24 * warn : s;
    if (warn || f.mode === 'burst') { for (const [i, o, a, k] of [[0, -15, .3, .8], [1, -7.5, .1, .97], [2, 0, 0, 1.04], [3, 7.5, -.1, .95], [4, 15, -.42, .7]] as const) { const j = warn ? sin(t * 57 + i * 2) * .9 * warn : 0, shut = s * ease((f.t - .12) / .2) * .5, up = PI / 2 + a, Z = 3.72 * S; finger(put, x + (o + j) - cos(up) * 0, f.y - Z * k * (1 - H) - 2, i < 3 ? 1 : -1, i < 3 ? [up, up - .06, up - .1 - shut] : [PI - up, PI - up - .06, PI - up - .1 - shut], S * k, 34 + 3 * (2 - abs(i - 2)), 0); } return; }
    // Stuck by its root, it beckons.
    const free = f.mode === 'climb' ? ease(f.t / TICK.sink) : 0, c = .5 + .5 * sin(t * 6.5); finger(put, x - 6 * d * free, f.y - 7 + 12 * free, d, [1.62 - .6 * free + .08 * sin(t * 2), 1.45 - .8 * c - .5 * free, .9 - 2.1 * c * (1 - free) - free], S, 38);
  } else if (f.kind === 'sty') {
    const S = 13, tired = f.mode === 'tired' ? ease(f.t / .4) : 0, open = dead ? 1 : f.mode === 'shut' ? age < f.t + .1 ? 0 : 1 - ease(f.t / .3) : f.mode === 'open' ? ease(f.t / (STY.open * L.warn * .7)) : 1 - .35 * tired, rise = ease(age / .5), y = f.y + 23.4 * rise - 26 * (1 - rise) - 40 * ease((dead - .4) / .6), breath = .025 * sin(t * 1.7), shiver = f.mode === 'open' ? .02 * sin(t * 44) : 0, part = .5 * open + breath + shiver + .5 * ease(dead * 1.5), lean = f.mode === 'shut' ? .05 * sin(t * .9) : .06 * d;
    for (const e of [-1, 1]) put('pray', x + e * (.4 + 3.2 * open), y - 1.5 * open, -lean - e * part, e === d ? 40 : 36, e, S);
    if (open > .12) { const sees = f.mode === 'shut' ? 0 : atan2(-STY.eye, max(8, (f.aim[0] - f.x) * d)), Y = f.y + mix(27, STY.eye, open) - 90 * dead * dead + 20 * dead; put('eyeball', x + 1.5 * d, max(f.y + 5, Y), sees * d * (1 - .4 * tired), 50, d, 12.5 * mix(.7, 1, open) * (1 + .05 * sin(t * 39) * (f.mode === 'stare' ? 1 : 0))); }
  } else {
    const ripe = f.mode === 'float' && !dead ? ease((f.n - BLISTER.every * (.5 + .55 * L.rest)) / (BLISTER.swell * L.warn)) : 0, after = f.mode === 'float' && f.n < .3 && f.t > 1 ? 1 - f.n / .3 : 0, m = max(ripe, after), S = 14.5 * (1 + .1 * m), hit = f.pain * .3;
    put(dead ? 'shedscream' : m > .55 ? 'shedscream' : m > .15 ? 'shedsigh' : 'shedshut', x, f.y + 3 + 5 * m - 150 * dead * dead + 30 * dead, clamp(-f.vx * .004, -.35, .35) + .13 * sin(t * 1.9 + f.id) + hit + dead * 2.4 * d, 38, d, S, 1.6);
  }
}

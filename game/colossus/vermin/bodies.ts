// The bodies of the giant's vermin, and how they behave when they are not striking: they climb out of the skin, notice him, follow him with their heads, blink, wince, laugh when he is hurt, and die like something that was alive.
// Reads their rules, never changes them. What hurts is drawn from the same numbers the rules use.
import type { Mesh } from '../../../engine/renderer/Deep'; import type { Foe } from '../../enemies/Brood'; import type { Spot, V3 } from '../space'; import { LEVELS, clamp, ease, type Level } from '../../combat';
import { BLISTER, BONES, LASH, MOLAR, STY, TICK, spikes, whip, isPest, type Pest } from './Vermin';
const { sin, cos, PI, max, min, abs, atan2, hypot } = Math, mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** A place with its own directions: forward, up, and the side that is towards the camera when it faces right. */ interface Frame { p: V3; x: V3; y: V3; z: V3 }
const go = (f: Frame, [a, b, c]: V3): V3 => [0, 1, 2].map(i => f.p[i] + f.x[i] * a + f.y[i] * b + f.z[i] * c) as V3, sum = (u: V3, a: number, v: V3, b: number): V3 => [u[0] * a + v[0] * b, u[1] * a + v[1] * b, u[2] * a + v[2] * b];
/** a: turned up in the picture; b: towards the camera; c: leaning over its own nose. */
function at(f: Frame, o: V3, a = 0, b = 0, c = 0): Frame { let x = sum(f.x, cos(a), f.y, sin(a)), y = sum(f.y, cos(a), f.x, -sin(a)), z = f.z; [x, z] = [sum(x, cos(b), z, sin(b)), sum(z, cos(b), x, -sin(b))]; [y, z] = [sum(y, cos(c), z, sin(c)), sum(z, cos(c), y, -sin(c))]; return { p: go(f, o), x, y, z }; }
export const LAST = .85;
interface Life { f: Foe; age: number; dead: number; laugh: number; heat: number }
class Rig {
  out: Mesh[] = []; heat = 1; solid = 1; /** Only what hurts burns. */ glow = 0;
  put(mesh: string, f: Frame, k: V3 | number = 1, heat = this.heat) { const [a, b, c] = typeof k === 'number' ? [k, k, k] : k; this.out.push({ mesh, model: [f.x[0] * a, f.x[1] * a, f.x[2] * a, 0, f.y[0] * b, f.y[1] * b, f.y[2] * b, 0, f.z[0] * c, f.z[1] * c, f.z[2] * c, 0, ...f.p, 1], heat: [heat, heat, heat, heat], tile: 46, own: 1, glow: this.glow, ...(this.solid < 1 ? { solid: this.solid, spread: [3, 2, 0] as V3, fades: true } : {}) }); }
  /** A bone from one point of a frame to another. long: how long its mesh is. */
  link(mesh: string, f: Frame, a: V3, b: V3, long = 10, thick = 1) { const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = hypot(...d) || 1, flat = hypot(d[0], d[1]) || 1e-3, y: V3 = [-d[0] / l, -d[1] / l, -d[2] / l], x: V3 = [-d[1] / flat, d[0] / flat, 0], z: V3 = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]], w = (v: V3): V3 => [0, 1, 2].map(i => f.x[i] * v[0] + f.y[i] * v[1] + f.z[i] * v[2]) as V3; this.put(mesh, { p: go(f, a), x: w(x), y: w(y), z: w(z) }, [thick, l / long, thick]); }
  /** An arm or a leg: knee is how far the joint in the middle is pushed out, and where to. */
  limb(f: Frame, a: V3, b: V3, knee: V3, thick = 1, hand = 0) { const m: V3 = [(a[0] + b[0]) / 2 + knee[0], (a[1] + b[1]) / 2 + knee[1], (a[2] + b[2]) / 2 + knee[2]]; this.link('p-bone', f, a, m, 10, thick); this.link('p-bone', f, m, b, 10, thick * .85); if (hand) { const d = hypot(b[0] - m[0], b[1] - m[1], b[2] - m[2]) || 1, k = 10 * hand / d; this.link('p-hand', f, b, [b[0] + (b[0] - m[0]) * k, b[1] + (b[1] - m[1]) * k, b[2] + (b[2] - m[2]) * k], 10, hand); } }
  /** Two burning eyes. open 0..1.4, cross: brows down (or up, under 0). */
  eyes(f: Frame, x: number, y: number, z: number, open: number, cross: number, size = 1, heat = 1.5) { for (const s of [-1, 1]) this.put('p-eye', at(f, [x, y, s * z], 0, s * .25, -s * cross), [size, size * max(.12, open), size], heat); }
}
/** Knows since when each has been there, and what it feels. */
export class Keeper {
  private lives = new Map<number, Life>(); private struck = 0;
  /** hurt: 1 at the moment he is hit, falling. */
  step(foes: readonly Foe[], dt: number, hurt: number) {
    const hit = hurt > .9 && this.struck <= .9; this.struck = hurt; for (const f of foes) { if (!isPest(f.kind)) continue; const l = this.lives.get(f.id); if (l) { l.age += dt; l.laugh = hit ? 1.3 : max(0, l.laugh - dt); } else this.lives.set(f.id, { f, age: 0, dead: 0, laugh: 0, heat: 1 }); }
    for (const [id, l] of this.lives) if (l.f.gone || !foes.includes(l.f)) { if (!l.f.slain || (l.dead += dt) > LAST) this.lives.delete(id); }
  }
  clear() { this.lives.clear(); }
  /** spot: the place on the giant under a point of the road. him: where he is, on the flat road. */
  draw(spot: (x: number) => Spot, him: [number, number], t: number, level: Level): Mesh[] {
    const r = new Rig(); for (const l of this.lives.values()) { const f = l.f, q = spot(f.x), d = f.dir, neg = (v: V3): V3 => d < 0 ? [-v[0], -v[1], -v[2]] : v; let root: Frame = { p: q.p, x: neg(q.t), y: q.u, z: neg(q.n) }; const u = l.dead / LAST; r.solid = 1; r.heat = 1;
      root = at(root, [f.pain * sin(t * 70) * 1.2, f.y, 0]); if (u > 0) { r.solid = 1 - ease((u - .45) / .55); r.heat = max(0, 1 - u * 2.4); if (f.kind !== 'molar' && f.kind !== 'sty') root = at(root, [-14 * u, 16 * sin(min(1, u * 1.5) * PI) - (f.y > 60 ? 130 * u * u : 12 * u * u), 0], 1.5 * ease(u * 1.4)); } else if (f.kind !== 'blister' && f.kind !== 'tick') { const e = ease(l.age / .5); if (e < 1) root = at(root, [0, -34 * (1 - e), 0], .5 * (1 - e)); }
      BODY[f.kind as Pest](r, root, f, l, d * (him[0] - f.x), him[1] + 24 - f.y, t + f.id * 1.7, level, d); } return r.out;
  }
}
/** hx, hy: him, seen from its feet. d: 1 when its near side is +z. */
type Body = (r: Rig, o: Frame, f: Foe, l: Life, hx: number, hy: number, t: number, level: Level, d: number) => void;
/** How it turns its head to him, never further than a neck allows. */ const nod = (hx: number, hy: number, y: number) => clamp(atan2(hy - y, max(12, hx)), -.75, .75);
/** Awake eyes: they blink, shut in pain, and are wide when it has just seen him. */ const lids = (f: Foe, l: Life, t: number, usual = .85) => l.dead > 0 ? .15 : (f.pain > .3 ? .15 : sin(t * .9) > .985 || sin(t * 1.37 + 2) > .99 ? .12 : usual) + .6 * (1 - ease((l.age - .4) / .5)) * (l.age > .15 ? 1 : 0);
/** Laughing: how far it is thrown back, and shaken. */ const mirth = (l: Life, t: number) => min(1, l.laugh * 2) * (.5 + .5 * sin(t * 26));
const BODY: Record<Pest, Body> = {
  tick(r, o, f, l, hx, hy, t, level, d) { // The gravedigger swims through skin like a crocodile, brow and comb above it.
    const L = LEVELS[level], ph = f.from[0] * .16, ha = mirth(l, t), s = spikes(f), dead = l.dead > 0;
    if (f.mode === 'dig' && !dead) { const run = min(1, abs(f.vx) / 60), y = 1.5 + 1.8 * sin(ph) - 14 * (1 - ease(l.age / .5)), b = at(o, [-9, y, 0], .1 * sin(ph + 1), .16 * d); r.put('p-dig-body', b, 1); const h = at(o, [6, y + 2.6 + 1.6 * sin(ph + 1.2) + 3 * ha, 0], .12 + .16 * sin(ph + .6) * run, .8 * d); r.put('p-dig-head', h, 1.05); r.put('p-dig-jaw', at(h, [3, -1.4, 0], -.2 - .22 * sin(ph * 2) * run - .3 * ha), .85); r.eyes(h, 9.6, 4.2, 4, lids(f, l, t), .45, 1.25);
      for (const e of [-1, 1]) { const a = ph * 1.4 + (e > 0 ? 0 : PI); r.limb(o, [-2, y + 3, e * 9], [5 + 11 * cos(a) * run, 2 + 5 * max(0, sin(a)) * run, e * 14], [-3, 7, e * 3], 1.5, 1.25); } return; }
    if (f.mode === 'clench' && !dead) { // It stops, takes hold of the skin on both sides, and bristles.
      const k = f.t / (TICK.clench * L.warn), e = ease(k * 2.2), up = ease((k - .4) / .6), j = sin(t * 61) * (.3 + .8 * k); r.put('p-dig-body', at(o, [-1 + j, -9 * e - 1 + 6 * up, 0], .1 * (1 - e), .16 * d), [.92 + .1 * up, .92 + .22 * up, 1]); const h = at(o, [8 + j, -4 - 5 * e, 0], .5 * e, .8 * d); r.put('p-dig-head', h, .92); r.eyes(h, 9.6, 4.2, 3.6, .3 + .5 * up, .7, .95, 1.4 + 1.2 * up); for (const s2 of [-1, 1]) r.limb(o, [s2 * 6, -4, 6 * d], [s2 * (17 + j * .3), 5 - 3 * e, 8 * d], [s2 * 4, 9, 2 * d], 1.5, 1.35); return; }
    if (s > 0 && !dead) { r.glow = .35 + .65 * s; for (const [x, a, k] of [[0, 0, 1], [-10, .17, .86], [10, -.17, .86], [-4, .07, .7], [5, -.08, .72]] as const) r.put('p-spike', at(o, [x, -1, (abs(x) === 10 ? 0 : 5) * d], a), [1, s * k * .95, 1]); r.glow = 0; r.put('p-dig-body', at(o, [0, -9, 0], 0, .16 * d), .95); return; }
    // Out as far as the waist and stuck: it paws the air, dizzy, and can't get its own weight down again.
    const out = dead ? 1 : f.mode === 'out' ? ease(f.t / .2) : f.mode === 'sink' ? 1 - ease(f.t / TICK.sink) : 0, w = sin(t * 5.2), b = at(o, [-5, -9 + 11 * out, 0], .75 + .07 * w, .2 * d); r.put('p-dig-body', b, .88); const h = at(o, [5 + w, 13 * out - 3, 0], .1 + .5 * nod(hx, hy, 18) + .12 * w + .35 * f.pain + .4 * ha, .85 * d, .2 * w); r.put('p-dig-head', h, 1.1); r.put('p-dig-jaw', at(h, [3, -1.4, 0], -.5 - .16 * sin(t * 11) - .3 * ha), .88); r.eyes(h, 9.6, 4.2, 3.6, lids(f, l, t, .7), -.35, 1.25, 1.5 * r.heat);
    for (const e of [-1, 1]) { const q = t * 8 + e * 1.4; r.limb(o, [2, 14 * out - 4, e * 8], [15 + 4 * cos(q), 9 * out + 6 * sin(q), e * 14], [1, 7, e * 5], 1.5, 1.3); }
  },
  sty(r, o, f, l, hx, hy, t, level, d) { // The nun has no eyes. She holds up the one she found.
    const L = LEVELS[level], dead = l.dead / LAST, tired = f.mode === 'tired' ? ease(f.t / .4) : 0, open = f.mode === 'shut' ? 1 - ease(f.t / .3) : f.mode === 'open' ? ease(f.t / (STY.open * L.warn * .6)) : 1 - .45 * tired, stare = f.mode === 'stare' ? 1 : 0, ha = mirth(l, t), sway = .05 * sin(t * 1.4), fall = ease(dead * 1.6);
    const b = at(o, [-10 - 5 * fall, 7 - 3 * fall, 0], sway - .07 * open + .1 * tired + .16 * f.pain + 1.3 * fall, .35 * d); r.put('p-nun-body', b, 1); const n = at(b, [3.4, 13, 0], -.45 + .75 * open - .35 * tired + .25 * ha + .1 * sin(t * 21) * stare - .1 * sway, .7 * d); r.put('p-nun-head', n, .95);
    // The eye looks at the very spot that burns.
    const E: V3 = [3 + 8 * dead * 2, mix(31, STY.eye + 5, open) + sin(t * 47) * .5 * (f.mode === 'open' ? 1 : 0) - 3 * tired - (dead ? 95 * dead * dead - 26 * dead : 0), 0], gx = f.mode === 'shut' ? max(20, hx) : max(8, (f.aim[0] - f.x) * f.dir), gy = f.mode === 'shut' ? hy - E[1] : -E[1], look = f.mode === 'shut' ? clamp(atan2(gy, gx), -.6, .5) : atan2(gy, gx); if (dead) E[1] = max(8, E[1]);
    r.put('p-nun-orb', at(o, E, look * (dead ? 1 - 4 * dead : 1), .95 * d * (1 - .3 * stare)), .84 + .05 * open, (.45 + 1.5 * open * (1 - .7 * tired) + .8 * stare) * r.heat); if (dead) return;
    // Her fingers are its lids.
    for (const e of [-1, 1]) { const wrist: V3 = [mix(5, 1, open), E[1] - mix(8, 9.5, open), e * mix(6, 6.5, open)], tip: V3 = [mix(12.6, 4 - 6 * stare, open), E[1] + mix(3.4, -1, open), e * mix(1.8, 11.5, open)], sh: V3 = [-7, 19, e * 6], m: V3 = [mix(2, -3, open), mix(15, 19, open), e * 12.5]; r.link('p-bone', o, sh, m, 10, 1.4); r.link('p-bone', o, m, wrist, 10, 1.25); r.link('p-hand', o, wrist, tip, 10, 1.4); }
  },
  lash(r, o, f, l, hx, hy, t, level, d) { // The dancer walks on her hands with her back to the ground. The whip is her own spine.
    const L = LEVELS[level], wind = f.mode === 'rear' ? ease(f.t / (LASH.rear * L.warn * .45)) : f.mode === 'crack' ? 1 - ease(f.t / .1) : 0, hit = f.mode === 'crack' ? ease(f.t / .1) : f.mode === 'back' ? 1 - ease(f.t / .4) : 0, high = f.n === 1, ph = f.from[0] * .2, walk = f.mode === 'stalk' ? 1 : 0, ha = mirth(l, t), y = 15 + sin(t * 2.2) * .7 + wind * (high ? 2.5 : -2.5) - 1.5 * hit + 1.5 * f.pain, a = wind * (high ? .34 : -.2) - .16 * hit + .05 * sin(ph) * walk;
    const b = at(o, [-2, y, 0], a, .12 * d); r.put('p-bow-body', b, [1.15, 1.45, 1.35], .9 + 1.1 * wind); const h = at(b, [12.6, 2.4, 0], -a + mix(.16, high ? .62 : -.3, wind) + .35 * nod(hx, hy, 18) + .45 * ha + .5 * f.pain, .85 * d, (high ? 0 : .55 * wind) * d + .1 * sin(t * 1.3)); r.put('p-bow-head', h, 1.2); r.eyes(h, 9.5, 8.3, 3.4, lids(f, l, t, .75) + .5 * wind, .5, 1.25, 1.6 * r.heat);
    for (const [i, x, fx] of [[0, 9, 15], [1, 8, 8], [2, -11, -13], [3, -12, -19]] as const) { const e = i % 2 ? -1 : 1, q = ph + (i === 0 || i === 3 ? 0 : PI), s = b, j = go({ p: [0, 0, 0], x: [cos(a), sin(a), 0], y: [-sin(a), cos(a), 0], z: [0, 0, 1] }, [x, 1, 0]); void s; r.limb(o, [j[0] - 2, j[1] + y, e * 4], [fx + 5 * cos(q) * walk, 1 + 4 * max(0, sin(q)) * walk, e * 10], [x > 0 ? 4 : -4, 7.5, e * 3], 1.3, .95); }
    r.glow = l.dead ? 0 : max(.75 * wind * (f.mode === 'rear' ? 1 : 0), f.mode === 'crack' ? 1 : hit * .8); const p = whip(f, level); for (let i = p.length - 2; i >= 0; i--) { const A = p[i], B = p[i + 1]; r.link('p-vert', o, [B[0] * f.dir, B[1], 0], [A[0] * f.dir, A[1], 0], 10, BONES[i] * .092); } r.link('p-hand', o, [p[10][0] * f.dir, p[10][1], 0], [p[10][0] * f.dir * 2 - p[9][0] * f.dir, p[10][1] * 2 - p[9][1], 0], 14, .7); r.glow = 0;
  },
  molar(r, o, f, l, hx, hy, t, level, d) { // The hermit wears a tooth for a house, and is all jaw below it.
    const c = f.mode === 'crouch' ? ease(f.t / .2) : 0, air = f.mode === 'leap' ? 1 : 0, land = f.mode === 'land' ? 1 : 0, ph = f.from[0] / 6, walk = f.mode === 'walk' ? 1 : 0, u = l.dead / LAST, ha = mirth(l, t), shock = land * (1 - ease((f.t - .1) / .4)), by = MOLAR.hip + walk * abs(sin(ph)) * 2 - c * 6 - shock * 8, up = f.vy > 0 ? 1 : -1, tilt = air ? .2 * up : walk * .07 * sin(ph) - .1 * c + shock * .22 * cos(f.t * 30) + .1 * ha;
    if (u > 0) { r.put('p-crown', at(o, [-10 * u, max(2, 18 + 60 * u - 150 * u * u), 0], 2.7 * ease(u * 1.3), .2 * d)); return; }
    r.put('p-crown', at(o, [0, by + 1 + 3 * air + c * sin(t * 50) * .5, 0], tilt + .12 * f.pain, .7 * d)); const g = at(o, [6 + 1.5 * c, by + 3 + c * 1.5, 0], .35 * nod(hx, hy, 18) + tilt, .7 * d); r.glow = .55 * air; r.put('p-grub', g, [.95, 1 - .3 * shock + .12 * air, .95]); r.glow = 0; r.eyes(g, 11.8, 2.9, 3.6, shock > .2 ? .15 : air ? 1.35 : lids(f, l, t, c ? .45 : .8), c || walk ? .5 : -.4, 1.35, 1.7);
    for (const [i, x, e] of [[0, 9, 1], [1, 9, -1], [2, -8, 1], [3, -8, -1]] as const) { const q = ph + (i === 0 || i === 3 ? 0 : PI), k = air ? sin(t * 19 + i * 2) * 3 : 0; r.limb(o, [x * .7, by - 5, e * 6], [x * (1.35 + .5 * c + .7 * shock) + 5 * cos(q) * walk + k, air ? -1 - 3 * up + k : 1.5 + 4 * max(0, sin(q)) * walk, e * (10 + 3 * c)], [sin(x) * 2 + (x > 0 ? 4 : -4), 3 + 5 * c, e * 3], 1.7, 1.1); }
  },
  blister(r, o, f, l, hx, hy, t, level, d) { // The nursling can't carry its own belly, and presses it when it is full.
    const L = LEVELS[level], k = f.mode === 'float' && !l.dead ? ease((f.n - BLISTER.every * (.5 + .55 * L.rest)) / (BLISTER.swell * L.warn)) : 0, wake = f.mode === 'hang' ? .12 : ease(f.t / .5), beat = sin(t * 11), ha = mirth(l, t), b = at(o, [0, beat * .8 * wake, 0], clamp(-f.vx * f.dir * .004, -.3, .3) + .06 * sin(t * 1.3), .25 * d), s = 1 + .03 * sin(t * 2.4);
    r.put('p-sack', at(b, [0, -2 - 2 * k, 0], 0, t * .1), [.9 * s * (1 - .12 * k), .9 * s * (1 + .12 * k), .9 * s * (1 - .12 * k)], (.42 + .9 * k) * (1 - l.dead)); const h = at(b, [3.5, 9 + ha, 0], (wake > .5 ? nod(hx, hy, 14) : -.9) + .3 * k + .4 * ha + .4 * f.pain, .85 * d, .12 * sin(t * 1.9)); r.put('p-babe', h, 1.15); r.eyes(h, 9.4, 7.2, 3.8, wake < .5 ? .1 : k > .2 ? .2 : lids(f, l, t, .9), k > .2 ? .6 : -.35, 1.2, 1.5 * r.heat);
    for (const e of [-1, 1]) { r.put('p-wing', at(b, [-5, 7, e * 4], .25 - .9 * (1 - wake), 0, e * (wake > .5 ? .75 + .6 * beat : -.1)), [.95, .95, 1]); const y = -8 + 2.5 * k; r.limb(b, [3, 6, e * 7.5], [8 - k, y, e * (6 - 1.5 * k)], [4, 1, e * 4.5], 1.3, 1.1); }
  },
};

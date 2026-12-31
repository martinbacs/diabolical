// The last fight, inside its chest, as rules only: no drawing, no clock, no randomness.
// He runs on the inside of a wheel of ribs with the heart hanging in the middle, then on the heart itself. Up is always away from what he stands on.
// x is the distance along the ground he stands on, any number: it repeats after one round. y is the height above it. X, Y are the picture's axes with the heart at 0,0.
import sheet from '../audio/tracks.json';
import { LEVELS, clamp, ease, touches, type Event, type Level, type Target } from '../combat';
import { CHEST } from './shape';
const { sin, cos, PI, abs, hypot, atan2, max, min, sign } = Math; const { R, r } = CHEST;
export const BEAT = 60 / sheet.tracks.boss.bpm;
export type Side = 'wall' | 'heart'; /** Radius of the ground. */ const radius = (s: Side) => s === 'wall' ? R : r;
/** Once round. */ export const round = (s: Side) => 2 * PI * radius(s);
const mod = (v: number, m: number) => ((v % m) + m) % m;
/** The short way from b to a, with its sign. */ export const way = (a: number, b: number, s: Side) => { const L = round(s); return mod(a - b + L / 2, L) - L / 2; };
/** From the ground's x, y to the picture's X, Y. */ export const plane = (s: Side, x: number, y: number): [number, number] => { const a = x / radius(s); return s === 'wall' ? [sin(a) * (R - y), -cos(a) * (R - y)] : [sin(a) * (r + y), cos(a) * (r + y)]; };
/** And back. */ export const ground = (s: Side, X: number, Y: number): [number, number] => { const l = hypot(X, Y); return s === 'wall' ? [atan2(X, -Y) * R, R - l] : [atan2(X, Y) * r, l - r]; };
/** The direction from the heart to a place on the ground, as an angle. */ export const facing = (s: Side, x: number) => s === 'wall' ? x / R - PI / 2 : PI / 2 - x / r;
/** Where he is on the other ground when he is thrown across. */ export const across = (s: Side, x: number) => s === 'wall' ? r * (PI - x / R) : R * (PI - x / r);
/** Four valves sit round the heart; this is how high they stand, and how big an open one is for his shots. */ export const VALVE = { high: 16, r: 23 };
/** Rings in the ribs, for his claw. */ export const HOOKS = Array.from({ length: 8 }, (_, i) => ({ id: 100 + i, x: (i + .5) * round('wall') / 8, y: 112 }));
/** The feet of the four vessels, where a beat runs out over the floor. */ export const FEET = [0, 1, 2, 3].map(i => (i + .25) * round('wall') / 4);
/** The floor is made of plates, and every other one can stab. */ export const PLATES = 24, PLATE = round('wall') / PLATES;

export type Attack = 'wave' | 'clot' | 'jet' | 'clench' | 'tide' | 'spear' | 'gush';
/** Seconds of build-up at Normal. */ export const WARN: Record<Attack, number> = { wave: .95, clot: .6, jet: 1.15, clench: 1, tide: 1.9, spear: .95, gush: .9 };
export const WAVE = { speed: 165, life: 2.7, r: 8, high: 13 }; /** Clots: radius, seconds in the air, and their hops. */ export const CLOT = { r: 12, fly: 1, hop: 78, high: 64, time: .82, hops: 3 };
/** The jet: how far behind him it starts, half its width, and its speed along the floor: quicker than a man runs, slower than he sprints. */ export const JET = { from: 235, r: 7, speed: { normal: 116, hard: 121, nightmare: 126 } as Record<Level, number> };
/** The stabbing plates: how high, and how long they stay out. */ export const CLENCH = { high: 56, out: .3, /** seconds that the points show before */ show: .62 };
export const TIDE = { high: 18, long: 3 * BEAT }; export const SPEAR = { r: 13, lock: .42, stay: .4, gap: 1.5 * BEAT }; export const GUSH = { r: 17, high: 150 };
export interface Cue { at: number; kind: Attack; /** beats it lasts, or how many times it stabs */ long?: number; /** two at once, on opposite sides */ both?: boolean; /** only on this level and harder */ from?: Level }
export interface Bar { name: string; beats: number; cues: Cue[] }
const cue = (at: number, kind: Attack, more: Partial<Cue> = {}): Cue => ({ at, kind, ...more }), RANK: Record<Level, number> = { normal: 0, hard: 1, nightmare: 2 };
export const PHASES: { name: string; side: Side; hp: number; bars: Bar[] }[] = [
  { name: 'It Beats', side: 'wall', hp: 140, bars: [
    { name: 'Pulse', beats: 9, cues: [cue(4, 'wave'), cue(8, 'wave')] },
    { name: 'The Spoke', beats: 13, cues: [cue(4, 'jet', { long: 7 })] },
    { name: 'Clots', beats: 12, cues: [cue(4, 'clot'), cue(10, 'wave')] },
    { name: 'The Tide', beats: 13, cues: [cue(5, 'tide'), cue(10, 'jet', { long: 4, from: 'hard' }), cue(11, 'wave')] },
    { name: 'Running Wheel', beats: 16, cues: [cue(4, 'jet', { long: 10 }), cue(8, 'wave'), cue(12, 'wave')] } ] },
  { name: 'Skin to Skin', side: 'heart', hp: 120, bars: [
    { name: 'Ribs', beats: 9, cues: [cue(4, 'spear')] },
    { name: 'Open Veins', beats: 11, cues: [cue(4, 'gush', { long: 6 }), cue(6, 'wave')] },
    { name: 'Between Ribs', beats: 12, cues: [cue(4, 'spear'), cue(7, 'wave'), cue(11, 'wave')] },
    { name: 'Bled Dry', beats: 13, cues: [cue(4, 'gush', { long: 8 }), cue(6, 'spear'), cue(11, 'wave')] } ] },
  { name: 'It Will Not Stop', side: 'wall', hp: 250, bars: [
    { name: 'The Clench', beats: 13, cues: [cue(4, 'clench', { long: 4 })] },
    { name: 'Two Spokes', beats: 24, cues: [cue(5, 'jet', { long: 17, both: true }), cue(9, 'wave'), cue(13, 'clot'), cue(19, 'wave')] },
    { name: 'Teeth and Tide', beats: 18, cues: [cue(4, 'clench', { long: 3 }), cue(13, 'tide'), cue(17, 'wave')] },
    { name: 'Bleeding Out', beats: 15, cues: [cue(3, 'clot'), cue(7, 'clench', { long: 4 }), cue(13, 'wave')] },
    { name: 'Cardiac', beats: 26, cues: [cue(4, 'jet', { long: 9, both: true }), cue(8, 'wave'), cue(12, 'wave'), cue(17, 'clench', { long: 2 }), cue(24, 'tide')] } ] },
];
/** One attack on its way. t: seconds since it began; it strikes at warn. x: where it lands. valve: the one that burns, and can be hurt. n: how often it has struck. */
export interface Act { kind: Attack; t: number; warn: number; n: number; done: boolean; x: number; dir: number; valve: number; long: number; both: boolean; hit: boolean }
export interface Clot { x: number; /** where it left the heart, in the picture */ from: [number, number]; t: number; /** 0 falling, then hops */ hop: number; dir: number; hp: number; pain: number; y: number; dead?: boolean }
export interface Fight {
  t: number; level: Level; phase: number; hp: number; full: number; side: Side; won: boolean; events: Event[];
  /** The angle of valve 0; the others follow a quarter apart. */ spin: number; /** How open each valve is, 0..1. Only an open one can be hurt. */ heat: [number, number, number, number];
  /** 0..1, jumps up with each beat of the heart. */ thump: number; attacks: Act[]; waves: { x: number; dir: number; t: number }[]; clots: Clot[]; spears: { x: number; t: number; warn: number }[];
  /** Seconds since a phase ended, while he is thrown across. Null in the fight. The zone calls land(). */ change: number | null;
  wait: number; bar: number; clock: number; cued: number; deck: number[]; seed: number; round: number; turn: number; hits: number; /** How far the music is into its beat. */ pulse: number | null; held: number; /** Plays one bar for ever, for testing. */ solo: number; ticks: number;
}
export const begin = (level: Level = 'normal', phase = 0, solo = -1): Fight => ({ t: 0, level, phase, hp: PHASES[phase].hp, full: PHASES[phase].hp, side: PHASES[phase].side, won: false, events: [], spin: PI / 2, heat: [0, 0, 0, 0], thump: 0, attacks: [], waves: [], clots: [], spears: [], change: null, wait: 2.2, bar: -1, clock: 0, cued: 0, deck: [], seed: 11, round: 0, turn: 1, hits: 0, pulse: null, held: 0, solo, ticks: 0 });
const say = (f: Fight, kind: string, x = 0, y = 0) => { f.events.push({ kind, x, y }); };
type Rules = typeof LEVELS.normal; const lead = (k: Attack, L: Rules) => WARN[k] * L.warn + (k === 'clot' ? CLOT.fly * L.warn : 0);
/** The middle of a valve, in the picture. */ export const valveAt = (f: Fight, i: number, out = VALVE.high): [number, number] => { const a = f.spin + i * PI / 2; return [cos(a) * (r + out), sin(a) * (r + out)]; };
/** On the heart: where a valve stands on the ground. */ export const valveX = (f: Fight, i: number) => (PI / 2 - f.spin - i * PI / 2) * r;
/** The valve that looks most towards a place. */ const nearest = (f: Fight, x: number) => { const a = facing(f.side, x); let best = 0, top = -2; for (let i = 0; i < 4; i++) { const c = cos(f.spin + i * PI / 2 - a); if (c > top) { top = c; best = i; } } return best; };
export const plateOf = (x: number) => mod(Math.floor(x / PLATE), PLATES);
/** 0..1: how far the plates that stab next are out; which ones. */
export function clench(a: Act): { odd: number; out: number; hurts: boolean } | null { const gap = 2 * BEAT, i = max(0, Math.ceil((a.t - a.warn - CLENCH.out) / gap)); if (i >= a.long) return null; const u = a.t - a.warn - i * gap; if (u < -CLENCH.show) return null; return { odd: (a.x + i) % 2, out: u < 0 ? .16 * ease((u + CLENCH.show) / .25) : u < .05 ? .16 + .84 * u / .05 : 1 - ease((u - CLENCH.out + .1) / .1), hurts: u >= 0 && u < CLENCH.out - .06 }; }
/** Height of the blood on the floor. */ export const flood = (a: Act) => { const u = a.t - a.warn; return u < 0 ? 5 * ease(a.t / a.warn) : u < TIDE.long ? 5 + (TIDE.high + 6 - 5) * ease(u / .12) : (TIDE.high + 6) * (1 - ease((u - TIDE.long) / .4)); };
/** Where a clot is, in the picture. */
export function clotAt(f: Fight, c: Clot): [number, number] { if (c.hop) return plane(f.side, c.x, c.y); const [X, Y] = plane(f.side, c.x, CLOT.r), k = clamp(c.t / (CLOT.fly * LEVELS[f.level].warn), 0, 1), q = k * k; return [c.from[0] + (X - c.from[0]) * q, c.from[1] + (Y - c.from[1]) * q]; }
/** How far down a rib has come: 1 is on the heart. */ export const plunge = (s: { t: number; warn: number }) => { const u = s.t - s.warn; return u < -.12 ? .22 + .08 * ease(s.t / .3) - .16 * ease((u + SPEAR.lock) / .3) : u < 0 ? .14 + .86 * ((u + .12) / .12) ** 2 : 1 - ease((u - SPEAR.stay) / .35); };

/** What each build-up is called in the sound list. */ const CUES: Record<Attack, string> = { wave: 'warnWave', clot: 'warnClot', jet: 'warnJet', clench: 'warnClench', tide: 'warnFlood', spear: 'warnSpear', gush: 'warnGush' };
function strike(f: Fight, c: Cue, h: Target, L: Rules) {
  f.turn = -f.turn; const a: Act = { kind: c.kind, t: 0, warn: WARN[c.kind] * L.warn, n: 0, done: false, x: h.x, dir: f.turn, valve: nearest(f, h.x), long: c.kind === 'clench' ? c.long! : (c.long ?? 0) * BEAT, both: !!c.both, hit: false };
  // A beat comes down the vessel whose foot is near him, but never under him.
  if (c.kind === 'wave') { const feet = f.side === 'wall' ? FEET : [0, 1, 2, 3].map(i => valveX(f, i)), least = f.side === 'wall' ? 95 : 60; a.x = [...feet].sort((p, q) => { const v = (x: number) => { const d = abs(way(x, h.x, f.side)); return d < least ? 1e4 - d : d; }; return v(p) - v(q); })[0]; }
  if (c.kind === 'clench') a.x = plateOf(h.x) % 2; if (c.kind === 'jet') { a.x = h.x - a.dir * JET.from; a.valve = nearest(f, a.x); }
  if (c.kind === 'gush') { const d = (i: number) => { const v = abs(way(valveX(f, i), h.x, 'heart')); return v < 45 ? 1e4 : v; }; a.valve = [0, 1, 2, 3].sort((p, q) => d(p) - d(q))[0]; }
  f.attacks.push(a); say(f, CUES[c.kind], h.x);
}
const RUN: Record<Attack, (f: Fight, a: Act, L: Rules, h: Target, dt: number) => void> = {
  // The heart pumps a lump down a vessel; where it reaches the ground a wave of burning blood runs out both ways. Jump.
  wave(f, a, L) { const u = a.t - a.warn; if (u >= a.n * BEAT && a.n < L.rings) { a.n++; for (const dir of [-1, 1]) f.waves.push({ x: a.x, dir, t: 0 }); say(f, 'wave', a.x); f.thump = 1; } a.done = u > (L.rings - 1) * BEAT + .35; },
  // It coughs up clots that hop after him. Under them, or shoot them.
  clot(f, a, L, h) { if (a.t >= a.warn + a.n * L.almsGap * BEAT && a.n < min(5, L.alms)) { a.n++; a.valve = nearest(f, h.x); f.clots.push({ x: h.x + h.vx * .5, from: valveAt(f, a.valve), t: 0, hop: 0, dir: 1, hp: 3, pain: 0, y: 0 }); say(f, 'clot', h.x); f.thump = max(f.thump, .6); } a.done = a.n >= min(5, L.alms) && a.t > a.warn + a.n * L.almsGap * BEAT + .3; },
  // The heart rolls until a valve points beside him. Then it bursts open, and a spoke of fire sweeps round the wheel. Nothing passes over it: run with it, or dash through.
  jet(f, a, _L, h, dt) {
    const u = a.t - a.warn; if (u < 0) { if (u < -.5) a.x = h.x - a.dir * JET.from; return; } if (!a.hit) { a.hit = true; say(f, 'jet', a.x); }
    if (u < a.long) { a.x += a.dir * JET.speed[f.level] * dt; for (const o of a.both ? [0, round('wall') / 2] : [0]) if (abs(way(h.x, a.x + o, 'wall')) < JET.r + 5) h.blow(h.x - a.dir, 'Spoke of blood'); } a.done = u > a.long + .3;
  },
  // Its ribs clench on the beat: every other plate of the floor, then the ones between.
  clench(f, a, _L, h) { const c = clench(a), i = Math.floor((a.t - a.warn) / (2 * BEAT)); if (a.t >= a.warn && i >= a.n && i < a.long) { a.n = i + 1; say(f, 'clench', h.x); f.thump = 1; } if (c?.hurts && plateOf(h.x) % 2 === c.odd && h.y < CLENCH.high) h.blow(h.x - h.vx, 'Stabbing ribs'); a.done = a.t > a.warn + (a.long - 1) * 2 * BEAT + CLENCH.out + .1; },
  // Everything swells, then the whole floor is under burning blood. Hang.
  tide(f, a, _L, h) { const u = a.t - a.warn; if (u >= 0 && !a.hit) { a.hit = true; say(f, 'flood', h.x); f.thump = 1; } if (u >= .04 && u < TIDE.long && h.y < TIDE.high) h.blow(h.x, 'Tide of blood'); a.done = u > TIDE.long + .4; },
  // On the heart: ribs come down out of the wall, one after another, each at where he stands.
  spear(f, a, L, h) { const n = 2 + L.slams; if (a.t >= a.n * SPEAR.gap * L.warn && a.n < n) { a.n++; f.spears.push({ x: h.x, t: 0, warn: a.warn }); if (a.n > 1) say(f, 'warnSpear', h.x); } a.done = a.n >= n && !f.spears.length; },
  // A valve tears open under him and stands as a pillar of fire. It can't be jumped, only shot shut.
  gush(f, a, _L, h) { const u = a.t - a.warn; if (u < 0) return; if (!a.hit) { a.hit = true; say(f, 'gush', valveX(f, a.valve)); } if (u < a.long && abs(way(h.x, valveX(f, a.valve), 'heart')) < GUSH.r + 5 && h.y < GUSH.high) h.blow(valveX(f, a.valve), 'Open vein'); a.done = u > a.long + .3; },
};
/** The valves that can be hurt now, in the picture: X, Y, radius, which. */ export const targets = (f: Fight): [number, number, number, number][] => f.change !== null || f.won ? [] : f.heat.flatMap((v, i) => v > .35 ? [[...valveAt(f, i), VALVE.r, i] as [number, number, number, number]] : []);
function next(f: Fight) {
  const n = PHASES[f.phase].bars.length; if (f.solo >= 0) return f.solo;
  if (!f.deck.length) { f.deck = Array.from({ length: n }, (_, i) => i); if (f.round++) { for (let i = n - 1; i > 0; i--) { f.seed = f.seed * 48271 % 2147483647; const j = f.seed % (i + 1); [f.deck[i], f.deck[j]] = [f.deck[j], f.deck[i]]; } if (f.deck[0] === f.bar) f.deck.push(f.deck.shift()!); } } return f.deck.shift()!;
}
function play(f: Fight, h: Target, L: Rules, dt: number) {
  if (f.bar < 0 || f.clock >= (PHASES[f.phase].bars[f.bar].beats + (f.hp < f.full / 3 ? 0 : L.pause * .5)) * BEAT) { if (f.bar < 0 && (f.wait -= dt) > 0) return; if (f.pulse !== null && f.pulse > .12 && f.pulse < .97 && (f.held += dt) < BEAT) return; f.held = 0; f.bar = next(f); f.clock = f.cued = 0; }
  f.clock += dt; PHASES[f.phase].bars[f.bar].cues.forEach((c, i) => { if (f.cued >> i & 1 || f.clock < c.at * BEAT - lead(c.kind, L)) return; f.cued |= 1 << i; if (RANK[f.level] >= RANK[c.from ?? 'normal']) strike(f, c, h, L); });
}
/** The spoke and the open vein roar until the last one is out. */ function hush(f: Fight, x: number, left: Act[]) { for (const k of ['jet', 'gush'] as const) if (f.attacks.some(a => a.kind === k && a.hit) && !left.some(a => a.kind === k && a.hit)) say(f, k + 'End', x); f.attacks = left; }
/** One step. He has already moved. */
export function step(f: Fight, h: Target, dt: number) {
  f.events = []; f.t += dt; f.thump = max(0, f.thump - dt * 3.2); for (let i = 0; i < 4; i++) f.heat[i] = max(0, f.heat[i] - dt * 4); if (f.won) return; if (f.change !== null) { f.change += dt; return; }
  const L = LEVELS[f.level], side = f.side, near = (x: number, w: number) => abs(way(h.x, x, side)) < w + 5; play(f, h, L, dt);
  // It beats by itself, too: quicker the worse it gets.
  f.ticks += dt; if (f.ticks > BEAT * (f.phase === 2 ? 1 : 2)) { f.ticks = 0; f.thump = max(f.thump, .45); say(f, 'giantHeart', h.x); }
  for (const a of [...f.attacks]) { a.t += dt; RUN[a.kind](f, a, L, h, dt); } hush(f, h.x, f.attacks.filter(a => !a.done));
  // The heart rolls: with the jet when there is one, otherwise it turns a valve towards him. On the heart it holds still under his feet.
  const j = f.attacks.find(a => a.kind === 'jet'); if (side === 'wall') { const i = j ? j.valve : nearest(f, h.x), goal = facing(side, j ? j.x : h.x) - i * PI / 2, off = mod(goal - f.spin + PI, 2 * PI) - PI; if (j && j.t >= j.warn - .3) f.spin += off; else f.spin += clamp(off, -(j ? 4 : .9) * dt, (j ? 4 : .9) * dt); }
  for (const a of f.attacks) { const k = ease(a.t / (a.warn * .8)), i = a.kind === 'jet' || a.kind === 'gush' || a.kind === 'clot' ? a.valve : nearest(f, h.x); f.heat[i] = max(f.heat[i], k); if (a.both) { const o = (i + 2) % 4; f.heat[o] = max(f.heat[o], k); } }
  for (const w of f.waves) { w.t += dt; w.x += w.dir * WAVE.speed * (side === 'heart' ? .85 : 1) * dt; if (near(w.x, WAVE.r) && h.y < WAVE.high) h.blow(w.x, 'Wave of blood'); } f.waves = f.waves.filter(w => w.t < (side === 'heart' ? 2.1 : WAVE.life));
  for (const s of f.spears) { const was = s.t - s.warn; s.t += dt; const u = s.t - s.warn; if (u < -SPEAR.lock) s.x = h.x; if (was < 0 && u >= 0) { say(f, 'spear', s.x); f.thump = .7; } if (u >= -.03 && u < .1 && near(s.x, SPEAR.r)) h.blow(s.x, 'Stabbing rib'); } f.spears = f.spears.filter(s => s.t < s.warn + SPEAR.stay + .35);
  for (const c of f.clots) {
    c.pain = max(0, c.pain - dt * 6); c.t += dt; if (!c.hop) { if (c.t >= CLOT.fly * L.warn) { c.hop = 1; c.t = 0; c.dir = sign(way(h.x, c.x, side)) || 1; c.y = CLOT.r; say(f, 'clotHop', c.x); if (near(c.x, CLOT.r) && h.y < 26) h.blow(c.x, 'Clot'); } }
    else { const k = c.t / CLOT.time; c.x += c.dir * CLOT.hop / CLOT.time * dt; c.y = CLOT.r + CLOT.high * 4 * k * (1 - k); if (touches(h, h.x + way(c.x, h.x, side), c.y, CLOT.r)) h.blow(c.x, 'Clot'); if (k >= 1) { c.t = 0; c.y = CLOT.r; if (++c.hop > CLOT.hops) { c.dead = true; say(f, 'clotBurst', c.x, 8); } else say(f, 'clotHop', c.x); } }
  }
  const open = targets(f); for (const b of h.shots) if (!b.dead) {
    const [X, Y] = plane(side, b.x, b.y); for (const [vx, vy, vr, i] of open) if (hypot(X - vx, Y - vy) < vr) { b.dead = true; f.hits++; f.hp -= h.power ?? 1; f.heat[i] = 1; say(f, 'hit', b.x, b.y); break; } if (f.hp <= 0) break; if (b.dead) continue;
    for (const c of f.clots) { const [x, y] = clotAt(f, c); if (!c.dead && hypot(X - x, Y - y) < CLOT.r + 6) { b.dead = true; c.pain = 1; if ((c.hp -= h.power ?? 1) <= 0) { c.dead = true; say(f, 'clotBurst', b.x, b.y); } else say(f, 'hit', b.x, b.y); break; } }
    if (!b.dead && side === 'wall' && hypot(X, Y) < r - 2) { b.dead = true; say(f, 'blocked', b.x, b.y); }
  } f.clots = f.clots.filter(c => !c.dead); if (f.hp <= 0) tear(f, h);
}
function tear(f: Fight, h: Target) { f.hp = 0; hush(f, h.x, []); f.waves = []; f.clots = []; f.spears = []; f.heat = [0, 0, 0, 0]; f.thump = 1; if (f.phase === 2) { f.won = true; say(f, 'heartDie', h.x, 60); } else { f.change = 0; say(f, 'heartBreak', h.x, 60); } }
/** He has come down on the other side: the next phase. */ export function land(f: Fight) { f.phase++; f.side = PHASES[f.phase].side; f.hp = f.full = PHASES[f.phase].hp; f.change = null; f.bar = -1; f.deck = []; f.round = 0; f.wait = .9; f.events.push({ kind: 'phase', x: f.phase, y: 0 }); }

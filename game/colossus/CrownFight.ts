// The fight on the halo, as rules only: no drawing, no clock, no randomness. x is the distance along the halo, any number: it repeats every ROUND.
// The giant plays four parts, timed to the boss track like the Saint's: its eyes, its sockets, its hand and its mouth.
import sheet from '../audio/tracks.json';
import { LEVELS, clamp, ease, harm, type Event, type Level, type Target } from '../combat';
import { FINGER, FINGERS, HALO_Y, RING, TILE, TILES } from './shape'; import { CROWN_SHOT, T as TAN, eyeOnPlane } from './space';
export const ROUND = 2 * Math.PI * RING, BEAT = 60 / sheet.tracks.boss.bpm;
/** The missing pieces. Piece i lies from i * TILE to (i + 1) * TILE. They are six apart, so that running before the Breath asks for a jump about every four beats. */
export const GAPS: number[] = [5, 11, 17, 23, 29, 35, 41, 47];
const mod = (v: number, m: number) => ((v % m) + m) % m;
/** The short way round from b to a, with its sign. */ export const way = (a: number, b: number) => mod(a - b + ROUND / 2, ROUND) - ROUND / 2;
export function floorAt(s: number): number { return GAPS.includes(Math.floor(mod(s, ROUND) / TILE) % TILES) ? -Infinity : 0; }
/** Firm ground near a place, for putting him back after a fall: the nearest piece with a neighbour on both sides. */
export function firm(s: number): number { for (let i = 0; i < TILES; i++) for (const d of [i, -i]) { const at = (Math.floor(s / TILE) + d + .5) * TILE; if ([-TILE, 0, TILE].every(q => floorAt(at + q) === 0)) return at; } return 0; }
/** The middle of the mouth, from the middle of the head. */ export const MOUTH: [number, number, number] = [0, -150, 330];
/** Where the mouth seems to be on his plane, like eyeOnPlane. */
export function mouthOnPlane(face: number, cam: number): [number, number] | null { const a = way(face, cam) / RING, x = MOUTH[2] * Math.sin(a), z = MOUTH[2] * Math.cos(a); if (z < 60) return null; const D = CROWN_SHOT.half / TAN, k = D / (D + RING - z); return [cam + x * k, CROWN_SHOT.y + (MOUTH[1] - HALO_Y - CROWN_SHOT.y) * k]; }

export type Attack = 'gaze' | 'weep' | 'teeth' | 'slap' | 'breath' | 'wipe';
/** Seconds of build-up at Normal. */ export const WARN: Record<Attack, number> = { gaze: .95, weep: .6, teeth: .85, slap: 1.15, breath: 2.1, wipe: 1.7 };
/** Seconds a tear falls. */ const FLY = 1.05;
/** The beam: how far behind him it touches down, how far past him it goes, and its speed along the halo. */ export const GAZE = { before: 190, after: 230, speed: 230, r: 8, high: 16 };
/** The Breath: how much it burns on both sides of the mouth at once, how fast its edge follows, and how hard its wind pushes him ahead of it. */ export const BREATH = { mouth: 105, speed: { normal: 182, hard: 190, nightmare: 196 } as Record<Level, number>, wind: 95, draw: 25, tail: 620, high: 130, /** once it has burnt him it falls this far behind, so that one mistake is one hit */ grace: 170 };
/**
 * The flat hand: it lies down beside him and is dragged along the halo, nails first. Its front hurts, and it is solid; its back is ground. He hops over the nails and rides it until the giant flings him off.
 * ahead: how far from him it lies down. wide: from the nails to the wrist. nail: this much in front carries nobody. back: how high its back is. down: when it lies, as a share of the warning. go: seconds it is dragged. toss: how fast it throws him up.
 */
export const WIPE = { ahead: 170, speed: 300, wide: 440, nail: 16, back: 32, down: .55, go: 2.05, toss: 395 };
/** How high the flat hand is above where it lies. */ export const wiped = (a: Act) => { const e = a.t - a.warn - WIPE.go; return 520 * (1 - ease(a.t / (a.warn * WIPE.down))) + (e > 0 ? 95 * ease(e / .16) - 900 * ease((e - .2) / .9) : 0); };
/** Is this place over the flat hand while it lies or is dragged? */ const under = (a: Act, x: number, from = 0) => { const q = way(x, a.x) * a.dir; return a.kind === 'wipe' && a.hit && a.t - a.warn < WIPE.go && q < -from && q > -WIPE.wide; };
/** The ground of the fight: the halo, or the back of the flat hand for whoever comes down on it. */
export const ground = (f: Fight, x: number, y: number) => y >= WIPE.back - 1 && f.attacks.some(a => under(a, x, WIPE.nail)) ? WIPE.back : floorAt(x);
const pace = (a: Act) => a.t < a.warn ? 0 : a.dir * WIPE.speed * Math.min(1, (a.t - a.warn) / .12);
/** How fast the ground moves him along. */ export const carry = (f: Fight, x: number, y: number): [number, number] => { const a = y >= WIPE.back - 1 && f.attacks.find(a => under(a, x, WIPE.nail)); return [a ? pace(a) : 0, 0]; };
/** Teeth: how far apart they land, seconds in the air, and how high they still bite. */ export const TEETH = { apart: 34, fly: .55, r: 7, high: 20 };
/** How fast the head turns after him. */ const TURN = 170;
export interface Cue { at: number; kind: Attack; /** beats the Breath lasts */ long?: number; /** only on this level and harder */ from?: Level }
export interface Bar { name: string; beats: number; cues: Cue[] }
const cue = (at: number, kind: Attack, more: Partial<Cue> = {}): Cue => ({ at, kind, ...more }), RANK: Record<Level, number> = { normal: 0, hard: 1, nightmare: 2 };
export const PHASES: { name: string; hp: number; bars: Bar[] }[] = [
  { name: 'It Sees', hp: 130, bars: [
    { name: 'The Stare', beats: 8, cues: [cue(4, 'gaze'), cue(8, 'teeth')] },
    { name: 'The Fly', beats: 8, cues: [cue(4, 'slap'), cue(8, 'gaze')] },
    { name: 'First Breath', beats: 18, cues: [cue(6, 'breath', { long: 10 })] },
    { name: 'Grief', beats: 8, cues: [cue(4, 'weep'), cue(8, 'gaze')] } ] },
  { name: 'It Weeps', hp: 170, bars: [
    { name: 'Eye and Hand', beats: 10, cues: [cue(4, 'gaze'), cue(6, 'slap'), cue(9, 'gaze')] },
    { name: 'The Ride', beats: 12, cues: [cue(5, 'wipe'), cue(11, 'gaze')] },
    { name: 'Tears and Teeth', beats: 10, cues: [cue(4, 'weep'), cue(6, 'teeth'), cue(9, 'gaze')] },
    { name: 'Half Way Round', beats: 24, cues: [cue(6, 'breath', { long: 16 }), cue(12, 'weep')] },
    { name: 'Clapping', beats: 10, cues: [cue(3, 'slap'), cue(6, 'slap'), cue(8, 'gaze')] } ] },
  { name: 'It Hates', hp: 200, bars: [
    { name: 'All of It', beats: 14, cues: [cue(3, 'gaze'), cue(6, 'slap'), cue(8, 'weep'), cue(11, 'gaze'), cue(14, 'teeth')] },
    { name: 'The Burning Ride', beats: 14, cues: [cue(5, 'wipe'), cue(9, 'weep'), cue(13, 'teeth')] },
    { name: 'Round the Head', beats: 42, cues: [cue(6, 'breath', { long: 34 }), cue(12, 'weep'), cue(20, 'weep'), cue(28, 'weep')] },
    { name: 'The Last Look', beats: 12, cues: [cue(3, 'slap'), cue(4, 'gaze'), cue(7, 'slap'), cue(9, 'weep'), cue(12, 'gaze')] } ] },
];
/**
 * One attack on its way. t: seconds since it began; it strikes at warn.
 * gaze: eye, x = where the beam touches the halo (only from warn on), dir = its way along, n = sweeps finished.
 * weep: eye it falls from. teeth: x = the middle of the row. slap: x = middle of the hand, down when t passes warn.
 * breath: x = where the mouth points, dir = the way it follows him, edge = the front of the fire, long = seconds of fire. Before warn it breathes in.
 */
export interface Act { kind: Attack; t: number; warn: number; n: number; done: boolean; x: number; y: number; dir: number; eye: number; edge: number; long: number; hit: boolean }
export interface Fight {
  t: number; level: Level; /** One third each; a burst eye is 0 and the others fill again. */ hp: [number, number, number]; /** Full health of an eye in this phase. */ full: number; phase: number; won: boolean; events: Event[];
  /** Where on the halo the head looks. */ face: number; jaw: number; /** How bright each eye burns, 0..1. Only a burning eye can be hurt. */ heat: [number, number, number]; /** -1..1 */ nod: number; lean: number;
  /** Add wind * dt to his x every step, before step(): the Breath draws him in and then drives him along. */ wind: number;
  attacks: Act[]; coals: { x: number; t: number; fly: number; eye: number; dead?: boolean }[]; fires: { x: number; t: number }[]; teeth: { x: number; t: number; fly: number }[];
  /** Where the eyes are seen on his plane right now, set by the zone before each step, because the head sways. Null: worked out from face alone. */ eyes: ([number, number] | null)[] | null;
  /** Seconds left of the pause after an eye bursts. */ change: number; wait: number; bar: number; clock: number; cued: number; deck: number[]; seed: number; round: number; side: number; hits: number;
  /** How far the music is into its beat, 0..1. A bar waits for the beat. */ pulse: number | null; held: number; /** Plays one bar for ever, for testing. */ solo: number;
}
export const begin = (level: Level = 'normal', phase = 0, solo = -1): Fight => { const full = PHASES[phase].hp, hp: [number, number, number] = [full, full, full]; for (let i = 0; i < phase; i++) hp[i] = 0; return { t: 0, level, hp, full, phase, won: false, events: [], face: 0, jaw: 0, heat: [0, 0, 0], nod: 0, lean: 0, wind: 0, attacks: [], coals: [], fires: [], teeth: [], eyes: null, change: 0, wait: 3, bar: -1, clock: 0, cued: 0, deck: [], seed: 7, round: 0, side: 1, hits: 0, pulse: null, held: 0, solo }; };
const say = (f: Fight, kind: string, x = 0, y = 0) => { f.events.push({ kind, x, y }); };
type Rules = typeof LEVELS.normal; const lead = (k: Attack, L: Rules) => WARN[k] * L.warn + (k === 'weep' ? FLY * Math.max(.85, L.warn) : k === 'teeth' ? TEETH.fly : 0);
/** The eye that attacks: the most wounded one alive, so that shooting one eye is rewarded. */ const eyeOf = (f: Fight) => { let e = -1; f.hp.forEach((v, i) => { if (v > 0 && (e < 0 || v < f.hp[e])) e = i; }); return e; };
/** Tears fall from a burst socket if there is one, otherwise from another living eye. */ const socket = (f: Fight) => { const gone = f.hp.findIndex(v => v <= 0); return gone >= 0 ? gone : (eyeOf(f) + 1) % 3; };
function strike(f: Fight, c: Cue, h: Target, L: Rules) {
  f.side = -f.side; const a: Act = { kind: c.kind, t: 0, warn: WARN[c.kind] * L.warn, n: 0, done: false, x: h.x, y: h.y + 14, dir: f.side, eye: c.kind === 'weep' ? socket(f) : eyeOf(f), edge: 0, long: (c.long ?? 0) * BEAT, hit: false };
  if (c.kind === 'breath') a.x = f.face; f.attacks.push(a); say(f, 'warn' + c.kind[0].toUpperCase() + c.kind.slice(1), h.x);
}
const near = (h: Target, x: number, r: number) => Math.abs(way(h.x, x)) < r + 5;
const RUN: Record<Attack, (f: Fight, a: Act, L: Rules, h: Target, dt: number) => void> = {
  // An eye burns, and its beam comes along the halo from one side: jump it. Harder levels look back again.
  gaze(f, a, L, h, dt) {
    if (f.hp[a.eye] <= 0) { a.done = true; return; } const u = a.t - a.warn; f.heat[a.eye] = Math.max(f.heat[a.eye], ease(a.t / a.warn));
    if (u < 0) { if (u < -.25) a.x = h.x - a.dir * GAZE.before; return; }
    if (!a.hit) { a.hit = true; a.edge = a.x + a.dir * (GAZE.before + GAZE.after); say(f, 'gaze', a.x); }
    a.x += a.dir * GAZE.speed * dt; if (near(h, a.x, GAZE.r) && h.y < GAZE.high && h.y > -8) h.blow(a.x, 'Eye beam');
    if ((a.x - a.edge) * a.dir > 0) { a.n++; if (a.n < L.rings) { a.dir = -a.dir; a.edge = a.x + a.dir * (GAZE.before + GAZE.after); say(f, 'gaze', a.x); } else a.done = true; }
  },
  // Burning tears, each to where he is heading. Changing pace is the answer.
  weep(f, a, L, h) {
    if (f.hp[a.eye] > 0) f.heat[a.eye] = Math.max(f.heat[a.eye], ease(a.t / a.warn));
    if (a.t >= a.warn + a.n * L.almsGap * BEAT && a.n < L.alms) { a.n++; f.coals.push({ x: h.x + h.vx * .45 + f.wind * .8, t: 0, fly: FLY * Math.max(.85, L.warn), eye: a.eye }); say(f, 'coal', h.x); } a.done = a.n >= L.alms && a.t > a.warn + L.alms * L.almsGap * BEAT;
  },
  // The jaw drops and it spits a row of teeth over the edge of the halo, low and all at once. They come down across him: jump them, or be gone.
  teeth(f, a, L, h) {
    f.jaw = Math.max(f.jaw, .5 * ease(a.t / a.warn)); if (a.t < a.warn - .15) a.x = h.x;
    if (!a.hit && a.t >= a.warn) { a.hit = true; for (let i = 0; i < L.spit; i++) f.teeth.push({ x: a.x + (i - (L.spit - 1) / 2) * TEETH.apart, t: 0, fly: TEETH.fly }); say(f, 'spit', a.x, 20); } a.done = a.t > a.warn + .2;
  },
  // The hand of the climb again: four fingers. One of them is always meant for him; the space beside it is safe.
  slap(f, a, _L, h) {
    const u = a.t - a.warn; if (u < -.6) a.x = h.x + a.dir * FINGERS[2]; f.nod = Math.max(f.nod, .3 * ease(a.t / a.warn));
    if (u >= 0) { if (!a.hit) { a.hit = true; say(f, 'slam', a.x); } if (u < .14) for (const q of FINGERS) if (near(h, a.x + q, FINGER)) h.blow(a.x + q, 'Slapping hand'); } a.done = u > .6;
  },
  // It lies down flat beside him and is dragged along the halo, too long to dash through. He hops over the nails onto its back; only a sprint begun in time outruns it. An eye opens to look for him, close by, and then it flings him off.
  wipe(f, a, _L, h, dt) {
    const u = a.t - a.warn; if (a.t < a.warn * WIPE.down - .5) a.x = h.x - a.dir * WIPE.ahead; f.nod = Math.max(f.nod, .3 * ease(a.t / a.warn)); if (!a.hit && a.t >= a.warn * WIPE.down) { a.hit = true; say(f, 'lie', a.x); }
    if (u >= 0 && u < WIPE.go) { if (u < dt) say(f, 'wipe', a.x); a.x += pace(a) * dt; const e = eyeOf(f); f.heat[e] = Math.max(f.heat[e], ease(u / .4)); }
    if (under(a, h.x) && h.y < WIPE.back - 2 && h.y > -8) h.blow(a.x, 'Dragging hand');
    if (u >= WIPE.go && !a.n) { a.n = 1; say(f, 'fling', a.x); const q = way(h.x, a.x) * a.dir; if (q < 0 && q > -WIPE.wide && Math.abs(h.y - WIPE.back) < 3) h.feet?.bounce(WIPE.toss); } a.done = u > WIPE.go + 1.1;
  },
  // It breathes in, and everything leans towards the mouth. Then fire fills the halo in front of it and comes after him, and its wind carries him: run round the head.
  breath(f, a, _L, h, dt) {
    const u = a.t - a.warn, off = way(h.x, a.x); f.lean = Math.max(f.lean, .6 * ease(a.t / a.warn)); const e = eyeOf(f); f.heat[e] = Math.max(f.heat[e], ease(a.t / a.warn));
    if (u < 0) { f.jaw = Math.max(f.jaw, ease(a.t / a.warn)); f.face = a.x; a.dir = Math.sign(off) || Math.sign(h.vx) || 1; f.wind = Math.abs(off) < 20 || Math.abs(off) > 500 ? 0 : -Math.sign(off) * BREATH.draw; return; }
    if (!a.hit) { a.hit = true; a.edge = a.x + a.dir * BREATH.mouth; say(f, 'breath', a.x); }
    if (u < a.long) { f.jaw = 1; a.edge += a.dir * BREATH.speed[f.level] * dt; a.x = a.edge - a.dir * BREATH.mouth; f.face = a.x; f.wind = a.dir * BREATH.wind; const back = way(h.x, a.edge) * a.dir; if (back < 5 && back > -BREATH.tail && h.y < BREATH.high && h.blow(a.x, 'The Breath')) a.edge = h.x - a.dir * BREATH.grace; }
    else { f.jaw = Math.max(f.jaw, 1 - ease((u - a.long) / .8)); a.done = u > a.long + .9; }
  },
};
/** The eyes that can be hurt now: x, y on his plane, radius, and which eye. cam: where on the halo the camera is. */
export function targets(f: Fight, cam: number): [number, number, number, number][] { const out: [number, number, number, number][] = []; if (f.change > 0 || f.won) return out; for (let i = 0; i < 3; i++) if (f.hp[i] > 0 && f.heat[i] > .35) { const e = f.eyes ? f.eyes[i] : eyeOnPlane(i, cam + way(f.face, cam), cam); if (e) out.push([...e, i === 2 ? 30 : 24, i]); } return out; }
function next(f: Fight) {
  const n = PHASES[f.phase].bars.length; if (f.solo >= 0) return f.solo;
  // First in the order that teaches them, then shuffled.
  if (!f.deck.length) { f.deck = Array.from({ length: n }, (_, i) => i); if (f.round++) { for (let i = n - 1; i > 0; i--) { f.seed = f.seed * 48271 % 2147483647; const j = f.seed % (i + 1); [f.deck[i], f.deck[j]] = [f.deck[j], f.deck[i]]; } if (f.deck[0] === f.bar) f.deck.push(f.deck.shift()!); } } return f.deck.shift()!;
}
function play(f: Fight, h: Target, L: Rules, dt: number) {
  if (f.bar < 0 || f.clock >= (PHASES[f.phase].bars[f.bar].beats + (Math.min(...f.hp.filter(v => v > 0)) < f.full / 3 ? 0 : L.pause)) * BEAT) { if (f.bar < 0 && (f.wait -= dt) > 0) return; if (f.pulse !== null && f.pulse > .12 && f.pulse < .97 && (f.held += dt) < BEAT) return; f.held = 0; f.bar = next(f); f.clock = f.cued = 0; }
  f.clock += dt; PHASES[f.phase].bars[f.bar].cues.forEach((c, i) => { if (f.cued >> i & 1 || f.clock < c.at * BEAT - lead(c.kind, L)) return; f.cued |= 1 << i; if (RANK[f.level] >= RANK[c.from ?? 'normal']) strike(f, c, h, L); });
}
/** One step. He has already moved. */
export function step(f: Fight, h: Target, dt: number, cam: number) {
  f.events = []; f.wind = 0; if (f.won) return; f.t += dt; const L = LEVELS[f.level], cool = dt * 3; f.jaw = Math.max(0, f.jaw - cool); f.nod = Math.max(0, f.nod - cool); f.lean = Math.max(0, f.lean - cool); for (let i = 0; i < 3; i++) f.heat[i] = Math.max(0, f.heat[i] - cool);
  if (f.change > 0) f.change -= dt; else play(f, h, L, dt);
  if (!f.attacks.some(a => a.kind === 'breath')) f.face += clamp(way(h.x, f.face), -TURN * dt, TURN * dt);
  for (const a of [...f.attacks]) { a.t += dt; RUN[a.kind](f, a, L, h, dt); } f.attacks = f.attacks.filter(a => !a.done);
  for (const q of f.teeth) { q.t += dt; if (q.t >= q.fly) { if (near(h, q.x, TEETH.r) && h.y < TEETH.high && h.y > -8) h.blow(q.x, 'Teeth'); if (floorAt(q.x) === 0) say(f, 'spark', q.x, 1); } } f.teeth = f.teeth.filter(q => q.t < q.fly);
  for (const c of f.coals) { c.t += dt; if (c.t >= c.fly) { c.dead = true; const on = ground(f, c.x, WIPE.back); if (near(h, c.x, 13) && h.y < Math.max(0, on) + 24) h.blow(c.x, 'Burning tear'); if (on === 0) { f.fires.push({ x: c.x, t: 0 }); say(f, 'coalLand', c.x); } } } f.coals = f.coals.filter(c => !c.dead);
  for (const q of f.fires) { q.t += dt; if (q.t > .1 && near(h, q.x, 8) && h.y < 7 && h.y > -8) h.blow(q.x, 'Fire on the halo'); } f.fires = f.fires.filter(q => q.t < .9);
  const open = targets(f, cam); for (const b of h.shots) if (!b.dead) for (const [x, y, r, i] of open) if (Math.hypot(b.x - x, b.y - y) < r + (b.wide ?? 0)) { b.dead = true; f.hits++; f.hp[i] -= harm(h, b); say(f, 'hit', b.x, b.y); if (f.hp[i] <= 0) { burst(f, i, x, y); return; } break; }
}
function burst(f: Fight, i: number, x: number, y: number) {
  f.hp[i] = 0; f.attacks = []; f.teeth = []; f.coals = []; f.fires = []; f.wind = 0; f.heat = [0, 0, 0]; f.jaw = 1; f.lean = -1; say(f, 'break', x, y);
  if (f.hp.every(v => v <= 0)) { f.won = true; say(f, 'bossDie', x, y); return; } f.phase++; f.full = PHASES[f.phase].hp; f.hp = f.hp.map(v => v > 0 ? f.full : 0) as Fight['hp']; f.bar = -1; f.deck = []; f.round = 0; f.change = 2; f.wait = .5; say(f, 'phase', f.phase);
}

// The fight on the halo, as rules only: no drawing, no clock, no randomness. x is the distance along the halo, any number: it repeats every ROUND.
// The giant plays four parts, timed to the boss track: its eyes, its sockets, its hand and its mouth. Three patterns to a phase, always in the same order, with a twist from the second time round.
// What sets this fight apart: it is sick, and what it brings up stays. Lumps of its blood land on the halo and lie in the way of everything that comes later. Shooting one costs time that its eyes could have had;
// leaving it makes the next flight, the next blow of the hand or the way back harder. A pattern dodged without a scratch leaves it open, and then the same choice again: its eyes, or the ground.
import sheet from '../audio/tracks.json';
import { LEVELS, clamp, ease, harm, touches, type Event, type Level, type Target } from '../combat';
import { CLAW, CLAWS, HALO_Y, RING, TILE, TILES } from './shape'; import { CROWN_SHOT, T as TAN, eyeOnPlane } from './space';
export const ROUND = 2 * Math.PI * RING, BEAT = 60 / sheet.tracks.boss.bpm;
/** The missing pieces. Piece i lies from i * TILE to (i + 1) * TILE. They are six apart, so that running before the flood asks for a jump about every four beats. */
export const GAPS: number[] = [5, 11, 17, 23, 29, 35, 41, 47];
const mod = (v: number, m: number) => ((v % m) + m) % m;
/** The short way round from b to a, with its sign. */ export const way = (a: number, b: number) => mod(a - b + ROUND / 2, ROUND) - ROUND / 2;
export function floorAt(s: number): number { return GAPS.includes(Math.floor(mod(s, ROUND) / TILE) % TILES) ? -Infinity : 0; }
/** Firm ground near a place, for putting him back after a fall: the nearest piece with a neighbour on both sides. */
export function firm(s: number): number { for (let i = 0; i < TILES; i++) for (const d of [i, -i]) { const at = (Math.floor(s / TILE) + d + .5) * TILE; if ([-TILE, 0, TILE].every(q => floorAt(at + q) === 0)) return at; } return 0; }
/** The middle of the mouth, from the middle of the head. */ export const MOUTH: [number, number, number] = [0, -150, 330];
/** Where the mouth seems to be on his plane, like eyeOnPlane. */
export function mouthOnPlane(face: number, cam: number): [number, number] | null { const a = way(face, cam) / RING, x = MOUTH[2] * Math.sin(a), z = MOUTH[2] * Math.cos(a); if (z < 60) return null; const D = CROWN_SHOT.half / TAN, k = D / (D + RING - z); return [cam + x * k, CROWN_SHOT.y + (MOUTH[1] - HALO_Y - CROWN_SHOT.y) * k]; }

/** Which way the hand moves between two blows, and how far it has come: 0..1. */ export const feels = (a: Act) => { const v = a.t - a.warn - (a.n - 1) * DRUM.gap * BEAT; return a.kind === 'slap' && a.n > 0 && a.n < a.times ? a.edge * ease((v - .2) / .35) : 0; };
export type Attack = 'gaze' | 'weep' | 'slap' | 'spew' | 'retch' | 'wipe';
/** Seconds of build-up at Normal. */ export const WARN: Record<Attack, number> = { gaze: .95, weep: .6, slap: 1.15, spew: 1.9, retch: .75, wipe: 1.7 };
/** Seconds that something it brings up is in the air. */ const FLY = 1.05;
/** What an eye presses out: how far behind him it touches down, how far past him it goes, and its speed along the halo. */ export const GAZE = { before: 190, after: 230, speed: { normal: 230, hard: 250, nightmare: 265 } as Record<Level, number>, r: 8, high: 16 };
/** The flood out of its mouth: how much it covers on both sides of the mouth at once, how fast its front follows him (quicker than he runs, slower than he sprints), and that it comes on harder while he is further away than near, by haste for each unit, at most rush: so a head start is no rest, and a stumble is not the end, how far back it lies. every: beats between two lumps thrown over his head, ahead: how far before him they land. */
export const FLOOD = { mouth: 105, speed: { normal: 115, hard: 119, nightmare: 122 } as Record<Level, number>, near: 48, haste: .9, rush: 62, tail: 620, every: { normal: 2.5, hard: 2, nightmare: 1.75 } as Record<Level, number>, ahead: 215, /** when it comes from the other side: how far before him the mouth stops */ swing: 135, /** once it has caught him it falls this far behind, so that one mistake is one hit */ grace: 170 };
/** How high the flood stands, that far behind its front. A leap from its front does not clear it. */ export const depth = (back: number) => 74 - 28 * Math.min(1, back / 320);
/** A cough: a row of small lumps all along the halo, then the next row into the gaps of the last. apart: between two of them. side: how many on each side of him. */ export const COUGH = { apart: 62, side: 4, rows: 3, gap: { normal: 1.25, hard: 1, nightmare: 1 } as Record<Level, number>, r: 11 };
/** A lump that lies on the halo. hp: in shots of the rifle, each one more when another falls on it. ripe: beats until it bursts, by phase; in the first phase it only sinks away. spray: how many drops it throws then. */
export const CLOT = { r: 12, high: 15, hp: 3, most: 6, ripe: [12, 11, 15], spray: [0, 3, 5], crowd: 8, /** share of its life in which it swells */ swell: .35 };
/** Drops of a burst lump: how fast sideways and up, and how they fall. */ const SPRAY = { wide: 62, up: 205, fall: 330, r: 5 };
/** The hand feels for him: beats between two blows, and how far it moves in between, which is from a finger to the middle of a gap. */ export const DRUM = { gap: 1.5, move: 79 };
/** Nearer than this to the side of a claw that came down, he was missed by a hair, and is told so. */ const CLOSE = 34;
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
/** How fast the head turns after him. */ const TURN = 170;
export interface Cue { at: number; kind: Attack; /** beats the flood lasts */ long?: number; /** how often: the beam looks back, the hand strikes again */ times?: number; /** the flood comes from before him: he has to turn round */ back?: boolean }
export interface Bar { name: string; beats: number; cues: Cue[]; /** The same pattern the next time it comes, with one thing changed. */ twist: Cue[]; /** beats of that */ long?: number }
const cue = (at: number, kind: Attack, more: Partial<Cue> = {}): Cue => ({ at, kind, ...more });
/** Full health is for one rifle: a phase takes a good player about as long as the Saint's. */
export const PHASES: { name: string; hp: number; bars: Bar[] }[] = [
  // It has found a fly on its crown: it looks, it swats, and it is sick.
  { name: 'It Sees', hp: 230, bars: [
    { name: 'The Stare', beats: 8, cues: [cue(4, 'gaze'), cue(8, 'gaze')], twist: [cue(4, 'gaze', { times: 2 }), cue(10, 'gaze')], long: 10 },
    { name: 'The Fly', beats: 9, cues: [cue(4, 'slap', { times: 2 }), cue(9, 'slap')], twist: [cue(4, 'slap', { times: 3 }), cue(10, 'slap', { times: 2 })], long: 12 },
    { name: 'Sick', beats: 19, cues: [cue(5, 'retch'), cue(12, 'spew', { long: 7 })], twist: [cue(4, 'retch'), cue(11, 'spew', { long: 10 })], long: 21 } ] },
  // Its burst eye weeps lumps that lie there and ripen. Whatever it does next, it does it among them.
  { name: 'It Weeps', hp: 300, bars: [
    { name: 'Grief', beats: 12, cues: [cue(4, 'weep'), cue(8, 'gaze'), cue(12, 'gaze')], twist: [cue(4, 'weep'), cue(7, 'gaze', { times: 2 }), cue(13, 'retch')], long: 16 },
    { name: 'The Ride', beats: 12, cues: [cue(4, 'weep'), cue(8, 'wipe'), cue(10, 'retch')], twist: [cue(3, 'weep'), cue(7, 'wipe'), cue(9, 'retch'), cue(14, 'slap', { times: 2 })], long: 16 },
    { name: 'Half Way Round', beats: 21, cues: [cue(4, 'weep'), cue(9, 'spew', { long: 12 })], twist: [cue(4, 'weep'), cue(9, 'spew', { long: 12 }), cue(15, 'weep')], long: 22 } ] },
  // One eye left, and it does not care for its own head any more. What he left lying on the way there he meets on the way back.
  { name: 'It Hates', hp: 340, bars: [
    { name: 'Eye and Hand', beats: 14, cues: [cue(3, 'weep'), cue(6, 'slap', { times: 2 }), cue(9, 'gaze'), cue(12, 'slap', { times: 2 })], twist: [cue(3, 'weep'), cue(6, 'slap', { times: 3 }), cue(11, 'gaze', { times: 2 }), cue(15, 'retch')], long: 18 },
    { name: 'There and Back', beats: 18, cues: [cue(5, 'wipe'), cue(7, 'retch'), cue(14, 'wipe'), cue(16, 'retch')], twist: [cue(3, 'weep'), cue(6, 'wipe'), cue(8, 'retch'), cue(15, 'wipe'), cue(17, 'retch')], long: 20 },
    { name: 'Round the Head', beats: 32, cues: [cue(5, 'spew', { long: 11 }), cue(21, 'spew', { long: 11, back: true })], twist: [cue(3, 'weep'), cue(7, 'spew', { long: 12 }), cue(13, 'weep'), cue(24, 'spew', { long: 14, back: true })], long: 39 } ] },
];
/** When a whole pattern has gone by without touching the hero, its strength is spent: all that is in the air comes to nothing, its head sinks on its crown and its eyes hang open. beats: for how long. harm: how much more every shot in an eye does. r: how much wider they are. */
export const SLUMP = { beats: { normal: 4, hard: 3.5, nightmare: 3 } as Record<Level, number>, harm: 3, r: 5 };
/** How far it has sunk, 0 to 1. */ export const slumped = (f: Fight) => f.open <= 0 ? 0 : Math.min(ease((SLUMP.beats[f.level] * BEAT - f.open) / .28), ease(f.open / .35));
/** Is the pattern being played with its twist? On Nightmare always. */ export const twisted = (f: Fight) => f.level === 'nightmare' || f.round > PHASES[f.phase].bars.length;
/** How many tears one weeping drops at most, whatever the level says: more than that hides the rest. */ const TEARS = 5;
/**
 * One attack on its way. t: seconds since it began; it strikes at warn.
 * gaze: eye, x = where its jet touches the halo (only from warn on), dir = its way along, n = sweeps finished, of times.
 * weep: eye it falls from. slap: x = middle of the hand, n = blows so far, of times.
 * spew: x = where the mouth points, dir = the way it follows him, edge = the front of the flood, long = seconds of it, n = lumps thrown. retch: x = where the first row stands, n = rows.
 */
export interface Act { kind: Attack; t: number; warn: number; n: number; done: boolean; x: number; y: number; dir: number; eye: number; edge: number; long: number; times: number; hit: boolean; back: boolean; /** what moves the place it aims at, units a second */ drift: number }
/** Something it brought up, on its way to the halo: from x0, y0 to x. small: it only splashes. Others stay where they land. */ export interface Glob { x0: number; y0: number; x: number; t: number; fly: number; hp: number; small: boolean; id: number; dead?: boolean }
/** A lump that lies there. hp is how much it still takes, and how big it is. */ export interface Clot { x: number; t: number; hp: number; id: number; hurt: number; dead?: boolean }
export interface Drop { x: number; y: number; vx: number; vy: number; id: number; dead?: boolean }
export interface Fight {
  t: number; level: Level; /** What is left of each eye. The living ones suffer together, so no shot in any of them is lost; a burst one is 0, and then the others fill again. */ hp: [number, number, number]; /** Full health of an eye in this phase. */ full: number; phase: number; won: boolean; events: Event[];
  /** Where on the halo the head looks. */ face: number; jaw: number; /** How bright each eye burns, 0..1: it burns when it attacks. */ heat: [number, number, number]; /** -1..1 */ nod: number; lean: number;
  attacks: Act[]; globs: Glob[]; clots: Clot[]; drops: Drop[]; /** Counts everything it brings up. */ born: number; /** Which way the last flood went. */ last: number;
  /** Where the eyes are seen on his plane right now, set by the zone before each step, because the head sways. Null: worked out from face alone. */ eyes: ([number, number] | null)[] | null;
  /** Seconds left of the pause after an eye bursts. */ change: number; wait: number; bar: number; clock: number; cued: number; /** The cues of this pattern, and its beats. */ cues: Cue[]; long: number; /** How many patterns of this phase have begun. */ round: number; side: number; turn: number; hits: number;
  /** This pattern has not touched him. The zone clears it when he falls. */ clean: boolean; /** Seconds that it still hangs there open. */ open: number; /** The pattern is over, and it hangs there or rests. */ over: boolean; rest: number; /** Jumps up with every shot that hurts it, 0..1. */ flinch: number; /** Seconds the picture has stood still, which the bar has to catch up with. */ late: number;
  /** How far the music is into its beat, 0..1. A bar waits for the beat. */ pulse: number | null; held: number; /** Plays one bar for ever, for testing. */ solo: number;
}
export const begin = (level: Level = 'normal', phase = 0, solo = -1): Fight => { const full = PHASES[phase].hp, hp: [number, number, number] = [full, full, full]; for (let i = 0; i < phase; i++) hp[i] = 0; return { t: 0, level, hp, full, phase, won: false, events: [], face: 0, jaw: 0, heat: [0, 0, 0], nod: 0, lean: 0, attacks: [], globs: [], clots: [], drops: [], born: 0, last: 1, eyes: null, change: 0, wait: 2.4, bar: -1, clock: 0, cued: 0, cues: [], long: 0, round: 0, side: 1, turn: 0, hits: 0, clean: true, open: 0, over: false, rest: 0, flinch: 0, late: 0, pulse: null, held: 0, solo }; };
const say = (f: Fight, kind: string, x = 0, y = 0) => { f.events.push({ kind, x, y }); };
type Rules = typeof LEVELS.normal; const lead = (k: Attack, L: Rules) => WARN[k] * L.warn + (k === 'weep' ? FLY * Math.max(.85, L.warn) : k === 'retch' ? FLY * .95 : 0);
/** The eye that attacks: the living ones take turns. */ const eyeOf = (f: Fight) => { const live = [0, 1, 2].filter(i => f.hp[i] > 0); return live[f.turn % live.length] ?? 0; };
/** Tears fall from a burst socket if there is one, otherwise from another living eye. */ const socket = (f: Fight) => { const gone = f.hp.findIndex(v => v <= 0); return gone >= 0 ? gone : eyeOf(f); };
function strike(f: Fight, c: Cue, h: Target, L: Rules) {
  f.side = -f.side; f.turn++; const a: Act = { kind: c.kind, t: 0, warn: WARN[c.kind] * L.warn, n: 0, done: false, x: h.x, y: h.y + 14, dir: f.side, eye: c.kind === 'weep' ? socket(f) : eyeOf(f), edge: 0, long: (c.long ?? 0) * BEAT, times: c.times ?? 1, hit: false, back: !!c.back, drift: 0 };
  if (c.kind === 'spew') a.x = f.face; if (a.back) a.dir = -f.last; f.attacks.push(a); say(f, 'warn' + c.kind[0].toUpperCase() + c.kind.slice(1), h.x);
}
/** Where a lump in the air is seen, and how near: 0 at its mouth, 1 where it lands. */ export const flight = (g: Glob): [number, number, number] => { const k = g.t / g.fly; return [g.x0 + (g.x - g.x0) * k, g.y0 * (1 - k * k) + 60 * Math.sin(Math.PI * k) * (1 - k), k]; };
/** How far a lump has ripened, 0..1. */ export const ripe = (f: Fight, c: Clot) => CLOT.spray[f.phase] ? ease(1 - (CLOT.ripe[f.phase] * BEAT - c.t) / (CLOT.ripe[f.phase] * BEAT * CLOT.swell)) : 0;
/** Brings something up. It leaves the mouth or an eye as that is seen now. */
function bring(f: Fight, x: number, from: [number, number] | null | undefined, fly: number, small: boolean, cam: number) { const at = from ?? [cam, 330]; f.globs.push({ x0: at[0], y0: at[1], x, t: 0, fly, hp: small ? 1 : CLOT.hp, small, id: ++f.born }); }
/** A lump goes to pieces, thrown apart in n drops. */
function splash(f: Fight, x: number, n: number, y = 8) { for (let i = 0; i < n; i++) { const q = i - (n - 1) / 2; f.drops.push({ x, y, vx: q * SPRAY.wide, vy: SPRAY.up - Math.abs(q) * 18, id: ++f.born }); } say(f, 'clotBurst', x, y); }
const near = (h: Target, x: number, r: number) => Math.abs(way(h.x, x)) < r + 5;
const RUN: Record<Attack, (f: Fight, a: Act, L: Rules, h: Target, dt: number, cam: number) => void> = {
  // An eye fills, and a jet of it comes along the halo from one side: jump it. With its twist it looks back.
  gaze(f, a, _L, h, dt) {
    if (f.hp[a.eye] <= 0) { a.done = true; return; } const u = a.t - a.warn; f.heat[a.eye] = Math.max(f.heat[a.eye], ease(a.t / a.warn));
    if (u < 0) { if (u < -.25) a.x = h.x - a.dir * GAZE.before; return; }
    if (!a.hit) { a.hit = true; a.edge = a.x + a.dir * (GAZE.before + GAZE.after); say(f, 'gaze', a.x); }
    a.x += a.dir * GAZE.speed[f.level] * dt; if (near(h, a.x, GAZE.r) && h.y < GAZE.high && h.y > -8) h.blow(a.x, 'Jet from its eye');
    if ((a.x - a.edge) * a.dir > 0) { a.n++; if (a.n < a.times) { a.dir = -a.dir; a.edge = a.x + a.dir * (GAZE.before + GAZE.after); say(f, 'gaze', a.x); } else a.done = true; }
  },
  // Tears as big as heads, each to where he is heading. Changing pace is the answer, and then they lie there.
  weep(f, a, L, h, _dt, cam) {
    if (f.hp[a.eye] > 0) f.heat[a.eye] = Math.max(f.heat[a.eye], ease(a.t / a.warn)); const all = Math.min(TEARS, L.alms);
    if (a.t >= a.warn + a.n * L.almsGap * BEAT && a.n < all) { a.n++; bring(f, h.x + h.vx * .45, f.eyes ? f.eyes[a.eye] : eyeOnPlane(a.eye, cam + way(f.face, cam), cam), FLY * Math.max(.85, L.warn), false, cam); say(f, 'coal', h.x); } a.done = a.n >= all && a.t > a.warn + all * L.almsGap * BEAT;
  },
  // It coughs: rows of small ones, each row into the gaps of the last. Half a step, and half a step back. Riding on its hand he takes the rows along.
  retch(f, a, _L, h, _dt, cam) {
    const gap = COUGH.gap[f.level] * BEAT, u = a.t - a.warn, v = u - a.n * gap; f.jaw = Math.max(f.jaw, u < 0 ? .75 * ease(a.t / a.warn) : .55 + .45 * Math.max(0, 1 - Math.abs(v + gap) * 5)); f.nod = Math.max(f.nod, .5 * Math.max(0, 1 - Math.abs(v + gap) * 4));
    if (u >= 0 && v >= 0 && a.n < COUGH.rows) { const fly = FLY * .95; if (!a.n) { a.drift = carry(f, h.x, h.y)[0]; a.x = h.x - a.drift * u; } const base = a.x + a.drift * (u + fly) + (a.n % 2 ? a.dir * COUGH.apart / 2 : 0); for (let i = -COUGH.side; i <= COUGH.side; i++) bring(f, base + i * COUGH.apart, mouthOnPlane(cam + way(f.face, cam), cam), fly, true, cam); a.n++; say(f, 'retch', h.x); }
    a.done = a.n >= COUGH.rows && u > (COUGH.rows - 1) * gap + .3;
  },
  // The hand of the climb again: four fingers. One of them is always meant for him; the space beside it is safe. But it feels for him: the next blow falls into the gaps of the last.
  slap(f, a, _L, h, _dt) {
    const gap = DRUM.gap * BEAT, u = a.t - a.warn, v = u - Math.min(Math.max(0, Math.floor(u / gap)), a.times - 1) * gap; if (u < -.6) a.x = h.x + a.dir * CLAWS[2]; f.nod = Math.max(f.nod, .3 * ease(a.t / a.warn));
    if (u >= a.n * gap && a.n < a.times) { if (a.n) a.x += a.edge; a.n++; a.hit = true; const mine = way(h.x, a.x); /* towards the gap he stands in */ a.edge = Math.sign(mine - CLAWS.reduce((p, q) => Math.abs(q - mine) < Math.abs(p - mine) ? q : p)) * DRUM.move || a.dir * DRUM.move; say(f, 'slam', a.x); for (const c of f.clots) if (CLAWS.some(q => Math.abs(way(c.x, a.x + q)) < CLAW + 6)) { c.dead = true; splash(f, c.x, 2); } }
    if (u >= 0 && v < .14) for (const q of CLAWS) if (near(h, a.x + q, CLAW)) h.blow(a.x + q, 'Slapping hand'); if (u >= 0 && v < .14 && v + _dt >= .14) { const q = CLAWS.map(q => way(h.x, a.x + q)).sort((p, q) => Math.abs(p) - Math.abs(q))[0]; if (Math.abs(q) < CLAW + CLOSE) f.events.push({ kind: 'close', x: h.x + q, y: 0 }); } a.done = a.n >= a.times && v > .6;
  },
  // It lies down flat beside him and is dragged along the halo, too long to dash through. He hops over the nails onto its back; only a sprint begun in time outruns it. An eye opens to look for him, close by, and then it flings him off.
  wipe(f, a, _L, h, dt) {
    const u = a.t - a.warn; if (a.t < a.warn * WIPE.down - .5) a.x = h.x - a.dir * WIPE.ahead; f.nod = Math.max(f.nod, .3 * ease(a.t / a.warn)); if (!a.hit && a.t >= a.warn * WIPE.down) { a.hit = true; say(f, 'lie', a.x); }
    if (u >= 0 && u < WIPE.go) { if (u < dt) say(f, 'wipe', a.x); a.x += pace(a) * dt; f.heat[a.eye] = Math.max(f.heat[a.eye], ease(u / .4)); for (const c of f.clots) if (Math.abs(way(c.x, a.x)) < CLOT.r) { c.dead = true; splash(f, c.x, 3, WIPE.back); } }
    if (under(a, h.x) && h.y < WIPE.back - 2 && h.y > -8) h.blow(a.x, 'Dragging hand');
    if (u >= WIPE.go && !a.n) { a.n = 1; say(f, 'fling', a.x); const q = way(h.x, a.x) * a.dir; if (q < 0 && q > -WIPE.wide && Math.abs(h.y - WIPE.back) < 3) h.feet?.bounce(WIPE.toss); } a.done = u > WIPE.go + 1.1;
  },
  // It gags, twice, and throws its head back. Then it all comes up: a flood that fills the halo under its mouth and runs after him, whichever way he chose by where he stood. Lumps fly over his head and lie in his way.
  spew(f, a, _L, h, dt, cam) {
    const u = a.t - a.warn, gag = a.t / a.warn; f.lean = Math.max(f.lean, .6 * ease(gag)); f.heat[a.eye] = Math.max(f.heat[a.eye], ease(gag));
    if (u < 0) { f.jaw = Math.max(f.jaw, .35 * Math.abs(Math.sin(gag * Math.PI * 2)) * +(gag < .75) + ease((gag - .7) / .3)); if (a.back) { const to = h.x - a.dir * FLOOD.swing; a.x += clamp(way(to, a.x), -420 * dt, 420 * dt); } else a.dir = Math.sign(way(h.x, a.x)) || Math.sign(h.vx) || 1; f.face = a.x; return; }
    if (!a.hit) { a.hit = true; f.last = a.dir; a.edge = a.x + a.dir * Math.min(FLOOD.mouth, a.back ? FLOOD.swing - 60 : FLOOD.mouth); say(f, 'spew', a.x); }
    if (u < a.long) {
      f.jaw = 1; a.edge += a.dir * (FLOOD.speed[f.level] + clamp((way(h.x, a.edge) * a.dir - FLOOD.near) * FLOOD.haste, 0, FLOOD.rush)) * dt; a.x = a.edge - a.dir * FLOOD.mouth; f.face = a.x; const back = way(h.x, a.edge) * a.dir; if (back < 5 && back > -FLOOD.tail && h.y < depth(back) && h.blow(a.x, 'What it brings up')) a.edge = h.x - a.dir * FLOOD.grace;
      if (u > (a.n + .5) * FLOOD.every[f.level] * BEAT && u < a.long - 1.6) { a.n++; const at = h.x + a.dir * FLOOD.ahead; /* never so close to a gap that one leap can't take both */ bring(f, [-46, -23, 0, 23, 46].some(d => floorAt(at + d) !== 0) ? firm(at) : at, mouthOnPlane(cam + way(f.face, cam), cam), FLY, false, cam); say(f, 'coal', h.x); }
    } else { f.jaw = Math.max(f.jaw, 1 - ease((u - a.long) / .8)); a.done = u > a.long + .9; }
  },
};
/** The eyes that can be hurt, which is every living one that he can see: x, y on his plane, radius, which eye, and how much a shot does. cam: where on the halo the camera is. */
export function targets(f: Fight, cam: number): [number, number, number, number, number][] { const out: [number, number, number, number, number][] = []; if (f.change > 0 || f.won) return out; for (let i = 0; i < 3; i++) if (f.hp[i] > 0) { const e = f.eyes ? f.eyes[i] : eyeOnPlane(i, cam + way(f.face, cam), cam); if (e) out.push([...e, (i === 2 ? 30 : 24) + (f.open > 0 ? SLUMP.r : 0), i, f.open > 0 ? SLUMP.harm : 1]); } return out; }
function play(f: Fight, h: Target, L: Rules, dt: number) {
  if (f.bar < 0 || f.clock >= f.long * BEAT) {
    if (f.bar < 0) { if ((f.wait -= dt) > 0) return; }
    else {
      if (!f.over) { if ((f.attacks.length || f.globs.length) && f.clock < (f.long + 5) * BEAT) { f.clock += dt; return; } f.over = true; f.rest = L.pause * BEAT; if (f.clean) { f.open = SLUMP.beats[f.level] * BEAT; f.rest = 0; f.attacks = []; f.globs = []; f.drops = []; say(f, 'slump', h.x); } }
      if (f.open > 0) { f.open -= dt; return; } if (f.rest > 0) { f.rest -= dt; return; }
    }
    if (f.pulse !== null && f.pulse > .12 && f.pulse < .97 && (f.held += dt) < BEAT) return; f.held = 0; const bars = PHASES[f.phase].bars; f.round++; f.bar = f.solo >= 0 ? f.solo : (f.bar + 1) % bars.length; const b = bars[f.bar], t = twisted(f); f.cues = t ? b.twist : b.cues; f.long = t ? b.long ?? b.beats : b.beats; f.clock = f.cued = f.open = 0; f.clean = true; f.over = false;
  }
  const soon = Math.min(f.late, dt * .3); f.late -= soon; f.clock += dt + soon; f.cues.forEach((c, i) => { if (f.cued >> i & 1 || f.clock < c.at * BEAT - lead(c.kind, L)) return; f.cued |= 1 << i; strike(f, c, h, L); });
}
/** One step. He has already moved. */
export function step(f: Fight, hero: Target, dt: number, cam: number) {
  f.events = []; if (f.won) return; const h: Target = Object.create(hero, { blow: { value: (x: number, what?: string) => { const hit = hero.blow(x, what); if (hit) f.clean = false; return hit; } } }); f.flinch = Math.max(0, f.flinch - dt * 5); f.t += dt; const L = LEVELS[f.level], cool = dt * 3; f.jaw = Math.max(0, f.jaw - cool); f.nod = Math.max(0, f.nod - cool); f.lean = Math.max(0, f.lean - cool); for (let i = 0; i < 3; i++) f.heat[i] = Math.max(0, f.heat[i] - cool);
  if (f.change > 0) f.change -= dt; else play(f, h, L, dt);
  if (!f.attacks.some(a => a.kind === 'spew') && f.open <= 0) f.face += clamp(way(h.x, f.face), -TURN * dt, TURN * dt);
  for (const a of [...f.attacks]) { a.t += dt; RUN[a.kind](f, a, L, h, dt, cam); } f.attacks = f.attacks.filter(a => !a.done);
  for (const g of f.globs) {
    g.t += dt; if (g.t < g.fly) continue; g.dead = true; const on = ground(f, g.x, WIPE.back), low = Math.max(0, on); if (near(h, g.x, g.small ? COUGH.r - 5 : 13) && h.y < low + 24 && h.y > low - 8) h.blow(g.x, g.small ? 'Cough' : 'Tear'); say(f, 'coalLand', g.x, low);
    if (g.small || on !== 0) continue; const old = f.clots.find(c => Math.abs(way(c.x, g.x)) < CLOT.r * 1.7); if (old) { old.hp = Math.min(CLOT.most, old.hp + g.hp); old.t = Math.min(old.t, CLOT.ripe[f.phase] * BEAT * .5); } else { f.clots.push({ x: g.x, t: 0, hp: g.hp, id: g.id, hurt: 0 }); if (f.clots.length > CLOT.crowd) f.clots.shift(); }
  } f.globs = f.globs.filter(g => !g.dead);
  // While it hangs there open nothing ripens: he can take the eyes, or clear the ground.
  for (const c of f.clots) { c.hurt = Math.max(0, c.hurt - dt * 6); if (f.open <= 0) c.t += dt; if (c.t > .25 && near(h, c.x, CLOT.r - 3) && h.y < CLOT.high && h.y > -8) h.blow(c.x, 'Lump of blood'); if (c.t > CLOT.ripe[f.phase] * BEAT) { c.dead = true; if (CLOT.spray[f.phase]) splash(f, c.x, CLOT.spray[f.phase]); } } f.clots = f.clots.filter(c => !c.dead);
  for (const q of f.drops) { q.vy -= SPRAY.fall * dt; q.x += q.vx * dt; q.y += q.vy * dt; if (touches(h, h.x + way(q.x, h.x), q.y, SPRAY.r - 1)) h.blow(q.x, 'Spray'); const on = floorAt(q.x); if (q.y < on || q.y < -90) { q.dead = true; if (on === 0) say(f, 'dropLand', q.x); } } f.drops = f.drops.filter(q => !q.dead);
  // What it brought up can be shot apart, in the air and on the ground.
  for (const b of h.shots) { if (b.dead) continue; const wide = b.wide ?? 0; for (const g of f.globs) { const [x, y, k] = flight(g); if (k > .3 && Math.hypot(way(b.x, x), b.y - y) < (g.small ? 9 : 13) + wide) { b.dead = true; if ((g.hp -= harm(h, b)) <= 0) { g.dead = true; say(f, 'clotPop', x, y); } else say(f, 'clotHit', b.x, b.y); break; } }
    if (!b.dead) for (const c of f.clots) if (Math.hypot(way(b.x, c.x), Math.max(0, Math.abs(b.y - 8) - 5)) < CLOT.r + wide) { b.dead = true; c.hurt = 1; if ((c.hp -= harm(h, b)) <= 0) { c.dead = true; say(f, 'clotPop', c.x, 8); } else say(f, 'clotHit', b.x, b.y); break; }
    if (!b.dead) for (const q of f.drops) if (Math.hypot(way(b.x, q.x), b.y - q.y) < SPRAY.r + 2 + wide) { b.dead = q.dead = true; say(f, 'clotHit', b.x, b.y); break; } }
  f.globs = f.globs.filter(g => !g.dead); f.clots = f.clots.filter(c => !c.dead); f.drops = f.drops.filter(q => !q.dead);
  const open = targets(f, cam); for (const b of h.shots) if (!b.dead) for (const [x, y, r, i, more] of open) if (Math.hypot(b.x - x, b.y - y) < r + (b.wide ?? 0)) { b.dead = true; f.hits++; f.flinch = Math.min(1, f.flinch + .35 * more * Math.min(1, b.power ?? 1)); f.events.push({ kind: 'hit', x: b.x, y: b.y, vx: b.vx, vy: b.vy, deep: more > 1 }); if (wound(f, i, harm(h, b) * more, x, y)) return; break; }
}
/** Hurts it. All living eyes suffer; the one that was hit bursts when they have had enough, and then this returns true. */
export function wound(f: Fight, i: number, by: number, x = 0, y = 0) { const left = f.hp[i] - by; f.hp = f.hp.map(v => v > 0 ? Math.max(left, 1e-6) : 0) as Fight['hp']; if (left <= 0) burst(f, i, x, y); return left <= 0; }
function burst(f: Fight, i: number, x: number, y: number) {
  f.hp[i] = 0; f.attacks = []; f.globs = []; f.clots = []; f.drops = []; f.heat = [0, 0, 0]; f.jaw = 1; f.lean = -1; say(f, 'break', x, y);
  if (f.hp.every(v => v <= 0)) { f.won = true; say(f, 'bossDie', x, y); return; } f.phase++; f.full = PHASES[f.phase].hp; f.hp = f.hp.map(v => v > 0 ? f.full : 0) as Fight['hp']; f.bar = -1; f.open = f.rest = 0; f.over = false; f.clean = true; f.round = 0; f.change = 2; f.wait = .5; say(f, 'phase', f.phase);
}

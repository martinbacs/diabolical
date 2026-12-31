// The fight on the halo, as rules only: no drawing, no clock, no randomness. x is the distance along the halo, any number: it repeats every ROUND.
// The giant plays four parts, timed to the boss track like the Saint's: its eyes, its sockets, its hand and its mouth. Built like the Saint's fight, too: one idea for each phase,
// three patterns that always come in the same order, a twist from the second time round, never more than two dangers at once, and a pattern dodged without a scratch leaves it open.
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

export type Attack = 'gaze' | 'weep' | 'slap' | 'breath' | 'wipe';
/** Seconds of build-up at Normal. */ export const WARN: Record<Attack, number> = { gaze: .95, weep: .6, slap: 1.15, breath: 2.1, wipe: 1.7 };
/** Seconds a tear falls. */ const FLY = 1.05;
/** The beam: how far behind him it touches down, how far past him it goes, and its speed along the halo. */ export const GAZE = { before: 190, after: 230, speed: { normal: 230, hard: 250, nightmare: 265 } as Record<Level, number>, r: 8, high: 16 };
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
/** How fast the head turns after him. */ const TURN = 170;
export interface Cue { at: number; kind: Attack; /** beats the Breath lasts */ long?: number; /** how often the beam comes past; the second time it looks back */ times?: number }
export interface Bar { name: string; beats: number; cues: Cue[]; /** The same pattern the next time it comes, with one thing changed. */ twist: Cue[]; /** beats of that */ long?: number }
const cue = (at: number, kind: Attack, more: Partial<Cue> = {}): Cue => ({ at, kind, ...more });
/** Full health is for one rifle: a phase takes a good player about as long as the Saint's. */
export const PHASES: { name: string; hp: number; bars: Bar[] }[] = [
  // It has found a fly on its crown: it looks, it swats, it blows.
  { name: 'It Sees', hp: 230, bars: [
    { name: 'The Stare', beats: 8, cues: [cue(4, 'gaze'), cue(8, 'gaze')], twist: [cue(4, 'gaze', { times: 2 })], long: 9 },
    { name: 'The Fly', beats: 8, cues: [cue(4, 'slap'), cue(7, 'slap')], twist: [cue(3, 'slap'), cue(5, 'slap'), cue(7, 'slap')] },
    { name: 'First Breath', beats: 15, cues: [cue(6, 'breath', { long: 8 })], twist: [cue(6, 'breath', { long: 5 }), cue(16, 'breath', { long: 5 })], long: 21 } ] },
  // Its burst eye weeps fire, and that makes everything else harder.
  { name: 'It Weeps', hp: 300, bars: [
    { name: 'Grief', beats: 9, cues: [cue(4, 'weep'), cue(9, 'gaze')], twist: [cue(4, 'weep'), cue(6, 'gaze'), cue(10, 'gaze')], long: 11 },
    { name: 'The Ride', beats: 9, cues: [cue(5, 'wipe')], twist: [cue(5, 'wipe'), cue(7, 'weep')] },
    { name: 'Half Way Round', beats: 21, cues: [cue(6, 'breath', { long: 14 }), cue(12, 'weep')], twist: [cue(6, 'breath', { long: 14 }), cue(9, 'weep'), cue(15, 'weep')] } ] },
  // One eye left, and it does not care for its own head any more.
  { name: 'It Hates', hp: 340, bars: [
    { name: 'Eye and Hand', beats: 9, cues: [cue(3, 'slap'), cue(5, 'gaze'), cue(8, 'slap')], twist: [cue(3, 'slap'), cue(4, 'gaze'), cue(7, 'slap'), cue(8, 'gaze'), cue(11, 'slap')], long: 12 },
    { name: 'There and Back', beats: 17, cues: [cue(5, 'wipe'), cue(13, 'wipe')], twist: [cue(5, 'wipe'), cue(7, 'weep'), cue(13, 'wipe'), cue(15, 'weep')] },
    { name: 'Round the Head', beats: 33, cues: [cue(6, 'breath', { long: 26 }), cue(12, 'weep'), cue(20, 'weep')], twist: [cue(6, 'breath', { long: 34 }), cue(10, 'weep'), cue(18, 'weep'), cue(26, 'weep'), cue(33, 'weep')], long: 41 } ] },
];
/** When a whole pattern has gone by without touching the hero, its strength is spent: everything that burns goes out, its head sinks on its crown and its eyes hang open. beats: for how long. harm: how much more every shot in an eye does. r: how much wider they are. */
export const SLUMP = { beats: { normal: 4, hard: 3.5, nightmare: 3 } as Record<Level, number>, harm: 3, r: 5 };
/** How far it has sunk, 0 to 1. */ export const slumped = (f: Fight) => f.open <= 0 ? 0 : Math.min(ease((SLUMP.beats[f.level] * BEAT - f.open) / .28), ease(f.open / .35));
/** Is the pattern being played with its twist? On Nightmare always. */ export const twisted = (f: Fight) => f.level === 'nightmare' || f.round > PHASES[f.phase].bars.length;
/** How many tears one weeping drops at most, whatever the level says: more than that hides the rest. */ const TEARS = 5;
/**
 * One attack on its way. t: seconds since it began; it strikes at warn.
 * gaze: eye, x = where the beam touches the halo (only from warn on), dir = its way along, n = sweeps finished, of times.
 * weep: eye it falls from. slap: x = middle of the hand, down when t passes warn.
 * breath: x = where the mouth points, dir = the way it follows him, edge = the front of the fire, long = seconds of fire. Before warn it breathes in.
 */
export interface Act { kind: Attack; t: number; warn: number; n: number; done: boolean; x: number; y: number; dir: number; eye: number; edge: number; long: number; times: number; hit: boolean }
export interface Fight {
  t: number; level: Level; /** What is left of each eye. The living ones suffer together, so no shot in any of them is lost; a burst one is 0, and then the others fill again. */ hp: [number, number, number]; /** Full health of an eye in this phase. */ full: number; phase: number; won: boolean; events: Event[];
  /** Where on the halo the head looks. */ face: number; jaw: number; /** How bright each eye burns, 0..1: it burns when it attacks. */ heat: [number, number, number]; /** -1..1 */ nod: number; lean: number;
  /** Add wind * dt to his x every step, before step(): the Breath draws him in and then drives him along. */ wind: number;
  attacks: Act[]; coals: { x: number; t: number; fly: number; eye: number; dead?: boolean }[]; fires: { x: number; t: number }[];
  /** Where the eyes are seen on his plane right now, set by the zone before each step, because the head sways. Null: worked out from face alone. */ eyes: ([number, number] | null)[] | null;
  /** Seconds left of the pause after an eye bursts. */ change: number; wait: number; bar: number; clock: number; cued: number; /** The cues of this pattern, and its beats. */ cues: Cue[]; long: number; /** How many patterns of this phase have begun. */ round: number; side: number; turn: number; hits: number;
  /** This pattern has not touched him. The zone clears it when he falls. */ clean: boolean; /** Seconds that it still hangs there open. */ open: number; /** The pattern is over, and it hangs there or rests. */ over: boolean; rest: number; /** Jumps up with every shot that hurts it, 0..1. */ flinch: number; /** Seconds the picture has stood still, which the bar has to catch up with. */ late: number;
  /** How far the music is into its beat, 0..1. A bar waits for the beat. */ pulse: number | null; held: number; /** Plays one bar for ever, for testing. */ solo: number;
}
export const begin = (level: Level = 'normal', phase = 0, solo = -1): Fight => { const full = PHASES[phase].hp, hp: [number, number, number] = [full, full, full]; for (let i = 0; i < phase; i++) hp[i] = 0; return { t: 0, level, hp, full, phase, won: false, events: [], face: 0, jaw: 0, heat: [0, 0, 0], nod: 0, lean: 0, wind: 0, attacks: [], coals: [], fires: [], eyes: null, change: 0, wait: 2.4, bar: -1, clock: 0, cued: 0, cues: [], long: 0, round: 0, side: 1, turn: 0, hits: 0, clean: true, open: 0, over: false, rest: 0, flinch: 0, late: 0, pulse: null, held: 0, solo }; };
const say = (f: Fight, kind: string, x = 0, y = 0) => { f.events.push({ kind, x, y }); };
type Rules = typeof LEVELS.normal; const lead = (k: Attack, L: Rules) => WARN[k] * L.warn + (k === 'weep' ? FLY * Math.max(.85, L.warn) : 0);
/** The eye that attacks: the living ones take turns. */ const eyeOf = (f: Fight) => { const live = [0, 1, 2].filter(i => f.hp[i] > 0); return live[f.turn % live.length] ?? 0; };
/** Tears fall from a burst socket if there is one, otherwise from another living eye. */ const socket = (f: Fight) => { const gone = f.hp.findIndex(v => v <= 0); return gone >= 0 ? gone : eyeOf(f); };
function strike(f: Fight, c: Cue, h: Target, L: Rules) {
  f.side = -f.side; f.turn++; const a: Act = { kind: c.kind, t: 0, warn: WARN[c.kind] * L.warn, n: 0, done: false, x: h.x, y: h.y + 14, dir: f.side, eye: c.kind === 'weep' ? socket(f) : eyeOf(f), edge: 0, long: (c.long ?? 0) * BEAT, times: c.times ?? 1, hit: false };
  if (c.kind === 'breath') a.x = f.face; f.attacks.push(a); say(f, 'warn' + c.kind[0].toUpperCase() + c.kind.slice(1), h.x);
}
const near = (h: Target, x: number, r: number) => Math.abs(way(h.x, x)) < r + 5;
const RUN: Record<Attack, (f: Fight, a: Act, L: Rules, h: Target, dt: number) => void> = {
  // An eye burns, and its beam comes along the halo from one side: jump it. With its twist it looks back.
  gaze(f, a, _L, h, dt) {
    if (f.hp[a.eye] <= 0) { a.done = true; return; } const u = a.t - a.warn; f.heat[a.eye] = Math.max(f.heat[a.eye], ease(a.t / a.warn));
    if (u < 0) { if (u < -.25) a.x = h.x - a.dir * GAZE.before; return; }
    if (!a.hit) { a.hit = true; a.edge = a.x + a.dir * (GAZE.before + GAZE.after); say(f, 'gaze', a.x); }
    a.x += a.dir * GAZE.speed[f.level] * dt; if (near(h, a.x, GAZE.r) && h.y < GAZE.high && h.y > -8) h.blow(a.x, 'Eye beam');
    if ((a.x - a.edge) * a.dir > 0) { a.n++; if (a.n < a.times) { a.dir = -a.dir; a.edge = a.x + a.dir * (GAZE.before + GAZE.after); say(f, 'gaze', a.x); } else a.done = true; }
  },
  // Burning tears, each to where he is heading. Changing pace is the answer.
  weep(f, a, L, h) {
    if (f.hp[a.eye] > 0) f.heat[a.eye] = Math.max(f.heat[a.eye], ease(a.t / a.warn));
    if (a.t >= a.warn + a.n * L.almsGap * BEAT && a.n < Math.min(TEARS, L.alms)) { a.n++; f.coals.push({ x: h.x + h.vx * .45 + f.wind * .8, t: 0, fly: FLY * Math.max(.85, L.warn), eye: a.eye }); say(f, 'coal', h.x); } const all = Math.min(TEARS, L.alms); a.done = a.n >= all && a.t > a.warn + all * L.almsGap * BEAT;
  },
  // The hand of the climb again: four fingers. One of them is always meant for him; the space beside it is safe.
  slap(f, a, _L, h) {
    const u = a.t - a.warn; if (u < -.6) a.x = h.x + a.dir * FINGERS[2]; f.nod = Math.max(f.nod, .3 * ease(a.t / a.warn));
    if (u >= 0) { if (!a.hit) { a.hit = true; say(f, 'slam', a.x); } if (u < .14) for (const q of FINGERS) if (near(h, a.x + q, FINGER)) h.blow(a.x + q, 'Slapping hand'); } a.done = u > .6;
  },
  // It lies down flat beside him and is dragged along the halo, too long to dash through. He hops over the nails onto its back; only a sprint begun in time outruns it. An eye opens to look for him, close by, and then it flings him off.
  wipe(f, a, _L, h, dt) {
    const u = a.t - a.warn; if (a.t < a.warn * WIPE.down - .5) a.x = h.x - a.dir * WIPE.ahead; f.nod = Math.max(f.nod, .3 * ease(a.t / a.warn)); if (!a.hit && a.t >= a.warn * WIPE.down) { a.hit = true; say(f, 'lie', a.x); }
    if (u >= 0 && u < WIPE.go) { if (u < dt) say(f, 'wipe', a.x); a.x += pace(a) * dt; f.heat[a.eye] = Math.max(f.heat[a.eye], ease(u / .4)); }
    if (under(a, h.x) && h.y < WIPE.back - 2 && h.y > -8) h.blow(a.x, 'Dragging hand');
    if (u >= WIPE.go && !a.n) { a.n = 1; say(f, 'fling', a.x); const q = way(h.x, a.x) * a.dir; if (q < 0 && q > -WIPE.wide && Math.abs(h.y - WIPE.back) < 3) h.feet?.bounce(WIPE.toss); } a.done = u > WIPE.go + 1.1;
  },
  // It breathes in, and everything leans towards the mouth. Then fire fills the halo in front of it and comes after him, and its wind carries him: run round the head.
  breath(f, a, _L, h, dt) {
    const u = a.t - a.warn, off = way(h.x, a.x); f.lean = Math.max(f.lean, .6 * ease(a.t / a.warn)); f.heat[a.eye] = Math.max(f.heat[a.eye], ease(a.t / a.warn));
    if (u < 0) { f.jaw = Math.max(f.jaw, ease(a.t / a.warn)); f.face = a.x; a.dir = Math.sign(off) || Math.sign(h.vx) || 1; f.wind = Math.abs(off) < 20 || Math.abs(off) > 500 ? 0 : -Math.sign(off) * BREATH.draw; return; }
    if (!a.hit) { a.hit = true; a.edge = a.x + a.dir * BREATH.mouth; say(f, 'breath', a.x); }
    if (u < a.long) { f.jaw = 1; a.edge += a.dir * BREATH.speed[f.level] * dt; a.x = a.edge - a.dir * BREATH.mouth; f.face = a.x; f.wind = a.dir * BREATH.wind; const back = way(h.x, a.edge) * a.dir; if (back < 5 && back > -BREATH.tail && h.y < BREATH.high && h.blow(a.x, 'The Breath')) a.edge = h.x - a.dir * BREATH.grace; }
    else { f.jaw = Math.max(f.jaw, 1 - ease((u - a.long) / .8)); a.done = u > a.long + .9; }
  },
};
/** The eyes that can be hurt, which is every living one that he can see: x, y on his plane, radius, which eye, and how much a shot does. cam: where on the halo the camera is. */
export function targets(f: Fight, cam: number): [number, number, number, number, number][] { const out: [number, number, number, number, number][] = []; if (f.change > 0 || f.won) return out; for (let i = 0; i < 3; i++) if (f.hp[i] > 0) { const e = f.eyes ? f.eyes[i] : eyeOnPlane(i, cam + way(f.face, cam), cam); if (e) out.push([...e, (i === 2 ? 30 : 24) + (f.open > 0 ? SLUMP.r : 0), i, f.open > 0 ? SLUMP.harm : 1]); } return out; }
function play(f: Fight, h: Target, L: Rules, dt: number) {
  if (f.bar < 0 || f.clock >= f.long * BEAT) {
    if (f.bar < 0) { if ((f.wait -= dt) > 0) return; }
    else {
      if (!f.over) { if ((f.attacks.length || f.coals.length) && f.clock < (f.long + 5) * BEAT) { f.clock += dt; return; } f.over = true; f.rest = L.pause * BEAT; if (f.clean) { f.open = SLUMP.beats[f.level] * BEAT; f.rest = 0; f.attacks = []; f.coals = []; f.fires = []; say(f, 'slump', h.x); } }
      if (f.open > 0) { f.open -= dt; return; } if (f.rest > 0) { f.rest -= dt; return; }
    }
    if (f.pulse !== null && f.pulse > .12 && f.pulse < .97 && (f.held += dt) < BEAT) return; f.held = 0; const bars = PHASES[f.phase].bars; f.round++; f.bar = f.solo >= 0 ? f.solo : (f.bar + 1) % bars.length; const b = bars[f.bar], t = twisted(f); f.cues = t ? b.twist : b.cues; f.long = t ? b.long ?? b.beats : b.beats; f.clock = f.cued = f.open = 0; f.clean = true; f.over = false;
  }
  const soon = Math.min(f.late, dt * .3); f.late -= soon; f.clock += dt + soon; f.cues.forEach((c, i) => { if (f.cued >> i & 1 || f.clock < c.at * BEAT - lead(c.kind, L)) return; f.cued |= 1 << i; strike(f, c, h, L); });
}
/** One step. He has already moved. */
export function step(f: Fight, hero: Target, dt: number, cam: number) {
  f.events = []; f.wind = 0; if (f.won) return; const h: Target = Object.create(hero, { blow: { value: (x: number, what?: string) => { const hit = hero.blow(x, what); if (hit) f.clean = false; return hit; } } }); f.flinch = Math.max(0, f.flinch - dt * 5); f.t += dt; const L = LEVELS[f.level], cool = dt * 3; f.jaw = Math.max(0, f.jaw - cool); f.nod = Math.max(0, f.nod - cool); f.lean = Math.max(0, f.lean - cool); for (let i = 0; i < 3; i++) f.heat[i] = Math.max(0, f.heat[i] - cool);
  if (f.change > 0) f.change -= dt; else play(f, h, L, dt);
  if (!f.attacks.some(a => a.kind === 'breath') && f.open <= 0) f.face += clamp(way(h.x, f.face), -TURN * dt, TURN * dt);
  for (const a of [...f.attacks]) { a.t += dt; RUN[a.kind](f, a, L, h, dt); } f.attacks = f.attacks.filter(a => !a.done);
  for (const c of f.coals) { c.t += dt; if (c.t >= c.fly) { c.dead = true; const on = ground(f, c.x, WIPE.back); if (near(h, c.x, 13) && h.y < Math.max(0, on) + 24) h.blow(c.x, 'Burning tear'); if (on === 0) { f.fires.push({ x: c.x, t: 0 }); say(f, 'coalLand', c.x); } } } f.coals = f.coals.filter(c => !c.dead);
  for (const q of f.fires) { q.t += dt; if (q.t > .1 && near(h, q.x, 8) && h.y < 7 && h.y > -8) h.blow(q.x, 'Fire on the halo'); } f.fires = f.fires.filter(q => q.t < .9);
  const open = targets(f, cam); for (const b of h.shots) if (!b.dead) for (const [x, y, r, i, more] of open) if (Math.hypot(b.x - x, b.y - y) < r + (b.wide ?? 0)) { b.dead = true; f.hits++; f.flinch = Math.min(1, f.flinch + .35 * more); f.events.push({ kind: 'hit', x: b.x, y: b.y, vx: b.vx, vy: b.vy, deep: more > 1 }); if (wound(f, i, harm(h, b) * more, x, y)) return; break; }
}
/** Hurts it. All living eyes suffer; the one that was hit bursts when they have had enough, and then this returns true. */
export function wound(f: Fight, i: number, by: number, x = 0, y = 0) { const left = f.hp[i] - by; f.hp = f.hp.map(v => v > 0 ? Math.max(left, 1e-6) : 0) as Fight['hp']; if (left <= 0) burst(f, i, x, y); return left <= 0; }
function burst(f: Fight, i: number, x: number, y: number) {
  f.hp[i] = 0; f.attacks = []; f.coals = []; f.fires = []; f.wind = 0; f.heat = [0, 0, 0]; f.jaw = 1; f.lean = -1; say(f, 'break', x, y);
  if (f.hp.every(v => v <= 0)) { f.won = true; say(f, 'bossDie', x, y); return; } f.phase++; f.full = PHASES[f.phase].hp; f.hp = f.hp.map(v => v > 0 ? f.full : 0) as Fight['hp']; f.bar = -1; f.open = f.rest = 0; f.over = false; f.clean = true; f.round = 0; f.change = 2; f.wait = .5; say(f, 'phase', f.phase);
}

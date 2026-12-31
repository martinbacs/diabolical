// The Pelvic Saint, as rules only: no drawing, no clock, no randomness. Ported from the attack test (boss-fights/play/fight.js),
// with the hero's own movement in place of the test's stand-in. x -192..192, y is height above the floor.
import sheet from '../audio/tracks.json';
import * as Lungs from '../zone/lungs';
import { LEVELS, clamp, ease, touches, type Event, type Jumper, type Level, type Target } from '../combat';
export const MOUTH: [number, number] = [0, 116], HEART: [number, number] = [0, 67], REST: Record<number, [number, number]> = { [-1]: [-112, 58], 1: [112, 58] };
export type Attack = 'spit' | 'alms' | 'hand' | 'sweep' | 'litany' | 'bite' | 'toll' | 'tide' | 'offering';
/** Seconds of warning at Normal. */ export const WARN: Record<Attack, number> = { spit: .75, alms: .6, hand: .85, sweep: .9, litany: .85, bite: 1.25, toll: 1, tide: 1.4, offering: 1.9 };
/** Seconds in one beat of the music he fights to. Everything he does lands on a beat, so it can be learned like a drum part. */ export const BEAT = 60 / sheet.tracks.boss.bpm;
/** One blow. at: the beat it lands on (for coals, the first one). side, times and every are for the tolling hand. from: only on this level and harder. */
export interface Cue { at: number; kind: Attack; side?: number; times?: number; every?: number; from?: Level }
/** A few bars that are always the same. Three parts of him play: mouth (spit, bite), heart (alms, litany) and hands (hand, sweep, toll). */
export interface Bar { name: string; beats: number; cues: Cue[] }
export const PART: Record<Attack, 'mouth' | 'heart' | 'hands'> = { spit: 'mouth', bite: 'mouth', alms: 'heart', litany: 'heart', hand: 'hands', sweep: 'hands', toll: 'hands', tide: 'hands', offering: 'hands' };
const cue = (at: number, kind: Attack, more: Partial<Cue> = {}): Cue => ({ at, kind, ...more });
export const PHASES: { name: string; hp: number; bars: Bar[] }[] = [
  // The parts take turns, and only the last bars let two of them speak at once.
  { name: 'The Blessing', hp: 125, bars: [
    { name: 'Grace', beats: 8, cues: [cue(3, 'spit'), cue(5, 'hand'), cue(7, 'spit')] },
    { name: 'Ashes', beats: 8, cues: [cue(3, 'alms'), cue(7, 'hand')] },
    { name: 'Applause', beats: 8, cues: [cue(3, 'hand'), cue(5, 'hand'), cue(7, 'hand')] },
    { name: 'First Mass', beats: 8, cues: [cue(3, 'alms'), cue(5, 'spit'), cue(7, 'hand')] } ] },
  // Two at once. One hand keeps time like a bell, and something else asks him to move meanwhile.
  { name: 'The Open Rib', hp: 190, bars: [
    { name: 'Bell and Ash', beats: 8, cues: [cue(3, 'toll', { side: 1, times: 2, every: 4 }), cue(4, 'alms')] },
    { name: 'The Tongue Answers', beats: 8, cues: [cue(3, 'toll', { side: -1, times: 2, every: 4 }), cue(5, 'spit'), cue(9, 'spit')] },
    { name: 'The Tide', beats: 8, cues: [cue(4, 'tide')] },
    { name: 'Open Rib', beats: 8, cues: [cue(3, 'litany'), cue(6, 'spit'), cue(8, 'hand')] },
    { name: 'Embrace', beats: 8, cues: [cue(3, 'sweep'), cue(5, 'alms')] } ] },
  // All three.
  { name: 'Communion', hp: 240, bars: [
    { name: 'Communion', beats: 12, cues: [cue(3, 'bite'), cue(6, 'toll', { side: 1, times: 2, every: 4 }), cue(8, 'alms')] },
    { name: 'Three Voices', beats: 12, cues: [cue(3, 'toll', { side: -1, times: 3, every: 4 }), cue(4, 'alms'), cue(6, 'spit'), cue(10, 'spit')] },
    { name: 'The Offering', beats: 12, cues: [cue(5, 'offering', { times: 2, every: 4 }), cue(11, 'spit')] },
    { name: 'Absolution', beats: 12, cues: [cue(3, 'litany'), cue(6, 'spit'), cue(8, 'toll', { side: 1, times: 1 }), cue(10, 'spit')] },
    { name: 'High Tide', beats: 12, cues: [cue(4, 'tide'), cue(5, 'spit'), cue(7, 'alms'), cue(11, 'hand')] },
    { name: 'Last Embrace', beats: 12, cues: [cue(3, 'sweep'), cue(5, 'alms'), cue(7, 'spit'), cue(9, 'hand')] } ] },
];
const RANK: Record<Level, number> = { normal: 0, hard: 1, nightmare: 2 }, HALF = 5;
/** Where the tolling hand strikes. */ const BELL = 156;
/** Warning on a level. He can sprint no faster on the harder ones, so the weight takes its time on all of them. */ const wait = (k: Attack, L: Rules) => WARN[k] * (k === 'offering' ? 1 : L.warn);
/** How long before it lands an attack has to begin. */ const lead = (k: Attack, L: Rules) => wait(k, L) + (k === 'alms' ? FLY(L) : k === 'hand' || k === 'toll' ? .12 : 0), FLY = (L: Rules) => .95 * Math.max(.85, L.warn);
/** Seconds between rings. Under 1.3 the hero has no time to turn. */ const RING = 3 * BEAT;
/** The skull that comes down: how far to each side its teeth crush, when its jaws let the first fire out, the time between fires, and how long it hangs still before it drops. */ export const SKULL = { half: 34, first: .45, gap: 1.05, still: .45 };
/** When the skull lets go of the floor, counted from the slam. */ export const lift = (a: Act) => SKULL.first + (a.rolls - 1) * SKULL.gap + .95;
/** How far the fallen skull's jaws are open, 0..1: they part before each fire and close after it. */ export const jaws = (a: Act) => { let k = 0; for (let i = 0; i < a.rolls; i++) { const v = a.t - a.warn - SKULL.first - i * SKULL.gap; k = Math.max(k, Math.min(ease((v + .3) / .3), 1 - ease((v - .25) / .3))); } return k; };
/** The Tide: a wall of ash he pushes across the floor. Too high to jump and too thick to dash through; the lungs that break through his floor throw him over it. */ export const TIDE = { half: 65, high: 80, speed: 250, from: 257 };
/** His two lungs, as on the road. Each fills so that whoever is on it is at the top of the throw when the wall passes under. */ export const LUNGS = [-95, 95], LUNG = { sunk: -16, top: 10, half: 26, before: .65 };
/** The Offering: he lifts himself under the roof, and his whole weight comes down. Only the space under the hand he holds out is safe, first at one wall, then at the other: sprint. */ export const OFFER = { x: 126, half: 34, high: 46, lasts: .22 };
/** How far his body is above (or below) where it belongs while he offers. */ export const weight = (a: Act) => { const every = (a.every ?? 4) * BEAT, i = Math.min(a.n, a.times! - 1), u = a.t - a.warn - i * every, last = a.n >= a.times!, up = (k: number) => 34 * ease(k); if (u < 0) return i && u > -every + .5 || !i ? up((u + 1.4) / 1) * (1 - ease((u + .12) / .12)) - 40 * ease((u + .12) / .12) : 0; return -40 * (1 - ease((u - .45) / (last ? .8 : .6))); };
interface Open { angle: number; wide: number; x: number }
export interface Act { kind: Attack; t: number; warn: number; n: number; rolls: number; done: boolean; x: number; y: number; side: number; gap: number; hit?: boolean; again?: boolean; quick?: boolean; times?: number; every?: number; open?: Open; rings?: { x: number; at: number }[] }
export interface Fight { t: number; level: Level; only: Attack | null; /** plays one bar for ever, for testing */ solo: number; /** bars to come */ deck: number[]; seed: number; bar: number; /** seconds into the bar */ clock: number; /** cues of this bar already begun */ cued: number; /** His lungs: how far they stand out of the floor, 0 to 1. */ rise: number; lungs: Lungs.Lung[]; dents: number[]; /** how far the music is into its beat, 0 to 1, when there is any: a bar waits for the beat to begin */ pulse: number | null; /** seconds it has waited for that */ held: number; phase: number; hp: number; step: number; wait: number; turn: number; won: boolean; change: number; hits: number; bolts: { x: number; y: number; vx: number; vy: number; r: number; ring?: boolean; dead?: boolean }[]; coals: { x: number; t: number; fly: number; dead?: boolean }[]; fires: { x: number; t: number }[]; waves: { x: number; d: number; t: number; fire?: boolean }[]; attacks: Act[]; events: Event[]; hands: Record<number, { x: number; y: number }> }
export const begin = (level: Level = 'normal', phase = 0, only: Attack | null = null, solo = -1): Fight => ({ t: 0, level, only, solo, deck: [], seed: 1, bar: -1, clock: 0, cued: 0, rise: 0, lungs: LUNGS.map(x => ({ x, y: LUNG.sunk, phase: 0, every: 4 * BEAT })), dents: [0, 0], pulse: null, held: 0, phase, hp: PHASES[phase].hp, step: 0, wait: only ? .8 : 1.6, turn: 1, won: false, change: 0, hits: 0, bolts: [], coals: [], fires: [], waves: [], attacks: [], events: [], hands: { [-1]: { x: REST[-1][0], y: REST[-1][1] }, 1: { x: REST[1][0], y: REST[1][1] } } });
const say = (s: Fight, kind: string, x = 0, y = 0) => { s.events.push({ kind, x, y }); };
const home = (h: { x: number; y: number }, side: number) => { h.x += (REST[side][0] - h.x) * .08; h.y += (REST[side][1] - h.y) * .08; };
function strike(s: Fight, kind: Attack, h: Target, extra: Partial<Act> = {}) {
  const a: Act = { kind, t: 0, warn: wait(kind, LEVELS[s.level]), n: 0, rolls: LEVELS[s.level].rolls, done: false, x: h.x, y: h.y + 12, side: h.x < 0 ? -1 : 1, gap: 0, ...extra };
  if (kind === 'bite') a.gap = clamp(h.x, -100, 100); s.attacks.push(a); say(s, 'warn' + kind[0].toUpperCase() + kind.slice(1), a.x); return a;
}
/** Where a ring's opening points: a floor position the hero can reach, never the spot they already stand on. */
function opening(s: Fight, from: number): Open {
  const at = (x: number) => Math.atan2(11 - HEART[1], x - HEART[0]), here = at(from); s.turn = Math.abs(from) > 60 ? -Math.sign(from) : -s.turn; let x = from, wide = 0;
  for (let i = 0; i < 40; i++) { x = clamp(x + s.turn * 3, -170, 170); wide = 21 / Math.hypot(x - HEART[0], 11 - HEART[1]); if (Math.abs(at(x) - here) > wide + .16) break; } return { x, angle: at(x), wide };
}
type Rules = typeof LEVELS.normal;
const RUN: Record<Attack, (s: Fight, a: Act, L: Rules, h: Target, dt: number) => void> = {
  // Aimed. A thread of ember follows you, then stops: that is the moment to move.
  spit(s, a, L, h) {
    const lock = a.warn - .22, count = L.spit; if (a.t < lock || L.restream && a.n > 0 && a.n < count) { a.x = h.x; a.y = h.y + 12; }
    if (a.t >= a.warn + a.n * .15 && a.n < count) { const dx = a.x - MOUTH[0], dy = a.y - MOUTH[1], d = Math.hypot(dx, dy); a.n++; s.bolts.push({ x: MOUTH[0], y: MOUTH[1], vx: dx / d * 210, vy: dy / d * 210, r: 4 }); say(s, 'spit', ...MOUTH); }
    a.done = a.t > a.warn + count * .15 + .2;
  },
  // Out of the background, toward the screen. Harmless in the air; each one lands on its own mark.
  alms(s, a, L, h) { if (a.t >= a.warn + a.n * L.almsGap * BEAT && a.n < L.alms) { a.n++; s.coals.push({ x: h.x, t: 0, fly: FLY(L) }); say(s, 'coal', ...HEART); } a.done = a.t > a.warn + L.alms * L.almsGap * BEAT + .1; },
  // From above. The hand hunts, stops, falls. Then it is stuck in the floor and can be hurt.
  hand(s, a, L, h, dt) {
    const lock = a.warn - .27, m = s.hands[a.side], fall = .12, stay = a.quick ? .4 : 1, u = a.t - a.warn; if (a.t < lock) a.x = clamp(h.x, -165, 165);
    if (u < 0) { m.x += (a.x - m.x) * .2; m.y += (98 + Math.max(0, a.t - lock) * 40 - m.y) * .16; }
    else if (u < fall + .08) { m.x = a.x; m.y = Math.max(8, m.y - 98 / fall * dt); if (Math.abs(h.x - m.x) < 20 + HALF && h.y < m.y + 14) h.blow(m.x, 'Hand slam'); if (m.y === 8 && !a.hit) { a.hit = true; say(s, 'slam', m.x, 0); if (L.wave) for (const d of [-1, 1]) s.waves.push({ x: m.x + d * 18, d, t: 0 }); } }
    else if (u > fall + stay) { home(m, a.side); if (s.only && L.slams > 1 && !a.again) { a.again = true; strike(s, 'hand', h, { again: true, side: -a.side }); } }
    a.done = u > fall + stay + (a.quick ? .15 : .5);
  },
  // One hand keeps time at the wall. Every blow sends a wave the whole way across: jump it, and be ready for the next.
  toll(s, a, _L, h, dt) {
    const m = s.hands[a.side], every = (a.every ?? 4) * BEAT, x = a.side * BELL, i = Math.min(a.n, a.times! - 1), u = a.t - a.warn - i * every, last = a.n >= a.times!;
    if (u < 0) { m.x += (x - m.x) * .2; if (u > -a.warn * .8) m.y += (98 + Math.max(0, u + .27) * 40 - m.y) * .16; }
    else if (u < .2) { m.x = x; m.y = Math.max(8, m.y - 98 / .12 * dt); if (Math.abs(h.x - x) < 20 + HALF && h.y < m.y + 14) h.blow(x, 'Bell hand'); if (m.y === 8 && !last) { a.n++; say(s, 'slam', x, 0); s.waves.push({ x: x - a.side * 18, d: -a.side, t: 0 }); } }
    if (last && u > .9) home(m, a.side); a.done = last && u > 1.3;
  },
  // From both walls at once, meeting where you stood. Jump as they close.
  sweep(s, a, L, h) {
    const u = (a.t - a.warn) / L.sweep, lock = a.warn - .2; if (a.t < lock) a.x = clamp(h.x, -80, 80);
    for (const d of [-1, 1]) { const m = s.hands[d]; if (u < 0) { m.x += (d * 178 - m.x) * .14; m.y += (10 - m.y) * .12; } else if (u < 1) { m.x = d * 178 + (a.x + d * 14 - d * 178) * u; m.y = 10; if (Math.abs(h.x - m.x) < 17 + HALF && h.y < 24) h.blow(m.x, 'Sweeping hands'); } else home(m, d); }
    if (u >= 1 && !a.hit) { a.hit = true; say(s, 'slam', a.x, 8); } a.done = u > 1 && a.t > a.warn + L.sweep + .6;
  },
  // A ring in every direction with one opening, marked on the floor in the hero's own light.
  litany(s, a, L, h) {
    if (!a.open) { a.open = opening(s, h.x); a.rings = [{ x: a.open.x, at: a.warn }]; } const o = a.open;
    if (a.t >= a.warn + a.n * RING && a.n < L.rings) {
      a.n++; say(s, 'ring', ...HEART); for (let i = 0; i < 72; i++) { const g = i / 72 * Math.PI * 2 - Math.PI, off = Math.abs((g - o.angle + Math.PI * 3) % (Math.PI * 2) - Math.PI); if (off > o.wide) s.bolts.push({ x: HEART[0], y: HEART[1], vx: Math.cos(g) * 115, vy: Math.sin(g) * 115, r: 3, ring: true }); }
      if (a.n < L.rings) { a.open = opening(s, o.x); a.rings!.push({ x: a.open.x, at: a.warn + a.n * RING }); }
    }
    a.done = a.t > a.warn + (L.rings - 1) * RING + .15;
  },
  // The skull leaves the body, hangs over the hero and drifts after them, slower than they run. It stops, its jaw drops open, then it comes down: be out from under it.
  // Its jaws crack open on the floor and fire rolls out to both sides: jump it. The skull lies there until the last fire is out, and can be shot.
  bite(s, a, _L, h, dt) {
    const u = a.t - a.warn; if (u < -SKULL.still) a.gap += clamp(clamp(h.x, -100, 100) - a.gap, -65 * dt, 65 * dt); if (u >= 0 && u < .12 && Math.abs(h.x - a.gap) < SKULL.half + HALF) h.blow(a.gap, 'Falling skull'); if (u >= 0 && !a.hit) { a.hit = true; say(s, 'bite', a.gap); }
    if (a.n < a.rolls && u >= SKULL.first + a.n * SKULL.gap) { a.n++; say(s, 'skullFire', a.gap); for (const d of [-1, 1]) s.waves.push({ x: a.gap + d * 38, d, t: 0, fire: true }); } a.done = u > lift(a) + .35;
  },
  // His hand pushes a wall of ash through the hall, from the wall that is further away. The lungs come up through the floor and fill: be on one.
  tide(s, a, _L, h) {
    const u = a.t - a.warn, m = s.hands[a.side]; if (!a.quick) { a.quick = true; for (const l of s.lungs) l.phase = 1 - (s.t + a.warn + (TIDE.from + a.side * -l.x) / TIDE.speed - LUNG.before) / l.every! % 1; }
    a.x = a.side * (TIDE.from - TIDE.speed * Math.max(0, u)); if (u < 0) { m.x += (a.side * 178 - m.x) * .14; m.y += (12 - m.y) * .12; } else if (a.x * a.side > -TIDE.from) { m.x = clamp(a.x + a.side * TIDE.half * .6, -200, 200); m.y = 12; if (!a.hit) { a.hit = true; say(s, 'tide', 0, 10); } }
    if (u >= 0 && Math.abs(h.x - a.x) < TIDE.half && h.y < TIDE.high) h.blow(a.x, 'Wall of ash'); a.done = a.x * a.side <= -TIDE.from;
  },
  offering(s, a, _L, h) {
    const every = (a.every ?? 4) * BEAT, i = Math.min(a.n, a.times! - 1), u = a.t - a.warn - i * every, last = a.n >= a.times!, side = i % 2 ? -a.side : a.side; a.x = side * OFFER.x;
    // The hand he holds out stays until the weight has landed, then the other one is held out at the other wall.
    const m = s.hands[side]; if (!last) { m.x += (a.x - m.x) * .16; m.y += (OFFER.high - m.y) * .16; home(s.hands[-side], -side); }
    if (u >= 0 && !last) { if (!a.hit) { a.hit = true; say(s, 'weight', 0, 10); } if (Math.abs(h.x - a.x) > OFFER.half) h.blow(0, 'His whole weight'); if (u >= OFFER.lasts) { a.n++; a.hit = a.n >= a.times!; } }
    if (last) home(m, side); a.done = last && u > 1.3;
  },
};
/** The lungs: whatever lands or stands on one is thrown while it fills, and bounces otherwise. */
function breathe(s: Fight, h: Jumper, dt: number) {
  s.lungs.forEach((l, i) => {
    s.dents[i] = Math.max(0, s.dents[i] - dt * 4); if (s.rise < .6) return; const y = lungTop(s, i), near = Math.abs(h.x - l.x), up = Lungs.throwing(l, s.t, AWAKE);
    if (near < Lungs.HALF && !h.grounded && h.vy <= 0 && h.y <= y && h.y > y - 22 || h.grounded && near < LUNG.half && Lungs.breath(l, s.t) < .1) { h.y = y; h.bounce(up ? Lungs.THROW : Lungs.hop(l, s.t)); s.dents[i] = 1; say(s, up ? 'lungThrow' : 'lung', l.x, y); }
  });
}
const AWAKE = Lungs.rest(); /** Height of the top of a lung. */ export const lungTop = (s: Fight, i: number) => Lungs.top(s.lungs[i], s.t, AWAKE);
/** The places that can be hurt right now: always the part that is attacking. */
export function targets(s: Fight): [number, number, number][] {
  const out: [number, number, number][] = []; if (s.change > 0 || s.won) return out;
  for (const a of s.attacks) {
    if (a.kind === 'spit') out.push([...MOUTH, 17]); if (a.kind === 'alms' || a.kind === 'litany') out.push([...HEART, 22]);
    if (a.kind === 'hand' || a.kind === 'toll') out.push([s.hands[a.side].x, s.hands[a.side].y + 8, 20]); if (a.kind === 'sweep') for (const d of [-1, 1]) out.push([s.hands[d].x, s.hands[d].y + 8, 18]);
    if (a.kind === 'tide' && a.t > a.warn * .4) out.push([s.hands[a.side].x, s.hands[a.side].y + 8, 20]); if (a.kind === 'offering') out.push([HEART[0], HEART[1] + weight(a), 24]);
    if (a.kind === 'bite' && a.t > a.warn + .1) out.push([a.gap, 66, 34]);
  } return out;
}
/** The next bar. A phase first plays its bars in the order that teaches them, then shuffles them, never the same one twice running. */
function next(s: Fight) {
  const n = PHASES[s.phase].bars.length; if (s.solo >= 0) return s.solo;
  if (!s.deck.length) { s.deck = Array.from({ length: n }, (_, i) => i); if (s.step) { for (let i = n - 1; i > 0; i--) { s.seed = s.seed * 48271 % 2147483647; const j = s.seed % (i + 1); [s.deck[i], s.deck[j]] = [s.deck[j], s.deck[i]]; } if (s.deck[0] === s.bar) s.deck.push(s.deck.shift()!); } }
  return s.deck.shift()!;
}
/** Plays the bars. In the last third of a phase nothing separates them any more. */
function play(s: Fight, h: Target, L: Rules, dt: number) {
  if (s.bar < 0 || s.clock >= (PHASES[s.phase].bars[s.bar].beats + (s.hp < PHASES[s.phase].hp / 3 ? 0 : L.pause)) * BEAT) { if (s.bar < 0 && (s.wait -= dt) > 0) return; if (s.pulse !== null && s.pulse > .12 && s.pulse < .97 && (s.held += dt) < BEAT) return; s.held = 0; s.bar = next(s); s.step++; s.clock = s.cued = 0; }
  s.clock += dt; const cues = PHASES[s.phase].bars[s.bar].cues;
  // Harder levels need less time before a blow, so its beginning moves and the beat it lands on does not.
  cues.forEach((c, i) => {
    if (s.cued >> i & 1 || s.clock < c.at * BEAT - lead(c.kind, L)) return; s.cued |= 1 << i; if (RANK[s.level] < RANK[c.from ?? 'normal']) return;
    const extra: Partial<Act> = { times: c.times ?? 1, every: c.every }; if (c.side) extra.side = c.side;
    if (c.kind === 'hand') { extra.side = h.x < 0 ? -1 : 1; extra.quick = true; if (s.attacks.some(a => PART[a.kind] === 'hands' && a.side === extra.side)) extra.side = -extra.side!; }
    if (c.kind === 'tide') extra.side = h.x < 0 ? 1 : -1; if (c.kind === 'offering') { extra.side = h.x < 0 ? -1 : 1; }
    // The first skull breathes once on every level, so it teaches itself.
    if (c.kind === 'bite' && s.step === 1) extra.rolls = 1; strike(s, c.kind, h, extra);
  });
}
/** One step. The hero has already moved. */
export function step(s: Fight, h: Target, dt: number) {
  s.events = []; if (s.won) return; s.t += dt; const L = LEVELS[s.level];
  s.rise = clamp(s.rise + (s.attacks.some(a => a.kind === 'tide') ? dt * 2 : -dt * 2), 0, 1); for (const l of s.lungs) l.y = LUNG.sunk + (LUNG.top - LUNG.sunk) * ease(s.rise); if (h.feet) breathe(s, h.feet, dt);
  if (s.change > 0) { s.change -= dt; for (const d of [-1, 1]) home(s.hands[d], d); }
  else {
    if (s.only) { if (!s.attacks.length && (s.wait -= dt) <= 0) { strike(s, s.only, h, s.only === 'toll' || s.only === 'offering' ? { times: 2 } : {}); s.wait = 1; } } else play(s, h, L, dt);
    for (const a of [...s.attacks]) { a.t += dt; RUN[a.kind](s, a, L, h, dt); } s.attacks = s.attacks.filter(a => !a.done);
    for (const d of [-1, 1]) if (!s.attacks.some(a => a.kind === 'sweep' || a.kind === 'offering' || (a.kind === 'hand' || a.kind === 'toll' || a.kind === 'tide') && a.side === d)) home(s.hands[d], d);
  }
  for (const b of s.bolts) { b.x += b.vx * dt; b.y += b.vy * dt; if (touches(h, b.x, b.y, b.r)) { b.dead = true; h.blow(b.x, b.ring ? 'Ring of fire' : 'Spit'); } else if (b.y < 1) { b.dead = true; if (!b.ring) say(s, 'spark', b.x, 1); } } s.bolts = s.bolts.filter(b => !b.dead && Math.abs(b.x) < 210 && b.y < 190);
  for (const c of s.coals) { c.t += dt; if (c.t >= c.fly) { c.dead = true; if (Math.abs(h.x - c.x) < 13 + HALF && h.y < 24) h.blow(c.x, 'Falling coal'); s.fires.push({ x: c.x, t: 0 }); say(s, 'coalLand', c.x); } } s.coals = s.coals.filter(c => !c.dead);
  for (const f of s.fires) { f.t += dt; if (f.t > .1 && Math.abs(h.x - f.x) < 8 + HALF && h.y < 7) h.blow(f.x, 'Fire on the floor'); } s.fires = s.fires.filter(f => f.t < .9);
  for (const w of s.waves) { w.t += dt; w.x += w.d * 130 * dt; if (Math.abs(h.x - w.x) < (w.fire ? 8 : 5) + HALF && h.y < (w.fire ? 14 : 10)) h.blow(w.x, w.fire ? 'Skull fire' : 'Floor wave'); } s.waves = s.waves.filter(w => Math.abs(w.x) < 190);
  const open = targets(s); for (const b of h.shots) if (!b.dead) for (const [x, y, r] of open) if (Math.hypot(b.x - x, b.y - y) < r) { b.dead = true; s.hits++; s.events.push({ kind: 'hit', x: b.x, y: b.y, vx: b.vx, vy: b.vy }); if (!s.only) s.hp -= h.power ?? 1; break; }
  if (s.hp <= 0) { s.attacks = []; s.bolts = []; s.coals = []; s.fires = []; s.waves = []; if (s.phase === PHASES.length - 1) { s.won = true; say(s, 'bossDie', 0, 80); } else { say(s, 'break', 0, 80); s.phase++; s.hp = PHASES[s.phase].hp; s.step = 0; s.bar = -1; s.deck = []; s.change = 2; s.wait = .5; } }
}

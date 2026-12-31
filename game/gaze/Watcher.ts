// The Watcher, who has been looking all along: the boss of the third zone, as rules only. No drawing, no clock; chance comes from a seed. Design: WATCHER.md.
// x -HALL..HALL along one hall as wide as the screen, y above its floor. The cursor is his look; the Watcher has one too, and whatever either of them looks at is settled.
import { LEVELS, clamp, ease, type Event, type Level, type Target } from '../combat'; import { LOOK } from './shape'; import type { Gaze, Thing } from './Room';
const { abs, cos, hypot, max, min, PI } = Math;
/** both: a living and a dead face, and he chooses. back: it looks back, and only what is seen is solid. waves: two pupils, one fire. last: nothing attacks, and he has to look. */
export type Phase = 'both' | 'back' | 'waves' | 'last'; export const PHASES: Phase[] = ['both', 'back', 'waves', 'last'];
export const HALL = 180, HP = { faces: 60, eye: 110, pupils: 65 };
/** Seconds a look takes to settle something, and how long the thing stays settled after. */ export const SETTLE = .12, HOLD = 1.35, FADE = .55;
/** The two faces: where, how wide, and the seconds of rest, wind-up, blow and of lying open after it. Unwatched, they settle themselves so late before the blow. */
export const FACE = { x: 108, y: 118, r: 27, rest: .7, wind: 1.9, late: .65, lock: .4, open: 1.1 };
/** The living face burns where he stood and follows him, a little slower than he runs. */ export const STARE = { r: 17, speed: 88, lasts: 1.1 };
/** The dead face's jaw falls, and a low wave of ash comes from each wall. */ export const TOLL = { speed: 165, r: 8, high: 15 };
/** The great eye's own look: how far it reaches on the floor, how fast it follows, how long it bears to see him, and the nail it drives into the place where he was when it could bear him no longer. */
export const BACK = { x: 0, y: 150, r: 24, wide: 44, speed: 62, bears: 1.25, wind: .95, nail: 15, lasts: .16, open: .9, rest: .9, gone: 2.6 };
/** The floor when it looks back: so many pieces, each only there while one of the two looks at it. A nail breaks the piece it goes through, so he has to look at another one, and get there. */ export const TILES = 6, TILE = 2 * HALL / TILES;
/** One fire through two pupils. Stripes that drift, until he looks at a pupil: then it comes through each, and lands under the two of them. deep: how much fire burns him. */
export const WAVE = { x: 78, y: 146, r: 22, apart: 92, drift: 26, deep: .45, high: 14, lump: 34, rest: 1, call: 1.3, burn: 3.4, one: 58, chase: 30 };
/** Seconds he has to look into it at the end, and how fast it slips away when he doesn't. */ export const LAST = { x: 0, y: 128, wide: 34, long: 3, slip: .5 };
export type Side = 'living' | 'dead';
export interface Faces { state: 'rest' | 'wind' | 'blow' | 'open'; t: number; /** where the living one hangs, -1 or 1; the dead one is opposite */ side: number; /** what it settled on */ is: Side | null; /** he did it, not time */ chosen: boolean; seen: [number, number]; /** where the stare burns, or null */ stare: number | null; aim: number }
export interface Ash { x: number; d: number; dead?: boolean }
export interface Back { /** where on the floor it looks */ x: number; /** how long it has seen him */ seen: number; nail: { x: number; t: number; hit: boolean } | null; open: number; rest: number }
export interface Waves { state: 'rest' | 'call' | 'burn'; t: number; n: number; shift: number; way: number; /** 0 stripes, 1 it had to choose */ told: number; at: number; /** the pupil he looks at, 0 or 1 */ on: number | null; /** where the last pupil's fire is */ x: number }
export interface Watcher { t: number; level: Level; phase: Phase; /** life and death, the great eye, the two pupils */ life: number; death: number; eye: number; pupils: [number, number]; faces: Faces; back: Back; waves: Waves; ash: Ash[]; floor: Thing[]; /** seconds each piece still lies broken */ broken: number[]; /** how long he has looked into it */ into: number; change: number; pain: number; won: boolean; events: Event[]; seed: number; /** how firmly he looks at something that matters, 0..1 */ held: number }
export const begin = (level: Level = 'normal', phase: Phase = 'both', seed = 1): Watcher => ({ t: 0, level, phase, life: HP.faces, death: HP.faces, eye: HP.eye, pupils: [HP.pupils, HP.pupils], faces: { state: 'rest', t: 0, side: 1, is: null, chosen: false, seen: [0, 0], stare: null, aim: 0 }, back: { x: 0, seen: 0, nail: null, open: 0, rest: 1 }, waves: { state: 'rest', t: 0, n: 0, shift: 0, way: 1, told: 0, at: 0, on: null, x: 0 }, ash: [], floor: Array.from({ length: TILES }, () => ({ solid: 1, keep: HOLD })), broken: Array(TILES).fill(0), into: 0, change: 0, pain: 0, won: false, events: [], seed: (seed * 7919 + 104729) * 48271 % 2147483647 || 1, held: 0 });
const say = (w: Watcher, kind: string, x: number, y = 0) => { w.events.push({ kind, x, y }); }, chance = (w: Watcher) => (w.seed = w.seed * 48271 % 2147483647) / 2147483647;
const at = (gaze: Gaze, x: number, y: number, r: number) => !!gaze && hypot(gaze[0] - x, gaze[1] - y) < LOOK + r, near = (h: Target, x: number, r: number) => abs(h.x - x) < r + 5;
/** Where a face hangs. */ export const place = (f: Faces, side: Side): [number, number] => [(side === 'living' ? f.side : -f.side) * FACE.x, FACE.y];
/** The floor under a point: -Infinity where nobody looks. */
export const floorAt = (w: Watcher, x: number): number => { if (w.phase !== 'back') return 0; const i = Math.floor((x + HALL) / TILE); return i >= 0 && i < TILES && w.floor[i].solid < .5 ? -Infinity : 0; };
const piece = (x: number) => clamp(Math.floor((x + HALL) / TILE), 0, TILES - 1), middle = (i: number) => (i + .5) * TILE - HALL;
/** After a fall: the whole piece nearest to where it looks. It is made firm for him. */ export function firm(w: Watcher) { let best = 0, d = 1e9; w.floor.forEach((_, i) => { const u = abs(middle(i) - w.back.x) + (w.broken[i] > 0 ? 1e4 : 0); if (u < d) { d = u; best = i; } }); w.floor[best].solid = 1; w.floor[best].keep = HOLD + .4; return middle(best); }
/** The fire that lands under the two pupils when it had to choose. */ export const lumps = (x: number) => max(0, 1 - (min(abs(x - WAVE.x), abs(x + WAVE.x)) / (WAVE.lump * 1.35)) ** 2);
/** The fire of the two pupils on the floor at x, 0..1. The ghost of it is seen while they call. */
export function fire(w: Watcher, x: number): number {
  const v = w.waves, [a, b] = w.pupils; if (a <= 0 || b <= 0) return max(0, 1 - ((x - v.x) / (WAVE.one * 1.35)) ** 2);
  const lump = lumps(x); return cos(PI * (x - v.shift) / WAVE.apart) ** 2 * (1 - v.told) + lump * v.told;
}
/** What can be hurt now: x, y, how wide, and which. Only what is settled and awake. */
export function targets(w: Watcher): [number, number, number, 'life' | 'death' | 'eye' | 0 | 1][] {
  if (w.change > 0 || w.won) return []; const f = w.faces, v = w.waves;
  if (w.phase === 'both') return f.is && f.state !== 'rest' ? [[...place(f, f.is), FACE.r, f.is === 'living' ? 'life' : 'death']] : [];
  if (w.phase === 'back') return w.back.open > 0 ? [[BACK.x, BACK.y, BACK.r, 'eye']] : [];
  if (w.phase === 'waves') { if (v.state !== 'burn') return []; const one = w.pupils.findIndex(p => p <= 0); if (one >= 0) return [[(one ? -1 : 1) * WAVE.x, WAVE.y, WAVE.r, one ? 0 : 1]]; return v.on !== null && v.told > .5 ? [[(v.on ? 1 : -1) * WAVE.x, WAVE.y, WAVE.r, v.on as 0 | 1]] : []; } return [];
}
function faces(w: Watcher, h: Target, gaze: Gaze, dt: number) {
  const f = w.faces, L = LEVELS[w.level], wind = FACE.wind * L.warn, late = FACE.late * L.warn, go = (s: Faces['state']) => { f.state = s; f.t = 0; }, left = (s: Side) => (s === 'living' ? w.life : w.death) > 0, settle = (s: Side, chosen: boolean) => { f.is = s; f.chosen = chosen; say(w, 'collapse', ...place(f, s)); }; f.t += dt;
  if (f.state === 'rest') { if (f.t > FACE.rest * L.rest + .4) { f.side = chance(w) < .5 ? -1 : 1; f.is = null; f.chosen = false; f.seen = [0, 0]; f.stare = null; go('wind'); say(w, 'choirWake', 0, FACE.y); } }
  else if (f.state === 'wind') {
    if (!f.is) (['living', 'dead'] as const).forEach((s, i) => { f.seen[i] = at(gaze, ...place(f, s), 14) ? f.seen[i] + dt : 0; if (f.seen[i]) w.held = max(w.held, .7);
      // A face that has already died is not there: looking for it and finding nothing settles it on the other one.
      if (!f.is && f.seen[i] > SETTLE) settle(left(s) ? s : s === 'living' ? 'dead' : 'living', true); });
    if (!f.is && f.t > wind - late) settle(!left('living') ? 'dead' : !left('dead') ? 'living' : chance(w) < .5 ? 'living' : 'dead', false); if (f.t < wind - FACE.lock) f.aim = clamp(h.x, -HALL + 14, HALL - 14);
    if (f.t > wind) { go('blow'); if (f.is === 'living') { f.stare = f.aim; say(w, 'gaze', f.aim); } else { for (const d of [-1, 1]) w.ash.push({ x: -d * (HALL + 14), d }); say(w, 'slam', 0); } }
  } else if (f.state === 'blow') {
    if (f.stare !== null) { f.stare += clamp(h.x - f.stare, -STARE.speed * dt, STARE.speed * dt); if (near(h, f.stare, STARE.r)) h.blow(f.stare, 'Its burning look'); }
    if (f.t > STARE.lasts) { f.stare = null; go('open'); }
  } else if (f.t > FACE.open * L.rest) go('rest');
}
/** Its look follows him over the floor. Whatever it sees is firm, and so is what he sees. It opens to see him, and then it can be hurt; but it doesn't bear the sight for long. */
function back(w: Watcher, h: Target, gaze: Gaze, dt: number) {
  const b = w.back, L = LEVELS[w.level]; b.rest = max(0, b.rest - dt); b.open = max(0, b.open - dt);
  if (!b.nail) { b.x = clamp(b.x + clamp(h.x - b.x, -dt, dt) * BACK.speed / L.warn, -HALL + 30, HALL - 30); if (abs(h.x - b.x) < BACK.wide && !b.rest) { if (!b.seen) say(w, 'eyeOpen', BACK.x, BACK.y); b.seen += dt; b.open = max(b.open, .3); } else b.seen = max(0, b.seen - dt * .7); if (b.seen > BACK.bears * L.warn) { b.nail = { x: h.x, t: 0, hit: false }; b.seen = 0; say(w, 'warnHand', h.x); } }
  else { const n = b.nail, u = (n.t += dt) - BACK.wind * L.warn; b.open = max(b.open, .3); if (u >= 0 && !n.hit) { n.hit = true; const i = piece(n.x); w.broken[i] = BACK.gone; w.floor[i].solid = w.floor[i].keep = 0; say(w, 'slam', n.x); } if (u >= 0 && u < BACK.lasts && near(h, n.x, BACK.nail)) h.blow(n.x, 'Nail'); if (u > .35) { b.nail = null; b.open = BACK.open; b.rest = BACK.rest * L.rest; } }
  w.floor.forEach((q, i) => { w.broken[i] = max(0, w.broken[i] - dt); const m = middle(i), whole = !w.broken[i], mine = whole && !!gaze && abs(gaze[0] - m) < TILE / 2 && gaze[1] < 34 && gaze[1] > -40, its = whole && abs(b.x - m) <= TILE / 2, was = q.solid >= .5; if (mine) w.held = 1; if (mine || its) { q.solid = min(1, q.solid + dt / SETTLE); q.keep = HOLD; } else if ((q.keep -= dt) < 0) q.solid = max(0, q.solid - dt / FADE); if (was !== q.solid >= .5) say(w, was ? 'smear' : 'solid', m); });
}
function waves(w: Watcher, h: Target, gaze: Gaze, dt: number) {
  const v = w.waves, L = LEVELS[w.level], one = w.pupils.some(p => p <= 0), call = WAVE.call * (one ? 1 : L.warn), burn = v.state === 'burn'; v.t += dt; v.on = null;
  if (v.state === 'rest') { if (v.t > WAVE.rest * L.rest + .3) { v.state = 'call'; v.t = 0; v.n++; v.told = 0; v.way = -v.way; v.shift = chance(w) * WAVE.apart; v.x = clamp(h.x, -60, 60); say(w, 'choirCall', 0, WAVE.y); } return; }
  // It has to choose while he watches a pupil, and little by little forgets that it was watched.
  if (!one && burn) { for (const i of [0, 1]) if (at(gaze, (i ? 1 : -1) * WAVE.x, WAVE.y, 12)) v.on = i; if (v.on !== null) w.held = 1; v.told = clamp(v.told + (v.on !== null ? dt / .6 : -dt / .9), 0, 1); }
  if (v.state === 'call') { if (v.t > call) { v.state = 'burn'; v.t = 0; say(w, 'choirFire', 0); } return; }
  v.shift += v.way * WAVE.drift / L.warn * dt; v.x += clamp(h.x - v.x, -WAVE.chase * dt, WAVE.chase * dt); if (fire(w, h.x) > WAVE.deep && h.y < WAVE.high) h.blow(h.x, 'Its fire');
  // From the second fire on, the dead face's ash comes as well, always from the wall farthest from him so that he can see it coming: stay in the dark stripe and jump there.
  if (v.n > 1 && v.t >= .9 && v.t - dt < .9) { const d = h.x > 0 ? 1 : -1; w.ash.push({ x: -d * (HALL + 14), d }); say(w, 'slam', 0); }
  if (v.t > WAVE.burn) { v.state = 'rest'; v.t = 0; say(w, 'choirEnd', 0); }
}
const over = (w: Watcher) => w.phase === 'both' ? w.life <= 0 && w.death <= 0 : w.phase === 'back' ? w.eye <= 0 : w.phase === 'waves' && w.pupils.every(p => p <= 0);
/** One step. He has already moved. gaze: the point he looks at. */
export function step(w: Watcher, h: Target, gaze: Gaze, dt: number) {
  w.events = []; w.held = 0; if (w.won) return; w.t += dt; w.pain = max(0, w.pain - dt * 6);
  if (w.change > 0) { w.change -= dt; for (const q of w.floor) { q.solid = 1; q.keep = HOLD; } w.broken.fill(0); return; }
  if (w.phase === 'both') faces(w, h, gaze, dt); else if (w.phase === 'back') back(w, h, gaze, dt); else if (w.phase === 'waves') waves(w, h, gaze, dt);
  else { const look = at(gaze, LAST.x, LAST.y, LAST.wide - LOOK); w.held = look ? 1 : 0; w.into = clamp(w.into + (look ? dt : -dt * LAST.slip), 0, LAST.long); if (w.into >= LAST.long) { w.won = true; say(w, 'bossDie', LAST.x, LAST.y); return; } }
  for (const a of w.ash) { a.x += a.d * TOLL.speed * dt; if (near(h, a.x, TOLL.r) && h.y < TOLL.high) h.blow(a.x, 'Wave of ash'); a.dead = abs(a.x) > HALL + 16; } w.ash = w.ash.filter(a => !a.dead);
  const open = targets(w); for (const s of h.shots) if (!s.dead) for (const [x, y, r, k] of open) if (hypot(s.x - x, s.y - y) < r) {
    s.dead = true; const p = h.power ?? 1; if (k === 'life') w.life = max(0, w.life - p); else if (k === 'death') w.death = max(0, w.death - p); else if (k === 'eye') w.eye = max(0, w.eye - p); else w.pupils[k] = max(0, w.pupils[k] - p); w.pain = 1; say(w, 'hit', s.x, s.y);
    const gone = k === 'life' ? w.life <= 0 : k === 'death' ? w.death <= 0 : k === 'eye' ? w.eye <= 0 : w.pupils[k] <= 0;
    if (gone) { say(w, 'eyeBurst', x, y); w.ash = []; w.faces.state = 'rest'; w.faces.t = 0; w.faces.is = null; w.faces.stare = null; w.waves.state = 'rest'; w.waves.t = 0; w.waves.told = 0; if (over(w)) { w.phase = PHASES[PHASES.indexOf(w.phase) + 1]; w.change = 2; w.back.nail = null; say(w, 'phase', 0); } return; } break;
  }
}
/** How solid each face is, 0..1, for the drawing: two pale ghosts, then one of them real. */
export function solid(w: Watcher, s: Side): number { const f = w.faces; if ((s === 'living' ? w.life : w.death) <= 0) return 0; return f.state === 'rest' ? 0 : !f.is ? .35 * ease(f.t / .4) : f.is === s ? 1 : 0; }

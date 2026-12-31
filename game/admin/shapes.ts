// What can hurt him, and what he can hurt, as shapes on the flat road. Read from the state of a run; it changes nothing.
// The rules test some attacks against his body and others against the point between his feet, so each shape says which one counts.
// tests/admin.test.ts plays both zones and fails when a hit lands where no shape with its name was.
import { touches, type Level, type Target } from '../combat'; import { heart, type Bolt, type Foe } from '../enemies/Brood'; import { Run } from '../Run'; import type { Colossus } from '../colossus/Colossus';
import * as Zone from '../zone/level'; import * as Lungs from '../zone/lungs'; import * as Saint from '../bosses/SaintFight'; import * as Up from '../colossus/Climb'; import * as Crown from '../colossus/CrownFight'; import * as Down from '../colossus/Fall'; import { isPest } from '../colossus/vermin/Vermin'; import { pests } from '../colossus/vermin/shapes'; import { FINGER, FINGERS, RINGS } from '../colossus/shape';
export type Point = [number, number];
export interface Shape {
  name: string; /** 'body': must touch his box. 'feet': the point he stands on must be inside. */ by: 'body' | 'feet';
  /** A circle, or the corners of an area. */ circle?: [number, number, number]; area?: Point[]; /** Everything outside the circle. */ outside?: boolean;
  /** Not dangerous yet, but about to be here. */ coming?: boolean;
}
const TALL = 220, box = (x0: number, x1: number, y0: number, y1: number): Point[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const ball = (name: string, x: number, y: number, r: number, more: Partial<Shape> = {}): Shape => ({ name, by: 'body', circle: [x, y, r], ...more });
const spot = (name: string, x: number, wide: number, y0: number, y1: number, coming = false): Shape => ({ name, by: 'feet', area: box(x - wide, x + wide, y0, y1), coming });
const brood = (foes: readonly Foe[], bolts: readonly Bolt[], level: Level = 'normal'): Shape[] => [...foes.flatMap(f => isPest(f.kind) ? pests(f, level) : f.kind === 'husk' ? [ball('Husk', f.x, f.y + 13, 9)] : f.kind === 'throat' ? [ball('Throat', f.x, f.y + 13, 10)] : f.kind === 'cocoon' ? [ball('Cocoon', f.x, f.y - 26, 12)] : f.mode === 'swoop' ? [ball('Flock', f.x, f.y, 7)] : f.mode !== 'far' ? [ball('Moth', f.x, f.y, 8)] : f.depth < .45 ? [spot('Moth from the background', f.aim[0], 17, f.aim[1] - 38, f.aim[1] + 10, true)] : []), ...bolts.map(b => ball(b.what ?? 'Throat spit', b.x, b.y, b.r))];

function road(r: Run): Shape[] {
  const out = brood(r.foes, r.bolts); for (const c of r.coals) out.push(spot('Falling coal', c.x, 18, -80, 24, true)); for (const f of r.fires) out.push(spot('Fire on the floor', f.x, 13, -80, 7, f.t <= .1));
  for (const x of Zone.VENTS) { const c = r.vent(x); if (c > 1.2 && c < 2.35) out.push(spot('Fire vent', x, 13, -80, 46, c <= 1.65)); }
  Zone.LUNGS.forEach((l, i) => { const s = r.lungs[i], y = Lungs.top(l, r.time, s); if (s.ash >= 0) out.push(spot('Burning ash', l.x, Lungs.ASH.half + 5, y - 8, y + Lungs.ASH.high * Lungs.ashes(s))); else if (s.cough >= 0) out.push(spot('Burning ash', l.x, Lungs.ASH.half + 5, y - 8, y + Lungs.ASH.high, true)); });
  const s = r.slam; if (s) { const u = s.t - s.at; if (u > -.27 && u < .2) out.push(spot(s.nth === undefined ? 'Hand from above' : 'Hand on the bridge', u < 0 ? s.x : s.hx, 25, -80, (u < 0 ? 0 : s.hy) + 14, u < 0)); } return out;
}
function saint(f: Saint.Fight): Shape[] {
  const out: Shape[] = f.bolts.map(b => ball(b.ring ? 'Ring of fire' : 'Spit', b.x, b.y, b.r)); for (const c of f.coals) out.push(spot('Falling coal', c.x, 18, -80, 24, true)); for (const q of f.fires) out.push(spot('Fire on the floor', q.x, 13, -80, 7, q.t <= .1)); for (const w of f.waves) out.push(spot(w.fire ? 'Skull fire' : 'Floor wave', w.x, w.fire ? 13 : 10, -80, w.fire ? 14 : 10));
  for (const a of f.attacks) {
    const u = a.t - a.warn; if (a.kind === 'hand' && u > -.27 && u < .2) out.push(spot('Hand slam', a.x, 25, -80, (u < 0 ? 0 : f.hands[a.side].y) + 14, u < 0));
    if (a.kind === 'toll') { const every = (a.every ?? 4) * Saint.BEAT, v = u - Math.min(a.n, a.times! - 1) * every, x = f.hands[a.side].x; if (v > -.27 && v < .2) out.push(spot('Bell hand', x, 25, -80, (v < 0 ? 0 : f.hands[a.side].y) + 14, v < 0)); }
    if (a.kind === 'sweep' && u > -.4 && u < 1.2) for (const d of [-1, 1]) out.push(spot('Sweeping hands', f.hands[d].x, 22, -80, 24, u < 0));
    if (a.kind === 'tide') out.push(spot('Wall of ash', a.x, Saint.TIDE.half, -80, Saint.TIDE.high, u < 0));
    if (a.kind === 'offering' && a.n < a.times!) { const v = u - a.n * (a.every ?? 4) * Saint.BEAT; if (v > -1) for (const [p, q] of [[-240, a.x - Saint.OFFER.half], [a.x + Saint.OFFER.half, 240]]) out.push({ name: 'His whole weight', by: 'feet', area: box(p, q, -80, TALL), coming: v < 0 }); }
    if (a.kind === 'bite' && u > -Saint.SKULL.still && u < .12) out.push(spot('Falling skull', a.gap, Saint.SKULL.half + 5, -80, TALL, u < 0));
  } return out;
}
function climb(w: Colossus): Shape[] {
  const c = w.climb, out = brood(w.foes, w.bolts, w.level), s = c.slap; if (s) { const u = s.t - s.warn; if (u > -Up.SWAT.lock && u < .12) for (const f of FINGERS) out.push(spot('Slapping hand', s.x + f, FINGER + 4, -80, TALL, u < 0)); }
  const p = c.wipe; if (p && p.t > p.warn * .4 && p.x > RINGS[1][0] - 420) out.push({ name: 'Wiping hand', by: 'feet', area: box(p.x, p.x + Up.WIPE.wide, -80, Up.WIPE.low), coming: !p.landed });
  if (c.rake !== null) out.push({ name: 'Hand that chases', by: 'feet', area: box(c.rake - 260, c.rake + 9, -80, TALL) }); return out;
}
function crown(w: Colossus): Shape[] {
  const f = w.fight!, at = w.hero.x, home = (x: number) => at + Crown.way(x, at), out: Shape[] = f.teeth.map(q => spot('Teeth', home(q.x), Crown.TEETH.r + 5, -8, Crown.TEETH.high, true)); for (const c of f.coals) out.push(spot('Burning tear', home(c.x), 18, -80, 24, true)); for (const q of f.fires) out.push(spot('Fire on the halo', home(q.x), 13, -8, 7, q.t <= .1));
  for (const a of f.attacks) {
    const u = a.t - a.warn, x = home(a.x); if (a.kind === 'gaze' && u > -.25) out.push(spot('Eye beam', x, Crown.GAZE.r + 5, -8, Crown.GAZE.high, u < 0)); if (a.kind === 'slap' && u > -.6 && u < .14) for (const q of FINGERS) out.push(spot('Slapping hand', x + q, FINGER + 5, -80, TALL, u < 0));
    if (a.kind === 'wipe' && a.t > a.warn * .4 && (!a.hit || Crown.wiped(a) < 30)) { const q = x - a.dir * Crown.WIPE.wide; out.push({ name: 'Wiping hand', by: 'feet', area: box(Math.min(x, q), Math.max(x, q), -80, Crown.WIPE.low), coming: !a.hit }); }
    if (a.kind === 'breath' && u < a.long) { const e = u < 0 ? x + a.dir * Crown.BREATH.mouth : home(a.edge), [p, q] = [e + a.dir * 5, e - a.dir * Crown.BREATH.tail]; if (u >= 0 || u > -1) out.push({ name: 'The Breath', by: 'feet', area: box(Math.min(p, q), Math.max(p, q), -80, Crown.BREATH.high), coming: u < 0 }); }
  } return out;
}
// Everything flies past him, so it is shown where it will be when it reaches him.
function fall(f: Down.Fall): Shape[] {
  const now = Down.travel(f.t), out: Shape[] = []; for (const m of f.moths) if (m.z < 700) out.push({ name: 'Moth', by: 'feet', circle: [m.tx, m.ty, 19], coming: m.z > 60 }); for (const e of f.embers) if (e.z < 1100) out.push({ name: 'Ember', by: 'feet', circle: [e.x + e.dx * e.z, e.y + e.dy * e.z, 17], coming: e.z > 60 });
  const g = f.gates.find(q => q.at > now); if (g && g.at - now < 1500) { const coming = g.at - now > 60, c = Math.cos(g.angle), s = Math.sin(g.angle), L = 260, turn = (x: number, y: number): Point => [x * c - y * s, x * s + y * c]; out.push(g.kind === 'iris' ? { name: 'Wall of the throat', by: 'feet', circle: [0, 0, 84], outside: true, coming } : { name: 'Wall of the throat', by: 'feet', area: [turn(-L, -7), turn(L, -7), turn(L, -L), turn(-L, -L)], coming }); } return out;
}
export type World = Run | Colossus;
export function dangers(w: World): Shape[] { if (w instanceof Run) return w.fight ? w.fight.won ? [] : saint(w.fight) : w.scene === 'road' ? road(w) : []; return w.scene === 'climb' ? climb(w) : w.scene === 'crown' && !w.fight!.won ? crown(w) : w.scene === 'fall' ? fall(w.fall!) : []; }
/** Circles his shots hurt right now. */
export function weak(w: World): [number, number, number][] { const foes = w.foes.map(heart).filter(o => o?.[3]).map(o => [o![0], o![1], o![2]] as [number, number, number]); return w instanceof Run ? w.fight ? Saint.targets(w.fight) : foes : w.scene === 'crown' ? Crown.targets(w.fight!, w.eye).map(([x, y, r]) => [x, y, r]) : w.scene === 'climb' ? foes : []; }
/** Would this shape hit him? slack widens it, for things that moved since. */
export function hits(s: Shape, h: Pick<Target, 'x' | 'y' | 'box'>, slack = 0): boolean {
  if (s.circle) { const [x, y, r] = s.circle, d = s.by === 'body' ? 0 : Math.hypot(h.x - x, h.y - y); return s.outside ? d > r - slack : s.by === 'body' ? touches(h as Target, x, y, r + slack) : d < r + slack; }
  const a = s.area!; return a.every(([x, y], i) => { const [X, Y] = a[(i + 1) % a.length], l = Math.hypot(X - x, Y - y), side = ((X - x) * (h.y - y) - (Y - y) * (h.x - x)) / l, m = a[(i + 2) % a.length], in_ = Math.sign((X - x) * (m[1] - y) - (Y - y) * (m[0] - x)); return side * in_ > -slack; });
}

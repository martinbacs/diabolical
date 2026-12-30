// The Pelvic Saint, as rules only: no drawing, no clock, no randomness. Ported from the attack test (boss-fights/play/fight.js),
// with the hero's own movement in place of the test's stand-in. x -192..192, y is height above the floor.
import { LEVELS, clamp, touches, type Event, type Level, type Target } from '../combat';
export const MOUTH: [number, number] = [0, 116], HEART: [number, number] = [0, 67], REST: Record<number, [number, number]> = { [-1]: [-112, 58], 1: [112, 58] };
export type Attack = 'spit' | 'alms' | 'hand' | 'sweep' | 'litany' | 'bite';
/** Seconds of warning at Normal. */ export const WARN: Record<Attack, number> = { spit: .75, alms: .6, hand: .85, sweep: .9, litany: .85, bite: 1.25 };
export const PHASES: { name: string; hp: number; order: Attack[] }[] = [
  { name: 'The Blessing', hp: 55, order: ['spit', 'alms', 'hand', 'spit', 'hand', 'alms'] },
  { name: 'The Open Rib', hp: 75, order: ['litany', 'alms', 'sweep', 'spit', 'litany', 'hand'] },
  { name: 'Communion', hp: 80, order: ['bite', 'spit', 'sweep', 'bite', 'alms', 'litany'] },
];
const PAIRED: Partial<Record<Attack, Attack>> = { hand: 'spit', alms: 'spit' }, HALF = 5;
interface Open { angle: number; wide: number; x: number }
export interface Act { kind: Attack; t: number; warn: number; n: number; done: boolean; x: number; y: number; side: number; gap: number; hit?: boolean; again?: boolean; short?: boolean; open?: Open; rings?: { x: number; at: number }[] }
export interface Fight { t: number; level: Level; only: Attack | null; phase: number; hp: number; step: number; wait: number; turn: number; won: boolean; change: number; hits: number; bolts: { x: number; y: number; vx: number; vy: number; r: number; ring?: boolean; dead?: boolean }[]; coals: { x: number; t: number; fly: number; dead?: boolean }[]; fires: { x: number; t: number }[]; waves: { x: number; d: number; t: number }[]; attacks: Act[]; events: Event[]; hands: Record<number, { x: number; y: number }> }
export const begin = (level: Level = 'normal', phase = 0, only: Attack | null = null): Fight => ({ t: 0, level, only, phase, hp: PHASES[phase].hp, step: 0, wait: only ? .8 : 1.6, turn: 1, won: false, change: 0, hits: 0, bolts: [], coals: [], fires: [], waves: [], attacks: [], events: [], hands: { [-1]: { x: REST[-1][0], y: REST[-1][1] }, 1: { x: REST[1][0], y: REST[1][1] } } });
const say = (s: Fight, kind: string, x = 0, y = 0) => { s.events.push({ kind, x, y }); };
const home = (h: { x: number; y: number }, side: number) => { h.x += (REST[side][0] - h.x) * .08; h.y += (REST[side][1] - h.y) * .08; };
function strike(s: Fight, kind: Attack, h: Target, extra: Partial<Act> = {}) {
  const a: Act = { kind, t: 0, warn: WARN[kind] * LEVELS[s.level].warn, n: 0, done: false, x: h.x, y: h.y + 12, side: h.x < 0 ? -1 : 1, gap: 0, ...extra };
  if (kind === 'bite') { s.turn = Math.abs(h.x) > 45 ? -Math.sign(h.x) : -s.turn; a.gap = clamp(h.x + s.turn * 55, -140, 140); } s.attacks.push(a); say(s, 'warn', a.x); return a;
}

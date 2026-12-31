// The body of the Undecided, posed. Plain until its real one comes: see DESIGN.md.
import type { Mesh } from '../../engine/renderer/Deep'; import type { State } from './Room';
export interface Pose { x: number; y: number; /** 1 right, -1 left */ dir: number; state: State; /** 0..1 through that state */ k: number; /** where it will strike, on the road */ aim: [number, number]; /** it hangs above him and will drop */ high: boolean; pain: number; solid: number; time: number; id: number }
export function undecided(p: Pose): Mesh[] {
  const wind = p.state === 'wind' ? p.k : 0, a = p.state === 'wind' ? (p.high ? -1.2 * Math.min(1, p.k * 2) : .5 * p.k) : p.state === 'leap' ? (p.high ? -1.4 : .35 - .9 * p.k) : p.state === 'down' ? -.25 : 0, c = Math.cos(a), s = Math.sin(a), sq = 1 - .28 * wind + (p.state === 'leap' ? .12 : 0), j = p.pain * Math.sin(p.time * 90) * 1.5, d = p.dir;
  return [{ mesh: 'stray', model: [c * d, s, 0, 0, -s * d * sq, c * sq, 0, 0, 0, 0, d, 0, p.x + j, p.y, 0, 1], tile: 60, solid: p.solid }];
}

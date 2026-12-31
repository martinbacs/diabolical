// The way down. travel: how far he has fallen.
import type { Mesh } from '../../engine/renderer/Deep'; import { RIB } from './shape'; import { place } from './giant';
export interface Gate { /** how far down */ at: number; kind: 'iris' | 'flap'; angle: number }
const wind = (z: number): [number, number] => [Math.sin(z * .00115) * 330 + Math.sin(z * .0031 + 1) * 70, Math.cos(z * .00093 + .6) * 300 + Math.sin(z * .0027) * 80];
/** How far the throat has bent aside at a depth below him. The same sum is in mesh.vert.glsl. */
export function winding(travel: number, deep: number): [number, number] { const a = wind(travel), b = wind(travel + 1), c = wind(travel + deep); return [c[0] - a[0] - (b[0] - a[0]) * deep, c[1] - a[1] - (b[1] - a[1]) * deep]; }
export function gullet(travel: number, gates: Gate[] = []): Mesh[] {
  const out: Mesh[] = [], bend: [number, number, number, number] = [3, travel, 0, 0], first = Math.floor((travel - 500) / RIB); for (let i = first; i < first + 14; i++) { const a = i * 1.1, c = Math.cos(a), s = Math.sin(a); out.push({ mesh: 'gullet', model: place([0, 0, travel - i * RIB], [c, s, 0], [-s, c, 0]), bend, tile: 150, dim: .45 }); }
  for (const g of gates) if (g.at > travel - 400 && g.at < travel + 3600) { const c = Math.cos(g.angle), s = Math.sin(g.angle); out.push({ mesh: g.kind, model: place([0, 0, travel - g.at], [c, s, 0], [-s, c, 0]), bend, tile: 130, dim: 1.3 }); } return out;
}

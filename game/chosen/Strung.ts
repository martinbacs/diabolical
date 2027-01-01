// Those who were picked before him. They hang on cords from above, and something walks them towards whoever is new.
import { ease } from '../combat';
export type Mode = 'walk' | 'pull' | 'fling' | 'heap' | 'free';
export interface Strung {
  id: number;
  x: number;
  y: number;
  mode: Mode;
  t: number;
  hp: number;
  pain: number;
  stride: number;
  seed: number;
  /** From where and to where it is thrown. */
  from: [number, number];
  to: [number, number];
  rest: number;
  /** He himself, from a run in which he died here. */
  own: boolean;
  gone: boolean;
}
export const SPEED = 27,
  PULL = 0.55,
  FLING = 0.4,
  HEAP = 0.85,
  HIGH = 50,
  HP = 9,
  NEAR = 92;
export const strung = (id: number, x: number, own = false): Strung => ({
  id,
  x,
  y: 0,
  mode: 'walk',
  t: 0,
  hp: HP,
  pain: 0,
  stride: id * 0.37,
  seed: (id * 0.618) % 1,
  from: [0, 0],
  to: [0, 0],
  rest: 1,
  own,
  gone: false,
});
/** high: what stands on the ground under a place; its cords lift it over that, and over open pits. throws: it has learnt to be thrown. */
export function live(
  s: Strung,
  dt: number,
  hero: { x: number; y: number },
  high: (x: number) => number,
  throws: boolean,
  say: (kind: string) => void,
) {
  s.t += dt;
  s.pain = Math.max(0, s.pain - dt * 5);
  s.rest -= dt;
  const go = (m: Mode) => {
    s.mode = m;
    s.t = 0;
  };
  if (s.mode === 'walk') {
    s.stride += dt * 1.15;
    s.x -= SPEED * dt;
    const up = Math.max(high(s.x - 14), high(s.x), high(s.x + 10));
    s.y += (up - s.y) * Math.min(1, dt * 5);
    if (
      throws &&
      s.rest <= 0 &&
      Math.abs(hero.x - s.x) < NEAR &&
      Math.abs(hero.x - s.x) > 24 &&
      Math.abs(hero.y - s.y) < 60
    ) {
      s.from = [s.x, s.y];
      go('pull');
      say('strungPull');
    }
  } else if (s.mode === 'pull') {
    // The cord goes tight, and it is drawn up out of its own walk. Where he is at the last moment is where it lands.
    s.y = s.from[1] + HIGH * ease(s.t / PULL);
    s.x = s.from[0] + Math.sin(s.t * 40) * 0.8 * (s.t / PULL);
    if (s.t >= PULL) {
      s.from = [s.from[0], s.y];
      s.to = [s.from[0] + Math.max(-110, Math.min(110, hero.x - s.from[0])), 0];
      s.to[1] = high(s.to[0]);
      go('fling');
      say('strungFling');
    }
  } else if (s.mode === 'fling') {
    const k = Math.min(1, s.t / FLING);
    s.x = s.from[0] + (s.to[0] - s.from[0]) * k;
    s.y = s.from[1] + (s.to[1] - s.from[1]) * k * k;
    if (k >= 1) {
      go('heap');
      say('strungLand');
    }
  } else if (s.mode === 'heap') {
    if (s.t > HEAP) {
      go('walk');
      s.rest = 2.2;
    }
  } else if (s.t > 1.5) s.gone = true;
}
/** What of it touches him, as circles. In a heap it can't. */
export const touch = (s: Strung): [number, number, number][] =>
  s.mode === 'heap' || s.mode === 'free'
    ? []
    : [
        [s.x, s.y + 12, 5.5],
        [s.x - 1, s.y + 27, 6.5],
      ];
export const middle = (s: Strung): [number, number, number] => [s.x, s.y + (s.mode === 'heap' ? 9 : 22), 15];

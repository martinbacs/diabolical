// The long fall: who stays still is hit, who steers gets through, and shots go where he points.
import { expect, it } from 'vitest';
import { Colossus } from '../game/colossus/Colossus';
import * as Fall from '../game/colossus/Fall';
import { winding } from '../game/colossus/throat';
import { T as TAN } from '../game/colossus/space';
import { climber } from './climber';
import type { Keys } from '../game/player/Hero';
import type { Level } from '../game/combat';
const DT = 1 / 60;
function fall(level: Level, play: (w: Colossus, i: number) => Keys) {
  const w = new Colossus(level, { fall: true }),
    hits: string[] = [];
  w.cheats = {
    immune: true,
    power: 1,
    breath: false,
    struck: what => {
      hits.push(`${what} ${w.fall!.t.toFixed(1)}`);
    },
  };
  for (let i = 0; i < 60 * 60 && w.scene === 'fall'; i++) {
    w.step(DT, play(w, i), 192);
    w.heard.length = 0;
  }
  return hits;
}
/** He points at the nearest thing that has to be shot, always, and never misses it. */
const sure = (w: Colossus): [number, number] => {
  const f = w.fall!,
    q = Fall.nearest(f, w.hero.x, w.hero.y),
    z = Math.max(60, q.at - Fall.travel(f.t)),
    [a, b] = winding(Fall.travel(f.t), z),
    E = 150 / TAN,
    k = E / (E + z);
  return [(q.u + a) * k - w.hero.x, (q.v + b) * k - w.hero.y];
};
for (const level of ['normal', 'hard', 'nightmare'] as const) {
  it(`${level}: staying in the middle with the trigger held is no way through`, () => {
    for (const aim of [false, true]) {
      const hits = fall(level, w => ({ strike: true, aim: aim ? sure(w) : undefined }));
      console.info(level, aim ? 'points' : 'keys', hits.length, hits.join(', '));
      expect(hits.length).toBeGreaterThan(9);
    }
  });
  it(`${level}: nor is any other place to stay`, () => {
    for (let a = 0; a < 8; a++)
      for (const r of [60, 125]) {
        const X = r * Math.cos((a * Math.PI) / 4),
          Y = r * Math.sin((a * Math.PI) / 4),
          hits = fall(level, ({ hero: h }) => ({
            strike: true,
            right: h.x < X - 4,
            left: h.x > X + 4,
            up: h.y < Y - 4,
            down: h.y > Y + 4,
          }));
        expect(hits.length, `${X | 0},${Y | 0}`).toBeGreaterThan(5);
      }
  });
  it(`${level}: who steers and shoots gets through`, () => {
    const hits = fall(level, (w, i) => climber(w, i));
    console.info(level, 'steers', hits.length, hits.join(', '));
    expect(hits.length).toBeLessThan(3);
  }, 30000);
}
it('a shot flies straight to what the pointer covers, and hits it', () => {
  const E = 150 / TAN,
    f = Fall.begin('normal', 24),
    h = { x: 0, y: 0, vx: 0, vy: 0, blow: () => false };
  for (let i = 0; i < 30; i++) Fall.step(f, h, DT);
  const q = f.gates.find(q => q.kind === 'caul')!,
    m = Fall.marks(q)[0],
    z = q.at - Fall.travel(f.t),
    [a, b] = winding(Fall.travel(f.t), z),
    k = E / (E + z),
    px: [number, number] = [(m[0] + a) * k, (m[1] + b) * k];
  f.gates = [q];
  const spot = Fall.pointed(f, z => [(px[0] * (E + z)) / E, (px[1] * (E + z)) / E]);
  expect(spot.part).toBe(0);
  Fall.shoot(f, 8, 6, spot, { power: 0.75 });
  const hp = q.parts![0].hp;
  let first = true;
  for (let i = 0; i < 200 && f.darts.length; i++) {
    Fall.step(f, h, DT);
    const d = f.darts[0];
    if (!d) break;
    const [X, Y] = Fall.where(f, d),
      s = E / (E + d.z),
      at = [X * s, Y * s],
      deep = Math.max(60, q.at - Fall.travel(f.t)),
      [wa, wb] = winding(Fall.travel(f.t), deep),
      e = E / (E + deep),
      to = [(d.u + wa) * e, (d.v + wb) * e],
      L = Math.hypot(to[0] - 8, to[1] - 6);
    if (first) {
      first = false;
      continue;
    }
    expect(Math.abs((at[0] - 8) * (to[1] - 6) - (at[1] - 6) * (to[0] - 8)) / L).toBeLessThan(1);
  }
  expect(q.parts![0].hp).toBeLessThan(hp);
});

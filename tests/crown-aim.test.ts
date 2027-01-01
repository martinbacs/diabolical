// What he points at is what he hits: the head's eye, from every place on the halo, in every part, on both sides, with the picture and the camera as they are in the game.
import { expect, it } from 'vitest';
import { Colossus } from '../game/colossus/Colossus';
import { targets } from '../game/colossus/CrownFight';
type Inside = {
  fight: import('../game/colossus/CrownFight').Fight;
  face: { eye(f: unknown): [number, number, number]; hole(f: unknown): [number, number, number]; burst: number };
  show(x: number, y: number): { x: number; y: number; k: number };
};
it("the head's eye, or the hole where one was, is hit from everywhere, lies well inside the picture, and is as large as it looks", () => {
  for (const phase of [0, 1, 2])
    for (const side of [-1, 1])
      for (const x of [-200, -100, 0, 100, 200]) {
        const w = new Colossus('normal', { crown: phase }),
          me = w as unknown as Inside,
          f = me.fight;
        if (phase === 1) me.face.burst = side < 0 ? 1 : 0;
        const where = `phase ${phase}, side ${side}, x ${x}`;
        const go = (keys = {}) => {
          f.side = side;
          f.wait = 99;
          f.hp = f.full;
          w.health = w.max;
          w.hero.x = x;
          w.step(1 / 60, keys, 192);
        };
        for (let i = 0; i < 240; i++) go();
        const eye = () => w.camera.see(phase === 1 ? me.face.hole(f) : me.face.eye(f)),
          p = eye(),
          t = targets(f).find(q => q[3] === (phase === 1 ? 'wound' : 'eye'))!,
          box = me.show(t[0], t[1]);
        // A window of 4 to 3 shows 144 to each side, and the test panel hides what is beyond 150 to the right.
        expect(Math.abs(p.x), where).toBeLessThan(136);
        expect(p.y, where).toBeLessThan(190);
        expect(Math.hypot(box.x - p.x, box.y - p.y), where).toBeLessThan(3);
        expect(t[2] * box.k, where).toBeGreaterThan(11);
        // It flies about a second from the far end. Aimed at the eye's middle, nearly every shot has to land.
        const before = f.hits;
        const shots = new Set<object>();
        for (let i = 0; i < 240; i++) {
          const q = eye();
          go({ strike: i < 120, aim: w.aim([q.x, q.y]) });
          for (const s of w.hero.shots) shots.add(s);
        }
        expect(shots.size, where).toBeGreaterThan(10);
        expect((f.hits - before) / shots.size, where).toBeGreaterThan(0.9);
      }
});

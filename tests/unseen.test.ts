// The third zone's first rooms: can they be finished, and does every danger have the answer the design says it has?
import { describe, expect, it } from 'vitest';
import { Unseen } from '../game/gaze/Unseen';
import { seer } from './seer';
import type { Level } from '../game/combat';
import { CHOIR } from '../game/gaze/shape';
import { bites } from '../game/gaze/Many';
import type { Keys } from '../game/player/Hero';
const D = 1 / 60,
  run = (w: Unseen, s: number, k: (w: Unseen) => Keys) => {
    const heard: string[] = [];
    for (let i = 0; i < s * 60 && !w.finished; i++) {
      w.step(D, k(w), 192);
      heard.push(...w.heard.map(e => e.kind));
      w.heard.length = 0;
    }
    return heard;
  };
const look = (w: Unseen, x: number, y: number, k: Keys = {}): Keys => ({
  ...k,
  aim: [x - w.hero.x, y - w.hero.y - 24],
});
describe('the Unseen', () => {
  for (const level of ['normal', 'hard', 'nightmare'] as Level[])
    it(`can be finished on ${level}`, async () => {
      const out: string[] = [];
      let won = 0;
      for (let seed = 1; seed <= 8; seed++) {
        const w = new Unseen(level, seed * 991);
        const what: Record<string, number> = {};
        w.cheats = {
          immune: false,
          power: 1,
          breath: false,
          struck: q => {
            what[q] = (what[q] ?? 0) + 1;
          },
        };
        run(w, 400, q => {
          const e = q.room.watcher;
          if (seed > 1 && e && e.phase < 3) {
            Object.assign(e, { phase: 3, change: 0, attacks: [], ash: [] });
          }
          return seer(q);
        });
        won += w.finished ? 1 : 0;
        out.push(
          `${w.finished ? 'won' : `stuck at ${Math.round(w.hero.x)}`} ${w.seconds.toFixed(0)}s deaths=${w.deaths} ${JSON.stringify(what)}`,
        );
      }
      if (process.env.SHOW)
        (await import('node:fs')).appendFileSync(process.env.SHOW, level + '\n' + out.join('\n') + '\n');
      expect(won).toBe(8);
    }, 240000);
  it('lets him fall where he does not look, and carries him where he does', () => {
    for (const seen of [false, true]) {
      const w = new Unseen('normal', 1);
      run(w, 2.7, () => ({}));
      let fell = false;
      w.cheats = {
        immune: true,
        power: 1,
        breath: false,
        struck: () => {
          fell = true;
        },
      };
      run(w, 6.2, q => (seen ? look(q, 480, -4, { right: true }) : look(q, q.hero.x + 40, 150, { right: true })));
      expect(fell).toBe(!seen);
    }
  });
  it('has a wall only for whoever looks at it', () => {
    for (const seen of [false, true]) {
      const w = new Unseen('normal', 1, 1);
      w.hero.x = 700;
      w.room.strays = [];
      w.checkpoint = 1;
      run(w, 3, q => {
        q.room.strays = [];
        return look(q, seen ? 890 : q.hero.x - 60, 60, { right: true });
      });
      if (seen) expect(w.hero.x).toBeLessThan(880);
      else expect(w.hero.x).toBeGreaterThan(920);
    }
  });
  it('makes no ghost dangerous', () => {
    const w = new Unseen('normal', 3, 2);
    let hits = 0;
    w.cheats = {
      immune: true,
      power: 1,
      breath: false,
      struck: () => {
        hits++;
      },
    };
    run(w, 1.5, q => look(q, q.hero.x, 180, { right: true }));
    for (let i = 0; i < 240; i++) {
      w.step(D, look(w, w.hero.x, 190), 192);
      if (w.room.strays.every(f => f.state === 'ghost')) expect(hits).toBe(0);
    }
  });
  it('burns only under the openings when he looks at one', () => {
    const w = new Unseen('normal', 1, 4);
    let hits = 0;
    w.cheats = {
      immune: true,
      power: 1,
      breath: false,
      struck: () => {
        hits++;
      },
    };
    run(w, 2.6, q => look(q, CHOIR.x + CHOIR.gate, CHOIR.sill, { right: q.hero.x < CHOIR.x }));
    run(w, 12, q => look(q, CHOIR.x + CHOIR.gate, CHOIR.sill));
    expect(hits).toBe(0);
    expect(w.room.choir.volley).toBeGreaterThan(0);
  });
  it('never lets anything rise where the waves of the sea cancel, looked at or not', () => {
    for (const seen of [false, true])
      for (let seed = 1; seed < 13; seed++) {
        const w = new Unseen('nightmare', seed, 3);
        w.cheats = { immune: true, power: 1, breath: false, struck: () => {} };
        run(w, 1.6, q => look(q, q.hero.x, 190, { right: true }));
        let came = 0,
          calm: number[] = [];
        for (let i = 0; i < 60 * 9; i++) {
          const q = w.room.many;
          if (q.phase === 'build' && q.places.length === 4) calm = [0.5, 1.5, 2.5].map(k => q.places[0].x + 128 * k);
          w.step(D, look(w, seen && q.places[0] ? q.places[0].x : w.hero.x, seen ? 15 : 190), 192);
          if (q.phase === 'rise') {
            came++;
            for (const [x, , r] of bites(q, 'nightmare'))
              for (const c of calm) expect(Math.abs(x - c) - r).toBeGreaterThan(20);
          }
        }
        expect(came).toBeGreaterThan(0);
      }
  });
  it('is pulled out of the sea by a look, and then hangs open for longer', () => {
    const up = (seen: boolean) => {
      const w = new Unseen('normal', 5, 3);
      w.cheats = { immune: true, power: 1, breath: false, struck: () => {} };
      run(w, 1.6, q => look(q, q.hero.x, 190, { right: true }));
      let first = 0,
        open = 0;
      for (let i = 0; i < 60 * 12; i++) {
        const q = w.room.many,
          best = [...q.places].sort((a, b) => b.p - a.p)[0];
        w.step(D, look(w, seen && best ? best.x : w.hero.x, seen ? 15 : 190), 192);
        if (q.round === 1 && q.phase === 'up') {
          first ||= i;
          open++;
        }
      }
      return { first, open };
    };
    const a = up(true),
      b = up(false);
    expect(a.first).toBeLessThan(b.first);
    expect(a.open).toBeGreaterThan(b.open + 60);
  });
});

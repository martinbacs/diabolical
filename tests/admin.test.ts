// Admin mode: immune takes nothing but tells everything, the shapes it draws are the ones the rules use, and off changes nothing.
import { expect, it } from 'vitest';
import { Run } from '../game/Run';
import { Colossus } from '../game/colossus/Colossus';
import { Unseen } from '../game/gaze/Unseen';
import { LAIR, Swarm } from '../game/swarm/Swarm';
import { fighter } from './fighter';
import { seer } from './seer';
import type { Cheats } from '../game/admin/cheats';
import { dangers, hits, weak } from '../game/admin/shapes';
import { SPOTS } from '../game/admin/spots';
import { hatch, type Foe } from '../game/enemies/Brood';
import { bot } from './bot';
import type { Keys } from '../game/player/Hero';
const DT = 1 / 60,
  FALLS = ['Fell into a pit', 'Fell off', 'Fell where nobody looked', 'Lost his grip'];
/** Plays badly on purpose, and checks that every hit came from a shape with its name. */
function watch(w: Run | Colossus | Unseen | Swarm, seconds: number, keys: (i: number) => Keys, power = 1) {
  const seen = new Map<string, number>(),
    wrong: string[] = [];
  let before = dangers(w),
    now: { what: string; x: number; y: number; box: [number, number, number, number] }[] = [];
  w.cheats = {
    immune: true,
    power,
    breath: true,
    struck: (what, x, y) => {
      now.push({ what, x, y, box: w.hero.box });
    },
  };
  const full = w.health;
  for (let i = 0; i < seconds * 60; i++) {
    now = [];
    w.step(DT, keys(i), 192);
    const after = dangers(w);
    weak(w);
    w.heard.length = 0;
    for (const h of now) {
      seen.set(h.what, (seen.get(h.what) ?? 0) + 1);
      if (!FALLS.includes(h.what) && ![...before, ...after].some(s => s.name === h.what && hits(s, h, 9)))
        wrong.push(`${h.what} at ${Math.round(h.x)}, ${Math.round(h.y)}`);
    }
    before = after;
  }
  expect(wrong).toEqual([]);
  expect(w.deaths).toBe(0);
  expect(w.health).toBe(full);
  return seen;
}
const shuffle = (i: number): Keys => ({ right: i % 170 < 95, left: i % 170 > 120, jump: i % 97 < 12 });
it('names every hit of the road and of the Saint, and shows where it was', () => {
  const all = new Set<string>(),
    add = (m: Map<string, number>) => m.forEach((_, k) => all.add(k));
  for (let checkpoint = 0; checkpoint < 6; checkpoint++)
    add(watch(new Run('normal', { checkpoint }), 30, i => ({ right: i % 170 < 120, jump: i % 97 < 12 })));
  {
    const r = new Run('normal', { checkpoint: 2 });
    r.hero.x = 1344;
    r.hero.y = 20;
    r.hero.grounded = false;
    /* on the middle lung, never jumping on */ add(watch(r, 30, () => ({})));
  }
  {
    const r = new Run('normal');
    add(watch(r, 90, i => ({ ...bot(r, i), strike: i % 600 > 300 })));
  }
  {
    /* a moth alone with him */ const r = new Run('normal');
    r.hero.x = 700;
    Object.assign(r, { coming: [] });
    (r.foes as Foe[]).push(hatch(999, { kind: 'moth', x: 800 }, 700));
    add(watch(r, 20, () => ({})));
  }
  {
    const r = new Run('normal', { checkpoint: 1 });
    add(watch(r, 40, () => ({ right: r.hero.x < 1140 })));
  }
  for (let phase = 0; phase < 3; phase++)
    for (const l of ['normal', 'nightmare'] as const) {
      add(watch(new Run(l, { saint: true, phase }), 60, shuffle));
      add(watch(new Run(l, { saint: true, phase }), 60, () => ({})));
    }
  expect([...all]).toEqual(
    expect.arrayContaining([
      'Husk',
      'Moth',
      'Flock',
      'Fell into a pit',
      'Spit',
      'Falling coal',
      'Hand slam',
      'Bell hand',
      'Floor wave',
      'Ring of fire',
      'Sweeping hands',
      'Falling skull',
      'Skull fire',
    ]),
  );
  expect(all.has('Something')).toBe(false);
}, 150000);
it('names every hit of the second zone, and shows where it was', () => {
  const all = new Set<string>(),
    add = (m: Map<string, number>) => m.forEach((_, k) => all.add(k));
  for (let checkpoint = 0; checkpoint < 4; checkpoint++)
    add(watch(new Colossus('normal', { checkpoint }), 40, i => ({ right: i % 170 < 120, jump: i % 97 < 12 })));
  {
    const c = new Colossus('normal', { checkpoint: 3 });
    c.hero.x = 2060;
    add(watch(c, 15, () => ({})));
  }
  {
    /* the claw in the open, which waits until all is quiet */ const c = new Colossus('normal', { checkpoint: 1 });
    c.hero.x = 1240;
    Object.assign(c.climb, { coming: [] });
    add(
      watch(c, 9, () => {
        c.foes.length = 0;
        return {};
      }),
    );
  }
  for (let crown = 0; crown < 3; crown++)
    for (const l of ['normal', 'nightmare'] as const) {
      add(watch(new Colossus(l, { crown }), 60, shuffle));
      add(watch(new Colossus(l, { crown }), 60, () => ({})));
      if (!crown) continue;
      add(watch(new Colossus(l, { crown, trial: true }), 60, shuffle));
      add(watch(new Colossus(l, { crown, trial: true }), 60, () => ({})));
    }
  add(watch(new Colossus('normal', { crown: 1, trial: true }), 60, i => ({ right: i % 110 < 45, left: i % 110 > 64 })));
  add(watch(new Colossus('normal', { fall: true }), 25, () => ({})));
  add(
    watch(new Colossus('hard', { fall: true }), 25, i => ({ left: i % 80 < 30, up: i % 110 < 40, right: i % 80 > 55 })),
  );
  for (let heart = 0; heart < 3; heart++)
    for (const l of ['normal', 'nightmare'] as const) {
      add(watch(new Colossus(l, { heart }), 60, shuffle));
      add(watch(new Colossus(l, { heart }), 60, () => ({})));
    }
  add(
    watch(new Colossus('normal', { heart: 0 }), 45, i => ({
      right: i % 240 < 120,
      left: i % 240 >= 120,
      sprint: true,
    })),
  );
  expect([...all]).toEqual(
    expect.arrayContaining([
      'Slapping hand',
      'Hand that chases',
      'Finger',
      'What it brings up',
      'Blood from its eye',
      'Burning blood',
      'Its teeth',
      'Its great claw',
      'Blood from its mouth',
      'Its claw from below',
      'Its claw from the side',
      'Wall of the throat',
      'Stabbing ribs',
      'Wave of blood',
      'Its fist',
      'Its claws',
      'Its artery',
      'Spat blood',
      'Its jaws',
      'Screaming dead',
    ]),
  );
  expect(all.has('Something')).toBe(false);
}, 150000);
it('names every hit of the third zone, and shows where it was', () => {
  const all = new Set<string>();
  for (const from of [2, 3, 4])
    for (const l of ['normal', 'nightmare'] as const)
      for (const bad of [true, false]) {
        const w = new Unseen(l, 5, from);
        watch(
          w,
          80,
          i => {
            const k = seer(w);
            return bad
              ? i % 400 < 330
                ? { aim: k.aim, strike: k.strike }
                : k
              : w.room.vigils.length && i % 1800 < 900
                ? { aim: [0, 300] }
                : k;
          },
          1 / 3 /* so that they live long enough to hit him */,
        ).forEach((_, k) => all.add(k));
      }
  expect([...all]).toEqual(expect.arrayContaining(['The Undecided', 'The Vigil', 'The Vow', 'The Many', 'The Choir']));
  expect(all.has('Something')).toBe(false);
}, 150000);
it('names every hit seen from above, of the horde and of the spider, and shows where it was', () => {
  const all = new Set<string>();
  for (let from = 0; from <= LAIR; from++)
    for (const way of ['poor', 'still', 'runs'] as const) {
      const w = new Swarm('normal', from ? 3 : 2, from);
      w.blind = true;
      watch(w, from === LAIR ? 70 : from ? 45 : 65, i =>
        way === 'runs' ? { right: i % 200 < 100, left: i % 200 >= 100, strike: false } : fighter(w, way),
      ).forEach((_, k) => all.add(k));
    }
  expect([...all]).toEqual(
    expect.arrayContaining([
      'A crawler',
      'A hunter',
      'A hunter from below',
      "A spitter's shot",
      'What the crawlers grow into',
      'A butcher',
      'The crest',
      'Its two blades',
      'Its leg',
      'Its rising',
      'What its leg left behind',
    ]),
  );
}, 60000);
it('counts as many hits as a player would have taken', () => {
  const count = (immune: boolean) => {
      let n = 0;
      const r = new Run('normal', { saint: true });
      r.cheats = {
        immune,
        power: 1,
        breath: false,
        struck: () => {
          n++;
        },
      };
      for (let i = 0; i < 60 * 12; i++) {
        if (!immune) r.health = 3;
        r.step(DT, {}, 192);
      }
      return n;
    },
    a = count(true),
    b = count(false);
  expect(a).toBeGreaterThan(1);
  expect(Math.abs(a - b)).toBeLessThanOrEqual(1);
});
it('more damage takes more, in every fight', () => {
  const play = (w: Run | Colossus, power: number) => {
    w.cheats = { immune: true, power, breath: false } as Cheats;
    for (let i = 0; i < 60 * 60; i++) {
      const o = weak(w)[0];
      w.step(DT, { strike: true, aim: o ? [o[0] - w.hero.x, o[1] - w.hero.y - 24] : [0, 90] }, 192);
      if ((w.boss?.index ?? 9) > 0) return i;
    }
    return 1e9;
  };
  for (const make of [() => new Run('normal', { saint: true }), () => new Colossus('normal', { crown: 0 })])
    expect(play(make(), 25)).toBeLessThan(play(make(), 1));
});
it('can start from every place it offers', () => {
  for (const s of SPOTS) {
    const w = s.start('normal');
    for (let i = 0; i < 120; i++) w.step(DT, {}, 192);
    expect(
      [Run, Colossus, Unseen, Swarm].findIndex(k => w instanceof k),
      s.name,
    ).toBe(s.zone);
    expect(Number.isFinite(w.hero.x), s.name).toBe(true);
  }
});

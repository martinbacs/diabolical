// Under the cloth: the one rule holds, only what shows its rose hurts, and it is won by playing well, not by standing still or running round.
import { SLOW } from '../game/swarm/slow';
import { expect, it } from 'vitest';
import { LAIR, Swarm, TAKEN } from '../game/swarm/Swarm';
import {
  FLOOD,
  CLEAVE,
  REAP,
  PACK,
  RUSH,
  APART,
  BURROW,
  CREST,
  HEAVE,
  SPEW,
  RODS,
  SIZES,
  bare,
  cuts,
  Horde,
  KINDS,
  PARTS,
  SHELF,
  cleaves,
  type Kind,
  type Prey,
} from '../game/swarm/Horde';
import { CELL, Cloth, NX, NZ } from '../game/swarm/Cloth';
import { fighter, type Skill } from './fighter';
const DT = 1 / 60,
  him = (more: Partial<Prey> = {}): Prey => ({
    x: 0,
    z: 0,
    vx: 0,
    vz: 0,
    up: 0,
    dead: false,
    blow: () => false,
    shots: [],
    ...more,
  });
const play = (skill: Skill, seed: number, seconds: number, lives = 9) => {
  const w = new Swarm('normal', seed),
    hits: string[] = [];
  w.blind = true;
  w.cheats = {
    ...w.cheats,
    struck: what => {
      hits.push(what);
    },
  };
  for (let i = 0; i < seconds * 60 && !w.finished && w.deaths < lives; i++) {
    w.step(DT, fighter(w, skill), 192);
    w.heard.length = 0;
  }
  return { w, hits };
};
it('is over for someone who stands still, or who only runs in circles', () => {
  for (const seed of [1, 2])
    for (const s of ['still', 'circle'] as const) expect(play(s, seed, 240, 4).w.deaths, `${s} ${seed}`).toBe(4);
}, 30000);
it('can be finished by a quick player, who hardly ever dies', () => {
  let deaths = 0;
  for (const seed of [1, 2, 3, 4, 5]) {
    const { w } = play('good', seed, 360, 3);
    expect(w.finished, `seed ${seed}`).toBe(true);
    deaths += w.deaths;
  }
  expect(deaths).toBeLessThan(2);
}, 30000);
it('plays the same for the same seed', () => {
  const a = play('fair', 4, 50).w,
    b = play('fair', 4, 50).w;
  expect([a.x, a.z, a.horde.kills, a.horde.foes.length]).toEqual([b.x, b.z, b.horde.kills, b.horde.foes.length]);
});
it('a death wakes what is under the cloth and hurts only what is on top of it', () => {
  const h = new Horde('normal', 1),
    dies = h.add('gnaw', 100, 0),
    up = h.add('gnaw', 120, 0),
    under = h.add('gnaw', 100, 20),
    far = h.add('gnaw', 100, 90);
  dies.state = up.state = 'up';
  up.at = dies.at = 9;
  const full = up.hp,
    low = under.hp;
  h.hurt(dies, 99);
  for (let i = 0; i < 12; i++) h.step(DT, him({ x: 400 }), false);
  expect(up.hp).toBeLessThan(full);
  expect(under.hp).toBe(low);
  expect(under.state).toBe('rise');
  expect(far.state).toBe('under');
});
it('what is left alone under the cloth becomes more', () => {
  const h = new Horde('normal', 1);
  h.begin(0);
  h.add('gnaw', 200, 0);
  const n = () => h.foes.filter(f => f.id < 900).length;
  let most = 0;
  for (let i = 0; i < 60 * 22; i++) {
    h.clock = 0.1;
    for (const f of h.foes) {
      f.x = 200 + f.id * 9;
      f.z = 0;
    }
    h.step(DT, him(), true);
    most = Math.max(most, n());
  }
  expect(most).toBeGreaterThan(2);
});
it('nothing hurts by touch alone: only a leap, a charge, a blade, spit or the crest', () => {
  let n = 0;
  const h = new Horde('normal', 1),
    f = h.add('gnaw', 4, 0),
    r = h.add('ram', -6, 0);
  f.state = r.state = 'up';
  f.act = r.act = 'rest';
  f.at = r.at = 99;
  for (let i = 0; i < 120; i++) {
    f.x = 4;
    f.z = r.z = 0;
    r.x = -6;
    h.step(
      DT,
      him({
        blow: () => {
          n++;
          return true;
        },
      }),
      false,
    );
  }
  expect(n).toBe(0);
  const names = new Set(play('still', 3, 200, 6).hits);
  for (const q of names)
    expect([
      'A gnaw',
      'What the crawlers grow into',
      "A stilt's spit",
      'A ram',
      'The crest',
      'A crawler',
      'A butcher',
      'The one that leads the herd',
      'A hunter',
      'A hunter from below',
      "A spitter's shot",
      /* whoever never moves is drawn in */ 'A hole',
    ]).toContain(q);
});
it('the crest is jumped over', () => {
  for (const [up, hit] of [
    [0, 1],
    [20, 0],
  ]) {
    let n = 0;
    const h = new Horde('normal', 1);
    h.crests.push({ nx: 1, nz: 0, d: -60, end: 60, hit: false });
    for (let i = 0; i < 60; i++)
      h.step(
        DT,
        him({
          up,
          blow: () => {
            n++;
            return true;
          },
        }),
        false,
      );
    expect(n).toBe(hit);
  }
});
it('the cloth goes with him and stays whole', () => {
  const c = new Cloth(0, 0),
    w = { foes: [], spires: [], crests: [], rings: [], storm: 0.6, time: 0 };
  for (let i = 0; i < 200; i++) {
    w.time += DT;
    if (i % 20 === 0) c.drum(i * 6, 0, 9);
    c.step(i * 6, i * -3, w);
  }
  expect(Math.abs((c.ox + NX / 2) * CELL - 199 * 6)).toBeLessThan(CELL * 4);
  expect(c.data.length).toBe(NX * NZ * 4);
  expect(c.data.every(v => Number.isFinite(v) && Math.abs(v) < 90)).toBe(true);
});
it('he moves at full speed within a tenth of a second, and stops as fast', () => {
  const w = new Swarm('normal', 1);
  w.blind = true;
  for (let i = 0; i < 60; i++) w.step(DT, {}, 192);
  const go = (n: number, k: object) => {
    const x = w.x,
      z = w.z;
    for (let i = 0; i < n; i++) w.step(DT, k, 192);
    return Math.hypot(w.x - x, w.z - z);
  };
  go(6, { up: true });
  expect(go(6, { up: true })).toBeGreaterThan(11);
  go(5, {});
  expect(go(10, {})).toBeLessThan(0.5);
});
it('a dash through a pack leaves it helpless, and then one death takes the pack', () => {
  const pack = (dazed: boolean) => {
    const h = new Horde('normal', 1);
    for (let i = 0; i < 9; i++) {
      const f = h.add('gnaw', 60 + (i % 3) * 16, floor(i / 3) * 16);
      f.state = 'up';
      f.at = 9;
    }
    h.step(DT, him({ x: 400 }), false);
    if (dazed) expect(h.rush(76, 16)).toBeGreaterThan(4);
    h.hurt(h.foes[4], 99);
    for (let i = 0; i < 40; i++) h.step(DT, him({ x: 400 }), false);
    return h.kills;
  };
  const { floor } = Math;
  expect(pack(true)).toBeGreaterThan(pack(false));
  expect(pack(true)).toBeGreaterThan(6);
});
it('what is unsettled does not strike', () => {
  let n = 0;
  const h = new Horde('normal', 1),
    f = h.add('gnaw', 20, 0);
  f.state = 'up';
  f.act = 'strike';
  f.at = 0.2;
  f.dx = -1;
  h.daze(f, 1);
  for (let i = 0; i < 45; i++)
    h.step(
      DT,
      him({
        blow: () => {
          n++;
          return true;
        },
      }),
      false,
    );
  expect(n).toBe(0);
});
it('two knots leave dark bands where nothing takes shape', () => {
  const h = new Horde('normal', 1);
  for (const x of [-165, 165]) {
    const k = h.add('knot', x, 0);
    k.state = 'up';
    k.at = 99;
  }
  expect(h.bright(0, 0)).toBeCloseTo(1);
  expect(h.bright(23, 0)).toBeLessThan(0.01);
  const dark = h.add('gnaw', 23, 0),
    lit = h.add('gnaw', 0, 0);
  h.step(DT, him({ x: 10, z: 20 }), true);
  expect(dark.state).toBe('under');
  expect(lit.state).toBe('rise');
});
it('a broken knot sends a ring of ridge outwards, and that can be jumped', () => {
  for (const [up, hit] of [
    [0, 1],
    [20, 0],
  ]) {
    let n = 0;
    const h = new Horde('normal', 1),
      k = h.add('knot', 0, 0);
    k.state = 'up';
    h.hurt(k, 999);
    expect(h.crests.length).toBe(1);
    for (let i = 0; i < 60; i++)
      h.step(
        DT,
        him({
          x: 70,
          up,
          blow: () => {
            n++;
            return true;
          },
        }),
        false,
      );
    expect(n).toBe(hit);
  }
});
it('a part ends on its time, even while its knots live, and a knot left far behind is gone', () => {
  const h = new Horde('normal', 1);
  h.parts = [...SHELF, ...PARTS];
  h.begin(0);
  for (let i = 0; i < 60 * (SHELF[0].lasts + 0.5); i++) h.step(DT, him(), true);
  expect(h.part).toBe(1);
  const k = h.add('knot', 900, 0);
  h.step(DT, him(), true);
  expect(h.foes).not.toContain(k);
});
it('a ring that runs home hurts on its way and is gone when it is there', () => {
  let n = 0;
  const h = new Horde('normal', 1);
  h.ridge(0, 0);
  h.crests[0].d = 120;
  h.crests[0].back = true;
  for (let i = 0; i < 60; i++)
    h.step(
      DT,
      him({
        x: 70,
        blow: () => {
          n++;
          return true;
        },
      }),
      false,
    );
  expect(n).toBe(1);
  expect(h.crests.length).toBe(0);
});
it('he stays easy to see: at least half of his size in act 1, farther away since the user asked for it', () => {
  for (const part of [0, 1, 2]) {
    const w = new Swarm('normal', 1, part);
    w.blind = true;
    for (let i = 0; i < 300; i++) w.step(DT, {}, 192);
    expect(w.see(w.x, w.z).k).toBeGreaterThan(0.56);
  }
});

const { hypot } = Math;
/** A level with one hole beside him, and the keys that lead to or from it. */
const beside = (far: number) => {
  const w = new Swarm('normal', 1);
  w.blind = true;
  w.horde.holes = true;
  for (let i = 0; i < 60; i++) w.step(DT, {}, 192);
  const s = w.horde
    .spires(w.x, w.z, 400)
    .find(q => w.horde.spires(q.x, q.z, 170).every(o => o === q || hypot(o.x - q.x, o.z - q.z) > 140))!;
  w.horde.sink();
  w.x = s.x - s.r * far;
  w.z = s.z;
  return { w, s };
};
it('a hole draws him in slowly, and takes him if he stays', () => {
  const { w } = beside(4);
  let n = 0;
  while (!w.deaths && n++ < 600) {
    w.horde.sink();
    w.step(DT, {}, 192);
  }
  expect(n).toBeGreaterThan(50);
  expect(w.deaths).toBe(1);
  for (let i = 0; i < 200; i++) {
    w.horde.sink();
    w.step(DT, {}, 192);
  }
  expect(w.dying).toBe(false);
  expect(w.deaths).toBe(1);
});
it('he can run out of a hole from its very edge, and dash across it', () => {
  const { w, s } = beside(1.1);
  for (let i = 0; i < 150; i++) {
    w.horde.sink();
    w.step(DT, { left: true }, 192);
  }
  expect(w.deaths).toBe(0);
  expect(Math.hypot(w.x - s.x, w.z - s.z)).toBeGreaterThan(s.r * 4);
  const b = beside(2);
  for (let i = 0; i < 60; i++) {
    b.w.horde.sink();
    b.w.step(DT, { right: true, dash: i === 1 }, 192);
  }
  expect(b.w.deaths).toBe(0);
  expect(b.w.x).toBeGreaterThan(b.s.x + b.s.r);
});
it('a hole takes what is flesh, and that sends out no ring', () => {
  const h = new Horde('normal', 1);
  h.holes = true;
  const s = h.spires(0, 0, 700)[0],
    f = h.add('gnaw', s.x + s.r * 0.5, s.z),
    under = h.add('gnaw', s.x + s.r * 0.5, s.z);
  f.state = 'up';
  f.at = 9;
  h.step(DT, him({ x: s.x + 250, z: s.z }), false);
  expect(h.kills).toBe(1);
  expect(h.rings.length).toBe(0);
  expect(h.foes).toEqual([under]);
});
it('the flood does not stop until a nuke takes it, and whoever has none finds one', () => {
  const h = new Horde('normal', 1);
  h.begin(2);
  h.flood = 0;
  for (let i = 0; i < 60 * 20; i++) {
    for (const f of h.foes) if (f.id % 2) f.hp = 0;
    h.step(DT, him(), true);
  }
  expect(h.done).toBe(false);
  expect(h.foes.length).toBeGreaterThan(60);
  h.nuke();
  expect(h.foes.every(f => f.hp <= 0)).toBe(true);
  for (let i = 0; i < 120; i++) h.step(DT, him(), true);
  expect(h.done).toBe(true);
  const w = new Swarm('normal', 2, 2);
  w.blind = true;
  w.cheats = { ...w.cheats, immune: true };
  w.kit.nukes = 0;
  w.kit.drops = [];
  w.horde.flood = 0;
  for (let i = 0; i < 60 * 4; i++) w.step(DT, {}, 192);
  expect(w.kit.drops.some(d => d.what === 'nuke')).toBe(true);
});
it('in the horde he takes a weapon by running over it, and fires faster for a while', () => {
  const w = new Swarm('normal', 1);
  w.blind = true;
  for (let i = 0; i < 60; i++) {
    w.horde.sink();
    w.step(DT, {}, 192);
  }
  w.kit.drops = [];
  const gap = w.hero.weapons[0].gap;
  w.kit.leave('missile', w.x, w.z);
  for (let i = 0; i < 30; i++) {
    w.horde.sink();
    w.step(DT, {}, 192);
  }
  expect(w.hero.weapons[1]?.id).toBe('missile');
  expect(w.hero.weapons[0].gap).toBeLessThan(gap * 0.7);
  w.kit.drops = [];
  for (let i = 0; i < 60 * 10; i++) {
    w.horde.sink();
    w.kit.drops = [];
    w.step(DT, {}, 192);
  }
  expect(w.hero.weapons[0].gap).toBe(gap);
});
it('comes out of the white of act 2 with what he carried, and nothing can reach him before he sees', () => {
  for (let seed = 1; seed < 6; seed++) {
    const w = new Swarm('normal', seed);
    w.kit.load({ weapons: ['rifle', 'seeker'], nukes: 2 });
    w.white = 1;
    let hits = 0;
    w.cheats = {
      immune: true,
      power: 1,
      breath: false,
      struck: () => {
        hits++;
      },
    };
    for (let i = 0; i < 90; i++) w.step(DT, {}, 192);
    expect(w.white).toBe(0);
    expect(hits).toBe(0);
    expect(w.hero.weapons.map(q => q?.id)).toEqual(['rifle', 'seeker']);
    expect(w.kit.nukes).toBe(2);
  }
});
it('the flood says what it wants, and ends even for someone who never does it, whatever he has used up', () => {
  for (const nukes of [0, 1, 3]) {
    const w = new Swarm('normal', 2, 2);
    w.blind = true;
    w.cheats = { ...w.cheats, immune: true };
    w.kit.nukes = nukes;
    w.kit.drops = [];
    w.horde.flood = 0;
    let told = 0;
    for (let i = 0; i < 60 * 30 && !w.spider; i++) {
      w.step(DT, {}, 192);
      if (w.call) told++;
    }
    expect(told).toBeGreaterThan(60 * 8);
    expect(w.spider).toBeTruthy();
    expect(w.call).toBe(null);
  }
});
// The herd.
const blade = (kind: Kind, way: (t: number, f: ReturnType<Horde['add']>) => [number, number]) => {
  const h = new Horde('normal', 1),
    hits: number[] = [],
    f = h.add(kind, kind === 'king' ? 44 : 30, 0);
  f.state = 'up';
  f.at = 0;
  f.act = 'walk';
  let x = 0,
    z = 0,
    t = -1;
  for (let i = 0; i < 60 * 1.6; i++) {
    if ((f.act as string) === 'coil' && t < 0) t = 0;
    const [vx, vz] = t < 0 ? [0, 0] : way(t, f);
    x += vx * DT;
    z += vz * DT;
    if (t >= 0) t += DT;
    h.step(
      DT,
      him({
        x,
        z,
        vx,
        vz,
        blow: () => {
          hits.push(i);
          return true;
        },
      }),
      true,
    );
    h.crests.length = 0;
  }
  return { hits, f };
};
it('a cleaver lands on whoever stands still, and one step aside or back after it is raised is enough', () => {
  for (const kind of ['cow', 'king'] as const) {
    expect(blade(kind, () => [0, 0]).hits.length, `${kind}, still`).toBeGreaterThan(0);
    expect(blade(kind, t => (t > 0.3 ? [0, 116] : [0, 0])).hits, `${kind}, aside`).toEqual([]);
    expect(blade(kind, t => (t > 0.25 ? [-116, 0] : [0, 0])).hits, `${kind}, back`).toEqual([]);
  }
});
it('the blade is the only thing about the herd that hurts', () => {
  let n = 0;
  const h = new Horde('normal', 1);
  for (const k of ['cow', 'king'] as const)
    for (const a of ['walk', 'coil', 'rest'] as const) {
      const f = h.add(k, 0, 0);
      f.state = 'up';
      f.act = a;
      f.at = 99;
    }
  for (let i = 0; i < 60; i++) {
    for (const f of h.foes) {
      f.x = 3;
      f.z = 0;
    }
    h.step(
      DT,
      him({
        blow: () => {
          n++;
          return true;
        },
      }),
      false,
    );
  }
  expect(n).toBe(0);
  const c = cleaves(Object.assign(h.add('cow', 0, 0), { dx: 1, dz: 0 }));
  expect(c.x).toBe(CLEAVE.reach);
});
it('the herd is slower than he walks, and the pasture is over on time', () => {
  expect(KINDS.king.fast).toBeLessThan(60);
  expect(KINDS.cow.fast).toBeLessThan(60);
  const w = new Swarm('normal', 2, 1);
  w.blind = true;
  w.cheats = { ...w.cheats, immune: true };
  let t = 0;
  while (w.horde.part === 1 && t < 60) {
    w.step(DT, { strike: true }, 192);
    if (w.horde.part === 1) t += DT;
    if (w.deaths) break;
  }
  expect(t).toBeLessThan(PARTS[1].lasts + 8);
});
it('crawlers, the herd, the mouth, a flood of crawlers: each part has only its own, and there are no holes', () => {
  const seen: Set<string>[] = [];
  const w = new Swarm('normal', 3);
  w.blind = true;
  w.cheats = { ...w.cheats, immune: true };
  for (let i = 0; i < 60 * 190 && !w.spider; i++) {
    w.step(DT, fighter(w, 'good'), 192);
    w.heard.length = 0;
    const s = (seen[w.horde.flood >= 0 ? 3 : w.horde.part] ??= new Set());
    if (w.horde.clock > 1 && (w.horde.flood < 0 || w.horde.flood > 1)) for (const f of w.horde.foes) s.add(f.kind);
  }
  expect([...seen[0]].sort()).toEqual(['reaper', 'shade']);
  expect([...seen[1]].sort()).toEqual(['cow', 'king']);
  expect([...seen[2]].sort()).toEqual(['hunter', 'spitter']);
  expect([...seen[3]]).toEqual(['shade']);
  expect(w.spider).toBeTruthy();
  expect(w.horde.spires(w.x, w.z, 500)).toEqual([]);
});
it('who leads a part leaves a weapon behind, and a nuke lies there before the flood', () => {
  {
    const w = new Swarm('normal', 2, 2);
    expect(w.kit.drops.some(d => d.what === 'nuke')).toBe(true);
  }
  for (const [part, kind] of [
    [0, 'reaper'],
    [1, 'king'],
  ] as const) {
    const w = new Swarm('normal', 2, part);
    w.blind = true;
    for (let i = 0; i < 100; i++) w.step(DT, {}, 192);
    w.kit.drops = [];
    w.horde.sink();
    const f = w.horde.add(kind, w.x + 120, w.z);
    f.state = 'up';
    w.horde.hurt(f, 9999);
    w.step(DT, {}, 192);
    w.step(DT, {}, 192);
    expect(w.kit.drops.length, kind).toBe(1);
  }
});

const reaper = (way: 'slash' | 'pounce' | 'call', go: (t: number) => [number, number], jump = false) => {
  const h = new Horde('normal', 1),
    hits: number[] = [],
    f = h.add('reaper', way === 'slash' ? 50 : 130, 0);
  f.state = 'up';
  f.at = way === 'pounce' ? -2 : 0;
  f.turn = way === 'call' ? 2 : 0;
  let x = 0,
    z = 0,
    t = -1;
  for (let i = 0; i < 60 * (way === 'call' ? 3.2 : 2.1); i++) {
    if (f.act === 'coil' && t < 0) t = 0;
    const [vx, vz] = t < 0 ? [0, 0] : go(t);
    x += vx * DT;
    z += vz * DT;
    if (t >= 0) t += DT;
    for (const g of h.foes) if (g !== f) g.hp = 0;
    h.step(
      DT,
      him({
        x,
        z,
        vx,
        vz,
        up: jump && h.crests.some(c => Math.abs(Math.hypot(x - c.from![0], z - c.from![1]) - c.d) < 20) ? 20 : 0,
        blow: () => {
          hits.push(i);
          return true;
        },
      }),
      true,
    );
  }
  expect(f.way).toBe(way);
  return hits.length;
};
it('the reaper hits whoever stands still, and every attack has a way out', () => {
  for (const way of ['slash', 'pounce', 'call'] as const)
    expect(
      reaper(way, () => [0, 0]),
      `${way}, still`,
    ).toBeGreaterThan(0);
  expect(
    reaper('slash', t => (t > 0.55 && t < 1 ? [0, 116] : [0, 0])),
    'slash, aside',
  ).toBe(0);
  expect(
    reaper('slash', t => (t > 0.4 && t < 1 ? [-116, 0] : [0, 0])),
    'slash, back',
  ).toBe(0);
  expect(
    reaper('pounce', t => (t > 0.62 && t < 1.3 ? [0, 116] : [0, 0])),
    'pounce, aside',
  ).toBe(0);
  expect(
    reaper('call', () => [0, 0], true),
    'call, jumped',
  ).toBe(0);
});
it('only the blades of the reaper hurt, and its light is open whenever it does something', () => {
  const h = new Horde('normal', 1),
    f = h.add('reaper', 3, 0);
  f.state = 'up';
  let n = 0;
  for (const a of ['walk', 'coil', 'rest'] as const) {
    f.act = a;
    for (let i = 0; i < 30; i++) {
      f.at = 99;
      f.x = 3;
      f.z = 0;
      h.step(
        DT,
        him({
          blow: () => {
            n++;
            return true;
          },
        }),
        false,
      );
    }
  }
  expect(n).toBe(0);
  f.act = 'walk';
  expect(bare(f)).toBe(false);
  const was = f.hp;
  h.hurt(f, 1);
  expect(was - f.hp).toBeCloseTo(REAP.shut);
  f.act = 'coil';
  h.hurt(f, 1);
  expect(was - f.hp).toBeCloseTo(1 + REAP.shut);
  expect(cuts(Object.assign(f, { dx: 1, dz: 0, act: 'strike', way: 'slash' })).x).toBeCloseTo(3 + REAP.slash.reach);
});
it('the first part ends on time, whether the reaper lives or not', () => {
  const w = new Swarm('normal', 2);
  w.blind = true;
  w.cheats = { ...w.cheats, immune: true };
  let t = 0,
    met = false;
  while (w.horde.part === 0 && t < 60) {
    w.step(DT, {}, 192);
    t += DT;
    /* The eye takes its time first. */ if (w.horde.clock < 0) t = 0;
    met ||= w.horde.foes.some(f => f.kind === 'reaper');
  }
  expect(met).toBe(true);
  expect(t).toBeLessThan(PARTS[0].lasts + 8);
});
const hunter = (go: (t: number) => [number, number], jump = false) => {
  const h = new Horde('normal', 1),
    f = h.add('hunter', 110, 0);
  let hits = 0,
    x = 0,
    z = 0,
    t = -1;
  h.begin(2);
  h.foes.push(f);
  f.state = 'up';
  f.out = true;
  h.clock = -99;
  for (let i = 0; i < 60 * 2.2; i++) {
    if (f.act === 'coil' && t < 0) t = 0;
    const [vx, vz] = t < 0 ? [0, 0] : go(t);
    x += vx * DT;
    z += vz * DT;
    if (t >= 0) t += DT;
    h.step(
      DT,
      him({
        x,
        z,
        vx,
        vz,
        up: jump && f.act === 'strike' ? 20 : 0,
        blow: () => {
          hits++;
          return true;
        },
      }),
      true,
    );
    h.clock = -99;
  }
  expect(t).toBeGreaterThan(0);
  return hits;
};
it('a hunter hits whoever stands still, and a step aside, a step back in time or a jump is a way out', () => {
  expect(hunter(() => [0, 0])).toBeGreaterThan(0);
  expect(
    hunter(t => (t > PACK.coil - 0.13 && t < 1.3 ? [0, 116] : [0, 0])),
    'aside',
  ).toBe(0);
  expect(
    hunter(() => [0, 0], true),
    'jumped',
  ).toBe(0);
});
it('the pack circles him, only a few leave it at once, and an open chest takes more', () => {
  const h = new Horde('normal', 2);
  h.begin(2);
  let most = 0,
    far = 0,
    n = 0;
  for (let i = 0; i < 60 * 33; i++) {
    h.step(DT, him({}), true);
    const H = h.foes.filter(f => f.kind === 'hunter' && f.state === 'up');
    most = Math.max(most, H.filter(f => f.out || f.act === 'coil' || f.act === 'strike').length);
    if (i > 600) {
      n += H.length;
      far += H.filter(f => Math.hypot(f.x, f.z) > 60).length;
    }
  }
  expect(most).toBeGreaterThan(1);
  expect(most).toBeLessThanOrEqual(PACK.once + PACK.more);
  expect(far / n).toBeGreaterThan(0.7);
  const f = h.add('hunter', 0, 0);
  f.state = 'up';
  f.hp = 50;
  h.hurt(f, 1);
  f.act = 'strike';
  h.hurt(f, 1);
  expect(50 - f.hp).toBe(1 + PACK.torn);
});
it('the field dances a little to the kick: a wave for each, calmer in the fight, none when nothing may move, and it changes no rule', () => {
  const go = (set: (w: Swarm) => void, kick = 1) => {
    const w = new Swarm('normal', 4);
    w.blind = true;
    w.cheats = { ...w.cheats, immune: true };
    set(w);
    let most = 0;
    for (let i = 0; i < 60 * 23; i++) {
      w.hear((i * DT) / 2.4, kick);
      w.step(DT, {}, 192);
      w.heard.length = 0;
      if (i > 60 * 17) {
        most = Math.max(most, ...w.kicks.map(k => k[3]), 0);
        expect(w.kicks.length).toBeLessThanOrEqual(4);
      }
    }
    return { most, foes: w.horde.foes.map(f => [f.x, f.z]) };
  };
  const plain = go(() => {}),
    off = go(w => {
      w.still = true;
    }),
    thin = go(() => {}, 0);
  expect(plain.most).toBeGreaterThan(0.2);
  expect(plain.most).toBeLessThan(0.8);
  expect(off.most).toBe(0);
  expect(thin.most).toBe(0);
  expect(thin.foes).toEqual(plain.foes);
});
it('if he and the spider die together, he lost: it starts its last form again, and nothing ends', () => {
  const w = new Swarm('normal', 1, LAIR + 2);
  w.blind = true;
  for (let i = 0; i < 60 * 20 && !w.spider?.solid; i++) w.step(DT, {}, 192);
  const s = w.spider!;
  expect(s.solid).toBe(true);
  s.hp = 0.01;
  s.hurt(9);
  w.hero.state = 'dead';
  expect(w.dying).toBe(true);
  for (let i = 0; i < 60 * 1.5; i++) {
    w.step(DT, {}, 192);
    expect(w.ending).toBe(0);
  }
  for (let i = 0; i < 60; i++) w.step(DT, {}, 192);
  expect(w.dying).toBe(false);
  expect(w.spider).not.toBe(s);
  expect(w.spider?.won ?? false).toBe(false);
  expect(w.checkpoint).toBe(LAIR + 2);
  for (let i = 0; i < 60 * 9; i++) {
    w.health = w.max;
    w.step(DT, {}, 192);
  }
  expect(w.finished).toBe(false);
  // Alone, its death still ends the act.
  for (let i = 0; i < 60 * 20 && !w.spider?.solid; i++) {
    w.health = w.max;
    w.step(DT, {}, 192);
  }
  w.spider!.hp = 0.01;
  w.spider!.hurt(9);
  for (let i = 0; i < 60 * 12 && !w.finished; i++) w.step(DT, {}, 192);
  expect(w.finished).toBe(true);
}, 30000);
it('the eye opens before every part, blinks once for each thing that comes, has the field to itself until the last of them has looked out, and is gone or faint when they fight', () => {
  const w = new Swarm('normal', 3),
    seen: string[] = [];
  w.blind = true;
  w.cheats = { ...w.cheats, immune: true };
  let bright = 0;
  for (let i = 0; i < 60 * 150 && w.horde.flood < FLOOD.swells + 3; i++) {
    w.step(1 / 60, {}, 192);
    for (const e of w.heard) if (/^eye[A-Z]/.test(e.kind) && e.kind !== 'eyeShut') seen.push(e.kind);
    w.heard.length = 0;
    if (w.gaze.holds) {
      expect(w.horde.foes.filter(f => f.state === 'up').length).toBe(0);
      expect(Math.hypot(w.gaze.x - w.x, w.gaze.z + 78 - w.z)).toBeLessThan(90);
    } else if (w.horde.clock > 3 && w.horde.flood < 0) bright = Math.max(bright, w.gaze.picture(false).at[3]);
  }
  expect(seen).toEqual([
    'eyeStir',
    'eyeCrack',
    'eyeOpen',
    'eyeCrawler',
    'eyeOpen',
    'eyeSkull',
    'eyeOpen',
    'eyeTeeth',
    'eyeSplit',
    'eyeOpen',
    'eyeAll',
  ]);
  expect(bright).toBeLessThan(0.05);
});
it('the nuke burns the eye, it blinks once more, and she breaks out of it: where he runs to, and nobody is hurt or stuck', () => {
  for (const keys of [{}, { right: true }, { down: true, left: true }, { up: true }]) {
    const w = new Swarm('normal', 2),
      told: string[] = [];
    w.blind = true;
    let hurt = 0,
      seen = 0,
      out = 0;
    w.cheats = {
      ...w.cheats,
      struck: () => {
        hurt++;
      },
    };
    w.step(1 / 60, {}, 192);
    w.horde.part = PARTS.length - 1;
    w.checkpoint = w.horde.part;
    w.horde.flood = FLOOD.swells + 1;
    (w as any).flooded = true;
    w.horde.nuke();
    let t = 0;
    for (; t < 12 + SLOW.lasts && w.spider?.act !== 'watch'; t += 1 / 60) {
      w.step(1 / 60, keys, 192);
      told.push(...w.heard.map(e => e.kind));
      w.heard.length = 0;
      if (w.spider?.birth != null) {
        const p = w.gaze.picture(false);
        seen = Math.max(seen, p.at[3]);
        if ((w as any).coming > 1.3 && w.spider.act === 'come')
          expect(Math.hypot(p.at[0] - w.spider.x, p.at[1] - w.spider.z)).toBeLessThan(0.01);
      }
      out = w.gaze.picture(false).at[3];
    }
    expect(t).toBeLessThan(9 + SLOW.lasts);
    expect(hurt).toBe(0);
    expect(seen).toBe(1);
    expect(out).toBe(0);
    expect(told.filter(k => k === 'eyeHer').length).toBe(1);
    expect(told.filter(k => k === 'spiderBurst').length).toBe(1);
  }
  const old = new Swarm('normal', 2);
  old.blind = true;
  old.erupts = false;
  old.horde.done = true;
  old.step(1 / 60, {}, 192);
  expect(old.spider!.birth).toBe(null);
});
it('a shot that kills throws the body into those behind it, flies on with what is left, and leaves those before it alone', () => {
  const h = new Horde('normal', 1);
  h.clock = -99;
  const up = (kind: 'shade' | 'cow', x: number, z: number) => {
    const f = h.add(kind, x, z);
    f.state = 'up';
    return f;
  };
  const first = up('shade', 60, 0),
    behind = up('cow', 84, 4),
    before = up('cow', 30, 30),
    shot = { x: 56, y: 0, vx: 400, vy: 0, power: 2.25, dead: false } as any;
  h.step(DT, him({ shots: [shot] }), true);
  expect(first.hp).toBeLessThanOrEqual(0);
  expect(first.blow![0]).toBeGreaterThan(100);
  expect(shot.dead).toBe(false);
  expect(shot.power).toBeCloseTo(2.25 - KINDS.shade.hp);
  expect(behind.vx).toBeGreaterThan(40);
  expect(behind.act).toBe('rest');
  expect(before.act).toBe('walk');
  expect(before.vx).toBeLessThan(20);
});
it('every part is crowded within seconds, and one rifle is enough for what it sends', () => {
  const rifle = 2.25;
  expect(Math.ceil(KINDS.shade.hp / rifle)).toBe(1);
  expect(Math.ceil(KINDS.cow.hp / rifle)).toBe(2);
  expect(Math.ceil(KINDS.hunter.hp / rifle)).toBe(4);
  for (const q of PARTS) {
    const soon = q.waves.filter(w => w.at < 8).reduce((n, w) => n + w.n, 0);
    expect(soon, q.name).toBeGreaterThanOrEqual(q.small === 'hunter' ? 12 : 30);
  }
});
it('crawlers charge from afar: they crouch first, few at a time and one after the other, and a step aside is enough', () => {
  const go = (vz: number) => {
    const h = new Horde('normal', 3);
    h.begin(0);
    let hits = 0,
      most = 0,
      z = 0,
      last = -9;
    const f = h.add('shade', 140, 0);
    for (let i = 0; i < 24; i++) h.add('shade', 600 + i, 600);
    for (const g of h.foes) g.state = 'up';
    for (let i = 0; i < 60 * 2; i++) {
      h.clock = -99;
      const moves = f.long && f.act !== 'walk' && f.at < 0.12 ? vz : 0;
      z += moves * DT;
      h.step(DT, him({ z, vz: moves, blow: () => !!++hits }), true);
      most = Math.max(most, h.foes.filter(g => g.long && (g.act === 'coil' || g.act === 'strike')).length);
      if (f.act === 'coil' && last < 0) last = i;
    }
    expect(last).toBeGreaterThanOrEqual(0);
    expect(most).toBeLessThanOrEqual(RUSH.once + RUSH.more);
    return hits;
  };
  expect(go(0)).toBeGreaterThan(0);
  expect(go(116)).toBe(0);
});

const below = (go: (phase: number) => [number, number]) => {
  const h = new Horde('normal', 1);
  h.begin(2);
  const f = h.add('hunter', 120, 0);
  Object.assign(f, { state: 'up', dive: 1, act: 'coil', at: BURROW.sinks });
  let hits = 0,
    x = 0,
    z = 0,
    most = 0;
  for (let i = 0; i < 60 * 4 && f.dive; i++) {
    const [vx, vz] = go(f.dive);
    x += vx * DT;
    z += vz * DT;
    h.clock = -99;
    most = Math.max(most, f.dive);
    h.step(DT, him({ x, z, vx, vz, blow: () => !!++hits }), true);
  }
  expect(most).toBe(4);
  expect(f.act).toBe('rest');
  return hits;
};
it('a hunter under the field catches who stands still or only runs straight on, and misses who turns when it stops', () => {
  expect(below(() => [0, 0])).toBeGreaterThan(0);
  expect(below(() => [0, 116])).toBeGreaterThan(0);
  expect(below(d => [0, d > 2 ? -116 : 116])).toBe(0);
  expect(below(d => (d > 2 ? [0, 116] : [0, 0]))).toBe(0);
});
it('a spitter fills itself first, spits to where he is going, and out of that place a ridge runs that leaves its own kind alone', () => {
  const h = new Horde('normal', 1);
  h.begin(2);
  const f = h.add('spitter', 130, 0),
    g = h.add('hunter', 30, 30);
  f.state = g.state = 'up';
  g.act = 'rest';
  g.at = 99;
  let filled = 0,
    hits = 0;
  for (let i = 0; i < 60 * 6 && !h.crests.length; i++) {
    h.clock = -99;
    h.step(DT, him({ blow: () => !!++hits }), true);
    if (f.act === 'coil') filled += DT;
  }
  expect(filled).toBeGreaterThan(SPEW.coil * 0.9);
  expect(hits).toBe(1);
  const c = h.crests[0];
  expect(Math.hypot(...c.from!)).toBeLessThan(2);
  hits = 0;
  for (let i = 0; i < 60; i++) {
    h.clock = -99;
    h.step(DT, him({ x: 60, up: 20, blow: () => !!++hits }), true);
    expect(g.daze).toBe(0);
  }
  expect(hits).toBe(0);
  expect(h.crests.length).toBe(0);
});
it('the field heaves more and more often, sometimes in two places, and never so that two ridges reach him with no way between', () => {
  let n = 0,
    two = 0;
  for (const seed of [1, 2, 3, 4]) {
    const h = new Horde('normal', seed);
    h.begin(2);
    const met: number[] = [],
      seen = new Set<object>();
    for (let i = 0; i < 60 * PARTS[2].lasts; i++) {
      h.foes = [];
      h.step(DT, him({ up: 99 }), true);
      two = Math.max(two, h.heaves.length);
      for (const c of h.crests)
        if (!seen.has(c) && Math.hypot(...c.from!) <= c.d) {
          seen.add(c);
          met.push(i * DT);
        }
    }
    n += met.length;
    met.forEach((t, i) => {
      if (!i) return;
      const gap = t - met[i - 1];
      expect(gap < APART.same + 0.05 || gap > APART.next - 0.05, `${gap}`).toBe(true);
    });
  }
  expect(n / 4).toBeGreaterThan(7);
  expect(two).toBe(2);
  expect(HEAVE.ends / CREST.speed).toBeGreaterThan(1);
});
it('what was slain lands, lies there, and only then the field takes it back', () => {
  const w = new Swarm('normal', 1, 2) as unknown as {
    horde: Horde;
    halves: { c: { y: number; still: number; sunk: number }; lies: number }[];
    step: Swarm['step'];
    cheats: Swarm['cheats'];
    blind: boolean;
  };
  w.blind = true;
  w.cheats = { ...w.cheats, immune: true };
  const f = w.horde.add('hunter', 60, 0);
  f.state = 'up';
  w.horde.hurt(f, 99);
  w.step(DT, {}, 192);
  const mine = [...w.halves];
  expect(mine.length).toBe(2);
  let lay = 0;
  for (let i = 0; i < 60 * 6 && w.halves.includes(mine[0]); i++) {
    w.step(DT, {}, 192);
    if (mine[0].c.still > 0) lay += DT;
  }
  expect(w.halves.includes(mine[0])).toBe(false);
  expect(lay).toBeGreaterThan(TAKEN.big * 0.7 + TAKEN.melts * 0.9);
  expect(mine[0].c.sunk).toBe(0);
});

it('a shot hits what it is over in the picture: the chest and the head of every creature, and nothing beside it', () => {
  for (const kind of Object.keys(RODS) as Kind[]) {
    const [x0, y0, , x1, y1, r1] = RODS[kind]!.is![0].map(v => v * SIZES[kind]);
    for (const a of [0.4, 2, 3.6, 5.2])
      for (const [name, x, y, meant] of [
        ['legs', x0, y0, true],
        ['chest', (x0 + x1) / 2, (y0 + y1) / 2, true],
        ['head', x1, y1, true],
        ['over its head', x1, y1 + r1 + 16, false],
      ] as const) {
        const w = new Swarm('normal', 1, 1);
        w.blind = true;
        for (let i = 0; i < 60; i++) {
          w.horde.clock = -9;
          w.step(DT, {}, 192);
        }
        w.horde.foes = [];
        const X = w.x + Math.cos(a) * 95,
          Z = w.z + Math.sin(a) * 95,
          f = w.horde.add(kind, X, Z),
          p = w.see(X, Z),
          side = w.x < X ? -1 : 1,
          // Where a shot flies that is over this spot of it.
          [sx, sz] = w.under([p.x + x * side * p.k, p.y + y * p.k]);
        f.state = 'up';
        expect(w.horde.gap(f, sx, sz, 9, w.x) < 2, `${kind} ${name} ${a}`).toBe(meant);
      }
  }
});

it('a blade hits whoever stays in front of it or right at its feet, and nobody who steps aside', () => {
  for (const kind of ['cow', 'reaper'] as const)
    for (const d of [4, 14, 28, 44])
      for (const aside of [0, 45]) {
        if (kind === 'cow' && d > 30) continue;
        const h = new Horde(),
          f = Object.assign(h.add(kind, 0, 0), { state: 'up', act: 'strike', way: 'slash', dx: 1, dz: 0 });
        f.at = kind === 'cow' ? CLEAVE.lasts : REAP.slash.lasts;
        let n = 0;
        for (let i = 0; i < 12 && f.act === 'strike'; i++)
          h.step(
            DT,
            him({
              x: d,
              z: aside,
              blow: () => {
                n++;
                return true;
              },
            }),
            false,
          );
        expect(n > 0, `${kind} ${d} ${aside}`).toBe(!aside);
      }
});

it('act 3 begins on an empty field, the eye comes up slowly and opens last, and after a death none of that again', () => {
  const w = new Swarm('normal', 5);
  w.blind = true;
  const at: Record<string, number> = {};
  for (let i = 0; i < 60 * 20; i++) {
    w.step(DT, { right: true }, 192);
    for (const e of w.heard) at[e.kind] ??= i / 60;
    w.heard.length = 0;
    const p = w.gaze.picture(false);
    if (i < 60 * 4) expect(p.at[3]).toBe(0);
    if (w.gaze.holds) expect(w.horde.foes.some(f => f.state === 'up')).toBe(false);
    if (at.eyeStir && !at.eyeCrack) expect(p.lid[0]).toBe(0);
  }
  expect(w.x).toBeGreaterThan(300);
  expect(at.eyeStir).toBeGreaterThan(4);
  expect(at.eyeCrack - at.eyeStir).toBeGreaterThan(3);
  expect(at.eyeOpen).toBeGreaterThan(at.eyeCrack);
  expect(at.eyeOpen).toBeLessThan(10);
  expect(w.horde.foes.length).toBeGreaterThan(0);
  (w as any).restart(0);
  expect(w.horde.clock).toBeGreaterThanOrEqual(0);
  for (let i = 0; i < 120; i++) w.step(DT, {}, 192);
  expect(w.gaze.t).toBe(-1);
});
it('Shift held in the air carries him a little further, for breath, and less far than a jump from a sprint', () => {
  const jump = (before: boolean, after: boolean) => {
    const w = new Swarm('normal', 1, 0);
    w.blind = true;
    for (let i = 0; i < 260; i++) {
      w.horde.foes = [];
      w.step(1 / 60, i < 240 ? {} : { right: true, sprint: before }, 192);
    }
    const from = w.x,
      had = w.hero.stamina;
    let last = w.x,
      was = 0,
      jerk = 0;
    for (let i = 0; i < 90; i++) {
      w.horde.foes = [];
      w.step(1 / 60, { right: true, jump: i < 14, sprint: before || (after && i > 3) }, 192);
      if (i > 3 && w.hero.grounded) break;
      const v = (w.x - last) * 60;
      if (i > 3) jerk = Math.max(jerk, Math.abs(v - was));
      was = v;
      last = w.x;
    }
    return { far: w.x - from, cost: had - w.hero.stamina, jerk };
  };
  const plain = jump(false, false),
    surge = jump(false, true),
    sprint = jump(true, true);
  expect(surge.far / plain.far).toBeGreaterThan(1.1);
  expect(surge.far / plain.far).toBeLessThan(1.3);
  expect(surge.far).toBeLessThan(sprint.far);
  expect(surge.cost).toBeGreaterThan(0.3);
  expect(surge.jerk).toBeLessThan(8);
});

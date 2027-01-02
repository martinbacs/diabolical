// The five weapons, what enemies leave behind, and the nuke.
import { describe, expect, it } from 'vitest';
import { Arsenal, type Field } from '../game/Arsenal';
import { Run } from '../game/Run';
import { Colossus } from '../game/colossus/Colossus';
import { Unseen } from '../game/gaze/Unseen';
import { PHASES } from '../game/bosses/SaintFight';
import { Hero, type Keys } from '../game/player/Hero';
import type { Event } from '../game/combat';
import { DROPS, GUNS, MIGHT, NUKE, THUD, WEAPONS, nuked, seek, spread, type Gun, type Shot } from '../game/weapons';
const D = 1 / 60,
  { PI } = Math;
const bench = (seed = 1) => {
  const hero = new Hero(),
    kit = new Arsenal(hero, seed),
    events: Event[] = [],
    heard: string[] = [],
    blasts: number[][] = [];
  let nukes = 0;
  hero.x = 0;
  hero.bounds = [-1e4, 1e4];
  const f: Field = {
    hero,
    events,
    floor: () => 0,
    drops: true,
    live: true,
    blast: (...a) => blasts.push(a),
    nuke: () => nukes++,
  };
  let t = 0;
  return {
    hero,
    kit,
    f,
    heard,
    blasts,
    nukes: () => nukes,
    go: (s: number, k: Keys = {}) => {
      for (let i = Math.round(s / D); i > 0; i--) {
        hero.update(D, k, 192, (t += D));
        kit.step(D, k, f);
        heard.push(...events.map(e => e.kind));
        events.length = 0;
      }
    },
    die: (x = 200) => events.push({ kind: 'enemyDie', x, y: 20 }),
  };
};
type Zone = Run | Colossus | Unseen;
const go = (w: Zone, s: number, k: Keys = {}) => {
  const heard: string[] = [];
  for (let i = Math.round(s / D); i > 0; i--) {
    w.step(D, k, 192);
    heard.push(...w.heard.map(e => e.kind));
    w.heard.length = 0;
  }
  return heard;
};
describe('his two hands', () => {
  it('start with the rifle alone', () => {
    for (const w of [new Run('normal'), new Colossus('normal'), new Unseen('normal')]) {
      expect(w.hero.weapons.map(q => q?.id)).toEqual(['rifle', undefined]);
      expect(w.kit.nukes).toBe(NUKE.start);
    }
  });
  it('take a weapon by themselves only while one of them is empty', () => {
    const b = bench();
    b.kit.leave('flame', 0, 0);
    b.go(1);
    expect(b.hero.weapons.map(q => q?.id)).toEqual(['rifle', 'flame']);
    b.kit.leave('missile', 0, 0);
    b.go(1);
    expect(b.hero.weapons.map(q => q?.id)).toEqual(['rifle', 'flame']);
    expect(b.kit.near?.what).toBe('missile');
  });
  it('swap the weapon that fired last, and it stays there to be taken back', () => {
    for (const [fire, kept] of [
      ['strike', ['missile', 'flame']],
      ['strike2', ['rifle', 'missile']],
    ] as [keyof Keys, string[]][]) {
      const b = bench();
      b.kit.give(1, 'flame');
      b.go(0.4, { [fire]: true });
      b.kit.leave('missile', 0, 0);
      b.go(0.6);
      b.go(D, { swap: true });
      expect(b.hero.weapons.map(q => q?.id)).toEqual(kept);
      b.go(0.6);
      const left = b.kit.near?.what;
      expect(left).toBe(fire === 'strike' ? 'rifle' : 'flame');
      b.go(D, { swap: true });
      expect(b.hero.weapons.map(q => q?.id)).toEqual(['rifle', 'flame']);
    }
  });
  it('do not swap back and forth while the key is held', () => {
    const b = bench();
    b.kit.give(1, 'flame');
    b.kit.leave('missile', 0, 0);
    b.go(0.6);
    b.go(1, { swap: true });
    expect(b.heard.filter(k => k === 'weaponTake').length).toBe(1);
  });
  it('never hold the same weapon twice', () => {
    for (let seed = 1; seed < 40; seed++) {
      const b = bench(seed);
      for (let i = 0; i < 60; i++) {
        b.die(0);
        b.go(1, { swap: i % 2 > 0 });
        const [p, q] = b.hero.weapons;
        expect(p.id).not.toBe(q?.id);
      }
    }
  });
  it('go from zone to zone with him', () => {
    const a = new Run('normal'),
      b = new Colossus('normal');
    a.kit.give(1, 'seeker');
    a.kit.nukes = 3;
    b.kit.load(a.kit.save());
    expect(b.kit.save()).toEqual({ weapons: ['rifle', 'seeker'], nukes: 3 });
  });
  it('are down to the rifle after dying, in every zone', () => {
    for (const w of [
      new Run('normal'),
      new Run('normal', { saint: true }),
      new Colossus('normal'),
      new Colossus('normal', { crown: 0 }),
      new Colossus('normal', { heart: 0 }),
      new Unseen('normal'),
    ]) {
      go(w, 5);
      w.kit.give(0, 'flame');
      w.kit.give(1, 'missile');
      w.kit.nukes = 0;
      w.health = 1;
      (w as any).lose('Test');
      const heard = go(w, 2.5);
      expect(heard).toContain('respawn');
      expect(w.kit.save()).toEqual({ weapons: ['rifle', null], nukes: 1 });
    }
  });
});
describe('what enemies leave', () => {
  it('comes now and then, by chance, and the same for the same seed', () => {
    const count = (seed: number) => {
      const b = bench(seed);
      for (let i = 0; i < 100; i++) {
        b.die(500);
        b.go(1.5);
      }
      return b.heard.filter(k => k === 'weaponDrop').length;
    };
    const all = Array.from({ length: 20 }, (_, i) => count(i + 1)),
      mean = all.reduce((a, b) => a + b) / 20;
    expect(mean).toBeGreaterThan(8);
    expect(mean).toBeLessThan(35);
    expect(new Set(all).size).toBeGreaterThan(2);
    expect(count(7)).toBe(count(7));
  });
  it('is each of the weapons, and sometimes a nuke', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed < 40; seed++) {
      const b = bench(seed);
      for (let i = 0; i < 40; i++) {
        b.die(500);
        b.go(1);
        b.kit.drops.forEach(d => seen.add(d.what));
      }
    }
    expect([...seen].sort()).toEqual(['fan', 'flame', 'missile', 'nuke', 'seeker']);
  });
  it('fills him up to five nukes, and a sixth stays where it lies', () => {
    const b = bench();
    for (let i = 0; i < 6; i++) {
      b.kit.leave('nuke', 0, 0);
      b.go(2);
    }
    expect(b.kit.nukes).toBe(5);
    expect(b.kit.drops.some(d => d.what === 'nuke')).toBe(true);
  });
  it('is never the rifle, not even for one who has swapped his away', () => {
    for (let seed = 1; seed < 30; seed++) {
      const b = bench(seed);
      b.kit.give(0, 'flame');
      b.kit.give(1, 'fan');
      b.f.rain = seed % 2 > 0;
      b.kit.lay(900, 0);
      for (let i = 0; i < 40; i++) {
        b.die(500);
        b.go(1);
        expect(b.kit.drops.some(d => d.what === 'rifle')).toBe(false);
      }
    }
  });
  it('lies there for a while and then goes', () => {
    const b = bench();
    b.kit.leave('flame', 200, 0);
    b.go(DROPS.lies - 1);
    expect(b.kit.drops.length).toBe(1);
    b.go(2);
    expect(b.kit.drops.length).toBe(0);
  });
  it('is never lost over a pit', () => {
    const b = bench();
    b.f.floor = x => (Math.abs(x) < 60 ? 0 : -Infinity);
    b.kit.leave('flame', 160, 20);
    b.go(6);
    expect(b.kit.drops[0].y).toBe(0);
    expect(Math.abs(b.kit.drops[0].x)).toBeLessThan(61);
  });
  it('waits before every boss, but nothing falls during the fight', () => {
    for (const w of [
      new Run('normal', { saint: true }),
      new Colossus('normal', { crown: 0 }),
      new Colossus('normal', { heart: 0 }),
    ]) {
      expect(w.kit.drops.length).toBe(1);
      expect(w.kit.drops[0].stays).toBe(true);
      expect(w.kit.drops[0].what).not.toBe('rifle');
      expect((w as any).field.drops).toBe(false);
    }
  });
});
describe('the weapons', () => {
  const rate = (g: Gun) => WEAPONS[g].power / WEAPONS[g].gap;
  /** What a weapon does in a second to bodies that never die: x, y, radius. He aims at the first. */
  const does = (g: Gun, bodies: number[][], duel = false) => {
    const h = new Hero();
    h.x = 0;
    h.bounds = [-1e4, 1e4];
    h.duel = duel;
    h.weapons = [WEAPONS[g], null];
    h.prey = bodies.map(([x, y]) => [x, y]);
    let sum = 0;
    for (let i = 0; i < 600; i++) {
      h.update(D, { strike: true, aim: [bodies[0][0], bodies[0][1] - 24] }, 192, i * D);
      for (const s of h.shots)
        if (!s.dead && bodies.some(([x, y, r]) => Math.hypot(x - s.x, y - s.y) < r + (s.wide ?? 0))) {
          s.dead = true;
          if (i >= 120) sum += s.power ?? 1;
        }
    }
    return sum / 8;
  };
  it('make a machine gun of the rifle: two, three and four shots for what has a health of 1, 2 and 3, before any might', () => {
    const w = WEAPONS.rifle;
    expect(1 / w.gap).toBeGreaterThan(10);
    expect([1, 2, 3].map(hp => Math.ceil(hp / w.power))).toEqual([2, 3, 4]);
    expect(does('rifle', [[110, 40, 20]], true)).toBeCloseTo(9 * MIGHT.bosses, 0);
  });
  it('do three times as much on the road and twice as much to a boss, and so does what a missile tears off around it', () => {
    expect(MIGHT).toEqual({ mobs: 3, bosses: 2 });
    for (const g of ['rifle', 'flame', 'missile', 'seeker'] as const)
      expect(does(g, [[60, 24, 20]]) / does(g, [[60, 24, 20]], true)).toBeCloseTo(1.5 / (WEAPONS[g].boss ?? 1), 1);
  });
  it('grow softer in a long burst, and are themselves again after a pause', () => {
    const b = bench(),
      loud: number[] = [],
      push = b.f.events.push.bind(b.f.events);
    b.f.events.push = (...e: Event[]) => {
      for (const q of e) if (q.kind === 'shot') loud.push(q.level ?? 1);
      return push(...e);
    };
    b.go(3, { strike: true });
    const end = Math.max(...loud.slice(-5));
    expect(end).toBeLessThan(loud[0] * 0.7);
    expect(end).toBeGreaterThan(0.4);
    expect(new Set(loud.slice(-5)).size).toBeGreaterThan(3);
    b.go(2);
    loud.length = 0;
    b.go(0.5, { strike: true });
    expect(Math.max(...loud)).toBeGreaterThan(0.75);
  });
  it('give swarms to the cone and nothing else', () => {
    const swarm = [
      [130, 40, 11],
      [120, 10, 11],
      [115, 70, 11],
      [90, 95, 11],
      [170, 60, 11],
      [160, 20, 11],
    ];
    expect(does('fan', swarm)).toBeGreaterThan(does('rifle', swarm) * 1.4);
    expect(does('fan', [[130, 40, 11]])).toBeLessThan(does('rifle', [[130, 40, 11]])); // one alone
    for (const at of [60, 110])
      for (const g of ['rifle', 'flame', 'missile'] as Gun[])
        if (at < 100 || g !== 'flame')
          expect(does('fan', [[at, 60, 22]], true), `${g} at ${at}`).toBeLessThan(does(g, [[at, 60, 22]], true));
    for (const at of [20, 35, 45, 60, 80])
      expect(does('fan', [[at, 30, 11]]), `${at}`).toBeLessThan(does('flame', [[at, 30, 11]])); // close up the flames burn hotter
    const b = bench();
    b.kit.give(0, 'fan');
    b.go(D, { strike: true, aim: [150, 0] });
    const a = b.hero.shots.map(s => Math.atan2(s.vy, s.vx));
    expect(Math.max(...a) - Math.min(...a)).toBeGreaterThan(0.55);
    const c = bench();
    c.go(D, { strike: true, aim: [150, 0] });
    const [q] = c.hero.shots;
    expect(a[4]).toBeCloseTo(Math.atan2(q.vy, q.vx), 5);
  }); // the middle one goes where the rifle's would
  it('open the cone for what is close and narrow it for what is far', () => {
    const open = (d: number) => {
      const h = new Hero();
      h.x = 0;
      h.weapons = [WEAPONS.fan, null];
      h.update(D, { strike: true, aim: [d, 0] }, 192, 0);
      const a = h.shots.map(s => Math.atan2(s.vy, s.vx));
      return Math.max(...a) - Math.min(...a);
    };
    const all = [30, 60, 100, 150, 220].map(open);
    for (let i = 1; i < all.length; i++) expect(all[i]).toBeLessThan(all[i - 1]);
    expect(all[0]).toBeGreaterThan(all[4] * 2.5);
  });
  it('hit what stands right before him, whichever way it is', () => {
    for (const g of GUNS)
      for (const [x, y] of [
        [16, 24],
        [-20, 30],
        [18, 42],
        [14, 8],
        [30, 24],
        [0, 54],
      ]) {
        const h = new Hero();
        h.x = 0;
        h.bounds = [-1e4, 1e4];
        h.weapons = [WEAPONS[g], null];
        let hit = false;
        for (let i = 0; i < 90 && !hit; i++) {
          h.update(D, { strike: true, aim: [x, y - 24] }, 192, i * D);
          hit = h.shots.some(s => Math.hypot(s.x - x, s.y - y) < 7);
        }
        expect(hit, `${g} at ${x}, ${y}`).toBe(true);
      }
  });
  it('each have their own reason', () => {
    expect(rate('flame')).toBeGreaterThan(rate('missile'));
    expect(rate('missile')).toBeGreaterThan(rate('rifle'));
    expect(rate('rifle')).toBeGreaterThan(rate('seeker'));
    expect(WEAPONS.missile.gap).toBeGreaterThan(WEAPONS.rifle.gap);
    expect(WEAPONS.flame.speed * WEAPONS.flame.life!).toBeLessThan(145);
  });
  it('are strongest as a flame close up, but not by much', () => {
    for (const at of [30, 60, 100]) {
      const k = does('flame', [[at, 24, 16]], true) / does('missile', [[at, 24, 16]], true);
      expect(k).toBeGreaterThan(1);
      expect(k).toBeLessThan(1.2);
    }
  });
  it('fire the flames only as far as they reach', () => {
    const b = bench();
    b.kit.give(0, 'flame');
    let far = 0;
    for (let i = 0; i < 90; i++) {
      b.go(D, { strike: true, aim: [100, 0] });
      b.hero.shots.forEach(s => (far = Math.max(far, s.x)));
    }
    expect(far).toBeGreaterThan(95);
    expect(far).toBeLessThan(165);
  });
  it('let the flames bend after him like a whip: each keeps its way, grows and burns hotter as it goes', () => {
    const b = bench();
    b.kit.give(0, 'flame');
    const way = new Map<Shot, number>();
    for (let i = 0; i < 40; i++) {
      const a = (PI * i) / 40; // from the right over his head to the left
      b.go(D, { strike: true, aim: [120 * Math.cos(a), 120 * Math.sin(a)] });
      for (const s of b.hero.shots) {
        const at = Math.atan2(s.vy, s.vx);
        if (way.has(s)) expect(at).toBeCloseTo(way.get(s)!, 9);
        else way.set(s, at);
      }
    }
    const chain = b.hero.shots.filter(s => !s.dead); // the oldest first
    expect(chain.length).toBeGreaterThan(5);
    for (let i = 1; i < chain.length; i++) {
      expect(way.get(chain[i])!).toBeGreaterThan(way.get(chain[i - 1])!);
      expect(chain[i].wide!).toBeLessThan(chain[i - 1].wide!);
      expect(chain[i].power!).toBeLessThan(chain[i - 1].power!);
    }
    expect(way.get(chain[chain.length - 1])! - way.get(chain[0])!).toBeGreaterThan(1.8);
    expect(chain[0].power! / (WEAPONS.flame.power * MIGHT.mobs)).toBeLessThanOrEqual(WEAPONS.flame.ripe! + 1e-9);
  });
  it('all leave straight for the point he aims at', () => {
    for (const g of GUNS) {
      const b = bench();
      b.kit.give(0, g);
      const seen = new Map<Shot, number>();
      for (let i = 0; i < 90; i++) {
        b.go(D, { strike: true, aim: [150, 0] });
        for (const s of b.hero.shots) if (!seen.has(s)) seen.set(s, Math.atan2(s.vy, s.vx));
      }
      expect(seen.size).toBeGreaterThan(3);
      const aside = WEAPONS[g].fan ? spread(WEAPONS[g].fan!, 150) : 0;
      for (const a of seen.values()) expect(Math.abs(a) - aside).toBeLessThan(0.12);
    }
  });
  it('each win somewhere', () => {
    const best = (f: (g: Gun) => number) => [...GUNS].sort((a, b) => f(b) - f(a))[0];
    expect(best(g => WEAPONS[g].power)).toBe('missile');
    expect(best(rate)).toBe('flame');
    expect(best(g => WEAPONS[g].turn ?? 0)).toBe('seeker');
    /* the most separate shots that reach across the picture */ expect(
      best(g => (WEAPONS[g].life! < 1 ? 0 : 1 / WEAPONS[g].gap)),
    ).toBe('rifle');
  });
  it('burst where a missile strikes', () => {
    const b = bench();
    b.kit.give(0, 'missile');
    b.go(0.3, { strike: true });
    b.hero.shots[0].dead = true;
    b.kit.step(D, {}, b.f);
    b.go(0.2);
    expect(b.blasts.length).toBe(1);
    expect(b.heard).toContain('rocketBoom');
  });
  it('jolt the picture with the first missile, and only tremble under those that follow', () => {
    const b = bench(),
      thuds: number[] = [];
    b.kit.give(0, 'missile');
    for (let i = 0; i < 240; i++) {
      b.go(D, { strike: i < 110 || i > 222 });
      if (!b.hero.shots.some(s => s.x > 40)) continue;
      b.hero.shots.forEach(s => (s.dead = s.x > 40));
      b.kit.step(D, {}, b.f);
      b.hero.shots = b.hero.shots.filter(s => !s.dead);
      thuds.push(b.kit.thud);
    }
    expect(thuds.length).toBeGreaterThan(3);
    expect(thuds[0]).toBe(THUD.first);
    expect(thuds.slice(1, 3)).toEqual([THUD.next, THUD.next]);
    expect(thuds[thuds.length - 1]).toBe(THUD.first);
  });
  it('let a seeker find what it is not aimed at, and lose what scatters', () => {
    const fly = (keep: boolean) => {
      const s: Shot = { x: 0, y: 30, vx: WEAPONS.seeker.speed, vy: 0, t: 0, gun: WEAPONS.seeker };
      let near = 1e9;
      for (let i = 0; i < 130; i++) {
        s.t += D;
        seek(s, keep || i < 3 ? [[150, 110]] : [], D);
        s.x += s.vx * D;
        s.y += s.vy * D;
        near = Math.min(near, Math.hypot(s.x - 150, s.y - 110));
      }
      return near;
    };
    expect(fly(true)).toBeLessThan(6);
    expect(fly(false)).toBeGreaterThan(12);
  });
  it('never let seekers gather in the air while there is nothing to shoot', () => {
    for (const sprint of [false, true])
      for (const y of [0, 60]) {
        const h = new Hero();
        h.x = 0;
        h.bounds = [-1e5, 1e5];
        h.weapons = [WEAPONS.seeker, null];
        let most = 0;
        for (let i = 0; i < 300; i++) {
          h.update(D, { strike: true, aim: [120, y], right: sprint, sprint }, 192, i * D);
          most = Math.max(most, h.shots.length);
        }
        expect(most).toBeGreaterThan(2);
        expect(most).toBeLessThan(7);
      }
  });
});
describe('the nuke', () => {
  it('holds the picture for no more than a tenth of a second', () => {
    expect(NUKE.hold / 60).toBeLessThan(0.1);
    for (const w of [
      new Run('normal'),
      new Run('normal', { saint: true }),
      new Colossus('normal', { heart: 0 }),
      new Unseen('normal'),
    ]) {
      w.cheats = { ...w.cheats, immune: true };
      go(w, 5);
      let still = 0;
      for (let i = 0; i < 90; i++) {
        const t = w.time;
        w.step(D, { nuke: true }, 192);
        if (w.time === t) still++;
      }
      expect(still).toBeGreaterThan(0);
      expect(still).toBeLessThan(10);
    }
  }); // a boss's own blow may add three steps
  it('lands once for each press, a moment after it, and shields him as it does', () => {
    const b = bench();
    b.go(NUKE.draw - 0.1, { nuke: true });
    expect(b.nukes()).toBe(0);
    expect(b.hero.immune).toBe(true);
    b.go(1, { nuke: true });
    expect(b.nukes()).toBe(1);
    expect(b.kit.nukes).toBe(0);
    expect(b.hero.immune).toBe(false);
    b.go(1);
    b.go(0.1, { nuke: true });
    expect(b.nukes()).toBe(1);
    expect(b.heard).toContain('dry');
  });
  it('takes a bite of a boss and never ends a phase', () => {
    expect(nuked(290, 290)).toBeCloseTo(290 * 0.85);
    expect(nuked(20, 290)).toBeGreaterThan(0);
    expect(nuked(3, 290)).toBe(3);
    for (const phase of [0, 1, 2]) {
      const w = new Run('normal', { saint: true, phase });
      w.cheats = { ...w.cheats, immune: true };
      go(w, 4);
      const full = PHASES[phase].hp,
        hp = w.fight!.hp;
      go(w, 1.2, { nuke: true });
      expect(hp - w.fight!.hp).toBeCloseTo(full * 0.15, 0);
      w.fight!.hp = 4;
      w.kit.nukes = 1;
      go(w, 0.1);
      go(w, 1.2, { nuke: true });
      expect(w.fight!.phase).toBe(phase);
      expect(w.fight!.hp).toBeGreaterThan(0);
    }
  });
  it('does the same to the head and the heart', () => {
    for (const from of [{ crown: 0 }, { crown: 1 }, { heart: 0 }, { heart: 1 }]) {
      const w = new Colossus('normal', from);
      w.cheats = { ...w.cheats, immune: true };
      go(w, 5);
      const sum = () => (w.fight ?? w.heart!).hp,
        full = (w.fight ?? w.heart!).full,
        a = sum();
      w.hero.shots = [];
      go(w, 1.2, { nuke: true });
      expect(a - sum()).toBeGreaterThan(full * 0.1);
      expect(a - sum()).toBeLessThan(full * 0.16);
    }
  });
  it('clears the road of small enemies', () => {
    const w = new Run('normal', { checkpoint: 1 });
    w.cheats = { ...w.cheats, immune: true };
    let kills = 0;
    for (let i = 0; i < 30 && !kills; i++) {
      go(w, 0.5, { right: true });
      if ((w as any).yard.foes.filter((f: any) => Math.abs(f.x - w.cam) < 150).length > 1) {
        kills = go(w, 1.2, { nuke: true }).filter(k => k === 'enemyDie').length;
      }
    }
    expect(kills).toBeGreaterThan(0);
  });
});
describe('the barrel', () => {
  it('is where every shot comes from, at every angle, near and far, standing, running and in the air', () => {
    for (const keys of [{}, { right: true }, { right: true, sprint: true }, { jump: true }] as Keys[])
      for (const far of [30, 45, 70, 150])
        for (let deg = -90; deg <= 90; deg += 5)
          for (const side of [1, -1]) {
            const h = new Hero() as any,
              a = (deg * PI) / 180,
              aim: [number, number] = [side * Math.cos(a) * far, Math.sin(a) * far];
            h.x = 0;
            h.bounds = [-1e5, 1e5];
            for (let i = 0; i < 24; i++) h.update(D, { ...keys, aim }, 192, i * D);
            h.update(D, { ...keys, aim, strike: true }, 192, 1);
            const s = h.shots[0],
              m = h.muzzle(h.shown),
              b = (Math.round(h.shown) * PI) / 8,
              X = s.x - s.vx * s.t - h.x - m[0],
              Y = s.y - s.vy * s.t - h.y - m[1],
              where = `${JSON.stringify(keys)} ${deg} ${side} ${far}`;
            expect(Math.abs(X * Math.sin(b) - Y * Math.cos(b) * h.dir), where).toBeLessThan(2.6);
          }
  });
});

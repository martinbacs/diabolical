// The second zone: it can be finished, every gap and gate can be passed, and nothing depends on luck.
import { expect, it } from 'vitest';
import { Colossus, type From } from '../game/colossus/Colossus';
import { climber } from './climber';
import { FINGERTIPS, SWAT, WIDE, floorAt, HALF, TOP, WAVES } from '../game/colossus/Climb';
import * as Fall from '../game/colossus/Fall';
import { RINGS, WOUNDS } from '../game/colossus/shape';
import type { Level } from '../game/combat';
const DT = 1 / 60;
function run(level: Level, from: From, until: (w: Colossus) => boolean, seconds: number, god = false) {
  const w = new Colossus(level, from),
    seen = new Set<string>();
  let i = 0;
  for (; i < seconds * 60 && !until(w); i++) {
    if (god) w.health = w.max;
    w.step(DT, climber(w, i), 192);
    seen.add(w.ascent ? w.ascent.scene : w.scene === 'climb' ? w.climb.part : w.scene);
  }
  return { w, seen, time: i / 60 };
}
it('a simple player gets from the palm to the halo, through every part, and keeps what he carries', () => {
  const { w, seen, time } = run('normal', {}, w => w.scene === 'crown', 300);
  expect(w.scene).toBe('crown');
  expect([...seen]).toEqual(
    expect.arrayContaining(['offering', 'reveal', 'swat', 'scraping', 'tip', 'twist', 'snap', 'top']),
  );
  expect(seen).not.toContain('turning');
  expect(w.deaths).toBeLessThanOrEqual(2);
  expect(time).toBeGreaterThan(100);
  expect(w.ascent).toBe(null);
  expect(w.health).toBe(w.max);
}, 60000);
it('the stretch in store still leads from the raised arm to the halo', () => {
  const { w, seen } = run('normal', { raised: true }, w => w.scene === 'crown', 200);
  expect(w.scene).toBe('crown');
  expect([...seen]).toEqual(expect.arrayContaining(['offering', 'reveal', 'swat', 'turning', 'scraping', 'throw']));
  expect(w.deaths).toBeLessThanOrEqual(2);
});
it('the arm tips once it is quiet, his weapons and nukes come along, and dying in the climb costs them but shows no film again', () => {
  const w = new Colossus('normal', { checkpoint: 3 });
  w.cheats = { ...w.cheats, immune: true };
  w.kit.load({ weapons: ['missile', 'flame'], nukes: 2 });
  for (let i = 0; i < 60 * 60 && !w.ascent; i++) {
    w.step(DT, climber(w, i), 192);
    if (!w.ascent) expect(w.hero.x).toBeLessThan(TOP + 61);
  }
  const has = w.kit.save();
  expect(w.ascent!.scene).toBe('tip');
  expect(w.foes.length).toBe(0);
  expect(has.weapons.length).toBe(2);
  expect(has.nukes).toBeGreaterThan(1);
  for (let i = 0; i < 60 * 7; i++) {
    w.step(DT, {}, 192);
    expect(w.health).toBe(w.max);
  }
  expect(w.ascent!.scene).toBe('climb');
  expect(w.kit.save()).toEqual(has);
  w.cheats = { ...w.cheats, immune: false };
  w.step(DT, {}, 192);
  const up = w.ascent as unknown as { health: number; lose(s: string): void };
  up.health = 1;
  up.lose('test');
  w.health = 0;
  for (let i = 0; i < 60 * 2; i++) w.step(DT, {}, 192);
  expect(w.deaths).toBe(1);
  expect(w.health).toBe(w.max);
  expect(w.ascent!.scene).toBe('climb');
  expect(w.kit.save().weapons).toEqual(['rifle', null]);
});
it('its hand throws him onto the halo, and the head fight begins there without a cut', () => {
  const w = new Colossus('normal', { arm: 'ends' });
  w.kit.load({ weapons: ['rifle', 'seeker'], nukes: 3 });
  let before: number[] = [],
    earlier: number[] = [];
  for (let i = 0; i < 60 * 30 && w.ascent; i++) {
    earlier = before;
    before = [...w.ascent.camera.eye, ...w.ascent.camera.back];
    w.step(DT, {}, 192);
  }
  expect(w.scene).toBe('crown');
  const now = [...w.camera.eye, ...w.camera.back];
  /* It moves on as it moved, no more than it did in the step before. */
  before.forEach((v, i) =>
    expect(Math.abs(v - now[i])).toBeLessThan(Math.abs(earlier[i] - v) * 1.5 + (i < 3 ? 4 : 0.02)),
  );
  expect(w.kit.save()).toEqual({ weapons: ['rifle', 'seeker'], nukes: 3 });
});
it('the fall can be survived, and it ends', () => {
  const { w } = run('normal', { fall: true }, w => w.scene === 'chest', 60);
  expect(w.scene).toBe('chest');
  expect(w.deaths).toBe(0);
});
it('the last burst eye leads down its throat', () => {
  const w = new Colossus('normal', { crown: 2 });
  w.fight!.won = true;
  for (let i = 0; i < 60 * 8 && w.scene !== 'fall'; i++) w.step(DT, {}, 192);
  expect(w.scene).toBe('fall');
});
it('every narrow wound can be jumped at a run', () => {
  for (const [a, b] of WOUNDS.filter(([a, b]) => b - a < 100)) {
    const w = new Colossus('normal', { checkpoint: 3 }),
      h = w.hero;
    h.x = a - 40;
    h.vx = 105;
    let lowest = 0;
    for (let i = 0; i < 120 && !(h.x > b + 8 && h.grounded); i++) {
      h.update(DT, { right: true, jump: h.x > a - 12 || (!h.grounded && h.vy > 0) }, 300, 0);
      lowest = Math.min(lowest, h.y);
    }
    expect(lowest, `wound at ${a}`).toBe(0);
    expect(h.x).toBeGreaterThan(b);
    expect(floorAt(b + 2)).toBe(0);
  }
});
it('between two fingers there is room, and time to get there', () => {
  for (let i = 1; i < 4; i++) expect(FINGERTIPS[i] - FINGERTIPS[i - 1] - 2 * WIDE).toBeGreaterThan(60);
  expect(SWAT.lock * 105).toBeGreaterThan(WIDE + 12);
});
it('the first blow comes in the open, when nothing else is there, and who stands still is slapped', () => {
  const w = new Colossus('normal', { checkpoint: 1 });
  w.climb['coming'] = [];
  w.hero.x = 1240;
  let hurt = 0;
  for (let i = 0; i < 60 * 6; i++) {
    w.step(DT, {}, 192);
    hurt += w.heard.filter(e => e.kind === 'hurt').length;
    w.heard.length = 0;
  }
  expect(hurt).toBeGreaterThan(0);
});
it('the hand catches who waits, and never who runs and jumps', () => {
  const still = new Colossus('normal', { checkpoint: 3 });
  let hurt = 0;
  for (let i = 0; i < 60 * 12; i++) {
    still.health = 3;
    still.step(
      DT,
      {
        right: still.hero.x < 1940 || (still.climb.rake === null && still.hero.x < 2060),
        jump: still.hero.x > 1940 && still.hero.x < 1990,
      },
      192,
    );
    hurt += still.heard.filter(e => e.kind === 'hurt').length;
    still.heard.length = 0;
  }
  expect(hurt).toBeGreaterThan(0);
  const { w } = run('normal', { checkpoint: 3 }, w => !!w.ascent, 60);
  expect(w.scene).toBe('ascent');
});
it('every gate of the throat has a hole he can reach from the one before, once what must be shot is shot', () => {
  const f = Fall.begin('normal');
  for (const q of f.gates)
    if (q.kind === 'caul')
      q.parts!.forEach(p => {
        p.hp = 0;
      });
    else if (q.kind === 'clench') q.parts![1].hp = q.parts![4].hp = 0;
  let from: [number, number][] = [[0, 0]],
    last = 0;
  for (const q of f.gates) {
    q.angle = q.home ?? q.angle;
    const t = Fall.when(q.at),
      room: [number, number][] = [];
    for (let x = -130; x <= 130; x += 10)
      for (let y = -130; y <= 130; y += 10) if (Math.hypot(x, y) < Fall.ROOM && !Fall.solid(q, x, y)) room.push([x, y]);
    const next = room.filter(
      ([x, y]) =>
        from.every(([a, b]) => Math.hypot(x - a, y - b) < 1e9) &&
        from.some(([a, b]) => Math.hypot(x - a, y - b) < (t - last - 0.35) * 125),
    );
    expect(next.length, `gate at ${t}`).toBeGreaterThan(20);
    from = next;
    last = t;
  }
});
it('the same keys give the same zone', () => {
  const go = () => {
    const w = new Colossus('hard');
    for (let i = 0; i < 60 * 45; i++) {
      w.health = w.max;
      w.step(DT, { right: i % 90 < 70, left: i % 200 > 185, jump: i % 41 < 9, strike: true, aim: [100, 20] }, 192);
    }
    return JSON.stringify([w.hero.x, w.hero.y, w.climb, w.foes, w.camera.eye]);
  };
  expect(go()).toBe(go());
});
it('on the road nobody is at the blood gap, the one claw comes when all is quiet, and there is air after it and between the two chases', () => {
  const w = new Colossus('normal', {});
  let slaps = 0,
    chases = 0,
    was = [false, false];
  w.cheats = { ...w.cheats, immune: true };
  for (let i = 0; i < 60 * 200 && w.scene === 'climb'; i++) {
    w.step(DT, climber(w, i), 192);
    const c = w.climb,
      now = [!!c.slap, c.rake !== null];
    if (w.hero.x > 640 && w.hero.x < 780) expect(w.foes.length).toBe(0);
    if (now[0] && !was[0]) {
      slaps++;
      expect(w.foes.length).toBe(0);
    }
    if (now[1] && !was[1]) chases++;
    expect(c.wipe).toBe(null);
    expect(c.turn).toBe(-1);
    /* Nobody appears in the picture. */
    if (c.part === 'scraping')
      for (const f of w.foes)
        if (f.t < DT * 1.5 && f.mode === 'crawl') expect(Math.abs(f.x - w.hero.x)).toBeGreaterThan(200);
    was = now;
  }
  expect([slaps, chases]).toEqual([1, 2]);
});
it('in store, layer upon layer: nobody at the blood gap, one blow in the open and only when all is quiet, the wipe alone, and time to shoot between the two chases', () => {
  const w = new Colossus('normal', { raised: true });
  let slaps = 0,
    wipes = 0,
    chases = 0,
    was = [false, false, false];
  w.cheats = { ...w.cheats, immune: true };
  for (let i = 0; i < 60 * 200 && w.scene === 'climb'; i++) {
    w.step(DT, climber(w, i), 192);
    const c = w.climb,
      now = [!!c.slap, !!c.wipe, c.rake !== null];
    if (w.hero.x > 640 && w.hero.x < 780 && c.wave < 0) expect(w.foes.length).toBe(0);
    if (now[0] && !was[0]) {
      if (c.wave < 0) {
        slaps++;
        expect(w.foes.length).toBe(0);
        expect(w.hero.x).toBeGreaterThan(SWAT.from);
      } else expect(SWAT.waves).toContain(c.wave);
    }
    if (now[1] && !was[1]) wipes++;
    if (now[1]) expect(w.foes.length).toBe(0);
    if (now[2] && !was[2]) chases++;
    was = now;
  }
  expect([slaps, wipes, chases]).toEqual([1, 1, 2]);
});
it('six waves on the forearm', () => {
  expect(WAVES.length).toBe(6);
});
it('the wiping hand takes everyone who stands, and nobody who hangs over it', () => {
  const run = (y: number) => {
    const w = new Colossus('normal', { raised: true, checkpoint: 2 });
    w.climb.since = HALF;
    w.hero.x = 1500;
    let hurt = 0;
    for (let i = 0; i < 60 * 14 && !w.foes.length; i++) {
      if (y) {
        w.hero.y = y;
        w.hero.vy = 0;
        w.hero.grounded = false;
        w.hero.x = 1515;
      }
      w.step(DT, {}, 192);
      hurt += w.heard.filter(e => e.kind === 'hurt').length;
      w.heard.length = 0;
    }
    expect(w.climb['swept']).toBe(true);
    expect(w.climb.wipe).toBe(null);
    return hurt;
  };
  expect(run(0)).toBeGreaterThan(0);
  expect(run(80)).toBe(0);
});
it('a swing crosses every wide wound, and nothing else crosses the first', () => {
  for (const [a, b] of WOUNDS.filter(([a, b]) => b - a >= 100))
    for (const claw of [false, true]) {
      const w = new Colossus('normal', { checkpoint: 3 }),
        h = w.hero;
      h.hooks = claw ? RINGS.map(([x, y], id) => ({ id, x, y })) : null;
      h.rise(a - 90, 0);
      h.grounded = true;
      h.safe = 0;
      let fell = false;
      const mid = (a + b) / 2;
      for (let i = 0; i < 300 && !fell && !(h.x > b + 8 && h.grounded); i++) {
        const on = h.on === 'rope';
        h.update(
          DT,
          {
            right: true,
            sprint: true,
            jump: claw ? on && h.x > mid + 45 && i % 8 < 4 : h.x > a - 14 && (h.grounded || h.vy > 0),
            dash: !claw && !h.grounded && h.vy < 0,
            claw: claw && !on && h.x < mid && h.x > Math.min(mid - 105, a - 16) && i % 12 < 3,
          },
          300,
          0,
        );
        fell = h.y < -50;
      }
      if (claw || b - a > 200) expect(fell, `wound at ${a}, ${claw ? 'with' : 'without'} the claw`).toBe(!claw);
    }
});
it('a good swing never lands in the next wound', () => {
  for (const [n, [rx]] of RINGS.entries()) {
    const own = WOUNDS.find(([a, b]) => rx > a && rx < b);
    if (!own) continue;
    const next = Math.min(...WOUNDS.filter(([a]) => a > own[1]).map(([a]) => a), 3300);
    for (const off of [20, 32, 45, 58, 70]) {
      const w = new Colossus('normal', { checkpoint: 3 }),
        h = w.hero;
      h.floor = floorAt;
      h.x = own[0] - 40;
      h.vx = 105;
      let flew = false;
      for (let i = 0; i < 300 && !(flew && h.grounded); i++) {
        const rope = h.on === 'rope';
        h.update(
          DT,
          {
            right: true,
            claw: !rope && !flew && h.x > rx - 105 && i % 12 < 3,
            jump: rope && h.x > rx + off && h.vx > 0,
          },
          300,
          0,
        );
        if (rope && h.on !== 'rope') flew = true;
        if (h.y < -8) break;
      }
      expect(flew, `ring ${n}, let go ${off} past it`).toBe(true);
      expect(h.x, `ring ${n}, let go ${off} past it`).toBeLessThan(next - 10);
      expect(h.x).toBeGreaterThan(own[1]);
    }
  }
});

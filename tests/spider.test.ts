// The spider at the end of the level seen from above: it can be beaten by watching it, not by standing still or running round, and what hurts is only what the picture shows.
import { expect, it } from 'vitest';
import { FINALE, LAIR, Swarm } from '../game/swarm/Swarm';
import { HOLE, HUNTS, RIP, STALK, STOMP, Spider, spike } from '../game/swarm/boss/Spider';
import { DANCE, EACH, Harp, SCORE, edge } from '../game/swarm/boss/harp';
import { BIRTH, torn } from '../game/swarm/boss/birth';
import { CREST, Horde, type Prey } from '../game/swarm/Horde';
import { GUNS, WEAPONS, type Gun } from '../game/weapons';
import { fighter, type Skill } from './fighter';
import { SPOTS } from '../game/admin/spots';
const max = Math.max,
  DT = 1 / 60,
  him = (more: Partial<Prey> = {}): Prey => ({
    x: 0,
    z: 60,
    vx: 0,
    vz: 0,
    up: 0,
    dead: false,
    blow: () => false,
    shots: [],
    ...more,
  });
const fight = (skill: Skill, seed = 1, lives = 1, seconds = 150, immune = false, phase = 0) => {
  const w = new Swarm('normal', seed, LAIR + phase),
    hits: string[] = [];
  w.blind = true;
  w.cheats = {
    ...w.cheats,
    immune,
    struck: q => {
      hits.push(q);
    },
  };
  let i = 0;
  for (; i < seconds * 60 && !w.finished && w.deaths < lives; i++) {
    w.step(DT, fighter(w, skill), 192);
    w.heard.length = 0;
  }
  return { w, hits, at: i / 60 };
};
it('a quick player beats it', () => {
  let won = 0;
  for (const seed of [1, 2, 3, 4, 5]) {
    const { w } = fight('good', seed);
    if (w.finished) won++;
  }
  expect(won).toBeGreaterThan(3);
});
it('is over for someone who stands still or only runs in circles', () => {
  for (const s of ['still', 'circle'] as const) {
    const { w } = fight(s);
    expect(w.deaths, s).toBe(1);
  }
});
it('is harder for someone slow than for someone quick', () => {
  const n = (s: Skill) => [1, 2, 3].reduce((q, seed) => q + fight(s, seed, 1, 90, true).hits.length, 0),
    slow = n('human') /* .3 s late; 'poor' stands at times by luck where nothing lands */,
    quick = n('good');
  expect(slow).toBeGreaterThan(3);
  expect(quick).toBeLessThan(slow);
});
it('comes after the last wave, and dying there brings him back to it', () => {
  const w = new Swarm('normal', 1, 2);
  w.blind = true;
  for (let i = 0; i < 60; i++) w.step(DT, {}, 192);
  w.horde.foes = [];
  w.horde.done = true;
  w.step(DT, {}, 192);
  expect(w.spider).toBeTruthy();
  expect(w.checkpoint).toBe(LAIR);
  for (let i = 0; i < 60 * 60 && !w.deaths; i++) w.step(DT, {}, 192);
  expect(w.deaths).toBe(1);
  for (let i = 0; i < 120; i++) w.step(DT, {}, 192);
  expect(w.spider?.hp).toBeGreaterThan(180);
  expect(w.health).toBe(w.max);
});
it('nothing hurts while it only comes, runs round him or stands there', () => {
  let n = 0;
  const s = new Spider('normal', 0, 0),
    H = new Horde('normal', 1);
  s.begin();
  for (let i = 0; i < 40; i++) {
    s.step(
      DT,
      him({
        x: s.x,
        z: s.z,
        blow: () => {
          n++;
          return true;
        },
      }),
      H,
    );
    if (s.act !== 'watch') break;
  }
  expect(n).toBe(0);
});
it('a hole sleeps, then warns before it hurts', () => {
  const h = { x: 0, z: 0, t: null as number | null, met: false };
  expect(spike(h)).toBe(0);
  h.t = HOLE.comes * 0.5;
  expect(spike(h)).toBeGreaterThan(0);
  expect(spike(h)).toBeLessThan(0.5);
  h.t = HOLE.comes + 0.01;
  expect(spike(h)).toBe(1);
});
it('its ridge comes home, and the second time the holes strike with it', () => {
  const s = new Spider('normal', 0, 0),
    H = new Horde('normal', 1),
    seen: string[] = [];
  s.begin();
  const p = him();
  let backs = 0,
    woke = [0, 0, 0],
    was = false;
  for (let i = 0; i < 60 * 40; i++) {
    s.step(DT, p, H);
    H.step(DT, p, false);
    if (s.back && !was) {
      woke[backs] = s.holes.filter(h => h.t !== null).length;
      backs++;
    }
    was = s.back;
    for (const e of s.events) seen.push(e.kind);
    s.events.length = 0;
    if (backs > 1) break;
  }
  expect(backs).toBe(2);
  expect(woke[0]).toBe(0);
  expect(woke[1]).toBeGreaterThan(3);
  expect(seen).toContain('spiderTurn');
});
it('a nuke takes the same part of it always, and its death ends the level', () => {
  const w = new Swarm('normal', 1, LAIR + 2);
  w.blind = true;
  w.cheats = { ...w.cheats, immune: true };
  for (let i = 0; i < 60 * 5; i++) w.step(DT, {}, 192);
  const s = w.spider!,
    was = s.share;
  while (!s.solid) w.step(DT, {}, 192);
  s.nuke();
  expect(was - s.share).toBeCloseTo(0.15);
  s.hurt(999);
  for (let i = 0; i < 60 * (FINALE + 1); i++) w.step(DT, {}, 192);
  expect(w.finished).toBe(true);
});
/** Runs the spider alone in a form until it does this. */
const until = (phase: number, test: (s: Spider) => boolean, p: Prey = him(), seconds = 40) => {
  const s = new Spider('normal', 0, 0, phase),
    H = new Horde('normal', 1);
  s.begin();
  for (let i = 0; i < seconds * 60 && !test(s); i++) {
    s.step(DT, p, H);
    H.step(DT, p, false);
  }
  expect(test(s)).toBe(true);
  return { s, H };
};
it('a quick player beats its later forms too', () => {
  for (const phase of [1, 2]) {
    let won = 0;
    for (const seed of [1, 2, 3]) if (fight('good', seed, 1, 100, false, phase).w.finished) won++;
    expect(won, `form ${phase + 1}`).toBeGreaterThan(1);
  }
});
it('nothing gets through while it stamps, and four of its young killed tear it open', () => {
  const { s, H } = until(1, s => s.shut),
    was = s.hp;
  s.hurt(50);
  expect(s.hp).toBe(was);
  let killed = 0;
  for (let i = 0; i < 60 * 8 && s.act === 'stomp'; i++) {
    s.step(DT, him(), H);
    for (const y of [...s.young])
      if (y.act !== 'rise' && y.hp > 0) {
        s.blast(y.x, y.z, 1, 99);
        killed++;
      }
  }
  expect(killed).toBe(STOMP.need);
  expect(s.act).toBe('reel');
  s.hurt(10);
  expect(was - s.hp).toBeCloseTo(17);
});
it('the first change draws all it has been into it, the second breaks its iron twice before it is free', () => {
  for (const phase of [0, 1]) {
    const { s, H } = until(phase, s => s.round > 0 && s.solid && !s.shut);
    const said: string[] = [],
      p = him({ x: s.x, z: s.z });
    s.hurt(999);
    let most = 0,
      locked = 0;
    for (let i = 0; i < 60 * 6 && s.act === 'change'; i++) {
      s.step(DT, p, H);
      said.push(...s.events.splice(0).map(e => e.kind));
      most = Math.max(most, s.pasts.length);
      if (s.locked) locked++;
      if (s.act === 'change') s.hurt(50);
    }
    expect(s.hp).toBe(s.full);
    expect(s.act).not.toBe('change');
    expect(s.phase).toBe(phase + 1);
    const n = (k: string) => said.filter(q => q === k).length;
    expect(n('spiderForm')).toBe(1);
    expect(n('spiderRage')).toBe(phase);
    if (phase) {
      expect([n('spiderLock'), n('spiderSnap'), n('spiderGather'), most]).toEqual([1, 2, 0, 0]);
      expect(said.lastIndexOf('spiderSnap')).toBeLessThan(said.indexOf('spiderForm'));
      expect(locked).toBeGreaterThan(60);
    } else {
      expect(most).toBeGreaterThan(2);
      expect(n('spiderGather')).toBeGreaterThan(2);
      expect(n('spiderSnap')).toBe(0);
    }
  }
});
it('between two forms nothing hurts either of them, and it stands up whole', () => {
  let n = 0;
  const { s, H } = until(0, s => s.round > 0 && s.holes.length > 3 && s.solid);
  const p = him({
    blow: () => {
      n++;
      return true;
    },
  });
  s.hurt(999);
  expect(s.act).toBe('change');
  for (let i = 0; i < 60 * 4 && s.act === 'change'; i++) {
    p.x = s.x;
    p.z = s.z;
    s.hurt(5);
    s.step(DT, p, H);
    H.step(DT, p, false);
  }
  expect(n).toBe(0);
  expect(s.phase).toBe(1);
  expect(s.hp).toBe(s.full);
});
it('dying in a later form brings him back to that form', () => {
  const w = new Swarm('normal', 1, LAIR);
  w.blind = true;
  w.cheats = { ...w.cheats, immune: true };
  while (!w.spider!.solid) w.step(DT, {}, 192);
  w.spider!.hurt(999);
  for (let i = 0; i < 60 * 4; i++) w.step(DT, {}, 192);
  expect(w.checkpoint).toBe(LAIR + 1);
  w.cheats = { ...w.cheats, immune: false };
  for (let i = 0; i < 60 * 60 && !w.deaths; i++) w.step(DT, {}, 192);
  for (let i = 0; i < 180; i++) w.step(DT, {}, 192);
  expect(w.spider?.phase).toBe(1);
});
it('its crease runs out over everything one sees and comes home, so wherever he stands he has to jump it twice', () => {
  for (const x of [60, 150, 250]) {
    let met = 0;
    const { s, H } = until(0, s => s.act === 'turn', him({ x, z: 0 }), 60),
      p = him({
        x: s.x + x,
        z: s.z,
        blow: () => {
          met++;
          return false;
        },
      });
    let was = false;
    for (let i = 0; i < 60 * 6 && s.ridge; i++) {
      const c = s.ridge,
        on = Math.abs(c.d - x) < CREST.half;
      if (on && !was) met += 100;
      was = on;
      s.step(DT, p, H);
      H.step(DT, p, false);
    }
    expect(Math.floor(met / 100), `at ${x}`).toBe(2);
    expect(s.ridge).toBeNull();
  }
});
const hunted = (skill: Skill) => {
  let hits = 0,
    time = 0,
    near = 0;
  for (const seed of [1, 2, 3, 4]) {
    const w = new Swarm('normal', seed, LAIR + 2);
    w.blind = true;
    w.cheats = {
      ...w.cheats,
      immune: true,
      struck: () => {
        hits++;
      },
    };
    for (let i = 0; i < 60 * 60 && !w.spider?.won; i++) {
      w.step(DT, fighter(w, skill), 192);
      w.heard.length = 0;
      time += DT;
      if (w.spider!.solid && Math.hypot(w.spider!.x - w.x, w.spider!.z - w.z) < 70) near += DT;
    }
  }
  return { rate: (hits / time) * 60, near: near / time };
};
it('in its last form who waits and dashes once does far better than who mashes dash, and it is seldom on him', () => {
  const waits = hunted('human'),
    mashes = hunted('masher');
  expect(waits.rate).toBeLessThan(5);
  expect(mashes.rate).toBeGreaterThan(waits.rate + 3);
  expect(waits.near).toBeLessThan(0.2);
});
it('hidden, it feels a dash and comes at once; else it comes only after one strand has trembled', () => {
  for (const dash of [false, true]) {
    const p = him(),
      { s, H } = until(2, s => s.hidden, p);
    let felt = 0;
    expect(s.solid).toBe(false);
    for (let i = 0; i < 300 && s.act === 'hide'; i++) {
      p.dash = dash && i > 40;
      s.step(DT, p, H);
      if (s.strands.some(q => q.kind === 'feel')) felt += DT;
    }
    expect(s.act).toBe('lunge');
    if (dash) expect(s.t).toBeGreaterThanOrEqual(0);
    else {
      expect(felt).toBeGreaterThan(0.7);
      expect(s.t).toBeLessThan(0);
    }
  }
});
it('missing him it hangs in its web, open, for a long time; having hit him it does not', () => {
  for (const hit of [false, true]) {
    const p = him({ blow: () => hit }),
      { s, H } = until(2, s => s.act === 'lunge', p);
    if (!hit) p.x += 900;
    let n = 0;
    for (let i = 0; i < 1400 && s.act !== 'rage' && s.act !== 'play'; i++) {
      s.step(DT, p, H);
      if (s.act === 'lunge' && !hit && s.t > 0 && Math.hypot(p.x - s.x, p.z - s.z) < 60) p.x += 300;
      if (s.act === 'reel') {
        n++;
        expect(s.open).toBe(true);
      }
    }
    if (hit) expect(n / 60).toBeLessThan(1.3);
    else expect(n / 60).toBeGreaterThan(3);
  }
});
it('a strand trembles long before it tears, and hurts only on it, and not in the air', () => {
  const hit: string[] = [],
    p = him({
      blow: (_x, _z, why) => {
        hit.push(why ?? '');
        return false;
      },
    }),
    { s, H } = until(2, s => s.strands.length > 0, p),
    q = s.strands[0];
  for (let i = 0; i < 60; i++) {
    const k = q.t < RIP.shows;
    p.x = q.x + Math.sin(q.yaw) * 90;
    p.z = q.z + Math.cos(q.yaw) * 90;
    H.crests = [];
    s.step(DT, p, H);
    if (k && q.t < RIP.shows) expect(hit.length).toBe(0);
  }
  expect(RIP.shows).toBeGreaterThan(0.9);
  expect(hit.length).toBe(0);
  p.up = RIP.high + 1;
  s.step(DT * 4, p, H);
  expect(hit.length).toBe(0);
  p.up = 0;
  s.step(DT, p, H);
  expect(hit).toContain('A strand of its web');
});
it('while it stamps no place is safe to stand still in, near or far, and its arms are as strong everywhere', () => {
  for (const r of [25, 60, 110, 200, 300, 400])
    for (let n = 0; n < 8; n++) {
      const hit: string[] = [],
        { s, H } = until(1, s => s.shut),
        p = him({
          x: s.x + Math.sin(n * 0.785) * r,
          z: s.z + Math.cos(n * 0.785) * r,
          blow: (_x, _z, why) => {
            hit.push(why ?? '');
            return false;
          },
        });
      for (let i = 0; i < 600 && s.act === 'stomp'; i++) {
        s.young = [];
        s.step(DT, p, H);
      }
      expect(hit.length, `${r} ${n}`).toBeGreaterThan(4);
    }
});
it('close to it he can walk round with a gap, without a dash or a jump, if he turns when it does', () => {
  const { s, H } = until(1, s => s.shut);
  let hits = 0,
    a = 0,
    fast = 0;
  const p = him({
    blow: () => {
      hits++;
      return false;
    },
  });
  a = Math.atan2(p.x - s.x, p.z - s.z);
  p.x = s.x + Math.sin(a) * 55;
  p.z = s.z + Math.cos(a) * 55;
  for (let i = 0; i < 600 && s.act === 'stomp'; i++) {
    s.young = [];
    const v = s.rush;
    fast = Math.max(fast, Math.abs(v) * 55);
    a += v * DT;
    p.x = s.x + Math.sin(a) * 55;
    p.z = s.z + Math.cos(a) * 55;
    s.step(DT, p, H);
  }
  expect(hits).toBe(0);
  expect(fast).toBeLessThan(105);
});
it('each time it runs round him it comes nearer and waits less, and a feint never hurts', () => {
  for (let i = 1; i < STALK.r.length; i++) {
    expect(STALK.r[i]).toBeLessThan(STALK.r[i - 1]);
    expect(STALK.lasts[i]).toBeLessThan(STALK.lasts[i - 1]);
  }
  expect(HUNTS[0]).toEqual(['strike']);
  let now = '',
    hits = 0,
    feints = 0;
  const p = him({
      blow: () => {
        if (now === 'feint' || now === 'stalk') hits++;
        return false;
      },
    }),
    { s, H } = until(2, s => s.act === 'lunge', p);
  for (let i = 0; i < 60 * 90 && s.act !== 'change'; i++) {
    now = s.act;
    s.step(DT, p, H);
    if (s.act === 'feint' && now !== 'feint') feints++;
  }
  expect(feints).toBeGreaterThan(1);
  expect(hits).toBe(0);
});
/** One whole dance, and what met him. */
function dance(skill: Skill, seed: number, up = 0, gun: Gun = 'rifle') {
  const w = new Swarm('normal', seed, LAIR + 2);
  let met = 0,
    cuts = 0,
    was = 0;
  w.blind = true;
  w.cheats = {
    ...w.cheats,
    immune: true,
    struck: (why: string) => {
      if (why === 'A strand it plays' || why === 'The edge of its web') met++;
    },
  } as typeof w.cheats;
  w.hero.weapons = [WEAPONS[gun], null];
  for (let i = 0; i < seed * 9 || !w.spider!.solid; i++) w.step(DT, {}, 192);
  w.spider!.climb();
  let n = 0;
  while (w.spider!.act === 'play' && n++ < 2400) {
    w.step(DT, { ...fighter(w, skill), ...(up ? { jump: n % up < 3 } : {}) }, 192);
    const c = w.spider!.harp?.rays.filter(r => r.cut !== null).length ?? 0;
    cuts += max(0, c - was);
    was = c;
  }
  return { met, cuts, w };
}
// Three hits are a death.
it('its dance can be danced by someone slow on foot, and not by standing, jumping or mashing dash', () => {
  for (const seed of [1, 2, 3]) {
    expect(dance('human', seed).met, 'human').toBeLessThan(2);
    for (const s of ['still', 'masher', 'circle'] as const) expect(dance(s, seed).met, s).toBeGreaterThan(2);
    expect(dance('still', seed, 60).met, 'jumping').toBeGreaterThan(5);
  }
});
it('after its dance it lies there open for long', () => {
  const { w } = dance('human', 1);
  expect(w.spider!.act).toBe('reel');
  let n = 0;
  while (w.spider!.act === 'reel' && n < 600) {
    w.step(DT, {}, 192);
    n++;
  }
  expect(n * DT).toBeGreaterThan(3.5);
});
it('the jump to the dance begins with it, also after a death', () => {
  const w = SPOTS.find(q => q.name.includes('plays her web'))!.start('normal') as Swarm;
  w.blind = true;
  for (let i = 0; i < 60 * 8 && w.spider?.act !== 'play'; i++) w.step(DT, {}, 192);
  expect(w.spider!.act).toBe('play');
  for (let i = 0; i < 60 * 30 && !w.deaths; i++) w.step(DT, {}, 192);
  expect(w.deaths).toBe(1);
  for (let i = 0; i < 60 * 9 && w.spider?.act !== 'play'; i++) w.step(DT, {}, 192);
  expect(w.spider!.act).toBe('play');
});
it('with every weapon someone slow can cut his way out of each of its nets', () => {
  for (const gun of GUNS) {
    const { met, cuts } = dance('human', 1, 0, gun);
    expect(cuts, gun).toBeGreaterThan(0);
    expect(met, gun).toBeLessThan(2);
  }
});
/** Places in the web where he can stand when these snap. */
const dark = (h: Harp, rays: number[]) => {
  let n = 0;
  for (let x = -160; x <= 160; x += 4)
    for (let z = -160; z <= 160; z += 4) if (edge(x, z) < -8 && h.light(rays, x, z) < DANCE.burns * 0.6) n++;
  return n;
};
it('a pattern always leaves dark ground, a net never, and one cut is enough to open it', () => {
  for (const flip of [1, -1])
    for (const n of SCORE) {
      const h = new Harp(0, 0, flip),
        all = dark(h, n.rays);
      if (!n.net) {
        expect(all, `${n.at}`).toBeGreaterThan(60);
        continue;
      }
      expect(all, `${n.at}`).toBeLessThan(8);
      h.beats = n.at - 1;
      let best = 0;
      for (const i of n.rays) {
        h.rays[i].cut = 0;
        if (n.rays.length > EACH)
          for (const j of n.rays)
            if (i < EACH && j >= EACH) {
              h.rays[j].cut = 0;
              best = max(best, dark(h, n.rays));
              h.rays[j].cut = null;
            }
        best = max(best, dark(h, n.rays));
        h.rays[i].cut = null;
      }
      expect(best, `${n.at} cut`).toBeGreaterThan(20);
    }
});
it('its knots can only be cut while it draws a whole net, and its young tie them again', () => {
  const h = new Harp(0, 0),
    none = () => {},
    p = him({ x: 0, z: 0 });
  h.beats = 4;
  expect(h.harm(2, 99)).toBe(false);
  h.beats = 11;
  expect(h.harm(2, 99)).toBe(true);
  const born: number[] = [];
  h.step(DT, 13.9, p, none, i => born.push(i));
  h.step(DT, 14.1, p, none, i => born.push(i));
  expect(born).toEqual([2]);
  let n = 0;
  while (!h.tie(2, DT)) n++;
  expect(n * DT).toBeGreaterThan(1);
  expect(h.rays[2].cut).toBe(null);
});
it('every knot hangs inside the web and clear of the others of its fan', () => {
  const h = new Harp(0, 0);
  h.rays.forEach((r, i) => {
    expect(edge(...r.k)).toBeLessThan(0);
    expect(Math.abs(h.off(r, ...r.k))).toBeLessThan(0.01);
    h.rays.forEach((q, j) => {
      if (j < i && j < EACH === i < EACH) expect(Math.hypot(q.k[0] - r.k[0], q.k[1] - r.k[1])).toBeGreaterThan(22);
    });
  });
});
it('it tears its way out of the eye legs first, wider with every pair, and nothing of that hurts', () => {
  let was = 0;
  for (let u = 0; u < 2.8; u += DT) {
    expect(torn(u)).toBeGreaterThanOrEqual(was - 1e-6);
    was = torn(u);
  }
  expect(torn(-1)).toBe(0);
  expect(torn(BIRTH.out - 0.01)).toBeLessThan(0.7);
  expect(was).toBeGreaterThan(0.99);
  const w = new Swarm('normal', 1, LAIR);
  w.blind = true;
  const told: string[] = [],
    hits: string[] = [];
  w.cheats = {
    ...w.cheats,
    struck: q => {
      hits.push(q);
    },
  };
  for (let t = 0; w.spider!.act === 'come' && t < 9; t += DT) {
    w.spider!.birth = t - 2.7;
    w.heard.length = 0;
    w.step(DT, {}, 192);
    told.push(...w.heard.map(e => e.kind));
    if (t < 2.6) expect(w.body.form).toBe(0);
  }
  expect(told.filter(k => k === 'spiderGrip').length).toBe(8);
  expect(told.filter(k => k === 'spiderBurst').length).toBe(1);
  expect(hits).toEqual([]);
  expect(w.spider!.act).toBe('watch');
  expect(w.body.high).toBe(0);
});
it('what he still has in the air when he dies cannot end a form', () => {
  for (const phase of [0, 2]) {
    const s = new Spider('normal', 0, -74, phase),
      H = new Horde(),
      p = him({});
    s.begin();
    for (let i = 0; i < 900 && !s.solid; i++) s.step(DT, p, H);
    expect(s.solid).toBe(true);
    s.step(DT, { ...p, dead: true }, H);
    const was = s.act;
    s.hurt(9999);
    expect(s.act).toBe(was);
    expect(s.hp).toBeGreaterThan(0);
    s.step(DT, p, H);
    s.hurt(9999);
    expect(s.act).toBe(phase ? 'dead' : 'change');
  }
});
it('its legs move in steps as his do, but it is always drawn where it is, and what burns burns at once', () => {
  const w = new Swarm('normal', 1, LAIR);
  w.blind = true;
  let drawn = 0,
    poses = 0,
    was = NaN;
  for (let i = 0; i < 60 * 20; i++) {
    w.step(DT, fighter(w, 'good'), 192);
    const s = w.spider!;
    if (!s.solid) continue;
    const now = w.body.bones(s),
      seen = w.body.posed(s);
    expect(seen.length).toBe(now.length);
    expect(Math.hypot(seen[0].model[12] - s.x, seen[0].model[14] - s.z)).toBeLessThan(0.01);
    expect(seen.map(b => !!b.hot)).toEqual(now.map(b => !!b.hot));
    drawn++;
    const a = seen[seen.length - 1].model[13];
    if (a !== was) poses++;
    was = a;
  }
  expect(drawn).toBeGreaterThan(300);
  expect(poses / drawn).toBeLessThan(0.5);
});

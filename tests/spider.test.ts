// The spider at the end of the level seen from above: it can be beaten by watching it, not by standing still or running round, and what hurts is only what the picture shows.
import { SLOW } from '../game/swarm/slow';
import { expect, it } from 'vitest';
import { FINALE, LAIR, Swarm } from '../game/swarm/Swarm';
import { CRAWL, DANCE, HOLE, HUNTS, RIP, SCORE, STALK, Spider, spike } from '../game/swarm/boss/Spider';
import { FALL, Fall } from '../game/swarm/boss/fall';
import { BIRTH, torn } from '../game/swarm/boss/birth';
import { CREST, Horde, type Prey } from '../game/swarm/Horde';
import { fighter, type Skill } from './fighter';
import { SPOTS } from '../game/admin/spots';
const DT = 1 / 60,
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
}, 20000);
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
}, 20000);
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
it('the whole floor burns but its eddies: no place is safe to stand still in, near or far, and who rides only one is stabbed out of it', () => {
  for (const r of [0, 60, 108, 162, 260])
    for (let n = 0; n < 6; n++) {
      const { s, H } = until(1, s => s.act === 'whirl' && !!s.pool);
      let met = 0,
        last = -9,
        t = 0;
      const p = him({
        x: s.pool!.x + Math.sin(n * 1.05) * r,
        z: s.pool!.z + Math.cos(n * 1.05) * r,
        blow: () => {
          if (t - last > 1) {
            met++;
            last = t;
          }
          return false;
        },
      });
      for (; t < 20; t += DT) s.step(DT, p, H);
      expect(met, `${r} ${n}`).toBeGreaterThan(7);
    }
  const { s, H } = until(1, s => s.act === 'whirl' && !!s.pool),
    p = him();
  let stabbed = 0;
  p.blow = () => {
    stabbed++;
    return true;
  };
  for (let i = 0; i < 60 * 9; i++) {
    [p.x, p.z] = s.pool!.at(0, s.beats);
    s.step(DT, p, H);
  }
  expect(stabbed).toBeGreaterThan(0);
});
it('her leg comes down only when he can still get away to another eddy', () => {
  for (let first = 0; first < 8; first++) {
    const { s, H } = until(1, s => s.act === 'whirl' && !!s.pool),
      g = s.pool!,
      p = him();
    let on = first,
      seen = 0;
    for (let i = 0; i < 60 * 30; i++) {
      s.hp = s.full * (1 - i / 1900);
      [p.x, p.z] = g.at(on, s.beats);
      const was = g.aims.length;
      s.step(DT, p, H);
      if (!was && g.aims.length) {
        seen++;
        // From the time he has seen it until it falls: somewhere another one passes that is not struck as well.
        const a = g.aims[0];
        let way = -1;
        for (let b = s.beats + 0.5; b < a.b && way < 0; b += 0.05)
          way = g.eddies.findIndex((_, j) => {
            if (g.aims.some(q => q.i === j) || g.wide(j, b + 1) < 15) return false;
            const [X, Z] = g.at(a.i, b),
              [U, V] = g.at(j, b);
            return Math.hypot(U - X, V - Z) - g.wide(a.i, b) - g.wide(j, b) < 30;
          });
        expect(way, `from ${first}, beat ${s.beats}`).toBeGreaterThan(-1);
        on = way;
      }
    }
    expect(seen).toBeGreaterThan(5);
  }
});
it('the whirlpool swirls open where he stands and hurts nobody before it burns; who has seen it waits less', () => {
  const lasted = [false, true].map(known => {
    const { s, H } = until(1, s => s.act === 'root'),
      p = him({ x: s.x + 70, z: s.z + 60 }),
      hp = s.hp,
      said: string[] = [];
    s.known = known;
    let hits = 0,
      t = 0;
    p.blow = () => {
      hits++;
      return true;
    };
    for (; s.dawns && t < 12; t += DT) {
      if (s.act === 'root') s.hurt(1);
      s.step(DT, p, H);
      said.push(...s.events.map(e => e.kind));
      s.events.length = 0;
      if (s.act === 'root') expect(s.hp).toBe(hp);
    }
    expect(hits).toBe(0);
    expect(said).toContain('spiderTears');
    expect(s.known).toBe(true);
    // He never moved, and stands in one of them while it is still dark.
    expect(s.pool!.eddies.some(e => e.off)).toBe(true);
    return t;
  });
  expect(lasted[0]).toBeLessThan(7);
  expect(lasted[1]).toBeLessThan(lasted[0] - 2);
});
it('each layer of the whirlpool waits until she has bled for it, and comes in the end without that', () => {
  const { s, H } = until(1, s => s.act === 'whirl' && !!s.pool),
    p = him();
  for (let i = 0; i < 60 * 8; i++) s.step(DT, p, H);
  expect(s.pool!.layer).toBe(0);
  s.hp = s.full * 0.7;
  for (let i = 0; i < 60 * 2; i++) s.step(DT, p, H);
  expect(s.pool!.layer).toBe(1);
  for (let i = 0; i < 60 * 30; i++) s.step(DT, p, H);
  expect(s.pool!.layer).toBe(3);
});
it('the first change draws all it has been into it, the second breaks its iron twice before it is free', () => {
  for (const phase of [0, 1]) {
    const { s, H } = until(phase, s => s.round > 0 && s.solid);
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
/** One whole dance, and how often a strand met him. */
function dance(skill: Skill, seed: number, up = 0) {
  const w = new Swarm('normal', seed, LAIR + 2);
  let met = 0;
  w.blind = true;
  w.cheats = {
    ...w.cheats,
    immune: true,
    struck: (why: string) => {
      if (why === 'A strand it plays') met++;
    },
  } as typeof w.cheats;
  for (let i = 0; i < seed * 9 || !w.spider!.solid; i++) w.step(DT, {}, 192);
  w.spider!.climb();
  let n = 0;
  while (w.spider!.act === 'play' && n++ < 2400) {
    w.step(DT, { ...fighter(w, skill), ...(up ? { jump: n % up < 3 } : {}) }, 192);
  }
  return { met, w };
}
// Three hits are a death.
it('its dance can be danced by someone slow on foot, and not by standing, jumping or mashing dash', () => {
  for (const seed of [1, 2, 3]) {
    expect(dance('human', seed).met, 'human').toBeLessThan(2);
    for (const s of ['still', 'masher', 'circle'] as const) expect(dance(s, seed).met, s).toBeGreaterThan(2);
    expect(dance('still', seed, 60).met, 'jumping').toBeGreaterThan(5);
  }
});
it('its young come over the strands later in its dance: who shoots while he dances is left alone by them, who only dances is bitten', () => {
  const bites = (shoots: boolean) => {
    const w = new Swarm('normal', 1, LAIR + 2);
    let met = 0,
      first = 99;
    w.blind = true;
    w.cheats = {
      ...w.cheats,
      immune: true,
      struck: (why: string) => {
        if (why === 'Its young') met++;
      },
    } as typeof w.cheats;
    for (let i = 0; !w.spider!.solid; i++) w.step(DT, {}, 192);
    w.spider!.climb();
    for (let n = 0; w.spider!.act === 'play' && n < 2400; n++) {
      const k = fighter(w, 'human');
      w.step(DT, shoots ? k : { ...k, strike: false }, 192);
      if (w.spider!.young.length) first = Math.min(first, w.spider!.beats);
      expect(w.spider!.young.length).toBeLessThan(CRAWL.most + 1);
    }
    return [met, first];
  };
  const [met, first] = bites(true);
  expect(met).toBe(0);
  expect(first).toBeGreaterThan(6);
  expect(bites(false)[0]).toBeGreaterThan(2);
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
it('between two notes of its dance a still strand is never further than the next one', () => {
  const safe = (way: number, n: number[]) => [0, 1, 2].filter(k => !n.includes(k));
  for (const [, way, n] of SCORE) expect(safe(way, n).length).toBeGreaterThan(0);
  expect(DANCE.half).toBeLessThan(DANCE.wide / 2);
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
  for (let t = 0; w.spider!.act === 'come' && t < 9 + SLOW.lasts; t += DT) {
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
it('dies into a few whole, heavy pieces that lie on the floor, go cold and are gone when its death always ended', () => {
  const w = new Swarm('normal', 1, LAIR + 2);
  w.blind = true;
  while (!w.spider!.solid) w.step(DT, {}, 192);
  w.spider!.hurt(9999);
  while (!w.ending) w.step(DT, {}, 192);
  const s = w.spider!;
  expect(w.body.fallen(s, 1)).toBe(null);
  const first = w.body.fallen(s, FALL.gives)!,
    before = w.body.bones(s).filter(b => b.seed !== 30);
  expect(first.length).toBe(before.length);
  /* it begins exactly as it stood */
  const at = (b: { model: Float32Array }) => [...b.model.slice(12, 15)].map(v => v.toFixed(1)).join();
  expect(first.map(at).sort()).toEqual(before.map(at).sort());
  const lies = w.body.fallen(s, 2.5)!;
  for (const b of lies.filter(b => /upper|lower|blade|ring/.test(b.mesh))) expect(b.model[13]).toBeLessThan(16);
  for (const b of lies) expect(b.model[13]).toBeGreaterThan(-6);
  expect(lies.some(b => b.hot)).toBe(false);
  expect(Fall.cold(2.5)).toBe(1);
  for (let e = 1.3; e < 3.5; e += DT)
    for (const b of w.body.fallen(s, e)!) expect([...b.model].every(Number.isFinite)).toBe(true);
  while (w.ending < FALL.gone + 0.1) w.step(DT, {}, 192);
  expect(w.body.form).toBeLessThan(0.02);
});

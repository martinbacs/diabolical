// The climb, as rules only: no drawing, no clock, no randomness. x is the distance along the giant's arm (s in space.ts).
// Layer upon layer: one kind of creature, then the blood gap with nobody there, then a stretch that is only creatures, and when all is quiet the hand, once.
// Then it ploughs its own flesh open to catch him, in two turns, and when that fails it tips its arm: from there on he climbs (ascent/).
// IN STORE: until 2027-01-02 it raised its arm under him instead, and he fought six waves on it before the hand chased him. All of that is still here and still tested, behind `raised`. See DESIGN.md, "In store: the raised arm".
import { missed } from '../clear';
import { LEVELS, clamp, ease, harm, touches, type Level, type Target } from '../combat';
import type { Spawn } from '../zone/level';
import { hatch, live, type Yard } from '../enemies/Brood';
import { flap, isBat, thrown, type Bat } from './vermin/Flock';
import { CLAW, CLAWS, HANGS, WOUNDS } from './shape';
import type { Pose } from './space';
export const START = 60,
  /** Where the arm throws him off. */
  TOP = 3300;
/** The second is before the blood gap, so that nobody gets past it by dying. The last is right before the hand that chases. What comes after these are the resting points of the climb (ascent/). */
export const CHECKPOINTS = [START, 640, 1345, 1905],
  /** The same while the arm was raised under him. */
  RAISED = [START, 640, 1345, 1735];
/** The very edge still holds him. */
export const floorAt = (s: number) => (WOUNDS.some(([a, b]) => s > a + 4 && s < b - 4) ? -Infinity : 0);
/** The great look back: when it begins, when the eyes open, when it roars, when he is back in play. */
export const REVEAL = { at: 590, eyes: [3, 3.4, 3.8], roar: 4.6, hold: 6.3, end: 8.4 };
/** The hand that comes for him on the arm is this much of the one at the head: small enough to see what else is there. */
export const HAND = 0.62;
/** It spreads its fingers when it strikes, so that there is a place between them: from the middle, and half as wide as one is. */
const FINGERTIPS = CLAWS.map(f => f * HAND),
  WIDE = CLAW * HAND;
export { FINGERTIPS, WIDE };
/** So far behind the line he runs on the hand is held that its fingers, which slant, cross that line at the height of his body. Nearer, and the further a finger is from the middle of the picture, the further beside its drawing it hurts. */
export const BACK = 80 * HAND;
/** Where the arm is open its heart burns, and with every beat the fire stands up out of the wound, over the road. a, b: from where to where; at: when it goes out, in every round of `every` seconds; burn: how long it has stood by then. In the first four the beat runs away from him along the arm: each goes out just as he gets there if he runs on at once, and each burns a little longer, so that he has less and less time. Nobody has to wait there but those who hesitate, and from the second on whoever does is spat at (SPIT). */
export const FIRES: {
    a: number;
    b: number;
    every: number;
    at: number;
    burn: number;
    spits: number[];
    shy?: boolean;
  }[] = [
    { a: 672, b: 746, every: 2.5, at: 0, burn: 0.8, spits: [] },
    { a: 812, b: 886, every: 2.5, at: 1.3, burn: 0.9, spits: [] },
    { a: 944, b: 1018, every: 2.5, at: 2.55, burn: 1.05, spits: [915] },
    { a: 1068, b: 1142, every: 2.5, at: 3.72, burn: 1.15, spits: [1043] },
    {
      a: 2472,
      b: 2516,
      every: 2.6,
      at: 0.4,
      burn: 0.6,
      spits: [],
      /* stays down while the hand is behind him: he can't wait for it */ shy: true,
    },
    { a: 2882, b: 2926, every: 2.6, at: 1.5, burn: 0.6, spits: [] },
  ],
  /** high: how high it stands. swell: so long before, it climbs up to the brim and glows. */
  FIRE = { high: 62, swell: 0.9 },
  /** A fire that stands up throws a coal onto the strip before it, always the same way: fly: seconds in the air, high: how far above a straight line it goes, r: its size. */
  SPIT = { fly: 0.85, g: 620, r: 7 };
/** Who lives in the first four fires: the next time each stands up before him, no further than `near`, it throws them out, at most `most` at once. calm: seconds after the look back in which none come. gone: here they let go of him, for what comes next comes when all is quiet. */
export const FLIGHTS: Bat[][] = [
    ['swift', 'lavabat', 'swift'],
    ['swift', 'lavabat', 'swift'],
    ['swift', 'lavabat', 'swift', 'swift'],
    ['swift', 'lavabat', 'swift', 'swift'],
  ],
  FLIGHT = { near: 290, most: 6, calm: 1.2, gone: 1185 };
/** The first blow comes in the open, when the last creature has been dead for `quiet` seconds and he has got as far as `from`; nobody gets past `to` before it. The others come among the creatures of a wave, `after` seconds into it. */
export const SWAT = { from: 1215, to: 1395, quiet: 1.3, warn: 1.8, lock: 0.85, down: 0.55, waves: [4, 5], after: 2.2 };
/** Half way through the fight on the raised arm it gives up on fingers and wipes him away like crumbs: the hand lies down flat on the road ahead and sweeps back over it, and nothing else happens then. No way round and none through: he has to hang over it, in the ring that has been there since he came. low: what it leaves free. */
export const WIPE = { ahead: 270, warn: 1.9, speed: 250, wide: 2 * (FINGERTIPS[3] + WIDE), low: 42, gone: 560 };
/** x: the edge that comes at him. */
export interface Wipe {
  x: number;
  t: number;
  warn: number;
  hit: boolean;
  landed: boolean;
}
/** How high the wiping hand is over the road: it comes down in the first half of its warning, and lifts off when it is past. */
export const wiped = (w: Wipe) => 520 * (1 - ease(w.t / (w.warn * 0.55))) + 700 * ease((HANGS[0] - 300 - w.x) / 320);
/** The hook claw is out of the game since 2027-01-02 (the user's choice), for now. Without it nobody can hang over the wiping hand, so that hand stays away from the raised arm. */
export const HOOK = false;
export const ARENA = {
  x: 1515,
  half: 178,
  from: 1420,
  turn: 9,
  /** Seconds of the turn in which nothing attacks: he looks, and when the picture is back (5.3) he gets to stand still a moment. */
  still: 6.8,
};
/** The hand that chases comes in turns: it wakes when he is past `from` and lets go when he is past `to`. Between them there is time to stand and shoot. */
export const RAKE = {
  turns: [
    [2040, 2590],
    /* It lets go behind the last wound, and it is quiet for a moment before the arm tips. */ [2815, 3286],
  ],
  raised: [
    [2040, 2400],
    [2815, 1e9],
  ],
  /** The second is the raised arm's, in store. */
  behind: [265, 330],
  /** Faster than he runs: he has to spend his breath, and where. Further behind than `near` it catches up, within `close` it takes a little longer over every pull, so that the last steps are the longest. */
  speed: 120,
  near: 80,
  close: 46,
  /** On the raised arm, in store, it is slower than he runs. */
  stored: 94,
  reach: FINGERTIPS[3] + WIDE,
  /** seconds it takes to lift off */
  off: 1.2,
};
const at = (kind: Spawn['kind'], x: number, more: Partial<Spawn> = {}): Spawn => ({ kind, x, ...more }),
  A = ARENA.x;
/** Each kind is met alone first. Nobody stands between the fires at the start; one sings over the last of them. While the hand chases there are few, and all of them ahead. */
const FIRST: Spawn[] = [
  at('tick', 235),
  at('tick', 390),
  at('tick', 430),
  at('cantor', 520, { y: 170 }),
  at('cantor', 1080, { y: 165 }),
  at('tick', 1250),
  at('tick', 1275),
  at('blister', 1290, { y: 135 }),
  at('tick', 1330),
  at('tick', 1365),
  at('tick', 1395),
];
/** From the claw to where the arm tips. He has air after the claw, then one new kind at a time. */
const LEVEL: Spawn[] = [
  ...FIRST,
  at('tick', 1735),
  at('sty', 1770),
  at('tick', 1800),
  at('molar', 1880),
  at('cantor', 1900, { y: 170 }),
  /* The hand is behind him now, and all of them come at him. */ at('tick', 2275),
  at('swift', 2345, { y: 140 }),
  at('swift', 2385, { y: 155 }),
  at('tick', 2405),
  at('cantor', 2430, { y: 170 }),
  at('tick', 2425),
  at('swift', 2500, { y: 140 }),
  at('tick', 2590),
  at('swift', 2600, { y: 150 }),
  at('tick', 2625),
  at('lash', 2745),
  at('glutton', 2790),
  at('blister', 2790, { y: 135 }),
  /* nobody on foot here: whoever he has to jump over makes him land in the last wound */ at('swift', 3010, { y: 140 }),
  at('tick', 3025),
  at('blister', 3070, { y: 140 }),
  at('swift', 3120, { y: 150 }),
  at('tick', 3150),
  at('swift', 3180, { y: 140 }),
  at('swift', 3260, { y: 150 }),
];
const SPAWNS: Spawn[] = [
  ...FIRST,
  at('tick', 1835),
  at('tick', 1865),
  at('tick', 1895),
  at('cantor', 1900, { y: 170 }),
  at('tick', 2300),
  at('cantor', 2390, { y: 170 }),
  at('glutton', 2735),
  at('sty', 2770),
  at('tick', 2800),
  at('blister', 2790, { y: 135 }),
  /* nobody on foot here: whoever he has to jump over makes him land in the last wound */ at('blister', 3070, {
    y: 140,
  }),
];
export const WAVES: Spawn[][] = [
  [at('sty', A + 90), at('tick', A - 170), at('tick', A - 130), at('tick', A + 150)],
  [at('molar', A - 330), at('molar', A + 330), at('tick', A + 140)],
  [at('lash', A + 300), at('tick', A - 165), at('tick', A - 120), at('tick', A + 120)],
  /* The rope alone until he has the beat of it, then one in the air, then the other. */ [
    at('twin', A),
    at('cantor', A + 150, { y: 190, late: 11 }),
    at('cantor', A - 150, { y: 170, late: 18 }),
  ],
  [at('glutton', A + 165), at('tick', A - 165), at('tick', A - 120), at('tick', A + 90), at('tick', A + 125)],
  [
    at('sty', A - 110),
    at('molar', A + 330),
    at('blister', A, { y: 190 }),
    at('tick', A + 120),
    at('tick', A + 160),
    at('tick', A - 165),
  ],
];
/** In the arena everyone who walks or flies comes in from outside the picture, and the blister sinks into it from above: never out of the air beside him. */
const EDGE = 245,
  ROOTED: Spawn['kind'][] = ['sty', 'molar', 'lash', 'twin'];
const outside = (s: Spawn): Spawn => {
  if (s.kind === 'blister') return { ...s, y: 300 };
  const d = s.x - A,
    far = Math.abs(d);
  return ROOTED.includes(s.kind) || far > EDGE
    ? s
    : { ...s, x: A + (d < 0 ? -1 : 1) * (EDGE + Math.max(0, far - 90) * 0.6) };
};
/** Half of the fight on the raised arm is won when this wave comes. */
export const HALF = 3;
/** A wave comes when only so many of the last are left: at first one by one, the last two overlap. */
const LEFT = [0, 0, 0, 0, 0, 1];
/** How the arm is held along the way: from its rest, through straight up, to a steep slope at the shoulder. */
const REST: Pose = { fore: 0, elbow: 0.82 },
  STEEP: Pose = { fore: 1.5, elbow: -0.5 },
  BENDS: [number, Pose][] = [
    [1700, STEEP],
    [2150, { fore: 1.2, elbow: -0.75 }],
    [2650, { fore: 0.8, elbow: 0.1 }],
    [3150, { fore: 0.45, elbow: 0.55 }],
  ];
const mix = (a: Pose, b: Pose, k: number): Pose => ({
  fore: a.fore + (b.fore - a.fore) * k,
  elbow: a.elbow + (b.elbow - a.elbow) * k,
});
/** How high the hand is u seconds after the blow (before it, under 0). It comes down over him and follows him, stops low enough to show between which fingers he stands, rears straight up from there, and strikes the same places. */
export function reach(t: number, warn: number): number {
  const u = t - warn;
  if (u >= 0) return u < SWAT.down ? 0 : 900 * ease((u - SWAT.down) / 0.8);
  return (
    640 * (1 - ease(t / (warn - SWAT.lock))) +
    98 +
    112 * ease((u + 0.5) / 0.3) -
    210 * clamp((u + 0.1) / 0.1, 0, 1) ** 2
  );
}
export interface Slap {
  x: number;
  t: number;
  warn: number;
  hit: boolean;
  side: number;
}
const turnOf = (f: (typeof FIRES)[number], tide: number) => (((tide - f.at) % f.every) + f.every) % f.every;
/** How high a fire stands: -1 only embers far down, up to -.35 while it climbs, 1 over the road. It hurts as soon as it is over 0. */
export const blazeAt = (f: (typeof FIRES)[number], tide: number) => {
  const u = turnOf(f, tide),
    k = u - (f.every - f.burn);
  return u < 0.22
    ? 1 - (2 * u) / 0.22
    : k < -FIRE.swell
      ? -1
      : k < 0
        ? -1 + 0.65 * (1 + k / FIRE.swell)
        : Math.min(1, -0.35 + (1.35 * k) / 0.14);
};
export class Climb {
  /** Seconds into the great look back, -1 before it. */
  reveal = -1;
  slap: Slap | null = null;
  wipe: Wipe | null = null;
  /** Blows struck in the open: one is all. */
  slaps = 0;
  private still = 0;
  private struck = false;
  private waved = 0;
  private swept = false;
  /** Seconds into the wave. */
  private into = 0;
  /** Those of the wave who are still to come. */
  private later: Spawn[] = [];
  /** Seconds since the arm began to rise, -1 before. */
  turn = -1;
  wave = -1;
  private pause = 0;
  /** The front finger of the hand that ploughs after him, or null. */
  rake: number | null = null;
  raked = 0;
  /** Whether he has the hook claw. */
  claw = HOOK;
  /** Seconds the fires have run. */
  tide = 0;
  /** The fires that have yet to throw theirs out. */
  private flights: Bat[][];
  /** How many slow ones have come: each has a place of its own beside him. */
  private places = 0;
  /** Seconds he has been back in play after the look back. */
  private back = 0;
  /** The wave the fight on the raised arm starts with: who dies in its second half begins there. */
  since = 0;
  /** Where the hand let go, and how long ago. */
  off: { x: number; t: number } | null = null;
  private turnNo = 0;
  private rasp = 0;
  done = false;
  pose: Pose = REST;
  private coming: Spawn[];
  constructor(
    readonly level: Level,
    readonly checkpoint = 0,
    /** The stretch in store: it raises its arm under him. */
    readonly raised = false,
  ) {
    const x = (raised ? RAISED : CHECKPOINTS)[checkpoint];
    this.coming = (raised ? SPAWNS : LEVEL).filter(s => s.x > x + 60);
    /* the stretch in store is as it was */ this.flights = raised ? [] : FLIGHTS.map(f => [...f]);
    if (checkpoint > 0) this.reveal = REVEAL.end;
    if (checkpoint > 1) this.slaps = 1;
    if (checkpoint > 2) {
      this.wave = WAVES.length;
      if (raised) this.turn = ARENA.turn;
    }
    this.pose = this.held(x);
  }
  /** A new try at the raised arm, after one that got as far as `past`. He has seen it rise, so it has risen; the fight goes on from its first half or its second. */
  again(past: Climb) {
    this.since = past.wave >= HALF ? HALF : past.turn >= 0 ? 1 : 0;
    this.swept = past.swept && !past.wipe;
    if (past.turn >= 0) this.turn = ARENA.turn;
    this.pose = this.held(CHECKPOINTS[2]);
  }
  /** Which part he is in. */
  get part(): 'offering' | 'reveal' | 'swat' | 'turning' | 'scraping' {
    return this.reveal < 0
      ? 'offering'
      : this.reveal < REVEAL.end
        ? 'reveal'
        : this.locked
          ? 'turning'
          : this.wave >= WAVES.length
            ? 'scraping'
            : 'swat';
  }
  get locked() {
    return this.wave >= 0 && this.wave < WAVES.length;
  }
  get bounds(): [number, number] {
    return this.locked
      ? [ARENA.x - ARENA.half, ARENA.x + ARENA.half]
      : [
          START - 40,
          this.reveal < 0
            ? 600
            : this.reveal < REVEAL.end
              ? 650
              : this.slaps < 1
                ? SWAT.to
                : this.slap && this.wave < 0
                  ? /* room to get away to both sides */ SWAT.to + 85
                  : this.wave < 0
                    ? ARENA.x + ARENA.half
                    : this.raised
                      ? 1e9
                      : TOP + 60,
        ];
  }
  /** How high a fire stands now: blazeAt, but the shy one only glows while the hand chases him. */
  blaze(f: (typeof FIRES)[number]) {
    return f.shy && this.rake !== null ? -1 : blazeAt(f, this.tide);
  }
  private held(x: number): Pose {
    if (this.turn < 0) return REST;
    if (this.turn < ARENA.turn) return mix(REST, STEEP, ease(this.turn / ARENA.turn));
    const i = BENDS.findIndex(b => b[0] > x);
    return i === 0
      ? STEEP
      : i < 0
        ? BENDS[BENDS.length - 1][1]
        : mix(BENDS[i - 1][1], BENDS[i][1], ease((x - BENDS[i - 1][0]) / (BENDS[i][0] - BENDS[i - 1][0])));
  }
  step(dt: number, h: Target, y: Yard, alive: boolean) {
    const say = (kind: string, x = h.x, b = 0) => y.events.push({ kind, x, y: b }),
      L = LEVELS[this.level],
      was = this.reveal,
      solid = (x: number) => {
        for (let i = 0; i < 40 && floorAt(x) !== 0; i++) x += x < h.x ? -5 : 5;
        return x;
      },
      spawn = (s: Spawn) => {
        if (s.kind === 'twin') {
          const a = hatch(y.next(), { ...s, x: solid(s.x - 290) }, h.x),
            b = hatch(y.next(), { ...s, x: solid(s.x + 290) }, h.x);
          a.n = b.id;
          b.n = a.id;
          y.foes.push(a, b);
        } else y.foes.push(hatch(y.next(), s, h.x));
      };
    y.pull = 0;
    this.tide += dt;
    if (this.reveal >= REVEAL.end) this.back += dt;
    // The fires beat all the time, whether he looks or not.
    for (const [i, f] of FIRES.entries()) {
      const x = (f.a + f.b) / 2;
      if (Math.abs(x - h.x) > 420 || (this.reveal >= 0 && this.reveal < REVEAL.end)) continue;
      if (f.shy && this.rake !== null) continue;
      const up = f.every - f.burn,
        u = turnOf(f, this.tide),
        passed = (v: number) => u >= v && u - dt < v;
      if (passed(up - FIRE.swell)) say('wellSwell', x);
      if (passed(up)) {
        say('vent', x);
        if (
          i < this.flights.length &&
          this.flights[i].length &&
          alive &&
          this.back > FLIGHT.calm &&
          x - h.x < FLIGHT.near &&
          f.b > h.x
        ) {
          /* Those of a fire he was past too quickly come out here. */
          const brood = this.flights
            .slice(0, i + 1)
            .reverse()
            .flat()
            .slice(0, FLIGHT.most);
          brood.forEach((kind, n) => {
            const q = thrown(hatch(y.next(), { kind, x: x + 9 * ((n % 3) - 1) }, h.x), n);
            if (kind === 'lavabat') q.n = this.places++ % 4;
            y.foes.push(q);
          });
          for (let n = 0; n <= i; n++) this.flights[n] = [];
        }
        /* never from outside the picture */ if (Math.abs(x - h.x) < 150)
          for (const to of f.spits)
            y.bolts.push({
              x,
              y: 20,
              vx: (to - x) / SPIT.fly,
              vy: (SPIT.g * SPIT.fly) / 2 - 12 / SPIT.fly,
              g: SPIT.g,
              r: SPIT.r,
              hp: 2,
              what: 'Coal from the wound',
            });
      }
      if (alive && h.x > f.a + 6 && h.x < f.b - 6 && h.y > -70 && h.y < FIRE.high * this.blaze(f))
        h.blow(h.x, 'Fire from the wound');
    }
    // It has been there all the time. While he finds out, nothing else happens.
    if (this.reveal < 0 && h.x > REVEAL.at && alive && !y.foes.length && !this.coming.some(s => s.x < REVEAL.at)) {
      this.reveal = 0;
      say('giantWake');
      y.bolts = [];
    } else if (this.reveal >= 0 && this.reveal < REVEAL.end) {
      this.reveal += dt;
      const passed = (t: number) => was < t && this.reveal >= t;
      if (passed(1.2)) y.foes = [];
      for (const t of REVEAL.eyes) if (passed(t)) say('eyeOpen');
      if (passed(REVEAL.roar)) say('giantRoar');
    }
    const calm = this.reveal >= 0 && this.reveal < REVEAL.end;
    if (!calm)
      this.coming = this.coming.filter(s => {
        if (
          s.behind
            ? h.x < 330
            : s.x > h.x + 300 ||
              (s.x > (this.raised ? 1700 : SWAT.to) && this.wave < WAVES.length) ||
              (this.reveal < 0 && s.x > REVEAL.at)
        )
          return true;
        spawn(s.behind ? { ...s, x: h.x - 190 } : s);
        return false;
      });
    // Four fingers, one of them above him. Beside it he is safe. The first time it comes when nothing else is there, and he thinks it is over.
    const strike = (n: number) => {
      this.slap = { x: h.x, t: 0, warn: SWAT.warn * L.warn, hit: false, side: n % 2 ? 1 : -1 };
      say('handRise');
    };
    if (!this.slap && this.slaps < 1 && alive && this.reveal >= REVEAL.end && h.x > WOUNDS[3][1]) {
      this.still = y.foes.length || this.coming.some(s => s.x < SWAT.to) ? 0 : this.still + dt;
      if (this.still > SWAT.quiet && h.x > SWAT.from) {
        this.slaps++;
        strike(1);
      }
    }
    if (this.locked && this.pause < -50) {
      this.into += dt;
      if (!y.foes.length && this.later.length) this.into = Math.max(this.into, this.later[0].late! - 1);
      while (this.later.length && this.into >= this.later[0].late!) spawn(this.later.shift()!);
      if (
        !this.slap &&
        alive &&
        this.into > SWAT.after &&
        y.foes.length &&
        SWAT.waves.includes(this.wave) &&
        this.waved < this.wave
      ) {
        this.waved = this.wave;
        strike(this.wave);
      }
    }
    const s = this.slap;
    if (s) {
      s.t += dt;
      const u = s.t - s.warn;
      if (u < -SWAT.lock) s.x = h.x - s.side * FINGERTIPS[2];
      if (u >= 0 && !s.hit) {
        s.hit = true;
        this.struck = false;
        say('handSlap', h.x);
        say('rubble', h.x);
        for (const f of FINGERTIPS) say('dust', s.x + f);
        for (const f of y.foes)
          if (!f.gone && FINGERTIPS.some(q => Math.abs(f.x - s.x - q) < WIDE + 6) && f.y < 60) {
            f.gone = f.slain = true;
            say('enemyDie', f.x, f.y + 12);
          }
      }
      if (u >= 0 && u < 0.12) {
        for (const f of FINGERTIPS)
          if (Math.abs(h.x - s.x - f) < WIDE + 4 && h.blow(s.x + f, 'Slapping hand')) this.struck = true;
      }
      if (u >= 0.12 && u - dt < 0.12 && h.y < 60) {
        const q = missed(
          FINGERTIPS.map(f => s.x + f),
          WIDE + 4,
          x => x - h.x,
        );
        if (q !== null && !this.struck) y.events.push({ kind: 'close', x: h.x + q, y: 0 });
      }
      if (u > SWAT.down + 0.75) this.slap = null;
    }
    const p = this.wipe;
    if (p) {
      p.t += dt;
      if (!p.landed && p.t > p.warn * 0.55) {
        p.landed = true;
        say('handSlap', p.x);
        say('dust', p.x);
      }
      if (p.t > p.warn) {
        if (p.t - dt <= p.warn) say('handScrape', p.x);
        p.x -= WIPE.speed * dt;
      }
      const over = (x: number) => x > p.x && x < p.x + WIPE.wide;
      if (p.landed && !p.hit && over(h.x) && h.y < WIPE.low && p.x > HANGS[0] - 420 && h.blow(p.x, 'Wiping hand'))
        p.hit = true;
      for (const f of y.foes)
        if (p.landed && !f.gone && over(f.x) && f.y < WIPE.low) {
          f.gone = f.slain = true;
          say('enemyDie', f.x, f.y + 12);
        }
      if (p.x < HANGS[0] - WIPE.gone) this.wipe = null;
    }
    // The arm rises under him. He fights on, level; the world goes over.
    if (this.wave < 0 && !this.raised) {
      if (this.slaps > 0 && !this.slap) this.wave = WAVES.length;
    } else if (this.wave < 0 && alive && this.slaps > 0 && !this.slap && h.x > ARENA.from) {
      this.wave = this.since;
      this.pause = 0.5;
      say('warn');
    }
    if (this.locked) {
      if (this.wave > 0 && this.turn < 0) {
        this.turn = 0;
        say('worldTurn');
        say('giantGroan');
      }
      if (
        !this.later.length &&
        y.foes.length <= (this.pause > -50 ? LEFT[this.wave] : (LEFT[this.wave + 1] ?? 0)) &&
        !(this.turn >= 0 && this.turn < ARENA.still) &&
        !this.wipe &&
        (this.pause -= dt) <= 0
      ) {
        const w = WAVES[this.wave];
        if (this.pause > -50 && this.wave === HALF && !this.swept && this.claw) {
          this.swept = true;
          this.pause = 0.6;
          this.wipe = { x: HANGS[0] + WIPE.ahead, t: 0, warn: WIPE.warn * L.warn, hit: false, landed: false };
          say('handRise');
        } else if (this.pause > -50) {
          w.filter(s => !s.late).forEach(s => spawn(outside(s)));
          this.later = w.filter(s => s.late).map(outside);
          this.pause = -100;
          this.into = 0;
        } else {
          this.wave++;
          this.pause = 0.3;
          if (!this.locked) say('clear');
        }
      }
    }
    if (this.turn >= 0 && this.turn < ARENA.turn) {
      const b = this.turn;
      this.turn += dt * (this.locked ? 1 : 1.6);
      if (b < 5 && this.turn >= 5) say('rubble');
    }
    this.pose = this.held(h.x);
    // Now the hand. It is slower than he runs, and faster the further it is behind. It loses its hold, and comes again.
    if (this.off && (this.off.t += dt) > RAKE.off) this.off = null;
    const turn = (this.raised ? RAKE.raised : RAKE.turns)[this.turnNo];
    if (this.rake !== null && h.x > turn[1] && h.y < 1) {
      this.off = { x: this.rake, t: 0 };
      this.rake = null;
      this.turnNo++;
      say('giantGroan');
    } else if (this.rake === null && !this.off && alive && !this.locked && this.wave > 0 && turn && h.x > turn[0]) {
      this.rake = h.x - RAKE.behind[+this.raised];
      this.rasp = 0;
      say('giantRoar');
    }
    if (this.rake !== null && alive && !this.done) {
      const gap = h.x - this.rake,
        pace = this.raised
          ? (RAKE.stored + (this.level === 'normal' ? 0 : 4)) * (gap < 70 ? 0.86 : 1) + clamp((gap - 190) * 0.7, 0, 190)
          : (RAKE.speed + (this.level === 'normal' ? 0 : 4)) * (gap < RAKE.close ? 0.93 : 1) +
            clamp((gap - RAKE.near) * 1.5, 0, 190);
      this.rake += pace * dt;
      this.raked += pace * dt;
      if ((this.rasp -= dt) <= 0) {
        this.rasp = 1.5;
        say('handScrape');
      }
      if (h.x - this.rake < 9 && h.blow(this.rake, 'Hand that chases')) this.rake -= 170;
      for (const f of y.foes)
        if (!f.gone && !f.depth && f.x < this.rake + 4 && f.y < 150) {
          f.gone = f.slain = true;
          say('enemyDie', f.x, f.y + 12);
        }
    }
    // Nobody does anything to him before they are in the picture.
    if (this.locked)
      for (const f of y.foes)
        if (/sing|waddle/.test(f.mode) && Math.abs(f.x - A - (h.x - A) * 0.18) > (f.mode === 'sing' ? 145 : 185))
          f.t = 0;
    const parted = (h.x > FLIGHT.gone && h.x < CHECKPOINTS[3]) || (h.x > RAKE.turns[0][0] && this.rake === null);
    for (const f of [...y.foes])
      if (!f.gone) {
        if (isBat(f.kind)) flap(f, h, y, dt, parted);
        else live(f, h, y, dt);
      }
    y.foes = y.foes.filter(f => !f.gone && f.x > h.x - 700);
    for (const b of y.bolts) {
      b.vy -= (b.g ?? 0) * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.hp)
        for (const q of h.shots)
          if (!q.dead && Math.hypot(q.x - b.x, q.y - b.y) < b.r + 5) {
            q.dead = true;
            b.hp -= harm(h, q);
            if (b.hp <= 0) {
              b.dead = true;
              say('moonPop', b.x, b.y);
              break;
            }
            say('hit', q.x, q.y);
          }
      if (b.dead) continue;
      if (touches(h, b.x, b.y, b.r)) {
        b.dead = true;
        h.blow(b.x, b.what ?? 'Throat spit');
      } else if (b.y < 1 && floorAt(b.x) === 0) {
        b.dead = true;
        say('spark', b.x, 1);
      }
    }
    y.bolts = y.bolts.filter(b => !b.dead && Math.abs(b.x - h.x) < 420 && b.y > -50 && b.y < 320);
    if (h.x > TOP && alive && (this.raised || (this.rake === null && !this.off && h.y < 1 && !y.foes.length)))
      this.done = true;
  }
  /** Out of a wound: ahead of it when the hand is coming, so one mistake costs one hit. */
  out(x: number): number {
    const w = WOUNDS.find(([a, b]) => x > a - 30 && x < b + 30) ?? WOUNDS[0];
    if (this.rake !== null) {
      this.rake = Math.min(this.rake, w[1] - 190);
      return w[1] + 24;
    }
    return w[0] - 26;
  }
}

// The Watcher, who has been looking all along: the boss of the third zone, as rules only. No drawing, no clock, no randomness. Design: WATCHER.md.
// x and y as on the road. The cursor is his look; the Watcher has one too, and whatever either of them looks at is settled.
// Built like the other bosses: one idea for each phase, three patterns in the same order, a twist from the second time round, never more than two dangers at once,
// something to shoot at whenever he looks for it, and a pattern dodged without a scratch leaves it open.
import sheet from '../audio/tracks.json';
import { LEVELS, clamp, ease, harm, touches, type Event, type Level, type Target } from '../combat';
import { nuked } from '../weapons';
import { LOOK, WATCH } from './shape';
import type { Gaze, Thing } from './Room';
const { abs, cos, floor, hypot, max, min, PI } = Math,
  X = WATCH.x;
export const BEAT = 60 / sheet.tracks.gates.bpm,
  HALL = WATCH.half;
/** Seconds a look takes to settle something, how long the thing stays settled after, and how long it takes to forget itself. */
export const SETTLE = 0.12,
  HOLD = 1.35,
  FADE = 0.55;
/**
 * face: the face that is real strikes: the living one burns where he stood, the dead one sends ash from both walls. Nobody looked: it settles itself. both: neither gives way, and both strike.
 * nail: one of the rays round its head comes down where he stood. ash: a low wave from the wall farthest from him. fire: through both pupils, in stripes, or under them once he looks at one.
 * walk: its look leaves him and goes to the far wall. shut: it closes its eye.
 */
export type Attack = 'face' | 'nail' | 'ash' | 'fire' | 'walk' | 'shut';
/** Seconds of build-up at Normal. */
export const WARN: Record<Attack, number> = {
  face: 1.5,
  nail: 0.95,
  ash: 0.8,
  fire: 1.3,
  walk: 0.5,
  shut: 0.6,
};
/** The two faces: how far from the middle, how high, how big. Unwatched, they settle themselves so long before the blow, and this long before it nothing can be changed any more. */
export const FACE = { x: 104, y: 122, r: 30, late: 0.75, lock: 0.45 };
/** The living face burns where he stood and follows him, a little slower than he runs. */
export const STARE = {
  r: 17,
  speed: 88,
  lasts: 0.8,
  thin: 3,
  lock: 0.38,
};
/** Ash: how fast, how thick, how high. */
export const ASH = { speed: 165, r: 8, high: 15 };
/** The great eye, and its look on the floor: how wide, how fast it follows him, how fast it walks away. */
export const EYE = { y: 140, r: 32, wide: 40, speed: 70, walk: 84 };
/** A nail: half its width, how long it hurts, how long it sticks, and how long the floor it broke is gone. */
export const NAIL = { r: 15, hurts: 0.16, stays: 0.5, gone: 2.6 };
/** The floor when it looks back: so many pieces, each only there while one of the two looks at it. */
export const TILES = 6,
  TILE = (2 * HALL) / TILES;
/** The pupils, and the fire through them. Stripes that drift, until he looks at a pupil: then it comes through each, and lands under the two of them. deep: how much fire burns him. */
export const FIRE = { x: 82, y: 140, r: 28, apart: 92, drift: 24, deep: 0.45, high: 14, lump: 32 };
/** Seconds he has to look into it at the end, and how fast it slips away when he doesn't. */
export const LAST = {
  y: 134,
  wide: 40,
  long: 3,
  slip: 0.5,
};
export interface Cue {
  at: number;
  kind: Attack;
  /** beats it lasts */
  long?: number;
  both?: true;
}
export interface Bar {
  name: string;
  beats: number;
  cues: Cue[];
  /** The same pattern the next time it comes, with one thing changed. */
  twist: Cue[];
  /** beats of that */
  long?: number;
}
const cue = (at: number, kind: Attack, more: Partial<Cue> = {}): Cue => ({ at, kind, ...more });
/** Full health is for one rifle. The first phase has it twice, once for each face. */
export const PHASES: { name: string; hp: number; bars: Bar[] }[] = [
  // It is alive and dead until he looks.
  {
    name: 'Alive and Dead',
    hp: 165,
    bars: [
      {
        name: 'Which One',
        beats: 9,
        cues: [cue(4, 'face'), cue(8, 'face')],
        twist: [cue(3, 'face'), cue(6, 'face'), cue(9, 'face')],
        long: 10,
      },
      {
        name: 'Its Crown',
        beats: 8,
        cues: [cue(3, 'nail'), cue(5, 'nail'), cue(7, 'nail')],
        twist: [cue(3, 'nail'), cue(4, 'nail'), cue(6, 'nail'), cue(7, 'nail')],
      },
      {
        name: 'Neither Gives Way',
        beats: 7,
        cues: [cue(4, 'face', { both: true })],
        twist: [cue(4, 'face', { both: true }), cue(8, 'nail')],
        long: 9,
      },
    ],
  },
  // It looks back, and there is only as much floor as the two of them see.
  {
    name: 'It Looks Back',
    hp: 320,
    bars: [
      {
        name: 'Seen',
        beats: 9,
        cues: [cue(4, 'nail'), cue(8, 'nail')],
        twist: [cue(3, 'nail'), cue(6, 'nail'), cue(9, 'nail')],
        long: 10,
      },
      {
        name: 'Walk With Me',
        beats: 9,
        cues: [cue(3, 'walk', { long: 5 }), cue(6, 'ash')],
        twist: [cue(3, 'walk', { long: 5 }), cue(6, 'ash'), cue(9, 'walk', { long: 5 }), cue(12, 'ash')],
        long: 15,
      },
      {
        name: 'Shut',
        beats: 10,
        cues: [cue(3, 'shut', { long: 5 }), cue(5, 'ash')],
        twist: [cue(3, 'shut', { long: 7 }), cue(5, 'ash'), cue(8, 'ash')],
        long: 12,
      },
    ],
  },
  // One eye, two pupils: it can't decide any more which of them is looking.
  {
    name: 'Two Minds',
    hp: 420,
    bars: [
      {
        name: 'Two Fires',
        beats: 11,
        cues: [cue(4, 'fire', { long: 6 })],
        twist: [cue(4, 'fire', { long: 6 }), cue(6, 'ash')],
      },
      {
        name: 'All Its Crown',
        beats: 9,
        cues: [cue(3, 'nail'), cue(4, 'nail'), cue(5, 'nail'), cue(7, 'nail'), cue(8, 'nail')],
        twist: [cue(3, 'nail'), cue(4, 'nail'), cue(5, 'nail'), cue(6, 'ash'), cue(8, 'nail'), cue(9, 'nail')],
        long: 10,
      },
      {
        name: 'Everything It Saw',
        beats: 16,
        cues: [cue(4, 'face', { both: true }), cue(10, 'fire', { long: 5 })],
        twist: [cue(4, 'face', { both: true }), cue(10, 'fire', { long: 6 }), cue(12, 'ash')],
        long: 18,
      },
    ],
  },
  // Nothing attacks any more. He has to look.
  { name: 'Look', hp: 1, bars: [] },
];
/** When a whole pattern has gone by without touching him, it can't hold itself together: everything that burns goes out, all of it is real, and every shot does more. r: how much wider it is. */
export const SLUMP = { beats: { normal: 4, hard: 3.5, nightmare: 3 } as Record<Level, number>, harm: 3, r: 5 };
export const LIVING = 0,
  DEAD = 1;
export type Side = 0 | 1;
/** One attack on its way. t: seconds since it began; it strikes at warn. x: where. dir: which way. n: what has happened of it. */
export interface Act {
  kind: Attack;
  t: number;
  warn: number;
  x: number;
  dir: number;
  long: number;
  both: boolean;
  n: number;
  done: boolean;
  stare: number | null;
}
export interface Fight {
  t: number;
  level: Level;
  phase: number;
  /** Of the living and the dead face; later only the first counts. */
  hp: [number, number];
  full: number;
  won: boolean;
  events: Event[];
  attacks: Act[];
  ash: { x: number; d: number; dead?: boolean }[];
  /** Which face is real, if any, how long that keeps, and how long he has looked at each. */
  real: Side | null;
  keep: number;
  seen: [number, number];
  /** How solid each face is, for the drawing. */
  solid: [number, number];
  /** Where on the floor it looks. */
  look: number;
  /** 0 open, 1 shut */
  lid: number;
  floor: Thing[];
  /** Seconds each piece still lies broken. */
  broken: number[];
  /** The fire: where its stripes are, their way, 0 stripes or 1 it had to choose. */
  shift: number;
  way: number;
  told: number;
  /** How long he has looked into it. */
  into: number;
  /** How firmly he looks at something that matters. */
  held: number;
  pain: number;
  hits: number;
  /** Seconds left of the pause between two phases. */
  change: number;
  wait: number;
  bar: number;
  clock: number;
  cued: number;
  cues: Cue[];
  long: number;
  round: number;
  side: number;
  /** This pattern has not touched him. The zone clears it when he falls. */
  clean: boolean;
  /** Seconds that it still hangs there open. */
  open: number;
  over: boolean;
  rest: number;
  /** Seconds the picture has stood still. */
  late: number;
  /** How far the music is into its beat. */
  pulse: number | null;
  hold: number;
  /** Plays one bar for ever, for testing. */
  solo: number;
}
/** Seconds it takes to wake. */
export const WAKE = 4.2;
export const begin = (level: Level = 'normal', phase = 0, solo = -1): Fight => {
  const { hp } = PHASES[phase];
  return {
    t: 0,
    level,
    phase,
    hp: [hp, phase ? 0 : hp],
    full: hp,
    won: false,
    events: [],
    attacks: [],
    ash: [],
    real: null,
    keep: 0,
    seen: [0, 0],
    solid: [0, 0],
    look: X,
    lid: 0,
    floor: Array.from({ length: TILES }, () => ({ solid: 1, keep: HOLD })),
    broken: Array(TILES).fill(0),
    shift: 0,
    way: 1,
    told: 0,
    into: 0,
    held: 0,
    pain: 0,
    hits: 0,
    change: 0,
    wait: phase ? 1.4 : WAKE,
    bar: -1,
    clock: 0,
    cued: 0,
    cues: [],
    long: 0,
    round: 0,
    side: 1,
    clean: true,
    open: 0,
    over: false,
    rest: 0,
    late: 0,
    pulse: null,
    hold: 0,
    solo,
  };
};
type Rules = typeof LEVELS.normal;
const say = (f: Fight, kind: string, x: number, y = 0) => {
    f.events.push({ kind, x, y });
  },
  near = (h: Target, x: number, r: number) => abs(h.x - x) < r + 5,
  looks = (g: Gaze, x: number, y: number, r: number) => !!g && hypot(g[0] - x, g[1] - y) < LOOK + r;
/** How far it hangs open, 0 to 1. */
export const slumped = (f: Fight) =>
  f.open <= 0 ? 0 : min(ease((SLUMP.beats[f.level] * BEAT - f.open) / 0.25), ease(f.open / 0.35));
export const twisted = (f: Fight) => f.level === 'nightmare' || f.round > PHASES[f.phase].bars.length;
/** Where a face hangs. */
export const place = (i: number): [number, number] => [X + (i ? 1 : -1) * FACE.x, FACE.y];
/** Where the living face looks from, and the points of its look that are low enough to reach him. */
export const brow = (f: Fight): [number, number] => (f.phase ? [X - 156, 152] : [X - FACE.x, FACE.y + 2]);
export function glance(f: Fight, to: number): [number, number][] {
  const [x, y] = brow(f),
    out: [number, number][] = [];
  for (let v = 6; v < 110; v += 8) out.push([to + ((x - to) * v) / y, v]);
  return out;
}
export const pupil = (i: number): [number, number] => [X + (i ? 1 : -1) * FIRE.x, FIRE.y];
export const piece = (x: number) => clamp(floor((x - X + HALL) / TILE), 0, TILES - 1),
  middle = (i: number) => X + (i + 0.5) * TILE - HALL;
/** The floor under a point: -Infinity where nobody looks. */
export const floorAt = (f: Fight, x: number): number =>
  f.phase === 1 && abs(x - X) < HALL && f.floor[piece(x)].solid < 0.5 ? -Infinity : 0;
/** After a fall: the whole piece nearest to where it looks. It is made firm for him. */
export function firm(f: Fight) {
  let best = 0,
    d = 1e9;
  f.floor.forEach((_, i) => {
    const u = abs(middle(i) - f.look) + (f.broken[i] > 0 ? 1e4 : 0);
    if (u < d) {
      d = u;
      best = i;
    }
  });
  f.floor[best].solid = 1;
  f.floor[best].keep = HOLD + 0.4;
  return middle(best);
}
/** Fire on the floor at x, 0..1. Over FIRE.deep it burns. */
export const lumps = (x: number) =>
  max(0, 1 - (min(abs(x - X - FIRE.x), abs(x - X + FIRE.x)) / (FIRE.lump * 1.35)) ** 2);
export const fire = (f: Fight, x: number) =>
  cos((PI * (x - X - f.shift)) / FIRE.apart) ** 2 * (1 - f.told) + lumps(x) * f.told;
const RUN: Record<Attack, (f: Fight, a: Act, L: Rules, h: Target, dt: number) => void> = {
  face(f, a, _L, h, dt) {
    const u = a.t - a.warn;
    if (u < -STARE.lock) a.x = clamp(h.x, X - HALL + 14, X + HALL - 14);
    if (!a.both && f.phase === 0 && f.real === null && u > -FACE.late)
      settle(f, f.hp[f.side > 0 ? 1 : 0] > 0 ? (f.side > 0 ? 1 : 0) : f.side > 0 ? 0 : 1);
    if (u >= 0 && !a.n) {
      a.n = 1;
      const lives = a.both ? 2 : f.real;
      if (lives !== DEAD) {
        a.stare = a.x;
        say(f, 'gaze', a.x);
      }
      if (lives !== LIVING) {
        for (const d of [-1, 1]) f.ash.push({ x: X - d * (HALL + 14), d });
        say(f, 'slam', X);
      }
    }
    if (a.stare !== null) {
      a.stare += clamp(h.x - a.stare, -STARE.speed * dt, STARE.speed * dt);
      if ((h.y < 20 && near(h, a.stare, STARE.r)) || glance(f, a.stare).some(([x, y]) => touches(h, x, y, STARE.thin)))
        h.blow(a.stare, 'Its burning look');
    }
    a.done = u > (a.stare === null ? 0.4 : STARE.lasts);
  },
  nail(f, a, _L, h) {
    const u = a.t - a.warn;
    if (u >= 0 && !a.n) {
      a.n = 1;
      say(f, 'spear', a.x);
      if (f.phase === 1) {
        const i = piece(a.x);
        f.broken[i] = NAIL.gone;
        f.floor[i].solid = f.floor[i].keep = 0;
        say(f, 'smear', middle(i));
      }
    }
    if (u >= 0 && u < NAIL.hurts && near(h, a.x, NAIL.r) && h.y > -20) h.blow(a.x, 'Nail');
    a.done = u > NAIL.stays;
  },
  ash(f, a, _L, h) {
    if (a.t < a.warn) a.dir = h.x > X ? 1 : -1;
    else if (!a.n) {
      a.n = 1;
      f.ash.push({ x: X - a.dir * (HALL + 14), d: a.dir });
      say(f, 'wave', X - a.dir * HALL);
      a.done = true;
    }
  },
  fire(f, a, L, h, dt) {
    const u = a.t - a.warn;
    if (u < 0) return;
    if (!a.n) {
      a.n = 1;
      say(f, 'choirFire', X);
    }
    f.shift += ((f.way * FIRE.drift) / L.warn) * dt;
    if (u > 0.1 && u < a.long && fire(f, h.x) > FIRE.deep && h.y < FIRE.high && h.y > -8)
      h.blow(h.x + f.way, 'Its fire');
    if (u >= a.long) {
      say(f, 'choirEnd', X);
      a.done = true;
    }
  },
  walk(f, a, _L, h, dt) {
    if (a.t < a.warn) {
      a.dir = h.x > X ? -1 : 1;
      return;
    }
    f.look = clamp(f.look + a.dir * EYE.walk * dt, X - HALL + 30, X + HALL - 30);
    a.done = a.t > a.warn + a.long;
  },
  shut(f, a) {
    const u = a.t - a.warn;
    f.lid = u < a.long ? ease(a.t / a.warn) : 1 - ease((u - a.long) / 0.35);
    if (u >= a.long && !a.n) {
      a.n = 1;
      say(f, 'eyeOpen', X, EYE.y);
    }
    a.done = u > a.long + 0.35;
    if (a.done) f.lid = 0;
  },
};
function settle(f: Fight, i: Side) {
  f.real = i;
  f.keep = HOLD;
  f.seen = [0, 0];
  say(f, 'collapse', ...place(i));
}
/** What is real in the first phase. He can change its mind until just before the blow. */
function faces(f: Fight, gaze: Gaze, dt: number) {
  const fixed =
    f.attacks.some(a => a.kind === 'face' && a.t > a.warn - FACE.lock && a.t < a.warn + 0.2) && f.real !== null;
  f.keep -= dt;
  for (const i of [0, 1] as const) {
    const on = looks(gaze, ...place(i), 14);
    f.seen[i] = on ? f.seen[i] + dt : 0;
    if (!on) continue;
    f.held = 1;
    if (f.real === i) f.keep = HOLD;
    // A face that has already died is not there: looking for it and finding nothing settles it on the other one.
    else if (f.seen[i] > SETTLE && !fixed) {
      const j = (f.hp[i] > 0 ? i : 1 - i) as Side;
      if (f.real !== j) settle(f, j);
      else f.keep = HOLD;
    }
  }
  if (f.real !== null && (f.hp[f.real] <= 0 || (f.keep < 0 && !fixed))) {
    say(f, 'smear', ...place(f.real));
    f.real = null;
  }
}
/** What there is to stand on in the second phase. */
function ground(f: Fight, h: Target, gaze: Gaze, dt: number, L: Rules) {
  const led = f.attacks.some(a => a.kind === 'walk'),
    nailed = f.attacks.some(a => a.kind === 'nail'),
    whole = f.phase !== 1 || f.open > 0 || f.bar < 0;
  if (f.phase === 1 && !led && !nailed)
    f.look = clamp(f.look + (clamp(h.x - f.look, -dt, dt) * EYE.speed) / L.warn, X - HALL + 30, X + HALL - 30);
  f.floor.forEach((q, i) => {
    f.broken[i] = max(0, f.broken[i] - dt);
    if (whole) {
      q.solid = min(1, q.solid + dt / SETTLE);
      q.keep = HOLD;
      f.broken[i] = 0;
      return;
    }
    const m = middle(i),
      is = !f.broken[i],
      mine = is && !!gaze && abs(gaze[0] - m) < TILE / 2 && gaze[1] < 36 && gaze[1] > -44,
      its = is && f.lid < 0.5 && abs(f.look - m) <= EYE.wide - 8,
      was = q.solid >= 0.5;
    if (mine) f.held = 1;
    if (mine || its) {
      q.solid = min(1, q.solid + dt / SETTLE);
      q.keep = HOLD;
    } else if ((q.keep -= dt) < 0) q.solid = max(0, q.solid - dt / FADE);
    if (was !== q.solid >= 0.5) say(f, was ? 'smear' : 'solid', m);
  });
}
/** What can be hurt now: x, y, how wide, which, and how much a shot does. */
export function targets(f: Fight): [number, number, number, Side, number][] {
  if (f.change > 0 || f.won || f.phase === 3 || f.bar < 0) return [];
  const more = f.open > 0 ? SLUMP.harm : 1,
    r = f.open > 0 ? SLUMP.r : 0;
  if (f.phase === 0)
    return ([0, 1] as const)
      .filter(i => f.hp[i] > 0 && (f.real === i || f.open > 0))
      .map(i => [...place(i), FACE.r + r, i, more]);
  if (f.phase === 1) return f.lid > 0.5 ? [] : [[X, EYE.y, EYE.r + r, 0, more]];
  return ([0, 1] as const).map(i => [...pupil(i), FIRE.r + r, 0, more]);
}
function play(f: Fight, h: Target, L: Rules, dt: number) {
  const { bars } = PHASES[f.phase];
  if (!bars.length) return;
  if (f.bar < 0 || f.clock >= f.long * BEAT) {
    if (f.bar < 0) {
      const was = f.wait;
      if ((f.wait -= dt) > 0) {
        if (!f.phase && was > 1.5 && f.wait <= 1.5) say(f, 'choirWake', X, EYE.y);
        return;
      }
    } else {
      if (!f.over) {
        if ((f.attacks.length || f.ash.length) && f.clock < (f.long + 6) * BEAT) {
          f.clock += dt;
          return;
        }
        f.over = true;
        f.rest = L.pause * BEAT;
        if (f.clean) {
          f.open = SLUMP.beats[f.level] * BEAT;
          f.rest = 0;
          f.attacks = [];
          f.ash = [];
          f.lid = 0;
          say(f, 'slump', X, EYE.y);
        }
      }
      if (f.open > 0) {
        f.open -= dt;
        return;
      }
      if (f.rest > 0) {
        f.rest -= dt;
        return;
      }
    }
    if (f.pulse !== null && f.pulse > 0.12 && f.pulse < 0.97 && (f.hold += dt) < BEAT) return;
    f.hold = 0;
    f.round++;
    f.bar = f.solo >= 0 ? f.solo : (f.bar + 1) % bars.length;
    const b = bars[f.bar],
      t = twisted(f);
    f.cues = t ? b.twist : b.cues;
    f.long = t ? (b.long ?? b.beats) : b.beats;
    f.clock = f.cued = f.open = 0;
    f.clean = true;
    f.over = false;
  }
  const soon = min(f.late, dt * 0.3);
  f.late -= soon;
  f.clock += dt + soon;
  f.cues.forEach((c, i) => {
    if ((f.cued >> i) & 1 || f.clock < c.at * BEAT - WARN[c.kind] * L.warn) return;
    f.cued |= 1 << i;
    f.side = -f.side;
    const a: Act = {
      kind: c.kind,
      t: 0,
      warn: WARN[c.kind] * L.warn,
      x: h.x,
      dir: 1,
      long: (c.long ?? 0) * BEAT,
      both: !!c.both,
      n: 0,
      done: false,
      stare: null,
    };
    if (c.kind === 'fire') {
      f.way = -f.way;
      f.shift = f.way * 20;
      f.told = 0;
      say(f, 'choirCall', X);
    } else
      say(
        f,
        { face: 'warnGaze', nail: 'warnSpear', ash: 'warnWave', walk: 'eyeOpen', shut: 'warnClench' }[c.kind],
        c.kind === 'nail' ? h.x : X,
      );
    f.attacks.push(a);
  });
}
/** One step. He has already moved. gaze: the point he looks at. */
export function step(f: Fight, hero: Target, gaze: Gaze, dt: number) {
  f.events = [];
  f.held = 0;
  if (f.won) return;
  const L = LEVELS[f.level],
    h: Target = Object.create(hero, {
      blow: {
        value: (x: number, what?: string) => {
          const hit = hero.blow(x, what);
          if (hit) f.clean = false;
          return hit;
        },
      },
    });
  f.t += dt;
  f.pain = max(0, f.pain - dt * 6);
  if (f.change > 0) f.change -= dt;
  else play(f, h, L, dt);
  if (f.phase === 0 && f.bar >= 0 && f.change <= 0) faces(f, gaze, dt);
  ground(f, h, gaze, dt, L);
  if (f.phase === 2) {
    const on = [0, 1].some(i => looks(gaze, ...pupil(i), 12));
    if (on) f.held = 1;
    f.told = clamp(f.told + (on ? dt / 0.5 : -dt / 0.9), 0, 1);
  }
  if (f.phase === 3 && f.change <= 0) {
    const on = looks(gaze, X, LAST.y, LAST.wide - LOOK);
    f.held = on ? 1 : 0;
    f.into = clamp(f.into + (on ? dt : -dt * LAST.slip), 0, LAST.long);
    if (f.into >= LAST.long) {
      f.won = true;
      say(f, 'watcherDie', X, LAST.y);
      return;
    }
  }
  for (const a of [...f.attacks]) {
    a.t += dt;
    RUN[a.kind](f, a, L, h, dt);
  }
  f.attacks = f.attacks.filter(a => !a.done);
  for (const a of f.ash) {
    a.x += a.d * ASH.speed * dt;
    if (near(h, a.x, ASH.r) && h.y < ASH.high && h.y > -8) h.blow(a.x, 'Wave of ash');
    a.dead = abs(a.x - X) > HALL + 16;
  }
  f.ash = f.ash.filter(a => !a.dead);
  for (const i of [0, 1]) {
    const to =
      f.phase || f.bar < 0
        ? 1
        : f.hp[i] <= 0
          ? 0
          : f.open > 0 || f.real === i || f.attacks.some(a => a.both && a.t > a.warn * 0.3)
            ? 1
            : 0.35;
    f.solid[i] += clamp(to - f.solid[i], -dt / 0.3, dt / 0.12);
  }
  const open = targets(f);
  for (const b of h.shots)
    if (!b.dead)
      for (const [x, y, r, i, more] of open)
        if (hypot(b.x - x, b.y - y) < r + (b.wide ?? 0)) {
          b.dead = true;
          f.hits++;
          f.pain = 1;
          f.events.push({ kind: 'hit', x: b.x, y: b.y, vx: b.vx, vy: b.vy, deep: more > 1 });
          f.hp[i] = max(0, f.hp[i] - harm(h, b) * more);
          if (f.hp[i] <= 0) {
            burst(f, i, x, y);
            return;
          }
          break;
        }
}
function burst(f: Fight, i: Side, x: number, y: number) {
  if (f.attacks.some(a => a.kind === 'fire' && a.n)) say(f, 'choirEnd', X);
  say(f, 'eyeBurst', x, y);
  f.real = null;
  if (f.phase === 0 && f.hp[1 - i] > 0) return;
  f.attacks = [];
  f.ash = [];
  f.lid = 0;
  f.phase++;
  f.full = PHASES[f.phase].hp;
  f.hp = [f.full, 0];
  f.bar = -1;
  f.round = 0;
  f.clean = true;
  f.open = f.rest = 0;
  f.over = false;
  f.change = 2.2;
  f.wait = 0.6;
  say(f, 'phase', f.phase);
}
/** A nuke hurts all that is left of it, but never ends a phase, and no pattern is clean after it. */
export function blast(f: Fight) {
  if (f.won || f.phase === 3 || f.bar < 0 || f.change > 0) return;
  f.clean = false;
  f.pain = 1;
  f.hp = f.hp.map(v => (v > 0 ? nuked(v, f.full) : 0)) as Fight['hp'];
  say(f, 'hit', X, EYE.y);
}
/** How much is left, 0..1. */
export const share = (f: Fight) =>
  f.won ? 0 : f.phase === 3 ? 1 - f.into / LAST.long : f.phase ? f.hp[0] / f.full : (f.hp[0] + f.hp[1]) / (2 * f.full);

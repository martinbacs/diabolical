// The Pelvic Saint, as rules only: no drawing, no clock, no randomness. Ported from the attack test (boss-fights/play/fight.js),
// with the hero's own movement in place of the test's stand-in. x -192..192, y is height above the floor.
import sheet from '../audio/tracks.json';
import * as Lungs from '../zone/lungs';
import { LEVELS, clamp, ease, harm, touches, type Event, type Jumper, type Level, type Target } from '../combat';
export const MOUTH: [number, number] = [0, 116],
  HEART: [number, number] = [0, 67],
  REST: Record<number, [number, number]> = { [-1]: [-112, 58], 1: [112, 58] };
export type Attack = 'spit' | 'alms' | 'hand' | 'sweep' | 'litany' | 'bite' | 'toll' | 'tide' | 'offering';
/** Seconds of warning at Normal. */
export const WARN: Record<Attack, number> = {
  spit: 0.75,
  alms: 0.6,
  hand: 0.85,
  sweep: 0.9,
  litany: 0.85,
  bite: 1.25,
  toll: 1,
  tide: 1.4,
  offering: 1.9,
};
/** Seconds in one beat of the music he fights to. Everything he does lands on a beat, so it can be learned like a drum part. */
export const BEAT = 60 / sheet.tracks.boss.bpm;
/** One blow. at: the beat it lands on (for coals, the first one). side and every are for the tolling hand, times for whatever comes more than once. */
export interface Cue {
  at: number;
  kind: Attack;
  side?: number;
  times?: number;
  every?: number;
  /** the blow sends waves along the floor, on every level */
  wave?: boolean;
  /** where the hole is in each ring of skulls */
  gaps?: Gap[];
}
/** low: somewhere on the floor. high: in the air, where a jump carries him through. */
export type Gap = 'low' | 'high';
/** A few bars that are always the same. Three parts of him play: mouth (spit, bite), heart (alms, litany) and hands (hand, sweep, toll). */
export interface Bar {
  name: string;
  beats: number;
  cues: Cue[];
  /** The same pattern the next time it comes, with one thing changed. */
  twist: Cue[];
  /** beats of that */
  long?: number;
}
export const PART: Record<Attack, 'mouth' | 'heart' | 'hands'> = {
  spit: 'mouth',
  bite: 'mouth',
  alms: 'heart',
  litany: 'heart',
  hand: 'hands',
  sweep: 'hands',
  toll: 'hands',
  tide: 'hands',
  offering: 'hands',
};
const cue = (at: number, kind: Attack, more: Partial<Cue> = {}): Cue => ({ at, kind, ...more });
/** Three phases with one idea each and three patterns in each. He plays them in order, so all of them are met again, and from the second time on with their twist. */
export const PHASES: { name: string; hp: number; bars: Bar[] }[] = [
  // His hands.
  {
    name: 'The Blessing',
    hp: 290,
    bars: [
      {
        name: 'Applause',
        beats: 8,
        cues: [cue(3, 'hand'), cue(5, 'hand'), cue(7, 'hand')],
        twist: [cue(3, 'hand', { wave: true }), cue(5, 'hand', { wave: true }), cue(7, 'hand', { wave: true })],
      },
      {
        name: 'Grace',
        beats: 8,
        cues: [cue(3, 'spit'), cue(5, 'hand'), cue(7, 'spit')],
        twist: [cue(3, 'spit'), cue(4, 'hand'), cue(7, 'spit'), cue(8, 'hand')],
        long: 9,
      },
      {
        name: 'Embrace',
        beats: 9,
        cues: [cue(3, 'sweep'), cue(8, 'hand')],
        twist: [cue(3, 'sweep'), cue(6, 'spit'), cue(8, 'sweep')],
        long: 11,
      },
    ],
  },
  // His heart: it throws, it bursts, it breathes. The bell says when to jump, the rest says where to be.
  {
    name: 'The Open Rib',
    hp: 380,
    bars: [
      {
        name: 'Bell and Ash',
        beats: 9,
        cues: [cue(3, 'toll', { side: 1, times: 2, every: 4 }), cue(4, 'alms')],
        twist: [cue(3, 'toll', { side: -1, times: 3, every: 3 }), cue(4, 'alms')],
        long: 11,
      },
      {
        name: 'Open Rib',
        beats: 11,
        cues: [cue(3, 'litany', { gaps: ['low', 'high'] }), cue(10, 'hand')],
        twist: [cue(3, 'litany', { gaps: ['high', 'low', 'high'] }), cue(14, 'hand')],
        long: 15,
      },
      { name: 'The Tide', beats: 8, cues: [cue(4, 'tide')], twist: [cue(4, 'tide'), cue(7, 'spit')] },
    ],
  },
  // His weight: first the skull, then all of him.
  {
    name: 'Communion',
    hp: 410,
    bars: [
      {
        name: 'Communion',
        beats: 11,
        cues: [cue(3, 'bite'), cue(6, 'toll', { side: 1, times: 2, every: 4 })],
        twist: [cue(3, 'bite'), cue(6, 'toll', { side: -1, times: 2, every: 4 }), cue(8, 'alms')],
      },
      {
        name: 'The Offering',
        beats: 10,
        cues: [cue(5, 'offering', { times: 2, every: 4 })],
        twist: [cue(5, 'offering', { times: 3, every: 4 })],
        long: 14,
      },
      {
        name: 'Three Voices',
        beats: 12,
        cues: [cue(3, 'toll', { side: -1, times: 3, every: 4 }), cue(6, 'spit'), cue(10, 'spit')],
        twist: [cue(3, 'toll', { side: 1, times: 3, every: 4 }), cue(4, 'alms'), cue(6, 'spit'), cue(10, 'spit')],
      },
    ],
  },
];
/** When a whole pattern has gone by without touching the hero, he has thrown his weight at nothing: his fires go out, he slumps, and his heart lies bare. beats: for how long. harm: how much more every shot in the heart does. share: how much of the form's full health he lets go before the pain drags him up again, so that no weapon and no two together burn through a form in one of them: what hits hard gets there sooner. rises: how long he needs for that. down: how far he sinks. */
export const SLUMP = {
  beats: { normal: 4, hard: 3.5, nightmare: 3 } as Record<Level, number>,
  harm: 2,
  share: 0.18,
  rises: 0.3,
  down: 26,
  r: 27,
};
/** How far he has slumped, 0 to 1. */
export const slumped = (s: Fight) =>
  s.open <= 0 ? 0 : Math.min(ease((SLUMP.beats[s.level] * BEAT - s.open) / 0.22), ease(s.open / SLUMP.rises));
/** Does his heart lie open for more than a plain shot does? */
export const bare = (s: Fight) => s.open > 0 && s.lost < PHASES[s.phase].hp * SLUMP.share;
/** Is the pattern being played with its twist? On Nightmare always. */
export const twisted = (s: Fight) =>
  s.level === 'nightmare' || s.step > PHASES[s.phase].bars.length || s.hp < PHASES[s.phase].hp / 3;
const HALF = 5;
/** Where the tolling hand strikes. */
const BELL = 156;
/** More than this in one volley only hides the others. */
const MOST = 5;
/** Seconds a coal burns where it fell. */
export const FIRE = 0.55;
/** Warning on a level. He can sprint no faster on the harder ones, so the weight takes its time on all of them. */
const wait = (k: Attack, L: Rules) => WARN[k] * (k === 'offering' ? 1 : L.warn);
/** How long before it lands an attack has to begin. */
const lead = (k: Attack, L: Rules) => wait(k, L) + (k === 'alms' ? FLY(L) : k === 'hand' || k === 'toll' ? 0.12 : 0),
  FLY = (L: Rules) => 0.95 * Math.max(0.85, L.warn);
/** Seconds between rings of skulls, and how fast one spreads. He has to find the hole and get there. */
const RING = 4 * BEAT;
export const SPREAD = 88;
/** The leap: where a hole stands that is open to a jump, out from the middle of his hall and up, and how much room there is in it. Never higher than a plain jump from the floor carries him. */
export const LEAP = { x: 105, y: 71, room: 31 };
/** The skull that comes down: how far to each side its teeth crush, when its jaws let the first fire out, the time between fires, and how long it hangs still before it drops. */
export const SKULL = { half: 34, first: 0.45, gap: 1.05, still: 0.45 };
/** When the skull lets go of the floor, counted from the slam. */
export const lift = (a: Act) => SKULL.first + (a.rolls - 1) * SKULL.gap + 0.95;
/** How far the fallen skull's jaws are open, 0..1: they part before each fire and close after it. */
export const jaws = (a: Act) => {
  let k = 0;
  for (let i = 0; i < a.rolls; i++) {
    const v = a.t - a.warn - SKULL.first - i * SKULL.gap;
    k = Math.max(k, Math.min(ease((v + 0.3) / 0.3), 1 - ease((v - 0.25) / 0.3)));
  }
  return k;
};
/** The Tide: a wall of ash he pushes across the floor. Too high to jump and too thick to dash through; the lungs that break through his floor throw him over it. */
export const TIDE = { half: 65, high: 80, speed: 250, from: 257 };
/** His own two lungs. They lie empty on the floor of his hall, on long windpipes, and fill when he draws breath for the Tide. A hand that falls on one crushes it, as on the bridge, and it stays flat through his next breath. The two share one windpipe: the air that is pressed out of one fills the other again, so one of them always carries. Each fills so that whoever is on it is at the top of the throw when the wall passes under. */
export const LUNGS = [-95, 95],
  LUNG = { sunk: -10, top: 10, half: 26, before: 0.65, crush: 34 };
/** What his slams shake loose: wherever fire runs along the floor, burning pieces come down from the roof as well. The first falls where the hero stood as the hand struck, the next further on the way the fire runs, so whoever flees before it runs in under it. wait: seconds in which dust trickles from the crack, late: seconds between two, step: how far apart, g: how fast they fall, r: how large. */
export const RUBBLE = {
  many: { normal: 2, hard: 2, nightmare: 3 } as Record<Level, number>,
  wait: 0.4,
  late: 0.3,
  step: 56,
  roof: 200,
  g: 520,
  r: 5,
};
/** How high a piece is that has been loose for t seconds. */
export const fallen = (t: number) => RUBBLE.roof - (RUBBLE.g / 2) * Math.max(0, t) ** 2;
/** The Offering: he lifts himself under the roof, and his whole weight comes down. Only the space under the hand he holds out is safe, first at one wall, then at the other: sprint. */
export const OFFER = { x: 126, half: 34, high: 46, lasts: 0.22 };
/** How far his body is above (or below) where it belongs while he offers. */
export const weight = (a: Act) => {
  const every = (a.every ?? 4) * BEAT,
    i = Math.min(a.n, a.times! - 1),
    u = a.t - a.warn - i * every,
    last = a.n >= a.times!,
    up = (k: number) => 34 * ease(k);
  if (u < 0)
    return (i && u > -every + 0.5) || !i
      ? up((u + 1.4) / 1) * (1 - ease((u + 0.12) / 0.12)) - 40 * ease((u + 0.12) / 0.12)
      : 0;
  return -40 * (1 - ease((u - 0.45) / (last ? 0.8 : 0.6)));
};
interface Open {
  angle: number;
  wide: number;
  x: number;
  /** it stands in the air, and he has to jump through it */
  high?: boolean;
}
export interface Act {
  kind: Attack;
  t: number;
  warn: number;
  n: number;
  rolls: number;
  /** rings */
  rounds: number;
  wave: boolean;
  done: boolean;
  x: number;
  y: number;
  side: number;
  gap: number;
  hit?: boolean;
  again?: boolean;
  quick?: boolean;
  times?: number;
  every?: number;
  open?: Open;
  gaps?: Gap[];
  rings?: { x: number; at: number; high?: boolean }[];
}
export interface Fight {
  t: number;
  level: Level;
  only: Attack | null;
  /** plays one bar for ever, for testing */
  solo: number;
  bar: number;
  /** this pattern has not touched the hero */
  clean: boolean;
  /** seconds his heart still lies bare */
  open: number;
  /** what he has lost in this slump */
  lost: number;
  /** the pattern is over, and he slumps or rests */
  over: boolean;
  rest: number;
  /** the cues of this bar */
  cues: Cue[];
  long: number;
  /** seconds into the bar */
  clock: number;
  /** cues of this bar already begun */
  cued: number;
  /** His lungs: how full of his breath they are, 0 to 1. */
  rise: number;
  lungs: Lungs.Lung[];
  dents: number[];
  /** seconds since each was crushed, -1 while whole */
  flat: number[];
  /** how far the music is into its beat, 0 to 1, when there is any: a bar waits for the beat to begin */
  pulse: number | null;
  /** seconds it has waited for that */
  held: number;
  /** seconds the picture has stood still, which the bar has to catch up with */
  late: number;
  phase: number;
  hp: number;
  step: number;
  wait: number;
  turn: number;
  won: boolean;
  /** hit for the last time, but not down yet */
  last?: boolean;
  change: number;
  hits: number;
  bolts: { x: number; y: number; vx: number; vy: number; r: number; ring?: boolean; dead?: boolean }[];
  coals: { x: number; t: number; fly: number; dead?: boolean }[];
  fires: { x: number; t: number }[];
  /** burning pieces of the roof. t: seconds since it let go, below 0 while only dust falls */
  drops: { x: number; t: number; dead?: boolean }[];
  waves: { x: number; d: number; t: number; fire?: boolean }[];
  attacks: Act[];
  events: Event[];
  hands: Record<number, { x: number; y: number }>;
}
export const begin = (level: Level = 'normal', phase = 0, only: Attack | null = null, solo = -1): Fight => ({
  t: 0,
  level,
  only,
  solo,
  bar: -1,
  clean: true,
  open: 0,
  lost: 0,
  over: false,
  rest: 0,
  cues: [],
  long: 0,
  clock: 0,
  cued: 0,
  rise: 0,
  lungs: LUNGS.map(x => ({ x, y: LUNG.sunk, phase: 0, every: 4 * BEAT })),
  dents: [0, 0],
  flat: [-1, -1],
  pulse: null,
  held: 0,
  late: 0,
  phase,
  hp: PHASES[phase].hp,
  step: 0,
  wait: only ? 0.8 : 1.6,
  turn: 1,
  won: false,
  change: 0,
  hits: 0,
  bolts: [],
  coals: [],
  fires: [],
  drops: [],
  waves: [],
  attacks: [],
  events: [],
  hands: { [-1]: { x: REST[-1][0], y: REST[-1][1] }, 1: { x: REST[1][0], y: REST[1][1] } },
});
const say = (s: Fight, kind: string, x = 0, y = 0) => {
  s.events.push({ kind, x, y });
};
/** A falling hand hurts from when its fingers get down to his head, not while it is still up there. */
const reaches = (y: number, h: { y: number }) => y < h.y + 44 && h.y < y + 14;
const home = (h: { x: number; y: number }, side: number) => {
  h.x += (REST[side][0] - h.x) * 0.08;
  h.y += (REST[side][1] - h.y) * 0.08;
};
function strike(s: Fight, kind: Attack, h: Target, extra: Partial<Act> = {}) {
  const a: Act = {
    kind,
    t: 0,
    warn: wait(kind, LEVELS[s.level]),
    n: 0,
    rolls: Math.min(2, LEVELS[s.level].rolls),
    rounds: LEVELS[s.level].rings,
    wave: LEVELS[s.level].wave,
    done: false,
    x: h.x,
    y: h.y + 12,
    side: h.x < 0 ? -1 : 1,
    gap: 0,
    ...extra,
  };
  if (kind === 'bite') a.gap = clamp(h.x, -100, 100);
  s.attacks.push(a);
  say(s, 'warn' + kind[0].toUpperCase() + kind.slice(1), a.x);
  return a;
}
/** How high a ring's low opening points: the middle of him as he stands. */
const CHEST = 16;
/** Where a ring's opening points: a floor position the hero can reach, never the spot they already stand on. */
function opening(s: Fight, from: number, gap: Gap = 'low'): Open {
  if (gap === 'high') {
    const x = (from < 0 ? -1 : 1) * LEAP.x,
      up = LEAP.y - HEART[1];
    return { x, angle: Math.atan2(up, x), wide: LEAP.room / Math.hypot(x, up), high: true };
  }
  const at = (x: number) => Math.atan2(CHEST - HEART[1], x - HEART[0]),
    here = at(from);
  s.turn = Math.abs(from) > 60 ? -Math.sign(from) : -s.turn;
  let x = from,
    wide = 0;
  for (let i = 0; i < 40; i++) {
    x = clamp(x + s.turn * 3, -170, 170);
    wide = 24 / Math.hypot(x - HEART[0], CHEST - HEART[1]);
    if (Math.abs(at(x) - here) > wide + 0.16) break;
  }
  return { x, angle: at(x), wide };
}
/** The slam shook the roof. d: which way the fire runs from it towards the hero. */
function shake(s: Fight, h: Target, d: number) {
  const R = RUBBLE;
  for (let i = 0; i < R.many[s.level]; i++) {
    const x = clamp(h.x, -165, 165) + d * i * R.step;
    /* past the wall it comes down on the other side of him */
    s.drops.push({ x: Math.abs(x) > 172 ? x - d * (i + 1) * R.step : x, t: -R.wait - i * R.late });
  }
}
type Rules = typeof LEVELS.normal;
const RUN: Record<Attack, (s: Fight, a: Act, L: Rules, h: Target, dt: number) => void> = {
  // Aimed. A thread of ember follows you, then stops: that is the moment to move.
  spit(s, a, L, h) {
    const lock = a.warn - 0.22,
      count = Math.min(MOST, L.spit);
    if (a.t < lock || (L.restream && a.n > 0 && a.n < count)) {
      a.x = h.x;
      a.y = h.y + 12;
    }
    if (a.t >= a.warn + a.n * 0.15 && a.n < count) {
      const dx = a.x - MOUTH[0],
        dy = a.y - MOUTH[1],
        d = Math.hypot(dx, dy);
      a.n++;
      s.bolts.push({ x: MOUTH[0], y: MOUTH[1], vx: (dx / d) * 210, vy: (dy / d) * 210, r: 4 });
      say(s, 'spit', ...MOUTH);
    }
    a.done = a.t > a.warn + count * 0.15 + 0.2;
  },
  // Out of the background, toward the screen. Harmless in the air; each one lands on its own mark.
  alms(s, a, L, h) {
    if (a.t >= a.warn + a.n * L.almsGap * BEAT && a.n < Math.min(MOST, L.alms)) {
      a.n++;
      s.coals.push({ x: h.x, t: 0, fly: FLY(L) });
      say(s, 'coal', ...HEART);
    }
    a.done = a.t > a.warn + Math.min(MOST, L.alms) * L.almsGap * BEAT + 0.1;
  },
  // From above. The hand hunts, stops, falls. Then it is stuck in the floor and can be hurt.
  hand(s, a, L, h, dt) {
    const lock = a.warn - 0.27,
      m = s.hands[a.side],
      fall = 0.12,
      stay = a.quick ? 0.4 : 1,
      u = a.t - a.warn;
    if (a.t < lock) a.x = clamp(h.x, -165, 165);
    if (u < 0) {
      m.x += (a.x - m.x) * 0.2;
      m.y += (98 + Math.max(0, a.t - lock) * 40 - m.y) * 0.16;
    } else if (u < fall + 0.08) {
      m.x = a.x;
      m.y = Math.max(8, m.y - (98 / fall) * dt);
      if (Math.abs(h.x - m.x) < 20 + HALF && reaches(m.y, h)) h.blow(m.x, 'Hand slam');
      if (m.y === 8 && !a.hit) {
        a.hit = true;
        say(s, 'slam', m.x, 0);
        s.lungs.forEach((l, i) => {
          if (s.flat[i] < 0 && Math.abs(l.x - m.x) < LUNG.crush) {
            s.flat[i] = 0;
            s.flat[1 - i] = -1;
            say(s, 'lungCrushed', l.x);
          }
        });
        if (a.wave) {
          for (const d of [-1, 1]) s.waves.push({ x: m.x + d * 18, d, t: 0 });
          shake(s, h, Math.sign(h.x - m.x) || 1);
        }
      }
    } else if (u > fall + stay) {
      home(m, a.side);
      if (s.only && L.slams > 1 && !a.again) {
        a.again = true;
        strike(s, 'hand', h, { again: true, side: -a.side });
      }
    }
    a.done = u > fall + stay + (a.quick ? 0.15 : 0.5);
  },
  // One hand keeps time at the wall. Every blow sends a wave the whole way across: jump it, and be ready for the next.
  toll(s, a, _L, h, dt) {
    const m = s.hands[a.side],
      every = (a.every ?? 4) * BEAT,
      x = a.side * BELL,
      i = Math.min(a.n, a.times! - 1),
      u = a.t - a.warn - i * every,
      last = a.n >= a.times!;
    if (u < 0) {
      m.x += (x - m.x) * 0.2;
      if (u > -a.warn * 0.8) m.y += (98 + Math.max(0, u + 0.27) * 40 - m.y) * 0.16;
    } else if (u < 0.2) {
      m.x = x;
      m.y = Math.max(8, m.y - (98 / 0.12) * dt);
      if (Math.abs(h.x - x) < 20 + HALF && reaches(m.y, h)) h.blow(x, 'Bell hand');
      if (m.y === 8 && !last) {
        a.n++;
        say(s, 'slam', x, 0);
        s.waves.push({ x: x - a.side * 18, d: -a.side, t: 0 });
        shake(s, h, -a.side);
      }
    }
    if (last && u > 0.9) home(m, a.side);
    a.done = last && u > 1.3;
  },
  // From both walls at once, meeting where you stood. Jump as they close.
  sweep(s, a, L, h) {
    const u = (a.t - a.warn) / L.sweep,
      lock = a.warn - 0.2;
    if (a.t < lock) a.x = clamp(h.x, -80, 80);
    for (const d of [-1, 1]) {
      const m = s.hands[d];
      if (u < 0) {
        m.x += (d * 178 - m.x) * 0.14;
        m.y += (10 - m.y) * 0.12;
      } else if (u < 1) {
        m.x = d * 178 + (a.x + d * 14 - d * 178) * u;
        m.y = 10;
        if (Math.abs(h.x - m.x) < 17 + HALF && h.y < 24) h.blow(m.x, 'Sweeping hands');
      } else home(m, d);
    }
    if (u >= 1 && !a.hit) {
      a.hit = true;
      say(s, 'slam', a.x, 8);
    }
    a.done = u > 1 && a.t > a.warn + L.sweep + 0.6;
  },
  // A ring in every direction with one opening: on the floor, or as high as he jumps. It shows around his heart before the ring flies.
  litany(s, a, _L, h) {
    if (!a.open) {
      a.open = opening(s, h.x, a.gaps?.[0]);
      a.rings = [{ x: a.open.x, at: a.warn, high: a.open.high }];
    }
    const o = a.open;
    if (a.t >= a.warn + a.n * RING && a.n < a.rounds) {
      a.n++;
      say(s, 'ring', ...HEART);
      for (let i = 0; i < 72; i++) {
        const g = (i / 72) * Math.PI * 2 - Math.PI,
          off = Math.abs(((g - o.angle + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
        if (off > o.wide)
          s.bolts.push({
            x: HEART[0],
            y: HEART[1],
            vx: Math.cos(g) * SPREAD,
            vy: Math.sin(g) * SPREAD,
            r: 3,
            ring: true,
          });
      }
      if (a.n < a.rounds) {
        a.open = opening(s, o.x, a.gaps?.[a.n]);
        a.rings!.push({ x: a.open.x, at: a.warn + a.n * RING, high: a.open.high });
      }
    }
    a.done = a.t > a.warn + (a.rounds - 1) * RING + 0.15;
  },
  // The skull leaves the body, hangs over the hero and drifts after them, slower than they run. It stops, its jaw drops open, then it comes down: be out from under it.
  // Its jaws crack open on the floor and fire rolls out to both sides: jump it. The skull lies there until the last fire is out, and can be shot.
  bite(s, a, _L, h, dt) {
    const u = a.t - a.warn;
    if (u < -SKULL.still) a.gap += clamp(clamp(h.x, -100, 100) - a.gap, -65 * dt, 65 * dt);
    if (u >= 0 && u < 0.12 && Math.abs(h.x - a.gap) < SKULL.half + HALF) h.blow(a.gap, 'Falling skull');
    if (u >= 0 && !a.hit) {
      a.hit = true;
      say(s, 'bite', a.gap);
    }
    if (a.n < a.rolls && u >= SKULL.first + a.n * SKULL.gap) {
      a.n++;
      say(s, 'skullFire', a.gap);
      for (const d of [-1, 1]) s.waves.push({ x: a.gap + d * 38, d, t: 0, fire: true });
    }
    a.done = u > lift(a) + 0.35;
  },
  // His hand pushes a wall of ash through the hall, from the wall that is further away. For that he draws breath, and his lungs fill: be on one that is still whole, or high in an iron ring.
  tide(s, a, _L, h) {
    const u = a.t - a.warn,
      m = s.hands[a.side];
    if (!a.quick) {
      a.quick = true;
      for (const l of s.lungs)
        l.phase = 1 - (((s.t + a.warn + (TIDE.from + a.side * -l.x) / TIDE.speed - LUNG.before) / l.every!) % 1);
    }
    a.x = a.side * (TIDE.from - TIDE.speed * Math.max(0, u));
    if (u < 0) {
      m.x += (a.side * 178 - m.x) * 0.14;
      m.y += (12 - m.y) * 0.12;
    } else if (a.x * a.side > -TIDE.from) {
      m.x = clamp(a.x + a.side * TIDE.half * 0.6, -200, 200);
      m.y = 12;
      if (!a.hit) {
        a.hit = true;
        say(s, 'tide', 0, 10);
      }
    }
    if (u >= 0 && Math.abs(h.x - a.x) < TIDE.half && h.y < TIDE.high) h.blow(a.x, 'Wall of ash');
    a.done = a.x * a.side <= -TIDE.from;
    if (a.done) s.flat = [-1, -1];
  },
  offering(s, a, _L, h) {
    const every = (a.every ?? 4) * BEAT,
      i = Math.min(a.n, a.times! - 1),
      u = a.t - a.warn - i * every,
      last = a.n >= a.times!,
      side = i % 2 ? -a.side : a.side;
    a.x = side * OFFER.x;
    // The hand he holds out stays until the weight has landed, then the other one is held out at the other wall.
    const m = s.hands[side];
    if (!last) {
      m.x += (a.x - m.x) * 0.16;
      m.y += (OFFER.high - m.y) * 0.16;
      home(s.hands[-side], -side);
    }
    if (u >= 0 && !last) {
      if (!a.hit) {
        a.hit = true;
        say(s, 'weight', 0, 10);
      }
      if (Math.abs(h.x - a.x) > OFFER.half) h.blow(0, 'His whole weight');
      if (u >= OFFER.lasts) {
        a.n++;
        a.hit = a.n >= a.times!;
      }
    }
    if (last) home(m, side);
    a.done = last && u > 1.3;
  },
};
/** The lungs: whatever lands or stands on one is thrown while it fills, and bounces otherwise. */
function breathe(s: Fight, h: Jumper, dt: number) {
  s.lungs.forEach((l, i) => {
    s.dents[i] = Math.max(0, s.dents[i] - dt * 4);
    if (s.flat[i] >= 0) {
      s.flat[i] += dt;
      return;
    }
    if (s.rise < 0.6) return;
    const y = lungTop(s, i),
      near = Math.abs(h.x - l.x),
      up = Lungs.throwing(l, s.t, AWAKE);
    if (
      (near < Lungs.HALF && !h.grounded && h.vy <= 0 && h.y <= y && h.y > y - 22) ||
      (h.grounded && near < LUNG.half && Lungs.breath(l, s.t) < 0.1)
    ) {
      h.y = y;
      h.bounce(up ? Lungs.THROW : Lungs.hop(l, s.t));
      s.dents[i] = 1;
      say(s, up ? 'lungThrow' : 'lung', l.x, y);
    }
  });
}
const AWAKE = Lungs.rest();
/** Height of the top of a lung. */
export const lungTop = (s: Fight, i: number) => Lungs.top(s.lungs[i], s.t, AWAKE);
/** How far his body is above (or below) where it belongs. */
export const height = (s: Fight) => {
  const o = s.attacks.find(a => a.kind === 'offering');
  return o ? weight(o) : -SLUMP.down * slumped(s);
};
/** The places that can be hurt right now. His face and his heart always, so there is something to aim at at every moment; his hands while they strike; the skull wherever it is. The last number is how much more a shot does there. */
export function targets(s: Fight): [number, number, number, number][] {
  const out: [number, number, number, number][] = [];
  if (s.change > 0 || s.won) return out;
  const low = height(s),
    bite = s.attacks.find(a => a.kind === 'bite');
  out.push(bare(s) ? [HEART[0], HEART[1] + low, SLUMP.r, SLUMP.harm] : [HEART[0], HEART[1] + low, 22, 1]);
  if (bite && bite.t > bite.warn * 0.5) out.push([bite.gap, bite.t < bite.warn ? 126 : 66, 34, 1]);
  else out.push([MOUTH[0], MOUTH[1] + low, 17, 1]);
  for (const a of s.attacks) {
    if (a.kind === 'hand' || a.kind === 'toll' || (a.kind === 'tide' && a.t > a.warn * 0.4))
      out.push([s.hands[a.side].x, s.hands[a.side].y + 8, 20, 1]);
    if (a.kind === 'sweep') for (const d of [-1, 1]) out.push([s.hands[d].x, s.hands[d].y + 8, 18, 1]);
  }
  return out;
}
/** Plays the patterns, one after the other. After one that never touched the hero he slumps. After any other he only rests as long as the level allows. */
function play(s: Fight, h: Target, L: Rules, dt: number) {
  if (s.bar < 0 || s.clock >= s.long * BEAT) {
    if (s.bar < 0) {
      if ((s.wait -= dt) > 0) return;
    } else {
      if (!s.over) {
        if (
          (s.attacks.length || s.bolts.length || s.waves.length || s.coals.length || s.drops.length) &&
          s.clock < (s.long + 5) * BEAT
        ) {
          s.clock += dt;
          return;
        }
        s.over = true;
        s.rest = L.pause * BEAT;
        if (s.clean) {
          s.open = SLUMP.beats[s.level] * BEAT;
          s.lost = 0;
          s.rest = 0;
          s.fires = [];
          s.waves = [];
          s.bolts = [];
          s.coals = [];
          s.drops = [];
          say(s, 'slump', HEART[0], HEART[1]);
        }
      }
      if (s.open > 0) {
        s.open -= dt;
        return;
      }
      if (s.rest > 0) {
        s.rest -= dt;
        return;
      }
    }
    if (s.pulse !== null && s.pulse > 0.12 && s.pulse < 0.97 && (s.held += dt) < BEAT) return;
    s.held = 0;
    s.step++;
    const bars = PHASES[s.phase].bars;
    s.bar = s.solo >= 0 ? s.solo : (s.bar + 1) % bars.length;
    const b = bars[s.bar],
      t = twisted(s);
    s.cues = t ? b.twist : b.cues;
    s.long = t ? (b.long ?? b.beats) : b.beats;
    s.clock = s.cued = 0;
    s.clean = true;
    s.over = false;
    s.open = 0;
  }
  const soon = Math.min(s.late, dt * 0.3);
  s.late -= soon;
  s.clock += dt + soon;
  // Harder levels need less time before a blow, so its beginning moves and the beat it lands on does not.
  s.cues.forEach((c, i) => {
    if ((s.cued >> i) & 1 || s.clock < c.at * BEAT - lead(c.kind, L)) return;
    s.cued |= 1 << i;
    const extra: Partial<Act> = { times: c.times ?? 1, every: c.every };
    if (c.side) extra.side = c.side;
    if (c.wave) extra.wave = true;
    if (c.gaps) {
      extra.gaps = c.gaps;
      extra.rounds = c.gaps.length;
    }
    if (c.kind === 'hand') {
      extra.side = h.x < 0 ? -1 : 1;
      extra.quick = true;
      if (s.attacks.some(a => PART[a.kind] === 'hands' && a.side === extra.side)) extra.side = -extra.side!;
    }
    if (c.kind === 'tide') extra.side = h.x < 0 ? 1 : -1;
    if (c.kind === 'offering') {
      extra.side = h.x < 0 ? -1 : 1;
    }
    // The first skull breathes once on every level, so it teaches itself.
    if (c.kind === 'bite' && s.step === 1) extra.rolls = 1;
    strike(s, c.kind, h, extra);
  });
}
/** He is dead: everything he had in the air goes out. */
export function end(s: Fight) {
  s.events = [];
  clear(s);
  s.last = false;
  s.won = true;
  say(s, 'bossDie', 0, 80);
}
const clear = (s: Fight) => {
  s.attacks = [];
  s.bolts = [];
  s.coals = [];
  s.fires = [];
  s.waves = [];
  s.drops = [];
};
/** One step. The hero has already moved. linger: the hit that ends him only sets `last`, and the caller says when he is dead, with end(). */
export function step(s: Fight, hero: Target, dt: number, linger = false) {
  s.events = [];
  if (s.won || s.last) return;
  const h: Target = Object.create(hero, {
    blow: {
      value: (x: number, what?: string) => {
        const hit = hero.blow(x, what);
        if (hit) s.clean = false;
        return hit;
      },
    },
  });
  s.t += dt;
  const L = LEVELS[s.level];
  s.rise = clamp(s.rise + (s.attacks.some(a => a.kind === 'tide') ? dt * 2 : -dt * 2), 0, 1);
  for (const l of s.lungs) l.y = LUNG.sunk + (LUNG.top - LUNG.sunk) * ease(s.rise);
  if (h.feet) {
    breathe(s, h.feet, dt);
  }
  if (s.change > 0) {
    s.change -= dt;
    for (const d of [-1, 1]) home(s.hands[d], d);
  } else {
    if (s.only) {
      if (!s.attacks.length && (s.wait -= dt) <= 0) {
        strike(s, s.only, h, s.only === 'toll' || s.only === 'offering' ? { times: 2 } : {});
        s.wait = 1;
      }
    } else play(s, h, L, dt);
    for (const a of [...s.attacks]) {
      a.t += dt;
      RUN[a.kind](s, a, L, h, dt);
    }
    s.attacks = s.attacks.filter(a => !a.done);
    for (const d of [-1, 1])
      if (
        !s.attacks.some(
          a =>
            a.kind === 'sweep' ||
            a.kind === 'offering' ||
            ((a.kind === 'hand' || a.kind === 'toll' || a.kind === 'tide') && a.side === d),
        )
      )
        home(s.hands[d], d);
  }
  for (const b of s.bolts) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (touches(h, b.x, b.y, b.r)) {
      b.dead = true;
      h.blow(b.x, b.ring ? 'Ring of fire' : 'Spit');
    } else if (b.y < 1) {
      b.dead = true;
      if (!b.ring) say(s, 'spark', b.x, 1);
    }
  }
  s.bolts = s.bolts.filter(b => !b.dead && Math.abs(b.x) < 210 && b.y < 190);
  for (const c of s.coals) {
    c.t += dt;
    if (c.t >= c.fly) {
      c.dead = true;
      if (Math.abs(h.x - c.x) < 10 + HALF && h.y < 20) h.blow(c.x, 'Falling coal');
      s.fires.push({ x: c.x, t: 0 });
      say(s, 'coalLand', c.x);
    }
  }
  s.coals = s.coals.filter(c => !c.dead);
  for (const q of s.drops) {
    const was = q.t;
    q.t += dt;
    if (was < -RUBBLE.wait + dt && q.t >= -RUBBLE.wait) say(s, 'crumble', q.x, RUBBLE.roof - 8);
    if (q.t <= 0) continue;
    const y = fallen(q.t);
    if (touches(h, q.x, y, RUBBLE.r)) {
      q.dead = true;
      h.blow(q.x, 'Burning rubble');
    } else if (y < RUBBLE.r) {
      q.dead = true;
      s.fires.push({ x: q.x, t: 0 });
      say(s, 'coalLand', q.x);
    }
  }
  s.drops = s.drops.filter(q => !q.dead);
  for (const f of s.fires) {
    f.t += dt;
    if (f.t > 0.1 && Math.abs(h.x - f.x) < 7 + HALF && h.y < 7) h.blow(f.x, 'Fire on the floor');
  }
  s.fires = s.fires.filter(f => f.t < FIRE);
  for (const w of s.waves) {
    w.t += dt;
    w.x += w.d * 130 * dt;
    if (Math.abs(h.x - w.x) < (w.fire ? 8 : 5) + HALF && h.y < (w.fire ? 14 : 10))
      h.blow(w.x, w.fire ? 'Skull fire' : 'Floor wave');
  }
  s.waves = s.waves.filter(w => Math.abs(w.x) < 190);
  const open = targets(s);
  for (const b of h.shots)
    if (!b.dead)
      for (const [x, y, r, more] of open)
        if (Math.hypot(b.x - x, b.y - y) < r + (b.wide ?? 0)) {
          b.dead = true;
          s.hits++;
          s.events.push({ kind: 'hit', x: b.x, y: b.y, vx: b.vx, vy: b.vy, deep: more > 1 });
          if (!s.only) s.hp -= harm(h, b) * more;
          if (bare(s)) {
            s.lost += harm(h, b) * more;
            if (!bare(s)) s.open = Math.min(s.open, SLUMP.rises);
          }
          break;
        }
  if (s.hp <= 0) {
    const last = s.phase === PHASES.length - 1;
    if (last && linger) {
      s.last = true;
      return;
    }
    clear(s);
    if (last) {
      s.won = true;
      say(s, 'bossDie', 0, 80);
    } else {
      say(s, 'break', 0, 80);
      s.phase++;
      s.hp = PHASES[s.phase].hp;
      s.step = 0;
      s.bar = -1;
      s.open = 0;
      s.clean = true;
      s.over = false;
      s.change = 2;
      s.wait = 0.5;
      s.flat = [-1, -1];
    }
  }
}

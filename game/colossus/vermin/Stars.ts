// Three who drink the giant's blood and do something with it. Rules only, like Vermin.ts.
//   cantor   carries three drops of it round himself as a shield, throws them one by one, and has to come down to drink new ones
//            shoot past the drops or through them, and strike while he is bare
//   twin     two imps hold a thread of it between them and swing it: a skipping rope that turns faster and faster
//            jump when it comes round; kill one, and it pulls the other off its feet
//   glutton  opens a hole in space instead of a mouth: he, his shots and all that flies are drawn in, and then it spits
//            it takes a lot: run against it and feed it, for what it swallows hurts far more, and if it dies with its mouth open it takes the others with it
import { LEVELS, clamp, ease, touches, type Level, type Target } from '../../combat';
import type { Foe, Yard } from '../../enemies/Brood';
const { sin, cos, abs, sign, hypot, PI } = Math;
export const CANTOR = {
  high: 100,
  away: 108,
  sing: 1.7,
  /** seconds between two throws; the last part of it the drop is drawn back */
  gap: 0.62,
  back: 0.38,
  moons: 3,
  ring: 25,
  size: 5,
  speed: 215,
  drink: 0.7,
  low: 60,
};
export const TWIN = {
  half: 80,
  follow: 55,
  speed: 112,
  /** seconds of the first turn, how much shorter each is, and the shortest */
  turn: 1.9,
  faster: 0.95,
  least: 1.12,
  hand: 27,
  /** how far their hands rise and sink with it */
  heave: 6,
  high: 78,
  /** the thread hangs over his head and then whips down: 0 would be an even turn */
  whip: 0.11,
  /** seconds from the start of its sound to the slap in it */
  slap: 0.36,
  wide: 46,
  r: 3,
  stun: 1.6,
  rush: 96,
};
export const GLUTTON = {
  walk: 24,
  rest: 1.5,
  gape: 0.65,
  inhale: 2.5,
  full: 0.45,
  pull: 62,
  reach: 270,
  mouth: 24,
  spits: 4,
  blast: 170,
  /** What every shot down its throat is multiplied by, while it breathes in. */
  deep: 2.5,
};
export const STARS_HP = { cantor: 9, twin: 7, /* the big one of this road, and the rest hide behind it */ glutton: 66 };
export type Star = keyof typeof STARS_HP;
export const isStar = (k: string): k is Star => k in STARS_HP;
export const STARS_FIRST: Record<Star, string> = { cantor: 'sing', twin: 'walk', glutton: 'waddle' };
/** Where they can be hurt. */
export function gaze(f: Foe): [number, number, number, boolean] {
  return f.kind === 'cantor'
    ? [f.x, f.y, 13, true]
    : f.kind === 'twin'
      ? [f.x, f.y + 19, 14, true]
      : [f.x, f.y + GLUTTON.mouth, 18, true];
}
/** How many shots each of a cantor's drops still takes, two bits each. */
const FULL = 0b101010,
  left = (n: number, i: number) => (n >> (i * 2)) & 3;
/** The drops a cantor carries: which, where, and how far the next one is drawn back to be thrown. */
export function moons(f: Foe): { i: number; x: number; y: number; drawn: number }[] {
  const out: ReturnType<typeof moons> = [],
    next = f.mode === 'throw' ? [0, 1, 2].find(i => left(f.n, i)) : undefined;
  for (let i = 0; i < CANTOR.moons; i++) {
    if (!left(f.n, i)) continue;
    const drawn = i === next ? ease((f.t - CANTOR.gap + CANTOR.back) / CANTOR.back) : 0,
      a = f.from[0] + (i * PI * 2) / 3,
      r = CANTOR.ring + 13 * drawn;
    out.push({ i, x: f.x + cos(a) * r, y: f.y + sin(a) * r, drawn });
  }
  return out;
}
export interface Rope {
  /** along the road, above it, and towards the camera */
  points: [number, number, number][];
  /** in his plane and low: it hurts */
  bites: boolean;
  /** How hot and near it is: 0 on its way up behind him, 1 as it sweeps the ground. */
  heat: number;
  /** How near the ground it is on its way down, 0 to 1: its light gets there before it does. */
  falls: number;
}
/** How far round the thread has come, in radians: 0 over his head, PI at the ground. */
export const turned = (at: number) => PI * 2 * at - PI * 2 * TWIN.whip * sin(at * PI * 2);
/** The thread between two imps. The left one keeps the turn: from[0], 0 when it is over his head, half a turn when it sweeps the ground. It hurts for as long as it is seen to lie along the ground, and never else. */
export function rope(a: Foe, b: Foe): Rope {
  const k = turned(a.from[0]),
    up = cos(k),
    out = sin(k),
    hand = TWIN.hand + TWIN.heave * up,
    down = a.from[0] <= 0.5,
    points: Rope['points'] = [];
  for (let i = 0; i <= 14; i++) {
    const u = i / 7 - 1,
      belly = max0(1 - u * u) ** 0.55;
    points.push([
      a.x + ((b.x - a.x) * i) / 14,
      Math.max(1.5, hand + belly * up * (up > 0 ? TWIN.high : hand - 1)),
      belly * out * TWIN.wide,
    ]);
  }
  const falls = down ? ease((1 - up) / 2) : ease(1 - (a.from[0] - 0.5) / 0.08);
  return { points, bites: up < 0 && abs(out) < 0.5, heat: down ? 0.12 + 0.88 * falls : falls, falls };
}
const max0 = (v: number) => Math.max(0, v);
/** The other imp, if it is still there. */
export const mate = (f: Foe, foes: readonly Foe[]) => foes.find(q => q.id === f.n && !q.gone);
/** Dies while it breathes in: everything small falls into the hole after it. */
export function implode(f: Foe, w: Yard) {
  w.events.push({ kind: 'implode', x: f.x, y: f.y + GLUTTON.mouth });
  for (const q of w.foes)
    if (q !== f && !q.gone && hypot(q.x - f.x, q.y - f.y) < GLUTTON.blast && ((q.hp -= 9), (q.pain = 1), q.hp <= 0)) {
      q.gone = q.slain = true;
      w.events.push({ kind: 'enemyDie', x: q.x, y: q.y + 14 });
    }
}
export function shine(f: Foe, h: Target, w: Yard, dt: number) {
  const L = LEVELS[w.level as Level],
    say = (kind: string, x = f.x, y = f.y) => w.events.push({ kind, x, y }),
    go = (m: string) => {
      f.mode = m;
      f.t = 0;
    },
    dx = h.x - f.x,
    d = abs(dx),
    firm = (x: number) => w.floor(x, 1) !== -Infinity;
  if (f.kind === 'cantor') {
    if (!f.ground) {
      f.ground = true;
      f.n = FULL;
      f.vy = -sign(dx) || 1;
    } // vy: the side of him he hangs on
    const low = f.mode === 'drink',
      tx = h.x + f.vy * CANTOR.away,
      ty = low ? CANTOR.low : CANTOR.high + 9 * sin(f.from[0] * 0.7);
    f.vx += clamp((tx - f.x) * 1.7 - f.vx, -210 * dt, 210 * dt);
    f.vx = clamp(f.vx, -120, 120);
    if (low) f.vx *= 1 - 5 * dt;
    f.x += f.vx * dt;
    f.y += (ty - f.y) * dt * 2.6;
    f.dir = sign(dx) || f.dir;
    f.from[0] += dt * 2.3;
    if (f.mode === 'sing') {
      if (f.t > CANTOR.sing * (0.4 + 0.65 * L.rest) && d < 190) go('throw');
    } else if (f.mode === 'throw') {
      const q = moons(f)[0];
      if (!q) go('drink');
      else {
        if (f.t > CANTOR.gap - CANTOR.back && f.t - dt <= CANTOR.gap - CANTOR.back) say('moonDraw', q.x, q.y);
        if (f.t > CANTOR.gap * (w.level === 'normal' ? 1 : 0.85)) {
          const X = h.x - q.x,
            Y = h.y + 16 - q.y,
            l = hypot(X, Y) || 1;
          w.bolts.push({
            x: q.x,
            y: q.y,
            vx: (X / l) * CANTOR.speed,
            vy: (Y / l) * CANTOR.speed,
            r: 3.8,
            hp: 1,
            what: 'Thrown drop',
          });
          f.n &= ~(3 << (q.i * 2));
          f.t = 0;
          say('moonThrow', q.x, q.y);
        }
      }
    } else {
      const got = Math.floor((f.t - 0.5) / CANTOR.drink);
      for (let i = 0; i < CANTOR.moons; i++)
        if (got > i && !left(f.n, i) && f.t - dt <= 0.5 + (i + 1) * CANTOR.drink) {
          f.n |= 2 << (i * 2);
          say('moonFill');
        }
      if (got >= CANTOR.moons) {
        f.n = FULL;
        f.vy = -f.vy;
        go('sing');
      }
    }
    for (const q of moons(f)) {
      if (touches(h, q.x, q.y, CANTOR.size - 1.5)) h.blow(q.x, 'Circling drop');
      for (const b of h.shots)
        if (!b.dead && hypot(b.x - q.x, b.y - q.y) < CANTOR.size + 3) {
          b.dead = true;
          f.n -= 1 << (q.i * 2);
          say(left(f.n, q.i) ? 'hit' : 'moonPop', q.x, q.y);
          break;
        }
    }
    if (touches(h, f.x, f.y, 8)) h.blow(f.x, 'Cantor');
  } else if (f.kind === 'twin') {
    f.y = 0;
    const m = mate(f, w.foes);
    if (!m) {
      if (f.mode === 'walk') {
        go('pulled');
        f.vx = f.aim[0] * -70;
      }
      if (f.mode === 'pulled') {
        f.vx *= 1 - 3 * dt;
        if (firm(f.x + sign(f.vx) * 16)) f.x += f.vx * dt;
        if (f.t > TWIN.stun) go('rush');
        return;
      }
      f.dir = d > 8 ? sign(dx) : f.dir;
      f.vx += clamp(f.dir * TWIN.rush - f.vx, -230 * dt, 230 * dt);
      if (firm(f.x + sign(f.vx) * 16)) f.x += f.vx * dt;
      else f.vx = 0;
      f.from[1] += abs(f.vx) * dt;
      if (touches(h, f.x, f.y + 16, 8)) h.blow(f.x, 'Twin');
      return;
    }
    // The left one leads. aim[1]: the middle between them; vy: the length of this turn.
    const lead = f.x < m.x || (f.x === m.x && f.id < m.id),
      a = lead ? f : m,
      side = lead ? -1 : 1;
    if (lead) {
      if (!f.ground) {
        f.ground = m.ground = true;
        f.from[0] = m.from[0] = 0;
        f.vy = m.vy = TWIN.turn * (0.6 + 0.4 * L.warn);
        f.aim[1] = m.aim[1] = (f.x + m.x) / 2;
      }
      f.aim[1] += clamp(h.x - f.aim[1], -TWIN.follow * dt, TWIN.follow * dt);
      m.aim[1] = f.aim[1];
    }
    f.aim[0] = side;
    const goal = a.aim[1] + side * TWIN.half,
      step = clamp(goal - f.x, -TWIN.speed * dt, TWIN.speed * dt);
    if (firm(f.x + step + sign(step) * 12)) {
      f.x += step;
      f.from[1] += abs(step);
    }
    f.dir = -side;
    if (lead && m.x - f.x > TWIN.half * 1.55 && m.x - f.x < TWIN.half * 2.6) {
      const was = f.from[0];
      f.from[0] += dt / f.vy;
      const call = 0.5 - TWIN.slap / f.vy;
      if (was < call && f.from[0] >= call) say('ropeSwing', (f.x + m.x) / 2, 20);
      if (was < 0.5 && f.from[0] >= 0.5)
        for (let i = 2; i < 13; i += 2) say('ropeSlap', f.x + ((m.x - f.x) * i) / 14, 1);
      if (f.from[0] >= 1) {
        f.from[0] -= 1;
        f.vy = Math.max(TWIN.least * (0.55 + 0.45 * L.warn), f.vy * TWIN.faster);
      }
      m.from[0] = f.from[0];
      m.vy = f.vy;
      const r = rope(f, m);
      if (r.bites)
        for (const [x, y] of r.points.slice(1, -1))
          if (touches(h, x, y, TWIN.r)) {
            h.blow(x - h.vx, 'Skipping rope');
            break;
          }
    }
    if (touches(h, f.x, f.y + 16, 8)) h.blow(f.x, 'Twin');
  } else {
    f.y = 0;
    const mx = f.x + f.dir * 12,
      my = f.y + GLUTTON.mouth;
    if (f.mode === 'waddle') {
      f.dir = sign(dx) || 1;
      if (d > 70 && firm(f.x + f.dir * 26)) {
        f.x += f.dir * GLUTTON.walk * dt;
        f.from[0] += GLUTTON.walk * dt;
      }
      if (f.t > GLUTTON.rest * L.rest + 0.4 && d < 230) {
        go('gape');
        say('gluttonGape');
      }
    } else if (f.mode === 'gape') {
      if (f.t > GLUTTON.gape * L.warn) {
        go('inhale');
        say('gluttonPull');
      }
    } else if (f.mode === 'inhale') {
      const k = ease(f.t / 0.35);
      if (dx * f.dir > 0 && d < GLUTTON.reach)
        w.pull = (w.pull ?? 0) - f.dir * GLUTTON.pull * k * (w.level === 'normal' ? 1 : 1.12);
      for (const b of w.bolts) {
        const X = mx - b.x,
          Y = my - b.y,
          l = hypot(X, Y);
        if (l < 12) b.dead = true;
        else if (l < 200) {
          b.vx += (X / l) * 620 * dt;
          b.vy += (Y / l) * 620 * dt;
        }
      }
      for (const b of h.shots) {
        const X = mx - b.x,
          Y = my - b.y,
          l = hypot(X, Y);
        if (b.dead || b.vx === undefined || b.vy === undefined || l > 130 || l < 1) continue;
        const v = hypot(b.vx, b.vy),
          q = Math.min(1, 9 * dt * (1.4 - l / 130));
        b.vx += ((X / l) * v - b.vx) * q;
        b.vy += ((Y / l) * v - b.vy) * q;
      }
      if (f.t > GLUTTON.inhale) {
        go('full');
        say('gluttonFull');
      }
    } else if (f.mode === 'full') {
      if (f.t > GLUTTON.full * L.warn) {
        go('belch');
        say('gluttonSpit');
        const n = GLUTTON.spits + (w.level === 'normal' ? 0 : 1);
        for (let i = 0; i < n; i++)
          w.bolts.push({
            x: mx,
            y: my + 4,
            vx: f.dir * (62 + (i * 170) / (n - 1)),
            vy: 265 - i * 14,
            g: 430,
            r: 3.8,
            hp: 1,
            what: 'Vomited blood',
          });
      }
    } else if (f.t > 0.5) go('waddle');
    if (touches(h, f.x, f.y + 18, 14)) h.blow(f.x, 'Glutton');
  }
}

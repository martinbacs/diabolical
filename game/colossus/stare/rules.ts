// The stare, as rules only: no drawing, no clock, no chance. x along the halo, y above it.
// The giant's three eyes have torn open into one. What it looks at burns, and its pupil is the light of the place. The spires on the halo stand between it and him, and behind each of them lies a shadow.
// The idea: only a shadow is safe, and the shadows move when the pupil does. But it can only be hurt while it stares, and to hit it he must see it: then it sees him.
// A spire that he hides behind while it burns chars, and breaks the third time. So cover runs out, and where he hides now decides where he can hide later.
import { LEVELS, clamp, ease, harm, type Event, type Level, type Target } from '../../combat';
import { TILE } from '../shape';
import { EVERY, SPIRE } from './shape';
const { abs, max, min, sign, hypot, floor } = Math;
/** In seconds: how long it warms up with its pupil standing still, how long it burns, and how long a sweep takes. */
export const STARE = {
  warm: 1.05,
  burn: 0.75,
  rest: 1.5,
  sweep: 3.3,
  wide: 165,
};
/** How high above the halo its pupil stands, how fast it follows him while it only looks, and how large it is to shots. */
export const PUPIL = { y: 124, quick: 92, r: 19, hp: 60 };
/** How often a spire can shelter him. */
export const STANDS = 3;
/** How far apart its two pupils are in its second form. */
export const TWIN = 86;
export interface Spire {
  /** Its own number round the halo, and where it stands. */
  i: number;
  x: number;
  hp: number;
  /** Seconds since it was burned, or since it broke. */
  t: number;
  /** It leans a little, each its own way. */
  lean: number;
}
export type Kind = 'look' | 'stare' | 'sweep';
export class Stare {
  /** Where its pupil stands, along the halo. */
  x = 0;
  /** 0 it only looks, 1 as hot as it gets before it burns. */
  warm = 0;
  burn = 0;
  hp = PUPIL.hp;
  /** How far its pupil has split, 0..1. */
  split = 0;
  second = false;
  flinch = 0;
  kind: Kind = 'look';
  /** Seconds into what it does now. */
  t = 0;
  dir = 1;
  private count = 0;
  private scorched = new Set<number>();
  spires: Spire[] = [];
  constructor(readonly level: Level = 'normal') {
    for (let i = -6; i <= 6; i++)
      this.spires.push({
        i,
        x: (i + 0.5) * EVERY * TILE,
        hp: STANDS,
        t: 99,
        lean: [0.05, -0.08, 0.03, -0.04, 0.09][(i + 10) % 5],
      });
  }
  get pupils(): number[] {
    return this.split > 0.02 ? [this.x - TWIN * this.split, this.x + TWIN * this.split] : [this.x];
  }
  /** Is there a spire between one pupil and a point? Returns it. */
  cover(px: number, x: number, y: number): Spire | null {
    for (const s of this.spires) {
      if (s.hp <= 0) continue;
      const near = abs(x - s.x);
      const half = (h: number) => 5 + SPIRE.foot * (1 - clamp(h / SPIRE.high, 0, 1)) * 0.9;
      if (near < half(y) && y < SPIRE.high) return s;
      if ((s.x - px) * (s.x - x) >= 0) continue;
      const k = (s.x - px) / (x - px),
        h = PUPIL.y + (y - PUPIL.y) * k;
      if (h < SPIRE.high - 6) return s;
    }
    return null;
  }
  /** Does any of its light fall on him? */
  lit = (x: number, y: number) => this.pupils.some(p => !this.cover(p, x, y + 22) || !this.cover(p, x, y + 34));
  /** Tells it what to do next. */
  begin(kind: Kind, dir = this.dir) {
    this.kind = kind;
    this.t = 0;
    this.dir = dir;
    this.scorched.clear();
  }
  step(dt: number, h: Target, alive: boolean, events: Event[], own = true) {
    const say = (kind: string, x = h.x, y = h.y + 20) => events.push({ kind, x, y }),
      L = LEVELS[this.level],
      warm = STARE.warm * L.warn;
    const was = this.t;
    this.t += dt;
    this.flinch = max(0, this.flinch - dt * 2.2);
    for (const s of this.spires) s.t += dt;
    if (this.second) this.split = min(1, this.split + dt * 0.8);
    if (this.kind === 'look') {
      const d = h.x - this.x;
      this.x += sign(d) * min(abs(d), PUPIL.quick * dt * min(1, abs(d) / 40));
      this.warm = max(0, this.warm - dt * 2.5);
      this.burn = max(0, this.burn - dt * 4);
      if (own && this.t > STARE.rest * L.rest + 0.6) this.begin(this.count++ % 2 ? 'sweep' : 'stare', -this.dir);
      if (this.kind !== 'look') say('eyeNarrows', this.x, PUPIL.y);
      return;
    }
    const lasts = this.kind === 'sweep' ? STARE.sweep : STARE.burn;
    this.warm = ease(this.t / warm);
    const u = this.t - warm;
    if (was < warm && this.t >= warm) say('eyeBurns', this.x, PUPIL.y);
    this.burn = u < 0 ? 0 : clamp(u / 0.07, 0, 1) * (1 - ease((u - lasts) / 0.25));
    if (this.kind === 'sweep' && u > 0 && u < lasts) this.x += (this.dir * STARE.wide * 2 * dt) / lasts;
    /* who shelters him pays for it */
    if (u > 0 && u < lasts) {
      if (alive && this.lit(h.x, h.y) && h.blow(this.x, 'The gaze of the great eye')) say('scorched');
      for (const p of this.pupils) {
        const s = this.cover(p, h.x, h.y + 28);
        if (s && !this.scorched.has(s.i)) {
          this.scorched.add(s.i);
          s.hp--;
          s.t = 0;
          say(s.hp > 0 ? 'spireChars' : 'spireBreaks', s.x, 50);
        }
      }
    }
    if (this.hp > 0)
      for (const p of this.pupils)
        for (const s of h.shots)
          if (!s.dead && hypot(s.x - p, s.y - PUPIL.y) < PUPIL.r + (s.wide ?? 0)) {
            s.dead = true;
            say('hit', s.x, s.y);
            const before = floor((this.hp / PUPIL.hp) * 4);
            this.hp -= harm(h, s);
            if (floor((this.hp / PUPIL.hp) * 4) < before) this.flinch = 1;
            if (this.hp <= 0) {
              if (!this.second) {
                this.second = true;
                this.hp = PUPIL.hp;
                this.flinch = 1;
                this.begin('look');
                say('eyeSplits', p, PUPIL.y);
                return;
              }
              say('eyeDies', p, PUPIL.y);
            }
          }
    if (u > lasts + 0.25) this.begin('look');
  }
}

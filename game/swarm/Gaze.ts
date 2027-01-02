// The eye that sends the hordes. It opens when a part is over, looks for him, and each time it blinks something else looks out of it: what comes next. It loses, part by part, and that shows.
import { clamp, ease } from '../combat';
const { min, max, hypot, sin, cos, exp, abs } = Math;
/** What looks out of it. */
export const SHOW = {
  itself: 0,
  crawler: 1,
  skull: 2,
  teeth: 3,
  split: 4,
  all: 5,
  her: 6,
};
/** Its last seconds. shuts: one last slow blink, down by `down`. opens: and she sits in it. wide: it sees her itself. out: she breaks out of it. */
export const END = { shuts: 1.2, down: 1.55, opens: 1.95, wide: 2.14, hands: 2.7, out: 4.12, gone: 0.75 };
/** Seconds after the nuke until it can be heard that it hurt. */
const SMARTS = 1.15;
const VOICE = ['eyeOpen', 'eyeCrawler', 'eyeSkull', 'eyeTeeth', 'eyeSplit', 'eyeAll', 'eyeHer'];
/** Seconds. looks: how long it is an eye. shuts, held, opens: one blink. stays: how long each of the others looks out. closes: how long its lids take when it has sent them; then it is gone. */
export const LOOK = { snaps: 0.34, looks: 1.5, shuts: 0.09, held: 0.13, opens: 0.15, stays: 1.55, closes: 0.32 };
const TURN = LOOK.shuts + LOOK.held + LOOK.opens + LOOK.stays;
/** How long it has the field to itself. */
export const lasts = (shows: number[]) => LOOK.looks + shows.length * TURN;
/** The first time he meets it, nothing of this is quick. quiet: seconds he walks on an empty field. rises: how long something takes to come up under it, with its lid shut. lies: and lies there. cracks: the lid lets go a finger's width, and holds. opens: then it goes up, slowly. */
export const DAWN = { quiet: 4.2, rises: 3, lies: 0.9, cracks: 1.1, opens: 2.2 };
const LIDS = DAWN.rises + DAWN.lies,
  LOOSE = LIDS + DAWN.cracks;
/** How much longer it takes the first time, from its first point until it is as wide open as it otherwise is at once. */
export const SLOWLY = LOOSE + DAWN.opens - LOOK.snaps;
/** How far behind him it lies, so that he does not stand in its pupil. */
const BEHIND = 78;
export class Gaze {
  x = 0;
  z = 0;
  /** Seconds since it opened, or nothing if it is not there. */
  t = -1;
  /** How much later than usual it is awake. */
  private lead = 0;
  /** Seconds as its usual opening counts them, under 0 while it still wakes. */
  private get age() {
    return this.t - this.lead;
  }
  /** It comes up, and has not opened yet: how far, 0..1. */
  get dawns() {
    return this.lead && this.t >= 0 && this.age < LOOK.snaps ? clamp(this.t / DAWN.rises, 0, 1) : 0;
  }
  shows: number[] = [];
  /** How furious it is, 0..1. */
  rage = 0;
  seen = 0;
  private at = [0, 0];
  private to = [0, 0];
  private next = 0;
  private clock = 0;
  private was = 0;
  wide = 20;
  events: { kind: string; level?: number }[] = [];
  open(x: number, z: number, shows: number[], rage: number, slowly = false) {
    this.x = x;
    this.z = z - BEHIND;
    this.t = 0;
    this.shows = shows;
    this.rage = rage;
    this.was = 0;
    this.seen = slowly ? 0 : 1;
    this.at = [0, 0];
    this.next = 0.5;
    this.lead = slowly ? SLOWLY : 0;
    this.events.push({ kind: slowly ? 'eyeStir' : 'eyeOpen' });
    if (rage > 0) this.events.push({ kind: 'greatRage', level: min(1, 0.35 + 0.65 * rage) });
  }
  close() {
    this.t = this.burn = this.last = -1;
    this.torn = 0;
  }
  /** Seconds since the nuke went off over it, and then since the last of them was gone; how far it is torn; the feet that hold its rim. */
  private burn = -1;
  private last = -1;
  private torn = 0;
  private grips: number[] = [];
  /** The nuke burns it: it lay under him all the time. */
  hit(x: number, z: number) {
    if (this.burn < 0) {
      if (this.t < 0) {
        this.x = x;
        this.z = z - BEHIND;
        this.seen = 0;
      }
      this.burn = 0;
      this.shows = [];
      this.t = 99;
      this.rage = 1;
    }
  }
  /** Its end: seconds into it. It goes where she is. */
  end(at: number, x: number, z: number, torn: number, grips: [number, number, number][]) {
    if (this.last < 0) {
      this.t = 99;
      this.shows = [];
      this.rage = 1;
    }
    const was = this.last;
    this.last = at;
    const q = at < 0.9 ? 0.12 : 1;
    this.x += (x - this.x) * q;
    this.z += (z - this.z) * q;
    this.torn = torn;
    this.grips = grips.flat();
    for (const [s, kind] of [
      [END.shuts, 'eyeLast'],
      [END.opens, 'eyeHer'],
    ] as const)
      if (was < s && at >= s) this.events.push({ kind });
  }
  /** It has the field to itself. */
  get holds() {
    return this.t >= 0 && this.age < lasts(this.shows);
  }
  /** What looks out of it, for how long, and how far the lids are open. */
  private get now(): [number, number, number] {
    const t = this.age,
      c = this.last;
    if (c >= 0) {
      const o = 0.42 + 0.07 * sin(c * 31) * exp(-c * 1.5) - 0.05 * sin(c * 9);
      return c < END.shuts
        ? [0, 0, o]
        : c < END.down
          ? [0, 0, o * (1 - ease((c - END.shuts) / (END.down - END.shuts)))]
          : c < END.opens
            ? [6, 0, 0]
            : [
                6,
                c - END.opens,
                min(1.1, 1.1 * ease((c - END.opens) / 0.16)) -
                  0.1 * clamp((c - END.opens - 0.16) * 4, 0, 1) +
                  0.12 * this.torn,
              ];
    }
    if (this.burn >= 0)
      return [0, 0, max(0.1, 0.38 + 0.6 * exp(-this.burn * 5) + 0.1 * sin(this.burn * 37) * exp(-this.burn))];
    if (this.t < 0) return [0, 0, 0];
    if (!this.holds) {
      // It has sent them. What looked out last is shut in, and the eye is gone.
      const gone = t - lasts(this.shows);
      return [this.shows[this.shows.length - 1] ?? 0, TURN + gone, 1.05 * (1 - ease(min(1, gone / LOOK.closes)))];
    }
    const wide = 1.08 + 0.1 * this.rage;
    if (this.lead && t < LOOK.snaps) {
      const u = this.t,
        // A lid that has been shut for a very long time: it tears loose, falls back a little, and only then goes up.
        crack = 0.25 * ease(clamp((u - LIDS) / 0.22, 0, 1)) - 0.1 * ease(clamp((u - LIDS - 0.45) / 0.5, 0, 1));
      return [0, max(0, t), crack + (wide - crack) * ease(clamp((u - LOOSE) / DAWN.opens, 0, 1))];
    }
    if (t < LOOK.looks)
      return [
        0,
        t,
        t < 0.1
          ? (0.05 * t) / 0.1
          : t < LOOK.snaps
            ? 0.05 + (wide - 0.05) * ease((t - 0.1) / (LOOK.snaps - 0.1))
            : 0.96 + (wide - 0.96) * exp(-(t - LOOK.snaps) * 7),
      ];
    const u = (t - LOOK.looks) % TURN,
      i = Math.floor((t - LOOK.looks) / TURN),
      held = LOOK.shuts + LOOK.held;
    if (u < LOOK.shuts) return [i ? this.shows[i - 1] : 0, TURN + u, 1 - u / LOOK.shuts];
    if (u < held) return [this.shows[i], 0, 0];
    return [
      this.shows[i],
      u - held,
      u < held + LOOK.opens ? 1.06 * ease((u - held) / LOOK.opens) : 1 + 0.06 * exp(-(u - held - LOOK.opens) * 6),
    ];
  }
  step(dt: number, x: number, z: number, throb: number) {
    this.clock += dt;
    if (this.t < 0) {
      this.seen = max(0, this.seen - dt * 2);
      return;
    }
    this.t += dt;
    if (this.burn >= 0) {
      if (this.burn < SMARTS && this.burn + dt >= SMARTS) this.events.push({ kind: 'greatHurt' });
      this.burn += dt;
    }
    const goal =
      this.last >= 0
        ? max(0, 1 - max(0, this.last - END.out) / END.gone)
        : this.burn >= 0
          ? 1
          : this.holds || this.age < lasts(this.shows) + LOOK.closes
            ? 1
            : 0;
    this.seen =
      goal > this.seen ? min(goal, this.seen + dt * (this.holds ? 9 : 0.2)) : max(goal, this.seen - dt / 0.12);
    if (!goal && !this.seen) {
      this.t = -1;
      return;
    }
    if (this.dawns) this.seen = ease(this.dawns);
    // It lies still while he stays near. If he walks off it slides after him, under the field.
    if (this.last >= 0) {
      this.seen = min(goal, this.seen + dt * 2.5);
      this.at = [this.at[0] * 0.8, this.at[1] * 0.8];
      const c = this.last;
      this.wide =
        c < END.opens
          ? 8
          : max(
              40 * this.torn + 4,
              c < END.wide
                ? 9
                : c < END.hands - 0.14
                  ? 9 + 22 * ease((c - END.wide) / 0.16)
                  : 31 - 19 * ease((c - END.hands + 0.14) / 0.1),
            );
      return;
    }
    const X = x - this.x,
      Z = z - BEHIND - this.z,
      d = hypot(X, Z),
      far = d - 26;
    if (far > 0) {
      const v = (min(far * 5, 420) * dt) / d;
      this.x += X * v;
      this.z += Z * v;
    }
    // It does not follow him, it snaps to where he is, like something that hunts.
    if ((this.next -= dt) < 0) {
      this.next = 0.22 + 0.5 * abs(sin(this.clock * 7.3));
      const a = x - this.x,
        b = z - this.z,
        D = hypot(a, b) || 1,
        k = min(30, D * 0.35) / D;
      this.to = [a * k + 5 * sin(this.clock * 31), b * k * 0.6 + 3 * cos(this.clock * 23)];
    }
    const q = min(1, dt * 26);
    this.at = [this.at[0] + (this.to[0] - this.at[0]) * q, this.at[1] + (this.to[1] - this.at[1]) * q];
    // It draws together just before it turns into something else.
    const soon = this.holds && this.shows.length ? clamp((this.age - LOOK.looks + 0.55) / 0.4, 0, 1) : 0;
    this.wide += (21 - 7 * this.rage - 9 * soon + 1.5 * throb - this.wide) * min(1, dt * 14);
    for (const [i, n] of this.shows.entries()) {
      const a = LOOK.looks + i * TURN,
        b = a + LOOK.shuts + LOOK.held;
      if (this.was < a && this.age >= a) this.events.push({ kind: 'eyeShut' });
      if (this.was < b && this.age >= b) this.events.push({ kind: VOICE[n] });
    }
    if (this.lead)
      for (const [at, kind, level] of [
        [LIDS, 'eyeCrack', 0.7],
        [LOOSE, 'eyeOpen', 1],
      ] as const)
        if (this.t >= at && this.t - dt < at) this.events.push({ kind, level });
    this.was = this.age;
  }
  /** For the eye of the camera. still: nothing may tremble. */
  picture(still: boolean) {
    const [who, t, open] = this.now,
      tremor = still || who ? 0 : 0.012 * this.rage * sin(this.clock * 41);
    return {
      at: [this.x, this.z, 1, this.seen * (0.55 + 0.45 * clamp(this.t * 6, 0, 1))],
      lid: [max(0, open + tremor * open), who, t, this.rage],
      look: [...this.at, this.wide, this.torn],
      away: max(0, this.last - END.out),
      grips: this.grips,
    };
  }
}

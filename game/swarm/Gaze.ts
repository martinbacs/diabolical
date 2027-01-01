// The eye that sends the hordes. It opens when a part is over, looks for him, and each time it blinks something else looks out of it: what comes next. It loses, part by part, and that shows.
import { clamp, ease } from '../combat';
const { min, max, hypot, sin, cos, exp, abs } = Math;
/** What looks out of it. */ export const SHOW = { itself: 0, crawler: 1, skull: 2, teeth: 3, split: 4, all: 5, her: 6 };
/** Its last seconds. shuts: one last slow blink, down by `down`. opens: and she sits in it. wide: it sees her itself. out: she breaks out of it. */ export const END = { shuts: 1.2, down: 1.55, opens: 1.95, wide: 2.14, hands: 2.7, out: 4.12, gone: .75 };
/** Seconds after the nuke until it can be heard that it hurt. */ const SMARTS = 1.15;
const VOICE = ['eyeOpen', 'eyeCrawler', 'eyeSkull', 'eyeTeeth', 'eyeSplit', 'eyeAll', 'eyeHer'];
/** Seconds. looks: how long it is an eye. shuts, held, opens: one blink. stays: how long each of the others looks out. leaves: how long it takes to fade. */ export const LOOK = { snaps: .34, looks: 1.5, shuts: .09, held: .13, opens: .15, stays: 1.55, leaves: 1.1 };
const TURN = LOOK.shuts + LOOK.held + LOOK.opens + LOOK.stays; /** How long it has the field to itself. */ export const lasts = (shows: number[]) => LOOK.looks + shows.length * TURN;
/** How much of it is left while they fight, in the parts in which it watches. */ export const FAINT = .03;
/** How far behind him it lies, so that he does not stand in its pupil. */ const BEHIND = 78;
export class Gaze {
  x = 0; z = 0; /** Seconds since it opened, or nothing if it is not there. */ t = -1; shows: number[] = []; /** How furious it is, 0..1. */ rage = 0; /** It stays when they come, and watches. */ watches = false; seen = 0; private at = [0, 0]; private to = [0, 0]; private next = 0; private clock = 0; private was = 0; wide = 20; events: { kind: string; level?: number }[] = [];
  open(x: number, z: number, shows: number[], rage: number, watches = false) { this.x = x; this.z = z - BEHIND; this.t = 0; this.shows = shows; this.rage = rage; this.watches = watches; this.was = 0; this.seen = 1; this.at = [0, 0]; this.next = .5; this.events.push({ kind: 'eyeOpen' }); if (rage > 0) this.events.push({ kind: 'greatRage', level: min(1, .35 + .65 * rage) }); }
  /** It is there from the start and only watches. */ watch(x: number, z: number, rage: number) { this.open(x, z, [], rage, true); this.events.length = 0; this.t = 99; this.seen = 0; }
  close() { this.t = this.burn = this.last = -1; this.torn = 0; this.watches = false; }
  /** Seconds since the nuke went off over it, and then since the last of them was gone; how far it is torn; the feet that hold its rim. */ private burn = -1; private last = -1; private torn = 0; private grips: number[] = [];
  /** The nuke burns it. */ hit() { if (this.burn < 0) { this.burn = 0; this.shows = []; this.t = 99; this.rage = 1; this.watches = true; } }
  /** Its end: seconds into it. It goes where she is. */ end(at: number, x: number, z: number, torn: number, grips: [number, number, number][]) { if (this.last < 0) { this.t = 99; this.shows = []; this.rage = 1; } const was = this.last; this.last = at; const q = at < .9 ? .12 : 1; this.x += (x - this.x) * q; this.z += (z - this.z) * q; this.torn = torn; this.grips = grips.flat(); for (const [s, kind] of [[END.shuts, 'eyeLast'], [END.opens, 'eyeHer']] as const) if (was < s && at >= s) this.events.push({ kind }); }
  /** It has the field to itself. */ get holds() { return this.t >= 0 && this.t < lasts(this.shows); }
  /** What looks out of it, for how long, and how far the lids are open. */
  private get now(): [number, number, number] {
    const t = this.t, c = this.last; if (c >= 0) { const o = .42 + .07 * sin(c * 31) * exp(-c * 1.5) - .05 * sin(c * 9); return c < END.shuts ? [0, 0, o] : c < END.down ? [0, 0, o * (1 - ease((c - END.shuts) / (END.down - END.shuts)))] : c < END.opens ? [6, 0, 0] : [6, c - END.opens, min(1.1, 1.1 * ease((c - END.opens) / .16)) - .1 * clamp((c - END.opens - .16) * 4, 0, 1) + .12 * this.torn]; }
    if (this.burn >= 0) return [0, 0, max(.1, .38 + .6 * exp(-this.burn * 5) + .1 * sin(this.burn * 37) * exp(-this.burn))]; if (t < 0) return [0, 0, 0]; if (!this.holds) { const k = (this.clock * .9) % 6.3, b = k < .09 ? 1 - k / .09 : k < .3 ? (k - .09) / .21 : 1; const n = this.shows[this.shows.length - 1], gone = t - lasts(this.shows); return t < 90 && n && gone < (this.watches ? 1.1 : 99) ? [n, TURN + t - lasts(this.shows), gone > 1 && this.watches ? (1.1 - gone) * 10 : 1.05] : [0, 0, .86 * b * (t < 90 ? clamp((gone - 1.1) * 4, 0, 1) : 1)]; }
    const wide = 1.08 + .1 * this.rage; if (t < LOOK.looks) return [0, t, t < .1 ? .05 * t / .1 : t < LOOK.snaps ? .05 + (wide - .05) * ease((t - .1) / (LOOK.snaps - .1)) : .96 + (wide - .96) * exp(-(t - LOOK.snaps) * 7)];
    const u = (t - LOOK.looks) % TURN, i = Math.floor((t - LOOK.looks) / TURN), held = LOOK.shuts + LOOK.held; if (u < LOOK.shuts) return [i ? this.shows[i - 1] : 0, TURN + u, 1 - u / LOOK.shuts]; if (u < held) return [this.shows[i], 0, 0];
    return [this.shows[i], u - held, u < held + LOOK.opens ? 1.06 * ease((u - held) / LOOK.opens) : 1 + .06 * exp(-(u - held - LOOK.opens) * 6)];
  }
  step(dt: number, x: number, z: number, throb: number) {
    this.clock += dt; if (this.t < 0) { this.seen = max(0, this.seen - dt * 2); return; } this.t += dt; if (this.burn >= 0) { if (this.burn < SMARTS && this.burn + dt >= SMARTS) this.events.push({ kind: 'greatHurt' }); this.burn += dt; } const goal = this.last >= 0 ? max(0, 1 - max(0, this.last - END.out) / END.gone) : this.burn >= 0 ? 1 : this.holds ? 1 : this.watches ? FAINT : 0; this.seen = goal > this.seen ? min(goal, this.seen + dt * (this.holds ? 9 : .2)) : max(goal, this.seen - dt / LOOK.leaves); if (!this.holds && !this.watches && !this.seen) { this.t = -1; return; }
    // It lies still while he stays near. If he walks off it slides after him, under the field.
    if (this.last >= 0) { this.seen = min(goal, this.seen + dt * 2.5); this.at = [this.at[0] * .8, this.at[1] * .8]; const c = this.last; this.wide = c < END.opens ? 8 : max(40 * this.torn + 4, c < END.wide ? 9 : c < END.hands - .14 ? 9 + 22 * ease((c - END.wide) / .16) : 31 - 19 * ease((c - END.hands + .14) / .1)); return; }
    const X = x - this.x, Z = z - BEHIND - this.z, d = hypot(X, Z), far = d - 26; if (far > 0) { const v = min(far * 5, 420) * dt / d; this.x += X * v; this.z += Z * v; }
    // It does not follow him, it snaps to where he is, like something that hunts.
    if ((this.next -= dt) < 0) { this.next = .22 + .5 * abs(sin(this.clock * 7.3)); const a = x - this.x, b = z - this.z, D = hypot(a, b) || 1, k = min(30, D * .35) / D; this.to = [a * k + 5 * sin(this.clock * 31), b * k * .6 + 3 * cos(this.clock * 23)]; } const q = min(1, dt * 26); this.at = [this.at[0] + (this.to[0] - this.at[0]) * q, this.at[1] + (this.to[1] - this.at[1]) * q];
    // It draws together just before it turns into something else.
    const soon = this.holds && this.shows.length ? clamp((this.t - LOOK.looks + .55) / .4, 0, 1) : 0; this.wide += (21 - 7 * this.rage - 9 * soon + 1.5 * throb - this.wide) * min(1, dt * 14);
    for (const [i, n] of this.shows.entries()) { const a = LOOK.looks + i * TURN, b = a + LOOK.shuts + LOOK.held; if (this.was < a && this.t >= a) this.events.push({ kind: 'eyeShut' }); if (this.was < b && this.t >= b) this.events.push({ kind: VOICE[n] }); } this.was = this.t;
  }
  /** For the eye of the camera. still: nothing may tremble. */
  picture(still: boolean) { const [who, t, open] = this.now, tremor = still || who ? 0 : .012 * this.rage * sin(this.clock * 41); return { at: [this.x, this.z, 1, this.seen * (.55 + .45 * min(1, this.t * 6))], lid: [max(0, open + tremor * open), who, t, this.rage], look: [...this.at, this.wide, this.torn], away: max(0, this.last - END.out), grips: this.grips }; }
}

// The Unhallowed: a slender black-steel assassin, crowned with a broken halo of his own horns.
// His heart is a cell of cold light set in his spine, and the rifle fires his own pulse.
import type { Sprite } from '../../engine/renderer/Sprites';
import { HERO } from './sheet'; import type { Limbs, V } from './Limbs';
const { sin, cos, PI, hypot, min, max, abs, sign, round, floor } = Math;
/** hold: stand still and aim. down on its own: lie flat. aim: from the shoulder to the point a mouse or stick aims at; it takes the place of up, down and facing. */
export interface Keys { left?: boolean; right?: boolean; up?: boolean; down?: boolean; jump?: boolean; strike?: boolean; hold?: boolean; dash?: boolean; aim?: [number, number] | null }
/** Height above the feet that aiming is measured from. */ export const SHOULDER = 24;
export interface Shot { x: number; y: number; vx: number; vy: number; t: number; dead?: boolean }
/** World units per sculpture unit. He stands 40 tall to the top of the helm; the halo rises above that. */
const SIZE = .98, STRIDE = 50, RUN = 105, JUMP = 286, FALL = 620, SHOT = 330, TORSO_HIP = 20.6;
type State = 'free' | 'slide' | 'hurt' | 'dead';
const clip = (name: string, i: number) => { const [at, n] = HERO.clips[name]; return at + max(0, min(n - 1, floor(i))); };
export class Hero {
  x = -96; y = 0; vx = 0; vy = 0; dir = 1; fire = 0; shots: Shot[] = [];
  /** Height of the ground under a point, at or below y. A level replaces this; -Infinity is a pit. */ floor: (x: number, y: number) => number = () => 0;
  /** How far he may walk. Without it, the width of the screen. */ bounds: [number, number] | null = null; grounded = true;
  state: State = 'free'; /** seconds in this state */ since = 0; /** seconds left without being hurt */ safe = 0; prone = false;
  /** aim in steps of 22.5 degrees, -4 straight down to 4 straight up: wanted (a mouse lands between steps), and shown */ aim = 0; private shown = 0;
  private stride = 0; private air = 0; private open = false; private landed = 1; private held: Keys = {}; private want = 0; private mark: [number, number] | null = null;
  private tails = Array.from({ length: 2 }, () => Array.from({ length: 12 }, () => [-96, 32, -96, 32]));
  /** The part that can be hit: centre and half size. Horns, cloth and gun never count. */
  get box(): [number, number, number, number] { const low = this.prone || this.state === 'slide'; return low ? [this.x, this.y + 6, 5, 6] : !this.grounded && !this.open ? [this.x, this.y + 19, 5, 7] : [this.x, this.y + 14, 5, 11]; }
  /** A blow from the given side. Returns false while he cannot be hurt. */
  hit(from: number): boolean { if (this.safe > 0 || this.state === 'dead') return false; this.go('hurt'); this.safe = 1.6; this.vx = (sign(this.x - from) || -this.dir) * 90; this.vy = 120; this.grounded = false; this.open = true; this.prone = false; return true; }
  die() { if (this.state !== 'dead') { this.go('dead'); this.vx = -this.dir * 60; this.prone = false; this.open = true; } }
  /** Back on his feet, for a moment beyond harm. */ rise(x = this.x, y = this.y) { this.go('free'); this.safe = 2; this.tails.forEach(c => c.forEach(p => { p[0] += x - this.x; p[2] += x - this.x; p[1] += y - this.y; p[3] += y - this.y; })); this.x = x; this.y = y; this.vx = this.vy = 0; }
  private go(s: State) { this.state = s; this.since = 0; }
  update(dt: number, k: Keys, half: number, t: number) {
    const was = this.held, w = (k.right ? 1 : 0) - (k.left ? 1 : 0), v = (k.up ? 1 : 0) - (k.down ? 1 : 0), ground = this.grounded, free = this.state === 'free', tap = (n: keyof Keys) => !!k[n] && !was[n];
    this.held = { ...k }; this.since += dt; this.safe = max(0, this.safe - dt); this.want = tap('jump') ? .1 : max(0, this.want - dt);
    if (this.state === 'hurt' && this.since > .38) this.go('free'); if (this.state === 'slide' && this.since > .34) this.go('free');
    // Pointing at his own shoulder says nothing, so the last facing stays.
    this.mark = k.aim && hypot(...k.aim) > 4 ? [k.aim[0], k.aim[1]] : null; if (free) { if (k.aim) { if (abs(k.aim[0]) > 2) this.dir = sign(k.aim[0]); } else if (w) this.dir = w; }
    this.prone = free && ground && !!k.down && !w && !k.hold && !k.jump;
    if (free && ground && tap('dash')) { this.go('slide'); this.dir = w || this.dir; this.vx = this.dir * 235; this.prone = false; }
    const goal = this.state === 'dead' ? 0 : free && !this.prone && !(k.hold && ground) ? w * RUN : 0;
    this.vx += (goal - this.vx) * min(1, dt * (this.state === 'slide' ? 1.6 : free ? 14 : 4)); const [lo, hi] = this.bounds ?? [-half + 16, half - 16]; this.x = max(lo, min(hi, this.x + this.vx * dt));
    if (this.want > 0 && ground && (free || this.state === 'slide')) { this.vy = JUMP; this.grounded = false; this.want = 0; this.air = 0; this.open = false; this.prone = false; if (this.state === 'slide') this.go('free'); }
    // Asked from where he was, so he lands on a ledge he falls onto and passes one he jumps up through.
    const under = this.floor(this.x, this.y + .5);
    if (this.grounded) { if (under > this.y - 3) this.y = under; else { this.grounded = false; this.open = true; this.vy = 0; this.air = 0; this.prone = false; } }
    if (!this.grounded) { this.vy = max(-420, this.vy - FALL * dt); this.y += this.vy * dt; this.air += dt; if (this.vy <= 0 && this.y <= under) { this.y = under; this.vy = 0; this.grounded = true; this.landed = 0; this.air = 0; } } this.landed += dt;
    const flying = !this.grounded; if (flying && (k.strike || v)) this.open = true;
    // Eight directions. Up or down alone goes straight; with left or right, or while holding still on the ground looking down, it goes diagonal.
    this.aim = this.prone ? 0 : k.aim ? (this.mark ? Math.atan2(this.mark[1], abs(this.mark[0])) / (PI / 8) : this.aim) : v > 0 ? (w ? 2 : 4) : v < 0 ? (w || !flying ? -2 : -4) : 0;
    this.shown += max(-dt * 40, min(dt * 40, this.aim - this.shown));
    this.stride += this.vx * this.dir * dt / STRIDE;
    this.fire = max(0, this.fire - dt * 7); if (k.strike && free && this.fire < .1) this.shoot();
    this.shots = this.shots.filter(s => (s.t += dt, s.x += s.vx * dt, s.y += s.vy * dt, !s.dead && abs(s.x - this.x) < half * 2 + 40 && s.y > this.floor(s.x, s.y) - 4 && abs(s.y - this.y) < 230));
    this.cloth(dt, t);
  }
  private shoot() {
    this.fire = 1; const f = HERO.frames[clip(this.prone ? 'prone' : this.torso(false), this.prone ? 0 : round(this.aim) + 4)], [hx, hy] = this.prone ? [0, 0] : this.waist(), a = this.aim * PI / 8, mx = (hx + f[8]) * SIZE * this.dir, my = (hy + f[9]) * SIZE; let ux = cos(a) * this.dir, uy = sin(a);
    // From the muzzle through the very point aimed at, unless that point is too close to the gun to be meant.
    if (this.mark && !this.prone && hypot(...this.mark) > 55) { const X = this.mark[0] - mx, Y = this.mark[1] + SHOULDER - my, L = hypot(X, Y); ux = X / L; uy = Y / L; }
    this.shots.push({ x: this.x + mx, y: this.y + my, vx: ux * SHOT, vy: uy * SHOT, t: 0 });
  }
  /** Flickers while he cannot be hurt. */
  private get blink() { return this.safe > 0 && this.state === 'free' && floor(this.safe * 20) % 2 === 1; }
  private get running() { return this.grounded && abs(this.vx) > 24; }
  private torso(fire: boolean) { return (this.running ? 'lean' : 'aim') + (fire ? 'Fire' : ''); }
  private legs(t: number) { if (!this.grounded) return this.vy > 30 ? clip('rise', 0) : clip('fall', this.vy < -160 ? 1 : 0); if (this.running) return clip('run', (this.stride % 1 + 1) % 1 * 12); return this.landed < .09 ? clip('land', 0) : clip('stand', t * 3.2 % 4); }
  private last = 0;
  /** How far this frame's hips are from where the torso was carved. */
  private waist(): [number, number] { const f = HERO.frames[this.legs(this.last)]; return [f[6], f[7] - TORSO_HIP]; }
  /** Pose now, as sheet frames: one whole body, or legs and torso. */
  sprites(t: number, G: number, ox = 0): Sprite[] {
    this.last = t; const one = (frame: number, x = 0, y = 0): Sprite => ({ frame, x: ox + this.x + x * SIZE * this.dir, y: G + this.y + y * SIZE, z: 44, scale: SIZE, mirror: this.dir, glow: max(0, min(1, .74 + .16 * pulse(t) + this.fire * .4)) });
    if (this.state === 'dead') return [one(clip('death', [.12, .3, .46, .62, 1, 1.16].filter(q => this.since > q).length))];
    if (this.blink) return [];
    if (this.state === 'hurt') return [one(clip('hurt', this.since * 6))]; if (this.state === 'slide') return [one(clip('slide', this.since < .05 || this.since > .29 ? 0 : 1))];
    if (this.prone) return [one(clip('prone', this.fire > .45 ? 1 : 0))];
    if (!this.grounded && !this.open && this.air > .07 && this.vy > -250) return [one(clip('spin', this.air * 22 % 8), 0, 4)];
    const [x, y] = this.waist(); return [one(this.legs(t)), one(clip(this.torso(this.fire > .45), round(this.shown) + 4), x, y)];
  }
  // Two torn lengths of ash-grey cloth trail from his collar. They remember where he has been.
  private cloth(dt: number, t: number) {
    const low = this.prone || this.state === 'slide' || this.state === 'dead' && this.since > .6, deck = max(-1e4, this.floor(this.x, this.y + .5)), spin = !this.grounded && !this.open, bx = this.x - this.dir * (this.prone ? -2 : low ? 4 : this.running ? -2 : 2), by = this.y + (this.prone ? 13 : low ? 22 : spin ? 25 : 35.5);
    this.tails.forEach((c, j) => { c[0][0] = bx - this.dir * j * .5; c[0][1] = by - j * .4; const L = 3.1 - j * .5;
      for (let i = 1; i < c.length; i++) { const p = c[i], q = c[i - 1], ox = p[0], oy = p[1], wave = t * 2.6 - i * .75 + j * 2.1; p[0] += (p[0] - p[2]) * .9 + (-this.dir * (46 + 16 * j) + sin(wave) * 58 + sin(t * .9 + j) * 34) * dt * dt * 4; p[1] += (p[1] - p[3]) * .9 + (-120 + cos(wave * 1.13) * 60) * dt * dt * 4; p[2] = ox; p[3] = oy; const dx = p[0] - q[0], dy = p[1] - q[1], d = hypot(dx, dy) || 1; p[0] = q[0] + dx / d * L; p[1] = max(deck + .8, q[1] + dy / d * L); } });
  }
  /** Scarf, shots and muzzle fire, shifted sideways by ox. Also says where the light in his visor and rifle is. */
  build(r: Limbs, G: number, ox = 0) {
    r.n = 0; const d = this.dir; if (!this.blink) this.tails.forEach((c, j) => { for (let i = 1; i < c.length; i++) { const w = (n: number) => (.5 + .5 * sin(min(1, n / 5) * PI / 2)) * (1 - (n / 11) ** 2 * .8) - j * .1; r.part([ox + c[i - 1][0], G + c[i - 1][1], 30 - j], w(i - 1), [ox + c[i][0], G + c[i][1], 30 - j], w(i), 4); } });
    const a = this.aim * PI / 8, f = HERO.frames[clip(this.prone ? 'prone' : this.torso(false), this.prone ? 0 : round(this.aim) + 4)], [hx, hy] = this.prone ? [0, 0] : this.waist(), m: V = [ox + this.x + (hx + f[8]) * SIZE * d, G + this.y + (hy + f[9]) * SIZE, 60], ux = cos(a) * d, uy = sin(a);
    if (this.fire > .35 && this.state === 'free') { const k = this.fire; r.part([m[0] - ux * 3, m[1] - uy * 3, 62], 2.6 * k, [m[0] + ux * 9 * k, m[1] + uy * 9 * k, 62], .3, 6, 0, 1); for (const s of [1, -1]) r.part([m[0] - ux * 2, m[1] - uy * 2, 61], 1.3 * k, [m[0] + (ux * 3 - uy * 6 * s) * k, m[1] + (uy * 3 + ux * 6 * s) * k, 61], .2, 6, 0, 1); }
    // Each shot is one heartbeat: a hard core with two strands wound around it.
    for (const s of this.shots) { const L = hypot(s.vx, s.vy), x = s.vx / L, y = s.vy / L, X = ox + s.x, Y = G + s.y; r.part([X, Y, 52], 2, [X - x * 15, Y - y * 15, 50], .2, 6, 0, 1); for (let i = 0; i < 2; i++) { const q = s.t * 26 + i * PI, u = sin(q) * 3.2, v = sin(q - 1.2) * 3.2; r.part([X - x * 2 - y * u, Y - y * 2 + x * u, 51], .8, [X - x * 9 - y * v, Y - y * 9 + x * v, 51], .2, 6, 0, .8); } }
    const low = this.prone || this.state !== 'free' && this.state !== 'hurt'; return { slit: [ox + this.x + d * 3, G + this.y + (low ? 18 : 37), 60] as V, muzzle: m };
  }
}
/** Two quick beats, then a rest. */
export const pulse = (t: number) => { const f = t * 1.15 % 1, b = (c: number) => Math.exp(-(((f - c) / .06) ** 2)); return b(.12) + .7 * b(.32); };

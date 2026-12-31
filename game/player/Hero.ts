// The Unhallowed: a slender assassin in black living armour, lit from inside through its gills and cracks.
// His heart is a cell of cold light set in his spine, and the rifle fires his own pulse.
import type { Sprite } from '../../engine/renderer/Sprites';
import { HERO } from './sheet'; import type { Limbs, V } from './Limbs';
const { sin, cos, PI, hypot, min, max, abs, sign, round, floor } = Math;
/** strike and strike2: fire the first and the second weapon; both together plant him where he is. hold: stand still and aim. dash: slide, or dash in the air. down on its own: lie flat. aim: from the shoulder to the point a mouse or stick aims at; it takes the place of up, down and facing. */
export interface Keys { left?: boolean; right?: boolean; up?: boolean; down?: boolean; jump?: boolean; strike?: boolean; strike2?: boolean; hold?: boolean; dash?: boolean; sprint?: boolean; aim?: [number, number] | null }
/** Height above the feet that aiming is measured from. */ export const SHOULDER = 24;
/** What a hand can hold. gap: seconds between shots. */ export interface Weapon { name: string; gap: number; speed: number }
export const RIFLE: Weapon = { name: 'Rifle', gap: .13, speed: 330 };
export interface Shot { x: number; y: number; vx: number; vy: number; t: number; dead?: boolean }
/** World units per sculpture unit. He stands 40 tall. */
const SIZE = 1.05, STRIDE = 50, RUN = 105, SPRINT = 150, GLIDE = 134, JUMP = 286, FALL = 620, DROP = 760, CUT = 1250, DASH = 370, DASH_TIME = .16, SLIDE = 275, SLIDE_SAFE = .2, CRAWL = 34, TORSO_HIP = 20.6;
/** Share of the stamina bar that one slide or one air dash takes. */ export const COST = .4;
/** What a sprinting bounce takes. Most of it comes back before he lands. */ export const PUSH = .28;
/** Where the far rifle lies when he holds two, seen from the near one: along the barrel, and above it. As TWIN in tools/hero/poses.ts. */ const TWIN = [2.5, 6.4], TWIN_AIR = [8, 3.6];
/** Moves the arm with the rifle onto the middle of the somersault. */ const ARM: [number, number] = [3, -7];
type State = 'free' | 'slide' | 'dash' | 'hurt' | 'dead';
const clip = (name: string, i: number) => { const [at, n] = HERO.clips[name]; return at + max(0, min(n - 1, floor(i))); };
export class Hero {
  x = -96; y = 0; vx = 0; vy = 0; dir = 1; fire = 0; shots: Shot[] = [];
  /** Height of the ground under a point, at or below y. A level replaces this; -Infinity is a pit. */ floor: (x: number, y: number) => number = () => 0;
  /** How far he may walk. Without it, the width of the screen. */ bounds: [number, number] | null = null; grounded = true;
  state: State = 'free'; /** seconds in this state */ since = 0; /** seconds left without being hurt */ safe = 0; prone = false;
  /** aim in steps of 22.5 degrees, -4 straight down to 4 straight up: wanted (a mouse lands between steps), and shown */ aim = 0; private shown = 0;
  private stride = 0; private air = 0; private open = false; private landed = 1; private held: Keys = {}; private want = 0; private mark: [number, number] | null = null;
  /** Breath for sprinting, 0 to 1. */ stamina = 1; /** Ran it empty: no sprint until some of it is back. */ winded = false; sprinting = false; /** Above 0 for a moment after he asked for a slide or dash he had no breath for. */ refused = 0;
  /** Left and right hand. With nothing in the second he can't fire two. */ weapons: [Weapon, Weapon | null] = [RIFLE, RIFLE]; /** Firing both: he stands, or goes straight up and down. */ twin = false; /** the hand that fired last */ private hand = 0; private cool = [0, 0];
  private breath = 0; private rest = 0; private wantDash = 0; private armed = 0; /** his one dash in this jump is used */ private dashed = false; private trail = 0; /** in the air because he jumped */ private leap = false; /** in the air because the ground ended */ private edge = false; /** took off sprinting */ swift = false;
  /** which way he somersaults and dashes; his gun may point the other way */ private roll = 1; private dust: { x: number; y: number; vx: number; t: number }[] = [];
  /** The part that can be hit: centre and half size. Shoulders, blades and gun never count. */
  get box(): [number, number, number, number] { if (this.immune) return [this.x, -1e5, 0, 0]; const low = this.prone || this.state === 'slide'; return low ? [this.x, this.y + 6, 5, 6] : !this.grounded && !this.open ? [this.x, this.y + 19, 5, 7] : [this.x, this.y + 14, 5, 11]; }
  /** Nothing can touch him: all through an air dash, and in the first part of a slide. */
  get immune() { return this.state === 'dash' || this.state === 'slide' && this.since < SLIDE_SAFE; }
  /** A blow from the given side. Returns false while he cannot be hurt. */
  hit(from: number): boolean { if (this.safe > 0 || this.immune || this.state === 'dead') return false; this.go('hurt'); this.safe = 1.6; this.vx = (sign(this.x - from) || -this.dir) * 90; this.vy = 120; this.grounded = false; this.open = true; this.prone = this.leap = this.edge = this.sprinting = false; return true; }
  die() { if (this.state !== 'dead') { this.go('dead'); this.vx = -this.dir * 60; this.prone = false; this.open = true; } }
  /** Back on his feet, for a moment beyond harm. */ rise(x = this.x, y = this.y) { this.go('free'); this.safe = 2; this.stamina = 1; this.winded = this.dashed = this.leap = this.edge = this.swift = this.sprinting = false; this.x = x; this.y = y; this.vx = this.vy = 0; }
  /** Thrown up by whatever he landed on. He somersaults, and may dash again. With sprint held he pushes off: faster through the air, for some of his breath. */ bounce(up: number) { const k = this.held; this.swift = !!k.sprint && !this.winded && this.stamina > 0; if (this.swift) { this.stamina = max(0, this.stamina - PUSH); this.breath = .45; if (!this.stamina) this.winded = true; } if (this.state === 'slide' || this.state === 'dash') this.go('free'); this.vy = up; this.grounded = this.leap = this.edge = this.dashed = this.prone = this.open = false; this.air = 0; if (abs(this.vx) > 20) this.roll = sign(this.vx); this.puff(0, 3); }
  private go(s: State) { this.state = s; this.since = 0; }
  update(dt: number, k: Keys, half: number, t: number) {
    const was = this.held, way = (k.right ? 1 : 0) - (k.left ? 1 : 0), both = this.state === 'free' && !!k.strike && !!k.strike2 && !!this.weapons[1], w = both ? 0 : way, v = (k.up ? 1 : 0) - (k.down ? 1 : 0), ground = this.grounded, free = this.state === 'free', tap = (n: keyof Keys) => !!k[n] && !was[n];
    this.held = { ...k }; this.since += dt; this.safe = max(0, this.safe - dt); this.rest = max(0, this.rest - dt); this.refused = max(0, this.refused - dt); this.trail = this.immune ? 1 : max(0, this.trail - dt * 7); this.armed = (k.strike || k.strike2 && this.weapons[1]) && free ? .3 : max(0, this.armed - dt);
    // A press is remembered for a moment, so one that comes just before landing still counts.
    this.want = tap('jump') ? .12 : max(0, this.want - dt); this.wantDash = tap('dash') ? .12 : max(0, this.wantDash - dt);
    if (this.state === 'hurt' && this.since > .38) this.go('free'); if (this.state === 'slide' && this.since > .34) this.go('free');
    if (this.state === 'dash' && this.since > DASH_TIME) { this.go('free'); this.vx = this.roll * (this.swift ? GLIDE : RUN); }
    // Pointing at his own shoulder says nothing, so the last facing stays.
    this.mark = k.aim && hypot(...k.aim) > 4 ? [k.aim[0], k.aim[1]] : null; if (free) { if (k.aim) { if (abs(k.aim[0]) > 2) this.dir = sign(k.aim[0]); } else if (way) this.dir = way; }
    // Held down he lies flat, and left or right crawls. With keys alone, down while running aims down instead, so he has to lie down first.
    this.prone = free && ground && !both && !!k.down && (!w || !!k.aim || this.prone) && !k.hold && !k.jump;
    // One button: a slide on the ground, and once in every jump a level dash through the air.
    if (free && this.wantDash > 0 && !this.rest && (ground || !this.dashed) && this.stamina < COST) { this.wantDash = 0; this.refused = .3; }
    if (free && this.wantDash > 0 && ground && !this.rest) { this.spend(); this.roll = way || this.dir; this.go('slide'); this.wantDash = 0; this.dir = way || this.dir; this.vx = this.dir * SLIDE; this.prone = false; this.puff(-this.dir, 3); }
    else if (free && this.wantDash > 0 && !ground && !this.dashed && !this.rest) { this.spend(); this.go('dash'); this.wantDash = 0; this.dashed = true; this.leap = false; this.roll = way || this.dir; this.vx = this.roll * DASH; this.vy = 0; }
    this.move(dt, k, w); const [lo, hi] = this.bounds ?? [-half + 16, half - 16]; this.x = max(lo, min(hi, this.x + this.vx * dt));
    // Just after walking off an edge he can still jump.
    if (this.want > 0 && (free || this.state === 'slide') && (ground || !this.leap && !this.dashed && this.state === 'free' && this.air < .09 && this.edge)) { this.swift = this.sprinting; this.vy = this.swift ? JUMP + 15 : JUMP; this.grounded = false; this.want = 0; this.air = 0; this.open = false; this.leap = true; this.edge = false; this.prone = false; this.roll = sign(this.vx) * +(abs(this.vx) > 20) || w || this.dir; this.puff(0, 4); if (this.state === 'slide') this.go('free'); }
    // Asked from where he was, so he lands on a ledge he falls onto and passes one he jumps up through.
    const under = this.floor(this.x, this.y + .5);
    if (this.grounded) { if (under > this.y - 3) this.y = under; else { this.grounded = false; this.open = true; this.vy = 0; this.air = 0; this.prone = false; this.leap = false; this.edge = true; this.swift = this.sprinting; } }
    if (!this.grounded) {
      // Letting go of jump early ends the climb sooner. He comes down a little faster than he went up.
      if (this.state === 'dash') this.vy = 0; else this.vy = max(-420, this.vy - (this.vy <= 0 ? DROP : this.leap && !k.jump ? CUT : FALL) * dt);
      this.y += this.vy * dt; this.air += dt; if (this.vy <= 0 && this.y <= under) { if (this.vy < -200) this.puff(0, 4); if (this.state === 'dash') this.go('free'); this.y = under; this.vy = 0; this.grounded = true; this.landed = 0; this.air = 0; this.dashed = this.leap = this.edge = this.swift = false; }
    } this.landed += dt;
    const flying = !this.grounded; if (flying && this.state === 'free' && this.vx * this.roll < -30) this.roll = -this.roll;
    // Eight directions. Up or down alone goes straight; with left or right, or while holding still on the ground looking down, it goes diagonal.
    this.aim = this.prone ? 0 : k.aim ? (this.mark ? Math.atan2(this.mark[1], abs(this.mark[0])) / (PI / 8) : this.aim) : v > 0 ? (way ? 2 : 4) : v < 0 ? (way || !flying ? -2 : -4) : 0;
    this.shown += max(-dt * 40, min(dt * 40, this.aim - this.shown));
    this.stride += this.vx * this.dir * dt / (this.fast ? STRIDE * 1.3 : STRIDE);
    this.dust = this.dust.filter(d => (d.t += dt, d.x += d.vx * dt, d.vx *= 1 - 5 * dt, d.t < .34));
    this.fire = max(0, this.fire - dt * 7); this.pull(dt, k);
    this.shots = this.shots.filter(s => (s.t += dt, s.x += s.vx * dt, s.y += s.vy * dt, !s.dead && abs(s.x - this.x) < half * 2 + 40 && s.y > this.floor(s.x, s.y) - 4 && abs(s.y - this.y) < 230));
  }
  private spend() { this.stamina -= COST; this.breath = .45; this.rest = .5; /* never two in one breath, so there is always a moment when he can be hit */ }
  // Each hand keeps its own time. Fired together, they take turns.
  private pull(dt: number, k: Keys) {
    const c = this.cool, free = this.state === 'free', was = this.twin, [one, two] = this.weapons; c[0] = max(0, c[0] - dt); c[1] = max(0, c[1] - dt); this.twin = free && !!k.strike && !!k.strike2 && !!two; if (!free) return;
    if (this.twin && !was) { const late = c[0] <= c[1] ? 1 : 0; c[late] = max(c[late], c[1 - late] + this.weapons[late]!.gap / 2); }
    if (k.strike && c[0] <= 1e-6) { c[0] = one.gap; this.shoot(0, one); } if (k.strike2 && two && c[1] <= 1e-6) { c[1] = two.gap; this.shoot(1, two); }
  }
  /** Speed along the ground or through the air, and the breath that sprinting costs. */
  private move(dt: number, k: Keys, w: number) {
    const free = this.state === 'free', ground = this.grounded, on = this.sprinting; if (this.state === 'dash') return;
    this.sprinting = free && ground && !!k.sprint && !!w && !k.hold && !this.prone && !this.winded && this.stamina > 0;
    if (this.sprinting) { this.stamina = max(0, this.stamina - dt / 1.6); this.breath = .45; if (!this.stamina) this.winded = true; if (!on) this.puff(-w, 3); } else if (this.breath > 0) this.breath -= dt; else { this.stamina = min(1, this.stamina + dt / 1.7); if (this.stamina > .35) this.winded = false; }
    if (!free) { this.vx += -this.vx * min(1, dt * (this.state === 'slide' ? 1.6 : 4)); return; }
    const top = ground ? this.sprinting ? SPRINT : RUN : this.swift ? GLIDE : RUN, goal = k.hold && ground ? 0 : w * (this.prone ? CRAWL : top), turning = goal * this.vx < 0;
    if (turning && ground && abs(this.vx) > 80) this.puff(sign(this.vx), 2);
    // Turning is the quickest of all; in the air he keeps some of his swing when nothing is held.
    const rate = turning ? ground ? 2100 : 1150 : goal && abs(this.vx) > abs(goal) ? 700 : goal ? ground ? 950 : 800 : ground ? 1300 : this.twin ? 1300 : 480, gap = goal - this.vx; this.vx += sign(gap) * min(abs(gap), rate * dt);
  }
  private puff(d: number, n: number) { for (let i = 0; i < n; i++) this.dust.push({ x: this.x + (i - (n - 1) / 2) * 3, y: this.y, vx: d ? d * (40 + i * 22) : (i - (n - 1) / 2) * 42, t: i * .02 }); }
  /** Where the rifle is: the frame that holds it, and how far that frame is moved. */
  private barrel(fire: boolean): [string, number, number] { if (this.prone) return ['prone', 0, this.crawling ? 1.4 : 0]; if (this.curled) return [fire ? 'armFire' : 'arm', ...ARM]; if (this.twin) return [this.hand ? 'twinFar' : 'twinNear', ...this.waist()]; return [this.torso(fire), ...this.waist()]; }
  private muzzle(): [number, number] {
    let [n, x, y] = this.barrel(false); if (this.twin && !this.curled) n = 'twinFar'; const i = this.prone ? 0 : round(this.aim) + 4, f = HERO.frames[clip(n, i)];
    // The far rifle is not in the frame list: it always lies the same way from the near one.
    if (this.twin && this.hand) { const a = (i - 4) * PI / 8, [u, v] = this.curled ? TWIN_AIR : TWIN; x += u * cos(a) - v * sin(a); y += u * sin(a) + v * cos(a); } return [(x + f[8]) * SIZE * this.dir, (y + f[9]) * SIZE];
  }
  private shoot(hand: number, gun: Weapon) {
    this.fire = 1; this.hand = hand; const a = this.aim * PI / 8, [mx, my] = this.muzzle(); let ux = cos(a) * this.dir, uy = sin(a);
    // From the muzzle through the very point aimed at, unless that point is too close to the gun to be meant.
    if (this.mark && !this.prone && hypot(...this.mark) > 55) { const X = this.mark[0] - mx, Y = this.mark[1] + SHOULDER - my, L = hypot(X, Y); ux = X / L; uy = Y / L; }
    this.shots.push({ x: this.x + mx, y: this.y + my, vx: ux * gun.speed, vy: uy * gun.speed, t: 0 });
  }
  /** Flickers while he cannot be hurt. */
  private get blink() { return this.safe > 0 && this.state === 'free' && floor(this.safe * 20) % 2 === 1; }
  private get crawling() { return this.prone && abs(this.vx) > 6; }
  private get running() { return this.grounded && abs(this.vx) > 24; }
  /** Moving at sprinting speed, and forwards. */ private get fast() { return this.grounded && this.vx * this.dir > 118; }
  /** In the turning part of a somersault. */ private get curled() { return !this.grounded && !this.open && this.state === 'free' && this.air > .07 && this.vy > -290; }
  private torso(fire: boolean) { return (this.fast ? 'dive' : this.running ? 'lean' : 'aim') + (fire ? 'Fire' : ''); }
  private legs(t: number) { if (!this.grounded) return this.vy > 30 ? clip('rise', 0) : clip('fall', this.vy < -160 ? 1 : 0); if (this.running) return clip(this.fast ? 'sprint' : 'run', (this.stride % 1 + 1) % 1 * 12); return this.landed < .09 ? clip('land', 0) : clip('stand', t * 3.2 % 4); }
  private last = 0;
  /** How far this frame's hips are from where the torso was carved. */
  private waist(): [number, number] { const f = HERO.frames[this.legs(this.last)]; return [f[6], f[7] - TORSO_HIP]; }
  /** Pose now, as sheet frames: one whole body, or legs and torso. */
  sprites(t: number, G: number, ox = 0): Sprite[] {
    this.last = t; const one = (frame: number, x = 0, y = 0, d = this.dir, z = 44): Sprite => ({ frame, x: ox + this.x + x * SIZE * d, y: G + this.y + y * SIZE, z, scale: SIZE, mirror: d, glow: max(0, min(1, .74 + .16 * pulse(t) + this.fire * .4)) });
    if (this.state === 'dead') return [one(clip('death', [.12, .3, .46, .62, 1, 1.16].filter(q => this.since > q).length))];
    if (this.blink) return [];
    if (this.state === 'hurt') return [one(clip('hurt', this.since * 6))]; if (this.state === 'slide') return [one(clip('slide', this.since < .05 || this.since > .29 ? 0 : 1))];
    if (this.prone) return this.crawling && this.fire <= .45 ? [one(clip('crawl', (this.stride * STRIDE / 20 % 1 + 1) % 1 * 8))] : [one(clip('prone', this.fire > .45 ? 1 : 0), 0, this.crawling ? 1.4 : 0)];
    if (this.state === 'dash') return [one(clip('dash', 0), 0, 0, this.roll)];
    // The somersault never stops for a shot: the body turns with his flight, the rifle stays on the target.
    if (this.curled) { const i = this.air * 22 % 8; const q = round(this.shown), a = q * PI / 8, gun = (hand: number) => clip(this.fire > .45 && this.hand === hand ? 'armFire' : 'arm', q + 4), [u, v] = TWIN_AIR; return this.armed > 0 ? [...(this.twin ? [one(gun(1), ARM[0] + u * cos(a) - v * sin(a), ARM[1] + u * sin(a) + v * cos(a), this.dir, 34)] : []), one(clip('ball', i), 0, 4, this.roll), one(this.twin ? gun(0) : clip(this.barrel(this.fire > .45)[0], q + 4), ...ARM, this.dir, 50)] : [one(clip('spin', i), 0, 4, this.roll)]; }
    const [x, y] = this.waist(); return [one(this.legs(t)), one(clip(this.twin ? this.barrel(true)[0] : this.torso(this.fire > .45), round(this.shown) + 4), x, y)];
  }
  /** Shots and muzzle fire, shifted sideways by ox. Also says where the light in his visor and rifle is. */
  build(r: Limbs, G: number, ox = 0) {
    r.n = 0; const d = this.dir;
    const a = this.aim * PI / 8, [mx, my] = this.muzzle(), m: V = [ox + this.x + mx, G + this.y + my, 60], ux = cos(a) * d, uy = sin(a);
    if (this.fire > .35 && this.state === 'free') { const k = this.fire; r.part([m[0] - ux * 3, m[1] - uy * 3, 62], 2.6 * k, [m[0] + ux * 9 * k, m[1] + uy * 9 * k, 62], .3, 6, 0, 1); for (const s of [1, -1]) r.part([m[0] - ux * 2, m[1] - uy * 2, 61], 1.3 * k, [m[0] + (ux * 3 - uy * 6 * s) * k, m[1] + (uy * 3 + ux * 6 * s) * k, 61], .2, 6, 0, 1); }
    for (const q of this.dust) if (q.t > 0) { const u = q.t / .34, X = ox + q.x, Y = G + q.y + 1.5 + u * 5; r.part([X, Y, 47], 1.9 * (1 - u), [X + q.vx * .05, Y + 1.5, 47], 1.2 * (1 - u), 2); }
    // A dash tears three threads of his light out behind him, and they fade just after it.
    if (this.trail > 0) { const e = this.roll, k = this.trail; for (const [y, l, w] of this.grounded ? [[15, 26, .6], [9, 42, 1.1], [4, 30, .7]] : [[25, 32, .8], [19, 46, 1.2], [14, 28, .6]]) r.part([ox + this.x - e * 6, G + this.y + y, 36], w * k, [ox + this.x - e * (6 + l * k), G + this.y + y + 1, 34], .2, 6, 0, .75 * k); }
    // Each shot is one heartbeat: a hard core with two strands wound around it.
    for (const s of this.shots) { const L = hypot(s.vx, s.vy), x = s.vx / L, y = s.vy / L, X = ox + s.x, Y = G + s.y; r.part([X, Y, 52], 2, [X - x * 15, Y - y * 15, 50], .2, 6, 0, 1); for (let i = 0; i < 2; i++) { const q = s.t * 26 + i * PI, u = sin(q) * 3.2, v = sin(q - 1.2) * 3.2; r.part([X - x * 2 - y * u, Y - y * 2 + x * u, 51], .8, [X - x * 9 - y * v, Y - y * 9 + x * v, 51], .2, 6, 0, .8); } }
    const low = this.prone || this.state === 'slide' || this.state === 'dead'; return { slit: [ox + this.x + d * 3, G + this.y + (low ? 18 : 36), 60] as V, muzzle: m };
  }
}
/** Two quick beats, then a rest. */
export const pulse = (t: number) => { const f = t * 1.15 % 1, b = (c: number) => Math.exp(-(((f - c) / .06) ** 2)); return b(.12) + .7 * b(.32); };

// The player: a thin pilgrim with a living spine for a weapon. Built from limbs, posed on arcade frames.
const { sin, cos, PI, hypot, min, max, abs } = Math;
type V = [number, number, number];
export const MATS = ['#000000', '#15121c', '#6a5a4c', '#d8cdb0', '#3a0d12', '#17545c', '#5ff2ff', '#05040a'];
export class Limbs {
  data: Float32Array; n = 0; constructor(private cap = 400) { this.data = new Float32Array(cap * 12); }
  part(a: V, ra: number, b: V, rb: number, mat: number, rings = 0, glow = 0) { if (this.n < this.cap) this.data.set([...a, ra, ...b, rb, mat, (this.n * .618) % 1, rings, glow], this.n++ * 12); }
}
const knee = (a: V, b: V, l1: number, l2: number, s: number): V => { const dx = b[0] - a[0], dy = b[1] - a[1], L = hypot(dx, dy) || .01, d = min(L, l1 + l2 - .05), k = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(max(0, l1 * l1 - k * k)); return [a[0] + dx / L * k - dy / L * h * s, a[1] + dy / L * k + dx / L * h * s, (a[2] + b[2]) / 2]; };
/** One step of input. aim is a direction from the hero, for a mouse or a stick; without it up, down, left and right aim in eight directions. */
export interface Keys { left?: boolean; right?: boolean; up?: boolean; down?: boolean; jump?: boolean; strike?: boolean; aim?: [number, number] | null }
/** Height of the shoulder above the feet: every shot starts from here. */
export const SHOULDER = 20;
export class Penitent {
  /** Height of the ground under a point; -Infinity over a pit. */ floor: (x: number, y: number) => number = () => 0;
  /** Furthest left and right he may stand. Without it, the edges of the screen. */ bounds: [number, number] | null = null;
  grounded = true; x = -96; y = 0; vx = 0; vy = 0; dir = 1; stride = 0; fire = 0; /** Unit direction of the gun, y up. */ aim: [number, number] = [1, 0]; shots: { x: number; y: number; dx: number; dy: number; t: number; dead?: boolean }[] = [];
  private cloak = Array.from({ length: 4 }, () => Array.from({ length: 8 }, () => [-96, 20, 0, 0]));
  update(dt: number, k: Keys, half: number, t: number) {
    const w = (k.right ? 1 : 0) - (k.left ? 1 : 0); this.vx += (w * 105 - this.vx) * min(1, dt * 12); this.point(w, k); const [lo, hi] = this.bounds ?? [-half + 16, half - 16]; this.x = max(lo, min(hi, this.x + this.vx * dt));
    if (k.jump && this.grounded) this.vy = 286; const g = this.floor(this.x, this.y); this.vy -= 620 * dt; this.y = max(g, this.y + this.vy * dt); this.grounded = this.y === g; if (this.grounded && this.vy < 0) this.vy = 0;
    this.stride += abs(this.vx) * dt * .054; this.fire = max(0, this.fire - dt * 6); if (k.strike && this.fire < .1) { this.fire = 1; this.shots.push({ x: this.x + this.aim[0] * 17, y: this.y + SHOULDER + this.aim[1] * 17, dx: this.aim[0], dy: this.aim[1], t: 0 }); }
    this.shots = this.shots.filter(s => (s.t += dt, s.x += s.dx * 290 * dt, s.y += s.dy * 290 * dt, abs(s.x - this.x) < half * 2 + 8 && s.y > max(-60, this.floor(s.x, s.y)) && s.y < 200 && !s.dead));
    this.cloak.forEach((c, j) => { c[0][0] = this.x - this.dir * (1.5 + j * .5); c[0][1] = this.y + 24.5 - j * .8; for (let i = 1; i < c.length; i++) { const p = c[i], q = c[i - 1]; p[2] = (p[2] + (-this.dir * (10 + j * 5) + sin(t * 1.9 + i * .7 + j * 1.9) * 13 - this.vx * .15) * dt * 5) * .9; p[3] = (p[3] + (-30 + sin(t * 1.5 + i * .9 + j) * 15) * dt * 5) * .9; p[0] += p[2] * dt * 5; p[1] += p[3] * dt * 5; const dx = p[0] - q[0], dy = p[1] - q[1], d = hypot(dx, dy) || 1, L = 3.1 - j * .15; p[0] = q[0] + dx / d * L; p[1] = max((this.grounded ? this.y : -60) + 1, q[1] + dy / d * L); } });
  }
  private point(w: number, k: Keys) {
    const L = k.aim ? hypot(...k.aim) : 0;
    // Pointing straight at the hero's own shoulder says nothing, so the last direction stays.
    if (k.aim) { if (L > 3) { this.aim = [k.aim[0] / L, k.aim[1] / L]; if (abs(k.aim[0]) > 1) this.dir = k.aim[0] < 0 ? -1 : 1; } return; }
    if (w) this.dir = w; const v = (k.up ? 1 : 0) - (k.down ? 1 : 0), side = v && !w ? 0 : this.dir, l = hypot(side, v); this.aim = [side / l, v / l];
  }
  build(r: Limbs, t: number, G: number) {
    r.n = 0; const d = this.dir, run = min(1, abs(this.vx) / 50), air = !this.grounded, bob = air ? 0 : abs(sin(this.stride * PI)) * 1.5 * run + sin(t * 2) * .35 * (1 - run), y = G + this.y + bob, x = this.x, le = this.vx * .045 + d * .8;
    this.cloak.forEach((c, j) => { for (let i = 1; i < c.length; i++) r.part([c[i - 1][0], G + c[i - 1][1], 34 - j], 2.5 - i * .24, [c[i][0], G + c[i][1], 34 - j], 2.5 - (i + 1) * .27, j % 2 ? 4 : 1); });
    for (const s of [1, 0]) { const ph = this.stride * PI + s * PI, z = 42 + (s ? -4 : 4), hip: V = [x, y + 13, z], f: V = [x + sin(ph) * 7 * run + (s ? 2.6 : -2.8) * (1 - run) * d + (air ? (s ? -5 : 4) * d : 0), G + this.y + max(0, cos(ph)) * 4.5 * run + (air ? (s ? 5 : 1) : 0) + 1.2, z], k = knee(hip, f, 7, 6.6, -d); r.part(hip, 2, k, 1.35, 1, 3); r.part(k, 1.55, [f[0], f[1], z], .95, 2, 4); r.part(f, 1.2, [f[0] + d * 3, f[1] - .4, z], .6, 3); r.part([k[0] + d * .6, k[1], z + 1], 1.1, [k[0] + d * 1.8, k[1] + 1.7, z + 1], .25, 3); }
    const hipP: V = [x, y + 13, 42], ch: V = [x + le, y + 21.5, 42]; r.part(hipP, 1.9, [x + le * .5, y + 17, 42], 1.7, 2, 3); r.part([x + le * .5, y + 17, 42], 2.2, ch, 3.3, 1, 4);
    for (let i = 0; i < 4; i++) { const Y = y + 16 + i * 1.9; r.part([x + le * (.4 + i * .17) - d * 1.4, Y, 45], .8, [x + le * (.4 + i * .17) + d * 2.4, Y - .7, 46], .42, 3); r.part([x + le * (.4 + i * .17) - d * 2.4, Y + .3, 42], .9, [x + le * (.4 + i * .17) - d * 4.8, Y + 1.7, 41], .2, 3); }
    // helm: a vertebra with one burning slit
    const h: V = [x + le * 1.35 + d * .6, y + 27.4, 43]; r.part([h[0], h[1] + .9, 42], 2.9, [h[0] + d * .7, h[1] - 1.8, 43], 2, 3); r.part([h[0] - d * 1, h[1] + 2, 42], 1.7, [h[0] - d * 5.6, h[1] + 5.6, 41], .25, 3); r.part([h[0] + d * .3, h[1] + 3, 42], 1.1, [h[0] - d * .8, h[1] + 7.8, 41], .2, 3); r.part([h[0] + d * 1.9, h[1] + 1.5, 47], .62, [h[0] + d * 2.4, h[1] - 1.6, 47], .5, 6, 0, 1);
    // the weapon: a spine that bites down on light
    const kick = this.fire * 3, [ux, uy] = this.aim, a: V = [ch[0], ch[1] + .4, 46], g: V = [ch[0] + ux * (8.5 - kick), ch[1] - 1.9 * (1 - abs(uy)) + uy * (8.5 - kick) + sin(t * 2) * .3, 48], e = knee(a, g, 5.4, 5.2, d); r.part(a, 1.6, e, 1.2, 1, 3); r.part(e, 1.25, g, .9, 2, 3);
    // along the barrel, and out of its top side
    const on = (i: number, j: number, z: number): V => [g[0] + ux * i - uy * d * j, g[1] + uy * i + ux * d * j, z];
    for (let i = 0; i < 7; i++) { const X = i * 1.9 - 4, Y = .5 + sin(i * .8 + t * 2) * .2; r.part(on(X, Y, 49), 1.55 - i * .09, on(X + 1.1, Y, 49), 1.35 - i * .09, i % 2 ? 2 : 3); r.part(on(X, Y + .8, 48), .6, on(X - .9, Y + 2.5, 47), .15, 3); }
    const m = 10.4; r.part(on(m, 1.3, 49), .8, on(m + 3, 2.4 + kick * .3, 49), .15, 3); r.part(on(m, -.4, 49), .8, on(m + 3, -1.5 - kick * .3, 49), .15, 3); r.part(on(m, .5, 50), .55 + this.fire * 1.6, on(m + .8, .5, 50), .45 + this.fire * 1.4, 6, 0, 1);
    for (const s of this.shots) { const Y = G + s.y, w = sin(s.t * 40) * .7, at = (i: number, j: number, z: number): V => [s.x + s.dx * i - s.dy * j, Y + s.dy * i + s.dx * j, z]; r.part([s.x, Y, 52], 1.7, at(-13, w, 50), .2, 6, 0, 1); for (let i = 0; i < 2; i++) { const q = s.t * 26 + i * PI; r.part(at(-2, sin(q) * 3, 51), .7, at(-8, sin(q - 1.2) * 3, 51), .2, 6, 0, .8); } }
    return { slit: h, muzzle: on(m, 0, 60) };
  }
}

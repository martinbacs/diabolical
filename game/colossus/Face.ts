// Draws the fight at the head: the face beside him, its fingers, the demon from its eye and the pieces it bites off. The rules are in CrownFight.ts; nothing here decides anything.
import type { Mesh } from '../../engine/renderer/Deep'; import { Clear } from '../clear'; import { ease } from '../combat'; import * as Crown from './CrownFight'; import * as Giant from './giant'; import { add, onHalo, type V3 } from './space'; import { TILE } from './shape'; import type { Blood } from '../Blood';
const { sin, cos, atan2, acos, hypot, min, max, abs, exp } = Math; type P = [number, number];
const turn = ([x, y]: P, a: number): P => [x * cos(a) - y * sin(a), x * sin(a) + y * cos(a)];
/** A sculpture upright on the halo. a: how far it is turned in his plane; dir -1: mirrored. */
function stand(s: number, y: number, z: number, a: number, dir: number, k: number, x = 0): number[] { const q = onHalo(s), mix = (p: number, r: number): V3 => [q.t[0] * p + q.u[0] * r, q.t[1] * p + q.u[1] * r, q.t[2] * p + q.u[2] * r]; return Giant.place(add(add(add(q.p, q.t, x), q.u, y), q.n, z), mix(dir * cos(a), sin(a)), mix(-dir * sin(a), cos(a)), q.n, [k, k, k]); }

/** How the demon holds itself, from the place it stands, forward and up: hip, how far it leans, its head, both hooves and both claws. */
type Pose = [hx: number, hy: number, lean: number, head: number, ax: number, ay: number, bx: number, by: number, cx: number, cy: number, ex: number, ey: number];
const SIZE = 1.12, THIGH = 15 * SIZE, SHIN = 20.6 * SIZE, UPPER = 16 * SIZE, FORE = 27 * SIZE;
/** The two bones between a joint and what it reaches for. side: which way the middle joint points. */
function bones(from: P, to: P, a: number, b: number, side: number): [number, P, number] { const dx = to[0] - from[0], dy = from[1] - to[1], d = min(max(hypot(dx, dy), abs(a - b) + .5), (a + b) * .995), f = atan2(dx, dy) + side * acos(max(-1, min(1, (a * a + d * d - b * b) / (2 * a * d)))), knee: P = [from[0] + a * sin(f), from[1] - a * cos(f)]; return [f, knee, atan2(to[0] - knee[0], knee[1] - to[1])]; }
interface Bit { mesh: string; x: number; y: number; z: number; a: number }
export class Stalker {
  private pose: Pose = [0, 31, .4, 0, 8, 0, -8, 0, 14, 22, 6, 20]; private last = 0; private gait = 0; private bits: Bit[] = [];
  step(d: Crown.Demon, raking: boolean, t: number, dt: number) {
    this.gait += (d.x - this.last) * d.dir * .143; this.last = d.x; if (d.mode === 'dead') return; const g = this.gait, k = d.t, foot = (p: number, r: number, h: number): P => [r * cos(p), max(0, -h * sin(p))], breath = sin(t * 3.1), P0 = this.pose; let to: Pose;
    if (d.mode === 'crouch') to = raking ? [-9, 31 - 9 * k, .4 + .85 * k, .5 * k, -2, 0, -17, 0, 29 + sin(t * 60) * k, 2, 22 - sin(t * 60) * k, 2] : [-5 * k, 31 - 13 * k, .4 + .5 * k, .35 * k, 9, 0, -9, 0, 14 - 32 * k, 22 + 12 * k, 6 - 24 * k, 20 + 8 * k];
    else if (d.mode === 'leap' || d.mode === 'climb') { const up = d.mode === 'climb' || k < .5; to = up ? [0, 30, .55, .3, -6, 6, -15, 12, 24, 66, 14, 70] : [0, 30, .8, 0, 6, 4, -8, 8, 28, 8, 20, 4]; }
    else if (d.mode === 'run') { const [a, b] = foot(g * 1.1, 15, 12), [c, e] = foot(g * 1.1 + 3.6, 15, 12); to = [-7, 22 + 2.5 * sin(g * 2.2), 1.2, .75, a - 6, b, c - 6, e, 31, 1, 24, 1]; }
    else if (d.mode === 'rest') to = [-3, 20 + 1.5 * breath, 1.02 + .05 * breath, -.35, 6, 0, -10, 0, 21, 0, 13, 0];
    else { const [a, b] = foot(g, 11, 9), [c, e] = foot(g + 3.14, 11, 9), w = 5 * sin(g); to = [-1, 30.5 + abs(sin(g)) * 1.4 + .5 * breath, .42 + .03 * breath, .22, a, b, c, e, 17 + w, 23 + breath, 8 - w, 21 - breath]; }
    const q = 1 - exp(-dt * (d.mode === 'leap' || d.mode === 'run' ? 26 : 15)); this.pose = P0.map((v, i) => v + (to[i] - v) * q) as Pose;
    const [hx, hy, lean, head, ax, ay, bx, by, cx, cy, ex, ey] = this.pose, S = SIZE, hip: P = [hx, hy * S], on = (p: P): P => { const [x, y] = turn(p, -lean); return [hip[0] + x * S, hip[1] + y * S]; }, neck = on([12, 27]), arm = on([10, 23]), out: Bit[] = [];
    const leg = (x: number, y: number, z: number) => { const [a, knee, b] = bones(hip, [x, y], THIGH, SHIN, 1); out.push({ mesh: 'd-thigh', x: hip[0], y: hip[1], z, a }, { mesh: 'd-shin', x: knee[0], y: knee[1], z, a: b }); }, reach = (x: number, y: number, z: number) => { const [a, bow, b] = bones(arm, [x, y], UPPER, FORE, -1); out.push({ mesh: 'd-upper', x: arm[0], y: arm[1], z, a }, { mesh: 'd-claws', x: bow[0], y: bow[1], z, a: b }); };
    leg(ax, ay, 4); leg(bx, by, -4); reach(cx, cy, 7); reach(ex, ey, -7); out.push({ mesh: 'd-torso', x: hip[0], y: hip[1], z: 0, a: -lean }, { mesh: 'd-head', x: neck[0], y: neck[1], z: 0, a: -lean * .55 + head * .6 }); this.bits = out;
  }
  /** Dead, it comes apart at the joints and falls past the halo. */
  draw(d: Crown.Demon, keen: number): Mesh[] { const u = d.mode === 'dead' ? d.t : 0; if (u > 1.6) return []; const jerk = d.hurt * 1.4 * sin(d.hurt * 40); return this.bits.map((b, i) => { const vx = 85 * sin(i * 2.4 + .6), vy = 150 + 60 * cos(i * 1.7); return { mesh: b.mesh, model: stand(d.x, d.y + b.y + vy * u - 330 * u * u, b.z + 30 * u, b.a + u * 5 * sin(i * 3.3), d.dir, SIZE, d.dir * (b.x + jerk) + vx * u), tile: 40, own: .85, keen: u ? 0 : keen }; }); }
}

/** Where its face is: how far round the halo, how high, how near, and how it is turned. */
interface Look { s: number; y: number; z: number; yaw: number; pitch: number; roll: number; k: number; jaw: number }
/** Middle of each eye on its head, and how its slit is turned. */ const PITS: [V3, number, number][] = [[[-168, 45, 296], -.5, 1], [[168, 45, 296], .5, 1], [[0, 215, 312], Math.PI / 2, 1.16]];
export class Face {
  private stalker = new Stalker(); private chunks: { i: number; t: number; dir: number }[] = []; private was: boolean[] = []; private phase = -1; /** The eye that has burst, or -1. */ burst = -1; private t = 0;
  step(f: Crown.Fight, dt: number) {
    this.t += dt; if (this.phase < 0 ? f.phase > 0 : f.phase > 0 && this.phase === 0) this.burst = f.side < 0 ? 1 : 0; this.phase = f.phase; f.gone.forEach((g, i) => { if (g && this.was[i] === false) this.chunks.push({ i, t: 0, dir: f.side }); }); this.was = [...f.gone]; for (const c of this.chunks) c.t += dt; this.chunks = this.chunks.filter(c => c.t < 1.8);
    if (f.demon) this.stalker.step(f.demon, f.attacks.some(a => a.kind === 'rake'), this.t, dt);
  }
  /** end: seconds since it died. */
  private look(f: Crown.Fight, end: number): Look {
    const S = f.side, t = this.t, sunk = max(f.sunk, 1 - ease((f.t - .5) / 1.1), ease((end - .3) / 1.1)), pain = f.change > 0 ? ease(f.change / .8) * (1 - ease((f.change - 1.9) / .5)) : end > 0 ? 1 : 0, L = f.lunge, /** Hurt, it bows its head, so that the eye in its forehead comes down into the picture. */ bow = f.phase && !(this.old && f.phase === 1) ? (1 - L) * (f.phase === 1 ? ease(1 - f.change / 2.4) : 1) : 0, home = S * (300 - 34 * bow + 42 * f.rear + 7 * f.flinch), chew = L > .9 ? sin(t * 23) * 3 : 0;
    return { s: home + (Crown.lips(f) + S * REACH - home) * L, y: 200 - 62 * bow + 5 * sin(t * .9) + 26 * f.rear - 6 * L + chew + pain * 6 * sin(t * 41) - 520 * sunk, z: 60 - 10 * L, yaw: -S * (.75 - .03 * L + .05 * sin(t * .7) - .25 * pain), pitch: .15 + .16 * bow - .13 * L - .24 * f.rear - .05 * f.flinch - .3 * pain + .03 * sin(t * 1.1) + chew * .006, roll: -S * (.05 * sin(t * .6) + .12 * pain * sin(t * 13)), k: .45 + .05 * L, jaw: max(f.jaw, pain, .1 + .05 * sin(t * .8)) };
  }
  private on(q: Look, [x, y, z]: V3, low = 0): V3 { const cr = cos(q.roll), sr = sin(q.roll), cp = cos(q.pitch + low), sp = sin(q.pitch + low), cy = cos(q.yaw), sy = sin(q.yaw); x *= q.k; y *= q.k; z *= q.k; [x, y] = [x * cr - y * sr, x * sr + y * cr]; [y, z] = [y * cp - z * sp, y * sp + z * cp]; [x, z] = [x * cy + z * sy, z * cy - x * sy]; const h = onHalo(q.s); return add(add([h.p[0] + x, h.p[1] + y, h.p[2] + z], h.u, q.y), h.n, q.z); }
  /** The eye he can hurt, in the world. */ eye(f: Crown.Fight): V3 { const [[x, y, z]] = PITS[this.which(f)]; return this.on(this.look(f, 0), [x, y, z + 40]); }
  /** Which eye that is: the nearest at first; when that one is gone, the one in its forehead. */ which(f: Crown.Fight) { return f.phase === 0 ? f.side < 0 ? 1 : 0 : 2; }
  /** The hole where its eye was, once it burns. */ hole(f: Crown.Fight): V3 | null { return this.form(f) === 1 && this.burst >= 0 ? this.on(this.look(f, 0), [this.burst ? 184 : -184, 44, 250]) : null; }
  /** Between its teeth, in the world. */ mouth(f: Crown.Fight, end = 0): V3 { return this.on(this.look(f, end), [0, -150, 270]); }
  /** Which of its three faces it wears: whole, broken open where its eye burst, or naked horn and teeth. The new one shows once the picture is covered. */ form(f: Crown.Fight) { return f.phase - +(this.old && f.phase > 0); } /** The picture has not covered it yet. */ old = false;
  draw(f: Crown.Fight, clear: Clear, g: Blood, end: number): Mesh[] {
    const q = this.look(f, end), out: Mesh[] = [], t = this.t, bite = f.attacks.find(a => a.kind === 'bite'), axis = (low = 0): [V3, V3, V3] => { const o = this.on(q, [0, 0, 0], low); return ([[1, 0, 0], [0, 1, 0], [0, 0, 1]] as V3[]).map(a => { const p = this.on(q, a, low); return [p[0] - o[0], p[1] - o[1], p[2] - o[2]]; }) as [V3, V3, V3]; };
    if (q.y > -330) {
      const hot = min(1, .55 + .45 * f.heat + .4 * f.flinch), heat: Mesh['heat'] = [0, 1, 2].map(i => i === this.burst ? 0 : hot) as V3 & [number, number, number, number]; const form = this.form(f), bare = form === 2; heat![3] = form === 1 ? .62 + .1 * sin(t * 1.4) + .8 * max(0, f.jaw - .3) : .6; const up = Giant.place(this.on(q, [0, 0, 0]), ...axis()), flip = form === 1 && this.burst === 0 ? Giant.place(this.on(q, [0, 0, 0]), ...(([X, Y, Z]) => [[-X[0], -X[1], -X[2]], Y, Z] as [V3, V3, V3])(axis())) : up, low = Giant.place(this.on(q, Giant.HINGE), ...axis(q.jaw * .62)), head: Mesh[] = [[SKULLS[form], flip], ['fangs', up], ['jaw', low], ['tusks', low]].map(([mesh, model], i) => ({ mesh, model, heat, keen: .35, pale: bare && !(i % 2) ? .42 : form === 1 && !i ? -1 : 0 }) as Mesh);
      PITS.forEach(([c, a, k], i) => { if (bare && i < 2 || form && i === this.burst) return; if (bare) k *= 1.22; const dead = i === this.burst, [X, Y, Z] = axis(), r = dead ? 0 : a, target = i === this.which(f) && f.change <= 0 && !f.won, v = dead ? 0 : target ? .85 + .15 * sin(t * 5) : .3; head.push({ mesh: dead ? 'wound' : 'ball', model: Giant.place(this.on(q, c), add([X[0] * cos(r), X[1] * cos(r), X[2] * cos(r)], Y, sin(r)), add([Y[0] * cos(r), Y[1] * cos(r), Y[2] * cos(r)], X, -sin(r)), Z, [k, k, k]), heat: [v, v, v, .6], tile: 90, keen: target ? .5 : .1 }); });
      if (bite) { const u = bite.t - bite.warn; clear.threat(u < Crown.BITE.hurts ? ease(bite.t / .5) : .35, ...head.slice(0, 4)); if (u < 0) clear.shade([onHalo(Crown.middle(bite.lane)).p], 230 * -u / bite.warn, 40, ease(bite.t / .6)); }
      out.push(...head);
    }
    f.fingers.forEach((p, i) => {
      const dir = i < 3 ? -1 : 1; if (p.cut) { const u = p.cut; if (u < 1.5) { out.push({ mesh: 'digit', model: stand(p.x, -430 * u * u + 40 * u, 12 + 60 * u, -.9 * u * dir, dir, DIGIT), tile: 120 }); for (let j = 0; j < 11; j++) { const vx = 120 * sin(j * 2.4 + i) - dir * 20, vy = 150 + 90 * cos(j * 1.9); if (u < .9) g.drop(p.x + vx * u, 74 + vy * u - 300 * u * u, vx, vy - 600 * u, 3 + (j * 1.3) % 4, j + i * 11); } } return; }
      const [x, y] = Crown.nail(f, i), u = p.t - p.warn, live = p.on && u < Crown.STAB.hurts, near = live ? ease(p.t / .4) : 0, grow = p.on ? u < 0 ? ease(p.t / (p.warn * .5)) : 1 - ease((u - Crown.STAB.stuck * Crown.BEAT) / Crown.STAB.lift) : 0, end1 = end > 0 || f.sunk > 1 ? 400 * ease(end) : 0, m: Mesh = { mesh: 'digit', model: stand(x + p.hurt * 2.4 * sin(t * 90), y - end1, 0, (p.on ? .1 * max(0, y / 120) : 0) * dir, dir, .5 + (DIGIT - .5) * grow), tile: 120, keen: Crown.stuck(p) ? .22 + .6 * p.hurt : 0 };
      if (near) { clear.threat(near, m); if (u > -.75) clear.shade([onHalo(p.x).p], y, Crown.STAB.r + 5, near); } out.push(m);
    });
    const d = f.demon; if (d) { const now = d.mode === 'leap' || d.mode === 'run' ? 1 : d.mode === 'crouch' ? .55 + .45 * d.t : 0, body = this.stalker.draw(d, .3 + .7 * d.hurt); if (now) clear.threat(now, ...body); if (d.mode !== 'dead' && d.mode !== 'climb') clear.shade([onHalo(d.mode === 'leap' ? d.x : d.x).p], d.y, 20, .75); out.push(...body); if (d.mode === 'dead') for (let j = 0; j < 14; j++) { const u = d.t, vx = 150 * sin(j * 2.4), vy = 170 + 80 * cos(j * 1.9); if (u < 1) g.drop(d.x + vx * u, 34 + vy * u - 300 * u * u, vx, vy - 600 * u, 3 + (j * 1.7) % 5, j); } if (d.mode === 'run') for (let j = 0; j < 5; j++) { const u = (t * 3 + j * .2) % 1; g.drop(d.x - d.dir * (4 + 46 * u), 3 + 34 * u - 34 * u * u, -d.dir * 90, 60 - 120 * u, 2.6, j); } }
    for (const c of this.chunks) out.push({ mesh: 'halo', model: stand(c.i * TILE - 3 * TILE + TILE / 2, -26 - 330 * c.t * c.t, 20 + 30 * c.t, c.t * .9 * c.dir, 1, .8, -TILE * .4), tile: 120 });
    return out;
  }
}
const SKULLS = ['skull', 'skull-torn', 'skull-bare'];
/** From the front of its mouth to the middle of its head. */ export const REACH = 104; const DIGIT = .85;

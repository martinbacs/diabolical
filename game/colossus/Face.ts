// Draws the fight at the head: the face beside him, its fingers, the blood from its burst eye and the pieces it bites off. The rules are in CrownFight.ts; nothing here decides anything.
import type { Mesh } from '../../engine/renderer/Deep';
import { Clear } from '../clear';
import { ease } from '../combat';
import * as Crown from './CrownFight';
import * as Giant from './giant';
import { add, onHalo, type V3 } from './space';
import { TILE } from './shape';
import { stand } from './Stalker';
import type { Blood } from '../Blood';
import * as Turns from './Turns';
const { sin, cos, atan2, acos, hypot, min, max, abs, exp } = Math;
type P = [number, number];

/** Where its face is: how far round the halo, how high, how near, and how it is turned. */
interface Look {
  s: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  roll: number;
  k: number;
  jaw: number;
}
/** Middle of each eye on its head, and how its slit is turned. */
const PITS: [V3, number, number][] = [
  [[-168, 45, 296], -0.5, 1],
  [[168, 45, 296], 0.5, 1],
  [[0, 215, 312], Math.PI / 2, 1.16],
];
export class Face {
  private chunks: { i: number; t: number; dir: number }[] = [];
  private was: boolean[] = [];
  private phase = -1;
  /** The eye that has burst, or -1. */
  burst = -1;
  private t = 0;
  step(f: Crown.Fight, dt: number) {
    this.t += dt;
    if (this.phase < 0 ? f.phase > 0 : f.phase > 0 && this.phase === 0) this.burst = f.side < 0 ? 1 : 0;
    this.phase = f.phase;
    f.gone.forEach((g, i) => {
      if (g && this.was[i] === false) this.chunks.push({ i, t: 0, dir: f.side });
    });
    this.was = [...f.gone];
    for (const c of this.chunks) c.t += dt;
    this.chunks = this.chunks.filter(c => c.t < 1.8);
  }
  /** end: seconds since it died. */
  private look(f: Crown.Fight, end: number): Look {
    const S = f.side,
      t = this.t,
      B = this.blind,
      N = this.bare,
      up = N === null ? 0 : Turns.risen(N),
      sunk = max(f.sunk, 1 - ease((f.t - 0.5) / 1.1), ease((end - 0.3) / 1.1)),
      /** Hit, it sinks together; when its fire breaks out its head is thrown back, and comes down on him. */
      blow = B === null ? 0 : ease((B - Turns.BLIND) / 0.07) * (1 - ease((B - Turns.BLIND - 0.25) / 0.45)),
      slump = B === null ? 0 : ease(B / 0.5) * (1 - ease((B - Turns.BLIND) / 0.07)),
      pain =
        end > 0
          ? 1
          : max(
              blow,
              N === null
                ? 0
                : 0.7 * ease(N / 0.2) * (1 - ease((N - 0.8) / 0.3)) +
                    0.8 * ease((N - Turns.BARE) / 0.08) * (1 - ease((N - Turns.BARE - 0.35) / 0.4)),
            ),
      L = f.lunge,
      /** Hurt, it bows its head, so that the eye in its forehead comes down into the picture. */
      bow =
        f.phase && !(this.old && f.phase === 1)
          ? (1 - L) * (f.phase === 1 ? ease(1 - f.change / 2.4) : 1) * (1 - up)
          : 0,
      home = S * (322 - 10 * bow + 24 * f.rear + 7 * f.flinch),
      chew = L > 0.9 ? sin(t * 23) * 3 : 0;
    const mix = (a: number, b: number) => a + (b - a) * L;
    // At home it hangs behind the halo, so that it never hides him, and only its mouth comes over the edge when it bites.
    const q: Look = {
      s: mix(home, Crown.lips(f) + S * REACH),
      y:
        mix(140 - 46 * bow + 40 * f.rear, 128) +
        5 * sin(t * 0.9) +
        chew +
        pain * 6 * sin(t * 41) -
        520 * sunk -
        16 * slump +
        10 * blow,
      z: mix(-140, -45),
      yaw: -S * (0.66 - 0.03 * L + 0.05 * sin(t * 0.7) - 0.25 * pain),
      pitch:
        0.15 +
        0.16 * bow -
        0.13 * L -
        0.24 * f.rear -
        0.05 * f.flinch -
        0.3 * pain +
        0.03 * sin(t * 1.1) +
        0.2 * slump -
        0.12 * blow +
        chew * 0.006,
      roll: -S * (0.05 * sin(t * 0.6) + 0.12 * pain * sin(t * 13)),
      k: mix(0.45, 0.37),
      jaw: max(f.jaw, pain, 0.1 + 0.05 * sin(t * 0.8)),
    };
    // Naked, it stands for a moment in front of the sun, and nods down to him once its eye is open.
    if (up) {
      const k = (a: number, b: number) => a + (b - a) * up;
      q.s = k(q.s, this.sun[0]);
      q.y = k(q.y, this.sun[1]) + 9 * ease((N! - Turns.BARE) / 0.1);
      q.z = k(q.z, this.sun[2]);
      q.yaw = k(q.yaw, 0);
      q.pitch = k(q.pitch, 0.02 + 0.2 * ease((N! - 1.95) / 0.3));
      q.roll = k(q.roll, 0.05 * S);
      q.k = k(q.k, 0.62);
    }
    return q;
  }
  private on(q: Look, [x, y, z]: V3, low = 0): V3 {
    const cr = cos(q.roll),
      sr = sin(q.roll),
      cp = cos(q.pitch + low),
      sp = sin(q.pitch + low),
      cy = cos(q.yaw),
      sy = sin(q.yaw);
    x *= q.k;
    y *= q.k;
    z *= q.k;
    [x, y] = [x * cr - y * sr, x * sr + y * cr];
    [y, z] = [y * cp - z * sp, y * sp + z * cp];
    [x, z] = [x * cy + z * sy, z * cy - x * sy];
    const h = onHalo(q.s);
    return add(add([h.p[0] + x, h.p[1] + y, h.p[2] + z], h.u, q.y), h.n, q.z);
  }
  /** The eye he can hurt, in the world. */
  eye(f: Crown.Fight): V3 {
    const [[x, y, z]] = PITS[this.which(f)];
    return this.on(this.look(f, 0), [x, y, z + 40]);
  }
  /** Which eye that is: the nearest at first; when that one is gone, the one in its forehead. */
  which(f: Crown.Fight) {
    return f.phase === 0 ? (f.side < 0 ? 1 : 0) : 2;
  }
  /** The hole where its eye was, once it burns. */
  hole(f: Crown.Fight): V3 | null {
    return this.form(f) === 1 && this.burst >= 0 ? this.on(this.look(f, 0), [this.burst ? 184 : -184, 44, 250]) : null;
  }
  /** The same place, whatever face it wears: where its skin begins to burn off. */
  scar(f: Crown.Fight): V3 {
    return this.on(this.look(f, 0), [this.burst ? 184 : -184, 44, 250]);
  }
  /** A finger on its way to its burst eye, or lying over it: down from its brow, its nail below the hole. It trembles while it squeezes. */
  private get closing() {
    return this.blind === null ? 0 : Turns.clasp(this.blind);
  }
  private clasp(f: Crown.Fight, i: number, p: Crown.Finger): Mesh {
    const [rx, ry] = Crown.nail(f, i),
      dir = i < 3 ? -1 : 1,
      slot = Crown.hand(f).indexOf(i),
      q = onHalo(rx),
      h = onHalo(f.side * 180),
      k = max(p.hold, this.closing),
      w = this.hole(f) ?? add(q.p, q.u, ry),
      t = this.t,
      away = f.side,
      rest = add(add(q.p, q.u, ry), q.n, 0),
      shake = f.squeeze * 2.2 * sin(t * 60 + i) + p.hurt * 2.4 * sin(t * 90),
      over = add(
        add(add(w, h.t, away * (-31 + 21 * slot) + shake), h.u, -22 + 7 * abs(slot - 1) + 5 * f.squeeze),
        h.n,
        34 + 4 * slot,
      );
    const a = (-0.42 + 0.2 * slot) * k * dir,
      m = (p: number, r: number): V3 => [h.t[0] * p + h.u[0] * r, h.t[1] * p + h.u[1] * r, h.t[2] * p + h.u[2] * r],
      size = 0.5 + 0.22 * k,
      arc = 60 * sin(Math.PI * k),
      at: V3 = add(
        [rest[0] + (over[0] - rest[0]) * k, rest[1] + (over[1] - rest[1]) * k, rest[2] + (over[2] - rest[2]) * k],
        h.u,
        arc,
      );
    return {
      mesh: 'digit',
      model: Giant.place(at, m(dir * cos(a), sin(a)), m(-dir * sin(a), cos(a)), h.n, [size, size, size]),
      tile: 120,
      dim: 1 - 0.5 * k,
      keen: k > 0.6 ? 0.2 + 0.6 * p.hurt : 0,
    };
  }
  /** Between its teeth, in the world. */
  mouth(f: Crown.Fight, end = 0): V3 {
    return this.on(this.look(f, end), [0, -150, 270]);
  }
  /** Which of its three faces it wears: whole, broken open where its eye burst, or naked horn and teeth. The new one shows once the picture is covered. */
  form(f: Crown.Fight) {
    return f.phase - +(this.old && f.phase > 0);
  }
  /** Seconds into its change from the first to the second, and from the second to the third: Turns.ts. */
  blind: number | null = null;
  bare: number | null = null;
  /** Where it stands before the black sun: on the halo, over it, in front of it. */
  sun: V3 = [0, 150, 0];
  private get old() {
    return this.blind !== null && this.blind < Turns.SWAP.blind;
  }
  draw(f: Crown.Fight, clear: Clear, g: Blood, end: number): Mesh[] {
    const q = this.look(f, end),
      out: Mesh[] = [],
      t = this.t,
      bite = f.attacks.find(a => a.kind === 'bite'),
      axis = (low = 0): [V3, V3, V3] => {
        const o = this.on(q, [0, 0, 0], low);
        return (
          [
            [1, 0, 0],
            [0, 1, 0],
            [0, 0, 1],
          ] as V3[]
        ).map(a => {
          const p = this.on(q, a, low);
          return [p[0] - o[0], p[1] - o[1], p[2] - o[2]];
        }) as [V3, V3, V3];
      };
    if (q.y > -330) {
      const hot = min(1, 0.55 + 0.45 * f.heat + 0.4 * f.flinch),
        heat: Mesh['heat'] = [0, 1, 2].map(i => (i === this.burst ? 0 : hot)) as V3 & [number, number, number, number];
      const form = this.form(f),
        bare = form === 2;
      heat![3] =
        form === 1
          ? 0.62 +
            0.1 * sin(t * 1.4) +
            0.5 * f.squeeze +
            0.3 * min(1, f.bare * 3) +
            0.25 * f.flinch +
            0.8 * max(0, f.jaw - 0.3)
          : 0.6;
      const up = Giant.place(this.on(q, [0, 0, 0]), ...axis()),
        flip =
          form === 1 && this.burst === 0
            ? Giant.place(
                this.on(q, [0, 0, 0]),
                ...(([X, Y, Z]) => [[-X[0], -X[1], -X[2]], Y, Z] as [V3, V3, V3])(axis()),
              )
            : up,
        low = Giant.place(this.on(q, Giant.HINGE), ...axis(q.jaw * 0.62)),
        head: Mesh[] = [
          [SKULLS[form], flip],
          ['fangs', up],
          ['jaw', low],
          ['tusks', low],
        ].map(
          ([mesh, model], i) =>
            ({ mesh, model, heat, keen: 0.35, pale: bare && !(i % 2) ? 0.42 : form === 1 && !i ? -1 : 0 }) as Mesh,
        );
      PITS.forEach(([c, a, k], i) => {
        if ((bare && i < 2) || (form && i === this.burst)) return;
        if (bare) k *= 1.22;
        const dead = i === this.burst,
          [X, Y, Z] = axis(),
          r = dead ? 0 : a,
          target = f.phase !== 1 && i === this.which(f) && f.change <= 0 && !f.won,
          out =
            this.blind !== null && !dead
              ? ease(this.blind / 0.1) * (1 - ease((this.blind - 1.9) / 0.5))
              : this.bare !== null
                ? 1 - Turns.opened(this.bare)
                : 0,
          v = dead ? 0 : (target ? 0.85 + 0.15 * sin(t * 5) : this.bare !== null ? 1 : 0.3) * (1 - out);
        head.push({
          mesh: dead ? 'wound' : 'ball',
          model: Giant.place(
            this.on(q, c),
            add([X[0] * cos(r), X[1] * cos(r), X[2] * cos(r)], Y, sin(r)),
            add([Y[0] * cos(r), Y[1] * cos(r), Y[2] * cos(r)], X, -sin(r)),
            Z,
            [k, k, k],
          ),
          heat: [v, v, v, 0.6],
          tile: 90,
          keen: target ? 0.5 : 0.1,
        });
        // Only one eye watches him. The others are all but shut, under lids like stone, until their turn comes.
        const w = target || dead ? 1 : this.bare !== null ? Turns.opened(this.bare) : 0.2 + 0.8 * out;
        if (w < 1) {
          const turned = (v: V3, c1: number, u: V3, s1: number): V3 => add([v[0] * c1, v[1] * c1, v[2] * c1], u, s1),
            ex = turned(X, cos(r), Y, sin(r)),
            ey = turned(Y, cos(r), X, -sin(r)),
            shut = 0.5 * (1 - w) - 0.1 * w;
          for (const d of [1, -1]) {
            const g = d > 0 ? shut : -shut * 0.8,
              b: V3 = [ey[0] * d, ey[1] * d, ey[2] * d];
            head.push({
              mesh: 'lid',
              model: Giant.place(
                this.on(q, c),
                [ex[0] * d, ex[1] * d, ex[2] * d],
                turned(b, cos(g), Z, sin(g)),
                turned(Z, cos(g), b, -sin(g)),
                [k, k, k],
              ),
              tile: 90,
              dim: 0.8,
            });
          }
        }
      });
      // The old face over the new one, as far as it has not burnt away.
      const gone = this.bare === null ? 0 : Turns.burnt(this.bare);
      if (gone)
        (head.push({
          ...head[0],
          mesh: SKULLS[1],
          model:
            this.burst === 0
              ? Giant.place(
                  this.on(q, [0, 0, 0]),
                  ...(([X, Y, Z]) => [[-X[0], -X[1], -X[2]], Y, Z] as [V3, V3, V3])(axis()),
                )
              : up,
          pale: -1,
          cut: [184, 44, 250, gone],
        }),
          (head[0] = { ...head[0], cut: [this.burst === 0 ? -184 : 184, 44, 250, -gone] }));
      {
        // Skin like stone, and raw flesh where he can be hurt: the swollen lids round the eye that sees him, the torn socket, or its gums when it bites.
        const at: [number, number, number, number][] = [],
          ball = (p: V3, r: number) => at.push([...p, r * q.k]);
        if (f.change <= 0 && !f.won) {
          if (Crown.biting(f)) ball(this.on(q, [0, -140, 300]), 120);
          else if (f.phase === 1) ball(this.on(q, [this.burst ? 184 : -184, 44, 260]), 185);
          else {
            const e = this.which(f),
              [[x, y, z]] = PITS[e];
            ball(this.on(q, [x, y, z]), e === 2 ? 150 : 125);
          }
        }
        for (const m of head) {
          m.boss = 1;
          if (m.mesh !== 'ball') m.quick = { at, cold: 0.8, cord: 21 };
        }
      }
      if (bite) {
        const u = bite.t - bite.warn;
        clear.threat(u < Crown.BITE.hurts ? ease(bite.t / 0.5) : 0.35, ...head.slice(0, 4));
        if (u < 0) clear.shade([onHalo(Crown.middle(bite.lane)).p], (230 * -u) / bite.warn, 40, ease(bite.t / 0.6));
      }
      out.push(...head);
    }
    f.fingers.forEach((p, i) => {
      const dir = i < 3 ? -1 : 1;
      if (p.cut) {
        const u = p.cut;
        if (u < 1.5) {
          out.push({
            mesh: 'digit',
            model: stand(
              p.at[1] ? p.at[0] : p.x,
              p.at[1] * 0.8 - 430 * u * u + 40 * u,
              12 + 60 * u,
              -0.9 * u * dir,
              dir,
              DIGIT,
            ),
            tile: 120,
          });
          for (let j = 0; j < 11; j++) {
            const vx = 120 * sin(j * 2.4 + i) - dir * 20,
              vy = 150 + 90 * cos(j * 1.9);
            if (u < 0.9)
              g.drop(
                (p.at[1] ? p.at[0] : p.x) + vx * u,
                74 + p.at[1] * 0.3 + vy * u - 300 * u * u,
                vx,
                vy - 600 * u,
                3 + ((j * 1.3) % 4),
                j + i * 11,
              );
          }
        }
        return;
      }
      if (p.hold > 0.01 || (this.closing > 0.01 && Crown.hand(f).includes(i))) {
        out.push(this.clasp(f, i, p));
        return;
      }
      const [x, y] = Crown.nail(f, i),
        u = p.t - p.warn,
        live = p.on && u < Crown.STAB.hurts,
        near = live ? ease(p.t / 0.4) : 0,
        grow = p.on
          ? u < 0
            ? ease(p.t / (p.warn * 0.5))
            : 1 - ease((u - Crown.STAB.stuck * Crown.BEAT) / Crown.STAB.lift)
          : 0,
        end1 = end > 0 || f.sunk > 1 ? 400 * ease(end) : 0,
        m: Mesh = {
          mesh: 'digit',
          model: stand(
            x + p.hurt * 2.4 * sin(t * 90),
            y - end1,
            0,
            (p.on ? 0.1 * max(0, y / 120) : 0) * dir,
            dir,
            0.5 + (DIGIT - 0.5) * grow,
          ),
          tile: 120,
          keen: Crown.stuck(p) ? 0.22 + 0.6 * p.hurt : 0,
        };
      if (near) {
        clear.threat(near, m);
        if (u > -0.75) clear.shade([onHalo(p.x).p], y, Crown.STAB.r + 5, near);
      }
      out.push(m);
    });
    for (const c of this.chunks)
      out.push({
        mesh: 'halo',
        model: stand(
          c.i * TILE - 3 * TILE + TILE / 2,
          -26 - 330 * c.t * c.t,
          20 + 30 * c.t,
          c.t * 0.9 * c.dir,
          1,
          0.8,
          -TILE * 0.4,
        ),
        tile: 120,
      });
    return out;
  }
}
const SKULLS = ['skull', 'skull-torn', 'skull-bare'];
/** From the front of its mouth to the middle of its head. */
export const REACH = 77;
const DIGIT = 0.85;

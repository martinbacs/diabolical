// Three moving sketches of a new fight on the halo, in the game's own engine: ?a ?b ?c. start('a'), go(seconds), draw(). Nothing here is part of the game.
import type { Mesh } from '../../engine/renderer/Deep';
import { Renderer, type Frame, type Light, type Omen } from '../../engine/renderer/Renderer';
import { DEFAULTS } from '../../engine/renderer/settings';
import { CARVINGS, FILES as ALL } from '../../game/carvings';
import { Blood, flattenBlood } from '../../game/Blood';
import { colours } from '../../game/Encounter';
import { Marks } from '../../game/Marks';
import { clamp, ease } from '../../game/combat';
import { THEMES, lin } from '../../game/levels/themes';
import { Hero, type Keys } from '../../game/player/Hero';
import { Limbs } from '../../game/player/Limbs';
import { HERO } from '../../game/player/sheet';
import { drawShot } from '../../game/player/shots';
import * as Giant from '../../game/colossus/giant';
import { DEMON, Stalker, loose, type Demon } from '../../game/colossus/Stalker';
import { HALO_Y, RING, TILE, TILES } from '../../game/colossus/shape';
import { Camera, HEAD, add, mixShot, onHalo, type Shot, type V3 } from '../../game/colossus/space';
const { sin, cos, max, min, abs, exp, PI, hypot } = Math,
  ROUND = 2 * PI * RING;
const own = Object.fromEntries(
    Object.entries(
      import.meta.glob<string>(['../../assets/round/*.bin', '../../assets/stare/*.bin'], {
        eager: true,
        query: '?url',
        import: 'default',
      }),
    ).map(([p, u]) => [p.split('/').pop()!.replace('.bin', ''), u]),
  ),
  FILES = { ...Giant.FILES, ...own };
const q = new URLSearchParams(location.search),
  W = window as any,
  r = new Renderer(document.querySelector('canvas')!, CARVINGS, { ...ALL, ...FILES }, ['ledge', 'frame'], HERO),
  look = { ...DEFAULTS, lamp: 0 };
type Part = { at: number; keys: Keys };
const raised = <T,>(up: number, f: () => T): T => {
  HEAD[1] += up;
  const r = f();
  HEAD[1] -= up;
  return r;
};
const near = (t: number, a: number, b: number) => clamp((t - a) / (b - a), 0, 1),
  CLOSE: Shot = { half: 124, x: 0, y: 86, yaw: 0, pitch: 0.15, roll: 0 };
interface Seen {
  shot: Shot;
  cam: number;
  face: Giant.Head;
  heart: number;
  meshes: Mesh[];
  lights: Light[];
  halo: boolean;
  omen?: Omen;
  waves?: Frame['waves'];
  /** how far the head has heaved itself up */
  up?: number;
  fade: number;
  shake: number;
}
abstract class Sketch {
  t = 0;
  B = 0;
  hero = new Hero();
  cam = new Camera();
  G = new Blood(400);
  private limbs = new Limbs();
  private foes = new Limbs();
  private marks = new Marks(300);
  abstract long: number;
  abstract keys(t: number): Keys;
  abstract move(dt: number): void;
  abstract see(): Seen;
  was = 0;
  constructor() {
    this.hero.sight = 420;
    this.hero.bounds = [-210, 210];
  }
  now = (at: number) => this.t >= at && this.was < at;
  on = (x: number, y: number, z = 0): V3 => {
    const q = onHalo(x + this.B);
    return add(add(q.p, q.u, y), q.n, z);
  };
  show = (x: number, y: number, z = 0) => this.cam.see(this.on(x, y, z));
  aimAt(x: number, y: number): [number, number] {
    return [x - this.hero.x, y - this.hero.y - 24];
  }
  put(
    mesh: string,
    x: number,
    y: number,
    z: number,
    o: { lean?: number; tip?: number; k?: number; mirror?: boolean } = {},
    more: Partial<Mesh> = {},
  ): Mesh {
    const s = onHalo(x + this.B),
      { lean = 0, tip = 0, k = 1 } = o,
      m = o.mirror ? -1 : 1;
    /* lean: in his plane. tip: inwards, towards the head */
    let u: V3 = add([s.u[0] * cos(tip), s.u[1] * cos(tip), s.u[2] * cos(tip)], s.n, -sin(tip)),
      n: V3 = add([s.n[0] * cos(tip), s.n[1] * cos(tip), s.n[2] * cos(tip)], s.u, sin(tip));
    const t: V3 = add([s.t[0] * cos(lean), s.t[1] * cos(lean), s.t[2] * cos(lean)], u, -sin(lean)),
      u2: V3 = add([u[0] * cos(lean), u[1] * cos(lean), u[2] * cos(lean)], s.t, sin(lean));
    return {
      mesh,
      model: Giant.place(this.on(x, y, z), t, u2, n, [k * m, k, k]),
      tile: 60,
      ...more,
    };
  }
  bentAt(mesh: string, world: number, y: number, more: Partial<Mesh> = {}): Mesh {
    return {
      mesh,
      model: Giant.place([world, HEAD[1] + HALO_Y + y, 0]),
      bend: [2, RING, HEAD[0], HEAD[2]],
      tile: 90,
      ...more,
    };
  }
  ring(turn: number, y: number, more: Partial<Mesh> = {}): Mesh[] {
    return Array.from({ length: TILES }, (_, i) => this.bentAt('halo', i * TILE + turn, y, { tile: 120, ...more }));
  }
  step(dt: number) {
    this.was = this.t;
    this.t += dt;
    this.move(dt);
    this.hero.update(dt, this.keys(this.t), 300, this.t);
  }
  frame(): Frame {
    const h = this.hero,
      t = this.t,
      m = this.marks,
      F = this.foes,
      T = THEMES.giant,
      C = colours('giant');
    m.clear();
    this.G.clear();
    F.n = 0;
    const s = this.see(),
      at = onHalo(s.cam + this.B);
    this.cam.aim(at, s.shot, 16 / 9);
    /* again: now with the camera where it is */
    this.G.clear();
    const S = this.see(),
      cam = this.cam,
      g = h.build(this.limbs, 0, 0);
    for (const q of h.shots) drawShot(this.limbs, q, 0, 0);
    const sprites = h.sprites(t, 0, 0),
      win = Giant.sunAt(cam),
      k0 = 108 / S.shot.half,
      l = S.lights,
      meshes = [...raised(S.up ?? 0, () => Giant.head(S.face, S.heart)), ...Giant.OTHERS, Giant.body(0.8), ...S.meshes];
    const q0 = this.show(h.x * 0.4, 190);
    l.push(
      {
        at: [clamp(win[0], -190, 190), clamp(win[1], 40, 260), -200],
        range: 640,
        color: lin(T.key),
        k: win[1] > 900 ? 0.8 : 2.4,
        air: 0.0001,
      },
      {
        at: [-190, 235, 150],
        range: 420,
        color: lin('#ecd8cc'),
        k: 2.9,
        air: 0.005,
      },
      { at: [230, 60, 60], range: 360, color: lin(T.fill), k: 1.5, air: 0.02 },
      {
        at: [q0.x + 20, q0.y, 130],
        range: 260,
        color: lin('#ffdcc4'),
        k: k0 < 0.4 ? 0 : 1.9,
        air: 0.005,
      },
      raised(S.up ?? 0, () => Giant.breath(cam, S.face, S.heart * (S.shot.half > 200 ? 0.45 : 1), t)),
    );
    for (const L of [this.limbs, F]) {
      const d = L.data;
      for (let i = 0; i < L.n * 12; i += 4) {
        if (i % 12 === 8) continue;
        const q = this.show(d[i], d[i + 1]);
        d[i] = q.x;
        d[i + 1] = q.y;
        d[i + 2] *= q.k;
        d[i + 3] *= q.k;
      }
    }
    const a = m.data;
    for (let i = 0; i < m.n * 8; i += 8) {
      const q = this.show(a[i + 1], a[i + 2]);
      if (a[i] === 3) {
        const e = this.show(a[i + 4], a[i + 5]);
        a[i + 4] = e.x;
        a[i + 5] = e.y;
      }
      a[i + 1] = q.x;
      a[i + 2] = q.y;
      a[i + 3] *= q.k;
    }
    flattenBlood(
      this.G,
      (x, y) => this.show(x, y),
      () => 0,
    );
    for (const s of sprites) {
      const q = this.show(s.x, s.y);
      s.x = q.x;
      s.y = q.y;
      s.scale *= q.k;
      s.z *= min(1.4, q.k);
    }
    const eye = this.show(g.slit[0] + h.dir * 9, g.slit[1]);
    l.unshift({
      at: [eye.x, eye.y, 66],
      range: max(30, 62 * k0),
      color: lin('#59e6ff'),
      k: 0.8 * (k0 < 0.3 ? 2.4 : 1),
      air: k0 < 0.3 ? 0.6 : 0.18,
    });
    if (l.length > 8) l.length = 8;
    const f = this.show(h.x, h.y + 24);
    return {
      marks: m,
      blood: this.G,
      time: t,
      cam: 0,
      ground: -9999,
      pieces: [],
      limbs: this.limbs,
      foes: F,
      sprites,
      lights: l,
      colours: { ...C, win },
      hurt: 0,
      beat: 0,
      focus: [f.x, f.y],
      calm: 0.12,
      ash: 1,
      scene: Giant.scene(cam, meshes),
      fade: S.fade,
      omen: S.omen,
      waves: S.waves,
      shake: [sin(t * 91) * S.shake, cos(t * 73) * S.shake * 0.6],
    } as Frame;
  }
}
const at = (t: number, list: [number, number, Keys][]) =>
  Object.assign({}, ...list.filter(([a, b]) => t >= a && t < b).map(l => l[2])) as Keys;
const fire = lin(THEMES.giant.blood!);

/** A: the halo turns, and what sticks out of the head sweeps over it. */
class Mill extends Sketch {
  long = 14.5;
  /* the same places in the world every time round */
  LOW = -650;
  HIGH = 470;
  PILLARS = [-8, -150, 168];
  NAIL = 96;
  v = 330;
  stop = -1;
  broke = -1;
  cut = -1;
  constructor() {
    super();
    this.B = -1180;
    this.hero.x = -70;
    this.hero.dir = 1;
    this.hero.floor = (x, y) => (this.broke < 0 && abs(x - this.PILLARS[0]) < 31 && y >= 57 ? 58 : 0);
  }
  way(world: number) {
    /* from him to a place in the world, the short way */
    const d = (((world - this.B) % ROUND) + ROUND * 1.5) % ROUND;
    return d - ROUND / 2;
  }
  keys(t: number): Keys {
    const h = this.hero,
      low = this.way(this.LOW),
      face = this.way(0),
      high = this.way(this.HIGH),
      k: Keys = {
        aim: this.cut < 0 && t > 5.2 ? this.aimAt(this.NAIL, 16) : [60, 2],
      };
    if (this.stop >= 0) return { aim: [60, 20], down: this.t - this.stop > 0.4 };
    const d = low - h.x;
    if (d > 20 && d < 20 + this.v * 0.17) k.jump = true;
    if (t < 4) {
      if (face < 330 && face > -60) {
        if (h.x < -14) k.right = true;
        if (face < 300 && h.y < 50 && h.x > -40) k.jump = true;
      }
    }
    if (high < 190 && high > -60 && t < 6) {
      if (h.x > -66) k.left = true;
      if (h.y < 2 && h.x < -50 && high < 120) k.down = true;
    }
    if (t > 5.2 && this.cut < 0 && !k.down) k.strike = true;
    if (t > 7 && h.x < 30 && this.cut > 0) k.right = true;
    return k;
  }
  move(dt: number) {
    const t = this.t;
    const want = this.stop >= 0 ? 0 : t < 5.1 ? 330 : 820;
    this.v += clamp(want - this.v, -1e9, dt * 330);
    if (this.stop >= 0) this.v = 0;
    this.B += this.v * dt;
    if (this.cut < 0 && t > 6.3) this.cut = t;
    if (this.broke < 0 && this.way(this.HIGH) < this.PILLARS[0] + 22 && this.way(this.HIGH) > -200) this.broke = t;
    /* the nail, lying inwards, meets its eye */
    const meet = this.way(-262);
    if (this.stop < 0 && this.cut > 0 && t - this.cut > 1.2 && meet < this.NAIL && meet > 0) {
      this.stop = t;
      this.B -= this.NAIL - meet;
    }
  }
  see(): Seen {
    const t = this.t,
      s = this.stop < 0 ? -1 : t - this.stop,
      face = this.way(0),
      G = this.G,
      l: Light[] = [],
      meshes: Mesh[] = this.ring(this.B, 0),
      hush = s < 0 ? 0 : near(s, 0.05, 0.25),
      go = s < 0 ? 0 : max(0, s - 1.15),
      roar = ease((s - 1.1) / 0.3);
    // What sticks out of it.
    for (const [w, y] of [
      [this.LOW, 6],
      [this.HIGH, 50],
    ] as const)
      meshes.push(
        this.bentAt('horn', this.B + this.way(w), y, {
          keen: 0.8 * ease((330 + 190 * +(this.way(w) > 0) - abs(this.way(w))) / 90),
          dim: 0.22 + 0.78 * ease(s >= 0 ? 0.4 : (420 + 200 * +(this.way(w) > 0) - abs(this.way(w))) / 130),
          tile: 110,
        }),
      );
    // What stands on the halo.
    const fly = (m: Mesh, i: number): Mesh => {
      if (go <= 0) return m;
      const k = 0.3 + 0.9 * ((i * 0.618) % 1);
      const M = (m.model = Array.from(m.model));
      const d = 520 * k * go * (0.35 + 0.65 * min(1, go)),
        a = onHalo(Math.atan2(M[12] - HEAD[0], M[14] - HEAD[2]) * RING),
        up = 210 * k * go - 60 * go * go;
      for (let j = 0; j < 3; j++) M[12 + j] += a.t[j] * d + a.u[j] * up + a.n[j] * (60 + 190 * ((i * 0.37) % 1)) * go;
      return m;
    };
    let n = 0;
    this.PILLARS.forEach((x, i) => {
      if (i === 0 && this.broke >= 0) {
        const u = t - this.broke;
        meshes.push(this.put('snag', x, 0, 0, { k: 1.15 }));
        if (u < 1.3)
          meshes.push(
            this.put('pillar', x - 250 * u, 8 + 90 * u - 260 * u * u, -6, {
              lean: -4 * u,
            }),
          );
      } else meshes.push(fly(this.put('pillar', x, 0, i ? -8 : 0), n++));
    });
    for (let i = 3; i < 26; i++)
      for (const sgn of [-1, 1])
        meshes.push(
          fly(
            this.put(i % 3 ? 'spire' : 'pillar', sgn * (i * 72 + 24), 0, -30, {
              lean: 0.06 * sin(i * 7),
              k: 1.05,
            }),
            n++,
          ),
        );
    // The nail: it hangs outwards on a cord until that is cut, then it falls inwards.
    const c = this.cut < 0 ? 0 : t - this.cut,
      tip =
        -0.28 +
        (this.cut < 0
          ? 0.01 * sin(t * 3)
          : 1.24 * min(1, (c / 0.62) ** 2) + 0.05 * exp(-max(0, c - 0.62) * 5) * sin(max(0, c - 0.62) * 24));
    meshes.push(this.put('stake', this.NAIL, 2, -16, { tip, k: 1.15 }));
    // Its breath, over the whole width of its face.
    const jaw = s >= 0 ? 0.15 + 1.0 * roar : ease((520 - abs(face)) / 260),
      burn = s >= 0 ? 0 : ease((240 - abs(face + 10)) / 60);
    if (burn > 0.02 && t < 8) {
      const a = face - 165,
        b = face + 165;
      G.pool(
        a,
        b,
        -2,
        x =>
          44 *
          burn *
          clamp(min(x - a, b - x) / 50, 0, 1) *
          (0.78 + 0.13 * sin(x * 0.061 + t * 9) + 0.09 * sin(x * 0.143 - t * 13)),
        6,
        true,
      );
      G.wave(a + 12, -2, 20, 40 * burn, -1, 2);
      const p = this.show(face, 20);
      l.push({
        at: [clamp(p.x, -230, 230), p.y, 60],
        range: 190,
        color: fire,
        k: 3.4 * burn,
        air: 0.2,
      });
    }
    const nq = this.show(this.NAIL, 110, 40),
      foot = this.show(this.NAIL, 14, 20);
    if (this.cut < 0)
      l.push({
        at: [foot.x, foot.y, 50],
        range: 46,
        color: lin('#ffb890'),
        k: 2.6,
        air: 0.05,
      });
    if (s < 0 && t > 5)
      l.push({
        at: [nq.x - 30, nq.y, 120],
        range: 150,
        color: lin('#ffd9b8'),
        k: 2.6 * ease((t - 5) / 0.6),
        air: 0,
      });
    const flash = s < 0 ? 0 : exp(-s * 7);
    const eye = Giant.onHead({ yaw: 0, pitch: 0, roll: 0, jaw: 0, eyes: [1, 1, 1] }, [-168, 45, 330]),
      e = this.cam.see(eye);
    if (s >= 0) {
      l.push({
        at: [e.x, e.y, 70],
        range: 260,
        color: lin('#ffb070'),
        k: 9 * flash + 1.5 * (1 - hush) + 4 * roar * exp(-go),
        air: 0.3 * flash + 0.04,
      });
      for (let i = 0; i < 9 && s < 1.4; i++) {
        const u = s * (0.8 + 0.07 * i);
        G.drop(
          this.NAIL - 62 + (i - 4) * 46 * u,
          150 + (i % 3) * 60 * u - 230 * u * u,
          (i - 4) * 46,
          90 - 460 * u,
          5 * (1 - 0.5 * min(1, u)),
          i,
        );
      }
    }
    const pain = s < 0 ? 0 : exp(-s * 2.2),
      head: Giant.Head = {
        yaw: s < 0 ? 0 : 0.05 * pain * sin(s * 40),
        pitch: s < 0 ? 0.1 : 0.1 - 0.34 * roar,
        roll: s < 0 ? 0 : 0.06 * pain + 0.05 * roar * sin(t * 13),
        jaw,
        eyes: s < 0 ? [0.8, 0.8, 0.5] : [-1, 0.9 * roar + 0.15, 0.7 * roar + 0.1],
        time: t,
      },
      nearer: Shot = { ...CLOSE, half: 150, y: 110 },
      wide: Shot = {
        half: 330,
        x: 30,
        y: 120,
        yaw: 0.05,
        pitch: 0.1,
        roll: 0.04,
      };
    return {
      shot:
        s < 0
          ? { ...CLOSE, yaw: 0.02 * sin(t * 0.7) }
          : mixShot(mixShot(CLOSE, nearer, ease(s / 0.8)), wide, ease((s - 1.3) / 1.9)),
      cam: this.hero.x * 0.35 + 62 * ease(s / 0.7) + 150 * ease((s - 1.3) / 2.2),
      face: head,
      heart: 0.7 + 1 * roar,
      meshes,
      lights: l,
      halo: false,
      omen:
        s >= 0
          ? {
              kind: 'drink',
              at: [e.x, e.y],
              hot: fire,
              k: [0.88 * hush * (1 - roar), 0, go > 0 ? 700 * go : -1, 0],
              m: [0, 1.4 * exp(-go), 1, go > 0 ? 1.2 * exp(-go * 2.2) : 0],
            }
          : undefined,
      waves:
        go > 0
          ? [
              {
                x: e.x,
                y: e.y,
                radius: 20 + 460 * go,
                push: 12 * exp(-go * 2.2) * min(1, go * 12),
              },
            ]
          : undefined,
      fade: max(1 - ease(t / 0.4), ease((t - this.long + 0.6) / 0.5)),
      shake:
        s < 0 ? (this.broke > 0 ? 6 * exp(-(t - this.broke) * 7) : 0) : 13 * exp(-s * 9) + 7 * roar * exp(-go * 1.6),
    };
  }
}

/** B: three halos, one above the other, each turning its own way. Their holes together are a window. */
class Lock extends Sketch {
  long = 13.5;
  FLOOR = 58;
  /* where the hole of each is, and how fast that one goes */
  p = [0, -260, 330];
  v = [0, 88, -62];
  held = [0, -1, -1];
  constructor() {
    super();
    this.B = 0;
    this.hero.x = -118;
    this.hero.gravity = 0.86;
    this.hero.floor = (_x, y) => (y >= this.FLOOR * 2 - 1 ? this.FLOOR * 2 : y >= this.FLOOR - 1 ? this.FLOOR : 0);
    this.hero.carry = (_x, y) => [this.vel(y > 100 ? 2 : y > 45 ? 1 : 0), 0];
  }
  vel = (i: number) => (this.held[i] >= 0 ? 0 : this.v[i]);
  get open() {
    return this.held[2] < 0 ? -1 : this.t - this.held[2];
  }
  keys(t: number): Keys {
    const k = at(t, [
      [0.2, 1.1, { right: true }],
      [1.4, 2.96, { strike: true }],
      [3.3, 3.5, { jump: true }],
      [4.2, 4.4, { jump: true }],
      [4.3, 5.3, { right: true }],
      [5.0, 5.34, { strike: true }],
      [5.7, 6.35, { right: true }],
    ]);
    k.aim =
      this.open < 0
        ? this.held[1] < 0
          ? this.aimAt(this.p[1], 88)
          : this.aimAt(this.p[2] - 40, 146)
        : this.aimAt(40, 120);
    return k;
  }
  move(dt: number) {
    for (const i of [1, 2])
      if (this.held[i] < 0) {
        const was = this.p[i];
        this.p[i] += this.v[i] * dt;
        if (was * this.p[i] <= 0) {
          this.p[i] = 0;
          this.held[i] = this.t;
        }
      }
  }
  see(): Seen {
    const t = this.t,
      o = this.open,
      go = o < 0 ? 0 : max(0, o - 1.25),
      hush = o < 0 ? 0 : ease(o / 0.9),
      blaze = ease(go / 0.12) * (1 - ease((go - 3.2) / 1.6)),
      l: Light[] = [],
      meshes: Mesh[] = [];
    const jar = (i: number) =>
      this.held[i] > 0 ? 2.5 * exp(-(t - this.held[i]) * 9) * sin((t - this.held[i]) * 70) : 0;
    for (let i = 0; i < 3; i++) {
      const y = i * this.FLOOR;
      for (let j = 0; j < TILES; j++) {
        const q = this.bentAt('halo', j * TILE + this.p[i] + jar(i), y, {
          tile: 120,
        });
        /* the upper two are thinner, so that he has room between them */
        if (i) {
          const M = (q.model = Array.from(q.model));
          M[5] *= 0.3;
        }
        meshes.push(q);
      }
      meshes.push(this.put(`pane-${i}`, this.p[i] + jar(i), 87, -46, {}, { boss: 2.2 }));
      for (let j = -12; j <= 12; j++)
        if (abs(j) > 1)
          meshes.push(
            this.put(
              'spire',
              this.p[i] + j * 78 + 20 * sin(j * 5 + i) + jar(i),
              y,
              -46,
              { k: 0.56 },
              { boss: 2.2, tile: 40 },
            ),
          );
    }
    const head: Giant.Head = {
        yaw: 0.04 * sin(t * 0.7) * (1 - hush),
        pitch: 0.16 - 0.1 * blaze,
        roll: 0.05 * blaze * sin(t * 15),
        jaw: 0.15 + 0.9 * blaze,
        eyes: [0.7 * (1 - hush) + 0.1, 0.7 * (1 - hush) + 0.1, 0.5 * (1 - hush) + 1.3 * blaze],
        push: -60,
        time: t,
      },
      e = this.show(0, 92, -60);
    const leak = 0.2 * (1 - hush) + 0.12 * sin(t * 3) * (1 - hush);
    const wide: Shot = {
      half: 245,
      x: 14,
      y: 112,
      yaw: -0.1,
      pitch: 0.13,
      roll: -0.02,
    };
    return {
      shot: o < 0 ? CLOSE : mixShot(CLOSE, wide, ease((go - 0.35) / 2)),
      cam: this.hero.x * 0.4 * (1 - ease(go)),
      face: head,
      heart: 0.6 + blaze,
      meshes,
      lights: l,
      halo: false,
      omen: {
        kind: 'stare',
        at: [e.x, e.y],
        to: [e.x, e.y],
        hot: fire,
        k: [
          0.75 * hush * (1 - ease((go - 3) / 1.5)),
          (this.held[1] > 0 ? 0.5 : 0.2) * (1 - hush) + leak,
          1.5 * blaze,
          0,
        ],
        m: [this.show(0, 0).y, 190 * (108 / 124)],
      } as Omen,
      waves:
        go > 0
          ? [
              {
                x: e.x,
                y: e.y,
                radius: 20 + 460 * go,
                push: 12 * exp(-go * 2.2) * min(1, go * 12),
              },
            ]
          : undefined,
      fade: max(1 - ease(t / 0.4), ease((t - this.long + 0.6) / 0.5)),
      shake:
        (this.held[1] > 0 ? 6 * exp(-(t - this.held[1]) * 8) : 0) +
        (o >= 0 ? 8 * exp(-o * 8) : 0) +
        6 * blaze * exp(-go * 1.2),
    };
  }
}

/** C: somebody rides it. */
class Rider extends Sketch {
  long = 13.5;
  d: Demon = { ...loose(1, 100), mode: 'walk', x: 118, y: 0, dir: -1 };
  art = new Stalker();
  cut = -1;
  constructor() {
    super();
    this.hero.x = -96;
    this.hero.floor = () => 0;
  }
  keys(t: number): Keys {
    const k = at(t, [
      [0.3, 0.9, { right: true }],
      [1.95, 2.15, { jump: true }],
      [1.95, 2.5, { right: true }],
      [3.25, 3.45, { jump: true }],
      [3.9, 4.9, { strike: true }],
    ]);
    k.aim = t < 3.8 ? [60, 4] : t < 5.2 ? this.aimAt(74, 128) : [60, 12];
    return k;
  }
  /* the fire it is made to breathe along the halo */
  waveX = (t: number, from: number) => 210 - 225 * (t - from);
  move(dt: number) {
    const t = this.t,
      d = this.d;
    if (this.cut < 0 && t > 4.9) this.cut = t;
    const pull = this.pull();
    d.mode = this.cut > 0 && t - this.cut > 1.1 ? 'crouch' : pull > 0.1 ? 'rest' : 'walk';
    d.t = this.cut > 0 ? clamp(t - this.cut - 1.1, 0, 0.6) : d.t + dt;
    this.art.step(d, false, t, dt);
  }
  pull = () =>
    this.cut > 0
      ? 0
      : max(
          near(this.t, 0.6, 1.1) * (1 - near(this.t, 1.9, 2.2)),
          near(this.t, 2.4, 2.7) * (1 - near(this.t, 3.4, 3.8)),
        );
  see(): Seen {
    const t = this.t,
      G = this.G,
      u = this.cut < 0 ? -1 : t - this.cut,
      l: Light[] = [],
      meshes: Mesh[] = this.ring(0, 0),
      pull = this.pull(),
      calm = ease(u / 0.9),
      turn = ease((u - 1.1) / 0.9),
      bite = ease((u - 2.35) / 0.16),
      back = ease((u - 2.9) / 0.9),
      gone = u > 2.47,
      stare = ease((u - 4.3) / 0.6),
      up = (400 * ease((u - 1.3) / 1) - 150 * bite) * (1 - back),
      head: Giant.Head = {
        yaw:
          u < 0
            ? 0.16 + 0.22 * pull + 0.02 * sin(t * 30) * pull
            : 0.2 * (1 - calm) + 0.2 * turn * (1 - back) - 0.2 * stare,
        pitch: 0.16 + 0.1 * pull + 0.16 * turn * (1 - back) - 0.16 * stare,
        roll: u < 0 ? -0.1 * pull : 0.1 * turn * (1 - back) * 0.4,
        jaw: u < 0 ? 0.15 + 0.7 * pull : 0.1 + 0.95 * ease((u - 1.9) / 0.4) * (1 - bite) + 0.75 * stare,
        eyes: [0.25 + 0.5 * turn + 0.6 * stare, 0.25 + 0.5 * turn + 0.6 * stare, 0.2 + 0.5 * turn + 0.6 * stare],
        push: -40 + 150 * ease((u - 1.5) / 0.8) * (1 - back) + 150 * bite * (1 - back),
        time: t,
      };
    for (let i = 3; i < 12; i++)
      for (const s of [-1, 1]) meshes.push(this.put('spire', s * i * 74, 0, -32, { lean: 0.06 * sin(i * 7) }));
    // The rider, larger than life, on the stump of a pillar.
    const K = 1.5;
    if (!gone) {
      meshes.push(this.put('pillar', 118, -14, -4, { k: 1.1 }));
      const o = this.on(118, 0);
      for (const m of this.art.draw(this.d, 0.5 + 0.4 * pull)) {
        const M = (m.model = Array.from(m.model));
        for (let j = 0; j < 3; j++) {
          for (const c of [0, 4, 8]) M[c + j] *= K;
          M[12 + j] = o[j] + (M[12 + j] - o[j]) * K + (j === 1 ? 44 : 0);
        }
        meshes.push(m);
      }
    }
    // Its reins: from both its fists through the rings in the giant's eyes.
    const fist = this.on(88 + 14 * pull, 92 + 8 * pull, 6);
    for (const i of [0, 1]) {
      const e = Giant.onHead(head, [i ? 120 : -120, 30, 345]);
      if (u < 0) meshes.push({ ...Giant.limb(fist, e, 0.011), tile: 40 });
      else if (u < 2.47) {
        /* one end drops from its fist, the other from the eye */
        const f = min(1, u * 1.6);
        meshes.push(
          {
            ...Giant.limb(fist, add(fist, [-26, -60 * f - 6, 10]), 0.011),
            tile: 40,
          },
          { ...Giant.limb(add(e, [6, -130 * f - 20, 10]), e, 0.011), tile: 40 },
        );
      }
    }
    for (const from of [1.15, 2.5]) {
      const x = this.waveX(t, from);
      if (t > from && x > -230) {
        G.pool(x, x + 90, -2, q => 20 * clamp((q - x) / 12, 0, 1) * max(0, 1 - (q - x) / 90), 6, true);
        G.wave(x + 10, -3, 16, 30, -1, 3);
        const p = this.show(x, 12);
        l.push({
          at: [p.x, p.y, 62],
          range: 100,
          color: fire,
          k: 2.2,
          air: 0.18,
        });
      }
    }
    if (u >= 0 && u < 0.6) {
      const p = this.show(74, 126);
      l.push({
        at: [p.x, p.y, 80],
        range: 260,
        color: lin('#ffb070'),
        k: 7 * (1 - u / 0.6) ** 2,
        air: 0.2,
      });
      for (let i = 0; i < 6; i++)
        G.drop(74 + (i - 2.5) * 70 * u, 126 + (i % 3) * 40 * u - 260 * u * u, (i - 2) * 60, 60 - 500 * u, 3.4, i);
    }
    const e = raised(up, () => this.cam.see(Giant.onHead(head, [0, -250, 330])));
    return {
      shot:
        u < 1
          ? CLOSE
          : mixShot(
              CLOSE,
              { half: 205, x: 20, y: 132, yaw: 0.06, pitch: -0.02, roll: 0 },
              ease((u - 1) / 1.1) * (1 - 0.3 * stare),
            ),
      cam: 8,
      up,
      face: head,
      heart: 0.5 + 0.5 * pull + 0.9 * stare + 1.6 * ease((u - 1.9) / 0.4) * (1 - back),
      meshes,
      lights: l,
      halo: false,
      omen:
        u > 0
          ? {
              kind: 'drink',
              at: [e.x, e.y],
              hot: fire,
              k: [0.45 * calm * (1 - ease((u - 2.3) / 0.2)), 0, -1, 0],
              m: [0, 0.6 * stare, 1, 0.6 * stare * exp(-max(0, u - 4.4))],
            }
          : undefined,
      fade: max(1 - ease(t / 0.4), ease((t - this.long + 0.6) / 0.5)),
      shake: (u < 0 ? 0 : 7 * exp(-u * 8)) + (u > 2.35 ? 14 * exp(-(u - 2.35) * 5) : 0) + 3 * stare,
    };
  }
}
void DEMON;
void hypot;
let w: Sketch;
const start = (n: string) => {
  w = W.w = n === 'a' ? new Mill() : n === 'b' ? new Lock() : new Rider();
  r.settle();
};
start(q.get('n') ?? 'a');
r.resize(+(q.get('w') ?? 960), +(q.get('h') ?? 540), 1);
while (r.prepare(['hide'], FILES, ['storm']) < 1) await new Promise(f => setTimeout(f, 5));
W.start = start;
W.go = (s: number) => {
  for (let n = Math.round(s * 60); n > 0; n--) w.step(1 / 60);
  return w.t;
};
W.draw = () => {
  r.render(w.frame(), look);
  const u = new Uint8Array(4);
  r.gl.readPixels(0, 0, 1, 1, r.gl.RGBA, r.gl.UNSIGNED_BYTE, u);
  return `${r.gl.getError()} t=${w.t.toFixed(2)} x=${w.hero.x | 0} y=${w.hero.y | 0} B=${w.B | 0}`;
};
console.log(W.draw());
document.body.dataset.ok = '1';

// A first encounter: one pilgrim, one saint. Runs on fixed steps; drawing only reads it.
import type { Frame, Light, Colours } from '../engine/renderer/Renderer';
import type { Look } from '../engine/renderer/settings';
import { THEMES, lin, rgb } from './levels/themes';
import { Limbs, MATS } from './player/Limbs';
import { shotLights } from './player/shots';
import { Hero, SHOULDER, type Keys } from './player/Hero';
import { Marks } from './Marks';
import { preview } from './preview';
import { poseSaint } from './bosses/PelvicSaint';
const cache: Record<string, Colours> = {};
export function colours(theme: string): Colours {
  const t = THEMES[theme];
  const pal = [...t.palette, ...t.palette.slice(0, 16)].slice(0, 40).flatMap(rgb);
  return (cache[theme] ??= {
    hazeIn: lin(t.hazeIn),
    hazeOut: lin(t.hazeOut),
    amb: lin(t.amb),
    smoke: lin(t.smoke),
    fire: lin(t.fire),
    ...(t.blood ? { blood: lin(t.blood) } : {}),
    veinA: lin(t.veins[0]),
    veinB: lin(t.veins[1]),
    vignette: lin(t.vignette).map(v => v * 1.5),
    dust: new Float32Array(t.dust.flatMap(lin)),
    palette: new Float32Array(pal),
    sky: t.sky,
    win: t.win,
    mats: new Float32Array(MATS.flatMap(lin)),
  });
}
export class Encounter {
  time = 0;
  player = new Hero();
  hurt = 0;
  cam = 0;
  pointer: [number, number] | null = null;
  onHit: (x: number, y: number) => void = () => {};
  private limbs = new Limbs();
  readonly marks = new Marks();
  private targets: [number, number, number][] = [];
  readonly ground = 42;
  step(dt: number, keys: Keys, half: number) {
    this.time += dt;
    this.player.update(dt, keys, half, this.time);
    this.hurt = Math.max(0, this.hurt - dt * 3);
    this.cam += (this.player.x * 0.07 - this.cam) * Math.min(1, dt * 1.6);
    for (const s of this.player.shots)
      for (const [x, y, r] of this.targets)
        if (Math.hypot(s.x - x, this.ground + s.y - y) < r) {
          s.dead = true;
          this.hurt = Math.min(1, this.hurt + 0.35);
          this.onHit(s.x, this.ground + s.y);
          break;
        }
  }
  /** Direction from the hero's shoulder to a point on the stage. */
  aim([x, y]: [number, number]): [number, number] {
    return [x - this.player.x, y - this.ground - this.player.y - SHOULDER];
  }
  frame(look: Look, half: number): Frame {
    const T = THEMES[look.theme],
      C = colours(look.theme),
      G = this.ground,
      at = Math.floor(this.time * look.animFps) / look.animFps,
      X = -this.cam * 0.45,
      pl = this.player,
      b = poseSaint(at, X, G, 31, [pl.x, G + pl.y + 24], this.hurt),
      h = pl.build(this.limbs, G),
      l: Light[] = [],
      c = (x: string) => lin(x);
    this.targets = [
      [...b.core, 24],
      [...b.mouth, 22],
      [X, G + 22, 26],
    ];
    const f = 0.85 + 0.15 * Math.sin(this.time * 9) * Math.sin(this.time * 5.3),
      beat = b.beat;
    l.push(
      {
        at: [b.core[0], b.core[1], 44],
        range: 150,
        color: c(T.fire),
        k: 1.05 * f + beat * 0.8 + this.hurt * 0.3,
        air: 0.5,
      },
      { at: [b.mouth[0], b.mouth[1] + 4, 40], range: 85, color: c(T.fire), k: 0.5 + b.jawOpen * 1.1, air: 0.4 },
      { at: [C.win[0] - this.cam * 0.22, C.win[1] + 40, -330], range: 640, color: c(T.key), k: 7, air: 0.0001 },
      { at: [-190, 235, 85], range: 420, color: c(T.key), k: 3.1, air: 0.0001 },
      { at: [215, 60, -10], range: 330, color: c(T.fill), k: 3.2, air: 0.06 },
      {
        at: [h.slit[0] + pl.dir * 9, h.slit[1], 66],
        range: 62,
        color: c('#59e6ff'),
        k: 0.7 + pl.heat * 0.55,
        air: 0.16,
      },
    );
    if (this.pointer && look.lamp > 0)
      l.push({ at: [...this.pointer, 60], range: 120, color: c('#ffe2c0'), k: look.lamp * 1.6, air: 0.3 });
    for (const [x, y, range, k, air] of shotLights(pl))
      l.push({ at: [x, G + y, 58], range, color: c('#59e6ff'), k, air });
    this.marks.clear();
    preview(look.attack, this.time, this.marks, b, [pl.x, G + pl.y], G);
    const m = this.marks;
    let near = -1,
      big = 0;
    for (let i = 0; i < m.n; i++)
      if (m.data[i * 8] < 2 && m.data[i * 8 + 3] > big) {
        big = m.data[i * 8 + 3];
        near = i;
      }
    // The biggest shot lights the scene, so danger is felt before it lands.
    if (near >= 0 && l.length < 8)
      l.push({
        at: [m.data[near * 8 + 1], m.data[near * 8 + 2], 62],
        range: 70 + big * 6,
        color: c(T.fire),
        k: 1.6,
        air: 0.35,
      });
    return {
      marks: m,
      time: this.time,
      cam: this.cam,
      ground: G,
      pieces: b.pose,
      limbs: this.limbs,
      sprites: pl.sprites(this.time, G),
      lights: l,
      colours: C,
      hurt: this.hurt,
      beat,
      focus: [pl.x, G + pl.y + 24],
    };
  }
}

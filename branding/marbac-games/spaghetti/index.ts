// "Spaghetti": MARBAC GAMES at its most serious, interrupted by spaghetti and by a man who was generated. For any game.
import { named, Picture, type Show } from '../show';
import blurG from '../shaders/blur.glsl';
import sceneG from './shaders/scene.glsl';
import manG from './shaders/man.glsl';
import screenG from './shaders/screen.glsl';
import { SPAGHETTI_MARKS as M } from './marks';
import { CAPTIONS, CUES, frame } from './timeline';
import { score } from './sound';
const FILES = named(import.meta.glob<string>('./carvings/*.webp', { eager: true, query: '?url', import: 'default' })),
  FACE = ['mana', 'manb', 'manc', 'mand'];
class Spaghetti extends Picture {
  private main = this.target();
  private small = this.target();
  private a = this.target();
  private b = this.target();
  constructor(canvas: HTMLCanvasElement) {
    super(canvas, { scene: sceneG, man: manG, blur: blurG, screen: screenG }, FILES);
  }
  protected paint(t: number, w: number, h: number, view: [number, number], calm: boolean) {
    const { p, a, b } = this,
      f = frame(t, calm),
      man = f.man,
      main = man ? this.small.size(view[0] * 2 * 1.5, view[1] * 2 * 1.5) : this.main.size(w, h);
    a.size((h * view[0]) / view[1] / 4, h / 4);
    b.size(a.w, a.h);
    if (man)
      this.pass(p.man, main, {
        ...this.surfaces(FACE[man.from], 'A'),
        ...this.surfaces(FACE[man.to], 'B'),
        ...this.surfaces('fork', 'F'),
        ...this.surfaces('plate', 'P'),
        uManB: M.mana.box,
        uFB: M.fork.box,
        uPB: M.plate.box,
        uMan: man.at,
        uFork: man.fork,
        uPlate: man.plate,
        uMouth: man.mouth,
        uView: view,
        uT: man.clock,
        uMix: man.mix,
        uSlurp: man.slurp,
      });
    else
      this.pass(p.scene, main, {
        ...this.surfaces('marbac', 'M'),
        ...this.surfaces('games', 'G'),
        ...this.surfaces('aislop', 'A'),
        ...this.surfaces('slop', 'S'),
        ...this.surfaces('slap', 'H'),
        uMB: M.marbac.box,
        uGB: M.games.box,
        uAB: M.aislop.box,
        uSB: M.slop.box,
        uHB: M.slap.box,
        uMarbac: f.marbac,
        uGames: f.games,
        uAislop: f.aislop,
        uSlop: f.slop,
        uHand: f.hand,
        uView: view,
        uFade: f.fade,
        uShake: f.shake,
        uSwap: f.swap,
        uT: t,
        uTrack: f.track,
        uSquash: f.squash,
        uSweep: f.sweep,
        uFlash: f.flash,
        uSplat: f.splat,
        uStrings: f.strings,
        uDim: f.dim,
        uHot: f.hot,
        uBars: f.bars,
      });
    this.pass(p.blur, a, { uP: main.tex[0], uDir: [1 / a.w, 0], uCut: 0.7 });
    this.pass(p.blur, b, { uP: a.tex[0], uDir: [0, 1 / a.h], uCut: 0 });
    this.pass(p.screen, null, { uP: main.tex[0], uB: b.tex[0], uLow: main.res, uT: t, uSoft: man ? 1 : 0 });
  }
}
export const SPAGHETTI: Show = { end: CUES.end, captions: CAPTIONS, score, open: c => new Spaghetti(c) };

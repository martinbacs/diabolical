// "AI SLOP": MARBAC GAMES fades in with taste, and is then corrected by a hand with too many fingers. For any game.
import { named, Picture, type Show } from '../show';
import blurG from '../shaders/blur.glsl';
import sceneG from './shaders/scene.glsl';
import screenG from './shaders/screen.glsl';
import { SLOP_MARKS as M } from './marks';
import { CAPTIONS, CUES, frame } from './timeline';
import { score } from './sound';
const FILES = named(import.meta.glob<string>('./carvings/*.webp', { eager: true, query: '?url', import: 'default' }));
class Slop extends Picture {
  private main = this.target();
  private a = this.target();
  private b = this.target();
  constructor(canvas: HTMLCanvasElement) {
    super(canvas, { scene: sceneG, blur: blurG, screen: screenG }, FILES);
  }
  protected paint(t: number, w: number, h: number, view: [number, number], calm: boolean) {
    const { p, main, a, b } = this,
      f = frame(t, calm);
    main.size(w, h);
    a.size((h * view[0]) / view[1] / 4, h / 4);
    b.size(a.w, a.h);
    this.pass(p.scene, main, {
      ...this.surfaces('marbac', 'M'),
      ...this.surfaces('games', 'G'),
      ...this.surfaces('slop', 'S'),
      ...this.surfaces('slap', 'H'),
      ...this.surfaces('thumb', 'T'),
      uMB: M.marbac.box,
      uGB: M.games.box,
      uSB: M.slop.box,
      uHB: M.slap.box,
      uTB: M.thumb.box,
      uMarbac: f.marbac,
      uGames: f.games,
      uSlop: f.slop,
      uHand: f.hand,
      uThumb: f.thumb,
      uView: view,
      uFade: f.fade,
      uLook: f.look,
      uEyes: f.eyes,
      uShake: f.shake,
      uT: t,
      uSquash: f.squash,
      uSweep: f.sweep,
      uFlash: f.flash,
      uParty: f.party,
      uTypo: f.typo,
      uSplat: f.splat,
      uStrings: f.strings,
      uDing: f.ding,
      uDim: f.dim,
      uSpin: calm ? 0 : 1,
    });
    this.pass(p.blur, a, { uP: main.tex[0], uDir: [1 / a.w, 0], uCut: 0.75 });
    this.pass(p.blur, b, { uP: a.tex[0], uDir: [0, 1 / a.h], uCut: 0 });
    this.pass(p.screen, null, { uP: main.tex[0], uB: b.tex[0], uT: t, uParty: f.party });
  }
}
export const SLOP: Show = { end: CUES.end, captions: CAPTIONS, score, open: c => new Slop(c) };

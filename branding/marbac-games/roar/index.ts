// "The Roar": a skull whose horns and spines form an M breathes in for a mighty roar, and squeaks. For dark games.
import { named, Picture, type Show } from '../show';
import blurG from '../shaders/blur.glsl';
import sceneG from './shaders/scene.glsl';
import screenG from './shaders/screen.glsl';
import { MARK } from './mark';
import { CAPTIONS, CUES, frame } from './timeline';
import { score } from './sound';
const FILES = named(import.meta.glob<string>('./carvings/*.webp', { eager: true, query: '?url', import: 'default' }));
class Roar extends Picture {
  private low = this.target();
  private a = this.target();
  private b = this.target();
  constructor(canvas: HTMLCanvasElement) {
    super(canvas, { scene: sceneG, blur: blurG, screen: screenG }, FILES);
  }
  protected paint(t: number, w: number, h: number, view: [number, number], calm: boolean) {
    const { p, low, a, b } = this,
      f = frame(t, CUES, calm);
    low.size(view[0] * 2, view[1] * 2);
    a.size(low.w / 2, low.h / 2);
    b.size(low.w / 2, low.h / 2);
    this.pass(p.scene, low, {
      ...this.surfaces('crown', 'C'),
      ...this.surfaces('jaw', 'J'),
      ...this.surfaces('name', 'N'),
      ...this.surfaces('games', 'G'),
      uCB: MARK.crown.box,
      uJB: MARK.jaw.box,
      uNB: MARK.name.box,
      uGB: MARK.games.box,
      uHead: f.head,
      uJaw: f.jaw,
      uName: f.name,
      uGames: f.games,
      uView: view,
      uLook: f.look,
      uPuff: f.puff,
      uT: t,
      uLit: f.lit,
      uEyes: f.eyes,
      uLid: f.lid,
      uSuck: f.suck,
      uGlow: f.glow,
      uBoom: f.boom,
      uNameOn: f.nameOn,
      uGamesOn: f.gamesOn,
      uDim: f.dim,
    });
    this.pass(p.blur, a, { uP: low.tex[0], uDir: [1 / a.w, 0], uCut: 0.35 });
    this.pass(p.blur, b, { uP: a.tex[0], uDir: [0, 1 / a.h], uCut: 0 });
    this.pass(p.screen, null, {
      uP: low.tex[0],
      uB: b.tex[0],
      uRes: [w, h],
      uLow: low.res,
      uShake: f.shake,
      uT: t,
      uCA: f.ca,
    });
  }
}
export const ROAR: Show = {
  end: CUES.end,
  captions: CAPTIONS.map(c => ({ from: CUES[c.from], to: CUES[c.to], text: c.text })),
  score: (ctx, out, t0) => score(ctx, out, t0),
  open: c => new Roar(c),
};

// "Supper": MARBAC GAMES in spaghetti on a plate, and one camera move up to the man who is eating it. For any game.
import { named, Picture, type Show } from '../show';
import blurG from '../shaders/blur.glsl';
import screenG from '../spaghetti/shaders/screen.glsl';
import sceneG from './shaders/scene.glsl';
import { SPAGHETTI_MARKS as S } from '../spaghetti/marks';
import { SUPPER_MARKS as M } from './marks';
import { CAPTIONS, CUES, frame } from './timeline';
import { score } from './sound';
const FACE = ['mana', 'manb', 'manc', 'mand'],
  FILES = {
    ...named(import.meta.glob<string>('./carvings/*.webp', { eager: true, query: '?url', import: 'default' })),
    ...named(
      import.meta.glob<string>('../spaghetti/carvings/{mana,manb,manc,mand,fork}.webp', {
        eager: true,
        query: '?url',
        import: 'default',
      }),
    ),
  };
class Supper extends Picture {
  private sharp = this.target();
  private small = this.target();
  private a = this.target();
  private b = this.target();
  constructor(canvas: HTMLCanvasElement) {
    super(canvas, { scene: sceneG, blur: blurG, screen: screenG }, FILES);
  }
  protected paint(t: number, w: number, h: number, view: [number, number], calm: boolean) {
    // The plate is filmed sharply. The man comes out of a small video model; the change hides in the middle of the camera move.
    const { p, a, b } = this,
      f = frame(t, calm),
      soft = f.odd > 0.5,
      main = soft ? this.small.size(view[0] * 3, view[1] * 3) : this.sharp.size(w, h);
    a.size((h * view[0]) / view[1] / 4, h / 4);
    b.size(a.w, a.h);
    this.pass(p.scene, main, {
      ...this.surfaces(FACE[f.from], 'A'),
      ...this.surfaces(FACE[f.to], 'B'),
      ...this.surfaces('fork', 'F'),
      ...this.surfaces('platter', 'P'),
      uManB: S.mana.box,
      uFB: S.fork.box,
      uPB: M.platter.box,
      uMan: f.man,
      uFork: f.fork,
      uPlate: f.plate,
      uMouth: f.mouth,
      uView: view,
      uT: f.clock,
      uTime: t,
      uMix: f.mix,
      uSlurp: f.slurp,
      uCamera: f.camera,
      uZoom: f.zoom,
      uLight: f.light,
      uReach: f.reach,
      uOdd: f.odd,
    });
    this.pass(p.blur, a, { uP: main.tex[0], uDir: [1 / a.w, 0], uCut: 0.7 });
    this.pass(p.blur, b, { uP: a.tex[0], uDir: [0, 1 / a.h], uCut: 0 });
    this.pass(p.screen, null, { uP: main.tex[0], uB: b.tex[0], uLow: main.res, uT: t, uSoft: soft ? 1 : 0 });
  }
}
export const SUPPER: Show = { end: CUES.end, captions: CAPTIONS, score, open: c => new Supper(c) };

// Sketches of scenes, filmed in the real engine before anything goes into the game. ?scene=dark. at(frame) plays on to a frame and draws it; frames must be asked for in order.
import { Renderer, type Frame } from '../../engine/renderer/Renderer'; import { DEFAULTS, type Look } from '../../engine/renderer/settings'; import { CARVINGS, FILES } from '../../game/carvings'; import { HERO } from '../../game/player/sheet';
import { dark } from './dark'; import { last } from './last'; import { eyes } from './eyes'; import { outside } from './outside';
export const FPS = 30;
export interface Film { seconds: number; places: string[]; meshes?: Record<string, string>; look?: Partial<Look>; /** One step of 1/60 s. t is where it leads to. Returns sounds: [name, loudness]. */ step(t: number, dt: number): [string, number][]; frame(t: number, look: Look): Frame }
export type Splash = (x: number, y: number, time: number, n?: number) => void;
let seed = 11; Math.random = () => (seed = seed * 48271 % 2147483647) / 2147483647;
const q = new URLSearchParams(location.search), W = window as any, r = new Renderer(document.querySelector('canvas')!, CARVINGS, FILES, ['body', 'skull', 'jaw', 'upper', 'fore', 'ledge', 'frame'], HERO);
const film = ({ dark, last, eyes, outside } as Record<string, (s: Splash) => Film>)[q.get('scene') ?? 'dark']((x, y, time, n = 26) => r.splash(x, y, n, time)), look: Look = { ...DEFAULTS, lamp: 0, ...film.look };
r.resize(+(q.get('w') ?? 1280), +(q.get('h') ?? 720), 1); while (r.prepare(film.places, film.meshes) < 1) await new Promise(f => setTimeout(f, 5));
let n = 0; const heard: [number, string, number][] = []; const to = (steps: number) => { for (; n < steps; n++) for (const [k, v] of film.step((n + 1) / 60, 1 / 60)) heard.push([(n + 1) / 60, k, v]); };
W.count = Math.round(film.seconds * FPS); W.at = (i: number) => { to(Math.round(i * 60 / FPS)); r.render(film.frame(n / 60, look), look); const u = new Uint8Array(4); r.gl.readPixels(0, 0, 1, 1, r.gl.RGBA, r.gl.UNSIGNED_BYTE, u); return r.gl.getError(); };
W.shot = (i: number) => { const e = W.at(i); if (e) throw new Error('gl ' + e); return r.canvas.toDataURL('image/jpeg', .96); }; W.sounds = () => { to(Math.round(film.seconds * 60)); return heard; }; document.body.dataset.ok = '1';

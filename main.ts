// The game's own page: choose a difficulty, press Start, play. The rules are in game/Run.ts; this only shows and hears them.
import { DEFAULTS, type Look } from './engine/renderer/settings'; import type { Stage } from './engine/core/Stage';
import { FILES } from './game/carvings'; import { LEVELS, type Level } from './game/combat'; import { Run } from './game/Run';
import { fullscreen } from './game/ui/fullscreen'; import { gate } from './game/ui/gate'; import { playIdent } from './branding/marbac-games/ident';
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T, view = $('view'), hud = $('hud'), cover = $('cover'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
// The pointer aims the gun here, so it doesn't also carry a lamp.
const look: Look = { ...DEFAULTS, lamp: 0 }; if (calm) Object.assign(look, { breath: 0, flow: .2, flowSpeed: .3, warp: 0, distort: 0 });
const KEY = 'diabolical-level', remembered = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
let level: Level = (remembered() ?? '') in LEVELS ? remembered() as Level : 'normal', stage: Stage | null = null, run: Run, shown = '', said = 0, ended = false, introduced = false;
const fresh = () => { run = new Run(level); run.still = calm; ended = false; shown = ''; if (import.meta.env.DEV) (window as any).run = run; return run; };
const LINES: Record<Level, string> = { normal: 'Three hits. Clear warnings.', hard: 'Two hits. Faster warnings, more fire.', nightmare: 'One hit. Everything overlaps.' };
const levels = document.createElement('div'); levels.className = 'levels'; levels.setAttribute('role', 'group'); levels.setAttribute('aria-label', 'Difficulty');
for (const l of Object.keys(LEVELS) as Level[]) { const b = document.createElement('button'); b.type = 'button'; b.textContent = LEVELS[l].name; b.title = LINES[l]; b.setAttribute('aria-pressed', String(l === level)); b.onclick = () => { level = l; try { localStorage.setItem(KEY, l); } catch { /* optional */ } levels.querySelectorAll('button').forEach(q => q.setAttribute('aria-pressed', String(q === b))); }; levels.append(b); }
const say = (text: string, seconds = 2.6) => { $('say').textContent = text; $('say').classList.add('on'); clearTimeout(said); said = window.setTimeout(() => $('say').classList.remove('on'), seconds * 1000); };
function open(head: string, line: string, go: string, act: () => void) { if (!stage) return; stage.paused = true; stage.keys = {}; $('cover-head').textContent = head; $('cover-line').textContent = line; $('cover-go').textContent = go; $('cover-go').onclick = () => { cover.hidden = true; $('pause').textContent = 'Pause'; act(); stage!.paused = false; }; cover.hidden = false; $('cover-go').focus(); }
const pause = () => { if (stage && !ended && cover.hidden && !hud.hidden) { $('pause').textContent = 'Paused'; open('Paused', run.fight ? 'Only the part with gold brackets can be hurt.' : `${LEVELS[level].name}. ${LINES[level]}`, 'Continue', () => {}); } };
$('pause').onclick = pause; $('cover-again').onclick = () => { cover.hidden = true; $('pause').textContent = 'Pause'; stage!.run(fresh()); stage!.paused = false; };
addEventListener('keydown', e => { if (e.code === 'KeyP' && !e.repeat && !e.ctrlKey && !e.metaKey) { if (cover.hidden) pause(); else if (!ended) $('cover-go').click(); } }); addEventListener('blur', pause); document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
const time = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function each() {
  for (const e of run.heard) { if (e.kind === 'checkpoint') say('The candle takes your name'); if (e.kind === 'phase') say(run.boss!.phase); if (e.kind === 'bossRise') say(run.boss!.name, 3.4); if (e.kind === 'clear') say('The road opens'); } run.heard.length = 0;
  const b = run.boss, k = `${run.health}/${run.max}/${b?.share}/${b?.phase}`; if (k !== shown) {
    shown = k; const life = $('life'); while (life.children.length < run.max) life.append(document.createElement('i')); while (life.children.length > run.max) life.lastChild!.remove(); [...life.children].forEach((c, i) => c.classList.toggle('gone', i >= run.health)); life.setAttribute('aria-label', `${Math.max(0, run.health)} of ${run.max} hits left`);
    $('boss').hidden = !b; if (b) { $('boss-name').textContent = `${b.name}: ${b.phase}`; ($('boss-bar').firstElementChild as HTMLElement).style.width = `${b.share * 100}%`; }
  }
  if (run.finished && !ended) { ended = true; const d = run.deaths; open('The Saint is empty', `${LEVELS[run.level].name}, ${time(run.seconds)}, ${d === 0 ? 'without dying' : d === 1 ? 'one death' : `${d} deaths`}.`, 'Play again', () => stage!.run(fresh())); }
}
fullscreen(view, $('fullscreen'));
gate(view, look, s => { stage = s; s.beforeDraw = () => { if (hud.hidden) { hud.hidden = false; $('pause').hidden = false; } each(); }; }, {
  world: fresh, extra: levels, intro: 'A road of bone, and what waits at the end of it.',
  // While the studio intro plays, files download. The graphics card gets the game afterwards.
  before: async () => { for (const n of ['ledge', 'frame', 'body', 'skull', 'jaw', 'upper', 'fore', 'choir', 'columns', 'slab', 'gate', 'ossuary']) fetch(FILES[n]).catch(() => {}); if (introduced) return; introduced = true; await playIdent(view, {}).done; },
});

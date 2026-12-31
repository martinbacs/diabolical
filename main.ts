// The game's own page: choose a difficulty, press Start, play. The rules are in game/Run.ts; this only shows and hears them.
import { DEFAULTS, type Look } from './engine/renderer/settings'; import type { Stage } from './engine/core/Stage';
import { FILES } from './game/carvings'; import { LEVELS, type Level } from './game/combat'; import { Run } from './game/Run'; import { Colossus } from './game/colossus/Colossus'; import { FILES as MESHES } from './game/colossus/giant'; import { BROOD } from './game/enemies/carvings'; import { COST } from './game/player/Hero'; import { CHECKPOINTS } from './game/zone/level';
import { Admin } from './game/admin/Admin'; import { fullscreen } from './game/ui/fullscreen'; import { gate } from './game/ui/gate'; import { playIdent } from './branding/marbac-games/ident'; import { GameAudio, type TrackName } from './game/audio/GameAudio';
const NEXT = { places: [...Object.keys(BROOD), 'hide'], meshes: MESHES };
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T, view = $('view'), hud = $('hud'), cover = $('cover'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
// The pointer aims the gun here, so it doesn't also carry a lamp.
const look: Look = { ...DEFAULTS, lamp: 0 }; if (calm) Object.assign(look, { breath: 0, flow: .2, flowSpeed: .3, warp: 0, distort: 0 });
const KEY = 'diabolical-level', remembered = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
const audio = new GameAudio(); let song: TrackName | null = null;
// The road has its track, the gate a breath of silence, the Saint its own.
const score = () => { const want = run instanceof Colossus ? run.song : run.scene === 'road' ? 'zone' : run.scene === 'saint' ? 'boss' : null; if (want !== song) { song = want; audio.music(want, want ? .6 : 1.5); } };
let level: Level = (remembered() ?? '') in LEVELS ? remembered() as Level : 'normal', stage: Stage | null = null, run: Run | Colossus, second = false, leaving = false, shown = '', said = 0, ended = false, introduced = false;
const fresh = (from?: Run | Colossus) => { run = from ?? (second ? new Colossus(level) : new Run(level)); run.cheats = admin.cheats; run.still = calm; ended = false; shown = ''; if (import.meta.env.DEV) Object.assign(window, { run, audio }); return run; };
const LINES: Record<Level, string> = { normal: 'Three hits.', hard: 'Two hits. Faster, with more fire.', nightmare: 'One hit. Everything overlaps.' };
const levels = document.createElement('div'); levels.className = 'levels'; levels.setAttribute('role', 'group'); levels.setAttribute('aria-label', 'Difficulty');
for (const l of Object.keys(LEVELS) as Level[]) { const b = document.createElement('button'); b.type = 'button'; b.textContent = LEVELS[l].name; b.title = LINES[l]; b.setAttribute('aria-pressed', String(l === level)); b.onclick = () => { level = l; try { localStorage.setItem(KEY, l); } catch { /* optional */ } levels.querySelectorAll('button').forEach(q => q.setAttribute('aria-pressed', String(q === b))); }; levels.append(b); }
// Where to begin. The second place is normally reached by beating the first.
const where = document.createElement('div'); where.className = 'levels'; where.setAttribute('role', 'group'); where.setAttribute('aria-label', 'Zone');
for (const two of [false, true]) { const b = document.createElement('button'); b.type = 'button'; b.textContent = two ? 'The One Who Kneels' : 'The Procession'; b.title = two ? 'The second zone' : 'The first zone'; b.setAttribute('aria-pressed', String(two === second)); b.onclick = () => { second = two; where.querySelectorAll('button').forEach(q => q.setAttribute('aria-pressed', String(q === b))); }; where.append(b); }
const choices = document.createElement('div'); choices.append(where, levels);
/** From the Saint straight on to what stands behind it. */ const onward = () => { second = true; leaving = false; $('boss').hidden = true; stage!.run(fresh()); };
/** Admin mode, F2: for testing. */ const admin = new Admin({ view, stage: () => stage, world: () => run, jump: to => { if (!stage) return; second = to.second; leaving = false; cover.hidden = true; $('pause').textContent = 'Pause'; stage.run(fresh(to.start(level))); audio.pause(false); stage.paused = false; } });
const say = (text: string, seconds = 2.6) => { $('say').textContent = text; $('say').classList.add('on'); clearTimeout(said); said = window.setTimeout(() => $('say').classList.remove('on'), seconds * 1000); };
function open(head: string, line: string, go: string, act: () => void) { if (!stage) return; stage.paused = true; audio.pause(true); stage.keys = {}; $('cover-head').textContent = head; $('cover-line').textContent = line; $('cover-go').textContent = go; $('cover-go').onclick = () => { cover.hidden = true; $('pause').textContent = 'Pause'; act(); audio.play('confirm'); audio.pause(false); stage!.paused = false; }; cover.hidden = false; $('cover-go').focus(); }
const pause = () => { if (stage && !ended && cover.hidden && !hud.hidden) { $('pause').textContent = 'Paused'; open('Paused', run.fight ? 'Let a whole pattern miss you, and he lies open.' : `${LEVELS[level].name}. ${LINES[level]}`, 'Continue', () => {}); } };
$('pause').onclick = pause; $('cover-again').onclick = () => { cover.hidden = true; $('pause').textContent = 'Pause'; stage!.run(fresh()); audio.pause(false); stage!.paused = false; };
addEventListener('keydown', e => { if (e.code === 'KeyP' && !e.repeat && !e.ctrlKey && !e.metaKey) { if (cover.hidden) pause(); else if (!ended) $('cover-go').click(); } }); addEventListener('blur', pause); document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
const time = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function each() {
  if (run instanceof Colossus) audio.view(run.ear, 320); else { audio.view(run.scene === 'saint' || run.scene === 'won' ? 0 : run.cam, 192); if (run.scene === 'won' && run.fight?.won) stage!.renderer.ahead(NEXT.places, NEXT.meshes); } score(); const fight = run instanceof Colossus ? run.heart ?? run.fight : run.fight; if (fight) fight.pulse = song === 'boss' && !admin.slowed ? audio.beat() : null;
  for (const e of run.heard) {
    audio.play(e.kind, e.x); if (e.kind === 'phase') audio.phase(e.x); if (e.kind === 'bossRise') audio.phase(run.fight?.phase ?? 0); if (run instanceof Colossus) { if (e.kind === 'giantRoar' && run.climb.part === 'reveal') say('The One Who Kneels', 3.6); if (e.kind === 'crown') { audio.phase(e.x); say(run.boss!.phase); } if (e.kind === 'phase') say(run.boss!.phase); if (e.kind === 'worldTurn') void audio.prepare('boss'); continue; } if (e.kind === 'checkpoint' && run.checkpoint === CHECKPOINTS.length - 1) void audio.prepare('boss');
    if (e.kind === 'checkpoint') say('The candle takes your name'); if (e.kind === 'phase') say(run.boss!.phase); if (e.kind === 'bossRise') say(run.boss!.name, 3.4); if (e.kind === 'clear') say('The road opens'); } run.heard.length = 0;
  const b = run.boss, k = `${run.health}/${run.max}/${b?.share}/${b?.phase}`; if (k !== shown) {
    shown = k; const life = $('life'); while (life.children.length < run.max) life.append(document.createElement('i')); while (life.children.length > run.max) life.lastChild!.remove(); [...life.children].forEach((c, i) => c.classList.toggle('gone', i >= run.health)); life.classList.toggle('last', run.health === 1 && run.max > 1); life.setAttribute('aria-label', `${Math.max(0, run.health)} of ${run.max} hits left`);
    $('boss').hidden = !b; if (b) { $('boss-name').textContent = `${b.name}: ${b.phase}`; ($('boss-bar').firstElementChild as HTMLElement).style.width = `${b.share * 100}%`; }
  }
  const { stamina, winded, refused } = run.hero, breath = $('breath'); (breath.firstElementChild as HTMLElement).style.transform = `scaleX(${stamina})`; breath.classList.toggle('full', stamina >= 1); breath.classList.toggle('winded', winded); breath.classList.toggle('refused', refused > 0); breath.classList.toggle('short', stamina < COST);
  if (run instanceof Run && run.finished) { if (!leaving) { leaving = true; setTimeout(onward); } return; } if (run.finished && !ended) { ended = true; audio.play('won'); const d = run.deaths; open('It saw you', `And now you are somewhere else. What waits there is still being made. ${LEVELS[run.level].name}, ${time(run.seconds)}, ${d === 0 ? 'without dying' : d === 1 ? 'one death' : `${d} deaths`}.`, 'Play again', () => stage!.run(fresh())); }
}
fullscreen(view, $('fullscreen'));
const hush = () => { $('sound').textContent = audio.volumes.mute ? 'Sound is off' : 'Sound is on'; $('sound').setAttribute('aria-pressed', String(!audio.volumes.mute)); };
$('sound').onclick = () => { audio.set({ mute: !audio.volumes.mute }); hush(); }; hush();
addEventListener('keydown', e => { if (e.code === 'KeyM' && !e.repeat && !e.ctrlKey && !e.metaKey) $('sound').click(); });
for (const k of ['music', 'effects'] as const) { const i = $<HTMLInputElement>(`vol-${k}`); i.value = String(audio.volumes[k]); i.oninput = () => audio.set({ [k]: +i.value }); if (k === 'effects') i.onchange = () => audio.play('hit'); }
gate(view, look, s => { stage = s; s.beforeDraw = () => { if (hud.hidden) { hud.hidden = false; $('pause').hidden = false; } each(); admin.draw(); }; }, {
  world: () => fresh(), extra: choices, intro: 'A road of bone, and what waits at the end of it.',
  // While the studio intro plays, files download. The graphics card gets the game afterwards.
  before: async () => { void audio.unlock(); for (const n of ['ledge', 'frame', 'body', 'skull', 'jaw', 'upper', 'fore', 'choir', 'columns', 'slab', 'gate', 'ossuary']) fetch(FILES[n], { priority: 'low' }).catch(() => {}); if (introduced) return; introduced = true; for (const u of Object.values(MESHES)) if (second) fetch(u, { priority: 'low' }).catch(() => {}); const ctx = audio.engine?.ctx; if (ctx && ctx.state !== 'running') await Promise.race([ctx.resume().catch(() => {}), new Promise(r => setTimeout(r, 400))]); await playIdent(view, audio.volumes.mute ? {} : { audio: ctx }).done; },
});
// Which version this is, on the start screen and while paused. The number is made in .github/workflows/pages.yml.
for (const at of [view.querySelector('.gate')!, cover]) { const v = document.createElement('div'); v.className = 'version'; v.textContent = import.meta.env.VITE_VERSION ? `Version ${import.meta.env.VITE_VERSION}` : 'Unpublished version'; at.append(v); }

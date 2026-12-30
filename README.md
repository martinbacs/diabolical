# DIABOLICAL

A 2D action game for the browser by MARBAC GAMES. 16-bit soul, 32-bit detail, modern GPU rendering. It runs on its own WebGL 2 renderer, written in TypeScript and GLSL, with no runtime libraries.

**Now:** one playable run on three difficulties: the Procession, a short road with three kinds of enemies, an ambush and three checkpoints, and at its end the fight with the Pelvic Saint. Beside it are the older scene in three places and the Visual Laboratory for tuning how it all looks. The run has no music or sound effects yet; only the studio intro has sound code.

## Run it

Needs Node 22 or newer and a browser with WebGL 2.

```
git clone https://github.com/martinbacs/diabolical.git
cd diabolical
npm install
npm run dev        # http://localhost:8200/ is the game, /scene.html the older scene, /lab.html the Visual Laboratory
npm test           # controls, looks, undo, simulation, publishing rules, fairness of the fight, a full run
npm run typecheck
npm run build      # writes dist/
npm run preview    # serves dist/
```

Some development pages need `npm run dev`. Restart it after the hero's sheet changes, or his frames are cut wrongly:

- `/tests/pages/run.html` shows chosen moments of a run. `?from=2` starts at a checkpoint, `?saint&phase=1&only=bite` in the fight. In the console, `play(300)` lets the test player play 300 steps and `show()` draws.
- `/tests/pages/controls.html` moves every control to both ends and measures whether the picture changes.
- `/tools/bake/index.html` carves the sculptures again. **This is very heavy on a graphics card.** Only use it after changing a file in `engine/shaders/sculpt` or a size in `game/carvings.ts`, then restart the dev server.

## Publish it

Every change to `main` is tested, built and published to GitHub Pages by `.github/workflows/pages.yml`:

- The game: https://martinbacs.github.io/diabolical/
- The scene: https://martinbacs.github.io/diabolical/scene.html
- The Visual Laboratory: https://martinbacs.github.io/diabolical/lab.html

Pull requests are tested and built, but not published. This needs one setting, once: in the repository's Settings, Pages, set Source to **GitHub Actions**. A failed first publish can be started again from the Actions tab.

`dist/` is plain static files with relative paths, so it also works from any other folder or host. The whole build is about 32 MB, and a visit only downloads the places it shows.

## Controls

| | Mouse and keys | Keys only |
| --- | --- | --- |
| Walk | A / D | Left / Right |
| Aim | Point, any direction | Up, Down and diagonals with Left / Right |
| Fire | Click or hold | X or J |
| Jump | Space, K or Z | Space, K or Z |
| Slide | C or L | C or L |
| Lie flat | S | Down |
| Stand still and aim | | Shift |
| Pause | P | P |
| Full screen | F, Esc leaves | F, Esc leaves |

## The run

- `game/Run.ts` is the whole run: road, gate, fight, end. It holds no graphics, sound or clock. What happened in a step is listed in `run.heard` as `{ kind, x }`, for the page to show and play.
- `game/zone/level.ts` is the road as data: floor, slabs, checkpoints, enemies, vents, ambush, gate. Change the zone there.
- `game/enemies/Brood.ts` holds the enemy rules and `draw.ts` their looks. The husk runs and leaps, the moth locks on and dives, the throat opens and spits aimed bolts, and the cocoon tears and drops a husk.
- `game/bosses/SaintFight.ts` holds the fight. Only the part with gold brackets can be hurt.
- `game/combat.ts` holds the difficulties: three hits on Normal, two on Hard, one on Nightmare.

`npm test` checks two things that matter when numbers change: every attack of the Saint can be dodged on every difficulty from 21 places in the room, reacting after 0.3 seconds, and a simple test player can finish the run on Normal.

## The studio intro

`/ident.html` plays the MARBAC GAMES intro on its own: 8.4 seconds, any key, click or gamepad button skips it. To play it from anywhere else:

```ts
import { playIdent } from './branding/marbac-games/ident';
await playIdent(hostElement, { audio }).done; // audio: an AudioContext that a click has unlocked
```

It covers the host element, frees its graphics memory when it ends, and never blocks: if something fails to load, `done` still settles. `timeline.ts` holds every cue (picture and sound share them), `sound.ts` synthesises the soundtrack, and `sculpt/mark.glsl` holds the shapes. After changing a shape, carve it again with `/tools/bake/index.html?run=marbac/crown,marbac/jaw,marbac/name,marbac/games` on the dev server and restart it. `/tests/pages/ident.html?t=4.6` shows a single moment.

## Where things are

| Folder | What belongs there |
| --- | --- |
| `engine/core` | The stage: fixed 60 Hz steps, input, automatic quality |
| `engine/renderer` | The renderer, its list of settings, loading of sculptures |
| `engine/shaders/passes` | One file per drawing step |
| `engine/shaders/sculpt` | 3D shapes. Development only, never shipped |
| `game` | The run, player, enemies, bosses, zone, places, start screen |
| `branding/marbac-games` | The studio intro. Independent of this game, so other games can reuse it |
| `assets/carvings` | Finished sculptures, made by `tools/bake` |
| `tools/visual-laboratory` | The laboratory: `state.ts` (values, undo, mutate, text), `presets.ts`, `main.ts` (page) |
| `tests` | Automatic tests, and test pages for the browser |

## How a frame is made

Creatures and architecture are 3D shapes carved once, in development, into normals, depth, colour, gloss and hollows. The game poses them as flat sprites on a pixel grid and lights them live: surfaces, shadows and air, lighting and smoke, corruption, particles, glow, pixels and palette, finish. Each step has its own resolution.

## Add a control or an effect

1. Add one line to `SETTINGS` in `engine/renderer/settings.ts`. The laboratory builds the control, its reset, undo, saving and Mutate from that line.
2. Read it in `engine/renderer/Renderer.ts` as `s.yourKey` and pass it to a shader. A missing uniform fails loudly.
3. Run `npm test`, which fails if nothing reads the control, and the control page, which shows whether it does anything.

## Decisions worth knowing

- **Nothing touches the graphics card before Start.** An early version carved the sculptures while loading, and the app it was opened in crashed. The cause is not proven, but that work now happens in development only.
- Quality starts at half, climbs while drawing is comfortable, and after a drop does not climb again until someone presses Full detail. One frame is drawn at a time, never queued.
- The simulation never reads the renderer, the clock or `Math.random`, so the same input always gives the same result. Multiplayer will need that.
- Shots and warnings go through `game/Marks.ts`, one list drawn in one call. `game/preview.ts` rehearses them without hurting anyone; pick one under Scene, Attack preview.
- Cyan belongs to the hero. Hot colours belong to what can hurt you.

## Measured so far

The Visual Laboratory ran at 139 frames per second (7.2 ms) on the owner's Windows machine: Ossuary look, full detail, 1500×844, normal start, 30 December 2026. Weaker graphics cards, phones and other browsers are not measured yet. The laboratory shows frame time, and per-step graphics time where the browser allows it.

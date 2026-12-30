# DIABOLICAL

A 2D action game for the browser by MARBAC GAMES. 16-bit soul, 32-bit detail, modern GPU rendering. It runs on its own WebGL 2 renderer, written in TypeScript and GLSL, with no runtime libraries.

**Now:** one living scene in three places, and the Visual Laboratory for tuning how it looks. There is no combat yet: the Saint reacts to hits, and its shots are only rehearsals.

## Run it

Needs Node 22 or newer and a browser with WebGL 2.

```
git clone https://github.com/martinbacs/diabolical.git
cd diabolical
npm install
npm run dev        # http://localhost:8200/ is the scene, /lab.html is the Visual Laboratory
npm test           # controls, looks, undo, simulation, publishing rules
npm run typecheck
npm run build      # writes dist/
npm run preview    # serves dist/
```

Two development pages need `npm run dev`:

- `/tests/pages/controls.html` moves every control to both ends and measures whether the picture changes.
- `/tools/bake/index.html` carves the sculptures again. **This is very heavy on a graphics card.** Only use it after changing a file in `engine/shaders/sculpt` or a size in `game/carvings.ts`, then restart the dev server.

## Publish it

Every change to `main` is tested, built and published to GitHub Pages by `.github/workflows/pages.yml`:

- The scene: https://martinbacs.github.io/diabolical/
- The Visual Laboratory: https://martinbacs.github.io/diabolical/lab.html

Pull requests are tested and built, but not published. This needs one setting, once: in the repository's Settings, Pages, set Source to **GitHub Actions**. A failed first publish can be started again from the Actions tab.

`dist/` is plain static files with relative paths, so it also works from any other folder or host. All three places together are about 23 MB; a visit downloads about 12 MB for the first place and 5 to 6 MB for each further one.

## The studio intros

`/ident.html` plays all four MARBAC GAMES intros on their own. They last 7 to 10 seconds, and any key, click or gamepad button skips them.

- **Supper** (`branding/marbac-games/supper`) is the default and fits any game. One shot: the name in loose spaghetti on an empty plate, then the camera moves up to the same man eating it. It borrows the man and the fork from Spaghetti.
- **AI SLOP** (`branding/marbac-games/slop`) is stored for later use: the name fades in with taste, until a hand intervenes.
- **Spaghetti** (`branding/marbac-games/spaghetti`) is stored for later use: more serious, then a handful of spaghetti and a man who was clearly generated. The man is invented and should stay that way: no real person's likeness.
- **The Roar** (`branding/marbac-games/roar`) is stored for later use, for dark games.

A stored intro is only loaded by pages that import it.

```ts
import { playIdent } from './branding/marbac-games/ident';
await playIdent(hostElement, { audio }).done; // audio: an AudioContext that a click has unlocked
// A stored one: import { ROAR } from './branding/marbac-games/roar' and pass { audio, show: ROAR }
```

It covers the host element, frees its graphics memory when it ends, and never blocks: if something fails to load, `done` still settles. In each folder `timeline.ts` holds the cues that picture and sound share, `sound.ts` synthesises the soundtrack, and `sculpt/` holds the shapes. After changing a shape, carve it again with for example `/tools/bake/index.html?run=supper/platter` on the dev server and restart it. `/tests/pages/ident.html?t=3.2` shows a single moment, and `&show=roar` or `&show=spaghetti` or `&show=slop` picks a stored one.

## Where things are

| Folder | What belongs there |
| --- | --- |
| `engine/core` | The stage: fixed 60 Hz steps, input, automatic quality |
| `engine/renderer` | The renderer, its list of settings, loading of sculptures |
| `engine/shaders/passes` | One file per drawing step |
| `engine/shaders/sculpt` | 3D shapes. Development only, never shipped |
| `game` | Player, boss, places, encounter, start screen |
| `branding/marbac-games` | The studio intros. Independent of this game, so other games can reuse them |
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

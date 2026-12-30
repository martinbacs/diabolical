# DIABOLICAL

A 2D action game for the browser by MARBAC GAMES. 16-bit soul, 32-bit detail, modern GPU rendering. It runs on its own WebGL 2 renderer, written in TypeScript and GLSL, with no runtime libraries.

**Now:** one living scene in three places, and the Visual Laboratory for tuning how it looks. There is no combat yet: the Saint reacts to hits, and its shots are only rehearsals.

## Run it

Needs Node 22 or newer and a browser with WebGL 2.

```
git clone https://github.com/martinbacs/diabolical.git
cd diabolical
npm install
npm run dev        # http://localhost:8200/ is the scene, /lab.html is the Visual Laboratory, /sound.html the listening room
npm test           # controls, looks, undo, simulation, sound, publishing rules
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
- The listening room: https://martinbacs.github.io/diabolical/sound.html

Pull requests are tested and built, but not published. This needs one setting, once: in the repository's Settings, Pages, set Source to **GitHub Actions**. A failed first publish can be started again from the Actions tab.

`dist/` is plain static files with relative paths, so it also works from any other folder or host. All three places together are about 23 MB; a visit downloads about 12 MB for the first place and 5 to 6 MB for each further one.

## Where things are

| Folder | What belongs there |
| --- | --- |
| `engine/core` | The stage: fixed 60 Hz steps, input, automatic quality |
| `engine/renderer` | The renderer, its list of settings, loading of sculptures |
| `engine/shaders/passes` | One file per drawing step |
| `engine/shaders/sculpt` | 3D shapes. Development only, never shipped |
| `game` | Player, boss, places, encounter, start screen |
| `assets/carvings` | Finished sculptures, made by `tools/bake` |
| `tools/visual-laboratory` | The laboratory: `state.ts` (values, undo, mutate, text), `presets.ts`, `main.ts` (page) |
| `engine/audio` | The sound system: buses, voices, places, music that changes on a bar line |
| `game/audio` | Which sounds and tracks exist, and their rules. `tracks.json` is written by the render |
| `assets/audio` | Finished music and sounds, made by `tools/audio` |
| `tools/audio` | The synthesiser, the scores and the sound recipes. Development only, never shipped |
| `tools/listening-room` | The page `/sound.html`: every track and sound on a button |
| `tests` | Automatic tests, and test pages for the browser |

## How a frame is made

Creatures and architecture are 3D shapes carved once, in development, into normals, depth, colour, gloss and hollows. The game poses them as flat sprites on a pixel grid and lights them live: surfaces, shadows and air, lighting and smoke, corruption, particles, glow, pixels and palette, finish. Each step has its own resolution.

## Add a control or an effect

1. Add one line to `SETTINGS` in `engine/renderer/settings.ts`. The laboratory builds the control, its reset, undo, saving and Mutate from that line.
2. Read it in `engine/renderer/Renderer.ts` as `s.yourKey` and pass it to a shader. A missing uniform fails loudly.
3. Run `npm test`, which fails if nothing reads the control, and the control page, which shows whether it does anything.

## Sound

All music and effects are original and made by code in `tools/audio`: oscillators, ladder filters, drums and effects written from scratch, in plain TypeScript. The music is a stand-in for now: one simple, tight beat in `beat.ts`, which `zone.ts` plays bare and `boss.ts` plays a tad faster, with one more piece for each phase. To swap a track, replace that file (or its mp3 and its entry in `tracks.json`) and keep the section names: the game asks for `intro`, `zone` and `phase1` to `phase3`.

```
npm run audio              # makes everything again, about two minutes, needs Node 22.18 and ffmpeg
npm run audio -- zone      # only what you name: zone, boss, ambience, sounds, or one sound such as shot
```

`/sound.html` is the listening room. Its fight button plays shots, hits and attacks over the music, to judge the balance.

In the game:

```ts
const audio = new GameAudio();   // silent until unlock
void audio.unlock();             // inside the Start click; no need to wait for it
audio.view(cameraX, halfWidth);  // every drawn frame
audio.play('shot', x);           // the names are in game/audio/GameAudio.ts
audio.music('zone');             // or 'boss', or null for silence
audio.phase(1);                  // boss phase 0, 1 or 2, reached at the next bar line
```

- The simulation emits events as plain `{ kind, x }` and never touches sound.
- Balance lives in the files. Every sound has a `level` in `tools/audio/sounds.ts` and every instrument one in its track, measured in LUFS.
- Add a sound: one entry in `tools/audio/sounds.ts`, one in `EFFECTS` in `game/audio/GameAudio.ts`, then `npm run audio -- itsName`.
- Decoders add different slivers of silence to an mp3, which would break loops. Each track hides one tick before the music, and the player finds it.

## Decisions worth knowing

- **Nothing touches the graphics card before Start.** An early version carved the sculptures while loading, and the app it was opened in crashed. The cause is not proven, but that work now happens in development only.
- Quality starts at half, climbs while drawing is comfortable, and after a drop does not climb again until someone presses Full detail. One frame is drawn at a time, never queued.
- The simulation never reads the renderer, the clock or `Math.random`, so the same input always gives the same result. Multiplayer will need that.
- Shots and warnings go through `game/Marks.ts`, one list drawn in one call. `game/preview.ts` rehearses them without hurting anyone; pick one under Scene, Attack preview.
- Cyan belongs to the hero. Hot colours belong to what can hurt you.

## Measured so far

The Visual Laboratory ran at 139 frames per second (7.2 ms) on the owner's Windows machine: Ossuary look, full detail, 1500×844, normal start, 30 December 2026. Weaker graphics cards, phones and other browsers are not measured yet. The laboratory shows frame time, and per-step graphics time where the browser allows it.

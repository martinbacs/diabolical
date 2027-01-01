# Zone 3, the first rooms: the Unseen

Nothing is settled until it is looked at. The cursor is the look (with keys alone, a point ahead of the gun). Rules: `Room.ts`. Places: `shape.ts`. Camera and drawing: `Unseen.ts`. By eye: `/tests/pages/room.html?checkpoint=0..4`, then `go(seconds, keys, [gaze x, y])`, `go(seconds, 'bot')`, `draw()`.

| What | Unwatched | Watched | The physics | Where the game bends it |
|---|---|---|---|---|
| Ground, walls | dots: he falls or walks through | solid, for 1.35 s after | [Zeno effect](https://en.wikipedia.org/wiki/Quantum_Zeno_effect): watching a particle in a lattice changes how it tunnels | A real thing is measured by anything it touches, his feet too. No observer is needed |
| The Undecided | three places at once, 60/25/15 likely, brightness shows it. Harmless | one body. A place that was looked at and empty goes out, the others grow brighter | the Born rule; finding nothing is a measurement too | it falls back into three places by itself |
| The Many (`Many.ts`, `sea.glsl`) | a sea of waves: four swells, the highest the likeliest. It gathers in one of them when it likes, and all of it comes up there | the swell has to decide: it is pulled up before it is ready and hangs open for longer, or it was empty and goes out | [interference](https://en.wikipedia.org/wiki/Wave_interference): where waves cancel nothing is ever found, so between two swells he is always safe from what rises | the swells stand still, so that he can read them |
| The Choir | fire through two openings lands in stripes, he stands between them | at an opening: it lands under the two of them | [double slit](https://en.wikipedia.org/wiki/Double-slit_experiment): knowing the way removes the fringes, little by little | each spark of a real pattern lands alone, by chance |
| The Vow (later) | two bodies, one fate | | entangled outcomes agree | [nobody can steer the far one](https://en.wikipedia.org/wiki/No-communication_theorem) by looking at the near one |

Unwatched, a creature is one running wave (`waves.ts`, `strand.frag.glsl`): it swells at each place it could be in, highest where it is most likely, and the crests light slices of a body there as a hint. The look tightens a swell until it breaks into the body, or into nothing.

Rules that keep it readable: waves are pale and never hurt. Fire colour means real, and only real things hurt. Every blow winds up first, and what hurts is read from the same body that is drawn (`blades`, `chest`).

Eyes: everyone who stands along the road keeps theirs shut. Each time he makes something real, they open a little.

## The Watcher, at the end

The one who has been looking all along: an eye in a crown of bone nails, hung between a living mask and a skull. Rules: `Watcher.ts`, every number at the top. Drawing: `eye.ts`. Meshes: `tools/gaze/watcher.ts` (`npm run gaze -- o-ball`). Test player: `tests/watcher.ts`. By eye: `room.html?checkpoint=5`, `world.room.rouse(1)` starts a phase; in admin mode (F2) "Watcher 1" to "Watcher 3".

It is built like the other bosses: three patterns a phase, always in the same order, one thing changed from the second time round, never more than two dangers at once, and a pattern dodged without a scratch leaves it open for a few beats, when shots do three times as much. Health is for one rifle.

1. **Alive and Dead.** Which mask is real is decided by his look, and he may change his mind until just before the blow. The living one burns along its look, a little slower than he runs. The dead one sends ash from both walls. If he looks at neither, one settles by itself, late. Only the real one can be hurt.
2. **It Looks Back.** The eye opens. There is only as much floor as it or he looks at. Its nails break pieces out of it, its look walks away and has to be followed, and when it shuts its eye only his own look holds the ground.
3. **Two Minds.** Two eyes. Fire through both stands in stripes, he stands between them; if he looks into one eye, it stands under the two of them instead.
4. **Look.** Nothing attacks and shots do nothing. He has to look into it for three seconds.

To retune the look: `SETTLE` (how long until it counts), `HOLD` (how long it stays), `LOOK` in `shape.ts` (how wide it is), `FACE.lock` (until when he may change his mind).

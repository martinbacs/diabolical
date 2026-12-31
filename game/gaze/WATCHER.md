# The Watcher

The boss of the third zone: the thing that has been looking all along. Rules in `Watcher.ts`, tests in `tests/watcher.test.ts`. Nothing is drawn and nothing is in the game yet.

**One sentence:** it is dead and alive until you look, and it is looking at you too.

The fight teaches nothing new. It asks for what the zone already taught, one lesson per phase, and in the third phase two at once. The last phase asks for the opposite of all of them: stop shooting, stop running, and look.

## The four phases

| Phase | What he sees | What looking does | What hurts | How to get away |
|---|---|---|---|---|
| **Both** | A living and a dead face, two pale ghosts, left and right | The one he looks at becomes real. Unwatched, one settles by itself, 0.65 s before the blow. | Living: a burning look where he stood, which follows him. Dead: the jaw falls, and low ash comes from both walls. | Living: run, it is slower than he is. Dead: to the middle, and jump once. |
| **It looks back** | One great eye over a floor in six pieces | A piece of floor is only there while he or the eye looks at it | A nail through the place where he was when it could no longer bear to see him. The piece breaks for 2.6 s. | Look at another piece, and get there. |
| **Waves** | Two pupils, one fire in drifting stripes | Looking at a pupil makes the fire choose: a lump under each pupil, and that pupil can be hurt | The fire; from the second fire on also a wave of ash from the far wall. With one pupil left, one broad fire that follows him. | Stand in the dark stripe, move when it turns into lumps, jump the ash there. One pupil left: get to the other side of it early. |
| **Last** | It is open, and does nothing | Three seconds of looking straight into it end the fight | Nothing | - |

Both life and death have to reach zero in the first phase, so he can't keep choosing the face he likes. In the second phase the eye is only open while it sees him: hiding from it is safe, and gets him nowhere.

## The physics, and where the game bends it

| In the fight | Real | Bent |
|---|---|---|
| Two faces, one result | Superposition, and a measurement with one of two outcomes | He gets the outcome he looks for. A real measurement is random. |
| Looking for the dead face when it is gone finds the living one | Finding nothing is a measurement too | - |
| Floor that is firm where someone looks | A measured place stays measured for a while | Things that are not looked at do not really vanish |
| The eye's look counts as much as his | Wigner's friend: an observer can be observed | Taken literally |
| Stripes, and lumps when a pupil is watched | The double slit, with and without knowing which way | Fire instead of single particles |
| One broad fire when one pupil is dead | A single slit gives one broad band | It follows him |

Symbols, not explained in the game: the two faces are one face; the nail is what being seen feels like to it; it dies of being looked at for as long as it has looked at him.

## For the drawing

- Ghosts are pale and harmless. Fire colour is real and dangerous. No markers.
- Living face: the eyes open and gather light, and the head turns to him until 0.4 s before the blow. Dead face: the jaw sinks.
- The nail starts out of the pupil when it can bear him no longer. It must be seen coming down over that place for the whole 0.95 s.
- While the pupils call, the pale ghost of the stripes already lies on the floor.
- No statue that covers its face or moves when unwatched.
- `solid(w, side)` says how solid each face is, `lumps` and `fire` how bright the fire is at a place, `w.held` how firmly he looks at something that matters.

## For the zone that uses it

`begin(level, phase, seed)`, then each step, after the hero has moved, `step(w, hero, gaze, dt)`. `gaze` is the point he looks at, or null. The floor under him is `floorAt(w, x)`; after a fall, `firm(w)` gives the middle of a piece to put him back on. `targets(w)` is what can be hurt. `w.events` holds the sounds and sights of this step. When `w.won` is true the zone pulls the camera out from smaller than an atom to colossal.

Admin mode needs a shape for each of these names: `Its burning look`, `Nail`, `Its fire`, `Wave of ash`.

## What is tested

A test player who sees everything 0.2 s late wins the whole fight on all three levels, in 104 to 111 s with perfect aim. It is hit 0 or 1 times, and on Nightmare falls twice. Standing still is punished in every phase, and so is mashing the dash. Never looking at the floor fails the second phase, and not looking at a pupil leaves both unhurt in the third.

Not tested: whether a person can follow it, whether it can be read from the picture (there is none), and the keys-only gaze. All numbers may change once people have played the gaze room.

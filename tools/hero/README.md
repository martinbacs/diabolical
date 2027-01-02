# The hero

A sculpture in GLSL (`engine/shaders/sculpt/hero.glsl`) is posed by a small skeleton (`poses.ts`), carved once per animation frame (`clips.ts`), shrunk to sprite texels and packed into `assets/hero/hero.webp` with a frame list in `hero.json`. The game only loads those two files. It never compiles the sculpture.

- **Carve again** after changing the shape or a pose: run `npm run dev`, then open `/tools/hero/bake.html` and press the button (about 15 seconds without a graphics card).
- **Look at poses:** `/tools/hero/sheet.html?clips=run,spin&scale=3`. Add `&whole` to draw legs-only or torso-only clips as a full body.
- **Play the scripted run** used for stills and video: `/tools/hero/film.html?t=3`. The page exposes `seek(seconds)`.

## The sheet

Three pictures side by side: normal and depth, colour, then gloss, glow and hollows. Blue 0 in the first picture means empty. The first row is the lowest row of each frame. A frame is `[u, v, width, height, left, bottom, hipX, hipY, muzzleX, muzzleY]`: texels first, then sculpture units.

Legs and torso are separate frames that sort by depth, so he can run, land or fall while aiming at any of nine angles. The torso follows the hip point of the current leg frame. Somersault, prone, slide, dash, hurt and death are whole-body frames. While he shoots in a somersault, `ball` (his body without the near arm) keeps turning and `arm` (that arm with the rifle) is laid over it at the angle he aims. He rolls folded like a machine and turns about his own middle (`pivot`), so no frame of the roll reaches further than 13 units from it.

## In the game

`game/player/Hero.ts` is the player. `box` is the part that can be hit; shoulders, blades and gun never count. `hit(fromX)`, `die()` and `rise()` are ready for the fights to call. Nothing in it uses the clock or random numbers, so the same input always gives the same result.

How he moves is set by the constants at the top of that file and by `move()`. `stamina` (0 to 1), `winded`, `sprinting` and `state === 'dash'` are there for the screen and the sound. All of his state is plain data, so tests can copy him and look ahead.

`weapons` holds what is in each hand; the second may be `null`. `strike` fires the first and `strike2` the second. While `twin` is true he fires both, in turns, and cannot walk or drift. The `twinNear` and `twinFar` frames show both rifles with one of them kicking.

### Holding on, falling, being thrown

All of these are off until a level sets them.

| Set | What it does |
| --- | --- |
| `grip(x, y)` | `'wall'` where he can climb all over (asked 26 above his feet), a height where there is a bar to hang from (asked `HANG` above his feet). W takes a wall, a bar catches him as he falls. Space leaps, S with Space drops |
| `carry(x, y)` | speed of what he stands on or holds |
| `gust`, `gravity` | a sideways wind, and how heavy he is (1 is normal) |
| `falling` | the long fall seen from behind: `{ r }` or `{ x, y }` is the room he can steer in. `x, y` is then the middle of his body, and no shots are made: read `fired` |
| `flung` | he hangs limp and turns over; the level moves him |
| `sight` | how far above and below him shots live |

`on` says what he holds: `wall`, `bar`, `fall` or `flung`. `fired` lists the shots of this step with the muzzle. A pose with a `view` is carved from another side (`dive` and `limp` in `clips.ts`).

### The hook claw

`game/player/claw.ts` says what can be bitten and draws the claw. It is off while `hooks` is null.

| Read or set | What it is |
| --- | --- |
| `hooks` | what can be bitten, set anew each step: `{ id, x, y, light? }`. They may move. Reach is `REACH` (170) from his shoulder |
| `aimed` | the id the claw would go for now |
| `on === 'rope'`, `claw` | he hangs from `claw.id` |
| `yanked` | id of a `light` hook torn loose in this step |
| `clawed` | `throw`, `bite`, `miss` or `leave` in this step, for sound |

A ring 125 above the middle carries him over a gap of 200 from a run, landing at about 190 a second. With W held after the bite his feet are above 85 in under half a second when the ring hangs at 150. He hangs in it like a weight: left and right add a little each time he swings that way, and no key holds him off to one side. The claw hauls him in once when it bites, further while W is held from the start; after that he winds by hand, at about 75 a second. Numbers: `CLAW`. `drawRing` draws a ring.

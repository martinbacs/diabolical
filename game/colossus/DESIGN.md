# The One Who Kneels

The second zone. You climb a living giant, 130 times as tall as the hero, and it notices. About four minutes.

**Its idea:** the road is a body part, so the world moves while you stay level. You always play on one line, flat, on `(s, y)`; that line bends through a real 3D world (`space.ts`). The camera belongs to the stage, not to the hero: he keeps full control while it travels.

| Part | What happens | The camera |
| --- | --- | --- |
| 0. Cast out | The church of the first zone is crushed round him (`game/bosses/Fist.ts`) and he is blown out through its roof, between claws that close behind him, and lands on the ridge. The giant itself is never shown. About five seconds, a jump skips it, and it stays away with reduced motion. | Follows him all the way, once round, and hangs back until he is a spark before the black sun. |
| 1. The Offering | What is left of the church burns behind him, and he runs along a bony ridge. Husks. | Close and dark. Then it pulls back, and back: the church stands in the palm of a giant, the ridge is its arm. Its three eyes open. |
| 2. The Swat | It slaps at him like at a fly. Four fingers as thick as towers land across the road: stand between them, or run. | Widens for each slap. |
| 3. The Turning | Locked fight on the forearm while the arm is raised. | He stays level and the world rolls ninety degrees behind him. |
| 4. The Scraping | The other hand ploughs along the arm behind him. Burning wounds to jump, throats to shoot. | Swings round to look back at the hand. The elbow bends under him. |
| 5. The Throw | It shrugs. He is flung up past the face. | One full turn around him, slowly. |
| 6. The Crown | The fight. He runs round its halo, and its head turns after him. Three eyes to burst. | Always faces the head, so it orbits as he runs. |
| 7. Swallowed | The halo breaks, he falls into the open mouth and down the throat. | Looks straight down the throat behind him. |

**Look:** a black sun with an amber crown over a violet-black storm; other giants kneel far away in the haze. Its blood is danger: black, with cold stars in it and a sick green rim (`THEMES.giant.blood`, `Blood.ts`, `blood.frag.glsl`). No fire in this zone. Orange is only its eyes, cyan is only the hero.

**Rules that stand:** no markers anywhere. Body, light and sound give attacks away. Only the part that attacks can be hurt. Every attack must have an escape a player would try on seeing it. Same input, same result: no clock, no Math.random in rules.

## Files

| File | What |
| --- | --- |
| `shape.ts` | Measurements that the sculpture, the rules and the drawing share |
| `space.ts` | The bent road and the camera |
| `Cast.ts` | Part 0, drawn: his path, the camera's keys, the claws, the debris |
| `Climb.ts` | Rules for parts 1 to 5 |
| `CrownFight.ts` | Rules for part 6 |
| `Fall.ts` | Rules for part 7 |
| `Colossus.ts` | The zone as a `World`: joins the parts, camera moves, drawing |
| `tools/colossus` | The sculptures. `npm run giant -- skull` carves one again |

## CrownFight.ts, the contract

```ts
export interface Fight { hp: [number, number, number]; face: number; jaw: number; phase: number; won: boolean; events: Event[]; /* what is drawn: */ attacks, globs, clots, drops ... }
export const GAPS: number[]            // which halo pieces (0..TILES-1) are missing
export function floorAt(s: number): number   // 0, or -Infinity over a gap. s is any number; the halo repeats every 2 * PI * RING
export function begin(level: Level, phase?: number): Fight
export function step(f: Fight, hero: Target, dt: number, cam: number): void   // Target is from game/combat.ts, its x is s
```

- The zone sets `fight.eyes` before each step: where the eyes are seen, with the head as it sways, so that what he aims at is what he hits. Without it:
- The hero's shots fly in the flat plane. `eyeOnPlane(eye, face, cam)` says where an eye seems to be there; a shot near that point hits it.
- `face` is where on the halo the head looks. It follows the hero with limited speed, so he can outrun its gaze.
- The view is about 610 wide and 344 high there, so he is smaller than in the first zone and there is more room.
- Every living eye he can see can always be hurt (`targets()`), and the living ones suffer together (`wound()`), so there is always something steady to shoot at. `heat` is how bright each one burns when it attacks.
- **Its idea: it is sick, and what it brings up stays.** Three patterns a phase, always in the same order, each with a `twist` from the second time round. The first phase has one thing at a time. The second leaves lumps lying in the way of the next blow. In the third he meets on the way back what he left on the way there. So he decides early what to shoot: the eye, or the way he will need.
- A pattern that never touched him leaves it open (`SLUMP`, `slumped()`): the air clears, the head sinks and a shot does three times as much. The lumps stay but do not ripen meanwhile. The zone clears `clean` when he falls through a gap.
- `late`: when a great blow makes the picture stand still (`HALT` in `Colossus.ts`), the pattern catches up with the music afterwards.
- Health is for one rifle: about 32, 40 and 55 seconds for a player who dodges nearly everything.
- `jaw` 0..1, `nod` and `lean` -1..1.
- The attacks, all in `attacks` with `t` and the moment they strike, `warn`:
  - **Gaze:** an eye presses out a jet; `x` is where it cuts along the halo, from `warn` on. Jump it.
  - **Weeping:** tears (`globs`, `flight()`) come down from the burst socket and lie there as lumps. Change pace, or shoot them in the air.
  - **Retch:** a cough: rows of small lumps, each row into the gaps of the last (`COUGH`).
  - **Lumps** (`clots`): three shots of the rifle. Left alone they swell, burst after `CLOT.ripe` beats and spray `CLOT.spray` drops. A blow of its own hand bursts them too.
  - **Slap:** four fingers at `x + FINGERS`, down at `warn`, and again every `DRUM.gap` beats, moved over by `DRUM.move` into the gap he stood in. Step beside it, then step back.
  - **Ride** (`wipe`): the flat hand lies down beside him and is dragged along the halo, nails first (`x` is their tip, `WIPE.wide` back to the wrist). Its front is solid and hurts; its back, `WIPE.back` high, is ground that carries him (`ground()`, `carry()`). Hop over the nails, ride it, shoot the open eye; when it stops it flings him up. The way out is the hand itself: nothing is hung in the air to save him.
  - **Spew:** `x` is where the mouth points, `edge` the front of the flood, `dir` its way round, `back` when it comes from in front of him. Behind the edge everything is under it for `FLOOD.tail`, `depth()` high. It is faster than he runs and slower than he sprints, and it comes on harder the further away he is (`haste`, `rush`), so a head start is no rest and a stumble is not the end. Run round the head, save the breath, jump the gaps and the lumps or shoot them out of the way.
- Nothing pushes him. He moves only where he wants to, except on the back of the hand.
- When they have had enough, the eye that was hit bursts, the others fill again and the next phase begins. That clears the air.
- Falling through a gap belongs to the zone: `firm(s)` says where to put him back.
- Bars, beats and `pulse` work as in `SaintFight.ts`.

## Second pass: the hook and its own vermin

The user's rule: every level has its own enemies, with abilities you learn to avoid, and the road teaches what the boss then demands. And every attack must be readable from the picture alone: what you see is where it hurts. Draw on his plane, or it lies (perspective moves things that stand nearer the camera).

What the zone teaches, in order. Each thing is met alone first, then under pressure, then at the head:

| Where | s | What happens |
|---|---|---|
| After the reveal | 665..885 | A wound too wide to jump, with a rib arching over it. Two wells throw blood up beside the ring at a slow beat (`WELLS`), so the swing has to be timed. He learns the hook. |
| Offering | 60..590 | The hound, alone, then two; the cantor. The reveal waits until they are dead. |
| Swat | 900..1295 | Three slaps: four fingers, stand between them. Its vermin come from both sides meanwhile (`CROWD`), and it strikes them too. Then the hand lies down flat ahead of him and wipes the road clean, no gaps (`WIPE`). He hangs from the ring above, wound up short with W, and it passes under him. |
| Turning | 1337..1693 | Six waves; from the fourth on the next comes before the last is dead. Who dies in the second half starts there again (`HALF`). |
| Scraping | 1790..3300 | Two wounds too wide to jump, taken with the hook while the hand is behind him. A well in each. |
| Crown | halo | The same flat palm comes back, and hooks hang from the fingers of the crown. |
| Swallowed | throat | No creatures: they made it hard to tell what to dodge. |

**Who owns what.** The hook, its cable, poses and movement: `game/player` (hero). The creatures: `game/colossus/vermin/` (enemies). `CrownFight.ts` and the places of its hooks: boss fights. Everything else here, and where all of it stands on the road: the zone.

**The hook's contract.** The world sets `hero.hooks = [{ id, x, y }]`, the places the claw can bite, in flat road units, and null where he has no claw. The hero needs nothing else. `Colossus.flatten` already puts limbs, pieces and marks on the bent road, so the cable is an ordinary limb in flat units.

**The creatures' contract.** They live in the same `Yard` as `Brood` (`foes`, `bolts`, `events`, `floor`), in flat units, one step each frame, no clock and no chance. `hatch`, `live`, `heart` and a draw function with the same shape as `drawFoe`. The throat's creature works with `x, y, z` like the moths in `Fall.ts`.

### The vermin, as built (`vermin/`)

| Creature | What it does | What gives it away | The answer | Asked again at the head by |
|---|---|---|---|---|
| Tick (hound) | Crawls up in the open, leaps head first into the skin and bursts out below him as spikes | The leap; its comb coming up through the skin | Be somewhere else, shoot it before the leap or while it hangs there dizzy. Out of sight for .8 s at most | The slap |
| Cantor | Three drops of blood circle it as a shield; it throws them one by one, then comes down and drinks new ones | It draws the drop back out of its circle | Shoot past the drops or through them (two shots each); it is bare while it drinks | |
| Twins | Two imps swing a rope of blood, faster and faster | The rope itself, their bodies, the sound of each turn | Jump when it comes round. Kill one and the other is pulled off its feet, then runs at him | |
| Glutton | Opens a hole in space: draws in him, his shots, everything that flies; then throws up drops in an arc | It rears and gapes | Run against it, or feed it: hurt twice while it draws in, and if it dies then it takes the others with it. The arc passes over whoever stands under its chin | |
| Sty | Whatever its eye looks at burns, from its foot outwards | Lids peel open, the eye rolls to the ground | Jump the flames. Only an open eye can be hurt | The gaze, the burning eyes |
| Lash | One long whip, high or low | High: reared up tall behind it. Low: folded up in front of it | Lie flat, or jump | The teeth |
| Molar | Leaps to where he stood | Squats until its roots splay | Run underneath. The crown turns shots away, the roots don't | The slap |
| Blister | Floats over him and drips; popped, it lets everything go | It swells and a drop grows below it | Change pace, and pop it when it isn't overhead | The weeping |

Their bodies are one kit of bones (`tools/colossus/vermin.ts`, carve with `npm run giant -- p-skull`), posed in `vermin/bodies.ts`, with `SIZE` for how large each stands. They are demons grown out of the giant's own flesh and bone: horns, jaws, ribs, small deep eyes. Lean and pointed, never round and smooth, never cute. Bone and dark flesh are calm, ember eyes are awake, and only what hurts right now burns white. A detail thinner than two units is noise at game size, so few and thick bones:

| Creature | Who it is |
|---|---|
| Tick | A horned hound, long skull low over the ground. Bursts up as bone thorns; after its strike it is stuck to the hips and claws at the ground |
| Sty | A horned priest on its knees. It doesn't look: it lifts up what looks, an eye in a ring of thorns |
| Lash | Bent over backwards on all fours, its head hanging upside down. The whip is its own gut and spine, with a horn for a blade |
| Molar | A starved bearer under the horned skull of something far larger |
| Blister | A gargoyle with torn wings that can keep nothing down. Its ribs heave and the blood gathers in its jaws before it falls |
| Cantor | A goat skull and rags, hanging in the air as if nailed there. Throws its head back to sing |
| Twins | Two imps with ram's horns and one gut between them |
| Glutton | Jaws of ribs from hip to shoulder, and what little body it needs to carry them |

All of them climb out of the skin, follow him with their heads, wince, open their jaws when he bleeds, and take most of a second to die. `Keeper` holds these feelings; the rules know nothing of them. `Mesh.own` gives small creatures clean colours instead of the giant's.

`whip()` gives the rules and the drawing the same points. `tests/vermin.answers.ts` holds the plain answer to each; `tests/vermin.test.ts` proves it works on all three difficulties and that standing still doesn't.

## The end of it (parts 7 to 10)

Rules in Fall.ts and Heart.ts; drawing in throat.ts, Depths.ts and Beyond.ts. Colossus.ts joins them.

- **7, the fall.** No creatures. A plunge of 46 seconds, 620 to 860 units a second (700 to 1360 was too fast to play, 320 to 430 felt like floating). The gates are set in seconds, so the speed takes no time to react; shreds rushing past along the walls, the shaking and the wind sell it. What has a hole is steered through (iris, flap, a ring of hanging clots), what has none is shot open: a skin tears when its knots are burst, clenched teeth break one by one. From the first ring of clots on more and more of it turns (`spin`); `home` is how it stands when he gets there. `Fall.COURSE` is the list, in seconds.
- **8, what lived in its heart.** The throat runs on into its chest, and gravity swings round. He runs on the inside of a wheel of ribs (once round is about 3500 units). The heart hangs in the middle in its vessels, dead to look at; it comes down, opens its eyes and roars. After the first phase the spirit tears its way out of it, and after each phase it throws him across the wheel. Everything that hurts comes from its body: hands, mouth, jaws, and in the end the ribs it tightens. Each phase is one idea with three patterns, always in the same order, on the beat of the boss track; from the second time round each has one twist (`then` in `PHASES`). Its idea: the room is its body. Only what glows can be hurt: its mouth when it uses its mouth, its eyes when it uses its hands or its teeth are stuck. A whole pattern without a hit leaves it spent and open for three beats, at double damage. No hooks, no second place to stand. tests/heart-ways-* prove a way through every pattern, plain and twisted, without a dash.
- **Its vessels** (`VESSELS`). Ten arteries hang from the heart to mouths in the floor, there from the start. When it squeezes (`pump`, seen in the heart and as a lump running down each vessel) blood is spat out of the mouths `VESSELS.run` beats later (`drops`, `SPIT`), every second time between those of the last. In the first phase only as an attack of its own (`pulse`), from the second on every `PUMP` beats under everything else. A vessel can be shot through at its knot: that place is quiet until it has grown back after `VESSELS.back` beats. Those shots do not hurt the heart, so he chooses: the heart now, or a place to stand in later.
- The dead it screams out (`SOULS`) come as a wall too close to slip through everywhere; he shoots himself a hole. The next wall flies through the gaps of the last.
- **9, it bursts.** Seconds, no rules: `Beyond.blast`, `blaze`, `flung`, `look`. A new press of jump skips it after a second. The black sun is a shut eye (engine/shaders/passes/gaze.glsl, `scene.look`). It opens, tightens when it sees him, and he falls in through the pupil. Zone three uses the same eye. The pupil is dark, then one dot of light, white and silence (`last`, `WHITE`), and the zone is over. The next zone starts on that white.
- `fade` in a frame goes from -1 (white, over everything) through 0 to 1 (black).

## Third pass: the giant's blood

Fire belongs to act 1. What burned here is now what the giant bleeds: black and deep, with cold stars in it, and a thin, cold, bone-white skin (`blood` in themes.ts; it was yellow-green, which looked alien) that nothing else in the zone has. That colour means it hurts, or is about to. The shared look is `common/blood.glsl`; `Blood.ts` draws it flat (drops, clots, streams, waves, pools, spouts), `mesh.frag.glsl` draws it on meshes (material FIRE, and `Mesh.glow` on a creature). The creatures themselves stand in cold white light from above, which the giant never gets, and burst into drops when they are slain (`Keeper.burst`).

The hand on the climb is its own size, `HAND` (.62) in Climb.ts, with `FINGERTIPS` and `WIDE`; spread like the head's `CLAWS`. Three creatures that drink the blood have their rules in `vermin/Stars.ts`.

## Fourth pass: layer upon layer

The user's note: the road threw everything at him at once. Now each thing is met alone, and they are only joined further in.

1. Ticks, then a cantor, then the look back. 2. The blood gap with its ring, and nobody there. 3. A stretch with creatures only. 4. When the last one is dead and it is quiet (`SWAT.quiet`), the claw, once. The camera steps back only when the hand is already on its way. 5. The raised arm: each wave adds a kind. Half way (`HALF`) the flat hand sweeps the road, alone; its ring hangs there from the start, on a rib that is snapped off (`BROKEN`) so that it hides nothing. In the last two waves the claw comes among the creatures. 6. The hand from behind comes in two turns (`RAKE.turns`), with few creatures ahead, and lets go between them so that he can stand and shoot.

The claw follows the rule in game/clear.ts: shadows under the fingers, pale nails, an answer to a close miss.

# DIABOLICAL

A 2D action game for the browser by MARBAC GAMES. 16-bit soul, 32-bit detail, modern GPU rendering. It runs on its own WebGL 2 renderer, written in TypeScript and GLSL, with no runtime libraries.

**Now:** one playable run through three acts: the Procession, a road that first teaches running, jumping, shooting and dodging one at a time, then three kinds of enemies, an ambush, breathing lungs that throw him across the pits, and three checkpoints, and at its end the fight with the Pelvic Saint. Behind it stands the second zone, The One Who Kneels, and its ending leads into the third, Under the Cloth, seen from above, where a horde moves as waves under a living field (`game/swarm`), and the spider that ends it (`game/swarm/boss`). All three can be chosen on the start screen. What is still being worked on stands under Levels, in the row In progress: The Unseen, the first rooms of a zone where nothing is settled until it is looked at, and the mouse is the look (`game/gaze/DESIGN.md`), and a flying test. The order of the zones is `NEXT_ZONE` in `game/admin/spots.ts`. Beside it are the older scene in three places and the Visual Laboratory for tuning how it all looks. It has its own music and sound effects. How everything in it should look is in `STYLE.md`.

## Run it

Needs Node 22 or newer and a browser with WebGL 2.

```
git clone https://github.com/martinbacs/diabolical.git
cd diabolical
npm install
npm run dev        # http://localhost:8200/ is the game, /scene.html the older scene, /lab.html the Visual Laboratory, /sound.html the listening room
npm test           # controls, looks, undo, simulation, sound, publishing rules, fairness of the fight, a full run
npm run typecheck
npm run build      # writes dist/
npm run format     # writes all code the same way, one statement to a line; run it before every commit
npm run preview    # serves dist/
```

Some development pages need `npm run dev`. Restart it after the hero's sheet changes, or his frames are cut wrongly:

- `/tests/pages/run.html` shows chosen moments of a run. `?from=2` starts at a checkpoint, `?saint&phase=1&only=bite` in the fight. In the console, `play(300)` lets the test player play 300 steps and `show()` draws.
- `/tests/pages/room.html` is the third zone. `?checkpoint=0..3`; in the console, `go(5, 'bot')` lets the test player play 5 seconds and `draw()` draws.
- `/tests/pages/controls.html` moves every control to both ends and measures whether the picture changes.
- `/tools/hearts/index.html` draws the life icons again from `heart.glsl` and saves `assets/hearts.webp`.
- `/tools/bake/index.html` carves the sculptures again. **This is very heavy on a graphics card.** Only use it after changing a file in `engine/shaders/sculpt` or a size in `game/carvings.ts`, then restart the dev server.

## Publish it

Every change to `main` is tested by `.github/workflows/pages.yml` and then published to GitHub Pages by `publish.yml` beside it:

- The game: https://martinbacs.github.io/diabolical/
- The scene: https://martinbacs.github.io/diabolical/scene.html
- The Visual Laboratory: https://martinbacs.github.io/diabolical/lab.html
- The listening room: https://martinbacs.github.io/diabolical/sound.html

Pull requests are tested and built, but not published. GitHub runs the tests in 8 groups side by side, so the slowest single test file sets how long publishing takes: split a file that grows long. This needs one setting, once: in the repository's Settings, Pages, set Source to **GitHub Actions**. A failed first publish can be started again from the Actions tab.

Every published version has a number, shown in the bottom right corner of the start screen and while paused. It counts the changes merged into `main`, so it goes up by itself. `git rev-list --count --first-parent origin/main` gives the newest one. A build made on your own computer says "Unpublished version".

### The preview

https://martinbacs.github.io/diabolical/preview/ shows the newest work before it is merged and tested. The branch `preview` collects it, and every push there publishes it without waiting for the tests. Its start screen says "Preview" and a number that grows with every push.

- To show your work, merge your own branch into `preview` and push `preview`, never with force. Your pull request still goes from your own branch to `main`. Never merge `preview` into your branch: that would bring unfinished work of others into your pull request.
- The preview includes the newest public game by itself. If the two don't fit together, the run says so: merge `main` into `preview`.
- The public game can't be changed from the preview. `tools/publish/site.sh` builds both every time, because GitHub Pages replaces the whole site at once, and it takes the public game only from a commit on `main` whose tests have passed. Work that doesn't build is left out, and an older preview is shown instead.
- The preview keeps its own saved settings.

`dist/` is plain static files with relative paths, so it also works from any other folder or host. The whole build is about 45 MB, and a visit only downloads the places it shows.

## Controls

| | Mouse and keys | Keys only |
| --- | --- | --- |
| Walk | A / D | Left / Right |
| Aim | Point, any direction | Up, Down and diagonals with Left / Right |
| Fire weapon one, weapon two | Left button, right button | X or J, B or I |
| Fire both: he stands, lies flat, or jumps straight up | Both buttons | Both keys |
| Take the weapon at his feet, and leave the one he fired last | R | R |
| Set off a nuke | G | G |
| Jump | Space, K or Z | Space, K or Z |
| Sprint, while there is breath; seen from above also a little faster in the air | Hold Shift | Hold Shift |
| Slide; in the air, a dash. Uses breath, nothing hurts him for a moment | C or L | C or L |
| Lie flat; with left or right, crawl | S | Down |
| Drop straight down through a platform, never through the ground | S and C | Down and C |
| Stand still and aim | | Q or V |
| Pause, volumes | P | P |
| Sound on or off | M | M |
| Full screen | F, Esc leaves | F, Esc leaves |
| The controls, as a panel (`game/ui/controls.ts`) | H | H |

## The run

- `game/Run.ts` is the whole run: road, gate, fight, end. It holds no graphics, sound or clock. What happened in a step is listed in `run.heard` as `{ kind, x }`, for the page to show and play.
- `game/zone/level.ts` is the road as data: floor, slabs, checkpoints, enemies, vents, ambush, gate. Change the zone there. Everything left of x = 292 is the opening: a small gap, a higher step, a bearer that walks at him and throws (straight ahead), one that stands higher (aim up), a single husk, a flame to wait for, a pit only a sprint or a dash crosses, and one lung alone. No text, and falling costs nothing until the first checkpoint after it. `tests/run.test.ts` plays it on every level.
- Platforms: a level's `floor(x, y)` gives the height of what is at or below a point. A platform that can be jumped up through answers with what is under it when asked from below, and that is all it takes for down and dash to drop him through it (`Hero.drops`). Solid ground, and stones that replace it over a pit, must still answer with their own height from 6 below their top. With left or right held, down and dash is a slide, on platforms too.
- **The road is not quite dead.** The mouths carved in the floor open and close in their own slow rhythm, and something looks out of a few of them (`engine/shaders/common/mouths.glsl`). `game/zone/haunt.ts` lets bowed giants far away turn their heads after him, but only while he looks the other way, faces in the columns scream without a sound as he passes, and a face stand in the smoke. Every run wakes others. It is all the same carvings read a little to the side (`road.glsl`), so it costs about 2 % of a picture, and nothing of it touches the game.
- **Nor is the giant.** His skin is made of the dead, and `game/colossus/dead.ts` lets some of them stir as the hero walks by: hands close after him and skulls scream without a sound, never on the line he walks on. It finds them again with the same sum that placed them in the carving, and `engine/shaders/common/dead.glsl` reads the carving a little to the side there, at about 2 % of a picture. Far away the other giants come nearer all along the road, too slowly to be seen moving. The fires in his wounds have the furnace's faces too, smaller (`game/colossus/blazing.ts`).
- `game/zone/lungs.ts` is the zone's own strange thing: lungs that breathe once every four beats of the road's music. Landing on one while it fills throws him high; at any other time it bounces him just high enough to come down when it fills again. Shooting one makes it cough burning ash. `FLIGHTS` in `level.ts` are birds that wait until he has landed on a lung, so the lung is always met first: one, then two, then three. On the bridge there are two, one at a time: the first meets him at the top of his jump, the last passes over him while he is low. `tests/lungs.test.ts` checks both with a player who sees late and points badly. The last pit is the furnace: its fire reaches the low slabs over it and not the high one. In two fires of three a gaunt face is in the flames for a moment (`visage.ts`, and `visage` in `mark.frag.glsl`): it is the same fire, bent into sockets and a mouth, and it does nothing. `FLOCK` are its birds: two meet him on his way up to the high slab, and one more after every fire for whoever stays there. After the opening he is never two seconds without something to shoot (`tests/crowd.test.ts`): foes come from behind (`behind`), out of the background (`deep`) and up out of a pit (`out`), and never close to him. An ambush starts small and climbs; `late` and `left` let its waves run into each other. `CHASE` is the hand on the bridge. The lungs there are afraid of it and never throw; holding sprint while he bounces carries him further for some of his breath, and without it nobody gets across. Birds come there too, so holding sprint alone is not enough: shoot them, or dash through the first. `RINGS` are iron rings for the hook claw: one over a plain pit, two over the furnace (`furnace`), whose fire comes up through the pit. They teach what the Saint asks for. `tests/lungs.test.ts` proves both.
- `game/enemies/Brood.ts` holds the enemy rules and `draw.ts` their looks. The husk runs and leaps, the moth locks on and dives, the throat opens and spits aimed bolts, the bearer walks upright with a burning coal in its jaws and throws it in a slow arc, and the cocoon tears and drops a husk. They are small, lean and many, and each is easy to avoid alone. What looks heavy takes more shots (`HP`, `size`). They are drawn `keen` (see `Piece` in the renderer): pale and calm, with a black line around them, and without any glow of their own until they are about to strike (`heat` in `draw.ts`), so that they stand out from any wall.
- `game/bosses/SaintFight.ts` holds the fight. His face and heart can always be shot, his hands while they strike. There are no marks on the floor and no aiming lines: an attack is given away by the body, its light and its sound. Fire colour is only for what hurts; the hero's own hits throw cold sparks.
- The Saint's phases are written like music. A phase has one idea and three bars, a bar is a list of cues, and a cue says on which beat of the boss track a blow lands. The bars come in order, and from the second time on each has a twist. Mouth, heart and hands are three parts that can play at once, and no part ever gets two things to do. When a whole bar has not touched the hero, his fires go out, he slumps, and shots in his open heart do three times as much (`SLUMP`). Great blows hold the picture still for a few steps (`HALT` in `Run.ts`).
- Two of his attacks ask for what the road teaches. In the Tide he pushes a wall of ash across the hall, and his own lungs throw him over it. They lie empty on his floor from the start, on windpipes that run up into his ribs, and fill when he draws breath for the wall. A hand that comes down on one crushes it through the next breath, so where he lets the hand fall matters later. In the Offering he lifts himself and falls, and only the space under the hand he holds out is safe, first at one wall and then at the other: sprint.
- The hole in his rings of skulls (`gaps` in a cue) is on the floor, or as high as a plain jump carries him (`LEAP`). His two lungs share a windpipe: a hand that crushes one presses its air into the other, so one of them always carries him over the Tide.
- `game/bosses/Flesh.ts` is what shots do to his body, shown when it is switched on in admin mode. Every hit follows the shot into the part that is attacking and tears it there, on a small wound map per part; `engine/shaders/common/wounds.glsl` draws a map as torn bone, meat, and the eyes under it. Between phases whole pieces break off (`BREAKS`). It is only looks: the rules never read it. His hands are only stripped to pale bone, and nothing breaks inside the reach of the falling skull, so attacks look as wide as they are. When the hero dies, the wounds go back to how the phase began. After carving the Saint again, run `python3 tools/bake/masks.py`.
- `game/bosses/LastShot.ts` is his death. The hit that ends him makes time stand still for five seconds, but its light goes on: in through his ribs, up his spine and out of his face, while the camera swings round the flat scene. The carvings know how deep each of their points lies, so `sweep.glsl` can walk a line of sight through them at the world's coarse resolution, and `orbit.glsl` fetches the surfaces it met, before anything is lit (`Frame.orbit`). It runs only then, starts from wherever he and the hero are, and shows every wound the Saint has taken. The rules wait until it is over. Holding jump for more than a second skips it, as it does the way out after it (`game/skip.ts`): a press never does, because he is still jumping from the fight, and it is left out for players who ask for reduced motion.
- `game/colossus/CrownFight.ts` and `Heart.ts` are the two fights that end the second zone. The head is fought face to face: its fingers can be shot off for good, it holds its hand over its burst eye and presses molten blood out between its fingers, and in the end its mouth eats the halo from under him, so he plans which ground stays safe. `Face.ts` draws it. `game/clear.ts` holds what makes a threat readable in every zone: a calm surface with a cold edge, a shadow under what falls, and an answer to a near miss. The heart is a room that is its body: two dozen vessels bleed into it on the beat. He can win by shooting at its face alone, or cut the few it drinks through, and then it hangs open for a while and every shot goes deep. Their blood is drawn by one shader of its own (`game/Blood.ts`, `blood.frag.glsl`): molten, and the zone's only fire.
- Heavy blows send a ring through the whole picture (`Run.shock`, drawn by `bend.glsl`). It costs nothing while no ring is running, is weak around the hero, and is off for players who ask for reduced motion.
- `game/omens.ts` holds the few moments that change the whole picture, built the way the nuke's is: the light is drawn in, one clean thing runs through everything, and what it has passed is another place for a moment. `kindle` lights the Saint's hall as he appears, `split` ends a phase of the Saint: nothing is laid over the picture, but his heart's own light falls on the real hall, from the depth, the surfaces and the shadows of what stands there (`split.glsl`), while the camera leans round him (`Frame.orbit`). At `BLOW` his bones give way, all of it is out, and he stands black against it in his new form. The second time the light climbs into his skull first. `last` is the hero's death: the place goes dark at once, and the light running out of his own armour shows what stood over him, until it fails and only the eyes of what killed him are left. It is as short as the wait before the next try. Act 2's are in `game/colossus/Turns.ts`, and each grows out of what it happens to: `blind` (the giant's eye bursts, and its fire breaks out through the hole as one shaft of light until three of its own fingers close over it) and `drink` for the heart's first change (it drinks all light out of its chest through its vessels and throws him across with one beat). Its second change is `game/colossus/Tip.ts`: the giant falls with him inside. They light the real surfaces from the depth and shape of what is there (`engine/shaders/common/lit.glsl`); `Mesh.half` splits a mesh down the middle, and `Mesh.boss` tells the shaders what belongs to the boss. With reduced motion none of them flashes. Each is a small shader of its own over the lit picture (`Frame.omen`), so it costs one full-screen step while it plays and nothing otherwise. They may only play while nothing can hurt him, which `tests/omens.test.ts` checks. After the head's second form comes something larger than an effect: `game/colossus/Stands.ts`, where the giant stands up. The hero is left out of all of them, so he can always be seen.
- A boss takes a new form between its phases, so that a still picture tells which phase it is in. The Saint's three are `FORMS` in `game/bosses/PelvicSaint.ts`: whole, his ribs torn open, and burnt to coal with a bare white skull and a crown of thorns. They break out of him at the blow of `split`, and are only looks: where he can be hit and what he does is the same. His hands never change, because their colour says what they do.
- `game/combat.ts` holds the difficulties: three hits on Normal, two on Hard, one on Nightmare. The page only offers Normal for now; the tests still hold all three.
- `game/life.ts` says which checkpoints are kept and where hearts come back: full when a boss begins, nothing when it changes form or for passing a checkpoint. Change how scarce life is there.

`npm test` checks what matters when numbers change: every attack of the Saint can be dodged on every difficulty from 21 places in the room, reacting after 0.3 seconds; every bar has a way through, on Normal without a slide or dash; mashing the dash does not survive; and a simple test player can finish the run on Normal.

**Living light and smoke** (T switches them, in act 1 and in act 2's heart fight). What burns lights the place and throws shadows (`engine/renderer/Blazes.ts`, `blazecast.glsl`, `blaze.glsl`): the Saint's heart, a hot hand or skull, fires, coals, the furnace, and in act 2 the heart, whose arms throw their shadows on the walls of the chest. A world names its fires in `Frame.blaze`, at most four count, and the place's own light steps back for them (`Frame.dim`). In the Saint's hall the air lives as well (`engine/renderer/Air.ts`): smoke that flows, and light that travels through it, round corners and back off the walls. It changes nothing in the fight, and it is the first thing to go on a machine that can't keep up; the page remembers that.

**How mobs die** (`game/Remains.ts`): torn into a few large pieces of themselves, in the pose they died in. The pieces fall with weight, lie for half a second and sink into the floor; one short dark spurt, nothing that shines. Act 1 tears its sculptures along `SEAMS` in `game/enemies/carcass.ts`, act 2 takes its bodies apart at the joints (`Keeper`), act 3 cuts them across the middle in `imp.frag.glsl`. A new creature in act 1 needs an entry in `SEAMS`; in acts 2 and 3 it works by itself. The Saint comes down in the same way, only huge (`game/bosses/Ruin.ts`): after the last shot his face splits, his jaw and arms drop, and his ribs part like two doors in front of the light of that shot.

## The second zone

The way there: when the Saint is dead, something outside closes round his hall. The hall breaks into slabs (`engine/renderer/shards.ts`: any picture can be broken like this, with `Frame.shards`) and the hero is thrown out into the second zone without a cut: `game/bosses/Fist.ts`, then `game/colossus/Cast.ts`. `tests/pages/way-out.html` plays it by hand. Every zone ends with a scene of its own after its boss.

The One Who Kneels: the church of the first zone stands in the palm of a giant. He runs along its arm until it tips, climbs it (`game/colossus/ascent/`), fights round its head and falls down its throat. `game/colossus/DESIGN.md` has the whole design and what each file does.

- **He still plays on one flat line.** The rules only know `(s, y)`: how far along the road, how high above it. `space.ts` bends that line through a real 3D world, along the arm and round the head, and its camera says where each point lands on the stage. That is why the camera may go anywhere without changing how he moves.
- The rules are in `Climb.ts`, `CrownFight.ts` and `Fall.ts`. `Colossus.ts` joins them, moves the camera and draws.
- The giant is made of carved meshes. `tools/colossus` holds the shapes as code, and `npm run giant` (or `npm run giant -- skull`) carves them into `assets/colossus`. `engine/renderer/Deep.ts` draws them into the same surfaces as every other place, so light, air and pixels are the same.
- Look at it without playing: `/tests/pages/giant.html?shot=reveal` for a still camera, `/tests/pages/kneels.html?from=climb&checkpoint=2` (or `from=tips`, `from=ends`, `from=crown&phase=1`, `from=fall`; `&raised=1` for the stretch in store) for the real zone. There `go(3, 'bot')` and `draw()` on the console play on.

## The shaft, a flying test

Choose "The shaft" under Levels, In progress on the start screen. It is a trial of a way to play for zone 4; its theme, sounds and music are borrowed or provisional.

- **One button.** Hold Space and the star in the bike's wheel crushes him: he is tiny and can't shoot, and what is fired at him is caught in a ring round him. It drains the breath bar. Let go, or run out, and he is whole again, and all he caught flies where he aims. W, A, S and D steer just as freely either way.
- **Three stretches,** and between them the shaft itself tips over: up, across, down. Up is always up on the screen, and the controls never change. Nothing can hurt him while it tips, the light outside and the chains stay level, and with reduced motion the picture goes dark instead of turning.
- The rules are in `game/flight/Flight.ts` and know nothing of pictures; `draw.ts` shows them and `Ride.ts` is the zone. `tools/flight` carves the shapes: `npm run flight`, or `npm run flight -- bike`.
- `tests/flyer.ts` is a test player. `tests/flight.test.ts` holds it to this: every stretch can be flown, and none without the button. `/tests/pages/flight.html?leg=1` plays by hand with `go(3, 'bot')` and `draw()`.

## The chosen, a first look at act 4

Choose "The chosen" under Levels, In progress on the start screen. Something in another world has picked him for its game, and runs the same short level over and over. Sounds and music are borrowed for now.

- **The number at the top is what holds him.** Coins, kills and the post at the end all make it larger. Shots at it make it smaller, and what falls off it pays it back if he touches it. The first two times it flees and can't be emptied. The third time it fights, and can. At nothing the level falls apart, and there is a way out.
- **Three times through,** each more rotten (`rot` 0 to 1): the same bricks, hills and clouds turn into what they were all along. Creatures learn something new each time. Where he died, he gets up again on a cord.
- The rules are in `game/chosen/`: `level.ts` is the map, `Strung.ts` and `Reach.ts` the creatures, `Chosen.ts` the zone, and `draw.ts` shows them. `engine/renderer/Picked.ts` draws the tiles, each of which works out its own relief in `thing.frag.glsl`; `pickedover.glsl` is the eyelid and the broken glass, `outside.glsl` the last scene.
- `tests/picked.ts` is a test player and `tests/chosen.test.ts` what it is held to. `/tests/pages/chosen.html?run=2` plays by hand with `go(3, { right: true })`, `at(1300)` and `draw()`; `start(2, { scene: 'out' })` begins at the end.

## Weapons

He carries two at most and starts with the rifle alone. Enemies on the road sometimes leave another, and one waits before each boss. An empty hand takes a weapon by itself; with both hands full nothing changes until R is pressed. Dying takes everything but the rifle.

- The rifle is a machine gun: many small shots, all of them where he aims, good everywhere. The scattergun fires a cone that reaches across the picture, wide when he aims close by and narrow when he aims far away: for swarms, weak against bosses. The flamethrower throws a blast of flames, thirty a second, that grow on their way. Each keeps the direction it left in, so the blast bends like a whip when he swings the aim; it is the strongest, reaches the least, and its last flames arrive over half a second late. The missile is slower, hits hard and bursts. The seeker finds its own way and does the least.
- A nuke clears the small enemies on the screen and takes 15 % of a boss phase, but never ends one. He has one at the start and carries five at most.
- **Every number is in `game/weapons.ts`.** `game/Arsenal.ts` is what he carries, what lies around and the bomb; each zone owns one and tells it what a blast or a nuke hits there. `game/player/shots.ts` draws it all, `engine/shaders/passes/nuke.glsl` is the ring, `game/ui/arms.ts` the corner of the picture.
- A weapon's `power` only compares it with the others. `MIGHT` multiplies every shot and burst: three times on the road, twice in a boss fight, so a rifle does 27 a second to what walks the road and 18 to a boss. Bosses are timed for one rifle; if its rate changes, its `power` has to change with it.
- Most of what walks the road dies in two to four rifle shots. Now and then comes one that takes two or three seconds of nothing else, and there is a reason to go for it first: the matron (act 1) keeps bearing husks that die with her, the glutton (act 2) drags what stands near into its death if it is killed with its mouth open, and a ram's death (act 3) clears the field round it. Where they can be hurt they are brown, raw flesh, like the bosses. `tests/tanks.test.ts` holds the numbers.
- Shots carry their own `power` and `wide`; a rule that takes a shot's damage asks `harm(h, shot)` in `game/combat.ts`.
- In admin mode either hand can be given any weapon, and nukes can be endless.

## Admin mode

For testing. **F2** turns it on and off while playing. Nothing on the page mentions it, it is off on every visit, and off means the game exactly as designed. While it is on, the number keys work the panel:

- **1** immune: attacks still land, flash and are counted by name, but take no health and don't throw him. **2** damage x1, x5 or x25. **3** endless stamina.
- **4** hitboxes. Red shapes must touch his white box, amber ones the dot he stands on. Dashed means about to strike, green can be hurt.
- **5** slow motion, **6** freeze, **7** one step (1/60 s), **8** copies a report, **9** hides the panel. **0** shoot him apart: an experiment, off by default. The Saint shows every wound he has taken, and heavy blows bend the picture. "Jump to" starts from any checkpoint, boss phase or the fall.

`game/admin` holds it. The rules only know `game/admin/cheats.ts`. A new attack gives `blow()` its name and gets a shape with the same name in `shapes.ts`; `tests/admin.test.ts` fails when a hit lands where no such shape is.

## The start screen

`game/ui/front.ts` is the menu and `game/ui/cover` the living picture behind it. Before the first press of a key or button there is only darkness: no graphics card and no sound. The press opens it in four and a half seconds: the demon's eyes glow out of the black, the name burns into being, the picture fades in and his first shot lights it fully. Any key or click skips to that shot. The menu plays a slow, quiet song of its own, which `tools/audio/start.py` loops. It falls silent on Start, and the game's song grows out of that silence, low and dull at first; the drums come with the first fight, at the earliest after nine seconds (`GameAudio.rise`), and the picture frees its graphics memory first. With reduced motion, without WebGL, or after a visit that ended in a crash, a still (`awake`) stands in for it.

The picture and the name are paintings (`tools/cover/source`). `python3 tools/cover/cut.py` cuts them into what moves (`assets/cover`): the hero, the muzzle flash, the name, the picture behind them, and a map of what drifts, how near it is and where the eyes are. `cover.glsl` bends and lights these. The name burns along a map of when the fire gets where (`burn.webp`, eating outwards from the cracks), and its flames are a small simulation of their own (`flame.glsl`). After a change, make the still again with `sh tools/cover/stills.sh <address of the dev server>`. `/tests/pages/cover.html` shows a single moment. The letters of the menu are Press Start 2P (SIL Open Font License, `assets/fonts`).

Levels (`game/ui/levels.ts`) fills the whole picture, with the cover dim behind it: one row for each act, its boss at the end, and In progress in a row of its own. Every place is a moment from the real game, and the one he points at lights up and plays. The places stand in `ALL` in `main.ts`; each starts the zone itself or one of admin mode's spots, and one whose spot doesn't exist is left out. `sh tools/cover/levels.sh <address of the dev server> [the-saint ...]` records the pictures and loops again (`assets/levels`, named after the place). Which moment of each, and which part of the picture, stands in `tools/cover/levels.json`. The loops are fetched one at a time, when they are pointed at.

`tools/audio/menu.py` makes three earlier versions of menu music from the parts of the game's song. None of them is in the game.

## The studio intros

**Not in the game for now.** It starts straight on the start screen; the intros are kept here in storage. To bring one back, call `playIdent` from `main.ts` before the run starts.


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
| `game` | The run, player, enemies, bosses, zone, places, start screen |
| `branding/marbac-games` | The studio intros. Independent of this game, so other games can reuse them |
| `assets/carvings` | Finished sculptures, made by `tools/bake` |
| `tools/visual-laboratory` | The laboratory: `state.ts` (values, undo, mutate, text), `presets.ts`, `main.ts` (page) |
| `engine/audio` | The sound system: buses, voices, places, music that changes on a bar line |
| `game/audio` | Which sounds and tracks exist, and their rules. `tracks.json` is the music's timing, written by `combat.py` |
| `assets/audio` | Finished music and sounds, made by `tools/audio` |
| `tools/audio` | The synthesiser, the sound recipes and the tool that prepares the music. Development only, never shipped |
| `tools/listening-room` | The page `/sound.html`: every track and sound on a button |
| `tests` | Automatic tests, and test pages for the browser |

## How a frame is made

Creatures and architecture are 3D shapes carved once, in development, into normals, depth, colour, gloss and hollows. The game poses them as flat sprites on a pixel grid and lights them live: surfaces, shadows and air, lighting and smoke, corruption, particles, glow, pixels and palette, finish. Each step has its own resolution.

## Add a control or an effect

1. Add one line to `SETTINGS` in `engine/renderer/settings.ts`. The laboratory builds the control, its reset, undo, saving and Mutate from that line.
2. Read it in `engine/renderer/Renderer.ts` as `s.yourKey` and pass it to a shader. A missing uniform fails loudly.
3. Run `npm test`, which fails if nothing reads the control, and the control page, which shows whether it does anything.

## Sound

Nearly all effects are original and made by code in `tools/audio`: oscillators, ladder filters and effects written from scratch, in plain TypeScript.

The music is one song, "Combat Ready", which the user made with Suno. It was made on Suno's free plan, so it may only be used while the game earns nothing: replace it before any sale or advertising. `tools/audio/combat.py` turns its ten parts (not in the repository, 250 MB) into three layers, `bass`, `drums` and `tune`, which the game plays on top of each other. On the empty road there is only bass and a little tune, the drums come in on the beat when there is something to fight, and bosses and act 3 get everything (`MIX` in `GameAudio.ts`).

The same files play at three speeds: 108 beats a minute on the road, 114 for the bosses, where they have their own pitch, and 100 in act 3, a little deeper. Those speeds (`bpm` in `tracks.json`) are also the clock of the lungs and of every boss attack, so a new song either keeps them or changes the fights. Tracks with the same name are the same tune: the game goes from one to the other at a bar line, without starting over. A track may have a section for each boss phase after its intro; `phase` goes there.

```
npm run audio              # makes every effect again, needs Node 22.18 and ffmpeg
npm run audio -- shot      # only what you name: ambience, sounds, or one sound such as shot
python3 tools/audio/combat.py <folder>   # the music, from its parts
```

`/sound.html` is the listening room. Its fight button plays shots, hits and attacks over the music, to judge the balance.

In the game:

```ts
const audio = new GameAudio();   // silent until unlock
void audio.unlock();             // inside the Start click; no need to wait for it
audio.view(cameraX, halfWidth);  // every drawn frame
audio.play('shot', x);           // the names are in game/audio/GameAudio.ts
audio.music('zone');             // or 'boss', or null for silence
audio.rest();                    // a silence; the music runs on underneath until the next audio.music
audio.phase(1);                  // boss phase 0, 1 or 2, for a track that has a section for each
audio.heat(true);                // every drawn frame: is there something to fight? Brings in the drums on the road
audio.gaze(1);                   // act 3, every drawn frame: 1 for sharp music, 0 for blurred
```

- In act 3 the song sounds as if through a wall until the fight begins: a filter that `gaze` opens.
- The simulation emits events as plain `{ kind, x }` and never touches sound.
- Balance lives in the files. Every sound has a `level` in `tools/audio/sounds.ts`, measured in LUFS, and the music is set to -13.4 LUFS.
- Monsters are made `smooth` (`sounds.ts`): the same recipes with their noise left in, but the bass can't tear the noise, and `calm` takes out the fastest flutter. His own steps and guns, the nuke, the places and the menus are listed in `AS_THEY_WERE` and keep their grit. Never swap the noise in a crack for short clean tones: it turns into water.
- The deaths and attacks of the small monsters in acts 1 and 3, and act 3's cattle, are real CC0 recordings, slowed down (`recorded.ts`; origins in `recordings/SOURCES.md`). What he hits is made from noise that shuts right after the front of the blow (`SHUTS` in `sounds.ts`).
- What lands harder than -16 is eased when it is made (`ease` in `sounds.ts`): a third of the excess comes off, half its edge above 1500 Hz, and most of what lies under 50 Hz. What repeats fast is `lean`: nothing under about 60 Hz. The nuke is marked `keep` and stays as made.
- Every sound of act 3 from above plays under the name of its event. `again` in `EFFECTS` starts another sound over with its first take: so the spider's n-th dart has the pitch of its n-th future, and its order can be learned by ear.
- Add a sound: one entry in `tools/audio/sounds.ts`, one in `EFFECTS` in `game/audio/GameAudio.ts`, then `npm run audio -- itsName`.
- Decoders add different slivers of silence to an mp3, which would break loops. Each track hides one tick before the music, and the player finds it.

## How code is written

`npm run format` decides how code looks, so nobody has to: one statement to a line, 120 characters wide. It writes `.ts`, `.mjs` and `.glsl` files and never changes what they do. `node tools/format/same.mjs <commit> <commit>` proves that for two versions.

Once for every clone, run `npm run format -- --merge`. From then on git formats both sides of a file before it merges them, so a branch that was begun before 1 January 2027, 19:00 UTC, when everything was formatted, merges like any other. Files that are new on such a branch come as they are: run `npm run format` after the merge.

## Decisions worth knowing

- **Nothing touches the graphics card before Start.** An early version carved the sculptures while loading, and the app it was opened in crashed. The cause is not proven, but that work now happens in development only.
- Quality starts at half, climbs while drawing is comfortable, and after a drop does not climb again until someone presses Full detail. One frame is drawn at a time, never queued.
- The simulation never reads the renderer, the clock or `Math.random`, so the same input always gives the same result. Multiplayer will need that.
- Shots, fire and the laboratory's rehearsal marks go through `game/Marks.ts`, one list drawn in one call. `game/preview.ts` rehearses them without hurting anyone; pick one under Scene, Attack preview.
- Cyan belongs to the hero. Hot colours belong to what can hurt you.

## Measured so far

The Visual Laboratory ran at 139 frames per second (7.2 ms) on the owner's Windows machine: Ossuary look, full detail, 1500×844, normal start, 30 December 2026. Weaker graphics cards, phones and other browsers are not measured yet. The laboratory shows frame time, and per-step graphics time where the browser allows it.

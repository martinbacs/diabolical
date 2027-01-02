# The One Who Kneels

The second zone. You climb a living giant, 130 times as tall as the hero, and it notices. About four minutes.

**Its idea:** the road is a body part, so the world moves while you stay level. You always play on one line, flat, on `(s, y)`; that line bends through a real 3D world (`space.ts`). The camera belongs to the stage, not to the hero: he keeps full control while it travels.

| Part | What happens | The camera |
| --- | --- | --- |
| 0. Cast out | The church of the first zone is crushed round him (`game/bosses/Fist.ts`) and he is blown out through its roof, between claws that close behind him, and lands on the ridge. The giant itself is never shown. About five seconds, holding jump skips it, and it stays away with reduced motion. | Follows him all the way, once round, and hangs back until he is a spark before the black sun. |
| 1. The Offering | What is left of the church burns behind him, and he runs along a bony ridge. Husks. | Close and dark. Then it pulls back, and back: the church stands in the palm of a giant, the ridge is its arm. Its three eyes open. |
| 2. The Swat | It slaps at him like at a fly. Four fingers as thick as towers land across the road: stand between them, or run. | Widens for each slap. |
| 3. The Turning | Locked fight on the forearm while the arm is raised. | He stays level and the world rolls ninety degrees behind him. |
| 4. The Scraping | The other hand ploughs along the arm behind him. Burning wounds to jump, throats to shoot. | Swings round to look back at the hand. The elbow bends under him. |
| 5. The Throw | It shrugs. He is flung up past the face. | One full turn around him, slowly. |
| 6. The Crown | The fight, face to face. Its face hangs at one end of six pieces of halo, now left, now right. | Close, as in every fight, and nearly still: his whole ground is in the picture. |
| 7. Swallowed | The halo breaks, he falls into the open mouth and down the throat. | Looks straight down the throat behind him. |

**Look:** a black sun with an amber crown over a violet-black storm; other giants kneel far away in the haze. Its blood is danger: molten, with a rim that is almost white (`THEMES.giant.blood`, `Blood.ts`, `blood.frag.glsl`). Orange is only its eyes, cyan is only the hero.

**Rules that stand:** no markers anywhere. Body, light and sound give attacks away. Only the part that attacks can be hurt. Every attack must have an escape a player would try on seeing it. Same input, same result: no clock, no Math.random in rules.

## Files

| File | What |
| --- | --- |
| `shape.ts` | Measurements that the sculpture, the rules and the drawing share |
| `space.ts` | The bent road and the camera |
| `Cast.ts` | Part 0, drawn: his path, the camera's keys, the claws, the debris |
| `Climb.ts` | Rules for parts 1 to 5 |
| `CrownFight.ts` | Rules for part 6; `Face.ts` draws them |
| `Fall.ts` | Rules for part 7 |
| `Colossus.ts` | The zone as a `World`: joins the parts, camera moves, drawing |
| `tools/colossus` | The sculptures. `npm run giant -- skull` carves one again |

## How near the camera is

The user's rule for every fight (2026-12-31): combat is always close, neat and easy to read. Far out is for moments when nobody fights, and those are loved: the pan out, the throw to the head, the throw through the room. `NEAR` in space.ts holds the numbers. Act 1 shows 108 (he is 100 % large); fights here show 122 to 132 (82 to 89 %). They were 158 to 205 (53 to 68 %). A window narrower than 16 to 9 shows the same width at the head (`fit`).

A boss may be larger than the picture. At the head the face hangs behind the halo, so it never hides him; its mouth comes over the edge only to bite. `near.test.ts` holds that every blow is in the picture at least .3 s before it lands, that no creature shoots from outside it, and that no fight is seen from further away.

## CrownFight.ts, the contract

Everything that hurts is in his own plane and comes at him from its mouth, its fingers or the hole where its eye was. He takes it to pieces and it takes his ground to pieces, and both last.

- `x` is flat, 0 in the middle, `LANES` = 6 pieces, `middle(i)` the middle of one. `gone[i]`: bitten off. `floorAt(f, x)`, `firm(f, x)`. `GAPS` are far round the halo, for the picture and the scene after.
- `side` -1 or 1: where its face is. `cross` in a bar sends it over (`CROSS` seconds, harmless).
- **Fingers**, one per piece: they lift, follow him within their piece until `STAB.lock` before the blow, stab, and stay stuck for `STAB.stuck` beats. Harmless then, and can be shot off (`STAB.hp`); that also hurts it. A cut finger never comes back, in any phase. `stab`: the one over him. `roll`: all in turn. `chord`: every other, then the rest. Where the finger is gone, `stab` becomes a spit.
- **Mouth:** `spit`, clods at him, can be shot. `wave`, along the halo from its side: jump; a gap stops it. `bite`: draws back, the place is settled `BITE.lock` seconds before the blow, everything from its side up to there hurts. Run away from it. Then its teeth are stuck for `BITE.stuck` beats and a shot into the mouth does `BITE.harm` times as much; then the piece is torn off, unless its neighbour is gone or `BITE.most` are.
- **Its burst eye** (phase 2, `clutch`): the hand on that side closes over the hole and squeezes, `CLUTCH.every` beats apart. Clots fly in an arc to the piece he stands on and every other piece from there, so the one beside him is always free, and burn for `CLUTCH.burn` seconds where they land. They can be shot. Every finger lies there only if he left it: shots through the fingers do half and wear the lowest one down; with one missing, one clot more gets out. When it lets go, the hole lies bare for `CLUTCH.open` beats and shots do `CLUTCH.harm` times as much. Its face stays on one side in this part.
- What he shoots at all the time: the nearest eye in phase 1, the hole in phase 2, the eye in its forehead in phase 3, which its bowed head brings down into the picture. The zone sets `eye` and `wound` before each step, and `aim()` follows the round halo, so that what he aims at is what he hits (`crown-aim.test.ts`: from everywhere, also in a 4 to 3 window and beside the test panel).
- Length: 20 to 26 seconds a part with the rifle if every shot hits, about 110 in all at 60 % (it was 185: the user felt it drag).
- The goat demon that used to climb out of the eye made no sense there. It is saved, with rules, movements and sculptures, in `Stalker.ts` for another encounter.
- Between its phases (`Turns.ts`, only looks): its eye bursts, and its fire stands out of the hole as a shaft it can't shut, until its hand closes over it, which is the next phase. The fight waits 2.4 seconds (`change`).
- After its second form the giant stands up, for the first time (`Stands.ts`, 17 seconds, jump has it over): everything goes quiet, the clouds begin to sink, it heaves itself up and tears its robe, its last eye opens and its heart catches in front of the black sun. The last form is fought up there, and it still stands while it swallows him. One number in the zone, `tall`, counts the seconds since; whoever dies in the last form starts again up there. Its head and the halo never move: it is the world that sinks (`rise`), so no sum of the fight changes. Everything is drawn from parts of their own (`tools/colossus/stands.ts`), and the sun's direction moves behind its chest for the picture from below. The fight's rules stand still until its head comes back beside him. With reduced motion it is three standing pictures with the dark between them. `tests/pages/stands.html` shows any second of it.
- Tests: `crown.test.ts` (rules), `crown.solve.ts` and `crown-ways-*` (a search that finds a way through every bar without shooting).

## Second pass: the hook and its own vermin

The user's rule: every level has its own enemies, with abilities you learn to avoid, and the road teaches what the boss then demands. And every attack must be readable from the picture alone: what you see is where it hurts. Draw on his plane, or it lies (perspective moves things that stand nearer the camera).

What the zone teaches, in order. Each thing is met alone first, then under pressure, then at the head:

| Where | s | What happens |
|---|---|---|
| After the reveal | 672..1142 | Four wounds in a row, 74 wide, with strips of 66, 58 and 50 between them. The arm's heart beats and the fire stands up out of them one after the other (`FIRES`): whoever sets off as the first goes out finds each of the others just out as he gets there, but each has burned longer and comes back sooner. Whoever waits on the second or third strip is spat at by the fire ahead, always onto the middle of the strip, never its edges. A cantor sings over the last of them. Same fire as the furnace at the end of act 1 (the user, 2027-01-02). A dash goes through fire. |
| Offering | 60..590 | The hound, alone, then two; the cantor. The reveal waits until they are dead. |
| Swat | 900..1295 | Three slaps: four fingers, stand between them. Its vermin come from both sides meanwhile (`CROWD`), and it strikes them too. Then the hand lies down flat ahead of him and wipes the road clean, no gaps (`WIPE`). He hangs from the ring above, wound up short with W, and it passes under him. |
| Turning | 1337..1693 | Six waves; from the fourth on the next comes before the last is dead. Who dies in the second half starts there again (`HALF`). |
| Scraping | 1790..3300 | Two wounds too wide to jump, taken with a sprint or a dash while the hand is behind him. A column of fire in the middle of each. |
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
| Twins | Two imps swing a rope of blood, faster and faster. It hangs over his head, dull, then whips down; cold again on its way up | It flares up as it falls, its light is on the ground before it is, they throw their whole bodies into it, and the slap in its sound is the moment it lies on the ground. It hurts then and only then | Jump as it flares. Kill one and the other is pulled off its feet, then runs at him | |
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

All of them climb out of the skin, follow him with their heads, wince, open their jaws when he bleeds, and fall apart at their joints when they die. `Keeper` holds these feelings; the rules know nothing of them. `Mesh.own` gives small creatures clean colours instead of the giant's.

`whip()` gives the rules and the drawing the same points. `tests/vermin.answers.ts` holds the plain answer to each; `tests/vermin.test.ts` proves it works on all three difficulties and that standing still doesn't.

## The end of it (parts 7 to 10)

Rules in Fall.ts and Heart.ts; drawing in throat.ts, Depths.ts and Beyond.ts. Colossus.ts joins them.

- **7, the fall.** No creatures. A plunge of 46 seconds, 620 to 860 units a second (700 to 1360 was too fast to play, 320 to 430 felt like floating). The gates are set in seconds, so the speed takes no time to react; the walls, the gates and a little shaking carry it. No lines in the air and only a low murmur of wind: the user found both too much. The clenched teeth stand in a ring of gum, so that they are a mouth and not loose strips. What has a hole is steered through (a ring of muscle shut beside the middle, a flap over more than half the way, a ring of hanging clots), what has none is shot open: a skin tears when its knots are burst, clenched teeth break one by one. From the first ring of clots on more and more of it turns (`spin`); `home` is how it stands when he gets there. `Fall.COURSE` is the list, in seconds.
  - **The middle is never safe.** The user found that one could stay there and only shoot. `tests/throat.test.ts` plays a body that never moves, there and in sixteen other places, and it has to be hit again and again; the one that steers must get through.
  - **A tunnel (the user, 2027-01-02):** every hoop of gristle stands out and the folds between lie in the dark, each ring a little blacker than the last, down to a small dim glow where the throat really leads (`bottom`, `falling` in abyss.glsl). Nothing glows in the air between: the old glow lay over everything in the middle of the picture like a lamp. It bends half as much as it did, so that he sees further down.
  - **What the throat does to him:** ribs stab out of wounds in the wall (`STAB`: the lips and a trembling point stand there first, and it is all the way out .6 s before he is there), and some of them stand in a hoop of gum that turns (`spokes`): two or three stab out at once until they nearly meet in the middle, and cut the way in as many parts. None of it can be shot, and none of it looks like a knot. Each comes alone first. No fire crosses the way and none flies at him: the user found both out of place (2027-01-01).
  - **It is all one throat.** What is in the way is carved from the same muscle as the walls (`funnel`, `flap`, `skin` in tools/colossus/shapes.ts), runs out into the wall without an edge, wears the same skin at the same size and turns into the wall's colour where it meets it (`way` in mesh.frag.glsl). Before, it was smooth, pink and flat beside sculpted walls, and the user found it cartoony. It stands out by light instead of by a colour or an outline: the furnace far down throws its light up over the next thing he comes to (`under()` in Colossus.ts), its flesh is paler than the walls, and teeth and bone are the palest.
  - **Shots fly straight** from his muzzle to what the pointer covers (`pointed`, `where`), and the drawing and the hit use the same line. Before, a shot took on every bend of the throat at its own depth and swung to the side, in half the cases more than 50 units of a picture 300 high.
- **8, what lived in its heart.** The throat runs on into its chest, and gravity swings round. He runs on the inside of a wheel of ribs (once round is about 3500 units). The heart hangs in the middle in its vessels, dead to look at; it comes down, opens its eyes and roars. After the first phase the spirit tears its way out of it, and after that phase it throws him across the wheel. After the second the heart stops, and the giant round him falls: silence, three seconds without weight, one blow (`Tip.ts`, never seen from outside). The last form is fought on what was the ceiling, in the light of the black sun through the torn wall; only the room changes, never his controls, its attacks or its vessels. Everything that hurts comes from its body: hands, mouth, jaws, and in the end the ribs it tightens. Each phase is one idea with three patterns, always in the same order, on the beat of the boss track; from the second time round each has one twist (`then` in `PHASES`). Its idea: the room is its body. What glows is what is about to strike. No hooks, no second place to stand. tests/heart-ways-* prove a way through every pattern, plain and twisted, without a dash.
- **The picture stays close** (`Depths.SHOT`, half 124; the first act is 108). All that hurts him or has to be shot fits in it, and the face, the veins' distances and its hands are measured for it. Only the throw between the phases steps back. While he fights, no sparks that don't tell him anything.
- **It drinks the room** (`GULP`, before the first change): it pulls itself up to the middle, fire runs up all its vessels at once, farthest first, the room goes dark, it swells and drops back in front of him. Nothing can hurt him, so the picture may step back and show the whole wheel. Jump, newly pressed, ends it.
- **It can always be hurt**, through ribs that stand half closed round its face. Whoever only shoots at its face wins every phase (tests/finale.test.ts plays both ways). The user's note: running from vein to vein was tedious, they should be a choice.
- **Its vessels** (`VESSELS`) are that choice. Two dozen arteries hang from the heart to mouths in the floor. It drinks through a few at a time (`veins`, the ones nearest to him), thick and red with a pale knot; the rest are thin and dark. When all it drinks through are cut it falls limp, all attacks stop, the ribs fly open and every shot goes deep, `OPEN.power` times as much, for `open` beats. Then it shakes (`ROUSE`): blood flies off it, new vessels whip down and strike the floor one after the other, and the patterns go on where they were. The price: while he shoots at a knot its face is left alone, and he has to stand where the knots are.
  - He never has to run after one: when he is `far` from it, the heart drinks through one that is `near` him instead, and that one is just as far gone (`follow`).
  - Phase 1 only teaches this. Phase 2 (`press`): what is left takes the blood of what is cut, so its fans grow. Phase 3 (`back`): a cut one grows back while he works, so weaken them all first, then cut.
- **Its burning blood** (`fount`, `FOUNT`), once a round in every phase. It pulls itself up towards the middle, as far as the picture goes (the camera never steps back while he fights: he has to feel in control), swells, and squirts volley after volley all round. Each lands `step` further along the floor than the last, so the drops hang in arms that wander, and its face leans the way they go. There is room to stand between two landings; when the next arm comes he steps into the next gap, or shoots himself one. After `turn` volleys they come back, between their old places. More arms and more volleys each phase; in the last the ribs stab beneath it from the second round on. Cutting its vessels in the middle of it brings it down at once. It took the place of most of the slams (`wave`), because there was too much claw smashing.
  - **Backfire** (`BACK`): a vessel cut while a lump of fire is inside it, between its root and the floor, can't spit it out. The fire runs back up and bursts in the heart's throat, for `harm`. It pays to shoot a knot nearly through, and wait for the lump. What it throws up flies up and away, and hurts nobody.
  - What matters later: the one cut first in a round is `dry`, gone for the rest of the phase, and its place stays quiet. The heart leans to the side where vessels still hold (`tug`). Its jaws bite through a vessel under them, so he can lure it. A nuke tears the one nearest to him.
  - So that it doesn't drag: one that has grown back is weaker (`scar`).
  - When it squeezes (`pump`, a lump running down) the mouths of those it drinks through spit `VESSELS.run` beats later, every second time between the drops of the last.
- The dead it screams out (`SOULS`) come as a wall too close to slip through everywhere; he shoots himself a hole. The next wall flies through the gaps of the last.
- **9, it bursts.** Seconds, no rules: `Beyond.blast`, `blaze`, `flung`, `look`. Holding jump skips it (`game/skip.ts`). The black sun is a shut eye (engine/shaders/passes/gaze.glsl, `scene.look`). It opens, tightens when it sees him, and he falls in through the pupil. Zone three uses the same eye. The pupil is dark, then one dot of light, white and silence (`last`, `WHITE`), and the zone is over. The next zone starts on that white.
- `fade` in a frame goes from -1 (white, over everything) through 0 to 1 (black).

## Third pass: the giant's blood

The user wanted the fire back (2026-12-31), so the giant's blood is molten (`blood` in themes.ts, `#ff6a14`). Fire here always comes from inside him: flames grow out of the outline of whatever burns (`paint` in `blood.frag.glsl`), so none lies loose or ends in a straight line. **What hurts** has a black line and then a rim that is almost white; burning scenery is dimmer, softer and slower and never has that rim. His dragging hands only scratch: `Blood.scar`, dust and a few sparks, no flames; the hand is the danger and has the light. The shared look is `common/blood.glsl`; `Blood.ts` draws it flat (drops, clots, streams, waves, pools, spouts, scratches), `mesh.frag.glsl` draws it on meshes (material FIRE, and `Mesh.glow` on a creature). The creatures have a dim, pale rim and burst into drops when they are slain (`Keeper.burst`). The air carries dark ash, never embers.

The hand on the climb is its own size, `HAND` (.62) in Climb.ts, with `FINGERTIPS` and `WIDE`; spread like the head's `CLAWS`. Three creatures that drink the blood have their rules in `vermin/Stars.ts`.

## Fourth pass: layer upon layer

The user's note: the road threw everything at him at once. Now each thing is met alone, and they are only joined further in.

1. Ticks, then a cantor, then the look back. 2. The four fires. 3. A stretch with creatures only. 4. When the last one is dead and it is quiet (`SWAT.quiet`), the claw, once. The camera steps back only when the hand is already on its way. 5. The raised arm: each wave adds a kind. Half way (`HALF`) the flat hand sweeps the road, alone; its ring hangs there from the start. In the last two waves the claw comes among the creatures. 6. The hand from behind comes in two turns (`RAKE.turns`), with few creatures ahead, and lets go between them so that he can stand and shoot.

**The flock (since 2027-01-02, the user wanted far more in the air here).** The fires throw lava bats out (`FLIGHTS` in Climb.ts, rules in vermin/Flock.ts, drawn in vermin/wings.ts). `swift` sweeps across and lets a lump fall where he is about to be, never into a wound; `lavabat` hangs above and spits at him. Two never breathe in at once. They let go of him before the claw.

**The hand that chases** is faster than he runs (`RAKE.speed` 120 against 105), so he has to sprint at the right moments. Two more wounds lie in its stretches, and ticks and swifts come at him from the front. tests/flock.test.ts proves that both can be played unhurt with a third of a second's reaction; tests/chased.ts is the tool for that.

The claw follows the rule in game/clear.ts: shadows under the fingers, pale nails, an answer to a close miss.

**The raised arm, after the user's play on 2027-01-01.** Nothing hard straight after a scene: nobody comes before the picture is back and he has stood still a moment (`ARENA.still`). The rope comes alone, the two cantors one after the other when he has its beat (`late`). Everyone who walks or flies comes in from outside the picture. Who dies after the arm has risen finds it risen (`Climb.again`), so no scene is seen twice; only the first try shows it.

## The head's last form drags the halo (trial, 2027-01-01)

The user: the turning platform should come back after the giant has stood up, as the hardest part, not too crazy; the bites make it hard by themselves.

- Attack `turn` in `CrownFight.ts`: a whole hand reaches over from behind, hooks in and drags the halo two pieces in 4.5 beats, about 72 a second against his run of 105. Only at set beats, never all the time. It does not hurt and is not a target.
- It lands at the far edge: towards its mouth. It lands in the middle: away from it, and what was bitten comes back.
- Everything goes along: he (`carry`, only when he stands), stuck fingers, waves, burning blood, a weapon that lies there. In the air the ground passes under him.
- `gone` counts pieces all round the halo; `missing(f, lane)` says whether there is ground in a lane now. Two pieces just outside broke when it stood up (`TORN`). Never two holes side by side, never more than three in reach.
- `tests/crown-ways-*` find a way through every bar on all levels without the dash on Normal.

## The head: the great claw, and the halo that turns (trial, 2027-01-02)

It lives beside today's fight until the user has picked one: `TRIAL` instead of `PHASES`, `Fight.trial`, `new Colossus(level, { crown, trial: true })`, F2 under "TRIAL, head". Whichever loses is removed, with its tests (`crown-trial*`, `crown-ways-trial-*`, or what they share).

The user: away with the bite; instead a new big stab that tricks him like the claw in the climb and breaks a piece of the platform. Later the giant does something that sets the platform spinning, so that he has to jump the holes, and there is something to dodge as well.

- One claw, three ways. From above (`impale`): it taps and feints (`TEASES`), and only when it is drawn back high and burns it means it. Stuck, it can be shot for twice as much. From below (`thrust`): it peeps out of a hole and then shoots up through it. From the side (`spear`): at the height of his chest, he lies down or leaps.
- A blow breaks the ring in all four quarters (`LOBE`), so the holes he lured it into come back every 943 units, in his own order. Two at most in the second form, three in all, never side by side.
- `wrench`: its hand grips the rim, holds it quite still for a beat and pulls. Then the halo turns by itself (`WRENCH.speed`, slower than he runs). The next time it goes the other way, and its face goes over there first: it always turns towards its mouth.
- `MOAT`: where the halo carries him, its blood burns on the ground, so standing still is never the answer.
- `tests/crown-ways-*` find a way through every bar on all levels, without the dash on Normal.

The molten blood has crust and relief since the same day: `blood()` in `common/blood.glsl` takes the slope of the shape, and its pattern moves with the thing itself. `Blood.burst` is a clot that has landed.

## The hold: first part of a new battle with the head (a trial)

Why: the head is so huge that standing in front of it and shooting feels silly. So the giant itself becomes the level: he fights his way through it in three parts, and destroys what keeps it up. The hand, then the eye, then the jaw. Only the hand is built (`hold/`, place "The hand" under WIP). Today's fight in `CrownFight.ts` stays as it is until the new one has been judged.

- The giant holds its halo up with one hand. Four fingers carry it, each with a cord over its knuckle. He climbs them (`Hero.claws`, as on the arm) and cuts the cords.
- The one idea: a finger can't strike and hold at the same time. When one lifts, the weight goes to its neighbours: their cords swell out of the knuckle, and only then can they be cut.
- A collar of bone keeps off shots from below. Its own nail, lured on to a knuckle, breaks the collar; the next one cuts half the cord.
- Every cut is for good: the finger falls, the halo sags towards the side nobody holds, and the stump bleeds fire that runs downhill. So the order in which he cuts decides how the rest is fought.
- Layers: one blow at a time; then every third time the finger he is on; then two blows in a row; with one finger left the other hand comes for him, three blows.
- The end: silence. It draws breath and all light goes with it, the sun's too. The halo goes over in the dark with him on it. When it strikes, the roar lights the whole giant at once (the `drink` omen from its own mouth).
- After dying, what is cut stays cut, and nothing is shown twice.
- Tests: `tests/hold.test.ts`, with a simple player in `tests/cutter.ts`. By itself: `tests/pages/hold.html`.

## Fifth pass: the climb instead of the raised arm

The user's choice on 2027-01-02. The road now goes: palm, look back, the four fires, creatures, the claw once, two stretches with one new kind at a time (`LEVEL` in Climb.ts), the hand that chases in two turns, a moment of quiet, and then the arm tips (`Climb.TOP`).

- **The seam.** `Colossus.tips` makes an `Ascent` (`ascent/`) and plays it until its hand has thrown him onto the halo; scene `'ascent'`. Everything about the climb is its own: hero, kit, camera, lives, halts. `Colossus.ascend` only passes on what the page and the admin mode need, and translates the names of its sounds. What he carries goes in and comes out again.
- **The film of the tip** (`TIP`, `Road` in Ascent.ts) goes on from the picture of the road without a cut. He loses his footing and falls back along all of the arm that he has run, which is why the climb begins at its wrist. It is shown once: who dies begins at a resting point of the climb. Checkpoints from `CHECKPOINTS.length` on are those.
- **The throw** is the old one, second by second, only from its palm instead of from its shoulder (Grasp.ts). The head fight begins in the frame where he lands.
- The hoops of rib round the arm are gone: without the hook claw's rings they were only in the way (the user, 2027-01-02).

## In store: the raised arm

Until then the giant raised its arm under him, and he fought six waves on it: the arena, the skipping rope, the hand that wipes the road, the claw among the creatures, and the chase on the steep arm. Nothing of it is gone. It plays with `new Colossus(level, { raised: true })`, from the start screen under WIP as "The raised arm", and from the admin mode as "In store". In the code it is everything behind `raised` in Climb.ts and Colossus.ts: `ARENA`, `WAVES`, `WIPE`, `SPAWNS`, `RAISED`, `RAKE.raised`, `BENDS`. Its tests still run (tests/rope.test.ts and those with `raised` in tests/colossus.test.ts).

**The hook claw** went out of the game on the same day, also the user's choice. The wide wounds of the road became ones that a jump, a sprint or a dash crosses: the blood gap became four narrow ones with fire in them; the two later ones are about 100 wide. Before that they were [665, 885], [2440, 2600] and [2850, 3010], with iron rings over them at 775 (128 high), 2520 and 2930 (132 high). Without the claw the hand that wipes the road stays away from the raised arm, because nobody could hang over it; `HOOK` in Climb.ts brings it and its ring (`HANGS`) back.

To bring it back as the road, turn the default of `raised` in `Colossus` round. To throw it out, delete what is named here.

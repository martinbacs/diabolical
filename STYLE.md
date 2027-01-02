# The look of the game

Approved on 1 January 2027. The place stays filthy, hazy and deep. He, and everything that matters to him, is drawn clean on top of it: calm surfaces, a thin dark outline, firm light and shade. That contrast is the style.

## The place

- Haze, colours, depth and detail stay as rich as they are. Never flatten a background to make a creature readable; clean the creature instead.
- Nothing in the background gets an outline or a lit upper edge. That is how the eye tells what it can touch.
- The one exception is the edge he stands on, which catches the light.

## He, creatures, bosses and things that matter, in acts 1 and 2

1. **Shape first.** As a black shape at game size it must still say what it is.
2. **Outline.** One pixel of the hero's size, nearly black, all the way around. Also where one limb crosses another. Never a coloured or glowing outline, which would be mistaken for danger.
3. **Calm surfaces.** A few large forms. Small scratches, noise and grain are smoothed away, more on a boss than on him.
4. **Light from the upper left.** Upper edges are lit, undersides and folds fall into dark. Few, clear steps on small creatures; smooth on a giant, where steps turn into blotches.
5. **Own colours.** The cleaning changes light and dark, not which colour a thing has.
6. **Quiet right behind it.** The place is a little darker just around it, within about eight of his pixels.
7. **What burns keeps its own light.** Hot, sharp edges are only for what hurts right now (game/clear.ts). A boss's weak spot stands out by its material, not by its outline.
8. **Few sparks.** Hit sparks never cover what he is aiming at.

Different styles and layers may be mixed. What meets in play has to look as if it belongs together, so a thing beside him must not be drawn much finer than he is.

## What he is made of

Picked on 1 January 2027, because the giant, the throat and the spider had outgrown him. Three materials that can be told apart: black lacquered shell with worn steel edges, dull fibrous hide, warm gunmetal. One light from the upper left that his own limbs block, so he has a dark side, and the colours of the place mirrored in the shell. Cyan only where he glows: gills, visor, heart, barrel. His own glow never lights him up as a whole, because that is what made him one pale blue.

The carving (`sculpt/hero.glsl`) holds only material colours, never light. `himself()` in `passes/comp.glsl` lights him, and `sprite.frag.glsl` averages his texels to his own grid. `BLACK` there says how black his armour is: what is only half lit sinks into it, while his glow, his glints and the cold seam stay, so he is found in dark places.

## Act 3, and worlds with a look of their own

**No outline on act 3's creatures.** It was tried on the spider and turned down: it doesn't match her design and feel. She and the horde are made of light and points on black, and that is what sets them apart from the place. `neat.glsl` leaves act 3 seen from above alone.

What she got instead, and the user picked: hard cells on his grid (`playerRes` in the settings, 360 up the picture) and about 12 tones. `engine/renderer/Ink.ts` does it for creatures in 3D. It and the check below come with act 3's own pull request.

So the outline belongs to acts 1 and 2, not to everything. What holds everywhere is the aim: what matters is found at once, its surfaces are calm, and it looks as if it belongs beside him. A new world first finds out what does that in its own design. Show a sample before it is built in.

## How it is done

`engine/shaders/passes/neat.glsl` does this to the lit picture, for everything drawn as a piece or as a mesh marked `own`, `keen` or `boss`. Use those and it comes by itself. `neat` in `engine/renderer/settings.ts` is how much of it there is.

It can be switched off for a world that has a look of its own. The numbers, in pixels of his size (360 lines on the screen):

| What | Value |
| --- | --- |
| Outline | 1 pixel, 5 % of the brightness behind it |
| Quiet behind | up to 42 % darker, gone after about 8 pixels |
| Light comes from | (-0.42, 0.78, 0.46): left, up, towards us |
| Lit upper edge | 1 pixel, about 1.7 times as bright |
| Folds, and behind a nearer limb | 22 % of the brightness, 45 % on a giant |
| Steps of light | about 9 on small creatures, 12 on him, none on a giant |
| Hit sparks | 45 % of what they were |

## Before it counts as done

Put it beside him in one picture at game size. It belongs if both look drawn by the same hand, and if it is found at once without a glow. Then look at it moving: no edge may crawl.

`node tools/look/hand.mjs` measures a creature beside him in the real picture and fails when it is drawn far finer than he is. Backgrounds are not measured, because styles may be mixed between layers.

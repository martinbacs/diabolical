# The One Who Kneels

The second zone. You climb a living giant, 130 times as tall as the hero, and it notices. About four minutes.

**Its idea:** the road is a body part, so the world moves while you stay level. You always play on one line, flat, on `(s, y)`; that line bends through a real 3D world (`space.ts`). The camera belongs to the stage, not to the hero: he keeps full control while it travels.

| Part | What happens | The camera |
| --- | --- | --- |
| 1. The Offering | He leaves the church of the first zone and runs along a bony ridge. Husks. | Close and dark. Then it pulls back, and back: the church stands in the palm of a giant, the ridge is its arm. Its three eyes open. |
| 2. The Swat | It slaps at him like at a fly. Four fingers as thick as towers land across the road: stand between them, or run. | Widens for each slap. |
| 3. The Turning | Locked fight on the forearm while the arm is raised. | He stays level and the world rolls ninety degrees behind him. |
| 4. The Scraping | The other hand ploughs along the arm behind him. Burning wounds to jump, throats to shoot. | Swings round to look back at the hand. The elbow bends under him. |
| 5. The Throw | It shrugs. He is flung up past the face. | One full turn around him, slowly. |
| 6. The Crown | The fight. He runs round its halo, and its head turns after him. Three eyes to burst. | Always faces the head, so it orbits as he runs. |
| 7. Swallowed | The halo breaks, he falls into the open mouth and down the throat. | Looks straight down the throat behind him. |

**Look:** a black sun with an amber crown over a violet-black storm; other giants kneel far away in the haze. Hot orange is danger and the eyes, cyan is only the hero.

**Rules that stand:** no markers anywhere. Body, light and sound give attacks away. Only the part that attacks can be hurt. Every attack must have an escape a player would try on seeing it. Same input, same result: no clock, no Math.random in rules.

## Files

| File | What |
| --- | --- |
| `shape.ts` | Measurements that the sculpture, the rules and the drawing share |
| `space.ts` | The bent road and the camera |
| `Climb.ts` | Rules for parts 1 to 5 |
| `CrownFight.ts` | Rules for part 6 |
| `Fall.ts` | Rules for part 7 |
| `Colossus.ts` | The zone as a `World`: joins the parts, camera moves, drawing |
| `tools/colossus` | The sculptures. `npm run giant -- skull` carves one again |

## CrownFight.ts, the contract

```ts
export interface Fight { hp: [number, number, number]; face: number; jaw: number; phase: number; won: boolean; events: Event[]; /* what is drawn: */ beams, coals, breath, slaps ... }
export const GAPS: number[]            // which halo pieces (0..TILES-1) are missing
export function floorAt(s: number): number   // 0, or -Infinity over a gap. s is any number; the halo repeats every 2 * PI * RING
export function begin(level: Level, phase?: number): Fight
export function step(f: Fight, hero: Target, dt: number, cam: number): void   // Target is from game/combat.ts, its x is s
```

- The hero's shots fly in the flat plane. `eyeOnPlane(eye, face, cam)` says where an eye seems to be there; a shot near that point hits it.
- `face` is where on the halo the head looks. It follows the hero with limited speed, so he can outrun its gaze.
- The view is about 610 wide and 344 high there, so he is smaller than in the first zone and there is more room.
- Attacks that are planned: **Gaze** (a burning eye drags a beam along the halo: jump it), **Weeping** (burning skulls fall where he is heading), **Breath** (it inhales, then fire floods the halo in front of the mouth and follows him: run round the head), **Fingers** (the hand of part 2 lands across the halo; `FINGERS`, `FINGER` in `shape.ts`). Phases follow the number of eyes left.

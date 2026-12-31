# Art style

**Beast Cloaks:** lean hunters under the hides and skulls of invented beasts. A cartoon tribal look, cute but badass. Only their glowing eyes show.

## Rules

- **The bone on its head shows what a unit is good at.** It must be recognisable as a black shape.

  | Unit                    | Headwear                                  | Says                     |
  | ----------------------- | ----------------------------------------- | ------------------------ |
  | Ember Dancer (melee)    | Fanged skull, pointed ears, burning mane  | Bites what is in front   |
  | Wind Slinger (ranged)   | Long beak, wind-swept feathers            | Reaches far              |
  | Stone Bearer (armored)  | Heavy helmet of bone with very wide horns | Hard to get past         |
  | Tide Spear (anti-armor) | One long, sharp horn and a fin            | Pierces armour           |
  | Champion                | Antlers that carry all four elements      | The only one of its kind |

- **Colours follow the recipe.** The cloak and hood are the main element. Scarves, bands and marks are the second one.
- **Bone is for headwear and weapons**, so that it stands out.
- **No outlines.** Flat colours, with a dark edge on one side and a lit one on the other.
- **Design for about 90 game pixels on the road, and half that in menus.** Big heads and one bright weapon still read at that size. Small patterns don't.
- **Rings show whose unit it is:** smooth and blue for you, jagged and red for the enemy. Both sides wear the same cloaks.
- Invent every beast, pattern and symbol. Don't copy other works or real peoples' dress, sacred symbols and tattoos.

## Making changes

The game draws the characters in code when it starts, so there are no picture files.

| File in `src/render`    | Holds                                                    |
| ----------------------- | -------------------------------------------------------- |
| `figures/drawFigure.ts` | Bodies, weapons and headwear, and their colours          |
| `figures/poses.ts`      | How they stand, walk and attack                          |
| `figures/draw.ts`       | Drawing tools and the shading                            |
| `unitArt.ts`            | Turns every movement into one sheet of pictures per unit |
| `unitMotion.ts`         | Decides when a unit walks, attacks or rests              |

To see the units large, at game size and as black shapes, run `npm run dev` and open <http://localhost:5173/ancient-war/mockups/units.html>.

- An ordinary unit is about 200 units tall in the drawing code, and 70 game pixels at scale 1. The road draws them at 1.3, and buildings and menus smaller. If the road's scale grows, raise `SHARPNESS` in `unitArt.ts`, or they get blurry.
- Everyone faces right. The game flips the enemy.
- If a drawing grows beyond its picture, change `FRAME` in `unitArt.ts`.
- Prettier skips `drawFigure.ts` and `poses.ts`, because it would put each coordinate on its own line.

## Not drawn yet

Castles, buildings, the land, gatherers, resource icons and ability effects. `src/render/scenery.ts` and `Terrain.ts` draw simple stand-ins.

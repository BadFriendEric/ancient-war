# Visuals: handoff

For the session that develops the art and effects of Ancient War. Another session works on gameplay at the same time. Read `CLAUDE.md` first, then the "Theme and art" part of [DESIGN-V2.md](DESIGN-V2.md).

## The goal

The owner wants visual effects to be **the most impressive part of the game**: flashy, eye-catching and full of elemental power. The gameplay is simple on purpose, so the spectacle matters a lot. The rest of the art changes to match them.

What they have decided:

- **Theme:** elemental tribal fantasy with fire, water, earth and air. _Avatar: The Last Airbender_ and tribal warfare are the inspiration. Create our own characters and symbols. Don't copy the show or _Moana_, or sacred symbols, tattoos and dress from real peoples.
- **Style: cartoon tribal.** Think of the cute, cartoony village feel of _Moana_, but less "Disney cute" and more badass, around PG-13. This replaces the mosaic style, and `ART.md` now describes the result.
- **Recipes decide looks:** a unit made of 100 Air and 50 Fire is about two thirds Air and one third Fire in colour and theme. This applies to everything.
- **Gatherers** are animated characters working at natural sites, not buildings.
- **The screen** is zoomed out, with separate war grounds and gathering grounds. The rules for this are built, with a first pass of art.

They like to choose between rough, visible options before anything is built properly. Show, then ask.

## Start here: the effects lab

Run `npm run dev` and open <http://localhost:5173/ancient-war/mockups/effects.html>. The code is `mockups/effects.html`: one throwaway file in Phaser 4, the game's own engine. It has seven effects, a "Battle" mode with ordinary attacks, and switches for daylight, bloom and a calmer version.

**The owner's reaction:** "an excellent step in the right direction". They very much enjoy the animations. The characters and art style are also a step in the right direction, but need refinement. So keep the effects and their energy, and redesign the figures.

Not decided yet: dusk or daylight. Effects shine in the dark, while a charming village suggests warmth and colour. A warm sunset with lit fires might give both, so show it.

The variations, meant to be both cuter and more badass:

- **Cubs:** the biggest heads, short legs, and big round eyes that narrow to slits when attacking.
- **Bone Hoods:** the hood is a beast skull, with bone spikes on the shoulder.
- **Faces:** a small scowling face with one fang under the hood, and thin outlines.
- **Spirits:** nearly black, with a bright edge and light streaming from the eyes.

What it showed:

- **Dark ground makes the effects.** Light added to a bright road turns white.
- **Overlapping light turns white and loses its element.** Keep each layer dim, use bloom sparingly, and let only the core be white.
- **What sells an attack** is the sequence: light gathers in the caster, a lunge, the release, then a hit flash, a push back, a shockwave that bends the picture, and embers that linger.
- **Darkening the world** for a second makes a rare power feel rare.
- **Sides can't be told apart by colour any more**, because colour shows the recipe. The lab uses a ring at the feet: smooth and pale for you, jagged and pink for the enemy.

Weak spots to improve:

- Growth is the least impressive, and its flowers hide the units.
- The finale's charge-up is still a white ball.
- Figures are stiff and all built the same. They need character: expressive faces or masks, exaggerated shapes, and walk and attack poses.
- Magma, Ice, Steam and Sand don't exist yet.
- Large crowds and real phones are untested. The lab has ten units, and it was only measured on the owner's computer, where it ran at roughly 100 frames per second.

## The style mockup

Open <http://localhost:5173/ancient-war/mockups/tribal.html>. It began as three takes on the cartoon tribal style. The owner likes Beast Cloaks the most, so the page now compares it with four variations. **They chose Beast Cloaks with its lean bodies, and bone headwear that shows each unit's type.** That version is in the game: see [ART.md](ART.md). The mockup still holds the lodge, the gatherer, the lighting and the new effects, which are not in the game yet. The code is `mockups/tribal.html` and `mockups/tribal/`, all throwaway.

The first three takes. Add `#carved` or `#wild` to the address to see the two that are no longer on the buttons:

- **Carved Masks:** squat fighters behind huge masks, thick outlines, flat colours.
- **Wildbloods:** open, expressive faces and hair made of the element. They are an invented people whose skin takes on their element.
- **Beast Cloaks:** lean hunters under the hides of invented beasts. No outlines, only glowing eyes and marks.

What it showed:

- **Units are about 50 game pixels tall in the real game**, less than half their size in the effects lab. Big heads, strong outlines and one bright weapon still read at that size. Small patterns don't.
- **One set of poses can drive every style.** Characters are drawn in code from joints, then baked into sheets at game size.
- **Flat bands of colour fix the white glare.** Effects are now painted over the picture instead of added as light, so they keep their colour, even in daylight.
- **The champion's charge** is now four elements circling a dark core, instead of a white ball.
- It has not been tested on a real phone.

## What the game already tells you

`src/render` may only read a `PlayerView`. These need no gameplay changes. Compare each tick with the one before, as `RoadView.recordTick` does for positions:

| Moment             | How to notice it                                                                                                                                                        |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A unit attacks     | Its `ticksUntilAttack` jumps up                                                                                                                                         |
| Its target         | The enemy unit with the most `progress` in the tick before. If that one is out of range, the base                                                                       |
| A unit is hit      | Its `health` drops                                                                                                                                                      |
| A unit dies        | Its `id` disappears from `units`. Ids are only unique per player                                                                                                        |
| A base is hit      | `baseHealth` drops                                                                                                                                                      |
| An ability is used | `lastUsed` changes. Unbroken is shown by `risenAt` of `champion`, for both players                                                                                      |
| A gatherer moves   | Its `walking` in `own.gatherers` is no longer `null`: `from` is the site it left, `at` is where it is going, and `ticksLeft` counts down from `rules.gathererWalkTicks` |
| Gatherers at work  | Those in `own.gatherers` whose `walking` and `evolving` are `null`. `at` is their site, and `id` stays the same for the whole match. The enemy's are hidden             |
| A gatherer evolves | Its `evolving` in `own.gatherers` is no longer `null`. It walks until `walkTicksLeft` is 0, then stays in the lodge until `ticksLeft` is 0                              |
| An upgrade arrives | `own.upgrades` gets longer, and `evolved` of the gatherer names the upgrade. The enemy's are hidden                                                                     |

Damage lands the moment a unit attacks. An effect that flies across the road therefore arrives after the health bar has dropped. Keep ordinary attacks very quick, or delay the health bar on screen. Don't delay the rules.

Several ticks can run in one frame, so record moments per tick and play them in `draw`.

## Who owns what

| Visuals session                                                                                                                        | Gameplay session                                                                 |
| -------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| `ART.md`, `VISUALS.md`, `mockups/`, `drawings/`                                                                                        | `src/sim`, `src/ai`, `balance`, `tests/sim`                                      |
| `src/render/effects/` (new)                                                                                                            | `DESIGN.md`, `DESIGN-V2.md`                                                      |
| `RoadView.ts`, `Terrain.ts`, `bake.ts`, `landArt.ts`, `unitArt.ts`, `PreloadScene.ts`, `stacks.ts`, `GathererView.ts`, `unitMotion.ts` | `placeOptions.ts`, `PlacePopup.ts`, `names.ts`, `StatusBar.ts`, `abilityInfo.ts` |

Shared, so make small changes and merge often: `MatchScene.ts`, `LandView.ts`, `map.ts`, `style.ts`, `config.ts`, `CLAUDE.md`, `ARCHITECTURE.md`, `PATCH_NOTES.md`.

- **The screen layout** with its two areas depends on the new rules. Both areas are now in `map.ts`: `PLOTS`, `SITES` and `PLACES`.
- **Elements and recipes** are in the rules now, with the names `fire`, `water`, `earth` and `air`. Import `ELEMENTS`, `ElementType` and `buildingStats` from `../sim`. `buildingStats(type, { upgrades: [] }, DEFAULT_RULES).cost` is a building's recipe. Remove any stand-in table.
- **If you need something new from the rules**, write it under "Requests" below instead of changing `src/sim`.

Testing mode can change the rules during a match, so use the rules passed to `draw` and `update`, never `DEFAULT_RULES`. It can also pause and speed up the match, which is useful for looking at effects.

### Working at the same time

Each session needs its own folder and branch. This one uses the existing `C:/Users/theer/code/ancient-war-visuals`:

```
cd C:/Users/theer/code/ancient-war-visuals
git switch -c feature/effects docs/v2-design
```

If `docs/v2-design` is already merged, start from an up-to-date `main` instead. The gameplay session stays in `C:/Users/theer/code/ancient-war`. If both run the dev server, the second one gets another port, so check the address it prints. Commit locally. The owner pushes and merges.

## Technical notes

- **Read the installed guides, not your memory.** `node_modules/phaser/skills/` has `particles`, `filters-and-postfx` and `custom-rendering`. Most examples online are for Phaser 3.
- Filters and shaders need WebGL. The game uses `AUTO` and can fall back to Canvas, where `this.add.shader` throws and filters are missing. Guard them, so the game still runs without effects.
- A rotating particle needs `onUpdate`. With `onEmit`, its velocity isn't set yet.
- Filters on the whole camera also bend and blur text. In the game, keep the buttons and numbers out of them, for example with a separate camera.
- Each shader object is its own draw call, and each filter adds full-screen passes. The lab creates emitters for every burst. The game should reuse them.
- Cosmetic randomness is fine in `src/render`. Never use the simulation's random numbers.
- Don't slow down or pause the simulation for effect. Freeze only the picture.
- Keep the phone rules from `CLAUDE.md`: text of at least 24 game pixels, tap areas of at least 88.
- **Safety:** never more than three flashes in a second, no strobing, and respect `prefers-reduced-motion`. The lab's "Calm" switch shows the idea.

## Suggested order

1. **Done.** Settle the style with a mockup: two or three clearly different takes on the cartoon tribal look. Each shows the same units, a lodge and a gatherer, both large and at game size, with one effect from the lab playing.
2. **Done.** Build `src/render/effects/` with reusable pieces. See "Effects" in `ART.md`.
3. **Done.** Ordinary attacks, hits and deaths, using the recipes in the rules.
4. **Done.** Heavy Strike and Rally as big moments. More abilities are coming: each only needs an entry in `effects/abilityShows.ts`. The ability choice could become a cinematic, which is a future idea in `DESIGN.md`.
5. **First pass done.** Lodges, strongholds, sites and land in the chosen style. See `ART.md`.
6. **First pass done.** Animated gatherers.
7. Lightning and the other rare elements, as the rules add them.
8. **Chosen, not in the game yet.** The owner picked these from `mockups/evolving.html`. The gameplay for the first three is in `main` now, with stand-ins to replace. The last three wait for theirs:

   | What               | Chosen                    | How it looks                                                                                     |
   | ------------------ | ------------------------- | ------------------------------------------------------------------------------------------------ |
   | Ready to evolve    | C. Hatching seed          | A seed of its element floats above its head, in two colours for two elements                     |
   | Evolved gatherers  | C. Carried signs          | On its back: a sun, a wave, a standing stone, a spiral, or a sun with a spiral for Fire with Air |
   | The great lodge    | B. The sleeping beast     | An enormous skull. Its eyes open and burn in the element, and it roars the gatherer out          |
   | Fortified building | C. Totem at the door      | A totem with a crest of the element, and the gatherer drumming beside it                         |
   | The enemy's hint   | A. Pennants on the towers | The stronghold flares, then a pennant joins a line between the towers                            |
   | The Stormcaller    | B. Cloud rider            | It rides a small thundercloud, and a bigger cloud drops one bolt on each enemy                   |

   The finished drawings are in `src/render/drawings/evolving.ts`, and the mockup's "Chosen" page shows them together. Nothing in the game uses them yet. With five gatherers at most, draw them about a third larger than today.

**Speed.** Aim for 60 frames per second on the owner's phone, with fewer effects on slower ones. In 300 automated matches, the most units on the road at once was usually about 52, and never more than 82. Measured on the owner's computer in the browser at phone size:

| On the road | Processor slowed | Frames per second | Slowest 5% of frames |
| ----------- | ---------------- | ----------------- | -------------------- |
| 60 units    | no               | 144, the limit    | 7 ms                 |
| 60 units    | 4 times          | 116               | 14 ms                |
| 60 units    | 6 times          | 93                | 21 ms                |
| 120 units   | 6 times          | 95                | 21 ms                |

This does not slow the graphics chip, so it still has to be tested on a real phone. `mockups/battle.html` fills the road on demand and shows the speed.

## Changes to the plan

From the owner, on 30 December 2026:

- Players start with one gatherer and can have five at most, so each can be more distinctive.
- Shrines, Favor and War Chest are gone. `drawShrine` and the Favor icon in `drawings` are no longer used, so you can delete them.
- **Later, not started:** three times per match the game stops for 5 seconds, both champions grow stronger and the players choose a power. The owner wants a flashy cinematic behind the choices. The spirits, moods, rings and eruptions of `abilityShows.ts` are meant to be reused there. The choices must stay easy to read in front of it, and the flash limit and the calm version still apply.

## Requests to the gameplay session

- **Ascensions are in the game** (see `DESIGN.md`), with simple stand-ins for you to replace: the icons in `powerInfo.ts`, and the names that flash on the road.
- **Stampede** is a new ability without an entry in `effects/abilityShows.ts`. It reaches the same enemies as Heavy Strike, does less damage, and moves the survivors back by `rules.abilities.stampedePush` in a single tick. Being thrown or driven back should look different from walking.
- **Unbroken** makes a fallen champion get back up where it stands. `champion.risenAt` is the match time at which it did, or `null`.
- **Growth** happens to both champions when the match continues after the second and third Ascension. `champion.growth` counts it, so the champion could look bigger or fiercer.
- Small changes in your files: `moments.ts` and `RoadView.ts` use `champion` (growth and passives) instead of levels, and the label with levels above champions is gone.
- **Gatherers evolve now**, with simple stand-ins for you to replace: `greatLodge.ts` draws the great lodge, and `gathererMarks.ts` the glow and star of a gatherer who is ready, and the beads of one who has evolved. The bar at each site is there too.
- `GathererView.ts` changed: everyone keeps their spot at a site (`gathererSpots.ts`), walks start where they were last drawn, and lead to the great lodge as well. In `RoadView.ts`, one line now keeps health bars from growing beyond full, because units can have more health than the enemy may know.
- **Players now tap gatherers directly.** `GathererView.ts` spreads up to five of them across a site, and `gathererMarks.ts` has a stand-in for the selected one: a white ring and an arrow. `LandView.ts` lights up the sites they can go to. If you change how big gatherers are or where they stand, keep each one visible in a group of five, and keep `BODY` in `gathererTaps.ts` at the middle of the body.
- Unit size is decided: `UNIT_SCALE` 1.3 in `RoadView.ts`. At that size, units cover the bottom of the four upper plots. If `map.ts` changes again, about 25 more pixels between the road and those plots would solve it.
- Fortified buildings: the view of your own land needs which gatherer fortifies which building.
- The enemy's hint: the view needs which elements each finished evolution had, in order, for both players. `own.upgrades` has yours, but the enemy's are still hidden. The last one is enough to notice a new flare.
- The Stormcaller: the view needs which enemies each attack hit, because the closest one is no longer the only target. Otherwise the lightning has to guess.

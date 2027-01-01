# Visuals: handoff

For the session that develops the art and effects of Ancient War. Another session works on gameplay at the same time. Read `CLAUDE.md` first, then [ART.md](ART.md), which describes the theme and the style of the game today.

**Now:** a second set of art, Moonlit ink, is ready to compare with today's. [REVIEW.md](REVIEW.md) shows it, with its weak spots and questions for the owner. Until they are answered, don't build much new art.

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
| A power is used    | A new entry in `spots` of either player: its element, where it is and when it lands. The enemy's order itself is hidden                                                 |
| A gatherer moves   | Its `walking` in `own.gatherers` is no longer `null`: `from` is the site it left, `at` is where it is going, and `ticksLeft` counts down from `rules.gathererWalkTicks` |
| Gatherers at work  | Those in `own.gatherers` whose `walking` and `evolving` are `null`. `at` is their site, and `id` stays the same for the whole match. The enemy's are hidden             |
| A gatherer evolves | Its `evolving` in `own.gatherers` is no longer `null`. It walks until `walkTicksLeft` is 0, then stays in the lodge until `ticksLeft` is 0                              |
| An upgrade arrives | `own.upgrades` gets longer, and `evolved` of the gatherer names the upgrade. The enemy's are hidden                                                                     |

Damage lands the moment a unit attacks. An effect that flies across the road would therefore arrive too late. So whatever is thrown leaves early: `throwsAhead` looks three ticks into the future. Don't delay the rules.

Several ticks can run in one frame, so record moments per tick and play them in `draw`.

## Who owns what

| Visuals session                                                                                                                        | Gameplay session                                                               |
| -------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| `ART.md`, `VISUALS.md`, `mockups/`, `drawings/`                                                                                        | `src/sim`, `src/ai`, `balance`, `tests/sim`                                    |
| `src/render/effects/` (new)                                                                                                            | `DESIGN.md`, `ROADMAP.md`                                                      |
| `RoadView.ts`, `Terrain.ts`, `bake.ts`, `landArt.ts`, `unitArt.ts`, `PreloadScene.ts`, `stacks.ts`, `GathererView.ts`, `unitMotion.ts` | `placeOptions.ts`, `PlacePopup.ts`, `names.ts`, `StatusBar.ts`, `powerInfo.ts` |

Shared, so make small changes and merge often: `MatchScene.ts`, `LandView.ts`, `map.ts`, `style.ts`, `config.ts`, `CLAUDE.md`, `ARCHITECTURE.md`, `PATCH_NOTES.md`.

- **The screen layout** with its two areas depends on the new rules. Both areas are now in `map.ts`: `PLOTS`, `SITES` and `PLACES`.
- **Elements** are in the rules, with the names `fire`, `water`, `earth` and `air`. Import `ELEMENTS` and `ElementType` from `../sim`. The element of a unit is `rules.units[type].element`, and its infusion comes with the unit.
- **If you need something new from the rules**, write it under "Requests" below instead of changing `src/sim`.

Testing mode can change the rules during a match, so use the rules passed to `draw` and `update`, never `DEFAULT_RULES`. It can also pause and speed up the match, which is useful for looking at effects.

### Working at the same time

Each session needs its own folder and branch. This one uses the existing `C:/Users/theer/code/ancient-war-visuals`:

```
cd C:/Users/theer/code/ancient-war-visuals
git switch -c feature/<name> --no-track dev
```

Work goes into `dev` first, and reaches `main` with larger releases. The gameplay session stays in `C:/Users/theer/code/ancient-war`. If both run the dev server, the second one gets another port, so check the address it prints. Commit locally. The owner pushes and merges.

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
4. **Done.** Powers as big moments, now replaced by the Commands. See [The new powers](#the-new-powers).
5. **First pass done.** Lodges, strongholds, sites and land in the chosen style. See `ART.md`.
6. **First pass done.** Animated gatherers.
7. Lightning and the other rare elements, as the rules add them.
8. **Done.** The owner picked these from `mockups/evolving.html`, and all of them are in the game:

   | What               | Chosen                    | How it looks                                                                                     |
   | ------------------ | ------------------------- | ------------------------------------------------------------------------------------------------ |
   | Ready to evolve    | C. Hatching seed          | A seed of its element floats above its head, in two colours for two elements                     |
   | Evolved gatherers  | C. Carried signs          | On its back: a sun, a wave, a standing stone, a spiral, or a sun with a spiral for Fire with Air |
   | The great lodge    | B. The sleeping beast     | An enormous skull. Its eyes open and burn in the element, and it roars the gatherer out          |
   | Fortified building | C. Totem at the door      | A totem with a crest of the element, and the gatherer drumming beside it                         |
   | The enemy's hint   | A. Pennants on the towers | The stronghold flares, then a pennant joins a line between the towers                            |
   | The Stormcaller    | B. Cloud rider            | It rides a small thundercloud, and a bigger cloud drops one bolt on each enemy                   |

   All drawings are in `src/render/drawings/evolving.ts`, and the mockup's "Chosen" page shows them together. Gatherers are 16% larger than before, not a third: with a third, five at one site hid each other. The sign for Fire with Air is used for its two mixed upgrades.

**Speed.** Aim for 60 frames per second on the owner's phone, with fewer effects on slower ones. In 300 automated matches, the most units on the road at once was usually about 52, and never more than 82. Measured on the owner's computer in the browser at phone size:

| On the road | Processor slowed | Frames per second | Slowest 5% of frames |
| ----------- | ---------------- | ----------------- | -------------------- |
| 60 units    | no               | 144, the limit    | 7 ms                 |
| 60 units    | 4 times          | 116               | 14 ms                |
| 60 units    | 6 times          | 93                | 21 ms                |
| 120 units   | 6 times          | 95                | 21 ms                |

This does not slow the graphics chip, so it still has to be tested on a real phone. `mockups/battle.html` fills the road on demand and shows the speed.

## Levels of units and lodges

**The owner chose "the element takes over"** on 31 December 2026, over a beast that grows and better battle gear. **It is in the game**, with the moment of an upgrade and the eight tricks. The mockups stay, to compare with.

- **Level 1** is plainer than today's units, with small weapons and headwear.
- **Level 2** has caught the element: its cloth, headwear and weapons are partly made of it.
- **Level 3** is a dark, cracked shell with the element around it, in a shape of its own.

| Unit         | At level 3                                     | Its lodge at level 3                 | How it moves and attacks                                       |
| ------------ | ---------------------------------------------- | ------------------------------------ | -------------------------------------------------------------- |
| Ember Dancer | Floats in front of a wheel of fire             | Burnt ribs with the wheel above them | Quick, leaning steps. Strikes with both clubs                  |
| Wind Slinger | A whirlwind instead of legs, wings of wind     | A whirlwind between bent ribs        | Skips, and twirls in the air before it throws                  |
| Tide Spear   | Rides a great wave, with a three-pointed spear | Under a wave that never breaks       | Prowls low, coils up slowly, then strikes once                 |
| Stone Bearer | Carries a mountain, and its fists float        | A mountain with a waterfall          | Rocks from side to side with every step. Slams down both fists |

- <http://localhost:5173/ancient-war/mockups/levels.html> shows the units, lodges, battles and the moment of an upgrade. The code is `mockups/levels/`.
- <http://localhost:5173/ancient-war/mockups/tricks.html> shows the eight tricks one by one, and with 80 units. The code is `mockups/tricks/`. In the game it is `effects/Tricks.ts`, `effects/trickMoments.ts` and `drawings/tricks.ts`.

### The eight tricks

Version 0.8 replaced Kindle, Twin Blades and Stone Skin. See [Gifts in a fight](#gifts-in-a-fight).

| Trick       | What you see                                                                             |
| ----------- | ---------------------------------------------------------------------------------------- |
| Kindle      | Flames cling to the target's feet and head for as long as it burns                       |
| Last Blaze  | The burning skull rears up, and fire runs along the ground as far as it hits             |
| Twin Blades | A blade of air goes over and one of fire goes under. Each leaves a curved cut            |
| Whirlwind   | A tall twister runs through the targets, which slide back                                |
| Stone Skin  | Slabs slam together in front of the bearer, and the shot breaks on them                  |
| Living Wall | Standing stones and moss mark how far it reaches. Leaves shield whoever is hit inside it |
| Undertow    | A whirlpool opens under the target, and arms of water pull it down                       |
| Riptide     | A low wave runs along the road and breaks over all three targets                         |

What the test with 80 units showed:

- **Everyone attacks the unit in front,** so tricks pile up on it. Each kind therefore shows only once at a time: per target, or per side for those that travel.
- **Flashes share one limit** with the ordinary effects: at most 3 in a second, and none in the calm version.
- **Speed in the game:** see the table below.
- **Level 3 units take a lot of room.** With many of them, their waves and wheels hide each other and the upper lodges. The owner chose to show the large shapes everywhere anyway.
- **Memory:** each level is drawn when it is first needed, in frames that fit it. All 12 sheets together take about 72 MB.
- **Flames on fire:** Kindle and Last Blaze stay visible because they appear on others, or as a skull.

The game with 80 units, 41 of them at level 3, on the owner's computer without a limit on frames:

| Version          | Processor slowed | Frames per second | 95% of frames within |
| ---------------- | ---------------- | ----------------- | -------------------- |
| With these looks | no               | 952               | 1.3 ms               |
| Before           | no               | 791               | 1.4 ms               |
| With these looks | 4 times          | 174               | 7.4 ms               |
| Before           | 4 times          | 70                | 10 ms                |

The last row includes a single stall of 2.6 seconds, so only compare its last column. Drawing a new sheet takes about 50 ms spread over several frames, or 300 to 400 ms on the slowed processor with one slow frame of 28 to 49 ms. No real phone was tested.

## The clash

The cinematic of [ASCENSION.md](../experiments/ASCENSION.md). **Step 3 of 4: the first clash is in the game.** All three Ascensions show it until step 4 adds "The beasts wake" and "The elements break loose".

### "They meet"

<http://localhost:5173/ancient-war/mockups/clash-scene.html> runs the scene of the game at any moment, with any two powers. The code is in `src/render/effects/clash`:

| File               | What it does                                                                    |
| ------------------ | ------------------------------------------------------------------------------- |
| `story.ts`         | Turns the moment into plain numbers: camera, poses, cracks, darkness. Has tests |
| `champion.ts`      | The poses, and where every part of the body is in them                          |
| `ClashChampion.ts` | Puts a champion together from prepared parts                                    |
| `spirit.ts`        | The light of an awakened champion: crown, mane, eye and breath                  |
| `powers.ts`        | What each power looks like at the reveal                                        |
| `FirstClash.ts`    | The place, the leap, the blow, the lock and the way back to the road            |
| `Gaze.ts`          | The two strips with their eyes                                                  |

`drawings/clash.ts` has the drawings, which are prepared when the game loads. The older mockup at <http://localhost:5173/ancient-war/mockups/first-clash.html> draws everything anew each frame.

| Time         | What happens                                                                          |
| ------------ | ------------------------------------------------------------------------------------- |
| 0.0 - 0.95 s | The battle goes dark. Two strips show only their empty eyes, which catch fire         |
| 0.95 - 1.3 s | They face each other in front of a red moon, look as on the road, and then **awaken** |
| 1.3 - 1.9 s  | Both leap, hang in the air for a moment, and strike                                   |
| 1.9 - 2.36 s | The blow, with the only flash. It cracks the moon, and they fall with weapons locked  |
| 2.36 - 3.0 s | They crash into the ground. The camera pulls back, and the choices rise               |
| Choosing     | They push back and forth evenly. In the last 2 seconds they shake and the cracks glow |
| Reveal       | They throw each other back, and each shows its choice. Their light flies to the road  |

- **Awakened** is a form that only the clash shows: a mane of spirit fire, a second crown of antlers made of light, and light in the cracks of their bodies. It is smooth and blue, or jagged and red.
- **The calm version** has the same length: a slow face-off that fades into the lock, without flash, shaking or leap.
- **Later clashes** can add to this: giant spirits behind them, then all four elements.
- **Cost,** measured on the owner's computer: the drawings take about 30 ms when the game loads (75 ms with the processor slowed 4 times) and 17 MB of graphics memory. The scene ran at 144 frames per second, the limit of the screen, and at 77 to 93 with the processor slowed 4 times. No real phone was measured.
- **If the scene cannot be shown,** the picture stays dark and the choices still work.
- **Parts of the arms and legs** are lit as they are in the lock, because that is what players see longest.

### The options before it

The owner chose **the Living Beast** and **the Leap** on 31 December 2026, and made the Living Beast the champion's look everywhere. The rest stays at <http://localhost:5173/ancient-war/mockups/clash.html>. It can be replayed, slowed down and stepped through, also with the arrow keys.

| Design of the champion | Idea                                                         |
| ---------------------- | ------------------------------------------------------------ |
| A: Bone Mask           | As on the road, up close. Only the eyes show under the skull |
| B: Face Beneath        | The skull is pushed up, with a painted, scowling face below  |
| C: Living Beast        | The skull is its face. Light burns inside, and the jaws roar |

| Staging of the 3 seconds  | Idea                                                          | Ends in            |
| ------------------------- | ------------------------------------------------------------- | ------------------ |
| 1: The Tear               | A crack splits the screen, they taunt, then run at each other | Weapons crossed    |
| 2: The Leap               | Two pairs of eyes, then both jump and collide in the air      | Feet in the ground |
| 3: Giants over the Valley | They rise behind the battle and ram each other like stags     | Antler to antler   |

- All designs, stagings and locks can be combined, because they share one figure and its poses in `champion.js`.
- Both tribes wear the same things. Yours has round shells, dots and smooth lines in blue, and the enemy's has spikes, triangles and zigzags in red.
- Everything follows from the time it is given, so it can start anywhere.

## The new powers

Chosen by the owner on 31 December 2026, from the options in `mockups/powers.html`. **In the game.** The owner played it and calls it a huge improvement.

- **Cards: Relics,** below the champions. Each kind has its own outline: a standing stone for a Devotion, a horned war drum for a Command, a torn hide for a wild card.
- **Commands: The beast answers.** The spirit of your champion rises over your castle with one charge for each spot left, and hurls one at every spot you tap. A bar below it shows the time left, and a banner says what to do until the first tap.
- **Units with a Devotion: Sacred ground.** Their element wakes up under their feet inside a golden ring, with one more ring for each further Devotion. The head, the level and the symbol of the infusion stay clear.
- **Your element: Altar.** The element burns, splashes, grows or whirls in a bowl of stone beside the champion's house.

Decided while porting them, please look them over:

- **Sacred Springs** now have a near shore, a stream at each end and rising signs in front of the units, so that they show under a dense army.
- **The enemy's beast** rises left of the switch for the effects, with the name of its Command and no charges. It only shows while one of their spots is on its way or has just landed, because players can't see how many the enemy has left. The owner may still change that.
- **The reveal** shows every power in its element, and wild cards in violet. True Nature has four shapes, Unbowed is a golden ring on which the element that beats it breaks, and Sky's Wrath is lightning. See `effects/clash/powers.ts`.
- **The altar** is empty until someone gathers.
- The cards for step 2 (Generous Land, Shared Blood and Beyond the Limit) are only in `mockups/powers/` so far.

The lightning of Sky's Wrath is blue-white. The Stormcaller's is orange because it is made of Fire as well, and would look like a power of Fire here.

## Other styles (an exploration)

Nothing here is decided, and none of it is in the game. [mockups/styles.html](../../mockups/styles.html) plays the same strike and spell in five styles. The owner asked for awe at ancient magic, a night setting and something like anime, for desktop first. They don't want much new art before the gameplay is more polished.

| Style                                                              | Reads when small                  | Effort                       | Fit with particles                                             |
| ------------------------------------------------------------------ | --------------------------------- | ---------------------------- | -------------------------------------------------------------- |
| A1 Moonlit: today's characters in cold moonlight                   | Good                              | Low: light and backgrounds   | Good: fire is the brightest thing                              |
| A2 Spirit World: aurora, runes, a beast of light                   | Good, but magic can hide units    | Medium: also new spells      | Very good, but the purple light hides the colour of an element |
| B1 Anime fighters: new inked warriors                              | Very good                         | High: every unit again       | Good: hard shapes more than glow                               |
| B2 Anime effects: today's characters with ink, slashes and freezes | Very good                         | Medium: outlines and effects | Good, and it has the strongest hits                            |
| C Living Carvings: black stone with glowing lines                  | Fair: units look alike when small | High: everything again       | Best: only magic shines                                        |

The scripts are in `mockups/styles`. They use the game's drawings but don't change them.

### Second round: anime

The owner likes the effects of A2 and the art of B1, and not C for now. They want to go further into anime, compare several kinds, and see women and men in costumes up to PG-13. [mockups/anime.html](../../mockups/anime.html) shows four, with the effects of A2 in the colour of each element:

| Style                                                     | Reads when small          | Effort                |
| --------------------------------------------------------- | ------------------------- | --------------------- |
| 1 Battle anime: bold ink, hard tones, sharp hair          | Very good                 | High                  |
| 2 Painted fantasy: fine lines, soft shading, flowing hair | Fair: fine lines get lost | Highest               |
| 3 Small heroes: big heads and eyes                        | Best for faces, but cute  | Medium: simple bodies |
| 4 Dark ink: black shadows, colour only in magic           | Fair: units look alike    | High                  |

All four use one skeleton and the same four warriors: a woman of Fire, a man of Earth, a woman of Air and a man of Water. A style is only a set of values and a few rules in `mockups/anime/people.js`, so mixes are easy to try.

### Third round: Blender

The owner likes styles 1 and 4 best and wants to see what Blender can do. [mockups/blender.html](../../mockups/blender.html) shows one 3D model of the Ember Dancer in five looks, two poses and all around, next to the version drawn by code. The scripts are in [art](../../art/README.md). None of it is in the game.

What the trial taught us:

- One model gives every look, pose and angle. Only materials, light and outlines change.
- Bodies, faces and cloth look far more natural than when drawn by code.
- At game size the drawn version still reads a little better, because its shapes are bigger and its lines bolder. A model for the game needs a bigger head, a bigger weapon and thicker lines.
- She has no skeleton that can be animated yet. Poses are built by the script.

**The owner likes look B, Dark ink, best,** because it stands out from the rest. Start future mockups from it: black shadows, little colour, burning edges in the colour of the element, glowing eyes.

### Fourth round: drawn by hand

The owner found a reference of a 3D model that looks like an illustration, with ink lines inside its shapes. [mockups/inked.html](../../mockups/inked.html) uses that technique for a richer Ember Dancer, in sunlight, at night and in dark ink.

- Blender only supplies colour, light, depth and which part is where. `art/inked.py` draws the ink, the shadows, the pencil strokes and the paper from that.
- The look comes just as much from the model: layered clothes, folds, stitching and many locks of hair.
- At game size these details disappear and she becomes thin. This version suits large pictures: cards, the choice of a champion, the ascension scene. Units on the road need simpler, bolder shapes in the same style.
- If it is ever animated, the wobble of the ink has to be held still or changed on purpose, or it will flicker.

### Fifth round: closer to current anime games

The owner sent three pictures of polished anime characters as the new target, and still likes dark ink. [mockups/polished.html](../../mockups/polished.html) shows the Ember Dancer that way, in full colour and in dark ink.

- The face is a simple shape with a picture painted on it, `art/face.svg`. That is how 3D anime games do it, and it gives far better eyes than modelling them.
- The hair is made of big locks that end in points, dark at the root and burning at the tips, with a broken band of shine.
- Shadows turn towards red and violet, never grey. Lines are a darker version of the colour beside them.
- Dark ink uses the same model with light from the side, so half of her is black.
- Still missing: finer clothes with real folds, better hands, and a livelier pose.
- She is still too thin at game size. Units on the road need a bigger head and weapon.

### Sixth round: Beast Cloaks, version 2

After playing with `moonlit-ink`, the owner still liked the original style best, and chose "Fine craft" from the three directions in [mockups/beast-cloaks-2.html](../../mockups/beast-cloaks-2.html). The whole game is drawn in it now, with the eight buildings of [BUILDINGS.md](../experiments/BUILDINGS.md). See [ART-SETS.md](ART-SETS.md#a-second-style-drawn-by-code), and compare both versions in [mockups/beast-cloaks-2-set.html](../../mockups/beast-cloaks-2-set.html).

It is the default for now. Still in version 1: the effects, the clash, the cards of an Ascension, symbols, totems, pennants and the signs on gatherers' backs.

**Marks and symbols for the new buildings** (`drawings/marks.ts`) are the same in every style: river stones show how far your defences reach and fangs how far the enemy's do, claws and arrows show which neighbours a building helps, and each tab of the building menu has a symbol. On the road, the beast has its own pictures in version 2, and copies are made of water in every style.

## Clarity and the Spirit Tree

Mockups for [CLARITY.md](../experiments/CLARITY.md) and [SPIRIT-TREE.md](../experiments/SPIRIT-TREE.md), all on one page: [mockups/spirit-tree.html](../../mockups/spirit-tree.html). Nothing is in the game yet.

1. **Shown to the owner:** the baskets of the offering, the ring of a gatherer, and one symbol for each power and gift.
2. **Ready to look at:** three directions for the Spirit Tree (A the Elder, B the Antlers, C the Braid), gifts that units wear, rings with several colours, and powers with their names.
3. **Ready to look at:** a village around one great tree, with small signs of life.
4. **Ready to look at:** glowing buds, planting, a bud that opens, and ripe fruit.

Chosen by the owner on 31 December 2026:

- **The baskets:** yes, try them in the game.
- **The ring of a gatherer:** A, on the ground, with the seed appearing over the head.
- **The symbols:** they look nice, but nobody could guess what they do without having played a lot. So words explain, and symbols only remind: names on cards and below the row of powers, and gifts that units wear.
- **One ring and one seed for each gatherer.** The ring has a part in the colour of each element. The rules are in [SPIRIT-TREE.md](../experiments/SPIRIT-TREE.md#one-ring-one-seed).

What the first round showed:

- **What stands behind a symbol tells its kind:** a golden ring for a Devotion, a stone with three spots for a Command, a torn hide for a wild card, and a plain coin for a gift.
- **A gift is about 15 pixels wide on a phone.** Only its colour and one bold shape survive, so the mark beside the element is larger here than today's.
- **The baskets need the place where new gatherers waited.** The gameplay session has already moved it.

What the second round showed:

- **A bough only shows how many buds are open,** never which ones, because both players see it.
- **A fully grown tree is about 170 game pixels high and 210 wide.** That is more than the great lodge needs, so the tree needs a place of its own when the plots move.
- **To draw a gift on a unit, the game needs to know where its hands are.** `bodyOf` in `fine/units.ts` already works that out. The mockup copies it.
- **The top of the screen belongs to the status bar,** so names of powers must not rise into it from the upper plots.

What the owner said about the second round, on 31 December 2026:

- **The three trees don't look right yet,** and they are too small. B, the Antlers, is the favourite so far.
- **The tree should be more central,** with the places to gather around its front and sides.
- **The village should look like a community that someone planned.** Small details and creatures should make it feel alive. They have to stay subtle, and nobody may take them for a part of the game.

What the third round suggests **(proposed)**:

- **The tree is the middle of the village,** about 270 game pixels high. Its whole crown is there from the start, asleep in violet. Each quarter wakes in the colours of its element, so the tree is always large and still shows what has grown.
- **Places move:** the tree takes the place of the great lodge, the sites stand around it, and one plot moves from below the road to above it. There are still eight plots. All of this is in `mockups/spirit/village.js`.
- **Rules for details:** at most half as high as a gatherer, or at the edge of the village. Dull colours, no light, no signs, and nothing moves near a place that can be tapped. Fire always means the element, so there is no campfire.
- **Three amounts of detail** to compare: none, some and lively. The calm version has no birds or fish, and the other creatures stay where they are.

The owner about the third round, on 31 December 2026: **the tree is "perfect for now"**, and the new layout and the details of the village are chosen too. So `greatTree.js`, `village.js` and `life.js` in `mockups/spirit` are the templates for the game. For the details, the owner chose **lively.** All of it is in the game now, except that the tree only sleeps. It can already grow: see [the handover](#for-the-gameplay-session-the-spirit-tree).

The owner likes the steps from a seed to a fruit in the fourth round, before having played them:

- **A bud** has the petals of its element. Great buds have a golden band and twice the petals. A blade stands for the army, and a hut for the village.
- **Choosing:** everything else goes dark, as for a Command. The two buds are large, at least 88 pixels apart, and have their names beside them. The corner at the lower right says what they do.
- **Planting:** the gatherer buries the seed at the roots, and its light climbs along the antler into the bud.
- **Opening:** the petals unfold in one soft glow, and the sleeping leaves around it wake.
- **Open blossoms stay small in the crown,** and only their owner sees them. The enemy sees only how much of each quarter is awake.
- **While the tree grows,** a violet ring around its roots fills, like the one around a gatherer.
- **Fruit** grows and gains its colour while it ripens. Once ripe, a ring around it empties until it is used by itself.

**In the game now:** the baskets, and gifts that units wear. [mockups/gifts.html](../../mockups/gifts.html) shows both. Moonlit Ink also has a new land, made for the village around the tree.

- **True Nature** gives units the gift of their own element too. They don't wear that one yet: the ring of its Devotion on the ground shows it.
- **If a plot, a path or anything in `villagePlan.ts` moves,** render the land of Moonlit Ink again. [art/README.md](../../art/README.md) has the two commands, which take less than a minute.

### For the gameplay session: the Spirit Tree

The tree at every height, the buds, planting and fruit are ready. Try them in [mockups/tree.html](../../mockups/tree.html), which runs the same classes as the game. **Step 1 of the experiment uses all of it** except the fruit, on `feature/spirit-tree`. Signs, totems and pennants are gone there. What buds do outside the tree, in `budShapes.ts`, are stand-ins for you to replace.

- **The height of each bough:** `LandView` calls `SpiritTree.update` with `grown`: how many buds are open on each bough, from 0 to 4, for you and for the enemy. That is all the view may say about the enemy's tree.
- **Your buds and fruit:** make a `TreeBuds` (`treeBuds.ts`), and call `createBudLights` in `PreloadScene`. In every frame, give it the state of your tree: the open buds, those on offer, how far the tree has grown, and the fruit. It sees by itself what is new, plants it, and shows when a fruit was used.
- **Use `TreeBuds.grown` for your own tree,** so that a bough wakes when the light reaches its bud, 1.4 seconds after the command.
- **Play time:** `update` takes the time since the last frame. Give it 0 while the match is paused.
- **Taps:** `tapped` and `tappedFruit` say what a tap is meant for. Those on offer are at least 88 pixels apart.
- **Places and times** are in `treePlan.ts`, without Phaser. A bud is an element, `army` or `village`, and small or great.
- **Not included:** names beside the buds, the dark background while you choose, the corner that explains them, and the gatherer who walks to the roots (`seedPlace`). The words depend on your rules. `mockups/spirit/story.js` shows how all of it can look together.

## Combat feel

[COMBAT-FEEL.md](../experiments/COMBAT-FEEL.md) has the plan. **Part 1, hits, is built, and the first half of part 2, kills.**

- `effects/blows.ts` compares two ticks and says who lost how much, how large the blow was, and whether it was the last one. Use it for everything that reacts to damage. The view doesn't name a cause, so it is worked out from the attacks, Commands and buildings of that tick.
- `effects/numberPlan.ts` has every size, time and limit of the numbers, and `effects/DamageNumbers.ts` draws them. The digits are drawn once, so changing numbers cost almost nothing.
- `healthTrail.ts` is the two-step bar, for units and castles.
- `effects/Falls.ts` chooses how each unit falls, and `effects/falls/` has one file for each way. To add one, write a function for `WAYS`, which needs an entry for every type. It gets the last picture of the unit and may do anything with it. `stoneBearer.ts` shows how to cut it into pieces, which works in every style.
- Champions and beasts have a drawn `fall` movement of 10 pictures in `drawings/fine`, which is about 15 to 20% more memory for them. `Body.falling` shows it, and returns `false` in styles that have none.
- `effects/Castles.ts` adds the damage on top of the castle's picture, from the list `WOUNDS`, so it works in every style. Places are pixels from the foot of the castle. In the end the picture is cut into pieces, like a Stone Bearer. `castleHarm.ts` has the stages and the timing of the last blow.
- `effects/cheer.ts` decides who cheers. The pictures are the `cheer` movement in `drawings/fine/units.ts`, 8 for each look, which is about 12% more memory for units. Sets of files can't bring their own yet, so they show a picture of the attack.
- **The jolt, the white flash and the number** start together in `#land` in `BattleEffects.ts`. New reactions to a hit belong there.
- **Speed:** 60 units at level 1 to 3 in a full match at phone size run at 144 frames per second, the limit, before and after this change. With the processor slowed 4 times, both reach about 34. That is far below the 116 measured earlier on the test page, so the whole match needs a closer look at some point.

## Changes to the plan

From the owner, on 31 December 2026:

- **The champion always looks like a living beast** (`beastHead` in `drawFigure.ts`). Each player's champion has a sheet of its own now, because their light and paint differ. Both together need about as much memory as the old one did, because the frame is tighter.

From the owner, on 30 December 2026:

- Players start with one gatherer and can have five at most, so each can be more distinctive.
- Shrines, Favor and War Chest are gone. `drawShrine` and the Favor icon in `drawings` are no longer used, so they can be deleted.

## Requests to the gameplay session

Open:

- The view does not show how much time and how many spots the enemy has left. The owner decides.

What to keep when you change things:

- **Players tap gatherers directly.** Up to five of them spread across a site. Keep each one visible in such a group, and keep `BODY` in `gathererTaps.ts` at the middle of the body.
- Units cover the bottom of the four upper plots. If `map.ts` changes again, about 25 more pixels between the road and those plots would solve it.
- `champion.growth` counts the Ascensions, so the champion could look bigger or fiercer each time.
- The signs at the Spirit Tree (`VillageSigns.ts`) are stand-ins. The special units, their lodges, the lodge of the Stormcaller and the Thunderhead are real art since version 0.7, in `drawings/fine/creatures` and `drawings/fine/thunderhead.ts`. [mockups/special-units.html](../../mockups/special-units.html) shows all their movements.

## Gifts in a fight

Made for version 0.8, and seen on [mockups/infusions.html](../../mockups/infusions.html). **The test:** whoever looks at the road for two seconds knows who burns, who is rooted and who has a Gust, also on a phone and in a crowd.

- **Each has a place and a colour:** fire stands on the ground in front, grey stone climbs up the body, and white wind circles it. So all three can be on one unit.
- **One to four embers stay low.** Only the fifth also burns behind the body, higher than the head.
- **Fire you wear is small and dark.** In the first draft it was a flame, and in a crowd nobody could tell who had the gift and who burned.
- **Stone keeps the shapes of the body.** A flat grey hid them, and also filled the light around a body. Beasts only get the stones beside them.
- **Gifts that aren't worn are sparks:** two for a second gift that stays, one for a borrowed one.
- **A cropped picture must not use `flipX`:** Phaser 4.3 then draws it in the wrong place. Turn it with a negative scale.
- **Cost:** about 7 MB for everything around units, and about 4 MB more when all units wear gifts. With 60 units that all burn, stand in stone or whirl, it takes 7% of a frame at a quarter of the speed.

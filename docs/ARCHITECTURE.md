# Architecture

## Overview

```
input or AI -> Command -> SimRunner -> step() -> SimState -> PlayerView -> screen or AI
```

| Path          | Role                                     | May import                           |
| ------------- | ---------------------------------------- | ------------------------------------ |
| `src/sim`     | Game rules and state                     | Only itself                          |
| `src/render`  | Phaser scenes: drawing and input         | Phaser, `src/ai`, `src/sim/index.ts` |
| `src/dev`     | Testing mode: a panel in HTML            | `src/render`, `src/sim/index.ts`     |
| `src/main.ts` | Starts the game                          | `src/render`, `src/dev`              |
| `src/ai`      | Scripted opponents                       | `src/sim/index.ts`                   |
| `balance`     | Automated matches and the balance report | `src/ai`, `src/sim/index.ts`         |
| `tune`        | Writes tuned values into the data files  | `src/sim/index.ts`                   |
| `mockups`     | Pages to compare art. Not in the build   | Anything                             |
| `tests`       | Tests, run in Node                       | Anything that does not import Phaser |

Keeping the simulation separate lets it run without a browser for balance testing, and makes replays and PvP possible later.

## Simulation

`step(state, commands)` advances the match by one tick. There are 20 ticks per second (`TICK_RATE`), whatever the frame rate.

`SimState` is plain JSON data and includes the tick number and the RNG state, so a saved match continues exactly where it left off.

The state has two clocks. `tick` counts every step and is what commands and replays refer to. `clock` is match time, which stands still during an Ascension and before the match begins: `countdown` holds the ticks until then, and only `moveGatherer` is possible meanwhile. Rules, and anything that shows or measures time, use `clock`.

Each tick runs these phases in order, treating both players the same:

1. Apply commands. Any that are not possible, such as unaffordable ones, are ignored.
2. Bring gatherers who have finished walking to their site, and plant seeds that have reached the tree. Then collect income and experience, once per second.
3. Let fruit ripen, and use what was picked or has waited long enough, for both players together. Then run buildings whose timer is up: each sends out a unit. Bring back champions.
4. Heal units, by buds, tricks and springs. Then resolve the spots of Commands that land on this tick: first all damage, then pushes, then deaths.
5. Fight: every unit picks a target, then all damage lands together, so units can kill each other.
6. March: units with nothing in range move forward.
7. Check whether the match is over. After that, `step` does nothing.
8. Start an Ascension if it is time for one.

During an Ascension, a tick only applies choices and counts down (`ascension.ts`). It has three phases: `clash`, when only the screen has something to do, `choosing`, and `reveal`. None of them ends early, so the pause doesn't tell whether the enemy has chosen. When time runs out, each player without a choice gets one from their own random sequence. After the reveal, both champions ascend.

`data/ascensions.ts` holds the powers: Devotions, Commands and wild cards. **In the code, a Command is an "order"**, because a `Command` is any action of a player. A `Power` is a small object with its kind and element, and `powerId` gives its name for tables. `startAscension` builds an offer for each player from the element their gatherers brought in most (`gathered`). What chance decides comes from `state.draw`, which has a sequence of its own and always rolls once for both players together. Chosen powers are in `champion.powers`, and `isDevoted` and `hasWildCard` check for them where they matter. To add one, extend its type and follow the compiler.

Most commands only change their own player. Orders also change the enemy, so `placeSpot` only notes where and when a spot lands (`landsAt`), and `resolveOrders` in `orders.ts` then handles both players together. It also places the spots that nobody used. The cooldown starts with the order and includes the full time for placing, so being quick gains nothing. **Any new command that affects the enemy must work this way.** Otherwise the player whose command comes first gets an advantage.

Each unit stores its distance from its own base, so the same code serves both sides. Everyone attacks the closest enemy, which is always the enemy unit furthest along the lane. Ranges are more than twice the top speed, so enemies cannot pass each other in one tick.

A champion on the lane is an ordinary entry in its player's `units`, so targeting, marching and drawing treat it like any other unit. How much it has grown, its powers and its return timer are in `champion`. `UnitType` is the five units that buildings produce, and `CombatantType` adds the champion, so the compiler rejects building one. Get stats through `unitStats`, which includes the champion's growth and the buds of the unit's owner. `combatStats` leaves out the buds. The screen uses `unitStats` for both sides, with `enemy.budsAtWork` for the buds of the enemy.

A building is named after the unit it sends out, so its type is a `UnitType`. `buildingStats` returns its cost and its timer, which is shorter while someone helps there.

**Huts** are the buildings that don't send out units of their own. This is an experiment, see [BUILDINGS.md](experiments/BUILDINGS.md). A `Building` is a `Lodge` or a `Hut`, and `isLodge` tells them apart. `data/huts.ts` holds the numbers of each hut and explains how to add or drop one. `hutRules.ts` holds what each does, `everySecond` or when its timer runs out (`act`). `runHuts` in `huts.ts` does the rest, just before the Commands land. A hut may change its owner's elements, health and timers at once. Damage to enemies goes through `hurt`, throwing them back through `push` and new units through `send`, and all of these only count after every hut of both players had its turn. A hut with `isReady` can also act earlier, when its owner taps it: the `unleash` command only marks it, and it acts in `runHuts` like the others. `stage` is what everyone can see of a hut, such as the size of an egg or the blows of a giant. `whileAwake` runs on every tick while `awakeTicks` counts down, for a giant that is awake or a storm that crosses the valley. `struck` remembers whom a storm has hit. The fire of the largest beasts is in `beasts.ts`, and those a Sky Sling threw land in `landings.ts`. A unit may enter the road anywhere (`entrance` in `spawn.ts` decides it for lodges), but never behind the enemy's front, which `frontOf` in `swoop.ts` finds. Only units that fly get past it, and `frontOf` leaves them out. `data/lines.ts` gives each unit its line, and `march` in `combat.ts` keeps the lines apart. `data/plots.ts` holds where each plot is along the road and which ones are neighbours. A test checks that `map.ts` agrees. The enemy's view only includes huts that are marked as `seen`. `done` counts what a hut has done so far, in whole numbers. Only its owner sees it, and no rule uses it. `healed` counts what strikes infused with Water gave back. A hut can have an `infusion` too, paid with the `infuse` command. `giftOf` in `hutRules.ts` turns it into a gift. Huts that send out units give it to those units as their `second`, huts that help pass it on with `lend`, and huts that strike do something of their own with it.

`data/elements.ts` lists the elements and has the helpers for amounts of them: `recipe`, `canAfford`, `add` and `subtract`. It also has the wheel, `BEATS`: each unit type has an `element` in `data/units.ts`, and `counterPercent` looks up the rest. The rules never name a single element outside `data`, so adding one is mostly a change to data and drawings.

**Prices:** `lodgePrice` is one number for all lodges, so that no element can become a cheaper start. Only the Stormcaller has a `specialCost`. `freeIncomePercent` is what comes in of every element without a gatherer.

**The ritual circle** is in `ritual.ts`, with its numbers in `data/ritual.ts`. `summon` names the creature and the first dancer, and `dance` adds another. `ritual.rite` is the one dance or glow that is under way, and `dancing` in a gatherer remembers which building they helped. A command only starts the dance. `runCircles` lets the creatures of both players arrive together, because they affect the enemy. A creature is an ordinary unit, and `isGiant` tells who counts as a giant. `leavesIn` counts down for those who only stay for a while. `arrivalPlace` says where one would arrive now, for the rules and for the screen alike. The enemy's view has the creature only once the circle glows.

**Champion forms** are in `forms.ts`, with their numbers in `data/forms.ts`. In the code, `Form` alone is the form of a Devotion, so these are a `ChampionForm`. `takeForm` buys the next step, and `champion.form` remembers which one was taken and whether it has transformed. `transforming` in the champion's unit counts down the 2 seconds. Great waves, charges, dives and burning ground affect the enemy, so `runForms` resolves them for both players together. `ticksUntilPower` counts down to the next one, and `powerAt` says where the last one happened, for the screen. `high` marks a unit that flies above everyone: `reachable` leaves it out for the front line, and it never counts as the foremost of its army. `championStats` already includes the form. On the screen, `championShape.ts` turns all this into the one shape that `unitArt.ts` draws.

Each gatherer is an individual in `economy.gatherers`, with an `id` that never changes. `at` is where it works or is going. It is `null` until `moveGatherer` sends someone to a site for the first time, which takes no time. `buyGatherer` calls a new one to a site, where they work from the next tick on. It names the site, because the screen can't know the ID of someone who doesn't live here yet. So only those from the start of a match ever wait (`waiting`). `gathererCost` gives the price in all four elements. `walking` is `null` while it works, and otherwise says where it came from and how long it still needs. That counts in match time, so walks also stop during an Ascension. The list is kept in the order in which gatherers left or arrived. Use `workersAt` and `walkersTo` to ask who is at a site or on the way there.

Experience and income are counted in hundredths, so that percentages work with whole numbers. `fractions` holds what came in beyond whole elements. `experience` has a part for each element, and all parts together are at most one full ring.

**The Spirit Tree** is an experiment, see [SPIRIT-TREE.md](experiments/SPIRIT-TREE.md). `data/tree.ts` lists the buds, with the bough, twig and size of each, and their numbers. `tree.ts` decides everything about them: `seedOf` says which seed a gatherer carries, `nextSeed` which one comes next, `openBuds` what it could open, `isClosed` whether a great bud lost to its rival, `isFinished` whether a bough is done, and `canPlant` whether the tree takes it. `greyOf` is the part of a ring that no longer counts. What grows is a `Growth`: a bud, or the Stormcaller from a storm seed. Rules ask `hasBud(player, id)` where a bud matters, so nothing else needs to know. While a gatherer walks to the tree, `planting` holds the bud and the time left, and `at` is where it will go afterwards. To add a bud, give it an entry in `BUDS`, its numbers, one place in the rules that asks for it, its words in `budInfo.ts`, and something to see in `BudView.ts` or `GreatBudView.ts`. To drop one, remove the same five things.

**Fruit:** `fruit.ts` decides when one ripens and what it does. `tree.fruit` has one entry for each, and `tree.atWork` the ticks for which each still works. `useFruit` only marks it as picked, because fruit also affects the enemy. `runFruit` then looks at both players before anything happens.

**Fortifying:** `fortifying` names the building slot, and `at` stays the site to return to. `setHelp` in `buildings.ts` is the only place that changes a building's pace. It scales the time left and rounds up, so coming and going can't save time.

**What the enemy sees of it:** `enemy.boughs` counts the open buds of each bough. `enemy.atWork`, `wallAt` and `lightning` say what their fruit and Thunder do now. `enemy.budsAtWork` names those that units on the road show anyway, which are marked with `seen` in `BUDS`. Long Arms shows on huts that are seen, and `enemy.lodges` is empty without Eagle's Eye.

**Levels:** a `Building` and a `Unit` both have a `level`, from 1 up. `data/levels.ts` holds how much stronger each level is and what it costs. From level 2 on, both also have an `infusion`: the second element. Lodges that have no great trick to learn end at level 2, see `topLevel`. `combatStats` and `unitStats` take a unit's type, level and infusion, and `levelCost` gives the price of the next level or `null`. The player chooses the infusion in the `levelUp` command to level 2, from `infusionsFor`. The enemy sees it only on units.

**Tricks:** `GIFTS` in `data/tricks.ts` says which gift each infusion brings, the same for every unit. `greatTrick` in `data/units.ts` is what a unit learns at level 3. The rules ask `hasTrick(unit, trick, rules)` where a trick matters: mostly `attack`, `reduceByToughness` and `removeDead` in `combat.ts`, with embers, Rooted, Gust and Living Wall in `tricks.ts` and healing in `healUnits`. A unit can have several gifts at once: `giftsOf` lists them, from its lodge (`infusion`), from whoever sent it out (`second`), from a card, and those lent for a short time (`lent`). Embers belong to whoever burns, in `embers`, or `baseEmbers` for a castle. Every attack is worked out for both players before any damage, fire or push applies. `removeDead` takes both players, because an explosion can set off another. To swap a trick, change its entry there, its limits in `tunables.ts` and its texts in `trickInfo.ts`.

**Unlocking:** `needs` in `data/units.ts` names what must have grown on the tree before a building can be built. `targets` is how many enemies one attack hits. `targetsOf` in `combat.ts` chooses who is hit. The effects use the same function, so lightning always strikes the right units.

Stats and match settings are in `src/sim/data`. `step` and `SimRunner` accept other rules, which the balance report and testing mode use for experiments. A replay needs the same rules as the original match.

`SimRunner` connects real time to ticks. Each frame, the scene passes in the elapsed time, and the runner executes every tick now due. It also stamps each command with the tick it applies to and logs it. **The seed, the starting rules and the command log reproduce the whole match.**

### Determinism

The same seed and commands must give the same state in every browser. Two checks protect this:

- `src/sim/tsconfig.json` leaves out browser types, so using `document` fails to compile.
- ESLint rejects outside imports, `Math.random`, clocks, timers and `Math` functions that engines may round differently.

They cannot catch everything. Array sorts with inconsistent comparators, and state kept in module variables, still need care.

Luck uses a separate random sequence for each player, so one player's hits never change the other's rolls.

### Changing rules during a match

A `tune` command changes one number of the rules for both players. It is stamped with its tick and logged like every other command, so a tuned match replays exactly. Its `player` is `null` and it is not a `Command`, so the compiler stops players and opponents from sending one.

- `data/tunables.ts` lists every number that can change, with its limits. Values are checked one at a time, so **the limits must be safe in every combination**.
- `state.tuning` holds the changes made during the match. The rules that apply now are the starting rules plus these. `SimRunner.rules` returns them.
- `step` applies all `tune` commands before any player's command.
- `adjustToRules` in `tuning.ts` fits what already exists: units keep their share of health, and running timers are cut to a shorter length. Everything else reads the rules when it needs them.
- Some values, such as base health, are only read when a match starts, and are marked `needsRestart`.

## Player views and opponents

`viewFor(state, player)` returns what one player may know: their own side, the enemy's units on the lane, both bases' health and the time. The enemy's choice at an Ascension is included only from the reveal on. After that, their champion's powers are known, and with them their element. An enemy's spot is visible from the moment they place it, but not the order itself. The screen and the scripted opponents see only this. Scouting will work by adding to the view.

An opponent is a function from a view, and the rules that apply now, to at most one command. It decides once per second. `src/ai/opponents.ts` has four strategies: rusher, economist, steady and adapter. You play against the adapter, which estimates the enemy's lodges from the units it sees, and builds against their elements. The seed picks one playstyle for the whole match: the element it starts with, the bough it grows first and the huts that suit it. `src/ai/infusing.ts` chooses what it infuses a building with: everything has a chance, but what suits the building or the playstyle has more of one. The others exist for the balance report. `src/ai/gentle.ts` is the gentle opponent for new players: it wraps the adapter, asks it less often, and holds back what it wants to buy.

All opponents choose at random at each Ascension, so the report can compare the cards. A preference makes one always choose the same kind. With a Command, they look at the road for a moment, then place a spot each second where it does most.

Views control what is drawn, not what a browser knows. In a match against the AI, the full state is still in memory. PvP will need a server that sends each player only their own view.

## Balance report

`npm run balance` plays the scripted opponents against each other. It prints how often each strategy, playstyle and kind of card wins, how matches end, how often a player recovers after being hit first, and what an early lead is worth. The CARDS section shows how often each card is on the winning side, also by element, and CARD PLANS compares always choosing the same kind. The FORTIFYING section compares helping in buildings with gathering. The WHEEL section lets every unit fight those it should beat, CALLING shows when gatherers are called and whether to do that before the first lodge, OPENINGS compares the first elements, INFUSIONS the second elements of each unit in three surroundings, LATE PLOTS shows whether special lodges keep up with basic ones at level 3, and SINGLE ELEMENTS shows whether one kind of lodge is enough. Those two start with finished villages, where nobody buys anything, from `balance/lateMatches.ts`: between whole opponents, one infusion makes too little difference to see. The parts run in separate processes at the same time. It uses fixed seeds, so the same code always prints the same report. It can only judge the strategies it has, not how people will play.

## Rendering

Scenes read the state through a read-only type and draw it. The simulation moves in 50 ms jumps, so a scene remembers the previous and current positions and blends them using `SimRunner.alpha`. This draws the game up to one tick behind the simulation.

### Pictures

All art is code in `drawings/`. The build paints it ahead into files, so players load pictures instead of waiting for their phone to draw them. **The same code draws them on the dev server,** in version 1, in art sets, and whenever a file can't be loaded. So a change to a drawing shows at once, and nobody keeps picture files up to date.

| Step               | Where             | What happens                                                                                 |
| ------------------ | ----------------- | -------------------------------------------------------------------------------------------- |
| Describe           | `unitArt.ts` etc. | A _recipe_ says which pictures a sheet has, how large they are, and how to draw them         |
| Draw, cut and pack | `bake.ts`         | Cuts each picture to what can be seen, and packs them tightly (`packing.ts`)                 |
| Paint ahead        | `paint/`          | During the build, a browser without a window draws every sheet and saves it as webp          |
| Load, show, let go | `sheets.ts`       | Gets a sheet once it is on screen, and lets go of it when memory is short (`sheetMemory.ts`) |

**A frame stays, and its picture comes and goes.** Each sheet has a texture with a frame for every picture, for the whole session. What a frame shows is nothing, a single still picture, or the whole sheet. So whoever holds a frame never has to know whether its picture is there. Frames have the full size of the drawing, although the empty edges are cut off. Use `realWidth` and `realHeight` for that size: `width` is only the part that is left.

**How sheets are asked for:**

- `bakeStill`: for the land, basic units and gatherers. Shows one still picture at once. The rest follows as soon as it is on screen.
- `bakeLater`: for what a match may need soon, such as level 2 as soon as a lodge has it, special units, huts and gifts. Until it is there, units wear the look of the level below.
- `bake`: for what must be there at once. It never leaves the memory again, so use it only for small things. If the build painted it, it still takes a moment to load, and `isWhole` tells when it is there.
- `reserve`: only creates the frames, for things that wait to be seen.

`MatchScene` and `StartScene` call `bakeWaiting` in every frame. Four times a second, it looks through everything on screen and asks for the sheets that are missing. Preparing pictures looks at the opponent's own view, but nothing about it is shown.

**The start** needs one file, `start`. It has the still pictures of everything that can be there at once, and the sheets that must not be missing. Only the terrain is another one.

**Memory:** all sheets together should stay below 150 MB on phones and 250 MB elsewhere. Above that, those that nobody saw for 8 seconds or more go, the longest unused first, and are loaded again when needed. What is on screen always stays, so it is no hard limit: in large battles the game needs more. The pixels are handed to the graphics card and the copy in normal memory is thrown away. If a phone takes the graphics card away, `renew` loads everything again.

**Cost,** measured with Beast Cloaks 2 on the owner's computer, without a window:

|                                             | Before        | Now                  |
| ------------------------------------------- | ------------- | -------------------- |
| Start screen, graphics memory               | 308 MB        | about 150 MB         |
| Start screen, copies in normal memory       | 318 MB        | 7 MB                 |
| After 5 minutes of battle, both together    | 928 MB        | at most about 300 MB |
| Longest freeze at the start, 4 times slower | 1.5 to 1.8 s  | 0.6 s                |
| Download for the start                      | 0.7 MB        | 13 MB                |
| Download after 5 minutes of battle          | 0.7 MB        | 29 MB                |
| One basic unit at level 1                   | 5.8 MB, twice | 3.7 to 5.4 MB, once  |

The price is the download, and webp at 90% quality: no difference could be seen at 4 times the size. No real phone was measured yet: [PHONE-TEST.md](PHONE-TEST.md) has the steps.

**Textures that stay compressed on the graphics card** would need about a quarter of the memory. They would also need an encoder as a new dependency and larger downloads, and fine lines would lose quality. So they wait until a real phone shows that they are needed.

**To paint another style ahead,** add it to `PAINTED_STYLES` in `styles.ts`, its name to `PaintedName` in `pictures.ts`, and to the list in `vite.config.ts`. Players only download the sheets of the style they see, but each style adds its drawings to the code of the game and about 180 MB or less to the page on GitHub, which allows 1 GB in total.

**Art can also come from picture files.** In testing mode, `src/dev/artFiles.ts` loads an art set before the game starts. `unitArt.ts`, `landArt.ts`, `GathererView.ts`, `villageSheet.ts`, `altar.ts` and `Terrain.ts` ask `fileSheet` or `landFile` first, and draw what the set doesn't have. Both are put into the same kind of sheet, so nothing else has to know the difference. Beast Cloaks 2 in `drawings/fine`, which everyone sees, goes through the same `fileSheet`, and the older drawings are version 1. See [ART-SETS.md](art/ART-SETS.md).

### What is shown

The rules only say where a unit is and when it can attack next. `unitMotion.ts` works out from two ticks whether it walks, attacks or rests. Damage lands on the tick of the attack, so the blow is timed to land then. Each type has its own length for an attack, but never longer than the `attackInterval` in the rules.

Effects work the same way. After every tick, `effects/moments.ts` compares the units with the tick before to find attacks, hits and deaths, and `effects/blows.ts` works out how much damage each unit took and from what. `effects/trickMoments.ts` then adds the units' tricks, some of which replace an ordinary attack or death. The next frame plays them at the places where the units were drawn. What lasts, such as embers and Living Walls, is read from the view in every frame.

**Gifts:** `effects/giftMarks.ts` says what the road shows around a unit: embers, stone, wind, mud, and sparks for gifts it doesn't wear. `effects/GiftView.ts` draws that, and `RoadView` calls it once for each unit it draws. `effects/infusionMoments.ts` notices what infused huts did, and `effects/InfusionView.ts` shows it, together with the totems beside buildings. Both views share the pictures of `drawings/fine/giftEffects.ts`, which are one small texture. `unitMotion.ts` takes the time between two attacks from the countdown itself, so a Gust needs no rule there. `effects/Totems.ts` draws the flags beside infused buildings, for `HutView` and for the lodges that `BudView` shows with Eagle's Eye.

Effects move on play time, so they stop with the match, and have a budget of pieces that shrinks when frames are slow. `MatchScene` creates one `FlashLimiter` for everything on screen.

Commands are the exception: `effects/Landings.ts` draws each spot from match time alone, from the moment it is placed until nothing is left of it. `effects/Beasts.ts` shows the spirit that throws them. The enemy's appears only while one of their spots is visible, because the view hides how many they have left.

The world is 1280x720 game pixels, scaled to fit the screen. The layout is landscape.

`MatchScene` runs the match and remembers which place is selected. The rest is split up:

| File                                           | Role                                                                                                                    |
| ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `map.ts`, `sizes.ts`                           | Where everything is, and how large it is shown compared with its picture                                                |
| `Terrain.ts`, `landArt.ts`                     | The land, and pictures of buildings, sites and icons                                                                    |
| `RoadView.ts`, `rows.ts`, `steps.ts`           | The battle: a row for each unit, the signs above groups, and drifting slowly to a new place                             |
| `SideLight.ts`                                 | The light on the ground under each unit, in the colour of its side                                                      |
| `FightPointer.ts`, `fightGroups.ts`            | Which group the mouse rests on or a finger holds                                                                        |
| `fightInfo.ts`                                 | What the panel at the lower right says about a group in the fight                                                       |
| `unitArt.ts`, `unitMotion.ts`                  | Pictures of the units, and which movement to show                                                                       |
| `specialMoves.ts`, `overTheFront.ts`           | Which movement a special unit shows, and the flight of a Hawk Rider                                                     |
| `artSets.ts`, `fileArt.ts`                     | Art sets and styles, which replace the usual drawings                                                                   |
| `effects/`                                     | Battle effects, their speed and flash limits, and the calm version                                                      |
| `LandView.ts`                                  | Castles, plots, gathering sites and the champion's house                                                                |
| `lodgeChanges.ts`                              | When a building reaches its next level                                                                                  |
| `ElementMark.ts`                               | The symbols of a unit's or lodge's element and infusion. Units that wear their gift only have the first                 |
| `Countdown.ts`, `VillageSigns.ts`              | The countdown before a match, and signs for gatherers who wait                                                          |
| `bake.ts`, `packing.ts`                        | Draws the pictures of a sheet, cuts them to their content and packs them                                                |
| `sheets.ts`, `sheetMemory.ts`                  | Loads sheets when they are needed, and lets go of them when memory is short                                             |
| `pictures.ts`, `styles.ts`, `allSheets.ts`     | What the build painted ahead: reading it, for which styles, and which sheets there are                                  |
| `GathererView.ts`                              | Gatherers at work and walking                                                                                           |
| `TapOrHold.ts`                                 | Tells a tap from holding a card or a power                                                                              |
| `powerMoments.ts`                              | When one of your powers does something                                                                                  |
| `powerSymbol.ts`                               | The symbol of each power, drawn in `drawings/powerSymbols.ts`                                                           |
| `InfoCorner.ts`, `gathererInfo.ts`             | The panel at the lower right, and what it says about a gatherer                                                         |
| `CircleView.ts`, `circlePlan.ts`               | Both ritual circles, the steps of the dance, and where on the road a creature will arrive                               |
| `DancerCall.ts`                                | The dark land, light, sparks and arrows that ask you to choose who dances                                               |
| `summonInfo.ts`                                | Names, colours and texts of the creatures                                                                               |
| `ChampionLodge.ts`                             | The champion's house: its filling banners, the plus, and its look after a transformation                                |
| `FormMenu.ts`, `formPlan.ts`                   | The menu of champion forms, and what it and the banners show                                                            |
| `FormView.ts`, `championShape.ts`              | Relics, transformations and the powers of each form, and which shape a champion has now                                 |
| `LearningRing.ts`                              | What a gatherer has learned, with a part for each element                                                               |
| `Baskets.ts`, `offering.ts`                    | What you have saved for the next gatherer, who comes and waves once it is enough                                        |
| `gathererMarks.ts`, `spiritTree.ts`            | Seeds and the selected gatherer, and both Spirit Trees                                                                  |
| `treePicture.ts`, `treePlan.ts`                | The layers of a Spirit Tree, where its buds are, and when each part of planting happens                                 |
| `treeBuds.ts`                                  | Buds, fruit and the storm blossom on the tree, planting, and a great bud that closes                                    |
| `TreeMenu.ts`, `treeMenuPlan.ts`, `budInfo.ts` | The picture of everything that can grow: what it looks like, its places, lines, states and texts, and all names of buds |
| `BudView.ts`, `budMoments.ts`                  | What buds do outside the tree, and how the screen notices it                                                            |
| `GreatBudView.ts`, `greatBudMoments.ts`        | The same for great buds and fruit, with stand-ins in `greatBudShapes.ts`                                                |
| `ringParts.ts`                                 | The parts of a learning ring, and which of them are grey                                                                |
| `budShapes.ts`                                 | Stand-ins for that: stones, roots and the eagle                                                                         |
| `VillageLife.ts`, `villagePlan.ts`             | Creatures and flags, and where everything stands that is only there to look at                                          |
| `villageSheet.ts`                              | Pictures that other styles borrow from Beast Cloaks 2, such as the tree                                                 |
| `gathererTaps.ts`                              | Which gatherer a tap is meant for, and whether it is meant for the baskets or whoever waves beside them                 |
| `PlacePopup.ts`, `placeOptions.ts`             | What you can do with the selected place or gatherer                                                                     |
| `BuildMenu.ts`, `buildTabs.ts`                 | The menu for building on a plot or replacing what is there, and what its tabs offer                                     |
| `chapters.ts`, `ChapterNews.ts`                | What opens when, and the lines after an Ascension that say what is new                                                  |
| `infusionInfo.ts`, `infusionNumbers.ts`        | What an infusion does in each building: who gets it, its short line, and its details in numbers                         |
| `HutView.ts`, `hutArt.ts`, `hutInfo.ts`        | Huts: their reach and effects, stand-in pictures, and texts                                                             |
| `hutWork.ts`, `RisingText.ts`                  | What a building has done so far, and short texts that rise on the land                                                  |
| `effects/Falls.ts`, `effects/cheer.ts`         | How each unit falls, with one file for each way in `effects/falls`, and who cheers after a won fight                    |
| `effects/Castles.ts`, `effects/castleHarm.ts`  | What happens to the castles, and how the picture follows one that falls                                                 |
| `healthTrail.ts`                               | Health bars that drop at once and drain in a second step                                                                |
| `effects/numberPlan.ts`, `DamageNumbers.ts`    | The numbers of the damage you deal: how they add up, land and make room for each other                                  |
| `screenShake.ts`                               | How strong all shaking of the screen is                                                                                 |
| `StormView.ts`                                 | The storm of a Thunderhead, which crosses the valley                                                                    |
| `payoffs.ts`, `PayoffView.ts`                  | Big moments: noticing them, and the shaking, the short stop of the picture, the large name and stand-ins                |
| `ReadyMarks.ts`                                | The glow and the word at a building that you can tap now                                                                |
| `HutPictures.ts`, `hutMoves.ts`                | Huts in styles that have pictures of them, and how they move                                                            |
| `popupPosition.ts`                             | Puts the pop-up where it hides the least of the fighting                                                                |
| `StatusBar.ts`                                 | Elements, the front line and the clock                                                                                  |
| `PowerRow.ts`, `AscensionChoice.ts`            | The row with your powers, and choosing cards during an Ascension                                                        |
| `SpotPlacer.ts`, `spotAim.ts`                  | Aiming the spots of a Command at the road                                                                               |
| `LandMarks.ts`, `reachLayout.ts`               | How far defences reach, and which plots are neighbours                                                                  |
| `sacredGround.ts`, `altar.ts`                  | What a Devotion and your element look like on the land                                                                  |
| `ascensionTiming.ts`                           | How far an Ascension is, for its scene and its choices                                                                  |
| `powerInfo.ts`                                 | Names and texts of all powers                                                                                           |

The simulation only knows distances along a straight lane. **`map.ts` is the only place that turns a distance into a point on the screen**, so the road can change shape without touching the rules.

The full-screen scene of an Ascension is `effects/AscensionCinematic.ts`. `ascensionTiming.ts` turns the ticks left and `SimRunner.alpha` into its progress, so the scene has no clock of its own. What it shows is in `effects/clash`: `story.ts` turns that progress into poses and camera, and everything else only draws them. A style can bring its own parts as `clash` in its `DrawnStyle` (`ClashDrawings` in `drawings/clash.ts`). If these are painted (`isPainted`), `PaintedSpirit.ts` and `paintedPowers.ts` turn and stretch pictures for fire, eyes, capes and powers. Otherwise `FlatSpirit.ts` and `powers.ts` draw flat shapes every frame. If the drawings are missing or fail, the picture stays dark and the choices still work.

The cards are drawn by `drawings/relics.ts` into one canvas each, again and again while they move, at most one card per frame. They hold still in the calm version, and on devices that need too long to draw them.

The views get the current rules together with the `PlayerView`, because testing mode can change them.

**The start screen** is a scene of its own, `start/StartScene.ts`. Behind its buttons, two scripted opponents play a match with their own `SimRunner`, drawn by `LandView` and `RoadView`. It begins after 75 seconds of match time and never stops for an Ascension. `settings.ts` remembers the choices in the browser. `MatchScene` only learns two things from it: whether the opponent is gentle, and whether to show hints.

**Hints** are decided by `hints/hintPlan.ts`. Each one is an entry with its moment, its words, its light, and how often you have done what it asks for, which ends it. Their order in the file is their importance. `hints/HintView.ts` only draws them.

**Pausing** only stops `MatchScene` from running ticks, so the rules and replays know nothing about it. `MatchScene.pauseAllowed` turns it off, which matches between people will need: set it to `false` before the match starts. Testing mode has its own pause, `paused`, which still lets taps through.

## Sound

Every sound is computed by code, in `src/render/sound`. Nothing is downloaded, and Phaser's own sound is off.

| File             | Role                                                                                                       |
| ---------------- | ---------------------------------------------------------------------------------------------------------- |
| `clip.ts`        | The instruments: struck skin, wood, bone and stone, noise, drops, horns and throats. Measures loudness too |
| `sounds.ts`      | The recipe of every sound, its size, and when it plays                                                     |
| `soundPlan.ts`   | Decides after each tick which sounds play, from the same moments as the effects                            |
| `mixer.ts`       | Keeps them few: what gives way, and what is too soon after the same sound                                  |
| `drumPlan.ts`    | How tense a fight is, and what the drums do on each beat                                                   |
| `SoundEngine.ts` | The only file that talks to the browser. One for the whole game                                            |
| `MatchSounds.ts` | Connects one match with all of them                                                                        |
| `giftCues.ts`    | The part of it about gifts: someone ablaze, a Gust, and stone that closes or breaks off                    |
| `worker.ts`      | Computes all sounds beside the game when it starts, so that no frame waits for them                        |

All but the last three run without a browser, so tests measure every sound: it must be as loud as its size says, and never be cut off. `mockups/sounds.html` has a button for each. It needs the dev server.

**To add a sound,** write its recipe into `sounds.ts`. Tests, the worker and the page pick it up. Then say in `soundPlan.ts` when it plays. If a recording should replace a recipe one day, `SoundEngine` is the place to load it.

Browsers only allow sound after a tap. `SoundEngine` tries again on every tap until it works, and drops what should have played before.

## Testing mode

`main.ts` loads `src/dev` in local development, and on the live site only with `?dev` in the address. It is a separate file, so other players never download the panel. Testing mode skips the start screen and plays the usual opponent without hints. Add `start` to the address, such as `?dev&start`, to begin there, or use the button in the panel.

The panel builds one row for each entry in `TUNABLES`. It never touches the state: it calls a few public methods of `MatchScene`, which sends `tune` commands, pauses, runs single ticks or changes the speed. Speed changes how many ticks run in a frame, never their length. Changed values are saved in the browser and become the starting rules of the next match.

**The sandbox** is an ordinary rule, `sandbox`, so its matches replay like any other. The choice of opponent only changes how the script plays.

`npm run tune -- file.json` checks an exported file and writes its values into `src/sim/data`. It finds the numbers with the TypeScript compiler, so comments and layout stay. Then it loads the result, compares every value, and puts the old files back if anything is wrong.

## Tradeoffs

| Choice                                        | Benefit                                          | Cost                                                                                             |
| --------------------------------------------- | ------------------------------------------------ | ------------------------------------------------------------------------------------------------ |
| 20 ticks per second                           | Cheap to simulate in bulk                        | Rendering must interpolate                                                                       |
| `step` changes the state in place             | Fast, little garbage                             | Callers must copy anything they want to keep                                                     |
| At most 250 ms simulated per frame            | No freeze or sudden jump after a pause           | Hidden tabs pause the match, and very slow devices run it slowly. PvP will need another approach |
| Phaser's frame `delta` as the clock           | Smooth, already available                        | Phaser smooths and caps it, so match time can drift slightly from real time                      |
| Phaser's `AUTO` renderer                      | Still runs without WebGL                         | Phaser 4 deprecates Canvas, so avoid WebGL-only features or guard them                           |
| The balance script uses Vite's `runnerImport` | Runs TypeScript in Node with no extra dependency | Vite marks it experimental, so an upgrade could break the script                                 |
| Drawing has no automated tests                | No fake DOM or browser in CI                     | Check visual changes by running the game. Files without Phaser, such as `map.ts`, are tested     |
| The build paints with an installed browser    | No new dependency, and exactly the same drawings | The build needs Chrome or Edge, and takes about half a minute longer                             |
| TypeScript 6.0, not 7                         | Type-aware linting works                         | Slower compiler until `typescript-eslint` supports 7. `tune` also uses the compiler's 6.0 API    |
| Tuned values stay in TypeScript, not JSON     | Comments and type checks stay                    | An export needs `npm run tune`                                                                   |
| A changed health keeps each unit's share      | A change never kills, and bars don't jump        | Rounding down can cost a unit 1 health per change                                                |

## Build and deployment

`.github/workflows/ci.yml` runs formatting, lint, tests and the build on every pull request and on every push to `main`. If they pass on `main`, the same build is deployed to GitHub Pages at <https://badfrienderic.github.io/ancient-war/>.

**The build needs Chrome or Edge,** which the plugin in `paint/plugin.mjs` starts without a window to paint the pictures. It finds them in the usual places, also on GitHub, and `CHROME_PATH` names another one. This avoids a new dependency that draws differently or downloads a browser of its own. Painting takes about half a minute for a style. The result stays in `node_modules/.cache/ancient-war-pictures` until code changes that the drawings use. Files are named after their content, so browsers can keep them.

The path `/ancient-war/` is set as `base` in `vite.config.ts` and must match the repository name.

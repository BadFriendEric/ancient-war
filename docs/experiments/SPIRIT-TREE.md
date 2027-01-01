# Experiment: the Spirit Tree

A skill tree that is a real tree. It grows in your village all match long, from what your gatherers learn. **Step 1 is built and kept:** the tree, the single ring, seeds and the eight small buds, which replace evolving. The owner played it and calls it a huge success. [DESIGN.md](../DESIGN.md#the-spirit-tree) describes the rules as they are now, and this document explains the reasons. **Step 2 is built, and the owner hasn't played it yet:** great buds, fruit and the storm seed, as part of [version 0.7](../SPRINT-0.7.md). See [what was chosen](#choices-made-in-step-2).

Items marked **(proposed)** are suggestions that haven't been agreed. All numbers are first guesses.

## Why

- The owner likes skill trees and wants to try one. They can also confuse and overwhelm, so this one has to be easier than usual.
- Evolving gatherers is unclear, and its rewards feel dull or too small.
- All plots are full after about half the match. Then there is little left to decide.
- Upgrades and buildings should support **playstyles**, so that choices feel meaningful.
- A playtester enjoyed the Commands most, and would like more powers to use.

## What is agreed

- The next experiment is a living tree that gatherers bring seeds to. You choose between a few buds, and never have to read a large chart.
- **It replaces evolving.** The game already has lodge levels, infusions, helpers in buildings and Ascension cards, so a tree on top would be too much.
- Upgrades are designed around playstyles.
- **Each gatherer has one ring of experience and one seed,** instead of separate experience for each element. See [One ring, one seed](#one-ring-one-seed).

Everything below is **(proposed)**.

## Playstyles

One for each element, with its own way to win and its own weakness.

| Playstyle        | Element | You win by                              | Weak when                    |
| ---------------- | ------- | --------------------------------------- | ---------------------------- |
| **The Swarm**    | Fire    | Numbers, and never letting up           | Attacks hit many at once     |
| **The Mountain** | Earth   | Holding the line, then a slow advance   | The enemy has time to grow   |
| **The Tide**     | Water   | Outlasting: healing and returning units | Damage comes in bursts       |
| **The Storm**    | Air     | Speed, surprise and well-timed powers   | The fight is long and steady |

- **Nobody has to choose one.** You grow into it through what you gather, and mixing two should feel clever.
- **A test for every new idea:** which playstyle does this help? If the answer is "all of them" or "none", it is probably dull.
- A fifth, **the Beastmaster,** with few but giant fighters, is an idea for later.

## How it works

1. **A gatherer learns.** Whatever it gathers fills its ring. With 100 experience the ring is full, and it carries a **seed.** It keeps working until you call it.
2. **You choose a bud.** Select the gatherer and tap the tree. One or two buds of the seed's element glow. Tap one.
3. **The gatherer plants the seed.** It walks to the tree for 2 seconds, the bud opens and works at once, and the gatherer goes back to work.
4. **It starts learning again.** Planting empties the ring, and with it goes the faster gathering. So it can bring another seed later.
5. **The tree grows for 45 seconds** before it takes the next seed.

Good to know:

- The 45 seconds are the same however many gatherers you have. This keeps one more gatherer from also meaning far more upgrades.
- The tree is taken as soon as you choose, so two gatherers can't walk there for nothing. A walk to the tree can't be cancelled.
- Upgrades help the whole village, also units already on the road.
- New gatherers are still called with an offering, now at the tree.
- **Any gatherer can help in a building.** Until now, only evolved ones could.

### One ring, one seed

Agreed on 31 December 2026. Until now, a gatherer learned each element separately. With five gatherers, that made up to 20 numbers to follow, and the ring seemed to empty whenever someone moved.

- **Each second of work adds 1 experience,** up to 100 in all. Each part of the ring has the colour of the element it came from. Moving never loses anything.
- **The seed has the element with the largest part.** 60 Fire and 40 Water make a Fire seed. If two are equal, the one gathered last counts.
- **Gathering gets faster with the whole ring,** whichever element the gatherer works on: 10% from 50 experience, 20% from 100.
- **A full ring no longer changes.** Its seed stays the same, wherever the gatherer works, until it is planted.

Details **(proposed)**:

- **If the seed has nowhere to go,** because all buds of its element are open, the next largest part counts. If no part has a bud left, the gatherer can change its seed: work on an element that still has buds replaces the old parts, 1 for 1.
- A full ring keeps the 20% for as long as you don't plant. If waiting turns out to be the better choice, take that bonus away.
- The enemy sees neither the ring nor the seed.
- **The ring shows at the feet of a gatherer everywhere,** also on the way, to show that nothing gets lost.

### The shape

- **Four boughs,** one for each element. Each has two twigs: **army** and **village**.
- **Each twig has a small bud and then a great one.** So a seed never offers more than two buds.
- That makes 16 buds. In a match of 10 minutes, one gatherer could plant about 5 seeds, and a large village at most about 11. Nobody gets everything.
- **One great bud for each bough.** When one opens, the other closes for the rest of the match. Agreed on 1 January 2027, because most trees ended up alike. So a tree has at most 12 buds and the storm seed. [SPRINT-0.7.md](../SPRINT-0.7.md#a-the-tree-part-2) has the details.
- **You see only what you can take now.** Tapping the tree without a gatherer shows all of it, with what each bud does.

### What the enemy sees

- They see **which boughs have grown, and how far,** but not which buds you chose.
- A tall bough of Fire warns of a Swarm. This replaces the pennants.
- **What a bud does on the road, both players see,** such as the flames of Frenzy. Agreed on 31 December 2026. Flowing Wisdom and Eagle's Eye stay hidden.

## The buds

**Every bud must change something you can see.** No plain "10% more". If nobody notices a bud, change it or drop it.

### Fire: the Swarm

| Bud               | Twig           | Effect                                                                                        |
| ----------------- | -------------- | --------------------------------------------------------------------------------------------- |
| **Frenzy**        | Army, small    | Your units do 4% more damage for each other unit of yours nearby, up to 40%. They glow hotter |
| **Bloodlust**     | Army, great    | Each enemy that falls brings the next unit of all your lodges 0.5 seconds closer              |
| **Spoils**        | Village, small | Each enemy that falls brings you 4 Fire, which flies home                                     |
| **Burning Drums** | Village, great | **Fruit:** all your lodges work twice as fast for 10 seconds                                  |

### Earth: the Mountain

| Bud                   | Twig           | Effect                                                                                                   |
| --------------------- | -------------- | -------------------------------------------------------------------------------------------------------- |
| **Thick Hides**       | Army, small    | Your units have 20% more health, and are visibly broader                                                 |
| **Walking Mountain**  | Army, great    | Every fifth unit your lodges send out is a giant, with three times the health                            |
| **Long Arms**         | Village, small | Your defences reach 50% further                                                                          |
| **Wall of Ancestors** | Village, great | **Fruit:** a wall of stone rises in front of your foremost unit for 8 seconds. No enemy walks through it |

### Water: the Tide

| Bud                    | Twig           | Effect                                                                                       |
| ---------------------- | -------------- | -------------------------------------------------------------------------------------------- |
| **Calm Blood**         | Army, small    | Your units heal 5% of their full health each second while they don't fight                   |
| **Return of the Tide** | Army, great    | Every third unit of yours that falls rises again on the spot, as water, with half its health |
| **Flowing Wisdom**     | Village, small | Your gatherers learn 50% faster                                                              |
| **High Tide**          | Village, great | **Fruit:** for 5 seconds, your units can't fall. They stay at 1 health instead               |

### Air: the Storm

| Bud             | Twig           | Effect                                                                                                               |
| --------------- | -------------- | -------------------------------------------------------------------------------------------------------------------- |
| **Tailwind**    | Army, small    | Your units run twice as fast until their first fight                                                                 |
| **Thunder**     | Army, great    | Every tenth hit of your army calls lightning on the three closest enemies                                            |
| **Eagle's Eye** | Village, small | You see all the enemy's buildings                                                                                    |
| **Echo**        | Village, great | Your Commands place one more spot, and are ready after 40 seconds instead of 60. Without a Command, it isn't offered |

### Seeds of two elements

- A full ring with at least 40 Fire and 40 Air is a **storm seed.** You see it coming in the colours of the ring. It unlocks the **Stormcaller** at once, without another choice.
- It costs one ring, like any other seed. Before, it would have cost two. If the Stormcaller then comes too early, let this seed take longer to grow.
- Once the Stormcaller is unlocked, such a ring is an ordinary seed of its largest part.
- It grows between the two boughs, and counts as one seed.
- Later, each pair of neighbouring elements could have its own, starting with Earth and Water.
- The other upgrade for Fire and Air goes, as do all eight of today's simple ones.

### Details

First answers, so that nobody has to guess. Change them if another one is more fun.

- "Your units" never includes champions, beasts or copies, and neither does any count, such as every fifth unit.
- "Nearby" is 5% of the road in both directions, as for the great tricks.
- Giants keep their element, level and infusion. They have the usual damage.
- A unit that has risen again doesn't rise twice, and doesn't count as fallen for Return of the Tide.
- The wall stops units, champions and beasts, but not throws, Commands or units that already stand behind it. It can't be attacked.
- Lightning does as much damage as the hit that called it, and doesn't count as a hit.
- If every bud of the tree is open, a full ring has nowhere to go. The panel says so.

## Fruit: powers you use yourself

- A bud marked **Fruit** grows one on the tree. It ripens for **60 seconds**, and then one tap uses it.
- **Left alone for 30 seconds, it is used by itself.** So you choose the moment, but never lose it by being slow.
- It waits while it would do nothing, such as a wall without any unit on the road.
- There are three, so fruit never needs fast hands. Both players see the effect as it happens.

This is also the rule for other active things in future: **the game does it for you, and a tap only chooses a better moment.**

## Two examples

- **The Swarm:** two gatherers on Fire. Frenzy at about 1:45, Spoils at about 2:30. The Fire from fallen enemies pays for more Ember Dancers, and Bloodlust makes them come faster the better it goes. A Sleeping Giant, which hits everyone nearby, hurts it badly.
- **A mix, the Patient Storm:** Calm Blood and Return of the Tide keep the line alive, while an Air gatherer works towards Thunder. It is weak early, and a Swarm should be able to punish that.

## Build it in steps

1. **The tree, the single ring, seeds and the eight small buds.** Evolving goes. Then the owner plays it.
2. **The great buds, fruit and the storm seed.** Then the owner plays it.
3. **Real art,** if the tree stays.

The Stormcaller couldn't be unlocked during step 1, except in testing mode.

## Questions while playing

1. Did you plan a path, or take whatever came?
2. Could you say which playstyle you had, and did it feel different from the last match?
3. Was it easier to understand than evolving?
4. Which bud were you looking forward to, and which one didn't you notice?
5. Were there enough decisions after 5:30, or too many?
6. Did you use the fruit yourself, or forget about it?

After playing, note a verdict for each bud: keep, change or drop.

## Known risks

- **Too much at once.** Lodges, cards and the tree all ask for decisions. If it is too much, offer fewer buds before removing something else.
- **Whoever is ahead gets further ahead.** Bloodlust and Spoils reward winning fights. That is the Swarm's character, but watch it.
- **Long matches.** The wall, High Tide and healing all slow the fight down.
- **One best path.** Balance comes later, but a path that always wins also hides the others.
- **A waiting seed is easy to miss.** It has to be as clear as a full offering.

## Notes for building it

- Today's upgrades are in `src/sim/data/upgrades.ts`, with their rules in `src/sim/upgrades.ts` (`bonus`, `offeredUpgrades`, `lodgeGuest`). The `evolve` command is in `src/sim/economy.ts`.
- Experience is counted in hundredths. Read it with `experienceIn`. Keep the part of each element in `experience`, and limit their sum to `learnedAt`. `learned` and `evolved` go.
- One function in `src/sim` should say which seed a gatherer carries, so that the rules, the panel and the picture always agree. For equal parts, it needs to know which element was gathered last.
- The 40 for a storm seed is a new number. Its limit must stay at or below half of a ring, or nobody can reach it.
- The round of clarity already draws a ring (`LearningRing.ts`) and a panel (`gathererInfo.ts`, `InfoCorner.ts`), both for one element at a time. Give the ring a part for each element, always in the same order, and the panel one bar with the same parts. Add what comes next in words, such as "Fire seed in 20 seconds".
- `evolutions.ts`, `greatLodge.ts` and `CastlePennants.ts` in `src/render` change or go.
- Adding or dropping a bud must be cheap: one entry in `src/sim/data`, and one small piece of rules.
- Fruit, lightning and the wall can affect the enemy. Resolve them for both players together, as `resolveOrders` does. The mirror test holds.
- Growing and ripening stop during an Ascension and a pause, so use `state.clock`.
- Eagle's Eye is the first time a player may see the enemy's buildings. Add them to `PlayerView` only for whoever has it.
- Put every new number in `src/sim/data` and in testing mode. In the sandbox, rings fill in 5 seconds, so that the site decides the seed, the tree needs no time, and fruit is ripe after 5 seconds.
- The scripted opponents should follow one playstyle for a whole match, so that you meet each of them as an enemy.
- The balance report only has to run. Its numbers are for later.
- Simple stand-ins are enough: a trunk, four boughs in their colours, and buds with symbols.

## Art, if it stays

- A tree that looks alive and ancient, and is clearly yours or the enemy's.
- Four boughs that are easy to tell apart: burning, mossy stone, dripping, and bending in the wind. Each needs to look right at every height, beside any other.
- Glowing buds, one that opens, ripening fruit, and the moment of using it.
- The seed a gatherer carries, and the planting.

## Plan for building it

For step 1. The tree waits until the better payoffs in [BUILDINGS.md](BUILDINGS.md#second-round) are done. Everything here is **(proposed)**.

### Rules

- **Buds are data.** `src/sim/data/tree.ts` replaces `upgrades.ts`: an entry for each bud (element, army or village, small or great) and all numbers. `src/sim/tree.ts` has `hasBud`, `openBuds`, `seedOf` and `nextSeed`. To drop a bud, remove its entry, its one small rule and its words for the screen.
- **State:** each player gets `tree: { grown, ticksUntilReady }` in place of `upgrades` and `evolutions`. A gatherer keeps `experience` for each element, the element it learned last, and the bud it is planting. `learned`, `evolving` and `evolved` go.
- **The `plant` command** replaces `evolve`. It needs a full ring, a bud of its seed's element and a tree that is ready, and only one gatherer plants at a time. The ring empties when the gatherer arrives.
- **Any gatherer can help in a building,** also one that was never sent to a site. Selling the building must free it.
- **Thick Hides** belongs in `unitStats`, and a unit keeps its share of health when the bud opens. **Frenzy** belongs in the attack, because it depends on who is nearby.
- **Tailwind needs a top speed.** Two units that run towards each other must stay below the shortest range, or they pass each other. A test should check that.
- **Spoils** count the fallen of both players before anyone is removed, so that the mirror test holds.
- **The enemy's view** gets only the number of open buds on each bough. With Eagle's Eye, it also gets lodges and all other buildings.

### Screen

- **Choosing a bud:** tap a gatherer with a seed, then the tree. The land goes dark, and only the one or two buds glow, with their names beside them. The corner says what they do. Tap one, or anywhere else to go back.
- **The tree without a gatherer:** tapping it shows all buds in four columns, one for each element, each with what it does and whether it is open. Those that a waiting seed could open are gold, and lead straight to the choice.
- **The ring** and the bar in the corner have a part for each element, always in the same order.

### Order

1. The rules with their tests, and a mirror test with all eight buds open.
2. The opponents, each with one playstyle for a whole match, and the balance report.
3. The tree, the ring, the panel and the cards, as stand-ins in new files.
4. One effect on the land for each bud.

## What step 1 does

| Bud                | What you see                                                                                           |
| ------------------ | ------------------------------------------------------------------------------------------------------ |
| **Frenzy**         | Your units burn, higher the more of them are together, with a number above the crowd                   |
| **Spoils**         | A burning ember flies from everyone who falls to your Fire site, and to the enemy's castle for theirs  |
| **Calm Blood**     | Water turns around the feet of the hurt while they rest, with drops and a number each second           |
| **Flowing Wisdom** | Streams run from the roots of the tree to everyone who learns                                          |
| **Thick Hides**    | Your units are broader, and mossy stones circle around them. They splinter when hit                    |
| **Long Arms**      | Roots with hands grow out of your defences, along the road, as far as they reach now                   |
| **Tailwind**       | The wind throws your units out of the castle and drags behind them until their first fight             |
| **Eagle's Eye**    | An eagle flies from your tree to their castle and circles there. All their buildings stand at the road |

Choices made while building it, all easy to change:

- Spoils pay for everyone who falls, also champions, beasts and copies, and whatever killed them.
- Nobody runs faster than a fixed top speed with Tailwind, or enemies could pass each other.
- While someone plants or the tree grows, seeds wait. The corner says how long.
- The opponent starts with the element of its playstyle, and grows that bough first. Testing mode can choose which one you meet.
- Whoever helps in a building doesn't learn there.
- All pictures of what buds do are simple stand-ins. The buds, the planting and the tree are real art.

## After the first playtest

From the owner, on 31 December 2026:

- **Managing everything from the tree works well.** Tapping it, seeing a gold bud and sending the gatherer from there is the way to go for such choices.
- **The rings were hidden** behind sites and buildings. Done: they are in front of everything in the village.
- **The time until the next seed was unclear.** Done: the tree goes dark, light rises through it like the baskets fill, and its crown shows the seconds.
- **A seed can feel wrong.** A gatherer had worked on Fire for a long time, moved to Air and had an Air seed almost at once. Both Fire buds were open, so one second of Air was the largest part that still had a bud.

**For the last one (proposed):** a seed always takes a full ring of work that counts. Once all buds of an element are open, its parts on every ring turn grey, and work on that element adds nothing more. Other work replaces the grey first, and the seed only appears when no grey is left. The faster gathering stays. This is part of [version 0.7](../SPRINT-0.7.md#a-the-tree-part-2).

## Choices made in step 2

Built on 1 January 2027 without a playtest in between. All of it is easy to change.

**Numbers that differ from the plan above,** because today's units are fewer and tougher:

|                        | Planned                           | Built               |
| ---------------------- | --------------------------------- | ------------------- |
| Bloodlust              | 0.5 seconds for each fallen enemy | 2 seconds           |
| Burning Drums          | Twice as fast                     | Three times as fast |
| High Tide and the wall | 5 seconds                         | 8 seconds           |

**Rules that the plan left open:**

- **The wall also hits** whoever it throws back, for 60% of the health they have left. Without that, it did not help: enemies only gathered behind it. In matches between equal players, the one with the wall won 41% without the hit, and between 47 and 59% with different sizes of it.
- **A fruit waits until it does something.** Otherwise the tree would waste it while nobody fights.
- **Closing happens as soon as the seed is on its way,** not when the bud opens.
- **Grey work doesn't count for a storm seed either.** So the Stormcaller is a choice to make before the Fire and Air boughs are finished.
- **A storm seed is planted with one tap on the tree,** because there is nothing to choose.
- **Echo is hidden without a Command,** because it would do nothing.
- **Return of the Tide creates a new unit.** So the fall counts for the enemy's Spoils and Bloodlust.
- **The enemy only learns of a great bud by what it does.** Their tree shows one more bud on that bough, as before.

**Worth watching:**

- **Earth is still the weakest bough,** and Air is ahead.
- **Opponents rarely open Echo,** because few of them choose a Command.
- All pictures of what great buds and fruit do are simple stand-ins, in `greatBudShapes.ts`. The buds and fruit themselves are real art.

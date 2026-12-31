# Ancient War v2: elements and tribes

This is the plan for the next big version. [DESIGN.md](DESIGN.md) describes the game as it is today, and each part moves there once it is built.

Items marked **(proposed)** are suggestions that haven't been agreed. Accept, change or delete them. All numbers are first guesses for the balance report to correct.

## Pitch

Two tribes fight over one valley, drawing power from fire, water, earth and air. You choose which elements to gather and how to combine them. Common mixes raise a dependable army. Strange ones, planned early and protected, unlock rare powers that can turn the battle.

## Progress

**Built:** four elements, recipes for today's units, gatherers that walk between sites, eight war plots, and the zoomed-out screen with separate war and gathering grounds. [DESIGN.md](DESIGN.md) now describes these.

**Still planned:**

| Today                                    | v2                                                         |
| ---------------------------------------- | ---------------------------------------------------------- |
| Medieval castles and soldiers            | Elemental tribes in a fantasy world                        |
| Four basic elements                      | Rare elements to unlock as well                            |
| Gathering sites with a few still figures | Animated gatherers                                         |
| Buildings only produce units or Favor    | Some buildings affect the fighting on the road beside them |

**What stays:** one road, units that march and fight alone, few and unhurried decisions, a champion for each player, two shared ability choices, and hidden enemy plans.

## Elements

The four basic elements and their recipes are in [DESIGN.md](DESIGN.md#economy). Each one is an ingredient of exactly two units, so none is useless and no single element is enough.

**All recipes are visible from the start. (proposed)** This includes rare ones. Winning should come from planning, not from having looked up a secret.

### Rare elements

Rare elements are fusions of two basic ones. To get one, you open its site and send gatherers there.

| Rare element | Fusion of       | Suggested character          |
| ------------ | --------------- | ---------------------------- |
| Lightning    | Fire and Air    | Sudden damage to many units  |
| Growth       | Earth and Water | Healing, and units that last |
| Magma        | Fire and Earth  | Slow, crushing force         |
| Ice          | Water and Air   | Slowing the enemy            |
| Steam        | Fire and Water  | Hiding and confusion         |
| Sand         | Earth and Air   | Speed and wearing down       |

Start with **Lightning and Growth**. Together they use all four basic elements, and they reward opposite plans. **(proposed)**

How it works **(proposed)**:

1. Opening a site costs 150 of each of its two elements.
2. Gatherers there work at half speed, and gather nothing else meanwhile.
3. The enemy sees that you opened a site, and which one. They can then attack early or prepare a counter.
4. At first, each player can open one site per match.

This makes a rare element a commitment: you are weaker now, for something strong later. Without step 3, the enemy could lose to something they had no chance to answer.

### First rare units and upgrades **(proposed)**

| Name        | Kind    | Recipe                  | What it does                                              |
| ----------- | ------- | ----------------------- | --------------------------------------------------------- |
| Stormcaller | Unit    | 100 Lightning, 100 Air  | Slow attacks that jump between several enemies            |
| Grove Giant | Unit    | 100 Growth, 150 Earth   | Very tough, and heals the units around it                 |
| Storm Heart | Upgrade | 75 Lightning, 100 Water | Your ranged units attack faster for the rest of the match |

Storm Heart needs Water, which a Lightning plan otherwise neglects. Awkward recipes like this are where unusual strategies come from.

### Example strategies

These show the variety to aim for. If only one is ever worth playing, the system has failed.

- **Wildfire:** almost all Fire and some Earth. Many cheap melee units, and a win before rare powers arrive.
- **Stone and spring:** Earth and Water. Hold with armored units, then open Growth for a Grove Giant.
- **Storm chaser:** Air and Fire. Survive with ranged units and rush to Lightning.
- **Four winds:** an even spread. Never the strongest, but can counter anything.

### Favor

Favor stays separate and still pays only for the champion, because its purpose hasn't changed: powering up the champion competes with building an army. Shrines and the trickle stay. It could be renamed **Spirit** to fit the theme. **(proposed)**

## Screen

The zoomed-out screen is built. Still to come is a sealed site for a rare element, in the gathering grounds.

- **Zooming out has a limit.** On a phone the game is about half size, so text stays at 24 game pixels or more and tap areas at 88 or more. Pictures can shrink, but their tap areas can't.
- **The view stays fixed. (proposed)** If this gets too crowded, the next option is a land wider than the screen that you drag. That brings back the problem of missing the battle while looking elsewhere.

### Gatherers at work

- Small characters walk to a site, gather, and carry a glowing piece of the element back to the village.
- You can tell how much is invested in each element by looking at how busy its site is.
- Each element has its own motion: scooping embers, drawing water, lifting stones, catching wind in cloth.
- The animation is only for show. Income stays steady. Only a move to another site takes time, always 5 seconds.
- They can't be attacked for now.

### Buildings that affect combat

Besides unit buildings, war plots can hold structures that affect the stretch of road beside them. This finally makes the choice of plot matter. **(proposed)**

| Name          | Recipe             | Effect on the road beside it         |
| ------------- | ------------------ | ------------------------------------ |
| Ember Brazier | 75 Fire, 50 Air    | Your units hit harder                |
| Healing Pool  | 75 Water, 50 Earth | Your units slowly heal               |
| Stone Ward    | 100 Earth, 25 Fire | Enemy units take damage as they pass |
| Wind Banners  | 75 Air, 25 Water   | Your units march faster              |

Near your village they defend. Across the river they help you attack, but only while you hold that ground.

## Theme and art

**Direction:** a cartoon tribal fantasy, in a world where people live with the elements and shape them in battle. Lively villages, hand-made things, bold patterns, and elemental power as the brightest thing on screen.

- **Cartoon with an edge.** The warmth, charm and rounded, expressive shapes of _Moana_'s villages, but tougher. The villages can be charming. The warriors should look dangerous.
- **About PG-13.** Fierce, intense fights with real impact. **(proposed)** No gore: fallen warriors burst into their elements.

- **Inspired by, not copied from.** _Avatar: The Last Airbender_ is a reference for fluid, elemental action, and _Moana_ for charm and village life. Our names, symbols, characters and nations must be our own.
- **Invented tribes.** We create our own patterns, masks and stories. We don't borrow sacred symbols, tattoos or dress from real peoples. _Moana_ draws on real Pacific cultures, so take its mood, not its patterns.

### What replaces what

| Today                   | v2                                                         |
| ----------------------- | ---------------------------------------------------------- |
| Castle                  | A village around a great carved stone that holds its power |
| Huts                    | Hide and timber lodges, marked with the element they use   |
| Farm and mine           | The gathering sites                                        |
| Plank bridge            | Rope and timber bridge                                     |
| Swords and metal armour | Wood, bone, stone, hide and woven cloth                    |
| Champion in gold        | A chosen warrior with a mask and elemental power           |

| Role       | Character **(proposed)**                                         |
| ---------- | ---------------------------------------------------------------- |
| Melee      | **Ember Dancer:** two burning clubs, always leaning in           |
| Ranged     | **Wind Slinger:** throws spinning blades of air                  |
| Armored    | **Stone Bearer:** broad, wearing slabs of rock                   |
| Anti-armor | **Tide Spear:** a long spear with a tip of rushing water         |
| Champion   | **Chosen:** taller than everyone, masked, with all four elements |

### Recipes decide how things look

**Everything looks like what it was made from.** A ranged unit made of 100 Air and 50 Fire is about two thirds Air and one third Fire, in both colour and theme. The same goes for buildings, upgrades and effects.

- The main element shapes the body, the outline and the way it moves. The second shows in the weapon, the trim and the sparks of an attack.
- The share is approximate. It should be right at a glance, not measured.
- Element colours belong to elements only: orange Fire, blue Water, green Earth, pale Air. Each also has its own symbol and motion, so nobody has to rely on colour.
- **Colour no longer shows the player.** Both sides can have the same units, so sides differ by the direction they face, the ring at their feet and their health bars. **(proposed)** The effects lab tries a smooth pale ring against a jagged pink one.
- Each unit type must still be recognisable as a black silhouette.

### Visual effects come first

The rules are simple, so spectacle carries much of the fun. **Effects are the most impressive part of the presentation, and the rest of the art adapts to them.** The mosaic style is being replaced by the cartoon one.

- Effects need darkness to shine. A valley at dusk suits them better than today's bright one. **(proposed)**
- Bigger moments get bigger effects: a basic attack is a spark, a rare power takes over the screen. If everything is spectacular, nothing is.
- The battle must stay readable. You should always see who is winning.
- A calmer setting, for comfort and slower phones. No rapid flashing, which can cause seizures.

[VISUALS.md](VISUALS.md) has the details and the plan for this work.

## Main risks

- **Rare units may come too late.** With 8 gatherers all on the right two elements, opening a site takes about 40 seconds, and gathering 100 of the rare element with 4 of them takes about 50 more. A player who starts at 1:00 and buys nothing else gets there around 2:30, plus the building's first production time. In automated matches today, half are over by 3:21. **Longer matches are the lasting answer** (see [Later](#later)). Until then, rare costs must suit a short match.
- **Too much to read.** Four elements, Favor and a rare one make six numbers on a phone, up from three. The rare one stays hidden until it is unlocked.
- **Snowballing.** Whoever is ahead can afford a rare element sooner. Showing it to the enemy helps, but the balance report must track it. Comebacks are already down to about 10% of automated matches.
- **One best recipe.** More choices also mean more chances that one is clearly best.
- **Balance testing.** The scripted opponents can only judge strategies they know, so each new recipe needs an opponent that plays it.

One problem of today's version should improve further: elements pile up unspent once all eight plots are full. Structures and upgrades give them a use.

## Build order **(proposed)**

Each step is playable and gets its own patch notes.

1. **Four elements and the new screen.** Done.
2. **Style mockups:** units, a lodge and a gathering site. No game code. The art session is working on these.
3. **Animated gatherers.**
4. **New art and effects:** units, champion, village, lodges, land and attacks. A separate session works on this at the same time, starting from the effects lab.
5. **First rare element:** Lightning and the Stormcaller, priced for today's match length.
6. **More to discover:** Growth, structures that affect the road, and rare upgrades.

Step 5 tests the main idea, that unusual plans are fun and can win. We should learn that from one rare element before designing six.

## Later

Agreed, but not part of the next steps:

- [ ] **Longer formats: 10, 20 and 30 minutes.** The game should be more fun with time to build towards meaningful upgrades. This needs more than a longer clock: most automated matches end with a destroyed base well before five minutes, so defence, costs and the shared ability choices must also scale with the format.
- [ ] **How units are bought.** Buildings that send out units show the idea well for now. Paying for units directly could come back later.
- [ ] **Choosing or customising a tribe.** For now, both tribes have the same units and upgrades. Later, players could pick or shape their tribe, which changes the upgrades they can get.
- [ ] **A champion tied to an element.** The champion stays neutral until the theme and mechanics are more settled.

## Questions for you

1. **First longer format:** when we get to it, should 10 minutes replace the 5-minute match or be added beside it?

# Ancient War (working title)

This describes the game as it is today, in version 0.8.1. [ROADMAP.md](ROADMAP.md) is the plan for version 1.0, the public beta, and [PATCH_NOTES.md](../PATCH_NOTES.md) lists what has changed.

The documents in [experiments](experiments) explain why rules are the way they are: [the wheel and lodges](experiments/ELEMENTS.md), [infusions](experiments/INFUSIONS.md), [calling gatherers](experiments/OFFERING.md), [the clash](experiments/ASCENSION.md), [powers](experiments/POWERS.md), [armies with a front and a back](experiments/POSITIONING.md) and [buildings that don't send out units](experiments/BUILDINGS.md).

Items marked **(proposed)** are suggestions that haven't been agreed. Accept, change or delete them.

## Pitch

The economy and army decisions of an RTS without the high APM. You invest in resources and production, your forces fight on their own, and you win by out-planning your opponent.

## Inspirations

- **StarCraft:** economy vs. army trade-offs, scouting and counters
- **Chess:** equal starting positions, multiple time formats
- **Clash Royale:** equal resources, strategic unit investment
- **Idle games:** upgrading resource generation and watching it compound
- **Age of War:** units march forward and fight automatically

## Core loop

Collect resources -> invest in gatherers, production, defenses or information -> watch the battle -> adapt.

Decisions should be quick to understand and make. Fast clicking should never decide a match.

## Match flow

1. Queue against an opponent (AI first, humans later).
2. Both players start equal. A countdown of 5 seconds opens the match, in which each sends their first gatherer to an element.
3. Production buildings spawn units, each on its own timer. Units march and fight automatically.
4. A base falls, or time runs out after 10 minutes. If both bases are still standing when time runs out, the player with the most base health remaining wins. Equal base health is a draw. **(proposed)** Both bases falling at the same moment is also a draw.

## Match phases

Timed events that both players share give a match its shape. They are a tool we can use more.

1. **Opening:** the first 20 seconds, before champions. Economy and the first lodge.
2. **First [Ascension](#ascensions):** at 20 seconds, both champions march out. From then on, each can take a [form](#forms).
3. **Second Ascension:** at 3 minutes, both champions grow stronger.
4. **Third Ascension:** at 6 minutes, they grow once more.

## Combat and pacing

- One lane, fully automated. Units move along a single line, and only their distance along it matters.
- **No global waves and no march command.** Each building produces on its own timer, so encounters vary with what was built and when.
- Units attack the closest enemy in range, in front of them or behind them, and turn to face it. They march when nothing is in range. They attack the base only when no enemy unit is in range.
- Each element beats one other, and does double damage to its units. See [the wheel](#the-wheel).
- Luck: each hit's damage varies by up to 10% either way.
- For now, only units and bases can be damaged or destroyed. Other buildings cannot.
- **(proposed)** Late-game escalation so that every match ends.

### The wheel

**Water beats Fire, Fire beats Air, Air beats Earth, and Earth beats Water.**

- Every unit has one element, which never changes. Champions and bases have none.
- There is no extra protection the other way round, only double damage for the one who beats the other. **(proposed)**

### Lines

An army has a **front**, a **middle** and a **back**. The front takes the hits, the middle strikes past it, and the back does steady damage from far behind.

- While marching, the middle stays 14% of the road behind the front, and the back 28%. They follow the foremost front unit that is at most 30% ahead of them, so someone who charges doesn't drag them along. Without one, they walk at their own speed.
- In a fight, their reach keeps them apart: 3% of the road for the front, 17 to 24% for the middle, and 30 to 35% for the back. Nobody walks back.
- Champions and beasts belong to the front. Only a [Tide Shaman](#forms) fights from the back, and a champion with Lightning Spears or a [Thunderbird](#forms) from the middle.
- **Hawk Riders belong to no line.** Once someone of the enemy's middle or back is at most 40% of the road ahead, they fly over the front and land right in front of the closest one. The flight takes 1.2 seconds. They don't attack in the air, but can be hit. Each flies once, and then fights whoever is within reach. If nobody stands behind the enemy's front, they fight on the ground.
- **Moss Rams belong to no line either.** They walk past everyone without stopping and only attack the castle. Everyone can attack them.
- While a Hawk Rider flies, rings on the road close in on the place where it will land.
- Where a rule asks for the foremost unit of an army, Moss Rams and whoever has flown over the enemy don't count.

### Units

Each unit has its own character. These are the numbers at level 1. **(proposed)**

| Unit         | Element | Line   | Lodge sends one every | Health | Damage | Attacks every | Reach | Crosses the road in | Character |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Ember Dancer | Fire | Front | 22 s | 150 | 26 | 1 s | 3% | 13 s | Charges in before the rest |
| Stone Bearer | Earth | Front | 48 s | 900 | 20 | 1.5 s | 3% | 60 s | Slow and very hard to kill |
| Tide Spear | Water | Middle | 48 s | 260 | 84 | 3 s | 17% | 35 s | One heavy hit, then a long pause |
| Wind Slinger | Air | Back | 60 s | 120 | 23 | 1.1 s | 35% | 32 s | Fragile, but hits from very far away |
| Stormcaller | Air | Middle | 60 s | 450 | 150 | 2 s | 24% | 32 s | Hits three enemies at once |
| Hawk Riders | Air | None | 48 s | 240 | 135 | 2.2 s | 3% | 21 s | Fly over the front and attack those behind it |

- The first unit of a new lodge comes after a third of this time.

**Special units** each do something that no other unit does. Hawk Riders are one of them. Their lodges have two levels. Ash Hounds are open from the start, and the others [from 3:00 on](#what-opens-when).

| Unit | Element | Line | Lodge costs | Lodge sends | Health | Damage | Attacks every | Reach | Crosses the road in | Character |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Ash Hounds | Fire | Front | 100 Fire | 3 every 30 s | 90 | 16 | 1 s | 3% | 11 s | A fast pack that arrives first |
| Spirit Healer | Water | Back | 120 Water, 80 Earth | 1 every 60 s | 160 | Heals 50 | 2 s | 30% | 32 s | Heals and never fights |
| Moss Rams | Earth | None | 120 Earth, 80 Fire | 1 every 60 s | 1,800 | 300 | 3 s | 3% | 39 s | Break the castle |

- **A Spirit Healer** heals the friend within reach who has the smallest share of its health left, also while walking. It never heals itself, champions or beasts. If its lodge is infused, it passes the gift on to whomever it heals, for 4 seconds.
- War Drums send a whole pack of Ash Hounds.

## Economy

There are four elements. They pay for everything, and they decide which units beat which.

| Element | Character             | Where it is gathered |
| ------- | --------------------- | -------------------- |
| Fire    | Damage, aggression    | Ember vents          |
| Water   | Healing, endurance    | A spring             |
| Earth   | Toughness, protection | Standing stones      |
| Air     | Range, speed          | A windy ridge        |

- All four come in slowly by themselves, at 0.5 per second, even where nobody gathers. **(proposed)**
- A lodge costs 100 of its own element, except for those of Spirit Healers, Hawk Riders, Moss Rams and Stormcallers. **(proposed)** So where your gatherers work decides which army you can afford.
- The lodge of Hawk Riders costs 120 Air and 80 Fire.
- The Stormcaller's lodge costs 240 Air and 180 Fire, and needs a [storm seed](#blossoms-fruit-and-the-storm-seed) first. **(proposed)**
- You pay for buildings only. Units are then free. This may be revisited later.
- Each player has eight plots and chooses which one to build on. For lodges it doesn't matter which, but for [other buildings](#other-buildings) it does.
- Buildings can be sold for half of what was paid for them. Units already on the lane stay.

### What opens when

A match opens up in chapters, so that nobody has to read everything in the first second. The Ascensions, which stop the match anyway, mark them.

| Time | Opens |
| --- | --- |
| Start | The four basic lodges, Ash Hounds, Watchfire, Healing Pool, War Drums and Beast Nest |
| 0:20, with the first Ascension | The relics of your champion's [forms](#forms) |
| 3:00, with the second Ascension | Spirit Healer, Hawk Riders, Moss Rams, Thunderhead, Sleeping Giant, Mirror Pool and Sky Sling. Also the [ritual circle](#the-ritual-circle) |

- You always see what comes. Cards that aren't open yet are dark and show how long it takes, so you can save for them.
- After the cards of the Ascension, two lines say what is new. In the menu, new cards are golden until you have looked at them.
- The Stormcaller isn't part of this. A [storm seed](#blossoms-fruit-and-the-storm-seed) unlocks it at any time.

### Swapping

- You can replace a building with another on the same plot, in one step.
- **Everything you paid counts towards the new price,** levels included, so building something cheap early is never a mistake. It first pays for the same elements, and the rest counts for the others.
- Nothing is given back if the old one was worth more.
- **The new building starts from nothing:** at level 1, without an infusion, and with its whole time ahead, even if it usually starts sooner. So swapping back and forth gains nothing. A Beast Nest loses its egg and a Thunderhead its cloud.
- Whoever helps in the building stays, unless nobody can help in the new one.
- The wild card Reforge is different: a reforged lodge keeps its level, infusion and progress.

### Levels

- The four basic lodges have three levels, those of special units two, and that of Stormcallers one.
- Each level multiplies the health and damage of its units by 1.4. **(proposed)**
- **Level 2 [infuses](#infusions) the lodge with a second element,** and its units get a gift.

- **Level 3 teaches the units their own great trick,** and costs 100 of both elements. **(proposed)**

| Unit         | Great trick                                                                        |
| ------------ | ---------------------------------------------------------------------------------- |
| Ember Dancer | **Last Blaze:** explodes when it falls, for 1.5 times its damage to enemies nearby |
| Wind Slinger | **Whirlwind:** every fourth throw pushes its targets back by 2% of the road        |
| Stone Bearer | **Living Wall:** your other units nearby take 25% less damage                      |
| Tide Spear   | **Riptide:** hits the three closest enemies                                        |

- "Nearby" is 9% of the road in both directions.
- Several Living Walls don't add up, and none protects itself.
- Last Blaze ignores the wheel, hurts champions but not bases, and can set off other explosions.
- Whirlwind doesn't move champions.
- Each trick has its own effect. Last Blaze and Living Wall show exactly how far they reach.
- A new level takes effect at once. The unit in progress comes out at the new level, and units already on the road keep theirs.
- Selling returns half of everything paid, also of what levels cost.
- Both players see the level of every unit, but not of the enemy's buildings.

### Infusions

**Every building except the Stormcaller's lodge can be infused once,** for good, with one of the three other elements. It costs 100 of that element. For a lodge, this is level 2. All numbers are first guesses. **(proposed)** [INFUSIONS.md](experiments/INFUSIONS.md) has the reasons and what was measured.

**An element always brings the same gift:**

| Element | Gift           | What it does                                                                               |
| ------- | -------------- | ------------------------------------------------------------------------------------------ |
| Fire    | **Embers**     | Each hit leaves an ember. One to five on an enemy do 2, 5, 9, 14 or 20 damage a second     |
| Water   | **Wellspring** | Heals 4% of full health each second                                                        |
| Earth   | **Rooted**     | 8% less damage for each second of fighting in one place, up to 48%                         |
| Air     | **Gust**       | Attacks 80% faster for the first 3 seconds of a fight                                      |

- **Embers** on one enemy are shared by everyone who attacks it. They go out together if no new one arrives for 4 seconds. Those from level 3 are 1.4 times as hot, and the hottest decides for all. Castles burn too. The wheel doesn't count for them, but Rooted and Living Wall protect against them.
- **Wellspring** heals beasts by a fifth of that.
- **Rooted** ends at once when the unit walks or is thrown back. Attacking a castle counts as fighting.
- **Gust:** a new fight begins after 3 seconds with nobody within reach. Fresh units have a new Gust.
- **A unit can have several gifts,** but the same one twice doesn't add up. Both players see all of them.
- A unit's own element doesn't change.

**What the building does decides who gets the gift:** whoever it sends out, whoever it helps, or its own strike.

| Building           | Who gets it                                                                                                           |
| ------------------ | --------------------------------------------------------------------------------------------------------------------- |
| **Lodges**         | All their units. Spirit Healers pass it on to whomever they heal, for 4 seconds                                       |
| **War Drums**      | The extra units, which also keep the gift of their lodge                                                              |
| **Mirror Pool**    | The copy, which also keeps the gift of its lodge. It replaces a second gift that the copied unit had                  |
| **Beast Nest**     | The beast                                                                                                             |
| **Sky Sling**      | Whoever it throws, for 10 seconds after landing. Several Sky Slings each lend their own gift                          |
| **Healing Pool**   | Your units nearby, as long as they are there. Not champions and beasts                                                |
| **Watchfire**      | Water: heals your units nearby by 1% of full health each second. Earth: the enemy it burns walks 40% slower. Air: every 5 seconds, a gust throws enemies nearby back by 3% of the road |
| **Sleeping Giant** | Fire: each blow leaves three embers. Water: each blow heals your units nearby by 10%. Air: throws enemies twice as far |
| **Thunderhead**    | Fire: lightning leaves three embers. Water: heals each of your units once by 20%. Earth: struck enemies walk 50% slower for 6 seconds |

- Strikes that heal also heal champions and beasts, by a fifth. Neither of them is slowed or thrown.
- If two things slow a unit, the stronger one counts.
- Everyone sees the infusion of every building they can see, by a flag beside it.

### Other buildings

Eight buildings don't send out units of their own. The owner played them and keeps them all. Their numbers are first guesses, and balancing them comes later. **(proposed)**

- Each costs a plot and 100 of its element. You can build as many of each as you like.
- They have no levels and can't be destroyed, but can be [infused](#infusions).
- **Defences** reach 12% of the road in both directions. On your half they always work. Across the river, they only work while one of your units is further forward.
- **Village buildings** help the whole village, or their **neighbours**: the next plots in the same row, also across the river.

| Building           | Element | Kind    | Effect                                                                                                                                        |
| ------------------ | ------- | ------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| **Watchfire**      | Fire    | Defence | Burns the closest enemy nearby for 5% of its full health each second, or 10% if it is Air                                                     |
| **Healing Pool**   | Water   | Defence | Heals your units nearby by 5% of their full health each second                                                                                |
| **Mirror Pool**    | Water   | Defence | Every 60 seconds, copies the strongest enemy unit nearby. The copy fights for you, at full health and with the same level and infusion         |
| **Sleeping Giant** | Earth | Defence | Wakes for three enemies nearby, or when you wake it. Three great blows hit every enemy nearby. Then it sleeps for a minute |
| **War Drums**      | Earth   | Village | Every 60 seconds, each neighbouring lodge sends out an extra unit                                                                             |
| **Thunderhead** | Air | Village | A storm cloud grows for 2 minutes, then crosses the valley and strikes every enemy on the road once. From 90 seconds on, you can release it |
| **Beast Nest**     | Fire    | Village | An egg grows for 4 minutes and hatches into a giant beast. From 2 minutes on, you can hatch it earlier, but smaller                           |
| **Sky Sling** | Air | Village | Units of all your lodges fly to your foremost unit instead of walking, and strike everyone where they land |

- Several of the same add up.
- **Champions and beasts** take only a fifth of the damage of a Watchfire, Sleeping Giant or Thunderhead. Healing Pools don't heal them, and Mirror Pools don't copy them.
- **An egg hatches in one of three sizes.** From 2 minutes on, the nest glows, and you can hatch it with two taps. Otherwise it hatches by itself after 4 minutes, and a new egg begins. Compared with your champion at that moment:

  | Egg   | Hatches as  | Health  | Damage    |
  | ----- | ----------- | ------- | --------- |
  | 2 min | Beast       | 2 times | The same  |
  | 3 min | Great Beast | 3 times | 1.5 times |
  | 4 min | Ancient One | 4 times | 2 times   |

- **When it hatches, its roar** throws every enemy unit on the road back by 5%, but no champions or beasts.
- **A beast** walks like a champion and bites from 8% of the road away. Each bite hits everyone within that distance. It has no element and no powers, stays as strong as it hatched, and doesn't return when it falls. Selling the nest loses the egg.
- **An Ancient One breathes fire** every 6 seconds: all enemies in the next 10% of the road lose 30% of their full health. Champions and beasts take a fifth.
- **A Sleeping Giant** is ready as soon as it is built. It wakes by itself for at least three enemies nearby, or for a champion or beast. With two taps, you wake it for anyone nearby. Its first blow lands after 1.5 seconds, and two more follow, 3 seconds apart. Each does 35% of their full health and throws enemies back by 3% of the road. Champions and beasts take a fifth, and aren't thrown.
- **A Mirror Pool** picks the unit with the most health when unhurt, and the closest of those. The copy starts beside the pool, or in front of the foremost enemy if they have passed it.
- **A Sky Sling** also throws the extra units of War Drums, but no champion or beast. Whoever lands strikes every enemy within 8% of the road once, for three times their own damage. The wheel counts. With nobody on the road, units start at the castle. A second Sky Sling changes nothing.
- **A Thunderhead** is ready after 90 seconds, and two taps release its storm. Left alone, it breaks loose after 2 minutes. It crosses the valley from your castle to the enemy's in 4 seconds, and its lightning strikes every enemy once for 40% of their full health. Champions and beasts take a fifth. A new cloud starts growing at once. It can't be released while no enemy is on the road. Selling it loses the cloud.
- **Whoever has nothing to do waits,** and acts as soon as they can: a pool, giant or storm cloud without enemies, and drums without a lodge.
- **All of these buildings count their work,** such as health healed or extra units sent. Only their owner sees this.
- Timers start full when a building is finished, and stop during an Ascension.

### Gatherers

- You start with one gatherer and can have five at most.
- You also start with 60 of each element. **(proposed)** You choose where the first gatherer starts, during the countdown or later.
- Each gatherer brings in 2 per second. **(proposed)**
- **You call a new gatherer with an offering** in front of the Spirit Tree: 75 of every element, and 15 more each time. **(proposed)**
- Calling also says where they start. They begin to work there at once.
- Moving a gatherer is free, but it walks for 2 seconds and brings in nothing meanwhile. So changing your plan has a small price, and planning ahead avoids it. Someone who is still walking can turn around, and then needs the full 2 seconds again.
- **Gatherers learn.** Each one gains 1 experience for each second of work, and none while walking, up to 100 in all. That is its **ring**, with a part for each element it worked on. It keeps the ring when it moves.
- With 50 experience a gatherer collects everything 10% faster, and with 100 it collects 20% faster.

### The Spirit Tree

Numbers in this section are first guesses. **(proposed)**

- With a full ring, a gatherer carries a **seed** of the element with the largest part. If two are equal, it is the one gathered last. It keeps working, and the seed stays the same until it is planted.
- **A seed takes a full ring of work that counts.** Once a bough is finished, its part of every ring turns **grey**, and work on that element teaches nothing more. Work elsewhere replaces the grey first, and a seed only appears once no grey is left. The faster gathering stays.
- **You plant a seed at the Spirit Tree** in the middle of your village, and choose what opens on the bough of its element. The gatherer walks there for 2 seconds, which can't be cancelled, and then back to work. Its ring starts again from nothing.
- The bud works at once and for the rest of the match, also for units already on the road.
- Afterwards, the tree grows for 45 seconds before it takes the next seed, however many gatherers you have.
- The tree has a bough for each element. Each bough has two twigs, one for the army and one for the village, with a **bud** and then a **blossom** above it. **(proposed)** Both work for the rest of the match. These are the buds:

| Element | Army                                                                                                         | Village                                                          |
| ------- | ------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------- |
| Fire    | **Frenzy:** your units do 7% more damage for each other unit of yours nearby, up to 40%                      | **Spoils:** each enemy who falls brings you 8 Fire               |
| Water   | **Calm Blood:** your units heal 5% of their full health each second while they don't fight                   | **Flowing Wisdom:** your gatherers learn 50% faster              |
| Earth   | **Thick Hides:** your units have 20% more health                                                             | **Long Arms:** your defences reach 50% further                   |
| Air     | **Tailwind:** your units run twice as fast until their first fight                                           | **Eagle's Eye:** you see all buildings of the enemy              |

- "Your units" doesn't include champions, beasts or copies. Spoils pay for everyone who falls, also those.
- The enemy sees how far each bough of your tree has grown, but not which buds are open. What a bud does on the road, both players see.

#### Blossoms, fruit and the storm seed

- A blossom needs the bud of its own twig, which stays open.
- **One blossom for each bough.** As soon as one opens, the other closes for the rest of the match: it turns grey, and its petals fall. Both buds stay possible.
- A bough with both buds and a blossom is **finished.** So a tree has at most 8 buds, 4 blossoms and the storm seed.

| Element | Army | Village |
| --- | --- | --- |
| Fire | **Bloodlust:** each fallen enemy hurries all your lodges by 2 seconds | **Burning Drums** (fruit): your lodges work three times as fast for 10 seconds |
| Water | **Return of the Tide:** every third fallen unit of yours stands up again, with half of its health | **High Tide** (fruit): for 8 seconds, none of your units can fall |
| Earth | **Walking Mountain:** every fifth unit from your lodges is a giant with three times the health | **Wall of Ancestors** (fruit): a wall rises in front of your army for 8 seconds |
| Air | **Thunder:** every tenth hit of your units also strikes the three closest enemies with lightning, as hard as the hit | **Echo:** your Commands have one more spot, and are ready again after 40 seconds |

- **Return of the Tide:** a unit stands up only once, and then it is made of water. Its fall still counts for the enemy, such as for their Spoils.
- **Walking Mountain** counts all your lodges together. Giants do the same damage as others.
- **Wall of Ancestors:** whoever stands where it rises is thrown back beyond it, and loses 60% of the health it has left. Champions and beasts are not. As long as it stands, no enemy on foot walks through it, also no champion, beast or ram. Hawk Riders fly over it, shots pass, and your own units walk through.
- **Echo** is only offered to those who have a Command. The picture of the tree says so.

**Fruit** hangs on some blossoms:

- It ripens for 60 seconds. Then one tap uses it, and the next one starts to ripen.
- If you don't tap it within 30 seconds, the tree uses it by itself, as soon as it does something.
- It can only be used when it does something: Burning Drums need a lodge, and the other two need an enemy near your army.
- Everyone sees what a fruit does, and whose it is.

**A storm seed** needs at least 40 Fire and 40 Air in a full ring that counts. It unlocks the [Stormcaller](#the-stormcaller) at once, without another choice, and grows between the two boughs. After that, such a ring is an ordinary seed of its largest part. Once the Fire or Air bough is finished, its work is grey, and there are no storm seeds any more.

[SPIRIT-TREE.md](experiments/SPIRIT-TREE.md) explains why.

### Fortifying

- Any gatherer can help in one of your buildings instead of gathering. They walk there for the usual 2 seconds.
- The building works 50% faster. **(proposed)** What it is working on keeps its progress.
- A Watchfire, Healing Pool or Sleeping Giant has 50% more effect instead. A Sky Sling can't be helped.
- Each building has room for one. They gather and learn nothing there.
- You can call them back or send them to another building at any time. If the building is sold, they walk back to their last site.

### The ritual circle

Numbers in this section are first guesses. **(proposed)**

Gatherers dance in a ring of ancient stones, and something huge answers. The circle opens at 3:00 and needs no plot.

1. **Tap the circle and choose a creature.** The road shows where it would arrive.
2. **Tap a gatherer.** That pays, and they walk to the circle for the usual 2 seconds and dance. A tap anywhere else cancels, and nothing is paid.
3. **A second and a third** make the dance faster, also while it is under way. What is already danced counts.
4. **When the dance ends,** the dancers go back to what they did before. The circle and the place on the road glow for 10 seconds in the two colours of the creature.
5. **It arrives.**

| Dancers | The dance takes |
| --- | --- |
| 1 | 20 seconds |
| 2 | 13 seconds |
| 3 | 10 seconds |

- Dancers gather and learn nothing, and a building they helped loses its bonus meanwhile. If someone else helps there afterwards, they go back to their last site.
- Everyone can dance who isn't just planting a seed. Dancers can't be called back, but you can choose where they work afterwards.
- There is one dance at a time. The next one can begin after the creature has arrived.

**Six stones** limit how often you summon. From the start, one wakes every 30 seconds, so all six are awake at 3:00. A summon puts some to sleep when its first dancer is sent, and from then on one wakes every 15 seconds. Dancers don't wake stones faster. Stones, dance and glow stop during an Ascension.

| Creature | Price | Stones | What it does | Where it arrives |
| --- | --- | --- | --- | --- |
| **Frost Spirit** | 80 Water, 80 Air | 2 | Freezes the enemy's front line for 5 seconds: the foremost unit, and everyone up to 14% of the road behind it. It attacks for as long, then melts away | Just behind your front line |
| **Sand Worm** | 120 Earth, 120 Air | 3 | Bursts out for 220 damage to everyone within 8% of the road, and throws them back by 10%. It fights for 10 seconds, then digs itself down | Where most enemies are together |
| **Grove Giant** | 200 Earth, 200 Water | 6 | Has 7000 health, marches with your army, and heals every friend within 14% of the road by 3% of their full health each second | Just behind your front line |

- **The place follows the armies** until the creature arrives. With an empty road, whoever helps your front line comes out at your castle.
- **The Frost Spirit and the Sand Worm wait for an enemy,** for at most 15 seconds more.
- **Creatures count as giants,** like champions and beasts: freezing and healing do only a fifth to them, and the Sand Worm hurts giants but doesn't throw them.
- Their strength is fixed. Buds, Devotions, the Sky Sling and the growth of your champion don't change it.
- Several Grove Giants in one place heal no more than one.
- A creature that leaves by itself doesn't count as fallen, so nobody gains anything from it.
- **The enemy sees that you dance, but not for what.** Once the circle glows, both the circle and the road show which creature comes, and where. Nothing shortens these 10 seconds.

[RITUAL.md](experiments/RITUAL.md) explains why.

### The Stormcaller

- A [storm seed](#blossoms-fruit-and-the-storm-seed) unlocks it.
- It attacks every 2 seconds, and each attack hits the three closest enemies in range. It has 450 health and does 150 damage to each. **(proposed)**
- It is an Air unit: strong against Stone Bearers, and weak to Ember Dancers.

## Champion

- Each player has one champion, a strong unit that marches and fights on its own. It has no element.
- It arrives at the first Ascension. When it dies, it returns to its base after 20 seconds, as strong as before.
- It gets stronger through Ascensions, and can take a form.

### Forms

From the moment champions first march out, you can turn yours into a different fighter at its lodge. This needs no plot, and no waiting: only the price sets the pace. So it shapes the early and middle game, when few units are on the road and a champion matters most. **(proposed)** All numbers are first guesses. [CHAMPION-FORMS.md](experiments/CHAMPION-FORMS.md) has the reasons.

- **First a relic** for 100 of one element, as much as a lodge. Your champion carries it at once, also on the road.
- **Then the transformation** for 175 of the same element, as soon as you like. It takes 2 seconds, in which nothing can hurt the champion, and then it stands there with full health and without embers or cold.
- **If your champion is away,** it returns with the relic or transformed.
- **One form for the whole match.** It stays when the champion falls, together with everything from Ascensions. Commands don't change.
- **Every form is open to everyone.** Champions have no element, also in a form, so the wheel doesn't count for them.

| Form | Paid with | Relic | Once transformed |
| --- | --- | --- | --- |
| **Tide Shaman** | Water | **Tide Staff:** each hit heals the most wounded friend within 20% of the road by as much, also when it hits the castle | 15% more health and 10% more damage. Fights from the back line, from 30% of the road away. Every 20 seconds, a **great wave** |
| **Magma Golem** | Fire | **Burning Fists:** each hit leaves an ember, as the gift of Fire does | 10% more health and 40% less damage, and slow. The **ground burns** where it stands. When it falls, it **breaks into three small golems** |
| **Mammoth Rider** | Earth | **Great Lance:** each hit strikes up to three enemies | 30% more health, and a bit slower. Every 8 seconds, it **charges** |
| **Thunderbird** | Air | **Lightning Spears:** it fights from the middle line, from 17% of the road away | 25% less health and 10% more damage. It **flies:** units of the front line can't reach it. Every 6 seconds, it **dives** |

- **The great wave** carries your units forward and washes enemies back by 5% of the road, up to 45% ahead of the shaman. Nobody is carried past an enemy. It only comes when there is an enemy in its way, and the first comes about a second after the transformation. If both players' waves come together, both count.
- **Giants stand firm:** champions, beasts, summons and small golems aren't moved by a wave, and the staff doesn't heal them.
- **Burning ground** reaches 7% of the road to both sides, and burns on for 6 seconds after the golem has left. Every enemy in it catches an ember each second.
- **A charge** runs up to 7% of the road forward. Everyone light in its way takes one and a half hits and is thrown ahead of it. Your three closest friends ride along. A giant or the castle stops it. It waits until someone light is near.
- **The dive** strikes the closest enemy of the back line within 45% of the road, or else of the middle line, or else anyone, and everyone close to them. The bird is back above its army at once.
- **Who can reach a Thunderbird:** everyone who fights from the middle or the back, Hawk Riders, champions, beasts, summons and defences. Ember Dancers, Stone Bearers and Ash Hounds walk on below it.
- **Small golems** have a fifth of the golem's health and damage, and leave embers too. The time until your champion returns starts when the last one has fallen. Each counts as a fallen enemy.

### Ascensions

- Three times per match, at 0:20, 3:00 and 6:00, the match stops completely and the champions clash. The pause always takes equally long: 3 seconds of clash, 10 to choose one of three powers, and 1.5 in which both choices are shown.
- You can change your choice until time runs out. If you don't choose, chance does.
- Nobody wins the clash. Both champions grow by the same amount at the second and third: 1,200 more health and 40 more damage, as much as they arrive with. **(proposed)**
- There are always three kinds of card: a **Devotion** that always works, a **Command** you use with a button, and a **wild card** that bends a rule.
- Devotions and Commands build on **your element**, so specialising is rewarded. Nobody can have a luckier draw than their opponent.

[POWERS.md](experiments/POWERS.md) explains why, and plans the next step.

#### Your element

- It is the element your gatherers have brought in most since the start of the match. What comes in by itself doesn't count.
- It is decided when the clash begins. If two are equal, chance decides between them.
- An altar beside your champion's house always shows it. Tapping the house shows how much you have gathered of each.
- The enemy learns your element only from what you choose.

#### Devotions

A lasting gift to all your units of that element: on the road, still to come, and from lodges you haven't built yet. It stays with that element, even if you gather something else later. Each form is offered once per match, in a random order that is the same for both players. **(proposed)**

| Form            | Effect **(proposed)**                                                                             |
| --------------- | ------------------------------------------------------------------------------------------------- |
| **Twin Birth**  | Every second time, lodges of this element send out two units                                      |
| **Unbowed**     | They no longer take double damage from the element that beats them, and have 25% more health       |
| **True Nature** | They also get the gift of their own element, on top of the one from an infusion                   |

#### Commands

| Element | Command            | At each spot **(proposed)**                                                                                  |
| ------- | ------------------ | ------------------------------------------------------------------------------------------------------------ |
| Fire    | **Eruption**       | The champion's damage to every enemy                                                                         |
| Water   | **Sacred Springs** | A spring for 10 seconds that heals your units by 8% of their full health each second, but not the champion    |
| Earth   | **Stampede**       | 60% of the champion's damage to every enemy, and pushes them back by 5% of the road                          |
| Air     | **Sky's Wrath**    | 130% of the champion's damage to the three closest enemies                                                   |

- After pressing the button, you have 10 seconds to tap three spots on the road, while the battle goes on. A spot reaches 5% of the road in both directions. **(proposed)**
- Spots you don't place land by themselves, side by side, starting at the foremost enemy. Springs start at your own foremost unit. So fast tapping gains nothing.
- Afterwards you wait 60 seconds before using it again. **(proposed)** That starts when the 10 seconds are over, however fast you were. Commands also work while the champion is away.
- A spot lands half a second after the tap. The enemy sees it only from that tap on, and never sees how many you have left.
- Damage grows with the champion. The wheel doesn't change it, and bases aren't hurt. Several spots in one place add up, but springs don't.
- If you already have the Command of your element, you are offered that of your next most gathered one.

#### Wild cards

| Time | Wild card **(proposed)**                                                                                      |
| ---- | ------------------------------------------------------------------------------------------------------------- |
| 0:20 | **Early Wisdom:** your gatherers learn twice as fast                                                          |
| 3:00 | **Sixth Soul:** you can have six gatherers, and the next one is free                                          |
| 6:00 | **Reforge:** turn up to three of your lodges into another type, whenever you like, from the lodge's own panel |

- A reforged lodge keeps its level and progress. If its infusion is the new element, the two swap places. Only lodges that cost 100 of one element can be reforged, and only into each other.

## Screen

- The whole screen is one place: a plateau with your castle on the left, the enemy's on the right and the battle between them, and your land below its cliff. A river falls down the cliff, and the bridge over it marks halfway.
- It has two areas. The **war grounds** are the eight plots, in one row at the foot of the cliff. Each stands below the part of the road that it affects, and the last three are across the river. Your **village** lies below them, with the Spirit Tree in its middle and two sites on each side: Earth and Water on the left, Fire and Air on the right.
- **Units fight in five rows,** so that they hide less of each other. Large kinds stand further back and small ones in front of them, and a large crowd spreads over all rows. Everyone drifts slowly to a better place, and nobody hurries. Rows are only for the eye: for the rules, only the distance along the road counts.
- **One sign above each group** shows the element of its units and how many they are. Its edge has the colour of whose they are: blue for you, red for the enemy.
- **The ground under every unit is lit** in blue for yours and in red for the enemy's.
- **Numbers show the damage you deal,** in the colour of the element that did it. Gold is for champions, beasts and everything without an element. Strong hits are larger and burst.
- **Hits that follow each other within half a second add up,** such as 68, 131, 205. With each of them the number grows and shakes harder, and once it is complete it pops a last time. Enemies who stand close together share a number. After 2 seconds a new one begins.
- **Rest the mouse on a group, or hold a finger on it, to learn more:** it lights up and everyone else turns dark. The panel in the lower right corner says who they are, their level and health, what they beat, where they fight and how hard they hit. It also works for the enemy. You never need it to follow the fight.
- Buds and gifts only leave small marks on units, so that they don't cover the fight.
- The enemy's buildings stand small at the back of the plateau.
- **The top of the screen belongs to the fight.** You rarely tap there, so it is something to glance at while you work below. Only the clock is there, in the button that pauses the match.
- **A line on the edge of the cliff** shows who holds which part of the road, exactly below the fight.
- **Your elements are in the lower half,** across the river, close to your plots and above your powers.
- Each site shows its gatherers, how many there are, and how many are on their way. A ring around the feet of each gatherer fills as it learns, with a part in the colour of each element. It is in front of everything else in the village.
- A seed floats above a gatherer with a full ring. It shines while the tree can take it.
- The Spirit Tree stands between the gathering sites. It sleeps, with violet leaves, and each open bud wakes a part of its bough.
- **Tapping the tree opens one picture of everything that can grow,** for planning and for planting. It covers only the village, so the road, both castles and your powers stay free. The match goes on.
- **It grows upwards:** each bough has its two buds below and its two blossoms above them. Lines connect them, and fill with the colour of the element as they open. "Or" stands between the two blossoms, and the one that closes turns grey. A small fruit hangs beside the blossoms that have one. The storm seed stands between the Fire and Air boughs.
- **What a seed could open now glows.** Tap any bud or blossom to read what it does, what it needs, what stays and what it closes, such as "Frenzy stays. Closes Burning Drums." If you can plant it now, a **Plant** button stands beside the text. If several gatherers carry a fitting seed, the first one goes.
- Tap a gatherer with a seed first, and then the tree, and only what that seed could open glows.
- While the tree grows, nothing glows, and the picture says how many seconds are left. A tap on the land closes it.
- **While the tree grows, it is dark, and light rises through it from the roots.** The seconds that are left stand in its crown. It says so when it is ready for the next seed.
- The enemy's tree stands beside their castle, and shows how far each of their boughs has grown.
- Huts, creatures and everything else in your village only make it look lived in. They never stand where you tap, never glow and carry no signs. The calm version has no birds or fish, and the other creatures stand still.
- You direct each gatherer yourself: tap one, then the site where they should work. This also works while they walk. A selected gatherer has a ring and an arrow, and the sites they can go to light up.
- Selecting a gatherer also shows everything about them: their name, what they bring in each second, a bar with the parts of their ring, and which seed comes next and when. The names are only for show.
- **Panels about what you selected belong in the lower right corner,** below the plots across the river. It hides nothing there and is close to a thumb. Buttons for decisions can go there too.
- After selecting a gatherer, you can also tap one of your buildings to send them there. Tap the building to see who helps, or tap the helper directly.
- Where several stand close together, a tap picks the nearest one. Tapping the same spot again picks the next.
- Four baskets in front of the Spirit Tree, one for each element, fill up as you save for the next gatherer. Tapping them shows how much you have of each element, and which you lack most. Without room for another, they are gone.
- **When all are full, the next gatherer comes and waves beside them,** with a plus above their head. Tap them, and the price shows and all four sites light up. Tap a site: that pays, and they start there. A tap anywhere else cancels, and nothing is paid. If you spend the elements on something else, they leave again.
- Tapping a place on your land opens its options next to it.
- Tapping a building and then "Swap or sell" opens the same menu, with what is left to pay on each card. Beside the cards stands what you paid, and the button to sell.
- Tapping an empty plot opens a menu below the plots, with tabs for units, special units, defence and village. It shows what a building there would reach, before you pay.
- Every level of a unit and its building has its own look, for both players. Its body usually stays about as large, and its headwear and decoration grow.
- Tapping a building shows its level, the price of the next one, and what it can do. Some also show what they have done so far, such as "Healed 1,240 health".
- What these buildings do rises where it happens: a number on each enemy they hurt, healing once a second as one number, and words for extra units and copies.
- Buildings the enemy has passed are only scenery for now. Nothing happens to them.
- The champion's house stands between the first plot and the gathering grounds, and shows its health.
- **Above the house stands what comes next,** from the first second: "Relic 67/100", with the element you are closest in, and later "Form". When you can buy it, a plus takes its place, as above a gatherer who waves. The first time at each step, the champion roars. New players also get a hint.
- **Four banners beside it,** one for each element, fill with their colour as you save. A full one waves and glows. After the relic, only the banner of your form is left, and after the transformation there is none: the house now has flames, waves, tusks or lightning.
- **Tapping the house or the banners opens the four forms,** with the relic below and the form above it. Tap one to read it, and then the button beside the text to buy it. Below them stand your champion's element and how much you have gathered.
- **A transformation is a big moment for both players:** light gathers around the champion, it roars, and its name stands below the road.
- During an Ascension, the clash fills the screen and the three cards stand in front of it. Each shows its kind, its element, a picture, its symbol and two short lines: what it does, and what that means for you now, such as "You have 3 Fire lodges". Holding a card shows the details without choosing it.
- **Your ritual circle lies across the river,** to the right of the Fire and Air sites. Stones that are awake shine. Light rises in the one that wakes next, with its seconds at its foot, and it flashes when it is ready. When you call a creature, light flies out of the stones it uses up. The cards of its creatures open beside it, below the road, with the price and a row of the stones it uses. Those that you still lack are dark. The enemy's is small, on a ledge of the cliff below their castle.
- **While nobody dances yet, the call to choose someone can't be missed.** The land turns dark, and everyone who could go stands in a beam of light, hops and waves below a large arrow. Sparks fly from them to the circle, and a large line says "Tap a gatherer to call the Sand Worm!". Once the first has gone, more dancers are only an offer, so rings and small arrows are enough.
- You can also tap a gatherer first, and then the circle, to send them into a dance that is under way.
- Your powers stay in a row at the lower right for the rest of the match, each with its name and the symbol from its card. A symbol flashes when its power does something, such as on the second unit of a Twin Birth, and glows softly for what works all the time in a fight. The name of a Devotion also appears where it works, such as "Twin Birth!" above the lodge, at most every 20 seconds. Tapping one explains it in the corner above. Commands are buttons, so hold them for that.
- While you place the spots of a Command, the road lights up. Hold and slide to see the reach before letting go. Slide away from the road to cancel.
- The line on the edge of the cliff shows how far each side has pushed, even during an Ascension.
- A pause button in the upper right corner stops the match, also during an Ascension. Its screen also has the switches for sound, drums and calm effects. A tap anywhere continues it. Matches between people will not have it.

### Before and after a match **(proposed)**

- **The start screen** shows the valley with a battle in it, the name of the game, and one large button: Play. Below it, you choose the gentle or the usual opponent, and switch sound, drums, hints and softer effects on or off. The game remembers every choice. New players begin with the gentle opponent, sound and hints.
- **The gentle opponent** follows the same rules, without a bonus or a penalty. It only plays worse: it looks at the match every 3 seconds instead of every second, pays for something at most every 18 seconds, and calls two gatherers at most, none before 1:30. It uses neither the ritual circle nor champion forms. The usual opponent beats it in nearly all matches.
- **Hints** appear in one match and then turn themselves off. Each is a line of at most 12 words, with a light around the place it means. There is never more than one. It goes as soon as you do what it says, and the match doesn't stop for it. One tap on "Skip" ends them all.
- **After a match,** you can play again or go back to the start. The pause screen leads back too.

| When                                               | Hint                                                   |
| -------------------------------------------------- | ------------------------------------------------------ |
| The countdown                                      | Tap your gatherer, then a place to work                |
| You can pay for a lodge                            | Tap an empty plot to build a lodge. It sends units     |
| The first Ascension                                | The match waits. Choose one power                      |
| The first enemy unit                               | Such as: Water beats Fire. Build a Tide Spear lodge    |
| All four baskets are full                          | Your baskets are full. Tap who waves, then a place to work |
| A seed is ready                                    | A seed is ready. Tap the tree, then a bud that glows    |
| The first ripe fruit that does something           | A fruit is ripe. Tap it on the tree to use it          |
| The enemy reaches your castle for the first time   | Your castle is under attack. Build what beats them     |

## Sound **(proposed)**

The game sounds like its world: skin drums, bone, wood, stone, water and breath. Nothing is electronic, and there is no melody, only drums.

- **Each element has a voice.** Fire crackles and snaps, Water drips and rolls, Earth knocks like stone, and Air whistles and breathes.
- **Loudness follows what matters,** in the same three steps as the damage numbers. Ordinary hits are soft ticks. What you chose or waited for is loud: a beast that hatches, a Command that lands, a new level, a bud that opens.
- **The enemy is quieter than you.** No sound tells you anything that the picture doesn't show too.
- **Drums follow the fight:** silence in quiet moments, then a slow heartbeat that gains layers as a fight grows or comes near a castle.
- **The valley is very quiet:** a river, wind, and a bird now and then.
- Silence while the match is paused or the page is hidden. In the calm version, the largest sounds are softer.

## Information

You see the enemy's units on the road, the health of their base, how far the boughs of their tree have grown and their powers, the relic and form of their champion, whether their ritual circle is dancing and how many of its stones are awake, but not their elements, gatherers, buds or lodges. With Eagle's Eye, you see all their buildings.

You also see their defences, which stand small at the edge of the road, and how far these reach. Jagged marks are the enemy's, and smooth ones yours. You see when their Sleeping Giant is awake how large the egg of their Beast Nest is and how far the cloud of their Thunderhead has grown, but not their other village buildings.

**(proposed)** Later, players can invest to see more, at the cost of economy or army.

## Player actions

- Call gatherers, or move them between sites
- Plant a seed, and choose which bud it opens
- Send a gatherer to help in a building
- Summon a creature, and choose who dances for it
- Buy a relic for your champion, and then its form
- Build, swap or sell buildings, on a plot of your choice
- Raise the level of a building, and choose its infusion
- Choose a power at each Ascension
- Use a Command and place its spots (cooldown)
- Reforge a building, after choosing that wild card

## Scope of 1.0 **(proposed)**

[ROADMAP.md](ROADMAP.md) has the steps to get there. These limits keep the public beta small:

- One map, one lane, two bases
- One format of 10 minutes
- Scripted opponents, and playing online against other people. The second is agreed, but comes last, after the gameplay and the art
- Four elements, with a unit for each, the Stormcaller, and four special units
- One champion per player, who grows at three Ascensions and can take a form
- Buildings that send out units, and a few that do something else
- One way to scout

## Not in 1.0

Multiple lanes, factions and extra time formats.

## Platform and visuals

- **One game for both phones and desktop browsers,** with the same layout and rules. **(proposed)**
  - **Design for the phone:** few decisions, big buttons, readable at a small size. What works there also works on a large screen, but not the other way round.
  - **Play and test on the desktop** from day to day, and play one match on a real phone before each release. [README.md](../README.md#on-a-phone) says how.
  - A desktop may add comforts, such as more details when pointing at something, keyboard shortcuts and richer effects. Nobody may need them, and they must not give an advantage.
  - Both run in the browser. An app for phones can come after 1.0.
- Landscape layout.
- Leaning 2D.
- Cartoon tribal art style, called Beast Cloaks. Its second version is the style of the game until [Inked Beasts](art/INKED-BEASTS.md) is released. See [ART.md](art/ART.md#which-style-to-use).

## Technical constraints **(proposed)**

- Deterministic simulation: fixed timestep, seeded randomness, separate from rendering.
- All player actions are commands, to prepare for PvP and replays.
- Unit and building stats live in data files.
- The simulation runs headless for automated balance testing.
- Tech stack: TypeScript, Phaser 4 and Vite. See [ARCHITECTURE.md](ARCHITECTURE.md).

## Risks to test

- **Stalemate:** steady streams in one lane may grind in the middle.
- **Unspent resources:** once all eight plots are full, elements have little use.
- **Snowballing:** an early economy lead may decide the match too soon.
- **Boredom:** there may be too little to decide between purchases.
- **Overload:** there may be too much to read on a phone screen, with four elements, gatherers and powers to follow.

## Open questions

- What exactly does scouting reveal, and is it temporary or permanent?
- Theme: which ancient world, if any one in particular.

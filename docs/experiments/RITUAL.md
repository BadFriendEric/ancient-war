# The ritual circle

Gatherers dance in a ring of ancient stones, and something huge answers. **Steps 1 and 2 are built, and the owner keeps them:** the rules, the circle, and the Frost Spirit, the Sand Worm and the Grove Giant with simple pictures. [DESIGN.md](../DESIGN.md#the-ritual-circle) has the rules as they are in the game, and [What was added](#what-was-added) lists what this plan had left open. All numbers are first guesses, and what is marked **(proposed)** isn't agreed.

It replaces the part about the ritual circle in [NEW-UNITS.md](NEW-UNITS.md), which has the thoughts behind it.

## Why

- **Something worth buying late.** All plots are full after about 5 minutes, and players end a match with about 490 elements unspent. So the circle needs no plot.
- **A big moment that both players see coming.** The owner loves the beast of the Beast Nest: you wait for it, it arrives, and everyone has to react.
- **Gatherers matter more.** Sending them away from their work is part of the price.

## How it works

The circle opens at 3:00, with the second Ascension.

1. **Tap the circle and choose a summon.** Its card has a picture, a short sentence, the price and the stones it needs. The road shows where it will arrive.
2. **Your gatherers light up. Tap one.** That pays, and they walk to the circle and dance. A tap anywhere else cancels, and nothing is paid.
3. **Tap a second or a third** to make the dance faster, also while it is under way.
4. **The dance ends.** The dancers go back to what they did before, by themselves. The circle and the place on the road glow for 10 seconds in the two colours of the summon.
5. **It arrives.**

### The dance

| Dancers | The dance takes | Income given up |
| ------- | --------------- | --------------- |
| 1       | 20 s            | About 40        |
| 2       | 13 s            | About 52        |
| 3       | 10 s            | About 60        |

- **More dancers are faster, but cost more in total.** Otherwise, sending everyone would always be right.
- **Three at most,** so that whoever has more gatherers doesn't get even further ahead.
- **Dancers gather and learn nothing,** and a building they helped loses its bonus meanwhile.
- **A dance can't be stopped,** just like planting a seed. Dancers can't be called back either.
- **Who can dance:** everyone who isn't just planting a seed. **(proposed)**
- **If someone joins late,** what is already danced counts, and the rest goes faster. **(proposed)**

### The six stones

Six stones around the circle show when you can summon. There is no loading bar.

- **From the start, one wakes every 30 seconds.** At 3:00 all six are awake, and the circle opens.
- **A summon puts some of them to sleep** when the first dancer is sent. They wake again one by one, every 15 seconds.
- **Dancers never wake stones faster.** So the stones limit how often something comes, as the growing of the tree limits seeds.
- Stones, dance and glow stop during an Ascension.

### What the enemy sees

- **During the dance, only that you are dancing,** not for what.
- **When the circle glows, its two colours tell them which creature comes,** and the road shows where. Nothing shortens these 10 seconds.

## The summons

Each pair of elements calls one creature. **It has the gifts of both its elements,** the same ones as in [infusions](../DESIGN.md#infusions), so there is nothing new to learn.

| Summon               | Elements        | What it does                                                  | Where it arrives                | Look                                             | Price of each | Stones |
| -------------------- | --------------- | ------------------------------------------------------------- | ------------------------------- | ------------------------------------------------ | ------------- | ------ |
| **Frost Spirit**     | Water and Air   | Freezes the enemy's front line for 5 seconds, then melts away | Just behind your front line     | Humanoid: tall and masked, breathing ice         | 80            | 2      |
| **Sand Worm**        | Earth and Air   | Bursts out of the ground and throws everyone there            | Where most enemies are together | Animal                                           | 120           | 3      |
| **Grove Giant**      | Earth and Water | Very tough, and heals every friend near it                    | Just behind your front line     | Humanoid: a mossy giant with antlers             | 200           | 6      |
| **Volcano Tortoise** | Fire and Earth  | Stands still and hurls lava far over the front line           | Well behind your army           | Both: a small crew throws the lava from its back | 200           | 5      |
| **Storm Serpent**    | Fire and Air    | Flies along the whole road, with lightning for everyone below | Your castle                     | Animal                                           | 120           | 4      |
| **Mist Walkers**     | Fire and Water  | A hidden pack of four that attacks the back line              | Behind the enemy's back line    | Humanoid: hunters in the fog                     | 80            | 2      |

- **Prices don't rise with use.**
- **Looks:** the owner prefers creatures, but wants a healthy mixture of animals, humanoids and both together.
- **The place follows the army.** It is chosen anew until the creature arrives, so that the glow on the road always tells the truth. **(proposed)**
- **With an empty road,** whoever arrives behind your front line comes out at your castle. The Sand Worm, the Frost Spirit and the Mist Walkers wait for an enemy, for at most 15 seconds more. **(proposed)**
- **Summons count as giants,** like a beast: they don't do double damage, and effects that count in shares of full health do only a fifth to them. Mist Walkers don't count as giants.
- **Buds, Devotions and the Sky Sling don't affect them,** as with beasts. **(proposed)**

## Where it stands

- **Yours has a prominent place in the village,** near the gatherers. It needs room for six stones and three dancers, and is easy to tap on a phone.
- **The enemy's is small, beside their castle,** like their tree. You must be able to see when it glows.
- **The [new layout](SEEING-THE-FIGHT.md#the-layout) has room for both.** Yours is across the river, at the lower right. The enemy's is on a ledge of the cliff below their castle.

## Order of work

1. **Rules** (built), with the first three: **Frost Spirit, Sand Worm and Grove Giant.** One prepares an attack, one breaks up a crowd, and one lasts. None of them fills the road with more small units. The opponent uses the circle too.
2. **The circle and the dance** (built), with simple pictures of the creatures in Beast Cloaks 2.
3. **Better art** for what stays, in the later art phase.
4. **The other three,** and later even more. The owner wants to lean into the circle, but three creatures are enough for now. Mist Walkers come last, because they add four bodies to a crowded road and do nearly the same as Hawk Riders. The Storm Serpent must feel different from a Thunderhead.

## Notes for building it

- **Tapping the first gatherer sends one command** that names the summon and the dancer. A second command adds another dancer.
- **Resolve arrivals for both players together,** because they affect the enemy.
- **The enemy's view** has whether someone dances, how many stones are awake, and the summon only once the circle glows.
- **Dancers remember their work:** a site, or a building that they helped. If that building is gone, they go back to their last site, as today.
- **Reuse what exists:** `giftsOf` for gifts, and how beasts are treated as giants.
- New numbers go into `src/sim/data/tunables.ts`. The balance report should count how often each summon is used, and how often its owner wins.

## What was added

Decided while building, and not agreed yet. **(proposed)**

- **The Frost Spirit attacks while the ice holds,** and the Sand Worm stays for 10 seconds. Only the Grove Giant lasts until it falls.
- **The Frost Spirit freezes the foremost enemy and everyone up to 14% of the road behind it.** Champions, beasts and summons freeze for only 1 second.
- **The worm hurts giants but doesn't throw them.**
- **Creatures have fixed strength** and don't grow with the champion.
- **One dance at a time.**
- **After the first dancer, you can tap more right away.**
- **The enemy's circle only shows one dancer and golden light** until it glows, so you can't count them.
- **You hear the enemy's circle glow as loudly as your own,** because it is a warning.
- **In the sandbox of testing mode,** summons are free and all stones stay awake.

## What the owner said

After the first playtest: "an extremely fun addition to the game. 10/10." Two things were unclear, and have changed since:

- **That you have to tap a gatherer.** Now the land turns dark, and light falls on everyone who could dance.
- **What the stones are for.** Now the cards show how many a creature uses up, and the stones show how they fill again.

## What the automated matches say

100 matches for each pairing, as far as scripted opponents can tell:

- **The circle doesn't decide matches.** With it or without it, the same opponent wins about half of the time (49% to 51%).
- **The Frost Spirit looks weak and the Grove Giant strong.** An opponent that only calls one kind wins about 42% of its matches with the Frost Spirit, 50% with the Sand Worm and 56% with the Grove Giant. Scripted opponents don't time a Frost Spirit with an attack, and people can.
- **Matches are slightly longer:** 431 seconds instead of 420. More are turned around: 39% instead of 36%.
- Each player summons about 1.3 times per match. The Frost Spirit is called most, and the Grove Giant least.

Nothing was tuned yet.

## Questions while playing

1. Did you look forward to the circle, and use it more than once?
2. Was it a hard choice whom to send, and how many?
3. Did you do something because the enemy's circle glowed?
4. Did each creature arrive where you expected it?
5. Did an army still matter, or did summons decide everything?

## Known risks

- **Losing income may not matter late,** when there is too much of everything. Then the learning and helping that dancers miss must be the real price.
- **Too many big moments** at once: summons, beasts, champions and fruit. Watch how often something huge happens.
- **More on a crowded road.** Giants are large, so build this after the fight is easier to see.
- **Worms and frost may feel unfair** to whoever can't answer them. The 10 seconds have to be enough.

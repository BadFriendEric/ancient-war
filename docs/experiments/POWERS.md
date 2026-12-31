# Powers worth clashing for

The powers to choose from at each Ascension. The owner played the first step and keeps it, so [DESIGN.md](../DESIGN.md#ascensions) now describes the rules that are built. This document explains the reasons and plans the second step. It builds on the element wheel ([ELEMENTS.md](ELEMENTS.md)), the offering ([OFFERING.md](OFFERING.md)) and the clash ([ASCENSION.md](ASCENSION.md)).

Items marked **(proposed)** are suggestions that haven't been agreed. All numbers are first guesses.

**Built so far:** step 1. It has your element, the three kinds of card, the four Commands, the three Devotions, and Early Wisdom, Sixth Soul and Reforge. Stronger Commands, the other wild cards and the draw between two come in step 2.

## Why

The clash turns each Ascension into the biggest moment of the match, but the choice behind it is dull and lopsided. In an earlier balance report, always taking the passive beat always taking the ability in 99.5% of matches. The wild cards were only stand-ins.

**The goal:** every card feels fun, powerful and exciting, and you hesitate because you want all three.

## What is agreed

- **Three kinds of card,** always the same three: **Devotion**, **Command** and a **wild card**.
- **Specialising is rewarded.** Cards build on the element you have invested in most.
- **Passive cards are as exciting as active ones.** Both are strong. Used well, a Command is somewhat better than a Devotion, and used carelessly somewhat worse.
- **Nothing rewards playing around the timer.** A power pays off over the following minutes, not in the moment you choose it.
- **Some variation, but no lucky or unlucky draws.**
- No reroll in this version. 7 seconds are too short for it.

## Your element

- It is the element **your gatherers have brought in most since the start of the match.** The slow income that comes in by itself doesn't count, because it is the same for all four.
- It works from the first Ascension on, when you may not have a lodge yet.
- It is decided when the clash begins. If two are equal, chance decides between them.
- **You always know it.** A symbol beside your champion's house shows your element, and changes when another takes the lead. Tapping the house shows how much you have gathered of each.
- Each card shows the element large, so the reason for the offer is clear.

## Fair variation

| Card          | What varies                                                       | Same for both players?              |
| ------------- | ----------------------------------------------------------------- | ----------------------------------- |
| **Devotion**  | Chance decides the form. Your element decides whom it strengthens | The form is, the element may not be |
| **Command**   | Your element decides everything                                   | Only with the same element          |
| **Wild card** | Chance picks one of two for each Ascension                        | Yes                                 |

Nobody can have a luckier draw than their opponent.

In testing mode, "Order of the Devotions" fixes the draw: 1 to 6 are the six possible orders, and 0 is random. It counts from the next match on.

## Devotion

A lasting gift to **all units of your element**: those on the road, those still to come, and those from lodges you haven't built yet. It stays with that element, even if you gather something else later.

Over a match, each of the three forms is offered once, in a random order. **(proposed)**

| Form            | Effect **(proposed)**                                                                                                                                         |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Twin Birth**  | Every second time, your lodges of this element send out two units                                                                                             |
| **Unbowed**     | They no longer take double damage from the element that beats them, and have 25% more health                                                                  |
| **True Nature** | They also get the gift of their own element, which a lodge can't be infused with: Ember Dancers burn with Kindle, Tide Spears heal with Wellspring, and so on |

- Unbowed matters most for specialists. An army of one element is easy to counter, and this softens it.
- You can take a Devotion at every Ascension, for the same or for different elements.
- Units on the road keep the same share of their health when Unbowed gives them more.
- With True Nature, the gift comes on top of the one from an infusion.

## Command

A moment you control, again and again for the rest of the match.

- You press its button and then have **10 seconds** to tap **three spots** on the road. The battle goes on. **(proposed)**
- Spots you don't use land by themselves at the front when time runs out. So a slow player loses little, and fast tapping gains nothing.
- Then it needs **60 seconds** before you can use it again. It also works while your champion is away. **(proposed)**

| Element   | Command            | Each spot, reaching 5% of the road both ways **(proposed)**                                       |
| --------- | ------------------ | ------------------------------------------------------------------------------------------------- |
| **Fire**  | **Eruption**       | The ground bursts: the champion's damage to every enemy there                                     |
| **Water** | **Sacred Springs** | A spring for 10 seconds that heals your units there by 8% of their health each second             |
| **Earth** | **Stampede**       | A herd: 60% of the champion's damage to every enemy there, and pushes them back by 5% of the road |
| **Air**   | **Sky's Wrath**    | Lightning: 130% of the champion's damage to the three closest enemies                             |

- Damage grows with the champion at each Ascension. The wheel doesn't change it, and castles aren't hurt.
- **How to place a spot:** hold a finger near the road to see its reach, slide to change it, and let go. Slide away from the road to cancel. A quick tap works too, and a mouse shows the reach before you press.
- A spot lands half a second after the tap, and at least 0.35 seconds after the one before. So something can fall or gather there, and fast taps don't flash too often. The same goes for spots that land by themselves.
- The 60 seconds always start when the 10 seconds are over, however fast you were.
- Spots you don't use land side by side. They start at the foremost enemy and go towards the back of their army. Sacred Springs do the same with your own army.
- Several spots can land in the same place. Damage adds up, but springs don't.
- Springs don't heal your champion.
- You see an enemy's spot from the moment they place it, half a second before it lands. You don't see that they pressed the button, or how many spots they have left.
- **Only in step 1:** if you already have the Command of your element, you are offered that of your next most gathered one.
- **Going deeper (step 2):** if you already have the Command of your element, you are offered a stronger one with two more spots, so five and then seven. If your element has changed, you are offered a second Command.

**Numbers changed after measuring** (in brackets, the first guess): Eruption 100% of the champion's damage (200%), Sky's Wrath 130% (300%), Stampede 60% (100%), Sacred Springs 8% a second (5%), and Unbowed 25% more health (15%). With the first guesses, always choosing Commands won 90% of matches against always choosing Devotions, and still 79% if every spot landed by itself.

## Wild cards

They bend a rule. One of the two is drawn for each Ascension, and both players get the same one. **(proposed)**

| Time | First                                                                             | Second                                                                                       |
| ---- | --------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| 0:20 | **Early Wisdom:** your gatherers learn twice as fast                              | **Generous Land:** what comes in by itself is 50% more                                       |
| 3:00 | **Sixth Soul:** you can have six gatherers, and the next one is free              | **Shared Blood:** your champion gets the gift of every element you have infused a lodge with |
| 6:00 | **Reforge:** turn up to three of your lodges into another type, whenever you like | **Beyond the Limit:** raise one lodge at level 3 to level 4, whenever you like, for free     |

- Reforging is free. Selling the lodge later still gives back half of what was paid. Stormcallers can't be reforged, and nothing can become one.
- A reforged lodge keeps its level and its progress. If its infusion is the new element, the two swap places.
- Level 4 makes units 1.4 times as strong once more. It has no new trick.
- Nothing here gives elements or health at once. Harvest showed why: with 30 of each element at 0:20, it won almost every match.
- Reforge and Beyond the Limit are used later from the lodge's pop-up, so nobody has to pick a lodge within 7 seconds.

## Each Ascension is bigger

| Time | What the powers do for you               |
| ---- | ---------------------------------------- |
| 0:20 | Give a direction, without locking you in |
| 3:00 | Shape the rest of your match             |
| 6:00 | Help to end it                           |

This comes by itself: champions have grown, Commands get more spots, and a Devotion reaches more lodges. If 0:20 still decides too much, make it weaker there first.

## What goes away

Heavy Strike, Rally, Warleader, Might, Unbroken, Harvest, Great Harvest and Mend. Both champions still grow at the second and third Ascension. Stampede stays as the Command of Earth. The effects of Heavy Strike and Rally can be used for Eruption and Sacred Springs, and the Stormcaller's lightning for Sky's Wrath.

## On screen

- **A card is understood in two seconds:** its kind, the element, a name, a picture and one short sentence. No list of advantages and disadvantages.
- During a Command, the road lights up, a counter shows the spots left, and a bar the time. The reach of a spot is visible before and after the tap.
- Spots are easy to hit on a phone: a tap anywhere near the road counts.
- What each player chose is shown in the reveal, and later at your champion's house.

## Notes for building it

- Count what gatherers bring in separately from the resources, in `collectIncome`.
- The random draw needs its own sequence for the match, because each player's own would give them different cards. It must not change any other rolls.
- The cards offered are now different for each player. The enemy's element is only known from the reveal on.
- Placing a spot is a command with a position in whole lane units. Resolve the spots of both players together, as `resolveOrders` does.
- `hasTrick` in `src/sim/tricks.ts` is the place for True Nature and Shared Blood. `BEATS` in the data decides about Unbowed.
- `src/render/effects/clash/powers.ts` shows the chosen powers in the reveal, and must know the new ones.
- Put every number in `src/sim/data` and in testing mode, together with a way to choose the draw.

## Risks

- **Too much to read in 7 seconds.** Cards must be short. If it is still too much, show the drawn cards at the champion's house shortly before.
- **Twin Birth may flood the road** in long matches.
- **Commands may be too much work.** One every minute is meant to be fun. If it feels like a duty, make them rarer and stronger.
- **Specialists may snowball.** The element that already works gets even better. The wheel should hold that back, so keep an eye on Unbowed.
- **Late changes come slowly.** At 6:00, your element rarely changes any more. That is on purpose, but may feel stuck.

## What the test should answer

1. Do you look forward to the choice, and want more than one card?
2. Did you understand why you were offered that element?
3. Was a Devotion as exciting as a Command?
4. Is placing spots fun, and still calm?
5. Did you ever hold back or feel punished because of the timer?
6. Did the cards change how you played afterwards?

For the balance report: how often each card is on the winning side, also by element, with a goal of 40 to 60% for each. A Command whose spots all land by themselves should win a little less often than a Devotion.

## Ideas for later

- One reroll for each match, only for the wild card.
- More forms of Devotion, and Commands for pairs of elements.
- Bringing back Unbroken, whose effect is too good to lose.

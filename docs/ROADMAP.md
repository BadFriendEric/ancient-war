# Roadmap to 1.0

**Version 1.0 is the public beta.** Today's game is version 0.8.1. [DESIGN.md](DESIGN.md) describes the game as it is today, and [PATCH_NOTES.md](../PATCH_NOTES.md) lists what changed in each version.

Items marked **(proposed)** are suggestions that haven't been agreed. Accept, change or delete them.

## The idea

Two tribes fight over one valley, drawing power from fire, water, earth and air. You choose which elements to gather and how to combine them. Your few gatherers learn from their work and bring seeds to a living tree, and what grows there shapes your strategy. Common paths raise a dependable army. Strange ones, planned early, unlock rare powers that can turn the battle.

**What stays:** one road, units that march and fight alone, few and unhurried decisions, a champion for each player, shared moments where the match stops for a choice, and hidden enemy plans.

## Where we are

| Part                | In 0.8                                                                                     | Still open                                                        |
| ------------------- | ------------------------------------------------------------------------------------------ | ----------------------------------------------------------------- |
| **Fights**          | Four elements that beat each other, eight units in three lines, tricks                     | Balance                                                           |
| **Buildings**       | Lodges with three levels and an infusion, eight buildings that do something else, swapping | Upgrades for all buildings. Something to buy late                 |
| **Gatherers**       | Called with an offering, learn, plant seeds, fortify                                       | One gatherer more almost always wins                              |
| **Ascensions**      | The first clash, Devotions, Commands and three wild cards                                  | Stronger Commands, more wild cards, bigger second and third clash |
| **The enemy**       | One scripted opponent with three plans, and a gentle one for new players                   | A harder opponent. Playing against people                         |
| **Information**     | The enemy's tree shows how far its boughs have grown                                       | Scouting, beyond Eagle's Eye                                      |
| **Art and effects** | Beast Cloaks, effects for everything, a calm version                                       | The style may change. Menus and buttons are plain                 |
| **Around a match**  | A start screen, hints in the first match, sound made by code                               | Whether new players manage with the hints. Better sounds          |

## Steps to 1.0 **(proposed)**

Each step is one release with its own patch notes. The order can change, and so can the number of steps. **Agreed:** releases count up in small steps for now, such as 0.8.1 and 0.8.2, because there is still a lot to do before 1.0. Larger numbers wait for larger steps. **Also agreed:** 1.0 includes playing against other people, but only after the gameplay and the art are settled.

| Version  | Theme                       | What it needs                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| -------- | --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **0.6**  | More to build, and clearer  | **Built and kept:** the eight buildings of [BUILDINGS.md](experiments/BUILDINGS.md). The [round of clarity](experiments/CLARITY.md), of which only the lodges are left                                                                                                                                                                                                                                                                                                                  |
| **0.7**  | Your tree, your way         | **Built and kept:** [the sprint](SPRINT-0.7.md) with part 2 of the [Spirit Tree](experiments/SPIRIT-TREE.md), art for the special units, a start screen with hints and a gentle opponent, and sound                                                                                                                                                                                                                                                                                     |
| **0.8**  | Deeper upgrades and summons | **Built and kept:** [infusions for every building](SPRINT-0.8.md). [Calling gatherers and the tree menu](experiments/TREE-MENU.md) are built. [Seeing the fight](#seeing-the-fight) is done. [The ritual circle](experiments/RITUAL.md) is built and kept. All four [champion forms](experiments/CHAMPION-FORMS.md) are built, and wait for a second playtest. Step 2 of [POWERS.md](experiments/POWERS.md), and the second and third clash of [ASCENSION.md](experiments/ASCENSION.md) |
| **0.9**  | Playing against people      | A server that runs the match and sends each player only their own view, a way to find an opponent, and an answer to lost connections                                                                                                                                                                                                                                                                                                                                                    |
| **0.10** | Ready for strangers         | Balance, once the rules have settled. What the first hints and the gentle opponent leave open, a harder opponent, a confirmed art style, and tests on real phones                                                                                                                                                                                                                                                                                                                       |
| **1.0**  | Public beta                 | Fixes from people who have never seen the game                                                                                                                                                                                                                                                                                                                                                                                                                                          |

**1.0 is ready when (proposed):**

- Someone new understands the wheel, gatherers and lodges without help, and wants a second match.
- No card, unit or plan wins far more often than the rest.
- Two people can play each other from start to finish without trouble.
- It runs smoothly on an ordinary phone, and in a desktop browser.
- Its look is finished enough that nothing is an obvious stand-in.

### What to do next

Infusions are on the live page, and the owner is happy with them. The order from here:

1. **[Calling gatherers and the tree menu](experiments/TREE-MENU.md)** (built, not played yet). Clearer screens, without new rules.
2. **[Seeing the fight](#seeing-the-fight)** (done). The owner keeps all of it, from the new land to readable fights, details on demand and longer ranges.
3. **[The ritual circle](experiments/RITUAL.md)** (built and kept, with its first three creatures), so that there is always something worth buying late. **[Champion forms](experiments/CHAMPION-FORMS.md)** (all four are built, waiting for a second playtest) and new units come after it.
4. **More buildings that build up to something,** from the [second round of buildings](experiments/BUILDINGS.md#second-round). **(proposed)**
5. **A round of balance,** once these have settled. **(proposed)**

Watching new players, and fixing where they get stuck, goes on beside all of it.

**Right after champion forms, and before number 4: [comebacks, the auction and the Elder](experiments/COMEBACKS.md).** The owner agreed to the first two, and the numbers are first guesses. The Elder is **(proposed)**.

**The next art style is [Inked Beasts](art/INKED-BEASTS.md) (IB):** soft, chunky beasts with dark outlines, on a bright island. The owner chose it from mockups, and an art session works on it beside everything else. Until it is released, [anything new is drawn in Beast Cloaks 2](art/ART.md#which-style-to-use). Beast Cloaks 3 is archived.

### After infusions

The owner played two matches, won one and lost one, and found them fun. What they said:

- **Liked:** more to spend elements on, infusing as a simple choice with real depth, more interesting fights, the pacing, and the timing of the Ascensions.
- **Calling a gatherer and the menu of the tree are confusing.** See [TREE-MENU.md](experiments/TREE-MENU.md).
- **The fight is still hard to see,** mostly late in a match.

### Seeing the fight

**All of it is built, and the owner keeps it.** [SEEING-THE-FIGHT.md](experiments/SEEING-THE-FIGHT.md) describes it: a deeper road on a plateau, where everyone has a row of their own, and all eight plots in one row below the cliff. Levels of a unit usually keep about the same body size.

What the owner said:

- **Size and overlap** are probably a large part of the problem.
- **The screen may need a rework of sizes and places.** Some things can shrink a lot. Many games are readable at smaller scales, but ours must stay playable on a phone. The next few sprints are for the desktop browser.
- **Sizes should follow what players should look at.** The sites look great, but could take up less space. Gatherers could be slightly larger, because moving them is one of the most important actions, and they sometimes feel insignificant.
- **Pictures keep their level of detail.** The owner doesn't expect sizes to change dramatically.

What we know:

- **The number of units alone may not explain it.** In automated matches, the busiest moment typically has 22 units on the road, counting both players, and 70 at most. Look at real late moments first.
- **A small picture can keep a large area to tap.**
- **Frenzy's fire at the feet of your own units looks like burning.**
- **Fewer units would not solve the memory that new art needs.** That depends on how many different units and levels there are. They would help with drawing, though: with 60 units and the processor slowed 4 times, a whole match ran at about 34 frames per second.
- **Settle the sizes before a whole set of new art is painted.**

### After version 0.7

The owner played a full match and is happy with the state of the game. What they said:

- **Too many elements late, and too little to spend them on.** All plots were full, and only selling a building made room for a new one. Few new buildings were worth that.
- **The ritual circle will help.**
- **All buildings should be open to infusions,** like the basic lodges. An element gives the same gift everywhere: Fire always burns. So finding a pair that fits well feels like your own clever idea. The owner likes this rule, but stays open to a better one.
- **Deeper upgrades and more synergies** should lead to sharper moments of power.
- **Creative strategies must stay accessible.** The game should not turn into copying the one best plan.
- Spending well late in a match is a skill, and may stay one.
- **Sound is a lovely addition, but the sounds themselves are poor.** Better ones wait until a later phase.

**Measured:** the best late plan is indeed to replace special lodges with basic ones at level 3. Two players had the same six basic lodges at level 3, and two more plots that differed. Both started at 3:05 and bought nothing. Against two more basic lodges at level 3, with 60 matches for each row:

| On the two plots      | Wins |
| --------------------- | ---- |
| Stormcallers          | 100% |
| Spirit Healers        | 13%  |
| Basic lodges, level 2 | 8%   |
| Ash Hounds            | 4%   |
| Moss Rams             | 1%   |
| Hawk Riders           | 0%   |

Two levels make a unit almost four times as strong, counting health and damage together. Special lodges have no levels, so they fall behind. Real players combine and time them better than this test does, but the gap is probably too large to close that way.

**Ideas for it (proposed):**

- **[Every building can be infused](experiments/INFUSIONS.md)** (agreed). What a building does decides who gets it: those it sends out, those it helps, or its own strike. New gifts care about how a unit fights, so that the best one depends on your strategy.
- **[A level 3 for special lodges](experiments/SPECIAL-TRICKS.md)** comes later, with one great trick for each of the four units. The owner loves the four ideas.
- **Synergies come from simple, shared words,** such as burning, healing or falling. An upgrade says in one line what it works with, so that players can find combinations by reading, not by looking them up.
- **No plan should be best against everything.** The balance report can check this, as it does for playstyles now.

## Known problems

From the balance report of 0.7, mostly with 200 matches for each pair of plans. Scripted opponents play them, so people may do better or worse with each.

- **Special lodges fall behind late,** see [above](#after-version-07). With infusions, only Spirit Healers keep up, and with Earth they win too often. See [INFUSIONS.md](experiments/INFUSIONS.md#what-was-built).
- **One more gatherer than the enemy wins 88%** of even matches.
- **Fire is the strongest bough of the tree.** It wins 62 to 84% against the others. Earth is the weakest, with 20 to 42%.
- **Earth is the weakest opening.** It wins 32 to 43%.
- **Some buds are uneven.** When only one player has them, Spoils, Tailwind, Thunder and the Stormcaller win about 70%. Calm Blood, Long Arms, Return of the Tide, Wall of Ancestors and Echo win about 30 to 35%.
- **Commands with Water or Earth win too rarely:** 34 and 37%.
- **Different playstyles still share about half of their tree,** though mostly not the great buds.
- **Every plot is full after about 5 minutes.** After that, only levels, swaps and seeds are left. At the end, players typically have more than 550 elements unspent.

Balance waits until the rules have settled. These are here so that nobody has to find them again.

## Risks

- **Too much to manage.** Up to six gatherers, each with its own experience, could become busywork.
- **Too much to read.** Tricks, Devotions, infusions and Commands meet on one road. New things have to be recognised at once.
- **Snowballing.** Gatherers who work faster also pay for more gatherers. About 36% of automated matches are won by whoever was hit first. It was 41% before units from afar reached further.
- **One best plan.** More choices also mean more chances that one is clearly best.
- **A flooded road.** Units that push back or protect others may also freeze the front line.
- **Two moving targets.** If rules and art style change at the same time, work gets thrown away. Settle one before polishing the other.

## Later

Agreed, but not planned for a certain version:

- [ ] **Longer formats: 20 and 30 minutes,** next to today's 10. This needs more than a longer clock: defence, costs and Ascensions must also scale.
- [ ] **More evolutions.** Something unique for every pair of elements, and fortifying effects that depend on who does it.
- [ ] **Two choices for each level of a lodge,** so that players combine upgrades in their own way. The infusion at level 2 is a first step.
- [ ] **More units, from very cheap to very expensive.** You then choose between many small ones and saving up for a big one.
- [x] **A skill tree within a match.** It is now the experiment in [SPIRIT-TREE.md](experiments/SPIRIT-TREE.md).
- [ ] **How units are bought.** Buildings that send out units show the idea well for now. Paying for units directly could come back later.
- [ ] **Choosing or customising a tribe.** For now, both tribes have the same units and upgrades. Later, players could pick or shape their tribe, which changes the upgrades they can get.
- [ ] **A champion tied to an element.** The champion stays neutral until the theme and mechanics are more settled.

### New units, summons and champions

The next big step after the Spirit Tree has been played, now under way. [Armies with a front and a back](experiments/POSITIONING.md) and the four special units are built and kept, and a match now opens up in chapters, in which buildings can be swapped. The ritual circle is built and kept with three of its six creatures. The owner calls it 10/10 and wants more creatures later, but not yet. They are part of [new units, a ritual circle and champion forms](experiments/NEW-UNITS.md), one step at a time.

### Focus on a decision

The owner wants to try a picture that gets slightly darker and moves slightly closer while a menu is open. [FOCUS.md](experiments/FOCUS.md) describes the experiment. It is small and changes no rules, so it can be built whenever a session is free.

### Combat feel

**All of it is built,** and the last part waits for a verdict from playing. It only changes the picture. [COMBAT-FEEL.md](experiments/COMBAT-FEEL.md) describes damage numbers that land like a blow, better health bars, a way to fall for each unit, a cheer, and castles that suffer.

### Battle numbers

The owner wants **totals of what each building has done**, as tower defence games such as Bloons TD show for each tower. The numbers that rise in a fight are now part of [combat feel](#combat-feel). This is the second half, for after the [new positions](experiments/POSITIONING.md), because they change who does damage.

Agreed:

- **Totals don't only count damage.** They also show damage absorbed and health healed. Otherwise a lodge of Stone Bearers would look useless beside one of Tide Spears.

**(proposed)**

- **Each lodge shows in its panel** what all its units did: damage dealt, damage absorbed, health healed and enemies defeated. Units don't remember their lodge yet, so the simulation needs that.
- **Powers and buds of the tree** count as well, such as the damage of a Command or the extra units of Twin Birth.
- **The full comparison comes after the match:** your best lodge, your biggest hit, and what was worth its price. During a fight it would only distract.

What to keep in mind:

- Totals belong to their owner. During a match, the enemy's view must never include them, because they give away hidden buildings. After the match, they could be shown for both.
- Count in the simulation, in whole numbers, and let no rule use the totals. `done` of a hut and `hutWork.ts` are the start.

### Sound

Version 0.7 has a first version, all of it made by code. [DESIGN.md](DESIGN.md#sound-proposed) has its direction. The owner likes having sound, but finds the quality poor. **Agreed:** better sounds wait until a later phase. A friend of the owner may be able to give feedback, with `mockups/sounds.html`. Single sounds can be changed or replaced by recordings without touching anything else.

### Rare elements

Rare elements are fusions of two basic ones. A gatherer with enough experience in both could learn to gather one.

| Rare element | Fusion of       | Suggested character          |
| ------------ | --------------- | ---------------------------- |
| Lightning    | Fire and Air    | Sudden damage to many units  |
| Growth       | Earth and Water | Healing, and units that last |
| Magma        | Fire and Earth  | Slow, crushing force         |
| Ice          | Water and Air   | Slowing the enemy            |
| Steam        | Fire and Water  | Hiding and confusion         |
| Sand         | Earth and Air   | Speed and wearing down       |

Start with **Lightning and Growth**. Together they use all four basic elements, and they reward opposite plans. **(proposed)**

**Not decided: how a rare element is gathered.** Some options:

- **Shards:** one every 20 seconds or so. Recipes cost one to three, so you count stones and not a sixth number.
- **A steady stream:** like a basic element, but slower.
- **The gatherer is the resource:** nothing is gathered. A rare recipe uses up the gatherer instead.

### First rare units and upgrades **(proposed)**

The Stormcaller is in the game already, but costs only basic elements. The recipes below are for when rare elements exist.

| Name        | Kind    | Recipe                  | What it does                                               |
| ----------- | ------- | ----------------------- | ---------------------------------------------------------- |
| Stormcaller | Unit    | 100 Lightning, 100 Air  | Slow attacks that jump between several enemies             |
| Grove Giant | Unit    | 100 Growth, 150 Earth   | Very tough, and heals the units around it                  |
| Storm Heart | Upgrade | 75 Lightning, 100 Water | Your Wind Slingers attack faster for the rest of the match |

Storm Heart needs Water, which a Lightning plan otherwise neglects. Awkward recipes like this are where unusual strategies come from.

**All recipes are visible from the start. (proposed)** Winning should come from planning, not from having looked up a secret.

### Ideas to come back to

Liked, but not agreed or designed yet:

- **Recovering from mistakes.** Moving evolved gatherers freely is a first step.
- **More powers that depend on how you played.** The first ones are built. These ideas are left:
  - _Wildfire_ (Fire, always on): the champion's attacks also hit enemies near the target.
  - _Tidewave_ (Water, with a button): pushes nearby enemies back.
  - _Stoneskin_ (Earth, with a button): nearby units take half damage for 5 seconds.
  - _Tailwind_ (Air, always on): the champion marches and attacks faster.
- **A wild site** by the river, where gatherers learn faster but can be attacked. Home stays safe.
- **More roles for evolved gatherers:** march as a hero, teach others, become an elder who helps the whole village, or scout the enemy's buildings.
- **Other ways to unlock things:** fusing two buildings, giving up an element for the whole match, protecting a slow ritual, or a deed in battle.

**New kinds of units,** soon. The owner finds the units of lodges nice, but too alike after a while, apart from their element, armour and weapons. The beasts of the Beast Nest feel uniquely powerful. New units should behave and look as different as they do.

Ideas for **plots and new buildings**, next to those in [BUILDINGS.md](experiments/BUILDINGS.md):

- **Two kinds of plots.** Village plots near your castle hold lodges and economy buildings. Road posts hold structures that affect the road beside them, so only there does the position matter.
- **Units that join the road beside their lodge.** Plots further forward would then need a real risk.
- **Bonuses for groups** of the same unit, first for Ember Dancers.

#### Swings in a match

The owner would like more back and forth in a match. It is a topic of its own, set aside until after the ritual circle. In automated matches, the front line crosses the middle about three times. With the new ranges it crosses slightly more often, but fewer matches are turned around: 36% are won by whoever was hit first, and it was 41%. **[COMEBACKS.md](experiments/COMEBACKS.md) is the plan that came out of this:** a comeback at 30% health, an auction for a spirit, and later the Elder as a way to win. It grew out of _Last stand_, _The river wakes_ and _The secret offering_ below.

All ideas for **comebacks and tension**:

- **Shared events**
  - _The river wakes:_ an announced spirit at the bridge attacks both sides, and the final blow earns a prize.
  - _Changing winds:_ every minute the valley strengthens one element's units. The next two are always shown.
  - _The secret offering:_ the match stops and both players secretly offer elements. The higher offer wins a boon, and both are spent.
  - _Nightfall:_ all units do more damage in the last 90 seconds.
- **Help when behind.** Choose only one, or being behind becomes the best plan.
  - _Last stand:_ once per player, when a base first drops below half health, enemies are pushed back to the river.
  - _Long supply lines:_ units weaken the further they are from home.
  - _Embers of the fallen:_ lost units return a little of their elements.
- **More to decide late**
  - _The great work:_ a huge visible project that nearly wins the match when finished.
  - _Burn the village:_ sacrifice a building for a burst of its units.
  - _Stances:_ tell the army to hold, push or guard, with a long cooldown.

### Older ideas

**Damage to other buildings.** Let units damage and destroy buildings other than the base, such as production buildings and defenses.

**Overrun buildings.** Buildings that the enemy has passed could stop working until the enemy is pushed back. This makes the choice of plot matter, but also helps whoever is already winning. To balance it, plots near the front could have an advantage, such as units that arrive sooner.

**One powerful fighter.** Instead of deploying many units, the player buys upgrades for a single, very powerful fighter who is always in battle with the opponent's. This would replace the unit and counter system, not add to it. The economy could stay. The champion tests part of this idea.

**A screen about your own land.** The valley screen is the first step: it shows your land and the whole road. Later, you could see threats only as they approach, and the enemy base only after enough scouting.

**Luck as a stat.** Let players invest in luck, alongside economy and army. It could shift damage rolls or add critical hits.

**Deciding a match on time.** Options for deciding a match when time runs out, to replace the current rule:

- **Combined score:** a formula using remaining resources, remaining base health and possibly other values.
- **Chosen win condition:** picked at the start of the match, such as most base health remaining or most resources gathered.

## Questions for you

1. **Should a 5-minute match come back** beside the one of 10 minutes?

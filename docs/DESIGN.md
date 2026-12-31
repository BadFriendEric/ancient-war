# Ancient War (working title)

This describes the game as it is today. [ROADMAP.md](ROADMAP.md) is the plan for the next version, and [PATCH_NOTES.md](../PATCH_NOTES.md) lists what has changed.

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
2. Short preparation phase to set an opening plan. **(proposed: skip in v1)**
3. Both players start equal. A countdown of 5 seconds opens the match, in which each sends their first gatherer to an element.
4. Production buildings spawn units, each on its own timer. Units march and fight automatically.
5. A base falls, or time runs out after 10 minutes. In v1, if both bases are still standing when time runs out, the player with the most base health remaining wins. Equal base health is a draw. **(proposed)** Both bases falling at the same moment is also a draw.

## Match phases

Timed events that both players share give a match its shape. They are a tool we can use more.

1. **Opening:** the first 20 seconds, before champions. Economy and the first lodge.
2. **First [Ascension](#ascensions):** at 20 seconds, both champions march out.
3. **Second Ascension:** at 3 minutes, both champions grow stronger.
4. **Third Ascension:** at 6 minutes, they grow once more.

## Combat and pacing

- One lane, fully automated. Units move along a single line, and only their distance along it matters.
- **No global waves and no march command.** Each building produces on its own timer, so encounters vary with what was built and when.
- Units attack the closest enemy in range, and march when nothing is in range. They attack the base only when no enemy unit is in range.
- Each element beats one other, and does double damage to its units. See [the wheel](#the-wheel).
- Luck: in v1, each hit's damage varies by up to 10% either way.
- In v1, only units and bases can be damaged or destroyed. Other buildings cannot.
- **(proposed)** Late-game escalation so that every match ends.

### The wheel

**Water beats Fire, Fire beats Air, Air beats Earth, and Earth beats Water.**

- Every unit has one element, which never changes. Champions and bases have none.
- There is no extra protection the other way round, only double damage for the one who beats the other. **(proposed)**

### Units

Each unit has its own character. These are the numbers at level 1. **(proposed)**

| Unit         | Element | Lodge sends one every | Health | Damage | Attacks every | Reach | Crosses the road in | Character                        |
| ------------ | ------- | --------------------- | ------ | ------ | ------------- | ----- | ------------------- | -------------------------------- |
| Ember Dancer | Fire    | 11 s                  | 60     | 10     | 1 s           | 3%    | 19 s                | Fast, frequent and weak          |
| Wind Slinger | Air     | 32 s                  | 55     | 11     | 1.1 s         | 16%   | 29 s                | Fragile, but hits from far away  |
| Stone Bearer | Earth   | 24 s                  | 240    | 12     | 1.5 s         | 3%    | 50 s                | Slow and very hard to kill       |
| Tide Spear   | Water   | 24 s                  | 100    | 38     | 3 s           | 5%    | 33 s                | One heavy hit, then a long pause |
| Stormcaller  | Air     | 32 s                  | 200    | 80     | 2 s           | 10%   | 31 s                | Hits three enemies at once       |

## Economy

There are four elements. They pay for everything, and they decide which units beat which.

| Element | Character             | Where it is gathered |
| ------- | --------------------- | -------------------- |
| Fire    | Damage, aggression    | Ember vents          |
| Water   | Healing, endurance    | A spring             |
| Earth   | Toughness, protection | Standing stones      |
| Air     | Range, speed          | A windy ridge        |

- All four come in slowly by themselves, at 0.5 per second, even where nobody gathers. **(proposed)**
- A lodge costs 100 of its own element, the same for all four. **(proposed)** So where your gatherers work decides which army you can afford.
- The Stormcaller's lodge costs 240 Air and 180 Fire, and has to be [unlocked](#evolving). **(proposed)**
- You pay for buildings only. Units are then free. This may be revisited later.
- Each player has eight plots and chooses which one to build on. Plots don't differ yet.
- Buildings can be sold for half of what was paid for them. Units already on the lane stay.

### Levels

- Every lodge except the Stormcaller's has three levels.
- Each level multiplies the health and damage of its units by 1.4. **(proposed)**
- **Level 2 infuses the lodge with a second element.** You choose one of the other three, once for each lodge, and pay 100 of it. It gives the units a **gift**, the same for every unit. Their own element doesn't change. **(proposed)**

| Infused with | Gift                                                             |
| ------------ | ---------------------------------------------------------------- |
| Fire         | **Kindle:** hits burn for half their damage again over 3 s       |
| Water        | **Wellspring:** heals 3% of its full health each second          |
| Earth        | **Stone Skin:** takes 25% less damage from everything            |
| Air          | **Twin Blades:** each attack hits one more enemy                 |

- **Level 3 teaches the units their own great trick,** and costs 100 of both elements. **(proposed)**

| Unit         | Great trick                                                                        |
| ------------ | ---------------------------------------------------------------------------------- |
| Ember Dancer | **Last Blaze:** explodes when it falls, for 1.5 times its damage to enemies nearby |
| Wind Slinger | **Whirlwind:** every fourth throw pushes its targets back by 2% of the road        |
| Stone Bearer | **Living Wall:** your other units nearby take 25% less damage                      |
| Tide Spear   | **Riptide:** hits the three closest enemies                                        |

- "Nearby" is 5% of the road in both directions.
- Burning doesn't stack: a new hit starts it again if it is at least as strong. Several Living Walls don't stack either, and none protects itself.
- Last Blaze ignores the wheel, hurts champions but not bases, and can set off other explosions.
- Whirlwind doesn't move champions. Twin Blades adds to Riptide, so such a Tide Spear hits four enemies.
- Each trick has its own effect. Last Blaze and Living Wall show exactly how far they reach.
- A new level takes effect at once. The unit in progress comes out at the new level, and units already on the road keep theirs.
- Selling returns half of everything paid, and the Earth upgrade that makes buildings cheaper also applies to levels.
- Both players see the level of every unit, but not of the enemy's buildings.

### Gatherers

- You start with one gatherer and can have five at most.
- You also start with 60 of each element. **(proposed)** You choose where the first gatherer starts, during the countdown or later.
- Each gatherer brings in 2 per second. **(proposed)**
- **You call a new gatherer with an offering** at the great lodge: 75 of every element, and 15 more each time. **(proposed)** The upgrade that makes buildings cheaper doesn't apply.
- They wait beside the lodge, bringing in nothing, until you send them. Their first walk takes no time.
- Moving a gatherer is free, but it walks for 5 seconds and brings in nothing meanwhile. So changing your plan has a small price, and planning ahead avoids it. Someone who is still walking can turn around, and then needs the full 5 seconds again.
- **Gatherers learn.** Each one gains 1 experience in an element for each second it gathers it, and none while walking. It keeps what it learned when it moves.
- With 50 experience a gatherer collects that element 10% faster, and with 100 it collects 20% faster. Experience stops at 100.

### Evolving

Numbers in this section are first guesses. **(proposed)**

- A gatherer with 100 experience in an element is **ready**. It can go to the **great lodge** in your village and evolve, or keep working and learn a second element first.
- You choose one of two upgrades: one for the economy and one for the army.

| Experience | Economy upgrade                                 | Army upgrade                                  |
| ---------- | ----------------------------------------------- | --------------------------------------------- |
| 100 Fire   | This gatherer collects Fire twice as fast       | Your units do 10% more damage                 |
| 100 Water  | Your other gatherers gain experience 50% faster | Your units heal 1% of their health per second |
| 100 Earth  | Buildings cost 15% less                         | Your units have 10% more health               |
| 100 Air    | Your gatherers walk between places at once      | Your units march 15% faster                   |
| 100 Fire and 100 Air | This gatherer collects Fire and Air both at once, at either site | Unlocks the Stormcaller |

- The gatherer walks to the lodge for 5 seconds and evolves for 20. It gathers nothing meanwhile, and this can't be cancelled. The lodge is busy from the moment you choose.
- Then the upgrade takes effect for the rest of the match, also for units already on the road. The gatherer walks back to its site. While it evolves, you can already choose another site for afterwards.
- Each gatherer evolves once, and you can take each upgrade once.
- A gatherer with both Fire and Air is offered only the two mixed upgrades, until both are taken.
- With any other two elements learned, a gatherer is offered the upgrades of the site where it works. If it works at a third site, it is offered those of the element it learned last.
- "Your units" doesn't include the champion. Bonuses multiply each other.
- When a gatherer finishes evolving, your castle flares in the elements it had learned, and a pennant with those elements stays between the towers. Both players see this on both castles. It doesn't say which upgrade was chosen, and nothing else about your gatherers can be seen.

### Fortifying

- Someone who has evolved can help in one of your buildings instead of gathering. They walk there for the usual 5 seconds.
- The building works 50% faster. **(proposed)** The unit it is working on keeps its progress.
- Each building has room for one. They gather and learn nothing there.
- You can call them back or send them to another building at any time. If the building is sold, they walk back to their last site.

### The Stormcaller

- It attacks every 2 seconds, and each attack hits the three closest enemies in range. It has 200 health and does 80 damage to each. **(proposed)**
- It is an Air unit: strong against Stone Bearers, and weak to Ember Dancers.

## Champion

- Each player has one champion, a strong unit that marches and fights on its own. It has no element.
- It arrives at the first Ascension. When it dies, it returns to its base after 20 seconds, as strong as before.
- It has nothing to buy. It only gets stronger through Ascensions.

### Ascensions

- Three times per match, at 0:20, 3:00 and 6:00, the match stops completely and the champions clash. The pause always takes equally long: 3 seconds of clash, 7 to choose one of three powers, and 1.5 in which both choices are shown.
- You can change your choice until time runs out. If you don't choose, chance does.
- Nobody wins the clash. Both champions grow by the same amount at the second and third: 600 more health and 20 more damage, as much as they arrive with. **(proposed)**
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

- A reforged lodge keeps its level and progress. If its infusion is the new element, the two swap places. Stormcallers can't be reforged, and nothing can become one.

#### Planned next **(proposed)**

- **Stronger Commands:** choosing the Command of your element again gives five spots, and then seven.
- **A second wild card for each Ascension,** with chance picking one of the two for both players: Generous Land, Shared Blood and Beyond the Limit.

## Screen

- The whole screen is one place: a valley with your castle on the left, the enemy's on the right and one road between them. A river with a bridge marks halfway.
- It has two areas. The **war grounds** are the eight plots beside the road, around the battle, two of them across the river. The **gathering grounds** are a separate meadow with a site for each element and the great lodge.
- Each site shows its gatherers, how many there are, and how many are on their way. A thin bar shows how close the best one still learning is to 100 experience.
- A seed floats above a gatherer who is ready to evolve, in the colours of what it can evolve in. One who has evolved carries the sign of its upgrade's elements on its back.
- The great lodge stands beside the gathering sites, because gatherers go there to evolve. It shows a bar while someone evolves. Tapping it shows all upgrades and which ones you have.
- You direct each gatherer yourself: tap one, then the site where they should work. This also works while they walk. A selected gatherer has a ring and an arrow, and the sites they can go to light up.
- Selecting a gatherer also shows their name, a bar for each element they know something about, and their two upgrades if they are ready. The names are only for show.
- After selecting someone who has evolved, you can also tap one of your buildings to send them there. A totem then stands at its door. Tap the building to see who helps, or tap the helper directly.
- Where several stand close together, a tap picks the nearest one. Tapping the same spot again picks the next.
- You call a new gatherer by tapping the great lodge. They are selected at once, so your next tap can be their site.
- Tapping a place on your land opens its options next to it.
- Every level of a unit and its building has its own look, for both players. Units of different levels stand in separate groups.
- Tapping a building shows its level, the price of the next one, and what it can do.
- Buildings the enemy has passed are only scenery for now. Nothing happens to them.
- The champion's house stands between your castle and the gathering grounds, and shows its health. Tapping it shows how strong your champion is and which powers it has.
- During an Ascension, the clash fills the screen and the three cards stand in front of it. Each shows its kind, its element, a picture and one short sentence.
- While you place the spots of a Command, the road lights up. Hold and slide to see the reach before letting go. Slide away from the road to cancel.
- A bar at the top shows how far each side has pushed, even during an Ascension.

## Information

- Visibility of the opponent is limited at the start.
- Players can invest to see more, at the cost of economy or army.

In v1, before scouting exists, a player sees the enemy's units on the lane, base health and pennants, but not their elements, gatherers or buildings.

## Player actions

- Call gatherers, or move them between sites
- Send a gatherer who is ready to evolve
- Send an evolved gatherer to help in a building
- Build or sell production buildings, on a plot of your choice
- Raise the level of a building, and choose its infusion
- Build a defense
- Invest in visibility
- Choose a power at each Ascension
- Use a Command and place its spots (cooldown)
- Reforge a building, after choosing that wild card

## v1 scope **(proposed)**

- One map, one lane, two bases
- One AI opponent
- Four elements for buildings
- One champion per player, who grows at three Ascensions
- Four units, one for each element, that beat each other in a circle
- One production building per unit, one defense, one scouting upgrade
- Three powers to choose from at each Ascension: a Devotion, a Command and a wild card
- One 10-minute format
- Simple art. Shapes stand in where there is none yet

## Not in v1

Online PvP, skill trees, multiple lanes, factions, extra time formats, final art and audio.

## Future ideas

### More powers

One reroll per match for the wild card, more forms of Devotion, and Commands for pairs of elements. Unbroken, which let a champion get back up once each life, had an effect worth bringing back.

### Damage to other buildings

Let units damage and destroy buildings other than the base, such as production buildings and defenses.

### Overrun buildings

Buildings that the enemy has passed could stop working until the enemy is pushed back. This makes the choice of plot matter, but also helps whoever is already winning. To balance it, plots near the front could have an advantage, such as units that arrive sooner.

### One powerful fighter

Instead of deploying many units, the player buys upgrades for a single, very powerful fighter who is always in battle with the opponent's. This would replace the unit and counter system, not add to it. The economy could stay. The v1 champion tests part of this idea.

### A screen about your own land

The valley screen is the first step: it shows your land and the whole road. Later, you could see threats only as they approach, and the enemy base only after enough scouting.

### Luck as a stat

Let players invest in luck, alongside economy and army. It could shift damage rolls or add critical hits.

### Deciding a match on time

Options for deciding a match when time runs out, to replace the v1 rule:

- **Combined score:** a formula using remaining resources, remaining base health and possibly other values.
- **Chosen win condition:** picked at the start of the match, such as most base health remaining or most resources gathered.

## Platform and visuals

- Browser first, with a possible mobile port. Design for touch and small screens.
- Landscape layout.
- Leaning 2D.
- Cartoon tribal art style, called Beast Cloaks. See [ART.md](art/ART.md).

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

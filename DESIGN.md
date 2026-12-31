# Ancient War (working title)

This describes the game as it is today. [DESIGN-V2.md](DESIGN-V2.md) is the plan for the next version, and [PATCH_NOTES.md](PATCH_NOTES.md) lists what has changed.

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
3. Both players start equal and choose what to collect.
4. Production buildings spawn units, each on its own timer. Units march and fight automatically.
5. A base falls, or time runs out after 10 minutes. In v1, if both bases are still standing when time runs out, the player with the most base health remaining wins. Equal base health is a draw. **(proposed)** Both bases falling at the same moment is also a draw.

## Match phases

Timed events that both players share give a match its shape. They are a tool we can use more.

1. **Opening:** the first 20 seconds, before champions. Economy and first buildings.
2. **First [Ascension](#ascensions):** at 20 seconds, both champions march out.
3. **Second Ascension:** at 3 minutes, both champions grow stronger.
4. **Third Ascension:** at 6 minutes, they grow once more.

## Combat and pacing

- One lane, fully automated. Units move along a single line, and only their distance along it matters.
- **No global waves and no march command.** Each building produces on its own timer, so encounters vary with what was built and when.
- Units attack the closest enemy in range, and march when nothing is in range. They attack the base only when no enemy unit is in range.
- Each unit type counters one other, doing double damage to it: ranged beats melee, melee beats anti-armor, anti-armor beats armored, armored beats ranged.
- Luck: in v1, each hit's damage varies by up to 10% either way.
- In v1, only units and bases can be damaged or destroyed. Other buildings cannot.
- **(proposed)** Late-game escalation so that every match ends.

### Units

Each unit has its own character. These are the numbers at level 1. **(proposed)**

| Unit        | One every | Health | Damage | Attacks every | Reach | Crosses the road in | Character                        |
| ----------- | --------- | ------ | ------ | ------------- | ----- | ------------------- | -------------------------------- |
| Melee       | 18 s      | 85     | 10     | 1 s           | 3%    | 19 s                | Fast, cheap and weak             |
| Ranged      | 24 s      | 55     | 7      | 1.1 s         | 16%   | 29 s                | Fragile, but hits from far away  |
| Armored     | 36 s      | 350    | 10     | 1.5 s         | 3%    | 50 s                | Slow and very hard to kill       |
| Anti-armor  | 24 s      | 100    | 38     | 3 s           | 5%    | 33 s                | One heavy hit, then a long pause |
| Stormcaller | 32 s      | 200    | 80     | 2 s           | 10%   | 31 s                | Hits three enemies at once       |

## Economy

There are four elements. They stand for what a thing is like, not what it is made of, so a recipe can be guessed before it is learned.

| Element | Character             | Where it is gathered |
| ------- | --------------------- | -------------------- |
| Fire    | Damage, aggression    | Ember vents          |
| Water   | Healing, endurance    | A spring             |
| Earth   | Toughness, protection | Standing stones      |
| Air     | Range, speed          | A windy ridge        |

- Every building has a recipe of two or more elements:

| Building   | Recipe              | Total |
| ---------- | ------------------- | ----- |
| Melee      | 40 Fire, 20 Earth   | 60    |
| Ranged     | 80 Air, 40 Fire     | 120   |
| Armored    | 90 Earth, 50 Water  | 140   |
| Anti-armor | 60 Water, 40 Air    | 100   |
| Stormcaller | 240 Air, 180 Fire  | 420   |

- Each building sends out units at its own pace, and units that take longer are stronger. The Stormcaller's has to be [unlocked](#evolving).
- You pay for buildings only. Units are then free. This may be revisited later.
- Elements don't counter each other. They decide what you can afford, and unit types decide who wins. **(proposed)**
- Each player has eight plots and chooses which one to build on. Plots don't differ yet.
- Buildings can be sold for half of what was paid for them. Units already on the lane stay.

### Levels

- Every building except the Stormcaller's has three levels. You start with cheap units early, and raise their buildings during the match.
- Level 2 costs the recipe again, and level 3 twice the recipe. **(proposed)**
- Each level multiplies the health and damage of its units by 1.4. **(proposed)**
- Each level also teaches the units a **trick**. A unit at level 3 has both. **(proposed)**

| Unit       | Level 2                                                           | Level 3                                                                          |
| ---------- | ----------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| Melee      | **Kindle:** hits burn for half their damage again over 3 s        | **Last Blaze:** explodes when it falls, for 3 times its damage to enemies nearby |
| Ranged     | **Twin Blades:** hits the two closest enemies                     | **Whirlwind:** every fourth throw pushes its targets back by 2% of the road      |
| Armored    | **Stone Skin:** takes half damage from units that count as ranged | **Living Wall:** your other units nearby take 25% less damage                    |
| Anti-armor | **Undertow:** each hit adds 4% of the target's full health        | **Riptide:** hits the three closest enemies                                      |

- "Nearby" is 5% of the road in both directions.
- Burning doesn't stack: a new hit starts it again if it is at least as strong. Several Living Walls don't stack either, and none protects itself.
- Last Blaze ignores counters, hurts champions but not bases, and can set off other explosions.
- Undertow also works on champions, but not on bases, and counters don't double its share. Whirlwind doesn't move champions.
- Each trick has a simple sign: flames on burning units, a ring of stone for Stone Skin, a green road around a Living Wall, and short flashes for the others. They are stand-ins.
- A new level takes effect at once. The unit in progress comes out at the new level, and units already on the road keep theirs.
- Selling returns half of everything paid, and the Earth upgrade that makes buildings cheaper also applies to levels.
- Both players see the level of every unit, but not of the enemy's buildings.

### Gatherers

- You start with one gatherer and can have five at most.
- You also start with 60 of each element. The first gatherer starts at Fire. **(proposed)**
- Each gatherer brings in 2 per second. **(proposed)**
- A new gatherer costs the element it will gather: 100, then 150, 200 and 250. **(proposed)** It starts work at once.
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

- It attacks every 2 seconds from as far as a ranged unit, and each attack hits the three closest enemies in range. It has 200 health and does 80 damage to each. **(proposed)**
- It counts as ranged: strong against melee, and weak against armored.

## Champion

- Each player has one champion, a strong unit that marches and fights on its own. It has no counter.
- It arrives at the first Ascension. When it dies, it returns to its base after 20 seconds, as strong as before.
- It has nothing to buy. It only gets stronger through Ascensions.

### Ascensions

- Three times per match, at 0:20, 3:00 and 6:00, the match stops completely. Players have 5 seconds to choose one of three powers. If one doesn't choose, a random power is picked for them.
- Once both have chosen, both choices are shown for a moment and the match continues.
- Both champions grow by the same amount at the second and third: 600 more health and 20 more damage, as much as they arrive with. **(proposed)**
- There is always an ability to use with a button, a passive that always works, and a **wild card** that works once, immediately. The wild cards are simple bonuses for now, until we have better ideas.

**(proposed)**

| Time | Ability                                                            | Passive                                                                                 | Wild card                                                            |
| ---- | ------------------------------------------------------------------ | --------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| 0:20 | **Heavy Strike:** twice the champion's damage to every enemy nearby | **Warleader:** units nearby do 30% more damage and can take 50% more                    | **Harvest:** 30 of each element                                      |
| 3:00 | **Rally:** heals your units nearby by 60%, but not the champion    | **Might:** the champion gets 600 more health and 20 more damage                         | **Great Harvest:** 75 of each element                                |
| 6:00 | **Stampede:** the champion's damage to every enemy nearby, and pushes them back by a tenth of the road | **Unbroken:** once each life, the champion gets back up with half its health | **Mend:** your base heals by 25% of its full health, never above full |

- Each ability has its own 30-second cooldown and can only be used when it would do something. "Nearby" is 15% of the road in both directions.
- Damage from abilities grows with the champion.
- You know which powers the enemy chose, but not their cooldowns or when their champion returns.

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
- You add a gatherer by tapping an empty site, or from the panel of someone who works at the site you want. Where only someone evolved works, tap them twice.
- Tapping a place on your land opens its options next to it.
- Gold marks show levels above 1: two or three on a building and above its units. Units of different levels stand in separate groups. The marks are stand-ins, until each level has its own look.
- Tapping a building shows its level, the price of the next one, and what it can do.
- Buildings the enemy has passed are only scenery for now. Nothing happens to them.
- The champion's house stands between your castle and the gathering grounds, and shows its health. Tapping it shows how strong your champion is and which powers it has.
- A bar at the top shows how far each side has pushed, even during an Ascension.

## Information

- Visibility of the opponent is limited at the start.
- Players can invest to see more, at the cost of economy or army.

In v1, before scouting exists, a player sees the enemy's units on the lane, base health and pennants, but not their elements, gatherers or buildings.

## Player actions

- Add gatherers, or move them between sites
- Send a gatherer who is ready to evolve
- Send an evolved gatherer to help in a building
- Build or sell production buildings, on a plot of your choice
- Raise the level of a building
- Build a defense
- Invest in visibility
- Choose a power at each Ascension
- Use an ability (cooldown)

## v1 scope **(proposed)**

- One map, one lane, two bases
- One AI opponent
- Four elements for buildings
- One champion per player, who grows at three Ascensions
- Four units with clear counter relationships: melee, ranged, armored, anti-armor
- One production building per unit, one defense, one scouting upgrade
- Three powers to choose from at each Ascension: an ability, a passive and a wild card
- One 10-minute format
- Simple art. Shapes stand in where there is none yet

## Not in v1

Online PvP, skill trees, multiple lanes, factions, extra time formats, final art and audio.

## Future ideas

### Ascensions as a cinematic

Use the pause while powers are chosen and revealed for a cinematic moment, such as both champions stepping forward.

### More powers

Offer a random few from a larger set, so that matches differ more.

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
- Cartoon tribal art style, called Beast Cloaks. See [ART.md](ART.md).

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

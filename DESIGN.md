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

Collect resources -> invest in harvesters, production, defenses or information -> watch the battle -> adapt.

Decisions should be quick to understand and make. Fast clicking should never decide a match.

## Match flow

1. Queue against an opponent (AI first, humans later).
2. Short preparation phase to set an opening plan. **(proposed: skip in v1)**
3. Both players start equal and choose what to collect.
4. Production buildings spawn units, each on its own timer. Units march and fight automatically.
5. A base falls, or time runs out. In v1, if both bases are still standing when time runs out, the player with the most base health remaining wins. Equal base health is a draw. **(proposed)** Both bases falling at the same moment is also a draw.

## Match phases

Timed events that both players share give a match its shape. They are a tool we can use more.

1. **Opening:** the first 20 seconds, before champions. Economy and first buildings.
2. **First ability:** at 20 seconds, both players choose an ability, then both champions march out.
3. **Second ability:** at 2 minutes, both choose again from what they don't have.

## Combat and pacing

- One lane, fully automated. Units move along a single line, and only their distance along it matters.
- **No global waves and no march command.** Each building produces on its own timer, so encounters vary with what was built and when.
- Units attack the closest enemy in range, and march when nothing is in range. They attack the base only when no enemy unit is in range.
- Each unit type counters one other, doing double damage to it: ranged beats melee, melee beats anti-armor, anti-armor beats armored, armored beats ranged.
- Luck: in v1, each hit's damage varies by up to 10% either way.
- In v1, only units and bases can be damaged or destroyed. Other buildings cannot.
- **(proposed)** Late-game escalation so that every match ends.

## Economy

- Harvesters collect two resources: Food and Iron. Melee and ranged buildings cost only Food. Armored and anti-armor also need Iron.
- Harvesters bring in resources steadily. The player assigns them to Food or Iron and can move them at any time for free.
- More harvesters can be bought with Food. Each one costs more than the last.
- You pay for buildings only. Units are then free. This may change after v1.
- Each player has six plots in v1 and chooses which one to build on. Plots don't differ yet.
- Buildings can be sold for half their cost. Units already on the lane stay.

### Favor

- Favor is the champion's own resource. It pays for champion upgrades and nothing else, so powering up the champion competes with building an army.
- Everyone earns a slow trickle of 1 every 4 seconds. Harvesters can't collect it.
- A **Shrine** adds 1 more every 3 seconds. It costs Food, Iron and one of the six plots, so it takes the place of a production building. Players can build several.
- The enemy's Favor and Shrines are hidden, like their other buildings.

## Champion

- Each player has one champion, a strong unit that marches and fights on its own. It has no counter.
- It joins 20 seconds into the match. When it dies, it returns to its base after 20 seconds and keeps its upgrades.
- Two upgrade paths with three levels each. Players can mix them freely. Levels cost 20, 40 and 60 Favor.
  - **Fighter:** the champion gets much more health and attack.
  - **Commander:** units near the champion do more damage and survive longer.
- You see the enemy champion's levels while it is on the lane, but not when it will return.

### Abilities

- The match stops completely for each choice, and only the choice can be tapped. Players have 5 seconds. If one doesn't choose, a random ability is picked for them.
- Once both have chosen, both choices are shown for a moment and the match continues.
- v1 has three abilities, so a full match ends with two of them:
  - **Heavy Strike:** damages every enemy unit near the champion. Grows with Fighter levels.
  - **Rally:** heals the player's units near the champion, but not the champion. Grows with Commander levels.
  - **War Chest:** gives a little Food and Iron. Works without the champion.
- Abilities are free. Each has its own 30-second cooldown and can only be used when it would do something.
- You know which abilities the enemy has, but not their cooldowns or when they use War Chest.

## Screen

- The whole screen is one place: a valley with your castle on the left, the enemy's on the right and one road between them. A river with a bridge marks halfway.
- You build on plots beside the road, around the battle. One plot is across the river.
- Tapping a place on your land opens its options next to it.
- Buildings the enemy has passed are only scenery for now. Nothing happens to them.
- A bar at the top shows how far each side has pushed, even while an ability is chosen.

## Information

- Visibility of the opponent is limited at the start.
- Players can invest to see more, at the cost of economy or army.

In v1, before scouting exists, a player sees the enemy's units on the lane and base health, but not their resources, harvesters or buildings.

## Player actions

- Build or reassign harvesters
- Build or sell production buildings and Shrines, on a plot of your choice
- Upgrade the champion with Favor
- Build a defense
- Invest in visibility
- Choose a champion ability when the match stops for it
- Use an ability (cooldown)

## v1 scope **(proposed)**

- One map, one lane, two bases
- One AI opponent
- Two resources for buildings, and Favor for the champion
- One champion per player with two upgrade paths
- Four units with clear counter relationships: melee, ranged, armored, anti-armor
- One production building per unit, the Shrine, one defense, one scouting upgrade
- Three champion abilities, chosen at two moments in the match
- One 5-minute format
- Simple mosaic-style art. Shapes stand in where there is none yet

## Not in v1

Online PvP, skill trees, multiple lanes, factions, extra time formats, final art and audio.

## Future ideas

### Ability choice as a cinematic

Use the pause while abilities are chosen and revealed for a cinematic moment, such as both champions stepping forward.

### More abilities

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
- Mosaic art style, for now. See [ART.md](ART.md).

## Technical constraints **(proposed)**

- Deterministic simulation: fixed timestep, seeded randomness, separate from rendering.
- All player actions are commands, to prepare for PvP and replays.
- Unit and building stats live in data files.
- The simulation runs headless for automated balance testing.
- Tech stack: TypeScript, Phaser 4 and Vite. See [ARCHITECTURE.md](ARCHITECTURE.md).

## Risks to test

- **Stalemate:** steady streams in one lane may grind in the middle.
- **Unspent resources:** once all six plots are full, Food and Iron have little use.
- **Snowballing:** an early economy lead may decide the match too soon.
- **Boredom:** there may be too little to decide between purchases.
- **Overload:** there may be too much to read on a phone screen.

## Open questions

- What exactly does scouting reveal, and is it temporary or permanent?
- Theme: which ancient world, if any one in particular.

# Ancient War (working title)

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

## Combat and pacing

- One lane, fully automated.
- **No global waves and no march command.** Each building produces on its own timer, so encounters vary with what was built and when.
- Units attack the closest enemy in range, and march when nothing is in range. They attack the base only when no enemy unit is in range.
- Each unit type counters one other, doing double damage to it: ranged beats melee, melee beats anti-armor, anti-armor beats armored, armored beats ranged.
- Luck: in v1, each hit's damage varies by up to 10% either way.
- In v1, only units and bases can be damaged or destroyed. Other buildings cannot.
- **(proposed)** Late-game escalation so that every match ends.

## Economy **(proposed)**

- Two resources: Food (basic units, harvesters) and Iron (advanced units, upgrades).
- The player assigns harvesters between them and can reassign at any time.

## Information

- Visibility of the opponent is limited at the start.
- Players can invest to see more, at the cost of economy or army.

## Player actions

- Build or reassign harvesters
- Build production buildings
- Build a defense
- Invest in visibility
- Use an active ability (cooldown)

## v1 scope **(proposed)**

- One map, one lane, two bases
- One AI opponent
- Two resources
- Four units with clear counter relationships: melee, ranged, armored, anti-armor
- One production building per unit, one defense, one scouting upgrade, one active ability
- One 5-minute format
- Placeholder art (shapes)

## Not in v1

Online PvP, skill trees, multiple lanes, factions, extra time formats, final art and audio.

## Future ideas

### Damage to other buildings

Let units damage and destroy buildings other than the base, such as production buildings and defenses.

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

## Technical constraints **(proposed)**

- Deterministic simulation: fixed timestep, seeded randomness, separate from rendering.
- All player actions are commands, to prepare for PvP and replays.
- Unit and building stats live in data files.
- The simulation runs headless for automated balance testing.
- Tech stack: TypeScript, Phaser 4 and Vite. See [ARCHITECTURE.md](ARCHITECTURE.md).

## Risks to test

- **Stalemate:** steady streams in one lane may grind in the middle.
- **Snowballing:** an early economy lead may decide the match too soon.
- **Boredom:** there may be too little to decide between purchases.
- **Overload:** there may be too much to read on a phone screen.

## Open questions

- What exactly does scouting reveal, and is it temporary or permanent?
- Theme and art style.

# Experiment: armies with a front and a back

Fewer units, longer fights, and lines you can see. **The owner played it and keeps it,** both the lines and Hawk Riders. [DESIGN.md](../DESIGN.md) has the rules as they are today. It comes before the [new units](NEW-UNITS.md), because several of them attack a certain part of an army.

Items marked **(proposed)** are suggestions that haven't been agreed. All numbers are first guesses.

## Why

- The owner finds that a battle mostly feels like two large waves crashing into each other. Where a unit stands doesn't matter enough.
- The road is cluttered, so fights are hard to read.
- Units that push others away or strike a certain place only make sense if places matter.

**What the rules did before:**

- Everyone walks until the **foremost enemy** is within reach. So nobody can ever get past a front line.
- Everyone attacks the **closest enemy**. So the back of an army is safe until the front has fallen.
- Three of the four basic units reach 3 to 5% of the road. Only the Wind Slinger stands back.

## What is agreed

- **Three clear lines are the standard:** front (Stone Bearer, Ember Dancer), middle (Tide Spear) and back (Wind Slinger), with visible gaps between them.
- **Tough in front, fragile behind.** Front units last longer. Back units hit hard, but fall fast once someone reaches them.
- **Bigger differences in speed and in reach,** so that units combine in interesting ways.
- **Units may break these rules,** and several should. One might hold a position, and another fly over the front.
- **Fights last about 50% longer, with fewer units on the road.**

- **A unit stands still while any enemy is within reach,** in front of it or behind it. Otherwise it would hit someone behind it once and walk away.
- **Healing stays as it is for now,** although it became stronger. It waits for a round of balancing, and perhaps for another way to win.

Everything below is **(proposed)**.

## The lines

| Line       | Stands                      | Its job                                       |
| ---------- | --------------------------- | --------------------------------------------- |
| **Front**  | Face to face, 3% reach      | Takes the hits, or charges in before the rest |
| **Middle** | Behind the front, 11% reach | Strong blows past their own front line        |
| **Back**   | Far behind, 22% reach       | Steady damage, as long as nobody reaches them |

- **Lines also hold while marching.** Middle units stay 8% behind your front line, and back units 16%. They follow the foremost front unit that is at most 20% ahead of them, so someone who charges doesn't drag them along. Without one, they walk at their own speed. Champions and beasts belong to the front.
  - The first plan was 5% and 12%. On screen, a unit is about 8% wide, so the lines overlapped.
- **Attacks work in both directions.** Whoever lands behind your front line can be attacked by everyone within reach. But nobody walks back.
- **Everyone stops for whoever is within their own reach,** and not for the foremost enemy of the whole army. Without this, no one could get past.

## Units as a mix of a few qualities

Every unit combines **speed, reach, health and damage.** A good unit is clearly high in one or two, and clearly low in another.

| Mix                                  | Feels like     | Example               |
| ------------------------------------ | -------------- | --------------------- |
| Slow, short reach, very tough        | A wall         | Stone Bearer          |
| Fast, short reach, strong, fragile   | A charge       | Ember Dancer          |
| Medium speed, medium reach, one blow | A spear        | Tide Spear            |
| Medium speed, long reach, fragile    | An archer      | Wind Slinger          |
| Fast, tough, weak blows              | A distraction  | Ash Hounds, as a pack |
| Slow, very long reach                | A siege weapon | Volcano Tortoise      |

**A test for every unit:** can you say in one sentence what it does that no other unit does?

## First numbers

| Unit         | One every | Health    | Damage   | Attacks every | Reach     | Crosses the road in |
| ------------ | --------- | --------- | -------- | ------------- | --------- | ------------------- |
| Ember Dancer | 22 s (11) | 150 (60)  | 26 (10)  | 1 s           | 3%        | 13 s (19)           |
| Stone Bearer | 48 s (24) | 900 (240) | 20 (12)  | 1.5 s         | 3%        | 60 s (50)           |
| Tide Spear   | 48 s (24) | 260 (100) | 84 (38)  | 3 s           | 11% (5%)  | 35 s (33)           |
| Wind Slinger | 60 s (32) | 120 (55)  | 26 (11)  | 1.1 s         | 22% (16%) | 32 s (29)           |
| Stormcaller  | 60 s (32) | 450 (200) | 150 (80) | 2 s           | 16% (10%) | 32 s (31)           |
| Hawk Riders  | 48 s      | 240       | 135      | 2.2 s         | 3%        | 21 s                |

The numbers from before are in brackets. A Tide Spear does 84 damage instead of the planned 80, so that one blow always defeats an Ember Dancer.

**Why lodges become half as fast, and not just a little slower:** units that live longer also stay on the road longer. If only their health went up, the road would be fuller than before. Half as many units, with about three times the health and twice the damage, fight about 50% longer and leave more space.

What changed with them:

- **The first unit of a new lodge comes after a third of the time.** Otherwise, a new lodge seems to do nothing.
- **The champion, and with it beasts and Commands,** has twice the health and damage. Castles stay as they are, because matches last as long as before.
- **A Sleeping Giant wakes for three enemies** instead of four, because there are fewer.
- **War Drums** give a whole unit, which is now worth about twice as much. They need 60 seconds instead of 30, and so does a Mirror Pool.
- **Frenzy** gives 7% for each neighbour instead of 4%, and **Spoils** 8 Fire instead of 4, because there are fewer units.
- **"Nearby" is 9% of the road** instead of 5%, so that a Living Wall still protects the middle line. This also widens Last Blaze and Frenzy.
- Effects that count in shares of full health, such as a Watchfire, didn't change. For healing, that makes it stronger: health grew about three times, but damage only twice.

## The first unit that breaks the rules

**Hawk Riders** come with this experiment, because they show at once whether positions matter. They fly over the front line and land among the back line. [NEW-UNITS.md](NEW-UNITS.md#regular-units) describes them.

During the test, their lodge costs 100 Air and is open from the start. It has one level, and a stand-in picture.

- **They take off** once someone of the enemy's middle or back line is at most 32% of the road ahead, also in the middle of a fight. They go for the closest one.
- **The flight takes 1.2 seconds.** They don't attack in the air, but they can be hit. They follow whom they chose, and land right in front of that unit. If it falls first, they land where it was.
- **One blow fells a Wind Slinger.** A Tide Spear needs two.
- **They fly once.** After that, they fight whoever is within reach, and walk on to the castle when nobody is.
- **If nobody stands behind the front,** they fight on the ground like a front unit.
- **They belong to no line.** Nobody follows them, and they wait for nobody.
- **Whoever fights someone behind them turns around.**

Some rules ask for the front of an army: where a Sky Sling throws units, where a Mirror Pool puts a copy, whether a defence across the river is held, and where unplaced spots of a Command land. Whoever has flown over the enemy doesn't count there.

Scripted opponents build one or two of their lodges in about half of all matches. Testing mode can make the opponent always or never do so.

## How we test it

- **Testing mode switches between both sets of numbers** with the button "Earlier numbers", also during a match. A test checks that the earlier ones play exactly as before.
- Look at a full battle at 2:00, 5:00 and 8:00, and count the units on the road before and after.
- The balance report has to run. Look only at how long matches last, and how many units stand on the road.

### What was measured

96 matches between scripted opponents, before and after:

|                                  | Before      | Now         |
| -------------------------------- | ----------- | ----------- |
| Median length                    | 452 s       | 426 s       |
| Decided by time                  | 13%         | 9%          |
| Units on the road at 2, 5, 8 min | 7 / 15 / 19 | 5 / 11 / 11 |

- **Battles don't freeze more often** between scripted opponents.
- **With Hawk Riders on at least one side,** the median was 462 s, 15% were decided by time, and 5 / 9 / 9 units stood on the road. The fight never stayed in one place for longer than without them.
- **Two equal armies can.** Without any other decisions, walls of Stone Bearers ended by time in 6 of 6 fights, and in 5 of 6 before. A mixed army against the same one did in 2 of 6, and never before. With two lodges of Hawk Riders on both sides, it did in 6 of 6: both sides keep killing the units that would break the other's front.
- **Hawk Riders against others,** for the same price: they beat an army of Wind Slingers in 6 of 6 fights, and never beat walls of Stone Bearers or Tide Spears.

### Questions while playing

1. Could you see three lines without thinking about it?
2. Did losing your front line make you worry about the units behind it?
3. Did you build something because of **where** it fights?
4. Did Hawk Riders make you change your army?
5. Was the road easier to read, or did it feel empty?
6. Did an Ember Dancer charge feel different from Stone Bearers marching in?

## Known risks

- **A wall nobody breaks.** Tough front lines may freeze the battle in the middle. Units that fly over, break through or outrange them are the answer, so watch matches without any.
- **A slow opening.** Fewer units also mean a quieter first minute.
- **Each loss matters more,** because there are fewer units. This is good for drama, but helps whoever is ahead.
- **Wind Slingers out of reach** may be too strong until more units can attack the back line.

## Not in this experiment

More interesting combat in general, such as abilities and reactions between units. The owner wants a pass at that later.

## Notes for building it

- `marchUnits` in `src/sim/combat.ts` compares everyone with the enemy's foremost unit, and `targetsOf` only looks ahead. Both have to change. The mirror test holds.
- Give each unit its line, and what it attacks, as data in `src/sim/data/units.ts`. Rule breakers are then entries and not special cases.
- Looking for the closest enemy for each unit costs more than today. Fewer units help, but check the speed with a full road.
- Pushes, Stampede and Whirlwind move units. Check that the lines form again afterwards.
- No unit may attack faster than every 18 ticks, the length of its animation.
- `stacks.ts`, which `rows.ts` has replaced since, draws units of one kind as a group of up to nine. With fewer units, show each one, and keep the gaps between the lines visible. Someone who has turned around must look that way.
- `DESIGN.md` says that there are no global waves. This stays true: each lodge keeps its own timer.

# Combat feel

Every hit, every kill and every victory should feel good to watch. Only the picture changes, not the rules. **All three parts are built.** Parts 1 and 2 are merged. Part 3 waits for a verdict from playing.

Items marked **(proposed)** are suggestions that haven't been agreed. All numbers are first guesses.

## What is agreed

- **Damage numbers,** only for the damage you deal. Damage to your own units shows on their health bars.
- Numbers have **three sizes,** and move so that each one feels like a hit that landed.
- **Health bars drain in two steps,** and every wounded unit has one.
- **Every kind of unit falls in its own way,** whoever defeated it.
- **Your units cheer** after a won fight.
- **Big creatures have weight,** castles suffer, and the last blow of a match is slow.
- Sound comes afterwards, in a round of its own for the whole game.

Everything below is **(proposed)**.

## Part 1: Hits

### Damage numbers

- They rise from enemy units and the enemy's castle, for damage from anything of yours: units, the champion, Commands and buildings.
- **What one enemy takes within half a second becomes one number.** One for every hit would hide the fight. It appears with the first hit, and each further hit raises it and makes it land again.
- **Everyone who is hit has their own number,** also when one blow hits a dozen. Then the numbers are smaller, go sooner, and stand above everyone's head, so that the fight stays visible. In a group of more than nine, only the nine who are drawn have one.

| Size       | When                                           | Looks like                            |
| ---------- | ---------------------------------------------- | ------------------------------------- |
| **Normal** | Any other hit                                  | Small, pale, and soon gone            |
| **Double** | Mostly from hits that beat the enemy's element | Larger, in the colour of your element |
| **Huge**   | Commands, beasts and buildings that go off     | Largest, golden, with a rough outline |

**Champions** hit about once a second, so a huge number each time would soon be ordinary. Theirs are golden, but only as large as a double one. A Watchfire burns every second, so its numbers are normal, or double against Air.

Numbers stay readable without colour, because their size already tells them apart.

### How a number lands

It must feel like a blow, and not like a label that fades in.

1. **Impact:** it appears at the moment of the hit, at about 180% of its size, and snaps to 100% in a tenth of a second. Then it shakes, and its size swings between too small and too large, until it has settled. Stronger blows shake harder and longer: 0.2 seconds for a normal hit, 0.3 for a double and half a second for a huge one. The owner wanted this more dramatic than the first version, so the numbers also became larger. Splinters behind strong numbers were tried and removed, because they looked like sun rays.
2. **Direction:** it is knocked away from the attacker and a little upwards, as if the blow had thrown it. Each one goes a slightly different way, so that they don't form a column.
3. **Fall:** it slows down, sinks a little and fades. All of it takes about 0.7 seconds.

- **Double** also tilts on impact, and the enemy jolts back a little further.
- **Each further hit** in the same number makes it 8% larger, and a last blow 25%.
- **Huge** starts at 300% and stays twice as long. The picture may stop for a twentieth of a second.
- **The hit, the white flash, the jolt and the number all happen at the same moment.** This matters more than any single effect.
- **White flashes** are limited to three a second, so the strongest hits come first. The jolt and the number always come.
- **Blades of a Wind Slinger** leave 0.15 seconds before the damage, so that they arrive together with it. The first at a new target can't be foreseen, so it flies faster.
- In the calm version, numbers appear at their normal size, rise and fade.

### Health bars

- **Two steps:** the bar drops at once. The part that was lost stays pale for 0.3 seconds, and then slides away. Several hits in a row add up in the pale part.
- **Every wounded unit has a bar** at its feet, on both sides. Champions and beasts have a larger one above their head. Castles drain in two steps too. Unhurt ones have none, which keeps the road calm.
- A healing unit's bar grows smoothly, without the pale part.

## Part 2: Kills

### How each unit falls

The way a unit falls belongs to the unit: its character and its own element. An infusion doesn't change it.

| Unit             | How it falls                                                                             |
| ---------------- | ---------------------------------------------------------------------------------------- |
| **Ember Dancer** | Spins one last time, flares up, and is gone. Glowing ash drifts down                     |
| **Stone Bearer** | Cracks run through it. It stands still for a moment, then crumbles into a heap of stones |
| **Tide Spear**   | Bursts into a splash, and its spear sticks in the road for a moment                      |
| **Wind Slinger** | Is whirled up into the air, and scatters like leaves                                     |
| **Stormcaller**  | Its cloud collapses into itself, with one last bolt into the ground                      |
| **Champion**     | Falls to its knees, and its spirit flies home as a light. That shows that it will return |
| **Beast**        | Rears up, falls slowly and heavily, and the ground shakes                                |
| **Copies**       | Lose their shape and run off as water                                                    |

- An ordinary fall takes about **half a second.** Champions and beasts may take a second and a half.
- **The last blow pops:** the number that defeats an enemy gets a short burst, the same for every unit.
- **Several kills at once,** close to each other, share one larger burst, so that a good Stampede feels huge. The burst was made about a quarter smaller after the owner found the rays around the numbers too big.
- **Your own losses are quieter:** the same fall, but without the burst. You should notice them, and not celebrate them.
- Ember Dancers with Last Blaze keep their explosion instead.
- **New units** need a way to fall before they count as finished. This also goes for those in [NEW-UNITS.md](NEW-UNITS.md).

### The cheer

- When the last enemy near a group of your units falls, they **raise their weapons for about a second,** and a champion roars.
- The four basic units have a movement of their own for it. Other styles show the moment of an attack when the weapon is up.
- **They never wait for it.** The rules don't know about cheering, so they cheer while walking on, and stop at once when a new enemy comes near.
- Only after a real fight, with at least three enemies. At most once every 10 seconds, so that it stays special.
- The enemy's units cheer too, but less.

## Part 3: Weight

- **Beasts:** dust rises with every step. When one hits, small units nearby flinch, whoever they fight for.
- **Champions** do the same, only less.
- **Castles** tremble when they are hit. At 75, 50 and 25% health they crack visibly, with smoke and fallen stones. The damage stays visible for the rest of the match.
  - **Each stage adds to the one before:** cracks and a few stones, then a hole and a fire, then cracks through the skull and more of everything.
- **The last blow:** when a castle falls, the picture slows down for about two seconds, comes a little closer and shows it collapse. Only then does the result appear. A tap skips it. If both castles fall at once, the picture doesn't come closer, because it couldn't show both. The calm version neither slows down nor comes closer.

## Not too much at once

- **Ordinary kills stay much smaller than big moments.** If everything is exciting, nothing is.
- At most **12 numbers** on screen. If there are more, the small ones go first.
- At most **6 falls** with all their details at once. The others are simpler.
- The usual limits count: no more than three flashes in a second, and only big moments shake the screen.
- **You must always see where the front is.** If effects hide it, they are too strong.

## Questions while playing

1. Could you feel the difference between a normal hit and a double one, without reading the number?
2. Did you know at once when you had defeated someone?
3. Could you tell which unit had fallen without having looked at it before?
4. Was anything in the way when the road was full?
5. Did the cheer still make you smile the fifth time?
6. Was the end of the match worth watching?

## Later

- **Totals for lodges,** and a summary after the match. See [Battle numbers](../ROADMAP.md#battle-numbers).
- **Sound,** for the whole game.
- [Fewer units and longer fights](POSITIONING.md) will make all of this easier to see. Check the sizes and limits again then.

## Notes for building it

- It only changes the picture. Nothing in `src/sim` changes.
- **Damage** is the drop in an enemy's health between two ticks. Whoever heals in the same tick hides a part, which is fine. For a last blow, show the health that was left.
- **What caused it** can't be seen in the drop. `battleMoments` and the tricks already say who attacked whom, and `powerMoments.ts` and `payoffs.ts` name the big moments.
- **Don't show anything twice.** The Watchfire, Sleeping Giant and Thunderhead already show numbers through `hutWork.ts`. Use one system for all of them, and keep what they count. **Done:** each enemy they hit has a number, and the card still shows the total.
- `RisingText.ts` is the start, but it stacks texts into a column. Numbers here need their own movement, and should reuse their text objects.
- Slow motion and stops freeze only the picture, as `PayoffView.ts` does. The simulation keeps its pace.
- Movements that come from picture files, such as in `moonlit-ink`, have none for falling, so falls are built out of effects and the last picture of the unit. **Done:** only the champions and beasts of the usual style have drawn pictures of their own. In other styles they tilt over.
- Testing mode has a switch for the numbers. A setting for players can come with a real settings screen.
- Measure the speed with a full road, as `VISUALS.md` describes.

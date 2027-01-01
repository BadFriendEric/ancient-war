# A round of clarity

Small improvements that make today's game easier to read and more satisfying. There are no new mechanics. **Nothing is built yet.**

It comes before the [Spirit Tree](SPIRIT-TREE.md), so that new things are added to a game that is already clear. Everything except the findings is **(proposed)**.

## What the playtests showed

The owner and a friend each played full matches after the new buildings were added.

| Part          | What they said                                                                                                                                                    |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Cards**     | Liked, above all the Commands. 7 seconds felt right to the owner, but too short to the friend. After choosing, it is hard to notice what a power does             |
| **Gatherers** | Hard to check how they are doing and what they have learned. Hard to see how close you are to calling the next one. Evolving is unclear, and its rewards are dull |
| **Buildings** | Hard to tell whether they help. Some are dull. The marks for neighbours are good, but the layout of the plots makes neighbours feel odd                           |
| **Lodges**    | Nearly right. They could be a little easier to read and more exciting                                                                                             |

## What changes

### Words before symbols

The owner saw a [symbol for every power and gift](../../mockups/spirit-tree.html) on 31 December 2026. They look nice, but nobody can guess what they mean without having played a lot. "No more double damage" is a rule, and a picture can't explain it.

- **Words explain, and symbols only remind.** Where a player has to understand something, a name or a short sentence stands next to the symbol.

### Cards

- **10 seconds to choose** instead of 7. The whole pause is then 14.5 seconds.
- **The name, the picture and at most about eight words** are the main things on each card. The symbol is small and only there to be recognised later. Holding a card shows the details, without choosing it.
- **One line says what it means for you now,** such as "You have 3 Fire lodges". This shows at once whether a Devotion suits your army.

### Powers you have

- **A small row with your powers,** each with its symbol and its name below, stays on screen for the rest of the match. Tapping one explains it.
- **When a power does something, its name appears where it happens,** such as "Twin Birth!" above the lodge, and its symbol in the row lights up. So you learn the symbol by playing. If it happens often, show the name only now and then.

### Gatherers

- **Selecting one shows everything about it in one panel:** a bar with a symbol for each element, and how much it brings in each second.
- **A ring around each gatherer** fills as it learns the element where it works, so you can compare them without tapping.
- The panel says in a few words what learning brings, such as "20% faster at 100".

### Calling a new gatherer

- **Four baskets beside the great lodge,** one for each element, fill up as you save. Together they are the offering.
- When all four are full, they glow, and a gatherer waits at the door.
- Tapping the lodge shows the numbers, such as 48 of 75, and which element is missing most.

### Buildings that don't send out units

- **Each shows its work where it happens.** "+25 Water" rises from the Wind Market, and green numbers from units at a Healing Pool.
- **The panel counts what the building has done in this match,** such as "Healed 1,240" or "Sent 6 extra units". This also helps to find out which ones are dull.

### Lodges

- **Before you pay,** the panel shows the unit before and after, side by side.
- **Each gift has a name and one short sentence,** on the choice and in the lodge's panel.
- **Units wear their gift,** such as burning weapons for Kindle or plates of stone for Stone Skin, instead of a tiny symbol. The session for art draws this. Until then, the mark with the second element stays as it is.

## What stays as it is

- **Evolving.** The Spirit Tree replaces it, so don't polish it now.
- **Rules and numbers,** apart from the time to choose.
- **How gatherers learn.** One ring for all elements comes [with the Spirit Tree](SPIRIT-TREE.md#one-ring-one-seed).
- **Where the plots are.** That comes with the next round of [buildings](BUILDINGS.md#second-round).

## Notes for building it

- `choiceTicks` in `src/sim/data/ascensions.ts` is the time to choose. Check that the clash, its sequence and the tests don't assume 7 seconds.
- What a building has done so far isn't in the state yet. Count it in the simulation in whole numbers, and only show it to its owner.
- Moments in which a power acts may also need something new in `src/sim/view.ts`. Never let the enemy's view give away something hidden.
- Text is at least 24 game pixels and tap areas at least 88, as always. If the screen gets too full, leave something out and say so.
- Many small numbers can also confuse. Add up what happens within a second into one number.

## Questions while playing

1. Could someone new choose a card in time, and say afterwards what it does?
2. Did you notice when a power worked?
3. Did you know how close you were to the next gatherer without tapping?
4. Could you tell which of your buildings helped most?
5. Is the screen still calm?

# A round of clarity

Small improvements that make today's game easier to read and more satisfying. There are no new mechanics. **Everything except the lodges is built,** and the owner liked it. The part about lodges is still open. Damage numbers for everything that fights come [later](../ROADMAP.md#battle-numbers).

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

**Words explain, and symbols only remind.** The owner liked the symbols, but nobody could guess what they do without having played a lot.

### Cards

**Built.** The owner chose to keep the pictures, so the symbol is in a corner of the card for now.

- **10 seconds to choose** instead of 7. The whole pause is then 14.5 seconds.
- **The name, the picture and at most about eight words** are the main things on each card. The symbol is small and only there to be recognised later. Holding a card shows the details, without choosing it.
- **One line says what it means for you now,** such as "You have 3 Fire lodges". This shows at once whether a Devotion suits your army.

### Powers you have

**Built,** in the place of the buttons for Commands. Tapping a Command still uses it, so you hold it for the explanation. Unbowed and True Nature work almost all the time, so they only glow softly while it matters. The name of a Devotion also appears where it works, such as "Twin Birth!" above the lodge, at most every 20 seconds.

- **A small row with your powers,** each with its symbol and its name below, stays on screen for the rest of the match. Tapping one explains it.
- **A symbol lights up when its power does something,** such as when Twin Birth sends out a second unit.

### Gatherers

**Built.** The panel is in the lower right corner, where it hides nothing. The owner wants to use that corner for other panels and buttons too. The ring replaces the thin bar below each site.

- **Selecting one shows everything about it in one panel:** a bar with a symbol for each element, and how much it brings in each second.
- **A ring around each gatherer** fills as it learns the element where it works, so you can compare them without tapping.
- The panel says in a few words what learning brings, such as "20% faster at 100".

### Calling a new gatherer

**Built,** with simple stand-in pictures in `Baskets.ts`.

- **Four baskets beside the great lodge,** one for each element, fill up as you save. Together they are the offering.
- When all four are full, they glow, and a gatherer waits at the door.
- Tapping the lodge shows the numbers, such as 48 of 75, and which element is missing most.

### Buildings that don't send out units

**Built.** Damage and healing are one number a second. Selling a building forgets its count.

Only for the Watchfire, Healing Pool, War Drums and Mirror Pool. The Wind Market will be replaced, and the Beast Nest, Sleeping Giant and Sky Sling will change, so they wait.

- **Each shows its work where it happens.** For example, green numbers rise from units at a Healing Pool.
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

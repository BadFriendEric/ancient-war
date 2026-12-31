# Experiment: calling gatherers with an offering

A better way to get new gatherers, built on [ELEMENTS.md](ELEMENTS.md). Built and kept. [DESIGN.md](../DESIGN.md) describes the rules as they are now, and this document explains the reasons.

Items marked **(proposed)** are suggestions that haven't been agreed. All numbers are first guesses.

**Built so far:** everything here, with the proposed numbers unchanged. The signs at the great lodge and the countdown are simple stand-ins.

## Why

Today you tap a site and pay its element for a gatherer, who starts there. The owner's playtests showed two problems:

- **Paying Fire to get more Fire feels bad.** It makes more sense to pay with something else and then send the gatherer to Fire. That works today, but only as a trick you have to discover.
- **A new gatherer shouldn't already belong to a site.** Where they work is your decision.

Both have the same cause: the price depends on where the gatherer starts.

## What is agreed

- **A new gatherer costs the same amount of all four elements.** The price rises with each one.
- **Every gatherer starts without a site,** at the great lodge. You then send them where you want.
- **A short countdown opens the match.** During it, you send your first gatherer to the element you want to start with.
- You still start with one gatherer and can have five at most.

## The offering

| Gatherer | Price in each element **(proposed)** | In total |
| -------- | ------------------------------------ | -------- |
| Second   | 75                                   | 300      |
| Third    | 90                                   | 360      |
| Fourth   | 105                                  | 420      |
| Fifth    | 120                                  | 480      |

- You call a gatherer at the great lodge, with one button. The sites no longer sell them.
- They appear at once, beside the lodge, also while someone evolves inside.
- The upgrade that makes buildings cheaper doesn't apply.

### What this changes

- **Every element has a use,** also those you don't gather. The slow income of all four now leads somewhere.
- **Grow or fight becomes a real opening choice.** With the numbers in ELEMENTS.md, and everyone on one element:

  | Opening        | First lodge | Second gatherer |
  | -------------- | ----------- | --------------- |
  | Lodge first    | 0:16        | 0:46            |
  | Gatherer first | 0:39        | 0:30            |

- **Your scarcest element sets the pace.** Whoever gathers only one element grows more slowly than someone who spreads out.
- The enemy still doesn't see your gatherers.

## New gatherers wait for you

- A new gatherer stands beside the great lodge until you send them. They bring in nothing and learn nothing while they wait.
- **Their first walk takes no time.** This is already so for your first gatherer, and now counts for all. **(proposed)**
- Anyone waiting is easy to notice, for example with a glow and a small number at the lodge. The game doesn't nag or send them for you.
- You send them as today: tap the gatherer, then a site. After calling one, they are already selected, so the next tap can be the site. **(proposed)**

## The countdown

- The match opens with a countdown of **5 seconds**. The owner playtested this and it is long enough.
- Only your first gatherer can be sent. You can change your mind until it ends.
- Match time stands still, and nothing comes in. So nobody gains anything by being quick.
- It always lasts equally long. The enemy's choice isn't shown.
- Someone who hasn't chosen can still send their gatherer afterwards, and the first walk is still free.

## Notes for building it

- The command that buys a gatherer no longer needs an element. The price becomes an amount of each element, so `canAfford` and `subtract` in `src/sim/data/elements.ts` can handle it.
- A gatherer without a site already exists: `at` is `null` for the first one until it is sent.
- The countdown is a pause like an Ascension, which already stops match time. [The clash experiment](#depends-on) changes that code, so the countdown is a value of its own, `countdown` in the match state.
- The scripted opponents must save up all four elements, open with different elements, and decide when to grow and when to fight.
- Put every number in `src/sim/data` and in testing mode, including the length of the countdown. A length of 0 must work.
- Pop-ups can already show four elements in one price.

### Depends on

- **ELEMENTS.md:** the slow income of every element. Without it, you would have to gather all four elements for every gatherer.
- **The clash** (`ASCENSION.md` on `feature/ascension-cinematic`): not needed, but it changes how the match stops.

## Risks

- **It may feel like a tax.** If elements are already tight, giving up 75 of each can hurt more than it helps.
- **One missing element blocks you.** Waiting for the last 20 Water is frustrating. The button should show clearly which element is missing.
- **It costs more than today.** Four gatherers cost 1,560 elements in total, instead of 700. The slow income makes up for some of that, but growth may still be too slow. Lower the prices first if it is.
- **One opening may always be best.** In the last balance report, one extra gatherer won 86% of even matches, so "gatherer first" could be too strong.
- **The third gatherer comes late.** In the balance report, opponents call the second at 0:30 and the third only at 3:00, because lodges need the same elements.
- **Harvest** gives 25 of each element, which now helps both to grow and to fight.

## What the test should answer

After the first playtest, the owner likes the changes:

- **Calling a gatherer** feels good, like a meaningful investment in future resources, and not like a tax.
- **The countdown** of 5 seconds is long enough.
- **Waiting for one last element** is fine for now, but still open.

The questions:

1. Does calling a gatherer feel good, and is it clear what it costs?
2. Do you sometimes build first and sometimes grow first?
3. Do elements you don't gather still matter to you?
4. How often do you wait for one last element, and is that tension or frustration?
5. Is the countdown long enough to choose, and does it feel like a good start?

For the balance report: when each gatherer is called, how often players are held up by one element, and the win rate of both openings.

## If it doesn't work

- **Any elements will do:** a gatherer costs 300 in total, taken from your largest piles. Easier, but there is less to decide.
- **Different numbers:** a lower price that rises faster, or the other way round.

## Ideas for later

- **Gold as a fifth resource.** It only makes sense once there is enough to spend it on, such as economy buildings. If lodges needed it too, everyone would open with gold, and the choice of the first element would be lost.
- **Sites you can invest in,** such as an improved Fire site. This gives the feeling of building up a mine, without a fifth resource.

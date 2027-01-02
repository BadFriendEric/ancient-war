# Level 3 for special units

Ash Hounds, Hawk Riders, Moss Rams and Spirit Healers get a third level, and each learns a great trick of its own. **The owner loves all four ideas, as of 1 January 2027. Nothing is built yet, and it waits for a later sprint.** The details and all numbers are first guesses **(proposed)**.

## Why

- **These units fall behind late.** Their lodges stop at level 2, and those of basic units at level 3. Against two more basic lodges at level 3, Ash Hounds win 0 to 5% of matches, and Hawk Riders and Moss Rams never. See [INFUSIONS.md](INFUSIONS.md#what-was-built).
- **More to spend elements on late.**
- **Each trick makes the unit more itself.** It takes what only this unit does, and turns it into a moment that you notice.

## The rule

The same as for basic lodges: level 3 needs level 2, costs 100 of both the lodge's own element and its infusion, and multiplies health and damage by 1.4. The Stormcaller stays as it is.

**The extra strength alone won't be enough.** The test above showed that these units would need about twice the health and twice the damage. Level 3 gives 1.4 times each, so the trick has to do the rest.

## The four tricks

### Ash Hounds: Last of the Pack

**Whenever one of a pack falls, the others grow bigger and stronger. The last one is a monster.**

- Each fallen hound heals the others of its pack by half of their full health, and gives them 60% more damage.
- They visibly grow each time, and the last one burns from head to tail.
- It only counts for the three who came out together. Otherwise, a whole army of hounds would grow without end.
- **What it changes:** killing two hounds quickly and leaving the third becomes a mistake. Attacks that hit all three at once become the answer.

### Hawk Riders: Snatch

**They grab an enemy from the back line and drop it in the middle of your army.**

- The hawk flies over the front as today. Where it lands, it grabs the closest enemy, flies back in 1.2 seconds and drops it behind your front line.
- Whoever is dropped can't act for 1 second.
- Each hawk grabs once. Then it flies over the front again, and fights there as today.
- It can't carry champions, beasts or summons. It can carry a Moss Ram back from your castle, which is the best answer to one.
- With nobody to grab, it fights as today.
- **What it changes:** a Spirit Healer or Wind Slinger at the back is no longer safe. Armies without a back line have little to fear.

### Moss Rams: Stampede

**Whoever stands in their way is hurt and thrown aside.**

- A ram hits every enemy that it walks past, once each, for 40% of its damage. They tumble and can't act for 1.5 seconds.
- It still doesn't stop, and still attacks nothing but the castle.
- Champions, beasts and summons take a fifth, and don't tumble.
- **What it changes:** a ram opens a gap in the front line for the army behind it. So it pays to send rams together with an attack, not alone.

### Spirit Healer: Spirit Guide

**A friend who falls nearby fights on as a spirit for 5 seconds.**

- The spirit does its usual damage. Nobody can hit or heal it, and it fades after 5 seconds.
- Each healer can do this once every 10 seconds, for the first friend who falls within its reach. Two healers never call the same one.
- The fall counts at once for the enemy, such as for their Spoils.
- Champions, beasts, copies and summons don't become spirits. Neither does whoever stands up again with Return of the Tide: that comes first.
- **Healing doesn't grow at level 3,** only health. Spirit Healers already win too often late, above all with Earth. This trick should be more fun than powerful.

## Look

- Level 3 follows [ART.md](../art/ART.md) and the newest art style. Spirits are pale and see-through, and must not look like the water units of Return of the Tide or the copies of a Mirror Pool.
- **Each trick needs a moment you can't miss,** but not one more effect that stays on the road. See [SEEING-THE-FIGHT.md](SEEING-THE-FIGHT.md).
- **Tell the art session early.** Each unit and its lodge needs pictures for level 3, and Hawk Riders need one for carrying someone.

## Notes for building it

- `greatTrick` in `data/units.ts` is `null` for these units. `topLevel` lets a lodge reach level 3 once it has one.
- **Snatch, Stampede and Spirit Guide affect the enemy or the order of events.** Resolve them for both players together. Decide what happens when two hawks grab each other, and when someone who is grabbed falls in the air.
- **A pack needs to know its members,** also those from War Drums, which are a pack of their own.
- The opponent should buy level 3 for these lodges too.
- New numbers go into `src/sim/data/tunables.ts`. Repeat the test with two extra lodges late, and compare it with the numbers above.

## Questions while playing

1. Did you notice each trick without being told?
2. Did you build a special lodge late because of its trick?
3. Did you change what you do when the enemy had one?
4. Does Snatch feel clever to use, and fair when it happens to you?
5. Is a Spirit Healer still worth building, without being a must?

## Known risks

- **Snatch may be frustrating** for whoever loses their only healer to it. Watch this one most.
- **Stampede may freeze a front line** if several rams come at once. Someone who has just tumbled may need a moment in which it can't happen again.
- **Spirits add bodies** to a crowded road, though only for 5 seconds.

# Version 0.8, first half: every building can be infused

**Finished, played and kept on 1 January 2027.** The plan for the sprint after version 0.7. Three sessions work at the same time, and the owner plays everything together at the end. The ritual circle is the second half of this version, and not part of this sprint.

**Read [INFUSIONS.md](experiments/INFUSIONS.md) first.** It has all rules and the reasons. This document only says who builds what. Details marked **(proposed)** are first answers: build them as written, and the owner judges them while playing.

## The goal

**The same unit does different jobs, depending on its infusion and the strategy around it.** When something is unclear, choose what serves that best.

## Who does what

| Task                        | Session                        | Folder                  | Branch                   |
| --------------------------- | ------------------------------ | ----------------------- | ------------------------ |
| **A. Rules and opponent**   | Project scaffold with Phaser 4 | `ancient-war`           | `feature/infusion-rules` |
| **B. Gifts you can see**    | Ascension cinematic gameplay   | `ancient-war-cinematic` | `feature/gift-looks`     |
| **C. Choosing and hearing** | Game assets and visuals        | `ancient-war-visuals`   | `feature/infusion-menu`  |

### Whose files are whose

| Session | Owns                                                                                                                                           | Leaves alone                                               |
| ------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| **A**   | `src/sim`, `src/ai`, `balance`, `tests/sim`                                                                                                    | Everything in `src/render`, except what no longer compiles |
| **B**   | `src/render/drawings`, `src/render/effects`, `unitArt.ts`, `stacks.ts`, `HutView.ts`, `ElementMark.ts`                                         | The rules, menus, texts and sound                          |
| **C**   | `placeOptions.ts`, `PlacePopup.ts`, `BuildMenu.ts`, `trickInfo.ts`, `hutInfo.ts`, `powerInfo.ts`, `powerMoments.ts`, `src/render/sound`, hints | The rules, drawings and effects                            |

- **Put new things into new files.** In shared files such as `MatchScene.ts`, `RoadView.ts` and `testingMode.ts`, only add the few lines that call them. Don't tidy, move or rename anything there.
- If you need a change in someone else's files, write it down for the [final merge](#the-final-merge).
- `CLAUDE.md`, `PATCH_NOTES.md` and `ARCHITECTURE.md` will conflict a little. The merge keeps both sides.

## The contract

All three need the same names, so **session A first commits them without any behaviour,** as its first step, with the message "Contract for infusions". It compiles and all tests pass. B and C begin with what doesn't need it, and then merge the local branch `feature/infusion-rules` at that commit.

| What                                            | Meaning                                                                                                       |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `Gift`                                          | `'embers'`, `'wellspring'`, `'gust'` and `'rooted'`, in place of the four of today                            |
| `hut.infusion`                                  | The element a hut was infused with, or `null`                                                                 |
| The command `infuse`, with `slot` and `element` | Infuses a hut. Lodges keep using `levelUp`, and special lodges now have a level 2                             |
| `unit.second`                                   | A lasting second gift, as an element or `null`: from War Drums, a Mirror Pool or the nest of a beast          |
| `unit.lent`                                     | For each element, how many ticks a borrowed gift still lasts: from a Healing Pool, Sky Sling or Spirit Healer |
| `giftsOf(unit, strength, rules)`                | All gifts a unit has now, each once. Rules, pictures and texts all ask this function                          |
| `unit.embers`                                   | In place of `burning`: how many, how hot, and for how long. The same for a castle                             |
| `unit.stood`                                    | Ticks it has fought in one place, for Rooted                                                                  |
| `unit.gust`                                     | Ticks of its Gust that are left. 0 if it has none                                                             |
| `unit.slowed`                                   | Ticks for which it still walks slower                                                                         |

If A finds a better shape, it may change it in this first commit and say so in the message. Afterwards, the contract only changes with a note to the others in the report. What the enemy may see: everything that shows on a unit, and the infusion of buildings that they can see already.

## A. Rules and opponent

In this order, each as a commit of its own:

1. **The contract.**
2. **The four gifts,** for basic lodges. Twin Blades, Stone Skin and Kindle go.
3. **Special lodges:** level 2 with an infusion, for all but the Stormcaller's. Spirit Healers pass their gift on.
4. **Buildings that send out or help:** War Drums, Mirror Pool, Beast Nest, Sky Sling and Healing Pool.
5. **Buildings that strike:** Watchfire, Sleeping Giant and Thunderhead.
6. **The opponent** infuses special lodges and other buildings too. It chooses by its playstyle and by what the unit is good at, with some variety, so that the owner meets many pairs. The gentle opponent keeps working.
7. **The balance report** compares the infusions of each unit in three surroundings: alone, with a playstyle that holds the line, and with one that attacks. It also repeats the test of late plots from the [roadmap](ROADMAP.md#after-version-07).

What to aim for with the numbers:

- **For each unit, at least two infusions are the best choice in some surrounding.** This is the most important result of the report.
- No infusion is the best for more than about half of all units.
- Against basic lodges at level 3, an infused special lodge wins clearly more often than the 0 to 13% of today. It doesn't have to reach half.
- Change numbers for this, but not rules. Stop after two rounds of changes, and report what is left. The round of balance comes later.

Test what could go wrong: both players as an exact mirror image with every gift and building, saved matches, swapping and selling an infused building, Reforge, Return of the Tide, and every new number at its limits in testing mode.

**Done when** every pair in INFUSIONS.md does what it says.

## B. Gifts you can see

**The test for everything here:** someone who looks at the road for two seconds knows who burns, who is rooted and who has a Gust. On a phone, in a crowd, without reading.

1. **Embers on the enemy.** One to five must look different, from a few sparks to a blaze. Five should make you think "that one is nearly finished". Also on champions, beasts and castles.
2. **Rooted.** Stone climbs up the unit while it holds its place, in clear steps. When it walks or is thrown back, the stone breaks off.
3. **Gust.** A flurry of wind for its 4 seconds, and attacks that are visibly quicker. The movement must still match the moment of each hit.
4. **What units wear.** Basic units wear a gift at all times, as now. Twin Blades and Stone Skin need new looks that fit Gust and Rooted. Special units at level 2 need a look for each of their gifts.
5. **A second or borrowed gift** shows as an effect on the unit, not as another picture of it. Otherwise there are too many pictures.
6. **Beasts** with each of their three gifts.
7. **Infused buildings** show their element at a glance.
8. **The strikes:** slowed enemies, the gust of a Watchfire, healing blows and the healing rain.

Start with a page that shows every gift on every unit, and with crowds, in `mockups/infusions.html`. It doesn't need the contract.

- **Use less, not more.** Crowds are already hard to read late in a match. If a new effect doesn't help to read the fight, leave it out.
- **Measure memory and speed** with 60 units, also with the processor slowed 4 times. Draw pictures only when they are needed.
- Include the calm version, and the limit on flashes.

**Done when** the three gifts that change during a fight can be told apart at the size of a phone.

If something has to go, drop the looks of beasts first, and say so.

## C. Choosing and hearing

1. **Infusing any building.** Tapping one offers its three infusions in the same way as for basic lodges: the element, the price and one short line.
2. **Say what happens here.** The line names who gets it, such as "Units near it leave embers" or "The beast heals". At most 8 words.
3. **Never say which one is best,** and give no hints about good pairs. Finding them is the fun.
4. **The details,** when you hold a card: what the gift does in plain numbers, such as how embers ramp up.
5. **The panel of a building** shows its infusion. For buildings that reach a part of the road, the marks on the road show where it works.
6. **All texts that mention the old gifts:** True Nature, the cards, hints, and the help.
7. **A hint** in the first match, once a building can be infused and you can pay for it: "Tap a lodge to infuse it with a second element".
8. **Sounds:** infusing, in the voice of the element. Five embers on one enemy. The start of a Gust. Stone that closes, and breaks off. Keep them quiet, because they happen often, and add them to `mockups/sounds.html`.
9. **Play the whole match once at the size of a phone** and fix what is too small or too close together in the menus you own.

Texts and the layout don't need the contract. Use made-up data in tests until it is there.

**Done when** someone who has never infused a building understands what they will get before they pay.

If something has to go, drop the sounds of stone first, and say so.

## How to work without playtests in between

- **Decide and go on.** Where this plan leaves something open, choose the simplest answer that fits, and write it down. Only stop if the work can't continue, or would break something that the owner likes.
- **Play it yourself** in a browser: at least two full matches, at 1280x720 and at the size of a phone, and once in the calm version. Look at your screenshots and at the browser's console. B and C do this after merging the newest local state of A's branch.
- All checks from `CLAUDE.md` pass. After a change to rules, `npm run balance` runs to the end.
- Commit in steps that can be undone separately.
- **At the end,** confirm that everything is committed, and write a short report: what is done, what you chose yourself, what is missing, what the final merge needs, and what the owner should look at.

## The final merge

When all three are done, session A puts them together on `feature/sprint-0.8`, which starts from `dev`: first A, then B, then C. Then:

- Everything from the three reports
- A check that pictures, texts and rules agree for every pair, such as the number of embers
- `DESIGN.md` describes the new rules, and `PATCH_NOTES.md` has them in plain words
- All checks, `npm run balance`, and two full matches with everything together

Nothing goes into `dev` before that.

## The large playtest

[INFUSIONS.md](experiments/INFUSIONS.md#what-the-test-should-answer) has the questions. Play at least **two matches with different plans,** such as one that attacks and one that holds the line, and infuse the same unit differently in each.

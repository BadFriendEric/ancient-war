# Version 0.7: your tree, your way

**Done and kept.** The owner played it on 1 January 2027 and released it as version 0.7. The [roadmap](ROADMAP.md#after-version-07) has their verdict.

The plan for the sprint after version 0.6. Three sessions work at the same time, and the owner plays everything together at the end.

**Agreed on 1 January 2027:** no major new mechanics in this version. It finishes the Spirit Tree, makes the game heard, and lets new people in. The ritual circle and champion forms wait. The three tasks below and the single playtest at the end are agreed too. Details marked **(proposed)** are first answers: build them as written, and the owner judges them while playing.

## Why

- **Trees end up alike.** Automated players open 7 of 8 buds in a typical match.
- **Little to decide late.** All plots are full after about 5 minutes of a match that lasts more than 7.
- **The game is silent,** although hits, falls and castles now look heavy.
- **Nobody helps a new player.** A match starts at once, against the only opponent, without a word of explanation.
- **Four units still wear stand-ins,** although the owner has chosen how they should look.

## Who does what

| Task                     | Session                        | Folder                  | Branch                      |
| ------------------------ | ------------------------------ | ----------------------- | --------------------------- |
| **A. The tree, part 2**  | Project scaffold with Phaser 4 | `ancient-war`           | `feature/great-buds`        |
| **B. Special units**     | Ascension cinematic gameplay   | `ancient-war-cinematic` | `feature/special-unit-art`  |
| **C. Welcome and sound** | Game assets and visuals        | `ancient-war-visuals`   | `feature/welcome-and-sound` |

### Whose files are whose

| Session | Owns                                                                                                                   | Leaves alone                                    |
| ------- | ---------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| **A**   | `src/sim`, `src/ai/opponents.ts`, `balance`, everything about the tree and its buds in `src/render`                    | Pictures of units, sound, the start screen      |
| **B**   | `src/render/drawings`, the ways to fall in `effects/falls`, the looks of special units and their lodges                | The rules, buds and the tree                    |
| **C**   | New files for the start screen, hints and sound, `src/ai/gentle.ts`, `src/main.ts`, `config.ts`, the result of a match | The rules, `opponents.ts` and drawings of units |

- **Put new things into new files.** In files that several sessions need, such as `MatchScene.ts`, `PreloadScene.ts`, `Effects.ts`, `BattleEffects.ts` and `testingMode.ts`, only add the few lines that call them. Don't tidy, move or rename anything there.
- If you need a change in someone else's files, write it down for the [final merge](#the-final-merge) instead.
- `CLAUDE.md`, `PATCH_NOTES.md` and `ARCHITECTURE.md` will conflict a little. That is fine: the merge keeps both sides.

## A. The tree, part 2

[SPIRIT-TREE.md](experiments/SPIRIT-TREE.md) has the eight great buds, fruit and the storm seed. Build step 2 of it, with this new rule:

**One great bud for each bough.** (agreed)

- A great bud needs the small bud of its own twig. **(proposed)**
- As soon as one opens, **the other great bud of that bough closes for the rest of the match.** Its petals turn grey and fall. Both small buds stay possible.
- Before you choose, the screen says what you give up, such as "Closes Burning Drums".
- So a tree has at most 12 buds and the storm seed: eight small ones and four great ones. A bough with three buds is finished, and shows its full height, the picture `four`.

Also part of it:

- **All eight great buds,** and the three fruits: Burning Drums, Wall of Ancestors and High Tide. Use the numbers from the document, but compare them with today's fights: units are fewer and tougher than when it was written. For example, Bloodlust's 0.5 seconds for each fallen enemy may now be too little to notice.
- **The storm seed,** which brings back the Stormcaller.
- **A seed takes a full ring of work that counts,** as [proposed after the first playtest](experiments/SPIRIT-TREE.md#after-the-first-playtest).
- **The pictures of great buds and fruit exist** in `treeBuds.ts`, and [mockups/tree.html](../mockups/tree.html) shows them. What a bud does on the road needs an effect of its own. Each must be seen without reading: that is the test for every bud.
- **The opponent** uses great buds, fruit and the storm seed, and chooses between the great buds by its playstyle.
- **The balance report** says how often each bud is opened and wins, and how many of their buds two players share at the end.

**Done when** two players with different playstyles end with clearly different trees.

If something has to go, drop **Echo** first, and say so.

## B. Special units

The owner chose these looks in [mockups/creatures.html](../mockups/creatures.html). Put them into the game in the style of Beast Cloaks 2:

| Unit              | Look                                    | Remember                                              |
| ----------------- | --------------------------------------- | ----------------------------------------------------- |
| **Ash Hounds**    | As in the mockup. The owner's favourite | Three of them must stay readable as a pack            |
| **Hawk Riders**   | A, the Great Hawk                       | They fly over the front line. Landing must be clear   |
| **Spirit Healer** | The second draft                        | You should see who it heals, and that it never fights |
| **Moss Ram**      | The second draft, a living animal       | It walks past everyone, and hits only the castle      |

- **Moss Ram is the agreed name.** Players should no longer read "Ram Bearers" anywhere. Names in the code can stay.
- Each needs: standing, walking or flying, attacking or healing, cheering, its own way to fall, and its lodge. Both sides must be easy to tell apart.
- **Then the last stand-ins:** the lodge of the Stormcaller, which comes back in this version, and the Thunderhead.
- Large sizes stay as they are. How well the lane can be read gets a round of its own later.
- **Check memory and speed** with a full road, also with the processor slowed 4 times. Draw sheets only when they are needed.

**Done when** nothing on the road or on a plot is a stand-in any more.

If something has to go, drop the Thunderhead first, and say so.

## C. Welcome and sound

### The start screen (proposed)

- The valley lies there, alive, with the name of the game above it. One large button: **Play.**
- Below it, one choice: **Gentle** or **Usual** opponent. New players start with Gentle, and the game remembers the last choice.
- Small switches for sound, drums, the calm version and hints.
- After a match, the result offers **Play again** and **Back to start.** Today, any tap starts the next match.
- Testing mode skips the start screen.

### The gentle opponent (proposed)

- It follows the same rules, without any bonus or penalty. It only plays worse: it decides more slowly, buys later and calls fewer gatherers.
- Put it into `src/ai/gentle.ts`, around the usual opponent, so that task A can change that one freely.
- **Test:** the usual opponent should beat it in at least 90% of matches. It must still attack, so that a new player has something to do.

### Hints in the first match (proposed)

Short lines that appear when they are useful, with a light around the place they mean. Never more than one at a time, and at most 12 words each. A hint goes as soon as you do it.

| When                                             | Hint                                                          |
| ------------------------------------------------ | ------------------------------------------------------------- |
| The countdown                                    | Tap your gatherer, then a place to work                       |
| You can afford a lodge                           | Tap an empty plot and build a lodge. It sends units by itself |
| The first enemy unit appears                     | The elements that beat this unit, with their symbols          |
| All four baskets are full                        | Your baskets are full. Tap the tree to call a gatherer        |
| A seed is ready                                  | A seed is ready. Tap the tree and choose what grows           |
| The first Ascension                              | The match waits. Choose one power                             |
| The enemy reaches your castle for the first time | Your castle is under attack. Build what beats them            |

- They are on for the first match, can be skipped with one tap, and can be switched on again at the start.
- Keep what decides when a hint appears free of Phaser, and test it.
- The match doesn't stop for hints.

### Sound

The game should sound like its world: **skin drums, bone, wood, stone, water and breath.** Nothing electronic, and no melody that gets tiring. **(proposed)**

- **Made by code,** with the sound functions of the browser. That needs no downloads, licences or new packages, and fits how the art is made.
- **Each element has a voice:** Fire crackles and snaps, Water drips and rolls, Earth knocks like stone, Air whistles and breathes. A player should be able to hear what is fighting.
- **Loudness follows importance,** in the same three sizes as damage numbers. Ordinary hits are soft ticks. What you chose or waited for is loud.
- **Drums instead of music:** a slow heartbeat that gains layers as a fight grows or nears a castle, and falls silent in quiet moments.

In this order:

1. **The big moments:** the horn at the start, the clash and the choice of a power, a beast hatching, the Sleeping Giant, the storm, Commands, champions falling, a castle breaking, victory and defeat
2. **Your decisions:** choosing a gatherer, building, a new level, planting a seed, a bud opening, a full basket, something that isn't possible
3. **Fights:** hits by element and size, falls, healing, the cheer
4. **The valley:** river, wind and birds, very quiet
5. **Drums**

Rules:

- Never more than about 12 sounds at once. The least important one gives way.
- The same sound never plays twice within 60 milliseconds, and its pitch varies a little. Crowds must not rattle.
- The enemy's sounds are quieter than yours.
- No sound carries information that the picture doesn't also show.
- Silence while the match is paused or the page is hidden. Browsers only allow sound after a tap, which the start screen brings.
- One file decides which sound plays when and how loud, free of Phaser and tested. It listens to the moments that effects already use.
- **Make a page, `mockups/sounds.html`, with a button for every sound,** because a session can't hear its own work. Measure loudness instead, so that nothing clips or sticks out. The owner listens.

**Done when** someone who has never seen the game can start a match, build, call a gatherer and plant a seed without help, and hear when something important happens.

If something has to go, drop the valley sounds first and the drums second, and say so.

## How to work without playtests in between

Nobody stops to let the owner play. Each session checks its own work instead:

- **Decide and go on.** Where this plan leaves something open, choose the simplest answer that fits, and write it down. Only stop if the work can't continue or would break something that the owner likes.
- **Play it yourself** in a browser: at least two full matches, at 1280x720 and at the size of a phone, and once in the calm version. Look at your screenshots, and at the browser's console.
- All checks from `CLAUDE.md` pass. After a change to rules, `npm run balance` runs to the end.
- Commit in steps that can be undone separately.
- **At the end,** confirm that everything is committed, and write a short report: what is done, what you chose yourself, what is missing, what the final merge needs, and what the owner should look at.

## The final merge

When all three are done, session A puts them together on `feature/sprint-0.7`, which starts from `dev`. It merges the tree first, then the special units, then welcome and sound. Then it adds what none of them could do alone:

- Sounds for the great buds, for fruit that is ripe or used, and for the Stormcaller
- A hint for the first ripe fruit
- Everything from the three reports
- All checks, `npm run balance`, and two full matches with everything together

The owner plays this branch. Nothing goes into `dev` before that, so a part that doesn't work can still be left out.

## The large playtest

1. Did you plan your tree, and did closing one great bud hurt in a good way?
2. Was there something worth deciding after 5:00?
3. Which great bud or fruit was the best, and which one didn't you notice?
4. Did sound make fights better? What annoyed you after three matches?
5. Could you recognise each special unit at once?
6. **Watch someone new play their first match, and don't help them.** Where do they get stuck?

## Known risks

- **Sound is the least certain part.** Sounds made by code can be thin or harsh, and no session can hear them. If they don't convince, keep what decides when they play, and replace the sounds with recordings.
- **Three large changes at once** make it harder to say what caused a problem. That is why the branches stay separate until the end.
- **Great buds could make a strong player stronger.** Balance comes after this version.
- **A longer wait for feedback.** If a task turns out very different from this plan, it is better to ask early.

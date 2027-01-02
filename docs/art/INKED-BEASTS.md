# Inked Beasts (IB)

**The next art style of the game:** soft, chunky beasts with dark outlines and bold skulls, on a bright island, with smooth movement. The owner chose it on 2 January 2027, after six rounds of mockups. It was first planned as Beast Cloaks 4, and older notes may still call it that.

**The four basic units and both champions are in the game,** as a style that [testing mode can switch on](#in-the-game). Everything else exists only as mockups. Until Inked Beasts is released, [anything new in the game is drawn in Beast Cloaks 2](ART.md#which-style-to-use). [What was chosen](#what-was-chosen) and [the look](#the-look) come from the owner's choices, and whatever is marked **(proposed)** isn't agreed.

## How we got here

1. **Beast Cloaks 3 went too far.** Playtesters and the owner preferred the bright, simple look of Beast Cloaks 2, with its soft shapes and colours that pop. They liked the new layout, and some details such as the beak and the weapons.
2. **Smoother movement was the largest improvement** of the first mockups: "a huge huge huge upgrade". Soft and chunky shapes were popular, and so were finely made skulls.
3. **Creatures instead of people in cloaks.** In the second round, "Little beasts" won, together with the dark lines and skulls of another mockup. Joined, they became Inked Beasts.
4. **Six reviews** then settled the pieces that everything else builds on.

## What was chosen

| Piece                    | Choice                                                                                                                                                         | Mockup              |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- |
| **Fire unit**            | A fox with a burning tail                                                                                                                                      | `beast4-units`      |
| **Air unit**             | A wading bird with a long beak                                                                                                                                 | `beast4-units`      |
| **Earth unit**           | A stone bear, larger than the others                                                                                                                           | `beast4-units2`     |
| **Water unit**           | A jellyfish mage that wears the skull of a deep-sea fish                                                                                                       | `beast4-levels2`    |
| **Levels 2 and 3**       | The element awakens in the animal, and its headdress of bone grows with it. At level 3, the fox is a glowing coal with a black skull                           | `beast4-levels2`    |
| **Lodges**               | Beast homes: each has a shape of its own, with a large skull, a door that looks at you, and paws. The water home is a coral reef with a fish skull and a pearl | `beast4-buildings`  |
| **Castles**              | Clearly larger. The mockups use 150% of today's size                                                                                                           | `beast4-buildings`  |
| **Spirit Tree**          | A banyan. Its leaves move slowly                                                                                                                               | `beast4-village2`   |
| **Gatherers**            | Villagers in loincloths, with masks of bone                                                                                                                    | `beast4-village2`   |
| **Sites**                | Places where the village works, with a waterfall, and large gems for Earth                                                                                     | `beast4-village2`   |
| **Island**               | A sleeping giant, in the evening and by day. Both stay                                                                                                         | `beast4-island`     |
| **Your champion**        | A lion with a mane of fire                                                                                                                                     | `beast4-champions2` |
| **The enemy's champion** | A crocodile. It is fine that the two sides have different animals                                                                                              | `beast4-champions3` |
| **Awakened champions**   | From the last Ascension at 6:00 until the end of the match, not only during the clash                                                                          | `beast4-champions2` |

The mockups are in `mockups/`, on the local branch `mockups/beast-cloaks-4`. Each folder has one `.html` file that opens with a double click.

## In the game

Open `/ancient-war/?art=inked-beasts` on the dev server, or choose **Inked Beasts** under "Art style" in testing mode. Whatever isn't drawn yet comes from Beast Cloaks 2. [ART-SETS.md](ART-SETS.md#inked-beasts-in-code) explains the code.

- **Basic units** have three levels. They wear no gifts yet, so a small sign shows an infusion.
- **A champion awakens at the last Ascension,** and stays that way. With a relic or a form, it still looks as in Beast Cloaks 2, before and after.
- **The bird's blade** flies out, comes back and is caught. **The jellyfish's ball of water** leaves six ticks early, so that it arrives with the damage. Its reach is still that of the Tide Spear.

Measured on 2 January 2027, with everything drawn while the game runs:

| Sheets                                 | Beast Cloaks 2 | Inked Beasts  |
| -------------------------------------- | -------------- | ------------- |
| The four units at level 1              | 18 MB, 0.8 s   | 49 MB, 1.6 s  |
| The four units at level 2              | 30 MB, 0.9 s   | 66 MB, 2.3 s  |
| The four units at level 3              | 55 MB, 1.0 s   | 134 MB, 3.3 s |
| Both champions                         | 25 MB, 0.9 s   | 89 MB, 2.0 s  |
| Both champions once they have awakened | the same ones  | 100 MB, 2.3 s |
| Everything in a large late fight       | 211 MB         | 378 to 388 MB |

- **That is above the [limit of 250 MB](../ARCHITECTURE.md#pictures)** on computers, so sheets that are off screen for a while are let go and drawn again. Fewer pictures or less sharpness would help, and so would painting this style ahead.
- **The tallest ones don't quite fit below the top of the screen.** The flames and elements above an awakened champion lose about 15 pixels while it stands, and up to 46 when it draws back to strike. The leaves of a bear at level 3 lose about as much when it lifts its paws.

## The look

- **Soft, chunky shapes with a dark outline.** The line around the whole animal is thicker than the lines inside it.
- **Bold, simple skulls** with glowing eyes. A champion's skull is its own living face.
- **Animals first.** Tails, beaks, wings, and legs that bend like those of real animals. They may still fight like people.
- **Each unit has its own shape and size.** You should know it by its outline alone.
- **Bright colours, and one clear colour for each element.** Shade is blue or violet, never grey or black.
- **Fire grows out of whatever carries it.** It streams along the real path, stays behind the body and never crosses a face.
- **Yours is round and blue, the enemy's is spiky and red.**
- **An island tribe.** Loincloths, leaves, bone and shells. Nothing that looks dressed for snow.
- **Cute must still be badass.** The owner turned down sites that were "too cute", and an otter that seemed to wear pyjamas.
- **Nothing in the land moves fast.** Spinning leaves looked strange.
- **Invented peoples only.** No patterns, tattoos or buildings of real peoples, and no fans of feathers on heads.

## Movement

**If something feels unfinished, first improve how it moves,** and only then add to the drawing. Every important movement has four parts:

1. **Getting ready:** a short movement the other way.
2. **The action:** fast, and along a curve.
3. **The stop:** a tiny pause when it hits.
4. **Coming to rest:** fur, tails and cloth arrive late and swing out.

- **Each unit walks and attacks in its own way.** In Beast Cloaks 2, all basic units share one walk.
- **Large moments come from the body,** not from more sparks. The [fights were made calmer](../experiments/SEEING-THE-FIGHT.md), and that stays.
- **Lodges and buying need movement too. (proposed)** A lodge jumps when it sends someone, and a new building drops or grows into place.

## The land

- **The land is a stage.** It is softer and paler than anyone who walks there.
- **Several maps, later.** A map is a picture of the land and one for the clash, which takes place in the same light. Units and buildings stay the same, and no map is better for anyone. They could be picked at random, chosen or unlocked.
- **The two maps need other names,** because Sleeping Giant is already a building.

## What to watch

- **Memory.** Smoother movement needs about 45 to 85% more pictures for each unit. Measure a whole match with many kinds of units before drawing everything.
- **Size.** Awakened champions reach almost to the top of the screen, and can hide units behind them. Larger castles and lodges must not cover the road or their neighbours: plots are only 101 pixels apart.
- **The water unit needs a rule change.** The owner wants a mage that fights from further back, but not as far as the Wind Slinger. That changes the balance, so it is a task of its own. Until then, the picture must fit today's reach.
- **Names.** "Tide Spear" doesn't fit a jellyfish. New names are open.

## Steps **(proposed)**

Each step ends with the owner looking at it. **The game keeps Beast Cloaks 2 until the owner switches.**

1. **Build what was chosen into the game, as a style you can switch on.** Whatever isn't redrawn yet comes from Beast Cloaks 2. Judge it in real matches with many units. _Units and champions are built, and wait for the owner's playtest._
2. **The champion's lodge and the four [champion forms](../experiments/CHAMPION-FORMS.md).**
3. **Special units and their lodges,** the other buildings, and the creatures of the ritual circle.
4. **The clash, cards, signs and effects.**
5. **Paint it ahead in the build,** and test loading and memory on a computer and a phone.
6. **Make it the style of the game,** once playtesters prefer it in real matches.

## Open questions

1. **How do forms and awakening fit together?** A lion can become a Mammoth Rider at about 3:30, and champions awaken at 6:00. Does each form have an awakened look, and do both sides share the same four forms?
2. Should the Stormcaller become a flying fox? The owner loved it in Beast Cloaks 3.
3. What are the new names of the units and the two maps?

## How to ask for changes

| Instead of      | Better                                                                     |
| --------------- | -------------------------------------------------------------------------- |
| "More detail"   | Which part, and how far away you still want to see it                      |
| "Flashier"      | Which moment, and whether the body or the effect should be bigger          |
| "More polished" | What looks unfinished: the start, the hit, the stop, or the swing after it |
| "Better"        | What has to stay exactly as it is                                          |

## What happens to Beast Cloaks 3

- **It is archived:** it stays in testing mode as it is, and gets no new drawings.
- **Don't paint it ahead** in the build.
- **Once IB is in the game,** ask the owner whether version 3 can go. It makes changes to shared code slower.

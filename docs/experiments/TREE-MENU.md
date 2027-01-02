# Calling gatherers and planning the tree

**Built on 1 January 2027, and not played by the owner yet.** Its rules are in [DESIGN.md](../DESIGN.md#screen). What was decided while building is [at the end](#decided-while-building). It makes two things clearer that the owner stumbled over in the playtest of infusions. What a bud does, what things cost and how gatherers learn all stay the same. What is marked **(proposed)** is a first guess.

## What the playtest showed

- **Calling a gatherer is confusing.** It hides in the menu of the Spirit Tree. When the baskets are full, a gatherer stands by the tree who isn't yours yet. They look ready to work, but tapping there only opens that menu.
- **The menu of the tree is unclear.** The owner thought that a great bud replaces the small one before it. In fact both stay active, and only the other great bud of that bough closes.
- **Managing seeds from the tree is fun.** The owner enjoys tapping the tree, seeing which buds can be planted, and choosing one. That stays.
- **The rest of the path is clear enough for now:** rings, seeds and planting.

## 1. Calling a gatherer

1. When the baskets are full, the next gatherer comes and waves beside them, so that they look different from someone who is already yours.
2. Tap them. All four sites light up, and the price shows.
3. Tap a site. That pays, and the gatherer goes there. A tap anywhere else cancels, and nothing is paid.

- **Choosing the site is the confirmation.** There is no extra button, and nobody is paid for and then stands idle.
- **The first walk still takes no time.**
- **Tapping the baskets before they are full** shows how much you have of each element, and which you lack most.
- **If you spend the elements on something else,** the gatherer leaves again. If someone had just selected them, that ends too.
- **With five gatherers,** baskets and gatherer are gone, as today.
- **A free gatherer** comes in the same way, and the price says "for free".
- **Calling disappears from the menu of the tree.**

## 2. The tree

Tapping the tree opens one picture of everything that can grow. It is for planning and for planting.

```
       FIRE                        WATER             and so on
Bloodlust  or  Burning      Return of  or  High
     |          Drums       the Tide       Tide
     |            |            |             |
  Frenzy       Spoils      Calm Blood     Flowing
      \          /              \         Wisdom
       \        /                \        /
```

- **It grows upwards.** Each bough has two twigs, army and village. The small bud is below, and the great one above it.
- **Lines connect them,** and fill with the colour of the element as buds open. Frenzy visibly stays lit when Bloodlust opens above it.
- **"Or" stands between the two great ones,** so that everybody knows early that they only get one. The one that closes turns grey.
- **Names (proposed):** a small one is a **bud**, and a great one a **blossom**. "Fruit" stays the word for what you tap to use, and hangs on the blossoms that have one.
- **The storm seed** stands between the Fire and Air boughs, or beside the tree if that doesn't fit.

### Planting

1. Whatever a seed could open now glows.
2. Tap any bud to read what it does, also those that are closed or far away.
3. If you can plant it now, a **Plant** button stands beside the text. It sends the gatherer.

- **The second, dark screen goes.** Today, tapping a golden card leads there, and you choose once more. The number of taps stays the same.
- **Planting needs the button** because it can't be undone, and because a blossom closes its rival.
- **The text of a blossom says both things,** such as "Frenzy stays. Closes Burning Drums."
- **Tapping a gatherer with a seed, and then the tree,** opens the same picture, with only the buds of that seed glowing.
- **If several gatherers carry a fitting seed,** the game sends the first one, as today.
- **While the tree grows,** nothing glows, and the picture says how many seconds are left.
- **The match goes on meanwhile,** so the road must stay visible. The picture only covers the village.

### Left out

- **Marking a blossom as your goal.** The lines should be enough.
- **Any change to rings, seeds or grey parts.** Look at this again when people with less experience have played.

## Not part of this

Sizes and places in the village. [Seeing the fight](../ROADMAP.md#seeing-the-fight) will probably change both, and has its own plan. So don't move anything in `map.ts`, and keep the picture of the tree independent of where the tree stands.

## Notes for building it

- **Calling needs the site in the command,** such as `{ type: 'buyGatherer', to: 'fire' }`. The screen doesn't know the ID of a gatherer that doesn't exist yet, so two commands would be fragile. Opponents send the same command. Check whoever still relies on waiting gatherers: the start of a match, `gentle.ts`, hints and sounds.
- **`placeOptions.ts`** has `callOptions` and `treeOptions`. `BudChoice.ts` is the dark screen. Delete what nobody needs any more.
- **The plan of the picture** (places, lines, states and texts) belongs in a file without Phaser, with tests. Add it to the list in `CLAUDE.md`.
- **Room:** 16 buds beside each other in pairs leave about 160 pixels for each twig. Long names such as "Wall of Ancestors" need two lines. Text has at least 24 game pixels, and tap areas at least 88. If it doesn't fit, say what you would leave out.
- **Hints:** "Your baskets are full. Tap the tree to call a gatherer" has to change, and its light belongs on the waiting gatherer.
- **Other sessions** are working on `bake.ts`, `unitArt.ts`, `fileArt.ts`, `packing.ts`, `testingMode.ts` and `drawings/ink`. Don't change those files.
- Afterwards, describe the result in `DESIGN.md` and `PATCH_NOTES.md`.

## Questions while playing

1. Did you know at once who the waving gatherer is, and what to do?
2. Did you ever pay for a gatherer, or send one, without wanting to?
3. Could you say, before planting, what stays and what closes?
4. Did you look at the tree to plan, before you had a seed?
5. Could you still follow the fight while it was open?

## Decided while building

- **The picture lies below the road,** over the village and three plots, with the text below it and left of the powers. The road, both castles and the powers stay free.
- **The boughs are in the order of the sites:** Earth, Water, Fire, Air. So Fire and Air are neighbours, and the storm seed fits between them.
- **Each tile is 122 by 88 pixels.** Everything fits with names in two lines. What a bud does only shows after a tap, because there is no room for it in the tiles.
- **Whoever waves has a plus above their head,** like an empty plot. At this size, waving alone is easy to miss.
- **Tapping the full baskets** means the same as tapping whoever waves.
- **If you look at the baskets while they fill up,** you still have to tap the gatherer. Otherwise, a tap meant for a site could pay by accident.
- **With a storm seed,** tapping its gatherer and then the tree already shows its text. Planting it now needs the Plant button too. It used to happen at once.
- **The picture closes** with a tap on the land, like every other panel. There is no extra button for it.

# Experiment: focus on a decision

When a menu opens, the picture moves a little closer and everything else gets slightly darker. This should help you concentrate on the decision. **Nothing is built yet.**

Items marked **(proposed)** are suggestions that haven't been agreed. All numbers are first guesses.

## The idea

From the owner:

- Tapping a place, such as a building, opens its menu as it does today.
- The camera zooms in slightly, by about **10%**.
- Everything except the menu is **very slightly** greyed out.
- The player should feel helped, not interrupted.

Everything below is **(proposed)**.

## The main question

**The battle goes on while a menu is open.** So you have to be able to follow it out of the corner of your eye. The effect has to guide the eye without hiding anything: if you miss something on the road because of it, it is too strong.

## How it looks

| Part                                  | While a menu is open                                                                             |
| ------------------------------------- | ------------------------------------------------------------------------------------------------ |
| **The menu**                          | Full brightness, and always the same size                                                        |
| **The place you tapped**              | Full brightness, so that you see what the menu is about                                          |
| **What the menu is about**            | Full brightness, such as the reach or the neighbours of a building, and the two buds of the tree |
| **The road and the units**            | A little darker, at most half as much as the rest                                                |
| **The rest of the land**              | About 25% darker, and a little less colourful                                                    |
| **Elements, clock, powers and pause** | Unchanged. You need the elements to decide                                                       |

- **The zoom leans towards the place you tapped,** but never so far that a castle or a part of the road leaves the screen. If 10% is too much for that, zoom less.
- **Opening takes about 0.2 seconds, and closing 0.15.** The menu reacts to taps from the first moment, so the effect never makes you wait.
- **Going from one menu to the next** keeps the darkness, and the camera glides over. It doesn't zoom out and in again.

## When it happens

| You                                      | Darker | Closer | Why                                                                                             |
| ---------------------------------------- | ------ | ------ | ----------------------------------------------------------------------------------------------- |
| Tap a building, the tree or the champion | Yes    | Yes    | You make a decision about one place                                                             |
| Tap an empty plot                        | Yes    | Yes    | The same. The reach on the road stays bright                                                    |
| Select a gatherer                        | A bit  | No     | You are about to tap somewhere else, so nothing may move. The places they can go to stay bright |
| Place the spots of a Command             | No     | No     | It has its own look, and you need the whole road                                                |
| Choose at an Ascension, or pause         | No     | No     | These fill the screen already                                                                   |

If an Ascension begins while a menu is open, the effect ends at once.

## Calm version

With the calm switch, or if the device asks for less motion, the picture only gets darker. It doesn't zoom.

## How we test it

**Testing mode gets a switch** with three settings, so that they can be compared in the same match:

1. **Off,** as today
2. **Darker**
3. **Darker and closer**

The strength of both is adjustable there too: zoom from 0 to 15%, and darkness from 0 to 50%.

Play one match with each, on a desktop and on a phone. The darkness probably does most of the work, while the zoom is a matter of taste. You open menus dozens of times in a match, so judge the zoom at the end of one and not after the first tap.

### Questions while playing

1. Did it help you decide, or did you only notice it at first?
2. Did you miss anything in the battle while a menu was open?
3. Did the zoom ever annoy you, or make you tap the wrong place?
4. Did you turn it off in the end?

## Known risks

- **Tiring.** A camera that moves at every tap can get on your nerves, or make some people feel sick. Smaller and faster is safer.
- **Wrong taps.** Places move while the camera does. Taps have to hit what you see at that moment.
- **Blurry pictures.** Units and buildings are drawn for exactly their size, so they may look softer when enlarged.
- **Less of the screen.** On a phone, 10% closer hides a strip at the edges, which must never contain anything you need.

## Notes for building it

- It only changes the picture, so nothing in `src/sim` changes, and the match never slows down.
- **The match has a single camera today.** The menu, the status bar, the row of powers and the other buttons may not zoom, so they need a camera of their own. Each object must be drawn by only one of the two. Build this first, without any visible change, and check that every tap still works.
- `popupPosition.ts` finds a spot for the menu from places on the land. Convert them for the zoomed picture, and use where the camera will end up. Otherwise the menu moves, or covers the place.
- The better payoffs for buildings (`feature/building-payoffs`) shake the main camera when something big goes off. Start once they are in `dev`, and make sure that shaking and zooming work together.
- Darkness can be one dark layer between the land and what stays bright. That is cheaper than a filter over the whole screen. Losing colour needs a filter, so leave it out if a phone gets slower.
- Keep the calculation of zoom and position in a file without Phaser, with tests: the castles and the road always stay in the picture.
- Check `isCalm` in `effects/calm.ts`.

## Build it in steps

1. The second camera, with no visible change.
2. The darkness, and the switch in testing mode.
3. The zoom. Then the owner plays it.

If the owner keeps it, describe it in [DESIGN.md](../DESIGN.md#screen).

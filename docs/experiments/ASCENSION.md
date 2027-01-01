# Experiment: the clash

Built and kept. [DESIGN.md](../DESIGN.md) describes the rules as they are now, and this document explains the reasons.

Items marked **(proposed)** are suggestions that haven't been agreed. Times are first guesses to change in testing mode.

## The idea

Three times per match, the battle stops and the two champions clash in a full-screen cinematic. Then both players choose a power while the champions are still locked together. The inspiration is the clash in _Injustice 2_: the fight stops, the fighters taunt each other, both players secretly decide, and then it is resolved. We take the rhythm, not the look or the words.

**The pause always takes equally long.** Today it ends as soon as both players have chosen, so no longer scene can play. A fixed length also hides how quickly the enemy decided.

What players choose from, and what the powers do, stays the same.

## What is agreed

- **A fixed sequence:** 3 seconds of clash, 10 seconds to choose, and then the reveal of 1.5 seconds on top.
- **You can change your choice** until time runs out.
- **Nobody wins the clash.** Both champions grow equally, and the scene looks even.
- **Each clash is bigger than the last:** first the two warriors, then the spirits of their beasts, then all four elements breaking loose. The first is built and played on its own before the others.

The sections below explain each of these. The sequence and the choices are built, and the first clash is in the game.

## The sequence

| Phase        | Length                | What happens                                                    |
| ------------ | --------------------- | --------------------------------------------------------------- |
| **Clash**    | 3 seconds             | A full-screen scene. Nothing can be tapped                      |
| **Choosing** | 10 seconds            | The champions strain against each other above the three choices |
| **Reveal**   | 1.5 seconds, as today | They break apart, and both choices are shown                    |

- The whole sequence takes 14.5 seconds. Choosing took 7 at first, which was too short for a new player. The reveal comes on top, because it is where the clash pays off. If it feels too long, take the time from choosing.
- Choosing never ends early, even when both have chosen.
- Until time runs out, you can still change your choice. This gives the wait a purpose.
- Someone who doesn't choose gets a random power, as today.
- Your current choice has a thick border and a check mark. The others stay easy to read.
- The enemy's choice stays hidden until the reveal. The screen doesn't show whether they have chosen.
- Match time stands still throughout, as today.

### Nobody wins the clash

Both champions grow equally, so the scene must look even. It says nothing about who is ahead.

It is a vision, not something that happens on the road. It also plays when a champion hasn't arrived yet or has fallen, and nobody on the road is moved or hurt by it.

## The scene

### Clash: 3 seconds

The beats and their times are a starting point for the mockups. **(proposed)**

| Time        | Beat         | What you see                                                                           |
| ----------- | ------------ | -------------------------------------------------------------------------------------- |
| 0.0 - 0.4 s | **Break**    | The battle freezes and darkens. A jagged diagonal tears the screen into two halves     |
| 0.4 - 1.3 s | **Face-off** | One champion's head and shoulders in each half. Their eyes light up, and they taunt    |
| 1.3 - 1.9 s | **Charge**   | Both rush towards the middle, trailing all four elements                               |
| 1.9 - 2.2 s | **Impact**   | They collide. The picture holds for a moment, with one flash and one shockwave         |
| 2.2 - 3.0 s | **Lock**     | Weapon against weapon, they push. The view pulls back, and the choices rise from below |

### Choosing: 10 seconds **(proposed)**

- The champions stay locked in the upper part of the screen, in a movement that repeats. The choices keep the lower part, as today.
- **Reading comes first.** The scene is calm enough here that all three choices can be read easily.
- In the last 2 seconds, the tension rises: they shake, and the elements swirl faster.

### Reveal: 1.5 seconds **(proposed)**

- The champions throw each other back. Each glows in a way that fits the chosen power, and the choice is named beside them.
- The view returns to the road, where both champions grow.

### Each clash is bigger than the last

| Time | Theme                        | New each time                                         |
| ---- | ---------------------------- | ----------------------------------------------------- |
| 0:20 | **They meet**                | Only the two warriors and their weapons               |
| 3:00 | **The beasts wake**          | The spirits of their beasts rise behind them and roar |
| 6:00 | **The elements break loose** | Fire, water, earth and air tear the scene apart       |

Build and play the first one alone. The others add to it, and only start once the first is fun.

### The two champions **(proposed)**

- They stay equal and without an element of their own, as agreed earlier.
- Up close they still need to look like two tribes. Yours has smooth, round war paint and pale blue light. The enemy's has jagged paint and red light. Shape matters as much as colour.
- Taunts are gestures and roars at first. A short line for each, of five words at most, is an option to try in the mockup. There is no sound in the game yet.

## Rules for the picture

- Never more than three flashes in a second. One big flash at the impact is enough.
- **Calm version:** the same length, without flashes, shaking or fast movement. For example, a slow face-off that fades into the lock.
- Text of at least 24 game pixels.
- Aim for 60 frames per second on a phone. The battle behind it stands still, so it can be hidden or drawn once as a picture.
- If effects aren't available on a device, the choices must still work.

## How the two sessions work together

The rules decide the time, and the scene only follows it. That way it can't run late, and testing mode can pause it, step through it and speed it up.

The scene is one class, `AscensionCinematic` in `src/render/effects/AscensionCinematic.ts`. The gameplay session makes a simple stand-in, and the art session replaces what is inside.

| It is told each frame | Meaning                                                       |
| --------------------- | ------------------------------------------------------------- |
| `phase`               | `clash`, `choosing` or `reveal`                               |
| `progress`            | How far through that phase, from 0 to 1, smooth between ticks |
| `ascension`           | 0, 1 or 2                                                     |
| `own` and `enemy`     | The chosen powers, or `null`. The enemy's only in the reveal  |
| `calm`                | Whether to show the calm version                              |

- Outside an Ascension, it is told `null` instead.
- `ascensionTiming.ts` works these out from the ticks left. The class only draws, and nothing in it can be tapped.
- The same input always gives the same picture, apart from small random details. So the scene can start anywhere and jump.
- The choices, their timer and all taps stay in `AscensionChoice.ts`, in front of the scene.
- The choices rise during the last 0.8 seconds of the clash and cover everything below 412 game pixels. In the calm version, they fade in instead.
- The status bar and the switch for calm effects stay in front of the scene, but the switch doesn't work during the clash.
- All three lengths can be changed in testing mode, under "Ascensions".
- Everything works with a clash of length 0. Then the choices appear at once.

## Risks

- **Too long, too often.** Three pauses add about 35 seconds to a match, and nobody can skip them. If players get impatient, shorten the later ones.
- **Interrupting the battle.** Stopping at an exciting moment may annoy. A short warning before it could help.
- **Close-ups need new drawings.** The champion is drawn for about 90 pixels. At full-screen size, it needs far more detail. This is most of the work.
- **Too busy to choose.** 10 seconds are enough only if the choices are easy to read.

## What the test should answer

1. Is it exciting the first time, and still fine the tenth time?
2. Are 10 seconds enough to read and decide, and not boring once you have?
3. Do you understand at once that both champions grow equally?
4. Do you find your way back into the battle afterwards?
5. Does it run smoothly on your phone?

## Later

- Betting elements on the clash, as fighters bet meter in _Injustice 2_. This would be a new rule. See "The secret offering" in [ROADMAP.md](../ROADMAP.md#ideas-to-come-back-to).
- A different scene for each tribe, once players can choose one.
- Sound and voices.

# The battle on a plateau: two mockups

**The owner chose A on 1 January 2027. Nothing in the game has changed.** The battle is on a plateau under the moon, and your village lies below the cliff.

- **A:** all eight plots in one row at the foot of the cliff, each below the part of the road it affects.
- **B:** four plots at each side, with a sign on the cliff where each defence works.

## Look at them

- **Pictures:** open `index.html` in a browser. Keys 1 to 4 switch the layout.
- **Moving:** run `node mockups/plateau/start.mjs` in this worktree first. Then choose "Moving" on the page.

## How much of a typical unit isn't hidden by other units

Automated matches, in Beast Cloaks 3, each over six instants within ten seconds:

| Scene         | Today | Deep road | Plateau |
| ------------- | ----- | --------- | ------- |
| Quiet start   | 100%  | 99%       | 100%    |
| 8 against 8   | 50%   | 63%       | 60%     |
| 17 against 12 | 31%   | 48%       | 49%     |
| 26 against 18 | 27%   | 44%       | 49%     |

Units of which less than a quarter shows:

| Scene         | Today | Deep road | Plateau |
| ------------- | ----- | --------- | ------- |
| 8 against 8   | 33%   | 17%       | 13%     |
| 17 against 12 | 41%   | 10%       | 11%     |
| 26 against 18 | 44%   | 24%       | 19%     |

- The battle is the same in A and B. It was measured in A. The quiet start is a single picture.
- A few points between the deep road and the plateau are chance. The distance to today is not.
- These numbers can't be compared with those in `SEEING-THE-FIGHT.md`, which are from other matches and Beast Cloaks 2.

## How it is made

`start.mjs` copies `src` into `dist/plateau`, which git ignores, and changes the copy with `game.patch`. Places and sizes are in `mock.ts` of that copy, the land in `drawings/ink/plateau.ts`. The ritual circle follows the clock and no rules.

- `shoot.mjs "A:267@476,B:267@476"` takes pictures and measures. The server has to run. `webp.mjs` makes them small for the page.
- `survey.mjs 1 50` counts units in automated matches, `rows.mjs 1 10` how calmly units keep their rows, and `taps.mjs A` checks the areas to tap.

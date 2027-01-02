# Testing loading and memory on a phone

Computers hide both problems: they draw quickly and have plenty of memory. This takes about 15 minutes, and is worth doing before each release and after adding a style. How pictures are loaded is described in [ARCHITECTURE.md](ARCHITECTURE.md#pictures).

## Start it

The phone and the computer must be in the same Wi-Fi.

1. On the computer, in the folder of the branch to test:

   ```
   npm run build
   npx vite preview --host
   ```

   `npm run dev` is not enough: there, pictures are drawn while the game runs, as they were before.

2. If Windows asks about the firewall, allow private networks.
3. On the phone, open the "Network" address that it prints, with `?dev&start` at the end. For example `http://192.168.1.20:4173/ancient-war/?dev&start`.
4. Hold the phone sideways. "Testing mode" on the right edge opens the panel, and its line "Pictures" has the numbers.

## Loading

1. Close the tab, open the address in a private tab, and wait until the land is there. A private tab has nothing saved from before.
2. Read "ready after". It counts from opening the page until the land can be seen.
3. Do it three times and note the middle one.

| What it says    | Good            | If not                                                                                    |
| --------------- | --------------- | ----------------------------------------------------------------------------------------- |
| `ready after`   | Below 4 seconds | Write down the phone and the browser. Compare with the live game, which needs a stopwatch |
| `painted ahead` | It is there     | The pictures are missing: it is the dev server, or a style that isn't painted ahead       |
| `drawn here`    | 0               | A file is missing or couldn't be loaded, so the phone had to draw                         |

## Memory

1. Play one whole match, with units of several kinds, a champion and at least two Ascensions. A faster speed in the panel is fine.
2. Look at "Pictures" a few times, and at the end. Note the number behind "at most".
3. Go to another app for a minute, then come back. Everything must still be there. For a moment, pictures may stand still.
4. Start a second match without closing the page. The number must not keep growing from match to match.

- **Phones aim for 150 MB.** What is on screen always stays, so large battles go above it. Up to about 300 MB was normal on a computer.
- **The page loads again by itself, or the browser says that there was a problem:** that is the phone stopping a page that needs too much. Note the last number you saw.
- **Empty or black pictures** that stay for more than a second or two are a mistake. Take a screenshot.
- **Another limit:** add `&memory=100` to the address, and compare. Lower means less memory, but more loading.

## What to send back

The phone, the browser, "ready after", "at most", "drawn here", and whether the page ever loaded again by itself. These numbers also decide whether textures that stay compressed on the graphics card are worth their cost.

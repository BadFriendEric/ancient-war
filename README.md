# Ancient War

A strategy game for the browser that never asks for fast clicking. Two tribes fight over one valley. You choose what to gather, what to build and what your people become, and your army fights on its own.

**[Play it](https://badfrienderic.github.io/ancient-war/)** against a computer opponent. A match takes about 10 minutes.

It is in development at version 0.7. Version 1.0 will be the public beta.

## Documents

| Document                             | What it is                               |
| ------------------------------------ | ---------------------------------------- |
| [Patch notes](PATCH_NOTES.md)        | What changed in each version             |
| [Design](docs/DESIGN.md)             | The rules of the game as it is today     |
| [Roadmap](docs/ROADMAP.md)           | The way to 1.0, known problems and ideas |
| [Architecture](docs/ARCHITECTURE.md) | How the code fits together and why       |
| [Phone test](docs/PHONE-TEST.md)     | Loading and memory on a real phone       |
| [Art style](docs/art/ART.md)         | How the game looks, and how to change it |
| [Art sets](docs/art/ART-SETS.md)     | How to switch between art styles         |
| [Visuals](docs/art/VISUALS.md)       | The plan for effects and art             |
| [CLAUDE.md](CLAUDE.md)               | Rules for working on the code            |

Experiments, each with its reasons:

| Experiment                                 | State                                       |
| ------------------------------------------ | ------------------------------------------- |
| [Elements](docs/experiments/ELEMENTS.md)   | Kept: the wheel, lodges and infusions       |
| [Offering](docs/experiments/OFFERING.md)   | Kept: calling gatherers                     |
| [Ascension](docs/experiments/ASCENSION.md) | Kept: the clash. Two more scenes planned    |
| [Powers](docs/experiments/POWERS.md)       | Kept: the first step. The second is planned |
| [Buildings](docs/experiments/BUILDINGS.md) | Planned, not built                          |

## Running it

You need the version of Node.js in `.nvmrc` or newer.

```
npm install
npm run dev
```

Then open <http://localhost:5173/ancient-war/>. `npm test` runs the tests, and `npm run balance` plays hundreds of automated matches and prints a report.

### On a phone

Not needed from day to day, but worth doing before each release. The phone and the computer must be on the same Wi-Fi.

1. Run `npm run dev -- --host`. If Windows asks about the firewall, allow private networks.
2. Open the "Network" address it prints on the phone, and hold it sideways.
3. Play a whole match. Watch for text that is hard to read, buttons you miss, and stuttering in big fights.

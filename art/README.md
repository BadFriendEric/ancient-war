# Art made with Blender

This folder began as a trial with one character, the Ember Dancer. `sprites/` is the newest part, and makes everything for the game: see [below](#the-sprite-pipeline).

Everything is built by scripts, so there are no large Blender files in git. Use **Blender 5.3**, because other versions may render differently.

- `shapes.py`: tubes, cloth, plates and other building blocks
- `dancer.py`: the Ember Dancer and her poses
- `looks.py`: five anime looks as materials, light and outlines
- `render.py`: the camera, and what gets rendered
- `heroine.py`: a richer Ember Dancer with layered clothes, for large pictures
- `inked.py`: draws her with ink, pencil and paper, for `mockups/inked.html`
- `anime_head.py`, `face.svg`: her head and hair in the style of current anime games, and the face painted on it
- `anime.py`: draws her with soft light, in colour and in dark ink, for `mockups/polished.html`

Render all pictures for `mockups/blender.html`, from Git Bash:

```sh
"/c/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b --factory-startup --python art/render.py -- mockups/blender/pictures "" "" body,face,game
```

Render the inked pictures:

```sh
"/c/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b --factory-startup --python art/inked.py -- mockups/inked/pictures
```

Render the polished pictures:

```sh
"/c/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b --factory-startup --python art/anime.py -- mockups/polished/pictures
```

Blender cannot read `face.svg` as a picture. After changing it, export it again as `face.png`, 2048 by 2048 pixels with a transparent background.

For `render.py`, after the folder come the poses, looks and views, each separated by commas. Leave one empty (`""`) for all of them. The view `file` saves a Blender file to open and look around in. Those go into `art/build`, which git ignores:

```sh
"/c/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b --factory-startup --python art/render.py -- art/build stance battle,ink file
```

## The sprite pipeline

`sprites/` makes a whole [art set](../docs/art/ART-SETS.md) for the game: every unit, building and gatherer, and the land. [REVIEW.md](../docs/art/REVIEW.md) shows the result.

| File                                                                                          | What it does                                                                                       |
| --------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `rig.py`                                                                                      | A skeleton of real Blender bones, hands and feet that reach, and cloth that swings                 |
| `moves.py`                                                                                    | Breathing, walking, and blending between the poses of an attack                                    |
| `body.py`, `gear.py`                                                                          | Bodies, faces, hair, cloth, fire, trails, skulls and other shared parts                            |
| `dancer.py`, `slinger.py`, `bearer.py`, `spear.py`, `caller.py`, `champion.py`, `gatherer.py` | One figure each, with its colours and movements                                                    |
| `places.py`                                                                                   | Lodges, castles, sites, the great lodge, the altar and war grounds                                 |
| `styles.py`                                                                                   | Four painters. Each turns light, parts and edges from Blender into a finished look                 |
| `make.py`                                                                                     | Renders movements, and writes single pictures, `info.json` and one sheet                           |
| `land.py`, `map.mjs`                                                                          | The background, with the road, river and village from the game's own `map.ts` and `villagePlan.ts` |
| `collect.mjs`                                                                                 | Copies the result into `art/sets/moonlit-ink`, and counts it                                       |

Make something new in this order. Each command prints what it made:

```sh
BLENDER="/c/Program Files/Blender Foundation/Blender 5.3/blender.exe"
# A few pictures of one unit in two styles, to look at while working
"$BLENDER" -b --factory-startup --python art/sprites/make.py -- art/build/try moonlit,neon ember-dancer/1 quick
# All pictures of some folders
"$BLENDER" -b --factory-startup --python art/sprites/make.py -- art/build/set moonlit ember-dancer/1,castle/1
# The land
node art/sprites/map.mjs art/build/map.json
"$BLENDER" -b --factory-startup --python art/sprites/land.py -- art/build/map.json art/sets/moonlit-ink/land.webp
# Put them into the game
node art/sprites/collect.mjs art/build/set/moonlit
```

A folder of one fighter takes one to two minutes. Several Blenders can run at the same time, each with its own folders.

# Art made with Blender

A trial with one character, the Ember Dancer. Nothing here is in the game yet.

Everything is built by scripts, so there are no large Blender files in git. Use **Blender 5.3**, because other versions may render differently.

- `shapes.py`: tubes, cloth, plates and other building blocks
- `dancer.py`: the Ember Dancer and her poses
- `looks.py`: five anime looks as materials, light and outlines
- `render.py`: the camera, and what gets rendered
- `heroine.py`: a richer Ember Dancer with layered clothes, for large pictures
- `inked.py`: draws her with ink, pencil and paper, for `mockups/inked.html`

Render all pictures for `mockups/blender.html`, from Git Bash:

```sh
"/c/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b --factory-startup --python art/render.py -- mockups/blender/pictures "" "" body,face,game
```

Render the inked pictures:

```sh
"/c/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b --factory-startup --python art/inked.py -- mockups/inked/pictures
```

For `render.py`, after the folder come the poses, looks and views, each separated by commas. Leave one empty (`""`) for all of them. The view `file` saves a Blender file to open and look around in. Those go into `art/build`, which git ignores:

```sh
"/c/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b --factory-startup --python art/render.py -- art/build stance battle,ink file
```

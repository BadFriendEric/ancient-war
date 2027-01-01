import type { GameObjects, Scene } from 'phaser';

const KEY = 'title';
/** The height of a letter, in game pixels, and how much sharper the picture is. */
const SIZE = { letter: 92, sharpness: 2 };
const WEIGHT = 0.17;
const GAP = 0.24;
const SPACE = 0.52;
const MARGIN = 26;

type Stroke = readonly (readonly [x: number, y: number])[];
interface Letter {
  width: number;
  strokes: readonly Stroke[];
  /** Small cuts across a stroke: where, and in which direction, in degrees. */
  cuts: readonly (readonly [x: number, y: number, angle: number])[];
}

/** Straight strokes only, as if they were cut out of bone. Each is 1 high. */
const LETTERS: Readonly<Record<string, Letter>> = {
  A: {
    width: 0.78,
    strokes: [
      [
        [0, 1],
        [0.39, 0],
        [0.78, 1],
      ],
      [
        [0.17, 0.68],
        [0.61, 0.62],
      ],
    ],
    cuts: [[0.24, 0.36, 20]],
  },
  N: {
    width: 0.68,
    strokes: [
      [
        [0, 1],
        [0.03, 0],
        [0.65, 1],
        [0.68, 0],
      ],
    ],
    cuts: [[0.01, 0.62, 0]],
  },
  C: {
    width: 0.62,
    strokes: [
      [
        [0.62, 0.14],
        [0.34, 0],
        [0, 0.34],
        [0.02, 0.7],
        [0.36, 1],
        [0.62, 0.84],
      ],
    ],
    cuts: [[0, 0.52, 0]],
  },
  I: {
    width: 0.06,
    strokes: [
      [
        [0.03, 0],
        [0.01, 1],
      ],
    ],
    cuts: [
      [0.02, 0.42, 0],
      [0.02, 0.58, 0],
    ],
  },
  E: {
    width: 0.5,
    strokes: [
      [
        [0.5, 0.02],
        [0.02, 0],
        [0, 1],
        [0.52, 0.96],
      ],
      [
        [0.01, 0.48],
        [0.42, 0.5],
      ],
    ],
    cuts: [[0.01, 0.74, 0]],
  },
  T: {
    width: 0.72,
    strokes: [
      [
        [0, 0.04],
        [0.72, 0],
      ],
      [
        [0.36, 0.02],
        [0.34, 1],
      ],
    ],
    cuts: [[0.35, 0.62, 0]],
  },
  W: {
    width: 1,
    strokes: [
      [
        [0, 0],
        [0.24, 1],
        [0.5, 0.3],
        [0.76, 1],
        [1, 0],
      ],
    ],
    cuts: [
      [0.1, 0.42, -14],
      [0.9, 0.42, 14],
    ],
  },
  R: {
    width: 0.6,
    strokes: [
      [
        [0, 1],
        [0.02, 0],
        [0.44, 0.06],
        [0.56, 0.28],
        [0.42, 0.5],
        [0.02, 0.56],
      ],
      [
        [0.28, 0.54],
        [0.6, 1],
      ],
    ],
    cuts: [[0.01, 0.8, 0]],
  },
};

/** The name of the game in letters of bone, around its middle. */
export function addTitle(scene: Scene, words = 'ANCIENT WAR'): GameObjects.Image {
  if (!scene.textures.exists(KEY)) paint(scene, words);
  return scene.add.image(0, 0, KEY).setScale(1 / SIZE.sharpness);
}

function paint(scene: Scene, words: string): void {
  const { letter, sharpness } = SIZE;
  let x = 0;
  const placed = words.split('').flatMap((name, i) => {
    const one = LETTERS[name];
    if (one === undefined) {
      x += SPACE - GAP;
      return [];
    }
    // Each stands a little differently, because they were cut by hand.
    const place = { one, x, y: ((i * 37) % 5) / 90 - 0.02 };
    x += one.width + GAP;
    return [place];
  });
  const width = (x - GAP) * letter + 2 * MARGIN;
  const height = letter + 2 * MARGIN;
  const texture = scene.textures.createCanvas(KEY, width * sharpness, height * sharpness);
  if (texture === null) return;
  const g = texture.getContext();
  g.scale(sharpness, sharpness);
  g.translate(MARGIN, MARGIN);
  g.scale(letter, letter);
  g.lineJoin = 'miter';
  g.miterLimit = 3;
  const trace = (strokes: readonly Stroke[], dx = 0, dy = 0) => {
    for (const stroke of strokes) {
      g.beginPath();
      stroke.forEach(([px, py], i) => {
        if (i === 0) g.moveTo(px + dx, py + dy);
        else g.lineTo(px + dx, py + dy);
      });
      g.stroke();
    }
  };
  // All outlines first, so that no letter covers its neighbour.
  for (const { one, x: left, y } of placed) {
    g.save();
    g.translate(left, y);
    g.lineCap = 'square';
    g.strokeStyle = '#14100f';
    g.lineWidth = WEIGHT + 0.13;
    trace(one.strokes, 0, 0.045);
    trace(one.strokes);
    g.restore();
  }
  const bone = g.createLinearGradient(0, -0.1, 0, 1.1);
  bone.addColorStop(0, '#fff3d2');
  bone.addColorStop(0.55, '#efd6a0');
  bone.addColorStop(1, '#c98f4e');
  for (const { one, x: left, y } of placed) {
    g.save();
    g.translate(left, y);
    g.lineCap = 'square';
    g.strokeStyle = '#8a5730';
    g.lineWidth = WEIGHT;
    trace(one.strokes);
    g.strokeStyle = bone;
    g.lineWidth = WEIGHT - 0.045;
    trace(one.strokes, -0.012, -0.016);
    // A line carved along the middle, and cuts across it.
    g.lineCap = 'butt';
    g.strokeStyle = 'rgba(122, 66, 34, 0.55)';
    g.lineWidth = 0.02;
    trace(one.strokes, -0.012, -0.016);
    g.strokeStyle = '#a2382c';
    g.lineWidth = 0.05;
    for (const [cx, cy, angle] of one.cuts) {
      const turn = (angle * Math.PI) / 180;
      const [ax, ay] = [Math.cos(turn) * (WEIGHT / 2 - 0.03), Math.sin(turn) * (WEIGHT / 2 - 0.03)];
      g.beginPath();
      g.moveTo(cx - ax - 0.012, cy - ay);
      g.lineTo(cx + ax - 0.012, cy + ay);
      g.stroke();
    }
    g.restore();
  }
  texture.refresh();
}

// The cards of an Ascension. Each kind is a thing of its own, so that you know it by its outline
// before you read a word: a standing stone, a war drum with horns, and a torn hide.
import { ELEMENTS, type ElementType, type PowerId, type PowerKind } from '../../sim';
import { blob, css, disc, mix, Pen, type Point, poly } from './draw';
import { BONE } from './drawFigure';
import { drawIcon } from './icons';
import { at, NIGHT, TAU, WILD } from './pieces';
import { backOf, drawPowerPicture, glowOf } from './powerPictures';

/** What a card says and shows. `lines` are at most about 28 letters each. */
export interface RelicCard {
  power: PowerId;
  kind: PowerKind;
  /** `null` for a wild card. */
  element: ElementType | null;
  /** What it says about its kind. */
  label: string;
  name: string;
  lines: readonly [string, string];
}

/** From its top left corner. The horns of a drum and the names of the kinds reach a little further. */
export const RELIC = { width: 390, height: 252 };

type Canvas = CanvasRenderingContext2D;
const lit = { glow: true };
const FONT = 'system-ui, sans-serif';

const EDGES: Record<PowerKind, readonly Point[]> = {
  devotion: [[14, 248], [6, 84], [22, 34], [80, 8], [195, -2], [310, 8], [368, 34], [384, 84], [376, 248]],
  order: [[44, 16], [120, 22], [195, 24], [270, 22], [346, 16], [372, 44], [388, 134], [372, 224], [340, 250], [50, 250], [18, 224], [2, 134], [18, 44]],
  wildCard: [[4, 22], [58, 12], [92, 24], [150, 4], [206, 18], [262, 2], [310, 20], [386, 8], [374, 62], [389, 110], [372, 158], [386, 244], [322, 236], [268, 252], [204, 238], [140, 252], [88, 240], [8, 250], [18, 190], [2, 140], [16, 84]],
};
/** A dark and a light line around it: stone, wood and hide. */
const RIMS: Record<PowerKind, readonly [string, string]> = {
  devotion: ['#4d4a56', '#a7a2ad'],
  order: ['#5a3420', '#c98d56'],
  wildCard: ['#3a1a5e', WILD[1]],
};

export function drawRelic(g: Canvas, { power, kind, element, label, name, lines }: RelicCard, time: number): void {
  const [, warm] = glowOf(element);
  const pen = new Pen(g);
  const [light, dark] = backOf(element);
  const edge = EDGES[kind];
  const shape = kind === 'wildCard' ? poly(edge) : blob(edge, kind === 'devotion' ? 9 : 6);
  if (kind === 'order') {
    for (const s of [-1, 1]) pen.fill(blob([[195 + s * 128, 26], [195 + s * 176, 14], [195 + s * 192, -26], [195 + s * 158, -8], [195 + s * 112, 10]], 6), BONE, { bright: true });
  }
  g.fillStyle = dark;
  g.fill(shape);
  drawPowerPicture(g, power, element, shape, 195, 78, 0.98, time);
  // The picture fades into the ground of the words.
  g.save();
  g.clip(shape);
  const fade = g.createLinearGradient(0, 118, 0, 160);
  fade.addColorStop(0, `${dark}00`);
  fade.addColorStop(1, dark);
  g.fillStyle = fade;
  g.fillRect(0, 110, 390, 150);
  g.restore();

  g.lineJoin = 'round';
  RIMS[kind].forEach((color, i) => {
    g.strokeStyle = color;
    g.lineWidth = i === 0 ? 13 : 6;
    g.stroke(shape);
  });
  if (kind === 'devotion') {
    // Carved marks that glow.
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) pen.fill(poly([[195 + s * 187, 120 + i * 30], [195 + s * 180, 132 + i * 30], [195 + s * 187, 144 + i * 30]]), warm, lit);
  } else if (kind === 'order') {
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) pen.fill(disc(195 + s * (188 - Math.abs(i - 1.5) * 5), 72 + i * 40, 7), BONE, { bright: true });
  } else {
    for (const [x, y] of [[14, 24], [376, 18], [16, 238], [374, 234]] as const) pen.fill(disc(x, y, 8), BONE, { bright: true });
  }
  drawPlate(g, label, css(mix(light, '#ffffff', 0.05)));
  if (element === null) drawToken(g, element, 350, 56);
  else drawToken(g, element, 52, 62);

  const middle = kind === 'wildCard' ? 168 : 171;
  write(g, name, middle, 33, '#fff8ea', 800);
  lines.forEach((line, i) => { write(g, line, middle + 33 + i * 28, 24, '#f0e4d2', 500); });
}

function write(g: Canvas, text: string, y: number, size: number, color: string, weight: number): void {
  g.font = `${weight} ${size}px ${FONT}`;
  g.textAlign = 'center';
  g.fillStyle = color;
  // Never wider than the card, whatever the numbers are.
  g.fillText(text, RELIC.width / 2, y, RELIC.width - 40);
}

/** The name of its kind, on the upper edge. */
function drawPlate(g: Canvas, text: string, color: string): void {
  g.font = `700 24px ${FONT}`;
  const w = g.measureText(text).width + 40;
  const x = RELIC.width / 2;
  g.fillStyle = NIGHT;
  g.beginPath();
  g.roundRect(x - w / 2 - 3, -11, w + 6, 36, 18);
  g.fill();
  g.fillStyle = color;
  g.beginPath();
  g.roundRect(x - w / 2, -8, w, 30, 15);
  g.fill();
  write(g, text, 16, 24, '#ffffff', 700);
}

/** The element, as large as a thumb. All four for a wild card. */
function drawToken(g: Canvas, element: ElementType | null, x: number, y: number): void {
  const r = 25;
  new Pen(g).fill(disc(x, y, r), NIGHT, lit);
  g.strokeStyle = glowOf(element)[1];
  g.lineWidth = 4;
  g.stroke(disc(x, y, r));
  if (element !== null) {
    at(g, x, y, r / 18, () => { drawIcon(g, element); });
    return;
  }
  ELEMENTS.forEach((one, i) => {
    const a = (i / 4) * TAU;
    at(g, x + Math.cos(a) * r * 0.46, y + Math.sin(a) * r * 0.46, r / 46, () => { drawIcon(g, one); });
  });
}

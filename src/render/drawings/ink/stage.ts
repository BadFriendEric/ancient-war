// Puts a character together: itself on a layer of its own, then a line of ink and the light of the moon around its outline.
import { canvas, type G, type Point, TAU } from './paint';

/** How far a layer reaches from the feet, in the units of the drawing: left, up, right, down. */
type Area = readonly [number, number, number, number];
const AREA: Area = [200, 330, 250, 40];
const [LINE, RIM] = ['#04040b', 'rgba(143,212,255,0.85)'];

const layers = new Map<string, G | null>();
function layer(name: string, width: number, height: number): G | null {
  let made = layers.get(name);
  if (made === undefined || made?.canvas.width !== width || made.canvas.height !== height) { made = canvas(width, height); layers.set(name, made); }
  if (made === null) return null;
  made.setTransform(1, 0, 0, 1, 0, 0);
  made.globalAlpha = 1;
  made.globalCompositeOperation = 'source-over';
  made.clearRect(0, 0, width, height);
  return made;
}

/** Paints a character with its feet at 0,0 of `g`. */
export function onStage(g: G, paint: (body: G) => void, area = AREA): void {
  const sharp = g.getTransform().a;
  // Whole pixels, so that nothing blurs when the layers are put together.
  const [left, up] = [Math.ceil(area[0] * sharp), Math.ceil(area[1] * sharp)];
  const [w, h] = [left + Math.ceil(area[2] * sharp), up + Math.ceil(area[3] * sharp)];
  const [body, solid, copy, tinted] = ['body', 'solid', 'copy', 'tinted'].map((name) => layer(name, w, h));
  if (body == null || solid == null || copy == null || tinted == null) return;
  body.save();
  body.lineJoin = body.lineCap = 'round';
  body.translate(left, up); body.scale(sharp, sharp);
  paint(body);
  body.restore();
  // Lines follow solid things only, not the glow around them. Multiplied by itself, only what is solid is left.
  solid.drawImage(body.canvas, 0, 0);
  solid.globalCompositeOperation = 'destination-in';
  for (let i = 0; i < 3; i++) { copy.clearRect(0, 0, w, h); copy.drawImage(solid.canvas, 0, 0); solid.drawImage(copy.canvas, 0, 0); }
  const put = (from: G, [dx, dy]: Point = [0, 0]) => { g.drawImage(from.canvas, dx - left / sharp, dy - up / sharp, w / sharp, h / sharp); };
  const fill = (color: string) => { tinted.globalCompositeOperation = 'source-in'; tinted.fillStyle = color; tinted.fillRect(0, 0, w, h); };
  tinted.drawImage(solid.canvas, 0, 0);
  fill(LINE);
  for (let i = 0; i < 12; i++) put(tinted, [Math.cos((i / 12) * TAU) * 1.5, Math.sin((i / 12) * TAU) * 1.5]);
  put(body);
  // The moon stands behind, and the fire in front: what is left of the outline when it is moved a little.
  tinted.globalCompositeOperation = 'source-over';
  tinted.clearRect(0, 0, w, h);
  tinted.drawImage(solid.canvas, 0, 0);
  tinted.globalCompositeOperation = 'destination-out';
  tinted.drawImage(solid.canvas, 1.8 * sharp, 1.6 * sharp);
  fill(RIM);
  put(tinted);
}

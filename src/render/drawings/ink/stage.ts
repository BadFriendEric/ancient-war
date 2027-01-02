// Puts a character together: itself on a layer of its own, then a line of ink and the light of the moon around its outline.
import { canvas, type Color, css, type G, type Point, TAU } from './paint';

/** How far a layer reaches from the feet, in the units of the drawing: left, up, right, down. */
type Area = readonly [number, number, number, number];
const AREA: Area = [200, 330, 250, 40];
const [LINE, RIM] = ['#04040b', 'rgba(143,212,255,0.85)'];

/** A light of one colour around everyone who is painted next, for gifts. Put it back to null afterwards. */
export const around: { color: string | null } = { color: null };

/** A band of light that climbs through the body, `k` of the way from the feet to above the head. */
export const climbing: { band: { color: string; k: number } | null } = { band: null };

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

/** What falls on buildings at night: the blue of the moon everywhere, and round lights of their own. */
export interface Night { ambient: readonly [top: Color, bottom: Color]; lights: readonly (readonly [x: number, y: number, r: number, color: Color, strength: number])[] }
/** Multiplies what has been painted with the light that reaches it. */
function fall(body: G, copy: G, map: G, { ambient, lights }: Night, [left, up]: Point, sharp: number): void {
  const { width: w, height: h } = body.canvas;
  copy.drawImage(body.canvas, 0, 0);
  const sky = map.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, css(ambient[0])); sky.addColorStop(1, css(ambient[1]));
  map.fillStyle = sky; map.fillRect(0, 0, w, h);
  map.globalCompositeOperation = 'lighter';
  for (const [x, y, r, color, strength] of lights) {
    const [px, py] = [left + x * sharp, up + y * sharp];
    const one = map.createRadialGradient(px, py, 0, px, py, r * sharp);
    for (const [k, a] of [[0, 1], [0.3, 0.72], [0.65, 0.24], [1, 0]] as const) one.addColorStop(k, css(color, a * strength));
    map.fillStyle = one; map.fillRect(0, 0, w, h);
  }
  body.globalCompositeOperation = 'multiply'; body.drawImage(map.canvas, 0, 0);
  body.globalCompositeOperation = 'destination-in'; body.drawImage(copy.canvas, 0, 0);
  body.globalCompositeOperation = 'source-over';
  copy.clearRect(0, 0, w, h);
  map.globalCompositeOperation = 'source-over'; map.clearRect(0, 0, w, h);
}

/** Paints a character or a building with its feet at 0,0 of `g`. */
export function onStage(g: G, paint: (body: G) => void, area = AREA, night?: Night): void {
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
  if (climbing.band !== null) {
    const { color, k } = climbing.band; const [y, half] = [20 - k * 400, 40];
    const light = body.createLinearGradient(0, y - half, 0, y + half);
    for (const [at, a] of [[0, 0], [0.3, 0.62], [0.5, 0.35], [1, 0]] as const) light.addColorStop(at, css(color, a));
    body.globalCompositeOperation = 'source-atop'; body.fillStyle = light; body.fillRect(-area[0], y - half, area[0] + area[2], half * 2);
  }
  body.restore();
  if (night !== undefined) fall(body, copy, tinted, night, [left, up], sharp);
  // Lines follow solid things only, not the glow around them. Multiplied by itself, only what is solid is left.
  solid.drawImage(body.canvas, 0, 0);
  solid.globalCompositeOperation = 'destination-in';
  for (let i = 0; i < 3; i++) { copy.clearRect(0, 0, w, h); copy.drawImage(solid.canvas, 0, 0); solid.drawImage(copy.canvas, 0, 0); }
  const put = (from: G, [dx, dy]: Point = [0, 0]) => { g.drawImage(from.canvas, dx - left / sharp, dy - up / sharp, w / sharp, h / sharp); };
  const fill = (color: string) => { tinted.globalCompositeOperation = 'source-in'; tinted.fillStyle = color; tinted.fillRect(0, 0, w, h); };
  tinted.drawImage(solid.canvas, 0, 0);
  if (around.color !== null) {
    // First a soft light, then a clear edge of the same colour.
    fill(around.color);
    g.save(); g.shadowColor = around.color;
    for (const blur of [26, 15, 15, 7]) { g.shadowBlur = blur * sharp; put(tinted); }
    g.restore();
    for (let i = 0; i < 16; i++) put(tinted, [Math.cos((i / 16) * TAU) * 4.6, Math.sin((i / 16) * TAU) * 4.6]);
  }
  fill(LINE);
  for (let i = 0; i < 12; i++) put(tinted, [Math.cos((i / 12) * TAU) * 1.5, Math.sin((i / 12) * TAU) * 1.5]);
  put(body);
  // The moon stands behind, and the fire in front: what is left of the outline when it is moved a little.
  tinted.globalCompositeOperation = 'source-over';
  tinted.clearRect(0, 0, w, h);
  tinted.drawImage(solid.canvas, 0, 0);
  tinted.globalCompositeOperation = 'destination-out';
  tinted.drawImage(solid.canvas, 1.8 * sharp, 1.6 * sharp);
  fill(around.color ?? RIM);
  put(tinted);
}

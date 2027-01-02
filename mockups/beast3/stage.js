// Puts a character together: itself on a layer of its own, then light and lines around its whole outline.
import { canvas, css, TAU } from './paint.js';

/** Design units around the feet that fit on a layer: left, up, right, down. */
const AREA = [-190, -330, 330, 40];
const layers = new Map();
const layer = (name, w, h) => {
  let made = layers.get(name);
  if (made === undefined || made.canvas.width !== w || made.canvas.height !== h) { const c = canvas(w, h); made = c.getContext('2d'); layers.set(name, made); }
  made.setTransform(1, 0, 0, 1, 0, 0);
  made.globalAlpha = 1; made.globalCompositeOperation = 'source-over'; made.filter = 'none';
  made.clearRect(0, 0, w, h);
  return made;
};

/** Paints a figure with its feet at 0,0 of `g`. `sharp` is how many real pixels one unit has. */
export function paintFigure(g, f, style, sharp) {
  const [w, h] = [Math.ceil((AREA[2] - AREA[0]) * sharp), Math.ceil((AREA[3] - AREA[1]) * sharp)];
  const body = layer('body', w, h);
  body.save();
  body.lineJoin = body.lineCap = 'round';
  body.scale(sharp, sharp); body.translate(-AREA[0], -AREA[1]);
  style.draw(body, f);
  if (style.shade) {
    body.globalCompositeOperation = 'source-atop';
    const made = body.createLinearGradient(0, -220, 0, 0);
    made.addColorStop(0, style.shade[0]); made.addColorStop(1, style.shade[1]);
    body.fillStyle = made; body.fillRect(-400, -400, 900, 500);
  }
  body.restore();
  // Lines and light follow solid things only, not the glow around them: multiplying it by itself leaves only what is solid.
  const solid = layer('solid', w, h);
  solid.drawImage(body.canvas, 0, 0);
  solid.globalCompositeOperation = 'destination-in';
  const copy = layer('copy', w, h);
  for (let i = 0; i < 3; i++) { copy.clearRect(0, 0, w, h); copy.drawImage(solid.canvas, 0, 0); solid.drawImage(copy.canvas, 0, 0); }
  const put = (c, dx = 0, dy = 0) => g.drawImage(c, AREA[0] + dx, AREA[1] + dy, AREA[2] - AREA[0], AREA[3] - AREA[1]);
  style.under?.(g, f);
  for (const { width, color, x = 0, y = 0 } of style.outline ?? []) {
    const ink = layer('ink', w, h);
    ink.drawImage(solid.canvas, 0, 0);
    ink.globalCompositeOperation = 'source-in';
    ink.fillStyle = color; ink.fillRect(0, 0, w, h);
    for (let i = 0; i < 14; i++) put(ink.canvas, x + Math.cos((i / 14) * TAU) * width, y + Math.sin((i / 14) * TAU) * width);
  }
  put(body.canvas);
  for (const { x, y, color, alpha, blur = 0, mode = 'source-over' } of style.rim ?? []) {
    // What is left of the outline when it is moved a little.
    const rim = layer('rim', w, h);
    rim.drawImage(solid.canvas, 0, 0);
    rim.globalCompositeOperation = 'destination-out';
    if (blur > 0) rim.filter = `blur(${blur * sharp}px)`;
    rim.drawImage(solid.canvas, x * sharp, y * sharp);
    rim.filter = 'none';
    rim.globalCompositeOperation = 'source-in';
    rim.fillStyle = css(color, alpha); rim.fillRect(0, 0, w, h);
    g.save(); g.globalCompositeOperation = mode; put(rim.canvas); g.restore();
  }
  style.over?.(g, f);
}

// Heads for the cards of the building menu and for the champions on the bar at the top. A whole body would be too small there.
import type { Folder } from '../../artSets';
import type { Movement } from '../../bake';
import { css, type G } from './paint';


/** How large a portrait is, around its middle. */
export const PORTRAIT = { width: 84, height: 62 };
/** The middle of the head of each of them, and how much it is enlarged. */
const HEADS: Partial<Record<Folder, readonly [x: number, y: number, size: number]>> = {
  'ember-dancer': [10, -190, 0.4],
  'wind-slinger': [30, -190, 0.36],
  'stone-bearer': [10, -190, 0.4],
  'tide-spear': [10, -190, 0.4],
  stormcaller: [10, -190, 0.4],
  'ash-hound': [72, -120, 0.4],
  'spirit-healer': [10, -200, 0.4],
  'hawk-rider': [58, -188, 0.31],
  'ram-bearer': [150, -112, 0.33],
  champion: [30, -270, 0.3],
  'champion-enemy': [30, -270, 0.3],
};

export function portrait(g: G, folder: Folder, whole: Movement | undefined): void {
  const [x, y, size] = HEADS[folder] ?? [0, -150, 0.25];
  g.save();
  g.scale(size, size); g.translate(-x, -y);
  whole?.paint(g, 0);
  g.restore();
  // The shoulders fade away instead of being cut off.
  const { width, height } = PORTRAIT;
  const fade = g.createLinearGradient(0, height * 0.2, 0, height * 0.5);
  fade.addColorStop(0, css('#000000', 0)); fade.addColorStop(1, css('#000000', 1));
  g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = fade; g.fillRect(-width, height * 0.2, width * 2, height); g.restore();
}

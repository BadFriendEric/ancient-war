import type { Scene } from 'phaser';
import { shine } from './drawings/pieces';
import { drawnStyle } from './fileArt';
import { COLORS } from './style';

const KEY = 'ground-light';
const SIZE = 128;
/** A soft light fades towards its edge, so it has to be larger to look the same. */
const SOFT = 1.7;

/** Light on the ground around someone who needs you: a flat disc by day, and a soft glow in a style at night. */
export function addGroundLight(scene: Scene, x: number, y: number, width: number, height: number) {
  if (drawnStyle()?.night === undefined) {
    return scene.add.ellipse(x, y, width, height, COLORS.highlight);
  }
  if (!scene.textures.exists(KEY)) {
    const texture = scene.textures.createCanvas(KEY, SIZE, SIZE);
    if (texture !== null) {
      shine(texture.getContext(), SIZE / 2, SIZE / 2, SIZE / 2, '#ffd76a', 1);
      texture.refresh();
    }
  }
  return scene.add.image(x, y, KEY).setDisplaySize(width * SOFT, height * SOFT);
}

import { Scene } from 'phaser';
import { createUnitArt } from './unitArt';

/** Draws the art once, so that restarting a match does not draw it again. */
export class PreloadScene extends Scene {
  constructor() {
    super('Preload');
  }

  create(): void {
    createUnitArt(this);
    this.scene.start('Match');
  }
}

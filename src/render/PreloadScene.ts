import { Scene } from 'phaser';
import { loadUnitArt } from './unitArt';

/** Loads the art once, so that restarting a match does not load it again. */
export class PreloadScene extends Scene {
  constructor() {
    super('Preload');
  }

  preload(): void {
    loadUnitArt(this);
  }

  create(): void {
    this.scene.start('Match');
  }
}

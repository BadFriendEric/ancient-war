import { Scene } from 'phaser';
import { createEffectArt } from './effects/effectArt';
import { createGathererArt } from './GathererView';
import { createGreatLodgeArt } from './greatLodge';
import { createLandArt } from './landArt';
import { createTotemArt } from './totems';
import { createUnitArt } from './unitArt';

/** Draws the art once, so that restarting a match does not draw it again. */
export class PreloadScene extends Scene {
  constructor() {
    super('Preload');
  }

  create(): void {
    createUnitArt(this);
    createGathererArt(this);
    createLandArt(this);
    createGreatLodgeArt(this);
    createTotemArt(this);
    createEffectArt(this);
    this.scene.start('Match');
  }
}

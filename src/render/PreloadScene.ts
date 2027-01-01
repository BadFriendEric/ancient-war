import { Scene } from 'phaser';
import { createAltarArt } from './altar';
import { createClashArt } from './effects/clash/clashArt';
import { createEffectArt } from './effects/effectArt';
import { createGathererArt } from './GathererView';
import { createGreatLodgeArt } from './greatLodge';
import { createLandArt } from './landArt';
import { createPowerSymbols } from './powerSymbol';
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
    createAltarArt(this);
    createPowerSymbols(this);
    createEffectArt(this);
    try {
      createClashArt(this);
    } catch (error) {
      // The choices of an Ascension work without the scene behind them.
      console.error('The clash cannot be drawn.', error);
    }
    this.scene.start('Match');
  }
}

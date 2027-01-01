import { Scene } from 'phaser';
import { createAltarArt } from './altar';
import { createClashArt } from './effects/clash/clashArt';
import { createEffectArt } from './effects/effectArt';
import { createGathererArt } from './GathererView';
import { createLandArt } from './landArt';
import { sounds } from './sound/SoundEngine';
import { createPowerSymbols } from './powerSymbol';
import { createTreeArt } from './spiritTree';
import { createBudLights } from './treeBuds';
import { createUnitArt } from './unitArt';
import { createLifeArt } from './VillageLife';

/** Draws the art once, so that restarting a match does not draw it again. */
export class PreloadScene extends Scene {
  /** `next` is the scene that follows. */
  constructor(private readonly next: 'Start' | 'Match' = 'Start') {
    super('Preload');
  }

  create(): void {
    sounds.start();
    createUnitArt(this);
    createGathererArt(this);
    createLandArt(this);
    createTreeArt(this);
    createLifeArt(this);
    createBudLights(this);
    createAltarArt(this);
    createPowerSymbols(this);
    createEffectArt(this);
    try {
      createClashArt(this);
    } catch (error) {
      // The choices of an Ascension work without the scene behind them.
      console.error('The clash cannot be drawn.', error);
    }
    this.scene.start(this.next);
  }
}

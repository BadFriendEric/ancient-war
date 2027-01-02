import { Scene } from 'phaser';
import { createAltarArt } from './altar';
import { createCircleArt } from './CircleView';
import { createClashArt } from './effects/clash/clashArt';
import { createEffectArt } from './effects/effectArt';
import { createGathererArt } from './GathererView';
import { drawnStyle, landFile } from './fileArt';
import { createLandArt } from './landArt';
import { sounds } from './sound/SoundEngine';
import { createPowerSymbols } from './powerSymbol';
import { openPictures, wholeSheet } from './sheets';
import { createTreeArt } from './spiritTree';
import { paintedName } from './styles';
import { createBudLights } from './treeBuds';
import { terrainSheet } from './Terrain';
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
    void this.prepare();
  }

  private async prepare(): Promise<void> {
    await openPictures(this, paintedName(drawnStyle()));
    createUnitArt(this);
    createGathererArt(this);
    createLandArt(this);
    createTreeArt(this);
    createLifeArt(this);
    createCircleArt(this);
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
    // Everything else may appear a moment later, but not the land.
    if (landFile() === null) await wholeSheet(this, terrainSheet());
    this.scene.start(this.next);
  }
}

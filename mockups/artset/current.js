// Today's art, by the folders of an art set, in game pixels with the feet at 0,0. Drawn by the game's own code.
import { drawChampionLodge, drawEmptyPlot, drawStronghold } from '../../src/render/drawings/buildings.ts';
import { drawFigure } from '../../src/render/drawings/drawFigure.ts';
import { drawGreatLodge, drawStormcaller, drawStormLodge } from '../../src/render/drawings/evolving.ts';
import { drawLevelLodge } from '../../src/render/drawings/levelLodges.ts';
import { drawUnit } from '../../src/render/drawings/levelUnits.ts';
import { poseOf } from '../../src/render/drawings/poses.ts';
import { drawAltar } from '../../src/render/drawings/sacred.ts';
import { drawSite } from '../../src/render/drawings/sites.ts';

const UNITS = { 'ember-dancer': 'melee', 'wind-slinger': 'ranged', 'stone-bearer': 'armored', 'tide-spear': 'antiArmor' };
const UNIT = 0.35 * 1.3;
const SECONDS = { idle: 2, walk: 1, attack: 1 };
const scaled = (g, scale, paint) => { g.save(); g.scale(scale, scale); paint(); g.restore(); };

/** Draws one moment of a movement, with `phase` from 0 up to 1. */
export function drawCurrent(g, folder, level, movement, phase) {
  const lodge = folder.replace(/-lodge$/, '');
  const element = folder.replace(/-(site|gatherer)$/, '');
  if (UNITS[folder]) scaled(g, UNIT, () => drawUnit(g, UNITS[folder], level, movement, phase, phase * SECONDS[movement]));
  else if (folder === 'stormcaller') scaled(g, UNIT, () => drawStormcaller(g, movement === 'attack' ? phase : null, phase * 2));
  else if (folder === 'champion' || folder === 'champion-enemy') scaled(g, UNIT, () => drawFigure(g, 'champion', poseOf('champion', movement, phase, phase * SECONDS[movement]), undefined, folder === 'champion' ? 0 : 1));
  else if (folder.endsWith('-gatherer')) scaled(g, 0.36, () => drawFigure(g, 'gatherer', poseOf('gatherer', movement === 'work' ? 'attack' : movement, phase, movement === 'walk' ? phase : phase * 2), element));
  else if (folder === 'stormcaller-lodge') scaled(g, 0.35, () => drawStormLodge(g, phase * 2));
  else if (folder === 'champion-lodge') scaled(g, 0.33, () => drawChampionLodge(g, phase * 2));
  else if (folder === 'great-lodge') scaled(g, 0.32, () => drawGreatLodge(g, movement === 'idle' ? null : { learned: ['fire'], power: 1 }, phase * 2, movement === 'roar' ? Math.min(1, phase * 6, (1 - phase) * 2) : 0));
  else if (UNITS[lodge]) scaled(g, 0.35, () => drawLevelLodge(g, UNITS[lodge], level, phase * 2));
  else if (folder === 'castle' || folder === 'castle-enemy') scaled(g, 0.4, () => drawStronghold(g, folder === 'castle' ? 0 : 1, phase * 2));
  else if (folder === 'plot') scaled(g, 0.35, () => drawEmptyPlot(g));
  else if (folder.endsWith('-site')) scaled(g, 0.52, () => drawSite(g, element, phase * 2));
  else if (folder === 'altar') scaled(g, 0.35, () => drawAltar(g, movement === 'idle' ? null : movement, phase));
}

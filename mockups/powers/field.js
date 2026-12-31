/* global OffscreenCanvas */
// The road and the land around it, at the size of the game, with two armies that stand and fight.
import { drawChampionLodge, drawEmptyPlot, drawStronghold } from '../../src/render/drawings/buildings.ts';
import { drawGreatLodge } from '../../src/render/drawings/evolving.ts';
import { drawIcon } from '../../src/render/drawings/icons.ts';
import { drawLevelLodge } from '../../src/render/drawings/levelLodges.ts';
import { drawUnit } from '../../src/render/drawings/levelUnits.ts';
import { drawSite } from '../../src/render/drawings/sites.ts';
import { CASTLES, PLACES, PLOTS, roadPosition } from '../../src/render/map.ts';
import { addTerrain } from '../../src/render/Terrain.ts';
import { at, disc, label } from '../evolving/common.js';
import { ELEMENTS, UNIT } from './data.js';

export const UNIT_SIZE = 0.455;
const FEET = 44;
let land;
export function drawField(g) {
  if (land === undefined) {
    land = new OffscreenCanvas(1280, 720);
    const f = land.getContext('2d');
    addTerrain({ textures: { exists: () => false, createCanvas: () => ({ getContext: () => f, refresh: () => undefined }) }, add: { image: () => ({ setOrigin: () => undefined }) } });
    CASTLES.forEach(({ x, y }, player) => at(f, x, y + FEET, 0.4, () => drawStronghold(f, player, 0.4)));
    const lodges = [['melee', 2], ['ranged', 1], null, ['armored', 1], ['antiArmor', 3], ['melee', 1], null, null];
    PLOTS.forEach(({ x, y }, i) => at(f, x, y + FEET, 0.35, () => (lodges[i] ? drawLevelLodge(f, ...lodges[i], 0.3) : drawEmptyPlot(f))));
    at(f, PLACES.champion.x, PLACES.champion.y + FEET - 10, 0.35, () => drawChampionLodge(f, 0.3));
    at(f, PLACES.lodge.x, PLACES.lodge.y + 34, 0.34, () => drawGreatLodge(f, null, 0.3));
    for (const e of ELEMENTS) at(f, PLACES[e].x, PLACES[e].y + 22, 0.35, () => drawSite(f, e, 0.3));
  }
  g.drawImage(land, 0, 0);
}

/** The bars that the game always shows, so that nothing ends up behind them. */
export function drawBars(g, calm) {
  g.fillStyle = '#14161cd8';
  for (const [x, y, w, h] of [[12, 8, 470, 54], [534, 8, 592, 54], [1148, 8, 120, 54], [1148, 82, 120, 68]]) {
    g.beginPath();
    g.roundRect(x, y, w, h, 24);
    g.fill();
  }
  ELEMENTS.forEach((e, i) => at(g, 40 + i * 115, 35, 1, () => drawIcon(g, e)));
  label(g, '7:12', 1208, 44, { size: 26, color: '#e8e3d8' });
  label(g, 'Effects', 1208, 112, { size: 24, color: '#e8e3d8', weight: 500 });
  label(g, calm ? 'calm' : 'full', 1208, 138, { size: 24, color: '#e8e3d8', weight: 500 });
}

const MIX = ['fire', 'earth', 'water', 'air'];
/** Everyone on the road. Units stand still, so that what lands on them can be judged. */
export const ARMY = [0, 1].flatMap((player) =>
  Array.from({ length: 9 }, (_, i) => {
    const across = [-16, 14, 0][i % 3];
    const { x, y } = roadPosition(player, 46_500 - Math.floor(i / 3) * 6200 - (i % 3) * 1500, across);
    return { player, element: MIX[(i + player) % 4], level: 1 + (i % 3 === 0 ? 1 : 0), x, y: y + 12, id: i + player * 9 };
  }),
).sort((a, b) => a.y - b.y);

export function drawUnits(g, time, moved = () => [0, 0]) {
  for (const { player, element, level, x, y, id } of ARMY) {
    const [dx, up] = moved({ player, x, y });
    g.strokeStyle = player ? '#e0564a' : '#7fd2ff';
    g.lineWidth = 3;
    g.stroke(disc(x + dx, y, 24, 8));
    at(g, x + dx, y - up, UNIT_SIZE, () => {
      if (player) g.scale(-1, 1);
      drawUnit(g, UNIT[element], level, 'idle', ((time + id * 0.3) / 2) % 1, time + id);
    });
  }
}

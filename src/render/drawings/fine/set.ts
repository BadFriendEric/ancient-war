// Everything of Beast Cloaks, version 2, by the folders that art sets use. Only whoever chooses it in testing mode
// downloads this.
import { ELEMENTS, type ElementType, type UnitType } from '../../../sim';
import type { Folder } from '../../artSets';
import type { Movement } from '../../bake';
import { COMBINATIONS } from '../../evolutions';
import type { DrawnArt, DrawnStyle } from '../../fileArt';
import { brewing, roaring, STAGES } from '../../lodgeMoves';
import { strideOf, type Tribe } from '../drawFigure';
import type { Look } from '../levels';
import { type LevelledUnit, strideOfUnit } from '../levelUnits';
import type { Action } from '../poses';
import { clamp, lerp } from '../draw';
import { EXTENTS } from './extents';
import { drawFineChampion, drawFineGatherer, drawFineStormcaller } from './figures';
import { paintFineLand } from './land';
import { drawFineLodge } from './lodges';
import * as hut from './newBuildings';
import { drawFineAltar, drawFineChampionLodge, drawFineGreatLodge, drawFinePlot, drawFineStronghold } from './places';
import { drawFineSite } from './sites';
import { drawFineUnit } from './units';

/** Game pixels per unit of a drawing. The same as in version 1, so that everything keeps its size. */
const SCALES = { unit: 0.35 * 1.3, gatherer: 0.36, lodge: 0.35, championLodge: 0.33, greatLodge: 0.32, castle: 0.4, site: 0.52, giant: 0.37, beast: 0.5 };
/** Texture pixels per game pixel. Units have the most pictures, so they are a little less sharp. */
const SHARP = { unit: 1.3, place: 1.5 };
/** Pictures in one round of each movement. */
const COUNT = { idle: 24, walk: 20, attack: 24, work: 36, act: 24, loop: 24, brew: 12, roar: 12 };
const LOOP_SECONDS = 2;

type G = CanvasRenderingContext2D;
interface Made { scale: number; movements: Movement[]; stride?: number; sharpness?: number }

const move = (name: string, count: number, paint: Movement['paint']): Movement => ({ name, count, paint });
/** Something that never stops, for two seconds. */
const loop = (name: string, paint: (g: G, time: number) => void): Movement => move(name, COUNT.loop, (g, phase) => { paint(g, phase * LOOP_SECONDS); });
/** Something that happens once. Everything else goes on for two seconds while it does. */
const once = (name: string, paint: (g: G, time: number, phase: number) => void, count = COUNT.act): Movement => move(name, count, (g, phase) => { paint(g, phase * LOOP_SECONDS, phase); });

const acting = (paint: (g: G, action: Action, phase: number) => void, scale: number, stride: number): Made => ({
  scale, stride: stride * scale, sharpness: SHARP.unit,
  movements: (['idle', 'walk', 'attack'] as const).map((action) => move(action, COUNT[action], (g, phase) => { paint(g, action, phase); })),
});
const unit = (type: LevelledUnit) => (look: Look): Made => acting((g, action, phase) => { drawFineUnit(g, type, look, action, phase); }, SCALES.unit, strideOfUnit(type, look));
const champion = (tribe: Tribe) => (): Made => acting((g, action, phase) => { drawFineChampion(g, action, phase, tribe); }, SCALES.unit, strideOf('champion'));
const beast = (tribe: Tribe) => (): Made => ({ ...acting((g, action, phase) => { hut.drawBeast(g, action, phase, tribe); }, SCALES.beast, hut.BEAST_STRIDE), sharpness: 1.15 });
const place = (scale: number, paint: (g: G, time: number) => void) => (): Made => ({ scale, movements: [loop('idle', paint)] });
const lodge = (type: UnitType) => (look: Look): Made => place(SCALES.lodge, (g, time) => { drawFineLodge(g, type, look, time); })();
const site = (element: ElementType) => place(SCALES.site, (g, time) => { drawFineSite(g, element, time); });
const gatherer = (element: ElementType) => (): Made => ({
  scale: SCALES.gatherer, stride: strideOf('gatherer') * SCALES.gatherer,
  movements: [
    move('idle', COUNT.idle, (g, phase) => { drawFineGatherer(g, element, 'idle', phase); }),
    move('walk', COUNT.walk, (g, phase) => { drawFineGatherer(g, element, 'walk', phase); }),
    move('work', COUNT.work, (g, phase) => { drawFineGatherer(g, element, 'attack', phase); }),
  ],
});
const building = (...movements: Movement[]): Made => ({ scale: SCALES.lodge, movements });

const greatLodge = (): Made => ({
  scale: SCALES.greatLodge,
  // It has hundreds of pictures, for every combination of elements.
  sharpness: 1,
  movements: [
    loop('idle', (g, time) => { drawFineGreatLodge(g, null, time); }),
    ...COMBINATIONS.flatMap((learned) => [
      ...STAGES.map((power, stage) => once(brewing(learned, stage), (g, time) => { drawFineGreatLodge(g, { learned, power }, time); }, COUNT.brew)),
      move(roaring(learned), COUNT.roar, (g, phase) => {
        // Opens at once, and closes slowly.
        const open = Math.min(1, phase * 6, (1 - phase) * 2);
        drawFineGreatLodge(g, { learned, power: open }, phase, open);
      }),
    ]),
  ],
});

// Buildings that both players see come once for each of them.
const watchfire = (tribe: Tribe) => () => building(loop('idle', (g, time) => { hut.drawWatchfire(g, time, null, tribe); }), once('throw', (g, time, phase) => { hut.drawWatchfire(g, time, phase, tribe); }));
const healingPool = (tribe: Tribe) => () => building(loop('idle', (g, time) => { hut.drawHealingPool(g, time, null, tribe); }), once('heal', (g, time, phase) => { hut.drawHealingPool(g, time, phase, tribe); }));
const beastNest = (tribe: Tribe) => (): Made => ({ sharpness: 1.25, ...building(
  ...(['idle', 'warm', 'cracked', 'opening'] as const).map((name, stage) => once(name, (g, time) => { hut.drawBeastNest(g, time, stage as hut.EggStage, null, tribe); }, 18)),
  once('hatch', (g, time, phase) => { hut.drawBeastNest(g, time, 3, phase, tribe); }, 32),
) });
const mirrorPool = (tribe: Tribe) => () => building(loop('idle', (g, time) => { hut.drawMirrorPool(g, time, false, null, tribe); }), loop('ready', (g, time) => { hut.drawMirrorPool(g, time, true, null, tribe); }), once('copy', (g, time, phase) => { hut.drawMirrorPool(g, time, true, phase, tribe); }));
const sleepingGiant = (tribe: Tribe) => (): Made => ({
  scale: SCALES.giant,
  movements: [
    loop('idle', (g, time) => { hut.drawSleepingGiant(g, time, 0, null, tribe); }),
    once('wake', (g, time, phase) => { hut.drawSleepingGiant(g, time, lerp(0.02, 1, clamp(phase * 1.1)), null, tribe); }, 30),
    once('awake', (g, time, phase) => { hut.drawSleepingGiant(g, time, 1, phase, tribe); }, 30),
  ],
});

/** How to make each folder. Without an entry for a level, `EXTENTS` has the one below. */
const MAKERS: Partial<Record<Folder, (look: Look) => Made>> = {
  'ember-dancer': unit('melee'),
  'wind-slinger': unit('ranged'),
  'stone-bearer': unit('armored'),
  'tide-spear': unit('antiArmor'),
  stormcaller: () => acting((g, action, phase) => { drawFineStormcaller(g, action === 'attack' ? phase : null, phase * LOOP_SECONDS); }, SCALES.unit, strideOf('ranged')),
  champion: champion(0),
  'champion-enemy': champion(1),
  'ember-dancer-lodge': lodge('melee'),
  'wind-slinger-lodge': lodge('ranged'),
  'stone-bearer-lodge': lodge('armored'),
  'tide-spear-lodge': lodge('antiArmor'),
  'stormcaller-lodge': lodge('stormcaller'),
  'champion-lodge': place(SCALES.championLodge, drawFineChampionLodge),
  castle: place(SCALES.castle, (g, time) => { drawFineStronghold(g, 0, time); }),
  'castle-enemy': place(SCALES.castle, (g, time) => { drawFineStronghold(g, 1, time); }),
  plot: () => ({ scale: SCALES.lodge, movements: [move('idle', 1, drawFinePlot)] }),
  'fire-site': site('fire'),
  'water-site': site('water'),
  'earth-site': site('earth'),
  'air-site': site('air'),
  'fire-gatherer': gatherer('fire'),
  'water-gatherer': gatherer('water'),
  'earth-gatherer': gatherer('earth'),
  'air-gatherer': gatherer('air'),
  'great-lodge': greatLodge,
  altar: () => ({ scale: SCALES.lodge, movements: [move('idle', 1, (g) => { drawFineAltar(g, null, 0); }), ...ELEMENTS.map((element) => move(element, COUNT.loop, (g, phase) => { drawFineAltar(g, element, phase); }))] }),
  watchfire: watchfire(0),
  'watchfire-enemy': watchfire(1),
  'watchfire-bolt': () => building(move('idle', 12, hut.drawFireBolt)),
  'healing-pool': healingPool(0),
  'healing-pool-enemy': healingPool(1),
  'war-drums': () => building(loop('idle', (g, time) => { hut.drawWarDrums(g, time, null); }), once('beat', hut.drawWarDrums)),
  'wind-market': () => building(loop('idle', (g, time) => { hut.drawWindMarket(g, time, null); }), once('trade', hut.drawWindMarket, 30)),
  'beast-nest': beastNest(0),
  'beast-nest-enemy': beastNest(1),
  beast: beast(0),
  'beast-enemy': beast(1),
  'mirror-pool': mirrorPool(0),
  'mirror-pool-enemy': mirrorPool(1),
  'sleeping-giant': sleepingGiant(0),
  'sleeping-giant-enemy': sleepingGiant(1),
  'sky-sling': () => building(loop('idle', (g, time) => { hut.drawSkySling(g, time, null); }), once('throw', hut.drawSkySling)),
};

/** Null if there is none. Measured pictures never get cut off, because `extents.ts` knows how far they reach. */
export function fineArt(folder: Folder, look: Look): DrawnArt | null {
  const made = MAKERS[folder]?.(look);
  const [left, up, right, down] = EXTENTS[`${folder}/${look}`] ?? EXTENTS[`${folder}/1`] ?? [400, 500, 400, 120];
  if (made === undefined) return null;
  return { stride: 1, sharpness: SHARP.place, ...made, extent: { left, up, right, down } };
}

export const FINE: DrawnStyle = { artOf: fineArt, paintLand: paintFineLand };

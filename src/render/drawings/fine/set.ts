// Everything of Beast Cloaks, version 2, by the folders that art sets use. This is what everyone sees.
import { type ChampionForm, ELEMENTS, type ElementType, type Gift, SPECIAL_TYPES, type SpecialType } from '../../../sim';
import type { Folder } from '../../artSets';
import type { Movement } from '../../bake';
import type { DrawnArt, DrawnStyle } from '../../fileArt';
import { strideOf, type Tribe } from '../drawFigure';
import type { Look } from '../levels';
import { type LevelledUnit, strideOfUnit } from '../levelUnits';
import type { Action } from '../poses';
import { clamp, lerp } from '../draw';
import { type Bud, BUDS, budFolder } from '../../treePlan';
import { drawFineBasket } from './baskets';
import { drawBud, drawFruit, type FruitElement } from './buds';
import { drawSpecialLodge } from './creatures/lodges';
import { SPECIAL_ART } from './creatures/set';
import { EXTENTS } from './extents';
import { drawFineChampion, drawFineGatherer, drawFineStormcaller } from './figures';
import { drawMagmaGolem, drawMammothRider, drawThunderbird, drawTideShaman, FORM_STRIDES } from './forms';
import { paintFineLand } from './land';
import { drawFineLodge } from './lodges';
import * as hut from './newBuildings';
import { drawFineAltar, drawFineChampionLodge, drawFinePlot, drawFineStronghold } from './places';
import { drawFineSite } from './sites';
import { drawCircleGround, drawCircleStone, drawFrostSpirit, drawGroveGiant, drawSandWorm, GIANT_STRIDE, summonMovements } from './summons';
import { drawBough, drawTreeFace, drawTrunk } from './tree';
import { drawFineCheer, drawFineUnit } from './units';
import { CLOUD_STAGES, drawThunderhead } from './thunderhead';
import { drawBird, drawButterfly, drawFish, drawFlags, drawLeafEar, drawMossGoat } from './village';

/** Game pixels per unit of a drawing. The same as in version 1, so that everything keeps its size. */
const SCALES = { unit: 0.35 * 1.3, gatherer: 0.36, lodge: 0.35, championLodge: 0.33, tree: 0.4, castle: 0.4, site: 0.52, giant: 0.37, beast: 0.5 };
/** Texture pixels per game pixel. Units have the most pictures, so they are a little less sharp. */
const SHARP = { unit: 1.3, special: 1.2, place: 1.5, creature: 2, bough: 1.25, bud: 2, basket: 2 };
/** Pictures in one round of each movement. */
const COUNT = { idle: 24, walk: 20, attack: 24, cheer: 8, fall: 10, work: 36, act: 24, loop: 24, bough: 16, sleepingBough: 10, opening: 14, basket: 20 };
const LOOP_SECONDS = 2;

type G = CanvasRenderingContext2D;
interface Made { scale: number; movements: Movement[]; stride?: number; sharpness?: number }

const move = (name: string, count: number, paint: Movement['paint']): Movement => ({ name, count, paint });
/** Something that never stops, for two seconds. */
const loop = (name: string, paint: (g: G, time: number) => void, count = COUNT.loop): Movement => move(name, count, (g, phase) => { paint(g, phase * LOOP_SECONDS); });
/** Adds how a champion or a beast falls. It happens once. */
const withFall = (made: Made, paint: (g: G, phase: number) => void): Made => ({ ...made, movements: [...made.movements, move('fall', COUNT.fall, (g, phase) => { paint(g, phase * (COUNT.fall / (COUNT.fall - 1))); })] });
/** Something that happens once. Everything else goes on for two seconds while it does. */
const once = (name: string, paint: (g: G, time: number, phase: number) => void, count = COUNT.act): Movement => move(name, count, (g, phase) => { paint(g, phase * LOOP_SECONDS, phase); });

const acting = (paint: (g: G, action: Action, phase: number) => void, scale: number, stride: number): Made => ({
  scale, stride: stride * scale, sharpness: SHARP.unit,
  movements: (['idle', 'walk', 'attack'] as const).map((action) => move(action, COUNT[action], (g, phase) => { paint(g, action, phase); })),
});
const unit = (type: LevelledUnit) => (look: Look, gift: Gift | null): Made => {
  const made = acting((g, action, phase) => { drawFineUnit(g, type, look, action, phase, gift); }, SCALES.unit, strideOfUnit(type, look));
  return { ...made, movements: [...made.movements, move('cheer', COUNT.cheer, (g, phase) => { drawFineCheer(g, type, look, phase, gift); })] };
};
const champion = (tribe: Tribe, relic: ChampionForm | null = null) => (): Made => withFall(
  acting((g, action, phase) => { drawFineChampion(g, action, phase, tribe, relic); }, SCALES.unit, strideOf('champion')),
  (g, phase) => { drawFineChampion(g, 'fall', phase, tribe, relic); },
);
const beast = (tribe: Tribe) => (_: Look, gift: Gift | null): Made => ({
  ...withFall(
    acting((g, action, phase) => { hut.drawBeast(g, action, phase, tribe, gift); }, SCALES.beast, hut.BEAST_STRIDE),
    (g, phase) => { hut.drawBeast(g, 'fall', phase, tribe); },
  ),
  sharpness: 1.15,
});
const place = (scale: number, paint: (g: G, time: number) => void) => (): Made => ({ scale, movements: [loop('idle', paint)] });
const lodge = (type: LevelledUnit) => (look: Look): Made => place(SCALES.lodge, (g, time) => { drawFineLodge(g, type, look, time); })();
const site = (element: ElementType) => place(SCALES.site, (g, time) => { drawFineSite(g, element, time); });
const gatherer = (element: ElementType) => (): Made => ({
  scale: SCALES.gatherer, stride: strideOf('gatherer') * SCALES.gatherer,
  movements: [
    move('idle', COUNT.idle, (g, phase) => { drawFineGatherer(g, element, 'idle', phase); }),
    move('walk', COUNT.walk, (g, phase) => { drawFineGatherer(g, element, 'walk', phase); }),
    move('work', COUNT.work, (g, phase) => { drawFineGatherer(g, element, 'attack', phase); }),
    move('wave', COUNT.idle, (g, phase) => { drawFineGatherer(g, element, 'wave', phase); }),
  ],
});
/** Special units wear the cloth of their tribe, so each player has their own pictures. Not as sharp, because they are large. */
const special = (type: SpecialType, tribe: Tribe) => (_: Look, gift: Gift | null): Made => {
  const { stride, movements } = SPECIAL_ART[type];
  return { scale: SCALES.unit, stride: stride * SCALES.unit, sharpness: SHARP.special, movements: movements(tribe, gift) };
};
const specialLodge = (type: SpecialType | 'stormcaller') => place(SCALES.lodge, (g, time) => { drawSpecialLodge(g, type, time); });
const SPECIAL_FOLDERS = { ashHound: 'ash-hound', spiritHealer: 'spirit-healer', hawkRider: 'hawk-rider', ramBearer: 'ram-bearer' } as const;
/** They look the same for both players, like the basic units. */
const summon = (draw: Parameters<typeof summonMovements>[0], stride: number) => (): Made => ({ scale: SCALES.unit, stride: stride * SCALES.unit, sharpness: SHARP.unit, movements: summonMovements(draw) });
const building = (...movements: Movement[]): Made => ({ scale: SCALES.lodge, movements });

/** The enemy's tree uses the same pictures, only smaller. `spiritTree.ts` adds the light when yours wakes up. */
const face = (tribe: Tribe) => (): Made => ({ scale: SCALES.tree, movements: [move('idle', COUNT.bough, (g, phase) => { drawTreeFace(g, tribe, phase * LOOP_SECONDS); })] });
const bough = (element: ElementType) => (): Made => ({
  scale: SCALES.tree, sharpness: SHARP.bough,
  movements: HEIGHTS.map((name, height) => move(name, height === 0 ? COUNT.sleepingBough : COUNT.bough, (g, phase) => { drawBough(g, element, height, phase * LOOP_SECONDS); })),
});
const HEIGHTS = ['idle', 'one', 'two', 'three', 'four'];
const bud = (one: Bud) => (): Made => ({ scale: 1, sharpness: SHARP.bud, movements: [move('idle', 1, (g) => { drawBud(g, one, 0, true); }), move('opening', COUNT.opening, (g, phase) => { drawBud(g, one, (phase * COUNT.opening) / (COUNT.opening - 1), false); })] });
const fruit = (element: FruitElement) => (): Made => ({ scale: 1, sharpness: SHARP.bud, movements: [move('idle', 20, (g, phase) => { drawFruit(g, element, phase, 0); }), loop('ripe', (g, time) => { drawFruit(g, element, 1, time); })] });
/** From empty to full. Once it is full, what is in it moves. */
const basket = (element: ElementType) => (): Made => ({ scale: 0.6, sharpness: SHARP.basket, movements: [move('idle', COUNT.basket, (g, phase) => { drawFineBasket(g, element, (phase * COUNT.basket) / (COUNT.basket - 1), 0); }), move('full', 16, (g, phase) => { drawFineBasket(g, element, 1, phase * LOOP_SECONDS); })] });
const creature = (...movements: Movement[]) => (): Made => ({ scale: 1, sharpness: SHARP.creature, movements });

// Buildings that both players see come once for each of them.
const watchfire = (tribe: Tribe) => () => building(loop('idle', (g, time) => { hut.drawWatchfire(g, time, null, tribe); }), once('throw', (g, time, phase) => { hut.drawWatchfire(g, time, phase, tribe); }));
const healingPool = (tribe: Tribe) => () => building(loop('idle', (g, time) => { hut.drawHealingPool(g, time, null, tribe); }), once('heal', (g, time, phase) => { hut.drawHealingPool(g, time, phase, tribe); }));
const beastNest = (tribe: Tribe) => (): Made => ({ sharpness: 1.25, ...building(
  ...(['idle', 'warm', 'cracked', 'opening'] as const).map((name, stage) => once(name, (g, time) => { hut.drawBeastNest(g, time, stage as hut.EggStage, null, tribe); }, 18)),
  once('hatch', (g, time, phase) => { hut.drawBeastNest(g, time, 3, phase, tribe); }, 32),
) });
const mirrorPool = (tribe: Tribe) => () => building(loop('idle', (g, time) => { hut.drawMirrorPool(g, time, false, null, tribe); }), loop('ready', (g, time) => { hut.drawMirrorPool(g, time, true, null, tribe); }), once('copy', (g, time, phase) => { hut.drawMirrorPool(g, time, true, phase, tribe); }));
const thunderhead = (tribe: Tribe) => () => building(...CLOUD_STAGES.map((stage) => loop(stage, (g, time) => { drawThunderhead(g, stage, time, tribe); }, 16)));
const sleepingGiant = (tribe: Tribe) => (): Made => ({
  scale: SCALES.giant,
  movements: [
    loop('idle', (g, time) => { hut.drawSleepingGiant(g, time, 0, null, tribe); }),
    once('wake', (g, time, phase) => { hut.drawSleepingGiant(g, time, lerp(0.02, 1, clamp(phase * 1.1)), null, tribe); }, 30),
    once('awake', (g, time, phase) => { hut.drawSleepingGiant(g, time, 1, phase, tribe); }, 30),
  ],
});

/** How to make each folder. Without an entry for a level, `EXTENTS` has the one below. */
const MAKERS: Partial<Record<Folder, (look: Look, gift: Gift | null) => Made>> = {
  'ember-dancer': unit('melee'),
  'wind-slinger': unit('ranged'),
  'stone-bearer': unit('armored'),
  'tide-spear': unit('antiArmor'),
  stormcaller: () => acting((g, action, phase) => { drawFineStormcaller(g, action === 'attack' ? phase : null, phase * LOOP_SECONDS); }, SCALES.unit, strideOf('ranged')),
  ...Object.fromEntries(SPECIAL_TYPES.flatMap((type) => [[SPECIAL_FOLDERS[type], special(type, 0)], [`${SPECIAL_FOLDERS[type]}-enemy`, special(type, 1)], [`${SPECIAL_FOLDERS[type]}-lodge`, specialLodge(type)]])),
  champion: champion(0),
  'champion-enemy': champion(1),
  'champion-tide-staff': champion(0, 'tideShaman'),
  'champion-tide-staff-enemy': champion(1, 'tideShaman'),
  'champion-burning-fists': champion(0, 'magmaGolem'),
  'champion-burning-fists-enemy': champion(1, 'magmaGolem'),
  'champion-great-lance': champion(0, 'mammothRider'),
  'champion-great-lance-enemy': champion(1, 'mammothRider'),
  'champion-lightning-spears': champion(0, 'thunderbird'),
  'champion-lightning-spears-enemy': champion(1, 'thunderbird'),
  'mammoth-rider': summon(drawMammothRider, FORM_STRIDES.mammothRider),
  thunderbird: summon(drawThunderbird, FORM_STRIDES.thunderbird),
  'tide-shaman': summon(drawTideShaman, FORM_STRIDES.tideShaman),
  'magma-golem': summon(drawMagmaGolem, FORM_STRIDES.magmaGolem),
  'ember-dancer-lodge': lodge('melee'),
  'wind-slinger-lodge': lodge('ranged'),
  'stone-bearer-lodge': lodge('armored'),
  'tide-spear-lodge': lodge('antiArmor'),
  'stormcaller-lodge': specialLodge('stormcaller'),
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
  'spirit-tree': () => ({ scale: SCALES.tree, movements: [move('idle', 1, drawTrunk)] }),
  'spirit-face': face(0),
  'spirit-face-enemy': face(1),
  'fire-bough': bough('fire'),
  'water-bough': bough('water'),
  'earth-bough': bough('earth'),
  'air-bough': bough('air'),
  ...Object.fromEntries(BUDS.map((one) => [budFolder(one), bud(one)])),
  'fire-fruit': fruit('fire'),
  'water-fruit': fruit('water'),
  'earth-fruit': fruit('earth'),
  ...Object.fromEntries(ELEMENTS.map((element) => [`${element}-basket`, basket(element)])),
  'village-flags': creature(move('idle', 16, (g, phase) => { drawFlags(g, phase * LOOP_SECONDS); })),
  'leaf-ear': creature(move('idle', 24, (g, phase) => { drawLeafEar(g, 0, phase > 0.95); }), move('hop', 10, (g, phase) => { drawLeafEar(g, Math.sin(phase * Math.PI) * 7, false); })),
  'moss-goat': creature(move('idle', 48, drawMossGoat)),
  butterfly: creature(move('idle', 8, drawButterfly)),
  bird: creature(move('idle', 10, drawBird)),
  'river-fish': creature(move('idle', 28, drawFish)),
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
  thunderhead: thunderhead(0),
  'thunderhead-enemy': thunderhead(1),
  'frost-spirit': summon(drawFrostSpirit, 150),
  'sand-worm': summon(drawSandWorm, 150),
  'grove-giant': summon(drawGroveGiant, GIANT_STRIDE),
  'ritual-ground': () => ({ scale: SCALES.lodge, movements: [move('idle', 1, drawCircleGround)] }),
  'ritual-stone': () => ({ scale: SCALES.lodge, movements: [move('idle', 1, (g) => { drawCircleStone(g, false, 0); }), move('awake', 12, (g, phase) => { drawCircleStone(g, true, phase); })] }),
  'sky-sling': () => building(loop('idle', (g, time) => { hut.drawSkySling(g, time, null); }), once('throw', hut.drawSkySling)),
};

/**
 * Null if there is none. Measured pictures never get cut off, because `extents.ts` knows how far they reach. Only units
 * wear gifts.
 */
export function fineArt(folder: Folder, look: Look, gift: Gift | null = null): DrawnArt | null {
  const made = MAKERS[folder]?.(look, gift);
  const [left, up, right, down] = (gift === null ? undefined : EXTENTS[`${folder}/${look}/${gift}`]) ?? EXTENTS[`${folder}/${look}`] ?? EXTENTS[`${folder}/1`] ?? [400, 500, 400, 120];
  if (made === undefined) return null;
  return { stride: 1, sharpness: SHARP.place, ...made, extent: { left, up, right, down } };
}

export const FINE: DrawnStyle = { artOf: fineArt, paintLand: paintFineLand };

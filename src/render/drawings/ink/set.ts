// Everything of Beast Cloaks 3, "Moonlit ink", by the folders that art sets use. Whatever it doesn't have yet comes from
// Beast Cloaks 2, so that it can be tried in a real match from the first drawing on.
import { ELEMENTS, type ElementType, type Gift } from '../../../sim';
import type { Folder } from '../../artSets';
import type { Movement } from '../../bake';
import type { DrawnArt, DrawnStyle } from '../../fileArt';
import { FINE } from '../fine/set';
import type { Look } from '../levels';
import type { LevelledUnit } from '../levelUnits';
import { ashHound } from './ashHound';
import { basket } from './baskets';
import { stronghold } from './castle';
import { ATTACK_SECONDS, champion, CHAMPION_STRIDE } from './champion';
import { CREATURE_SCALE, fish, flags, heron, leafEar, mossGoat, moth } from './creatures';
import { dancer, DANCER_STRIDE } from './emberDancer';
import { EXTENTS } from './extents';
import { eagle } from './eagle';
import { inkIcon, inkTabIcon } from './icons';
import { INK_CLASH } from './clash';
import { GATHERER_STRIDE, gathererOf } from './gatherer';
import { hawkRider } from './hawkRider';
import { fireBolt, healingPool, skySling, warDrums, watchfire } from './huts';
import { lodge } from './lodgeLevels';
import type { G } from './paint';
import { type Character, recorded } from './record';
import type { Tribe } from './home';
import { paintInkLand } from './plateau';
import { mossRam } from './mossRam';
import { BEAST_STRIDE, nestBeast } from './nestBeast';
import { altar, championLodge, plot } from './places';
import { site } from './sites';
import { INK_GIFT_EFFECTS } from './giftEffects';
import { INK_PICTURES } from './sparks';
import { HEALER_STRIDE, spiritHealer } from './spiritHealer';
import { SPECIAL_LODGES } from './specialLodges';
import { BEARER_STRIDE, stoneBearer } from './stoneBearer';
import { CALLER_STRIDE, stormcaller } from './stormcaller';
import { SPEAR_STRIDE, tideSpear } from './tideSpear';
import { portrait } from './portraits';
import { inkRelic, RELIC_PICTURE, RELIC_SECONDS, relicMovement } from './relics';
import { bough, treeFace, trunk } from './tree';
import { beastNest, CLOUD_STAGES, mirrorPool, sleepingGiant, thunderhead } from './strangeHuts';
import { paintInkVillage } from './village';
import { wearing } from './wearing';
import { SLINGER_STRIDE, windSlinger } from './windSlinger';

/** Game pixels per unit of a drawing. They are drawn taller than those of version 2, and shown about as large. */
const SCALE = 0.38;
/** Texture pixels per game pixel. */
const SHARP = 1.5;
/** Pictures and seconds of each movement. The seconds are those that cloth and fire need in the game. */
const MOVES = { idle: [24, 2], walk: [20, 0.84], attack: [30, 1.1], cheer: [8, 0.6] } as const;

/** `seconds` is how long its attack takes in the game, and `giftSize` how large gifts are on a body. Those with tall horns are drawn a little smaller. */
const fighter = (plain: Character, stride: number, seconds: number = MOVES.attack[1], scale = SCALE, giftSize = 1) => (gift: Gift | null): Omit<DrawnArt, 'extent'> => {
  const who = gift === null ? plain : wearing(plain, gift, giftSize);
  return {
  scale, sharpness: SHARP, stride: stride * scale,
  movements: Object.entries(MOVES).map(([name, [count, usual]]): Movement => recorded(who, name, count, name === 'attack' ? seconds : usual)),
  };
};

/** A little less sharp, because it is the largest. It falls only once. */
const champions = (tribe: Tribe) => (): Omit<DrawnArt, 'extent'> => {
  const who = champion(tribe);
  return {
    scale: 0.4, sharpness: 1.25, stride: CHAMPION_STRIDE * 0.4,
    movements: [recorded(who, 'idle', 24, 2), recorded(who, 'walk', 20, 1), recorded(who, 'attack', 24, ATTACK_SECONDS), recorded(who, 'fall', 12, 0.5, true)],
  };
};

/** Pictures, seconds, and whether it happens only once. */
type Moves = Readonly<Record<string, readonly [count: number, seconds: number, isOnce?: true]>>;
/** Those of the great buds are as large as in version 2. Each tribe has its own pictures, and `giftSize` is how large gifts are on them. */
const special = (plain: Character, stride: number, moves: Moves, giftSize: number, scale = 0.455) => (gift: Gift | null): Omit<DrawnArt, 'extent'> => {
  const who = gift === null ? plain : wearing(plain, gift, giftSize);
  // Nobody wears a gift while they fall.
  return { scale, sharpness: 1.25, stride: stride * scale, movements: Object.entries(moves).map(([name, [count, seconds, isOnce = false]]): Movement => recorded(name === 'fall' ? plain : who, name, count, seconds, isOnce)) };
};
const hounds = (tribe: Tribe) => special(ashHound(tribe), 290, { idle: [20, 2], walk: [16, 0.6], attack: [22, 0.9], cheer: [8, 0.6], fall: [14, 0.8, true] }, 0.72);
const healers = (tribe: Tribe) => special(spiritHealer(tribe), HEALER_STRIDE, { idle: [20, 2], walk: [16, 1.6], attack: [24, 1.8], cheer: [8, 1], fall: [18, 1.4, true] }, 1, 0.405);
const hawks = (tribe: Tribe) => special(hawkRider(tribe), 150, { idle: [16, 2], walk: [16, 1], fly: [20, 1, true], land: [8, 0.42, true], attack: [22, 1], cheer: [8, 0.8], fall: [14, 1, true] }, 1);
const rams = (tribe: Tribe) => special(mossRam(tribe), 107, { idle: [16, 2], walk: [18, 1.4], push: [14, 1.4], attack: [24, 2], cheer: [8, 1], fall: [18, 1.4, true] }, 1);

const beasts = (tribe: Tribe) => special(nestBeast(tribe), BEAST_STRIDE, { idle: [24, 2], walk: [20, 1], attack: [24, 1.2], fall: [10, 0.9, true] }, 1.5, 0.5);

/** As large as in version 2, because taps, seeds and rings depend on it. `work` takes as long as in the game. */
const gatherer = (element: ElementType) => (): Omit<DrawnArt, 'extent'> => ({
  scale: 0.36, sharpness: 1.7, stride: GATHERER_STRIDE * 0.36,
  movements: ([['idle', 24, 2], ['walk', 20, 0.7], ['work', 36, 1.6], ['wave', 24, 1.4]] as const).map(([name, count, seconds]): Movement => recorded(gathererOf(element), name, count, seconds)),
});

/** The sizes of version 2, so that everything keeps its place. */
const SIZE = { lodge: 0.35, castle: 0.4, tree: 0.4, site: 0.52, championLodge: 0.33 };
/** Something that never stops. Each round takes two seconds. */
const place = (scale: number, paint: (g: G, phase: number) => void, count = 24) => (): Omit<DrawnArt, 'extent'> => ({ scale, sharpness: SHARP, stride: 1, movements: [{ name: 'idle', count, paint }] });
/** What goes on all the time, and what happens once when the game wants it. */
type Act = readonly [name: string, paint: (g: G, phase: number) => void, count?: number];
const hut = (...movements: readonly Act[]) => (): Omit<DrawnArt, 'extent'> => ({ scale: SIZE.lodge, sharpness: SHARP, stride: 1, movements: movements.map(([name, paint, count = 24]) => ({ name, count, paint })) });
const nest = (tribe: Tribe) => hut(['idle', beastNest(tribe, 0), 18], ['warm', beastNest(tribe, 1), 18], ['cracked', beastNest(tribe, 2), 18], ['opening', beastNest(tribe, 3), 18], ['hatch', beastNest(tribe, 3, true), 32]);
const mirror = (tribe: Tribe) => hut(['idle', mirrorPool(tribe, false)], ['ready', mirrorPool(tribe, true)], ['copy', mirrorPool(tribe, true, true)]);
const sleeper = (tribe: Tribe) => hut(['idle', sleepingGiant(tribe, 'idle')], ['wake', sleepingGiant(tribe, 'wake'), 30], ['awake', sleepingGiant(tribe, 'awake'), 30]);
const storms = (tribe: Tribe) => hut(...CLOUD_STAGES.map((stage): Act => [stage, thunderhead(tribe, stage), 16]));
const lodges = (who: LevelledUnit, level: Look) => place(SIZE.lodge, (g, phase) => { lodge(g, who, level, phase); });

/** What only makes the village look lived in. The game decides how long its movements take. */
const creature = (...movements: readonly (readonly [name: string, count: number, paint: (g: G, phase: number) => void])[]) => (): Omit<DrawnArt, 'extent'> => ({ scale: CREATURE_SCALE, sharpness: 2, stride: 1, movements: movements.map(([name, count, paint]) => ({ name, count, paint })) });
/** From empty to full. Once it is full, what is in it moves. */
const FILLING = 20;
const baskets = (element: ElementType) => (): Omit<DrawnArt, 'extent'> => ({ scale: 0.6, sharpness: 2, stride: 1, movements: [{ name: 'idle', count: FILLING, paint: (g, phase) => { basket(g, element, (phase * FILLING) / (FILLING - 1), 0); } }, { name: 'full', count: 24, paint: (g, phase) => { basket(g, element, 1, phase); } }] });

const boughs = (element: ElementType) => (): Omit<DrawnArt, 'extent'> => ({
  scale: SIZE.tree, sharpness: 1.25, stride: 1,
  movements: ['idle', 'one', 'two', 'three', 'four'].map((name, height) => ({ name, count: height === 0 ? 10 : 16, paint: (g, phase) => { bough(g, element, height, phase); } })),
});

const MAKERS: Partial<Record<`${Folder}/${Look}`, (gift: Gift | null) => Omit<DrawnArt, 'extent'>>> = {
  'ember-dancer/1': fighter(dancer(1), DANCER_STRIDE),
  'ember-dancer/2': fighter(dancer(2), DANCER_STRIDE),
  'ember-dancer/3': fighter(dancer(3), DANCER_STRIDE),
  'stone-bearer/1': fighter(stoneBearer(1), BEARER_STRIDE, 1.5, 0.36, 1.35),
  'stone-bearer/2': fighter(stoneBearer(2), BEARER_STRIDE, 1.5, 0.36, 1.35),
  'stone-bearer/3': fighter(stoneBearer(3), BEARER_STRIDE, 1.5, 0.405, 1.35),
  'tide-spear/1': fighter(tideSpear(1), SPEAR_STRIDE, 2.2, 0.35),
  'tide-spear/2': fighter(tideSpear(2), SPEAR_STRIDE, 2.2, 0.35),
  'tide-spear/3': fighter(tideSpear(3), SPEAR_STRIDE, 2.2, 0.35),
  'wind-slinger/1': fighter(windSlinger(1), SLINGER_STRIDE),
  'wind-slinger/2': fighter(windSlinger(2), SLINGER_STRIDE),
  'wind-slinger/3': fighter(windSlinger(3), SLINGER_STRIDE),
  'stormcaller/1': fighter(stormcaller, CALLER_STRIDE, 0.9, 0.37),
  'ash-hound/1': hounds(0),
  'ash-hound-enemy/1': hounds(1),
  'ram-bearer/1': rams(0),
  'ram-bearer-enemy/1': rams(1),
  'spirit-healer/1': healers(0),
  'spirit-healer-enemy/1': healers(1),
  'hawk-rider/1': hawks(0),
  'hawk-rider-enemy/1': hawks(1),
  'beast/1': beasts(0),
  'beast-enemy/1': beasts(1),
  'champion/1': champions(0),
  'champion-enemy/1': champions(1),
  'ember-dancer-lodge/1': lodges('melee', 1),
  'ember-dancer-lodge/2': lodges('melee', 2),
  'ember-dancer-lodge/3': lodges('melee', 3),
  'stone-bearer-lodge/1': lodges('armored', 1),
  'stone-bearer-lodge/2': lodges('armored', 2),
  'stone-bearer-lodge/3': lodges('armored', 3),
  'tide-spear-lodge/1': lodges('antiArmor', 1),
  'tide-spear-lodge/2': lodges('antiArmor', 2),
  'tide-spear-lodge/3': lodges('antiArmor', 3),
  'wind-slinger-lodge/1': lodges('ranged', 1),
  'wind-slinger-lodge/2': lodges('ranged', 2),
  'wind-slinger-lodge/3': lodges('ranged', 3),
  'stormcaller-lodge/1': place(SIZE.lodge, SPECIAL_LODGES.stormcaller),
  'ash-hound-lodge/1': place(SIZE.lodge, SPECIAL_LODGES.ashHound),
  'spirit-healer-lodge/1': place(SIZE.lodge, SPECIAL_LODGES.spiritHealer),
  'hawk-rider-lodge/1': place(SIZE.lodge, SPECIAL_LODGES.hawkRider),
  'ram-bearer-lodge/1': place(SIZE.lodge, SPECIAL_LODGES.ramBearer),
  'watchfire/1': hut(['idle', watchfire(0, false)], ['throw', watchfire(0, true)]),
  'watchfire-enemy/1': hut(['idle', watchfire(1, false)], ['throw', watchfire(1, true)]),
  'watchfire-bolt/1': hut(['idle', fireBolt, 12]),
  'healing-pool/1': hut(['idle', healingPool(0, false)], ['heal', healingPool(0, true)]),
  'healing-pool-enemy/1': hut(['idle', healingPool(1, false)], ['heal', healingPool(1, true)]),
  'war-drums/1': hut(['idle', warDrums(false)], ['beat', warDrums(true)]),
  'sky-sling/1': hut(['idle', skySling(false)], ['throw', skySling(true)]),
  'beast-nest/1': nest(0),
  'beast-nest-enemy/1': nest(1),
  'mirror-pool/1': mirror(0),
  'mirror-pool-enemy/1': mirror(1),
  'sleeping-giant/1': sleeper(0),
  'sleeping-giant-enemy/1': sleeper(1),
  'thunderhead/1': storms(0),
  'thunderhead-enemy/1': storms(1),
  'champion-lodge/1': place(SIZE.championLodge, championLodge),
  'plot/1': () => ({ scale: SIZE.lodge, sharpness: SHARP, stride: 1, movements: [{ name: 'idle', count: 1, paint: plot }] }),
  'altar/1': () => ({ scale: SIZE.lodge, sharpness: SHARP, stride: 1, movements: [{ name: 'idle', count: 1, paint: (g) => { altar(g, null, 0); } }, ...ELEMENTS.map((element) => ({ name: element, count: 24, paint: (g: G, phase: number) => { altar(g, element, phase); } }))] }),
  'fire-gatherer/1': gatherer('fire'),
  'water-gatherer/1': gatherer('water'),
  'earth-gatherer/1': gatherer('earth'),
  'air-gatherer/1': gatherer('air'),
  'fire-basket/1': baskets('fire'),
  'water-basket/1': baskets('water'),
  'earth-basket/1': baskets('earth'),
  'air-basket/1': baskets('air'),
  'leaf-ear/1': creature(['idle', 24, (g, phase) => { leafEar(g, null, phase > 0.95); }], ['hop', 12, (g, phase) => { leafEar(g, phase, false); }]),
  'moss-goat/1': creature(['idle', 48, mossGoat]),
  'butterfly/1': creature(['idle', 10, moth]),
  'bird/1': creature(['idle', 14, heron]),
  'river-fish/1': creature(['idle', 32, fish]),
  'village-flags/1': creature(['idle', 20, flags]),
  'fire-site/1': place(SIZE.site, (g, phase) => { site(g, 'fire', phase); }),
  'water-site/1': place(SIZE.site, (g, phase) => { site(g, 'water', phase); }),
  'earth-site/1': place(SIZE.site, (g, phase) => { site(g, 'earth', phase); }),
  'air-site/1': place(SIZE.site, (g, phase) => { site(g, 'air', phase); }),
  'spirit-tree/1': () => ({ scale: SIZE.tree, sharpness: SHARP, stride: 1, movements: [{ name: 'idle', count: 1, paint: trunk }] }),
  'spirit-face/1': place(SIZE.tree, (g, phase) => { treeFace(g, 0, phase); }, 16),
  'spirit-face-enemy/1': place(SIZE.tree, (g, phase) => { treeFace(g, 1, phase); }, 16),
  'fire-bough/1': boughs('fire'),
  'water-bough/1': boughs('water'),
  'earth-bough/1': boughs('earth'),
  'air-bough/1': boughs('air'),
  'castle/1': place(SIZE.castle, (g, phase) => { stronghold(g, 0, phase); }),
  'castle-enemy/1': place(SIZE.castle, (g, phase) => { stronghold(g, 1, phase); }),
};

/** What this style has drawn itself so far. */
export const INK_OWN = Object.keys(MAKERS);

/** Only units wear gifts. */
export const wearsGifts = (id: string): boolean => /^(ember-dancer|tide-spear|wind-slinger|stone-bearer|(ash-hound|spirit-healer|hawk-rider|ram-bearer|beast)(-enemy)?)\//.test(id);

export function inkArt(folder: Folder, look: Look, gift: Gift | null = null): DrawnArt | null {
  const id = `${folder}/${look}`;
  if (gift !== null && !wearsGifts(id)) return null;
  const made = MAKERS[id as keyof typeof MAKERS]?.(gift);
  if (made === undefined) return null;
  const [left, up, right, down] = EXTENTS[gift === null ? id : `${id}/${gift}`] ?? EXTENTS[id] ?? [300, 340, 320, 60];
  return { ...made, extent: { left, up, right, down } };
}

export const INK: DrawnStyle = {
  artOf: (folder, look, gift = null) => inkArt(folder, look, gift) ?? FINE.artOf(folder, look, gift),
  paintLand: paintInkLand,
  paintVillage: paintInkVillage,
  effects: INK_PICTURES,
  giftEffects: INK_GIFT_EFFECTS,
  clash: INK_CLASH,
  paintIcon: inkIcon,
  paintTabIcon: inkTabIcon,
  paintPortrait: (g, folder) => { portrait(g, folder, inkArt(folder, 1)?.movements[0]); },
  paintEagle: eagle,
  relics: { extent: RELIC_PICTURE, seconds: RELIC_SECONDS, picture: relicMovement, paintFrame: inkRelic },
  night: { ruin: 0x66719c },
};

import type { GameObjects, Scene } from 'phaser';
import {
  CHAMPION_FORMS,
  type ChampionForm,
  type CombatantType,
  ELEMENTS,
  type ElementType,
  GIFTS,
  isSpecial,
  isSummon,
  type PlayerId,
  type SpecialType,
  SUMMON_TYPES,
  type SummonType,
  UNIT_TYPES,
  type UnitType,
} from '../sim';
import { RELICS, type Relic, type Shape } from './championShape';
import type { Folder } from './artSets';
import {
  type Extent,
  frameAround,
  frameKey,
  type Movement,
  type MovingRecipe,
  RANKS,
} from './bake';
import { drawFigure } from './drawings/drawFigure';
import { drawStormcaller } from './drawings/evolving';
import { FINE } from './drawings/fine/set';
import { type Look, lookOf, LOOKS } from './drawings/levels';
import { drawUnit, type LevelledUnit, strideOfUnit } from './drawings/levelUnits';
import { type Action, poseOf } from './drawings/poses';
import { watery } from './drawings/watery';
import { bake, bakeLater, bakeStill, CARD_PICTURE, cardOf, isBaked } from './sheets';
import type { SpecialMove } from './specialMoves';
import { drawnStyle, fileSheet, giftedSheet, sheetIn, standOnFeet } from './fileArt';

/** What only some units do, and what is shown instead if nobody has drawn it. */
const USUAL: Record<SpecialMove, Action> = {
  fly: 'walk',
  land: 'idle',
  push: 'walk',
  arrive: 'idle',
};

/** How large units are on the road. */
export const UNIT_SCALE = 1.3;
/** Makes an ordinary unit about 70 game pixels tall at scale 1. */
const FIGURE_SCALE = 0.35;
/** Texture pixels per game pixel at scale 1. As sharp as the largest units on the road. */
const SHARPNESS = 1.3;
const ACTIONS = ['idle', 'walk', 'attack'] as const;
/** Seconds that the idle movement takes. */
export const IDLE_SECONDS = 2;
/** The cloud of a Stormcaller always takes this long to float up and down. */
const CLOUD_SECONDS = 2;

/** Until the pictures of a copy are ready. */
const COPY_TINT = 0x62bcff;
/**
 * Without pictures of its own, a beast borrows those of the champion, but it is larger and glows
 * like embers.
 */
const BEAST = { size: 1.4, tint: 0xff8a4a };

/** Those with pictures of their own. */
type Drawn = Exclude<CombatantType, 'beast' | 'smallGolem' | SpecialType | SummonType>;
type Changed = Relic | ChampionForm;

const isChanged = (type: Shape): type is Changed =>
  CHAMPION_FORMS.some((form) => form === type || RELICS[form] === type);
/** Those who are only drawn in one style and at one level. */
const hasOneStyle = (type: Shape): type is Changed | 'smallGolem' | SpecialType | SummonType =>
  isChanged(type) ||
  type === 'smallGolem' ||
  (type !== 'awakened' && (isSpecial(type) || isSummon(type)));

/** Slow attacks need more pictures. Cloth and flames move for a whole number of seconds. */
const ATTACKS: Record<Drawn, { count: number; seconds: number }> = {
  melee: { count: 14, seconds: 1 },
  ranged: { count: 18, seconds: 1 },
  armored: { count: 18, seconds: 2 },
  antiArmor: { count: 22, seconds: 2 },
  stormcaller: { count: 14, seconds: 1 },
  champion: { count: 14, seconds: 1 },
};

/**
 * When each unit stands tall in its attack, with its weapon up, or while it roars. Shown instead of
 * a cheer where nobody has drawn one.
 */
const DRAWN_BACK: Record<Shape, number> = {
  beast: 0.28,
  melee: 0.3,
  ranged: 0.1,
  armored: 0.36,
  antiArmor: 0.1,
  stormcaller: 0.3,
  ashHound: 0.3,
  spiritHealer: 0.3,
  hawkRider: 0.3,
  ramBearer: 0.3,
  frostSpirit: 0.3,
  sandWorm: 0.3,
  groveGiant: 0.3,
  champion: 0.42,
  awakened: 0.42,
  tideStaff: 0.42,
  burningFists: 0.42,
  greatLance: 0.42,
  lightningSpears: 0.42,
  mammothRider: 0.3,
  thunderbird: 0.3,
  tideShaman: 0.3,
  magmaGolem: 0.3,
  smallGolem: 0.3,
};

/** These look the same at every level. */
const SAME: Record<'champion' | 'stormcaller', Extent> = {
  champion: { left: 166, up: 370, right: 220, down: 8 },
  stormcaller: { left: 246, up: 428, right: 360, down: 50 },
};
/**
 * How far each unit reaches in any movement, in the units of its drawing, measured with some room
 * to spare. The large shapes of level 3 would need much more memory if all frames were that big.
 */
const EXTENTS: Record<LevelledUnit, Record<Look, Extent>> = {
  melee: {
    1: { left: 96, up: 221, right: 160, down: 8 },
    2: { left: 174, up: 290, right: 189, down: 17 },
    3: { left: 230, up: 398, right: 250, down: 36 },
  },
  ranged: {
    1: { left: 114, up: 239, right: 166, down: 8 },
    2: { left: 130, up: 272, right: 184, down: 8 },
    3: { left: 188, up: 377, right: 205, down: 13 },
  },
  antiArmor: {
    1: { left: 142, up: 242, right: 230, down: 8 },
    2: { left: 157, up: 283, right: 289, down: 8 },
    3: { left: 219, up: 367, right: 342, down: 26 },
  },
  armored: {
    1: { left: 97, up: 233, right: 139, down: 9 },
    2: { left: 142, up: 294, right: 187, down: 11 },
    3: { left: 184, up: 348, right: 234, down: 31 },
  },
};

function isLevelled(type: Drawn): type is LevelledUnit {
  return type !== 'champion' && type !== 'stormcaller';
}

/** All others are drawn once someone needs them. */
const isBasic = (type: UnitType) => type !== 'stormcaller' && !isSpecial(type);

/** Where an art set has the pictures of each unit. */
const FILES: Record<Exclude<Shape, 'beast'>, Folder> = {
  melee: 'ember-dancer',
  ranged: 'wind-slinger',
  armored: 'stone-bearer',
  antiArmor: 'tide-spear',
  stormcaller: 'stormcaller',
  ashHound: 'ash-hound',
  spiritHealer: 'spirit-healer',
  hawkRider: 'hawk-rider',
  ramBearer: 'ram-bearer',
  frostSpirit: 'frost-spirit',
  sandWorm: 'sand-worm',
  groveGiant: 'grove-giant',
  champion: 'champion',
  awakened: 'champion-awake',
  tideStaff: 'champion-tide-staff',
  burningFists: 'champion-burning-fists',
  greatLance: 'champion-great-lance',
  lightningSpears: 'champion-lightning-spears',
  mammothRider: 'mammoth-rider',
  thunderbird: 'thunderbird',
  tideShaman: 'tide-shaman',
  magmaGolem: 'magma-golem',
  smallGolem: 'magma-golem',
};

/** Those whose pictures are different for the enemy. */
const ENEMY: Partial<Record<Shape, Folder>> = {
  champion: 'champion-enemy',
  awakened: 'champion-awake-enemy',
  tideStaff: 'champion-tide-staff-enemy',
  burningFists: 'champion-burning-fists-enemy',
  greatLance: 'champion-great-lance-enemy',
  lightningSpears: 'champion-lightning-spears-enemy',
  ashHound: 'ash-hound-enemy',
  spiritHealer: 'spirit-healer-enemy',
  hawkRider: 'hawk-rider-enemy',
  ramBearer: 'ram-bearer-enemy',
};

interface Sheet extends MovingRecipe {
  /** What a picture is scaled by on the road. */
  size: number;
  /** How far one round of the walk goes on the road, in game pixels. */
  stride: number;
  pictureOf: (action: string, phase: number) => string;
  /** Whether it has pictures of its own for a movement. Without it, only the usual three. */
  has?: (movement: string) => boolean;
  /** What its pictures are multiplied by. */
  tint?: number;
  /** Whether it wears the gift of its infusion. */
  worn?: boolean;
}

const sheets = new Map<string, Sheet>();

/** Where to look for the pictures of a unit, the best first. */
function foldersOf(type: Shape, player: PlayerId): [Folder, ...Folder[]] {
  if (type === 'beast') return player === 1 ? ['beast-enemy', 'beast'] : ['beast'];
  const enemy = player === 1 ? ENEMY[type] : undefined;
  return enemy === undefined ? [FILES[type]] : [enemy, FILES[type]];
}

/** The pictures of someone who wears a gift, or null if this style has none. */
function wearing(type: Shape, look: Look, player: PlayerId, infusion: ElementType) {
  const gift = GIFTS[infusion];
  const folders = foldersOf(type, player);
  for (const folder of folders) {
    const sheet = giftedSheet(folder, look, gift);
    if (sheet !== null) return sheet;
  }
  // Special units only have one style of their own, unless a set has files for them.
  return !isChanged(type) &&
    type !== 'awakened' &&
    isSpecial(type) &&
    fileSheet(folders, look) === null
    ? sheetIn(FINE, folders[0], gift)
    : null;
}

/**
 * Which texture shows a unit at this level. Champions, beasts and special units differ between the
 * players. In styles where nobody wears gifts, an infusion changes nothing. For a beast, it is the
 * element of its gift.
 */
function sheetOf(
  type: Shape,
  look: Look,
  player: PlayerId,
  infusion: ElementType | null = null,
): Sheet {
  // They have one look, however strong they are.
  const hasOneLook = type === 'beast' || type === 'awakened' || hasOneStyle(type);
  if (hasOneLook && look > 1) return sheetOf(type, 1, player, infusion);
  const id = `${type}-${look}-${player}-${infusion ?? ''}`;
  let sheet = sheets.get(id);
  if (sheet !== undefined) return sheet;
  const folders = foldersOf(type, player);
  if (infusion !== null) {
    const gifted = wearing(type, look, player, infusion);
    sheet = gifted === null ? sheetOf(type, look, player) : { ...gifted, worn: true };
  } else if (type === 'beast') {
    sheet = fileSheet(folders) ?? borrowedBeast(player);
  } else if (type === 'awakened') {
    // Most styles only have one champion, which then stays as it was.
    sheet = fileSheet(folders.slice(0, 1)) ?? sheetOf('champion', 1, player);
  } else {
    sheet = fileSheet(folders, look) ?? undefined;
    // Special units, summons and changed champions only have one style of their own.
    if (hasOneStyle(type)) sheet ??= sheetIn(FINE, folders[0]) ?? undefined;
    else sheet ??= drawnSheet(type, look, player);
    if (sheet === undefined) throw new Error(`There are no pictures of ${type}`);
  }
  sheets.set(id, sheet);
  return sheet;
}

function borrowedBeast(player: PlayerId): Sheet {
  const champion = sheetOf('champion', 1, player);
  const { size, stride } = champion;
  const { tint } = BEAST;
  return { ...champion, size: size * BEAST.size, stride: stride * BEAST.size, tint };
}

const copies = new Map<string, Sheet>();

/** The same unit made of water, as it climbs out of a Mirror Pool. */
function copyOf(sheet: Sheet): Sheet {
  let copy = copies.get(sheet.key);
  if (copy === undefined) {
    const { key, frame, scale, movements } = sheet;
    const extent = { up: frame.y / scale, down: (frame.height - frame.y) / scale };
    copy = { ...sheet, key: `${key}-water`, movements: () => watery(movements(), extent) };
    copies.set(key, copy);
  }
  return copy;
}

function drawnSheet(type: Drawn, look: Look, player: PlayerId): Sheet {
  const variant = isLevelled(type) ? `-${look}` : type === 'champion' ? `-${player}` : '';
  const extent = extentOf(type, look);
  const scale = FIGURE_SCALE * SHARPNESS;
  return {
    key: `unit-${type}${variant}`,
    frame: frameAround(extent, scale),
    scale,
    movements: () => movementsOf(type, look, player),
    size: UNIT_SCALE / SHARPNESS,
    stride: strideOfUnit(type, look) * FIGURE_SCALE * UNIT_SCALE,
    pictureOf: (action, phase) => {
      const count = action === 'attack' ? ATTACKS[type].count : 12;
      return frameKey(action, Math.floor(phase * count));
    },
  };
}

function extentOf(type: Drawn, look: Look): Extent {
  if (isLevelled(type)) return EXTENTS[type][look];
  return SAME[type];
}

function movementsOf(type: Drawn, look: Look, player: PlayerId): Movement[] {
  return ACTIONS.map((action) => {
    const { count, seconds } =
      action === 'attack' ? ATTACKS[type] : { count: 12, seconds: action === 'idle' ? 2 : 1 };
    return {
      name: action,
      count,
      paint: (g, phase) => {
        if (type === 'stormcaller') {
          drawStormcaller(g, action === 'attack' ? phase : null, phase * CLOUD_SECONDS);
        } else if (type === 'champion') {
          drawFigure(g, type, poseOf(type, action, phase, phase * seconds), undefined, player);
        } else drawUnit(g, type, look, action, phase, phase * seconds);
      },
    };
  });
}

const PLAYERS = [0, 1] as const;

/** Those that every match needs. */
const atStart = (): (readonly [CombatantType, PlayerId])[] => [
  ...UNIT_TYPES.filter(isBasic).map((type) => [type, 0] as const),
  ['champion', 0],
  ['champion', 1],
];

/** Every picture of a unit that a match can need. Those of `cards` are also shown on cards. */
const CHANGED = CHAMPION_FORMS.flatMap((form) => [RELICS[form], form]);

export function unitSheets(): { start: Sheet[]; cards: Sheet[]; later: Sheet[] } {
  const start = atStart().map(([type, player]) => sheetOf(type, 1, player));
  const ofBoth = (types: readonly Shape[], look: Look, infusion: ElementType | null) =>
    types.flatMap((type) => PLAYERS.map((player) => sheetOf(type, look, player, infusion)));
  const cards = ofBoth(
    [...UNIT_TYPES.filter((type) => !isBasic(type)), ...SUMMON_TYPES, ...CHANGED],
    1,
    null,
  );
  const units = LOOKS.flatMap((look) => [
    ...ofBoth(UNIT_TYPES, look, null),
    // Basic units wear nothing at level 1.
    ...ELEMENTS.flatMap((infusion) =>
      ofBoth(
        UNIT_TYPES.filter((type) => look > 1 || !isBasic(type)),
        look,
        infusion,
      ),
    ),
  ]);
  const beasts = [null, ...ELEMENTS].flatMap((infusion) => ofBoth(['beast'], 1, infusion));
  // A Mirror Pool never copies giants.
  const giants = ofBoth([...SUMMON_TYPES, ...CHANGED, 'awakened'], 1, null);
  return { start, cards, later: [...units, ...beasts, ...giants, ...units.map(copyOf)] };
}

/** Draws the basic units at level 1, and the champions. They stay for the whole session. */
export function createUnitArt(scene: Scene): void {
  for (const [type, player] of atStart()) {
    bakeStill(scene, sheetOf(type, 1, player), RANKS.figures);
  }
}

/**
 * Gets the pictures of a unit at this level, if they aren't there yet. All of them together
 * would fill the memory of a phone, and most matches don't need them all.
 */
export function prepareUnitArt(
  scene: Scene,
  type: Shape,
  level: number,
  {
    player = 0,
    copy = false,
    infusion = null,
  }: { player?: PlayerId; copy?: boolean; infusion?: ElementType | null } = {},
): void {
  const sheet = sheetOf(type, lookOf(level), player, infusion);
  bakeLater(scene, sheet);
  if (copy) bakeLater(scene, copyOf(sheet));
}

/** Positioned by its feet, whatever its size. At scale 1 most units are about 70 game pixels tall. */
export function addUnitArt(
  scene: Scene,
  type: Shape,
  level: number,
  player: PlayerId,
  scale: number,
  infusion: ElementType | null = null,
): GameObjects.Image {
  const sheet = sheetOf(type, 1, player);
  const { frame } = sheet;
  const [key, name] = isBaked(sheet.key)
    ? [sheet.key, frameKey('idle', 0)]
    : [cardOf(scene, sheet), CARD_PICTURE];
  const picture = scene.add.image(0, 0, key, name).setFlipX(player === 1);
  standOnFeet(picture, frame);
  const { size, tint } = showUnit(picture, { type, level, infusion }, 'idle', 0);
  return picture.setTint(tint).setScale((size * scale) / UNIT_SCALE);
}

/** How large a portrait is, in game pixels, and how many texture pixels each of them has. */
const PORTRAIT = { extent: { left: 42, up: 31, right: 42, down: 31 }, sharpness: 2 };

function portraitOf(type: Shape, player: PlayerId): MovingRecipe | null {
  const paint = drawnStyle()?.paintPortrait;
  if (paint === undefined) return null;
  const [folder] = foldersOf(type, player);
  const { extent, sharpness } = PORTRAIT;
  return {
    key: `portrait-${folder}`,
    frame: frameAround(extent, sharpness),
    scale: sharpness,
    movements: () => [
      {
        name: 'idle',
        count: 1,
        paint: (g) => {
          paint(g, folder);
        },
      },
    ],
  };
}

/** All portraits, for the build. */
export const portraitSheets = (): MovingRecipe[] =>
  [
    ...UNIT_TYPES.map((type) => portraitOf(type, 0)),
    ...PLAYERS.map((player) => portraitOf('champion', player)),
  ].filter((sheet) => sheet !== null);

/**
 * The head of a unit for cards and small signs, around its middle and about 60 game pixels tall, or
 * null in styles without portraits. Then its whole body has to do.
 */
export function addPortrait(
  scene: Scene,
  type: Shape,
  player: PlayerId = 0,
): GameObjects.Image | null {
  const sheet = portraitOf(type, player);
  if (sheet === null) return null;
  bake(scene, sheet);
  return scene.add
    .image(0, 0, sheet.key, frameKey('idle', 0))
    .setFlipX(player === 1)
    .setScale(1 / PORTRAIT.sharpness);
}

/**
 * Turns a picture into this unit, with `phase` from 0 up to 1 through its movement. While a level
 * is still being drawn, it wears the look of the one below. Most units look the same for both
 * players, so the road marks whose they are. The enemy's pictures are flipped. Returns
 * what to scale the picture by on the road, because not all sheets are equally sharp, the colour to
 * multiply it by, and whether it wears the gift of its infusion.
 */
export function showUnit(
  picture: GameObjects.Image,
  {
    type,
    level,
    infusion = null,
    copy = false,
  }: { type: Shape; level: number; infusion?: ElementType | null; copy?: boolean },
  action: Action | 'cheer' | SpecialMove,
  phase: number,
): { size: number; tint: number; worn: boolean } {
  const player = picture.flipX ? 1 : 0;
  let look = lookOf(level);
  let sheet = sheetOf(type, look, player, infusion);
  while (look > 1 && !isBaked(sheet.key)) {
    look = lookOf(look - 1);
    sheet = sheetOf(type, look, player, look > 1 ? infusion : null);
  }
  // Those with one look wear nothing until the pictures with their gift are ready.
  if (infusion !== null && !isBaked(sheet.key)) sheet = sheetOf(type, look, player);
  // A beast that hatches before its pictures are ready borrows the champion's for a moment.
  if (type === 'beast' && !isBaked(sheet.key)) sheet = borrowedBeast(player);
  // And whoever has just got a relic still looks like before.
  if ((isChanged(type) || type === 'awakened') && !isBaked(sheet.key))
    sheet = sheetOf('champion', 1, player);
  if (!isBaked(sheet.key)) {
    const key = cardOf(picture.scene, sheet);
    sheet = { ...sheet, key, pictureOf: () => CARD_PICTURE };
  }
  const isReady = copy && isBaked(copyOf(sheet).key);
  const { key, frame, size, pictureOf, tint = 0xffffff } = isReady ? copyOf(sheet) : sheet;
  if (picture.texture.key !== key) {
    picture.setTexture(key, pictureOf('idle', 0));
    standOnFeet(picture, frame);
  }
  const isCheering = action === 'cheer' && sheet.has?.('cheer') !== true;
  // Styles without these movements show the closest usual one.
  const isMissing =
    !(action in USUAL) || sheet.has?.(action) === true ? null : USUAL[action as SpecialMove];
  const name = isCheering
    ? pictureOf('attack', DRAWN_BACK[type])
    : pictureOf(isMissing ?? action, phase);
  picture.setFrame(name, false, false);
  return { size, tint: copy && !isReady ? COPY_TINT : tint, worn: sheet.worn === true };
}

/**
 * Shows how far a unit has fallen, from 0 up to 1. Returns `false` and changes nothing if nobody
 * has drawn that.
 */
export function showFall(
  picture: GameObjects.Image,
  { type, infusion }: { type: Shape; infusion: ElementType | null },
  phase: number,
): boolean {
  const player = picture.flipX ? 1 : 0;
  const sheet = [infusion, null]
    .map((one) => sheetOf(type, 1, player, one))
    .find(({ key }) => key === picture.texture.key);
  if (sheet?.has?.('fall') !== true) return false;
  picture.setFrame(sheet.pictureOf('fall', phase), false, false);
  return true;
}

/** How many game pixels one repeat of the walk covers. */
export function walkLength(type: Shape, level: number, scale: number): number {
  return (sheetOf(type, lookOf(level), 0).stride * scale) / UNIT_SCALE;
}

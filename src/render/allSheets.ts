import { altarSheet } from './altar';
import type { Folder } from './artSets';
import type { MovingRecipe, Recipe } from './bake';
import { CIRCLE_FOLDERS } from './CircleView';
import { eagleSheet } from './eagleArt';
import { clashSheets } from './effects/clash/clashArt';
import { effectSheet } from './effects/effectArt';
import { giftEffectSheet } from './effects/giftArt';
import { ELEMENTS } from '../sim';
import { GATHERER_SCALE, sheetOf as gathererSheet } from './GathererView';
import { seedSheet } from './gathererMarks';
import { hutSheets } from './HutPictures';
import { landSheets, symbolSheets } from './landArt';
import { markSheets } from './LandMarks';
import { powerSymbolSheet } from './powerSymbol';
import { relicSheets } from './relicArt';
import { sacredSheet } from './sacredGround';
import { cardRecipe } from './sheets';
import { sideLightSheet } from './SideLight';
import { treeLightSheet } from './spiritTree';
import { terrainSheet } from './Terrain';
import { treeMenuSheets } from './TreeMenu';
import { budLightSheet, FRUIT_FOLDERS } from './treeBuds';
import { treeSheets } from './treePicture';
import { BUDS, budFolder } from './treePlan';
import { portraitSheets, unitSheets } from './unitArt';
import { LIFE_FOLDERS } from './VillageLife';
import { villageSheet } from './villageSheet';

/** Everything in the chosen style that the build paints ahead. What is missing here is drawn while the game runs. */
export interface EverySheet {
  /** Small, and always on screen or on a card. All their pictures are in the page for the start. */
  whole: readonly Recipe[];
  /** Only their first picture is in that page. */
  still: readonly Recipe[];
  /** A file each, which is loaded once somebody needs it. */
  files: readonly Recipe[];
}

export function everySheet(): EverySheet {
  const units = unitSheets();
  const land = landSheets();
  const tree = treeSheets();
  const huts = hutSheets();
  const villagers: Folder[] = [
    ...BUDS.map(budFolder),
    ...FRUIT_FOLDERS,
    ...LIFE_FOLDERS,
    ...CIRCLE_FOLDERS,
  ];
  const still: MovingRecipe[] = [
    ...units.start,
    ...land.start,
    ...land.later.filter(({ key }) => !/[23]$/.test(key)),
    ...tree.start,
    ...ELEMENTS.map(gathererSheet),
    ...villagers.map(villageSheet),
    ...[altarSheet()].filter((sheet) => sheet !== null),
  ];
  return {
    whole: unique([
      ...symbolSheets(),
      ...markSheets(),
      ...[...units.cards, ...huts].map(cardRecipe),
      ...portraitSheets(),
      powerSymbolSheet(),
      seedSheet(GATHERER_SCALE),
      budLightSheet,
      sideLightSheet,
      ...treeMenuSheets(),
    ]),
    still: unique(still),
    files: unique([
      ...still,
      ...units.later,
      ...land.later,
      ...tree.later,
      ...huts,
      ...ELEMENTS.map((element) => villageSheet(`${element}-basket`)),
      ...ELEMENTS.map(sacredSheet),
      ...clashSheets(),
      ...relicSheets(),
      ...[eagleSheet()].filter((sheet) => sheet !== null),
      treeLightSheet,
      effectSheet,
      giftEffectSheet(),
      terrainSheet(),
    ]),
  };
}

const unique = (recipes: readonly Recipe[]): Recipe[] => [
  ...new Map(recipes.map((recipe) => [recipe.key, recipe])).values(),
];

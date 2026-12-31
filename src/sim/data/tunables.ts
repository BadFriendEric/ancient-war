import { ELEMENTS } from './elements';
import { UNIT_TYPES } from './units';

/** One number in the rules that testing mode can change. */
export interface Tunable {
  /** Where the number is in `Rules`, such as `units.melee.health`. */
  path: string;
  label: string;
  group: string;
  min: number;
  max: number;
  /** Every value is `min` plus a whole number of steps. */
  step: number;
  /** Ticks are also shown in seconds. */
  unit?: 'ticks';
  /** Only read when a match starts, so a change waits for the next one. */
  needsRestart?: true;
}

type Entry = Omit<Tunable, 'path' | 'group'>;

function group(name: string, prefix: string, entries: Record<string, Entry>): Tunable[] {
  return Object.entries(entries).map(([key, entry]) => ({
    ...entry,
    path: prefix + key,
    group: name,
  }));
}

/** The same entry for each element. */
function perElement(key: string, label: string, entry: Omit<Entry, 'label'>) {
  return Object.fromEntries(
    ELEMENTS.map((element) => [`${key}.${element}`, { ...entry, label: `${label}: ${element}` }]),
  );
}

// The limits must be safe in every combination, because values are only checked one at a time.
// The shortest range must stay over twice the top speed, including the marching upgrade, or
// enemies could pass each other.
const RANGE = { min: 2_000, max: 40_000, step: 500 };
const SPEED = { min: 20, max: 800, step: 10 };
const MAX_MARCHING = 20;
const COST = { min: 0, max: 600, step: 5 };
const PERCENT = { min: 0, max: 300, step: 5 };

const UNIT_NAMES = {
  melee: 'Melee',
  ranged: 'Ranged',
  armored: 'Armored',
  antiArmor: 'Anti-armor',
};

/**
 * Every value that testing mode can change. A new number in the rules needs one entry here, and a
 * test fails without it.
 */
export const TUNABLES: readonly Tunable[] = [
  ...UNIT_TYPES.flatMap((type) =>
    group(UNIT_NAMES[type], `units.${type}.`, {
      health: { label: 'Health', min: 5, max: 1_000, step: 5 },
      attack: { label: 'Damage', min: 1, max: 100, step: 1 },
      attackInterval: { label: 'Time between attacks', min: 2, max: 100, step: 1, unit: 'ticks' },
      range: { label: 'Range', ...RANGE },
      speed: { label: 'Speed', ...SPEED },
      spawnInterval: { label: 'Time per unit', min: 20, max: 1_200, step: 5, unit: 'ticks' },
      ...perElement('buildingCost', 'Cost', COST),
    }),
  ),
  ...group('Combat', '', {
    counterPercent: { label: 'Damage when countering (%)', min: 100, max: 500, step: 5 },
    damageVariancePercent: { label: 'Luck, up or down (%)', min: 0, max: 50, step: 1 },
  }),
  ...group('Gathering', '', {
    gatherInterval: { label: 'Time to gather 1', min: 5, max: 100, step: 1, unit: 'ticks' },
    gathererWalkTicks: { label: 'Walk to another site', min: 0, max: 400, step: 5, unit: 'ticks' },
    gathererPrice: { label: 'First new gatherer', min: 0, max: 300, step: 5 },
    gathererPriceIncrease: { label: 'Added per gatherer', min: 0, max: 200, step: 5 },
    refundPercent: { label: 'Refund when selling (%)', min: 0, max: 100, step: 5 },
  }),
  ...group('Experience', 'gatherers.', {
    most: { label: 'Most gatherers', min: 1, max: 12, step: 1 },
    experienceInterval: {
      label: 'Time to gain 1 experience',
      min: 1,
      max: 100,
      step: 1,
      unit: 'ticks',
    },
    skilledAt: { label: 'Experience to be faster', min: 5, max: 600, step: 5 },
    skilledPercent: { label: 'Then faster by (%)', min: 0, max: 100, step: 5 },
    learnedAt: { label: 'Experience to be ready', min: 5, max: 600, step: 5 },
    learnedPercent: { label: 'Then faster by (%)', min: 0, max: 100, step: 5 },
  }),
  ...group('Evolving', 'evolving.', {
    lodgeTicks: { label: 'Time in the lodge', min: 0, max: 1_200, step: 20, unit: 'ticks' },
    'percent.gathering': { label: 'Fire: gathers more (%)', ...PERCENT },
    'percent.damage': { label: 'Fire: unit damage (%)', ...PERCENT },
    'percent.learning': { label: 'Water: others learn faster (%)', ...PERCENT },
    'percent.healing': { label: 'Water: healing a second (%)', min: 0, max: 20, step: 1 },
    'percent.building': { label: 'Earth: cheaper buildings (%)', min: 0, max: 90, step: 5 },
    'percent.health': { label: 'Earth: unit health (%)', ...PERCENT },
    'percent.walking': { label: 'Air: less time to walk (%)', min: 0, max: 100, step: 5 },
    'percent.marching': { label: 'Air: unit speed (%)', min: 0, max: MAX_MARCHING, step: 5 },
  }),
  ...group('Favor', 'favor.', {
    trickleInterval: { label: 'Time per free Favor', min: 10, max: 400, step: 5, unit: 'ticks' },
    shrineInterval: { label: 'Shrine: time per Favor', min: 10, max: 400, step: 5, unit: 'ticks' },
    ...perElement('shrineCost', 'Shrine cost', COST),
  }),
  ...group('Champion', 'champion.', {
    'stats.health': { label: 'Health', min: 50, max: 3_000, step: 10 },
    'stats.attack': { label: 'Damage', min: 1, max: 200, step: 1 },
    'stats.attackInterval': {
      label: 'Time between attacks',
      min: 2,
      max: 100,
      step: 1,
      unit: 'ticks',
    },
    'stats.range': { label: 'Range', ...RANGE },
    'stats.speed': { label: 'Speed', ...SPEED },
    returnTicks: { label: 'Time to return', min: 20, max: 2_400, step: 20, unit: 'ticks' },
    'upgradeCosts.0': { label: 'Level 1 cost', min: 0, max: 200, step: 5 },
    'upgradeCosts.1': { label: 'Level 2 cost', min: 0, max: 200, step: 5 },
    'upgradeCosts.2': { label: 'Level 3 cost', min: 0, max: 200, step: 5 },
    fighterHealthPercent: { label: 'Fighter: health per level (%)', ...PERCENT },
    fighterAttackPercent: { label: 'Fighter: damage per level (%)', ...PERCENT },
    commanderDamagePercent: { label: 'Commander: damage per level (%)', ...PERCENT },
    commanderToughnessPercent: { label: 'Commander: toughness per level (%)', ...PERCENT },
    commanderRange: { label: 'Commander: reach', min: 1_000, max: 50_000, step: 500 },
  }),
  ...group('Abilities', 'abilities.', {
    cooldownTicks: { label: 'Cooldown', min: 20, max: 2_400, step: 20, unit: 'ticks' },
    range: { label: 'Reach', min: 1_000, max: 50_000, step: 500 },
    heavyStrikePercent: { label: "Heavy Strike: % of champion's damage", ...PERCENT, max: 1_000 },
    rallyPercent: { label: 'Rally: healing (%)', min: 0, max: 100, step: 5 },
    rallyPercentPerCommanderLevel: {
      label: 'Rally: more per Commander level (%)',
      min: 0,
      max: 100,
      step: 5,
    },
    ...perElement('warChest', 'War Chest', { min: 0, max: 100, step: 1 }),
    choiceTicks: { label: 'Time to choose', min: 20, max: 600, step: 5, unit: 'ticks' },
    revealTicks: { label: 'Time to show choices', min: 5, max: 100, step: 5, unit: 'ticks' },
    'milestones.0': {
      label: 'First choice',
      min: 20,
      max: 1_200,
      step: 20,
      unit: 'ticks',
      needsRestart: true,
    },
    'milestones.1': {
      label: 'Second choice',
      min: 1_220,
      max: 6_000,
      step: 20,
      unit: 'ticks',
      needsRestart: true,
    },
  }),
  ...group('Match', '', {
    matchTicks: { label: 'Length', min: 600, max: 36_000, step: 100, unit: 'ticks' },
    baseHealth: { label: 'Base health', min: 100, max: 50_000, step: 100, needsRestart: true },
    ...perElement('startingResources', 'Start with', {
      min: 0,
      max: 1_000,
      step: 5,
      needsRestart: true,
    }),
    ...perElement('startingGatherers', 'First gatherers', {
      min: 0,
      max: 3,
      step: 1,
      needsRestart: true,
    }),
  }),
];

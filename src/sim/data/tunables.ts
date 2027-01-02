import { ELEMENTS } from './elements';
import { SUMMON_TYPES, UNIT_TYPES } from './units';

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
// The shortest range must stay over twice the top speed, or enemies could pass each other. Tailwind
// is limited by `TOP_SPEED`.
const RANGE = { min: 2_000, max: 40_000, step: 500 };
const SPEED = { min: 20, max: 800, step: 10 };
const TARGETS = { label: 'Enemies hit at once', min: 1, max: 10, step: 1 };
/** No unit may attack faster than its animation on screen, which takes 18 ticks. */
const ATTACK_INTERVAL = {
  label: 'Time between attacks',
  min: 18,
  max: 100,
  step: 1,
  unit: 'ticks',
} as const;
/** For the gaps between lines. Any of them are safe: whoever waits too long only stands still. */
const DISTANCE = { min: 0, max: 40_000, step: 500 };
const COST = { min: 0, max: 600, step: 5 };
/** How far a defence reaches, and how much it does each second. */
const REACH = { label: 'Reach, both ways', min: 1_000, max: 50_000, step: 1_000 };
const SHARE = { min: 0, max: 100, step: 1 };
const GIANT = { label: 'How much of it champions and beasts take (%)', min: 0, max: 100, step: 5 };
/** Nobody ever stops completely. */
const SLOW = { min: 0, max: 90, step: 5 };
const HUT_INTERVAL = {
  label: 'Time between two times',
  min: 20,
  max: 6_000,
  step: 20,
  unit: 'ticks',
} as const;
/** With which Ascension something opens. There are three. */
const CHAPTER = { label: 'Opens with Ascension (0: at once)', min: 0, max: 3, step: 1 };
const PERCENT = { min: 0, max: 300, step: 5 };
/** At least 10, so that a beast always has some health. */
const BEAST = { min: 10, max: 1_000, step: 10 };
/** Their limits must not overlap, so that they always come in order. */
const ASCENSION_TIME = { step: 20, unit: 'ticks', needsRestart: true } as const;

/** How a transformed champion differs from the usual one. */
const FORM = {
  healthPercent: { label: 'Health (% of the usual champion)', min: 10, max: 400, step: 5 },
  attackPercent: { label: 'Damage (% of the usual champion)', min: 10, max: 400, step: 5 },
  range: { label: 'Range', ...RANGE },
  speed: { label: 'Speed', ...SPEED },
};

const UNIT_NAMES = {
  melee: 'Ember Dancer',
  ranged: 'Wind Slinger',
  armored: 'Stone Bearer',
  antiArmor: 'Tide Spear',
  stormcaller: 'Stormcaller',
  ashHound: 'Ash Hounds',
  spiritHealer: 'Spirit Healer',
  hawkRider: 'Hawk Riders',
  ramBearer: 'Moss Ram',
};

const SUMMON_NAMES = {
  frostSpirit: 'Frost Spirit',
  sandWorm: 'Sand Worm',
  groveGiant: 'Grove Giant',
};

/**
 * Every value that testing mode can change. A new number in the rules needs one entry here, and a
 * test fails without it.
 */
export const TUNABLES: readonly Tunable[] = [
  ...UNIT_TYPES.flatMap((type) =>
    group(UNIT_NAMES[type], `units.${type}.`, {
      health: { label: 'Health', min: 5, max: 3_000, step: 5 },
      attack: { label: type === 'spiritHealer' ? 'Healing' : 'Damage', min: 1, max: 300, step: 1 },
      attackInterval: ATTACK_INTERVAL,
      range: { label: 'Range', ...RANGE },
      speed: { label: 'Speed', ...SPEED },
      targets: TARGETS,
      spawnInterval: { label: 'Time per unit', min: 20, max: 1_200, step: 5, unit: 'ticks' },
      pack: { label: 'Units at once', min: 1, max: 6, step: 1 },
      chapter: CHAPTER,
    }),
  ),
  ...(['stormcaller', 'spiritHealer', 'hawkRider', 'ramBearer'] as const).flatMap((type) =>
    group(UNIT_NAMES[type], `units.${type}.`, perElement('specialCost', 'Cost', COST)),
  ),
  ...group(UNIT_NAMES.hawkRider, 'units.hawkRider.', {
    'swoop.reach': { label: 'Takes off this far from their back line', ...DISTANCE },
    'swoop.ticks': { label: 'Time in the air', min: 1, max: 100, step: 1, unit: 'ticks' },
  }),
  ...group('Lines', 'lines.', {
    follow: { label: 'Wait for a front line this far ahead', ...DISTANCE },
    middle: { label: 'The middle stays behind it by', ...DISTANCE },
    back: { label: 'The back stays behind it by', ...DISTANCE },
  }),
  ...group('Levels', 'levels.', {
    strengthPercent: { label: 'Strength of each level (%)', min: 100, max: 300, step: 5 },
    'costPercents.0': { label: 'Level 2: % of the price', ...PERCENT },
    'costPercents.1': { label: 'Level 3: % of the price, twice', ...PERCENT },
  }),
  ...group('Tricks', 'tricks.', {
    nearby: { label: 'How far "nearby" is', min: 500, max: 50_000, step: 500 },
    ...Object.fromEntries(
      [1, 2, 3, 4, 5].map((count, i) => [
        `emberDamage.${i}`,
        { label: `Embers: damage a second of ${count}`, min: 0, max: 200, step: 1 },
      ]),
    ),
    emberTicks: { label: 'Embers: go out after', min: 20, max: 200, step: 20, unit: 'ticks' },
    emberHeatPercent: { label: 'Embers: heat at level 3 (%)', min: 100, max: 300, step: 5 },
    lastBlazePercent: { label: 'Last Blaze: % of its damage', ...PERCENT, max: 1_000 },
    wellspringPercent: { label: 'Wellspring: healing a second (%)', min: 0, max: 20, step: 1 },
    wellspringGiantPercent: { ...GIANT, label: 'Wellspring: how much of it beasts get (%)' },
    gustTicks: { label: 'Gust: lasts', min: 0, max: 400, step: 5, unit: 'ticks' },
    gustPercent: { label: 'Gust: speed of attacks (%)', min: 100, max: 500, step: 5 },
    gustRestTicks: {
      label: 'Gust: again after this long without a fight',
      min: 0,
      max: 400,
      step: 5,
      unit: 'ticks',
    },
    passedTicks: {
      label: 'Spirit Healer: passes its gift on for',
      min: 0,
      max: 400,
      step: 5,
      unit: 'ticks',
    },
    whirlwindEvery: { label: 'Whirlwind: every so many throws', min: 1, max: 20, step: 1 },
    whirlwindPush: { label: 'Whirlwind: push back', min: 0, max: 20_000, step: 500 },
    rootedPercent: { label: 'Rooted: less damage per step (%)', min: 0, max: 20, step: 1 },
    rootedTicks: { label: 'Rooted: time for a step', min: 5, max: 200, step: 5, unit: 'ticks' },
    rootedSteps: { label: 'Rooted: most steps', min: 1, max: 20, step: 1 },
    livingWallPercent: { label: 'Living Wall: less damage (%)', min: 0, max: 100, step: 5 },
    riptideTargets: { ...TARGETS, label: 'Riptide: enemies hit' },
  }),
  ...group('Combat', '', {
    counterPercent: { label: 'Damage when countering (%)', min: 100, max: 500, step: 5 },
    damageVariancePercent: { label: 'Luck, up or down (%)', min: 0, max: 50, step: 1 },
  }),
  ...group('Lodges', '', {
    lodgePrice: { label: 'Price of level 1', ...COST },
    firstUnitPercent: { label: 'First unit after % of its time', min: 0, max: 100, step: 1 },
    refundPercent: { label: 'Refund when selling (%)', min: 0, max: 100, step: 5 },
    fortifyPercent: { label: 'With a helper, faster by (%)', ...PERCENT },
  }),
  ...group('Watchfire', 'huts.watchfire.', {
    price: { label: 'Price', ...COST },
    chapter: CHAPTER,
    reach: REACH,
    percent: { label: 'Damage each second (% of health)', ...SHARE },
    giantPercent: GIANT,
    healPercent: { label: 'With Water: healing each second (%)', ...SHARE },
    slowPercent: { label: 'With Earth: walk slower by (%)', ...SLOW },
    gustInterval: { ...HUT_INTERVAL, label: 'With Air: time between gusts' },
    gustPush: { label: 'With Air: a gust pushes back', min: 0, max: 20_000, step: 500 },
  }),
  ...group('Healing Pool', 'huts.healingPool.', {
    price: { label: 'Price', ...COST },
    chapter: CHAPTER,
    reach: REACH,
    percent: { label: 'Healing each second (% of health)', ...SHARE },
  }),
  ...group('War Drums', 'huts.warDrums.', {
    price: { label: 'Price', ...COST },
    chapter: CHAPTER,
    interval: HUT_INTERVAL,
    units: { label: 'Extra units from each neighbour', min: 0, max: 5, step: 1 },
  }),
  ...group('Thunderhead', 'huts.thunderhead.', {
    price: { label: 'Price', ...COST },
    chapter: CHAPTER,
    interval: { ...HUT_INTERVAL, label: 'A storm breaks loose by itself after' },
    sandboxTicks: { ...HUT_INTERVAL, label: 'The same in the sandbox' },
    readyPercent: { label: 'Can be released: from % grown', min: 10, max: 100, step: 5 },
    crossTicks: { ...HUT_INTERVAL, label: 'Time to cross the valley', max: 400, step: 5 },
    percent: { label: 'Lightning (% of health)', ...SHARE },
    giantPercent: GIANT,
    embers: { label: 'With Fire: embers on each enemy', min: 1, max: 5, step: 1 },
    healPercent: { label: 'With Water: healing (% of health)', ...SHARE },
    slowPercent: { label: 'With Earth: walk slower by (%)', ...SLOW },
    slowTicks: { ...HUT_INTERVAL, label: 'With Earth: for so long' },
  }),
  ...group('Beast Nest', 'huts.beastNest.', {
    price: { label: 'Price', ...COST },
    chapter: CHAPTER,
    interval: { ...HUT_INTERVAL, label: 'An egg hatches by itself after' },
    sandboxTicks: { ...HUT_INTERVAL, label: 'The same in the sandbox' },
    // These two must not overlap.
    'grownPercents.0': { label: 'Beast: from % grown', min: 10, max: 60, step: 5 },
    'grownPercents.1': { label: 'Great Beast: from % grown', min: 65, max: 90, step: 5 },
    ...Object.fromEntries(
      ['Beast', 'Great Beast', 'Ancient One'].flatMap((name, i) => [
        [`healthPercents.${i}`, { ...BEAST, label: `${name}: % of champion's health` }],
        [`attackPercents.${i}`, { ...BEAST, label: `${name}: % of champion's damage` }],
      ]),
    ),
    biteReach: { label: 'How far it bites', ...RANGE },
    roarPush: { label: 'Roar: push back', min: 0, max: 50_000, step: 500 },
    breathInterval: { ...HUT_INTERVAL, label: 'Ancient One: time between fire' },
    breathReach: { ...REACH, label: 'Ancient One: reach of its fire' },
    breathPercent: { label: 'Ancient One: fire (% of health)', ...SHARE },
    giantPercent: GIANT,
  }),
  ...group('Sleeping Giant', 'huts.sleepingGiant.', {
    price: { label: 'Price', ...COST },
    chapter: CHAPTER,
    interval: { ...HUT_INTERVAL, label: 'From one waking to the next' },
    reach: REACH,
    wakesFor: { label: 'Wakes for this many enemies', min: 1, max: 20, step: 1 },
    firstBlowTicks: { ...HUT_INTERVAL, label: 'First blow after', max: 200, step: 5 },
    blowInterval: { ...HUT_INTERVAL, label: 'Time between blows', max: 400, step: 5 },
    blows: { label: 'Blows', min: 1, max: 10, step: 1 },
    percent: { label: 'Damage of a blow (% of health)', ...SHARE },
    push: { label: 'A blow pushes back', min: 0, max: 20_000, step: 500 },
    giantPercent: GIANT,
    embers: { label: 'With Fire: embers on each enemy', min: 1, max: 5, step: 1 },
    healPercent: { label: 'With Water: healing of a blow (%)', ...SHARE },
    airPushPercent: { label: 'With Air: pushes back (% of usual)', ...PERCENT, min: 100 },
  }),
  ...group('Mirror Pool', 'huts.mirrorPool.', {
    price: { label: 'Price', ...COST },
    chapter: CHAPTER,
    interval: HUT_INTERVAL,
    reach: REACH,
    gap: { label: 'In front of enemies who passed', min: 1_000, max: 20_000, step: 1_000 },
  }),
  ...group('Sky Sling', 'huts.skySling.', {
    price: { label: 'Price', ...COST },
    chapter: CHAPTER,
    flightTicks: { label: 'Time in the air', min: 1, max: 40, step: 1, unit: 'ticks' },
    landReach: { ...REACH, label: 'Landing: reach, both ways' },
    landPercent: { label: 'Landing: % of own damage', ...PERCENT, max: 1_000 },
    lentTicks: { label: 'Infused: gift lasts', min: 0, max: 1_200, step: 20, unit: 'ticks' },
  }),
  ...group('Gathering', '', {
    freeIncomePercent: { label: 'Without a gatherer (% of one)', ...PERCENT },
    gatherInterval: { label: 'Time to gather 1', min: 5, max: 100, step: 1, unit: 'ticks' },
    gathererWalkTicks: { label: 'Walk to another site', min: 0, max: 400, step: 5, unit: 'ticks' },
    gathererPrice: { label: 'First new gatherer: of each element', min: 0, max: 300, step: 5 },
    gathererPriceIncrease: {
      label: 'Added per gatherer: of each element',
      min: 0,
      max: 200,
      step: 5,
    },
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
    learnedAt: { label: 'Experience for a seed', min: 5, max: 600, step: 5 },
    learnedPercent: { label: 'Then faster by (%)', min: 0, max: 100, step: 5 },
    sandboxRingTicks: {
      label: 'Time for a seed in the sandbox',
      min: 20,
      max: 1_200,
      step: 20,
      unit: 'ticks',
    },
  }),
  ...group('Spirit Tree', 'tree.', {
    growTicks: { label: 'Grows after each seed for', min: 0, max: 2_400, step: 20, unit: 'ticks' },
    frenzyPercent: { label: 'Frenzy: damage per unit nearby (%)', min: 0, max: 50, step: 1 },
    frenzyMostPercent: { label: 'Frenzy: at most (%)', ...PERCENT },
    spoilsAmount: { label: 'Spoils: Fire per fallen enemy', min: 0, max: 50, step: 1 },
    calmBloodPercent: { label: 'Calm Blood: healing a second (%)', min: 0, max: 100, step: 1 },
    flowingWisdomPercent: { label: 'Flowing Wisdom: learn faster (%)', ...PERCENT },
    thickHidesPercent: { label: 'Thick Hides: health (%)', ...PERCENT },
    longArmsPercent: { label: 'Long Arms: reach (%)', ...PERCENT },
    tailwindPercent: { label: 'Tailwind: speed (%)', ...PERCENT },
    // Never more than half of a ring, or nobody could reach it with both.
    stormPercent: { label: 'Storm seed: Fire and Air, each (%)', min: 5, max: 50, step: 5 },
    bloodlustTicks: {
      label: 'Bloodlust: time per enemy',
      min: 0,
      max: 200,
      step: 5,
      unit: 'ticks',
    },
    mountainEvery: { label: 'Walking Mountain: every so many', min: 1, max: 20, step: 1 },
    mountainHealth: { label: 'Walking Mountain: times the health', min: 1, max: 10, step: 1 },
    returnEvery: { label: 'Return of the Tide: every so many', min: 1, max: 20, step: 1 },
    returnPercent: { label: 'Return of the Tide: health (%)', min: 5, max: 100, step: 5 },
    thunderEvery: { label: 'Thunder: every so many hits', min: 1, max: 50, step: 1 },
    thunderTargets: { ...TARGETS, label: 'Thunder: enemies struck' },
    echoSpots: { label: 'Echo: more spots', min: 0, max: 5, step: 1 },
    echoCooldownTicks: {
      label: 'Echo: Commands ready again after',
      min: 0,
      max: 3_600,
      step: 20,
      unit: 'ticks',
    },
    fruitTicks: { label: 'Fruit ripens for', min: 20, max: 2_400, step: 20, unit: 'ticks' },
    fruitWaitTicks: { label: 'Used by itself after', min: 0, max: 2_400, step: 20, unit: 'ticks' },
    sandboxFruitTicks: {
      label: 'Fruit ripens in the sandbox for',
      min: 20,
      max: 2_400,
      step: 20,
      unit: 'ticks',
    },
    fruitNear: { label: 'Fruit: an enemy must be this near', ...DISTANCE },
    drumsTicks: { label: 'Burning Drums: last', min: 20, max: 1_200, step: 20, unit: 'ticks' },
    drumsPace: { label: 'Burning Drums: times as fast', min: 1, max: 10, step: 1 },
    highTideTicks: { label: 'High Tide: lasts', min: 20, max: 1_200, step: 20, unit: 'ticks' },
    wallTicks: { label: 'Wall: stands for', min: 20, max: 1_200, step: 20, unit: 'ticks' },
    wallAhead: { label: 'Wall: in front of your army', ...DISTANCE },
    wallThrow: { label: 'Wall: throws back', ...DISTANCE },
    wallHitPercent: {
      label: 'Wall: % of health lost by those thrown back',
      min: 0,
      max: 100,
      step: 5,
    },
  }),
  ...group('Champion', 'champion.', {
    'stats.health': { label: 'Health', min: 50, max: 3_000, step: 10 },
    'stats.attack': { label: 'Damage', min: 1, max: 200, step: 1 },
    'stats.attackInterval': ATTACK_INTERVAL,
    'stats.range': { label: 'Range', ...RANGE },
    'stats.speed': { label: 'Speed', ...SPEED },
    'stats.targets': TARGETS,
    returnTicks: { label: 'Time to return', min: 20, max: 2_400, step: 20, unit: 'ticks' },
    growthHealthPercent: { label: 'Health per Ascension (%)', ...PERCENT },
    growthAttackPercent: { label: 'Damage per Ascension (%)', ...PERCENT },
  }),
  ...group('Champion forms', 'forms.', {
    opensAt: { label: 'Relics open at', min: 0, max: 12_000, step: 20, unit: 'ticks' },
    relicPrice: { label: 'Price of a relic', ...COST },
    formPrice: { label: 'Price of a transformation', ...COST },
    transformTicks: { label: 'It takes', min: 20, max: 100, step: 1, unit: 'ticks' },
    firstPowerTicks: {
      label: 'Its power waits after that',
      min: 0,
      max: 1_200,
      step: 4,
      unit: 'ticks',
    },
  }),
  ...group('Tide Shaman', 'forms.tideShaman.', {
    ...FORM,
    staffReach: { label: 'Staff: heals friends this near', ...DISTANCE },
    staffPercent: { label: 'Staff: heals this share of a hit (%)', ...PERCENT },
    waveTicks: { label: 'A wave every', min: 20, max: 1_200, step: 20, unit: 'ticks' },
    waveReach: { label: 'Wave: reach ahead', ...DISTANCE, max: 100_000 },
    wavePush: { label: 'Wave: carries everyone by', ...DISTANCE },
  }),
  ...group('Magma Golem', 'forms.magmaGolem.', {
    ...FORM,
    groundTicks: { label: 'Ground burns for', min: 20, max: 1_200, step: 20, unit: 'ticks' },
    groundReach: { ...REACH, label: 'Burning ground: reach, both ways' },
    pieces: { label: 'Breaks into', min: 0, max: 6, step: 1 },
    piecePercent: { label: 'Small golems: health and damage (%)', min: 5, max: 100, step: 5 },
  }),
  ...group('Mammoth Rider', 'forms.mammothRider.', {
    ...FORM,
    lanceTargets: { label: 'Lance: strikes so many at once', min: 1, max: 10, step: 1 },
    chargeTicks: { label: 'A charge every', min: 20, max: 1_200, step: 20, unit: 'ticks' },
    chargeReach: { label: 'Charge: reach', ...DISTANCE },
    chargePercent: { label: 'Charge: % of its damage', min: 0, max: 1_000, step: 10 },
    riders: { label: 'Charge: friends who ride along', min: 0, max: 20, step: 1 },
    riderReach: { label: 'Charge: takes friends this near', ...DISTANCE },
  }),
  ...group('Thunderbird', 'forms.thunderbird.', {
    ...FORM,
    spearRange: { label: 'Spears: range', ...RANGE },
    diveTicks: { label: 'A dive every', min: 20, max: 1_200, step: 20, unit: 'ticks' },
    diveReach: { label: 'Dive: reach ahead', ...DISTANCE, max: 100_000 },
    diveWidth: { label: 'Dive: strikes this wide, both ways', ...DISTANCE },
    divePercent: { label: 'Dive: % of its damage', min: 0, max: 1_000, step: 10 },
  }),
  ...group('Devotions', 'devotions.', {
    twinEvery: { label: 'Twin Birth: two every so many times', min: 1, max: 10, step: 1 },
    unbowedHealthPercent: { label: 'Unbowed: more health (%)', ...PERCENT },
  }),
  ...group('Commands', 'orders.', {
    spots: { label: 'Spots', min: 1, max: 10, step: 1 },
    placeTicks: { label: 'Time to place them', min: 20, max: 600, step: 20, unit: 'ticks' },
    cooldownTicks: { label: 'Then ready again after', min: 0, max: 3_600, step: 20, unit: 'ticks' },
    landTicks: { label: 'From tap to landing', min: 0, max: 40, step: 1, unit: 'ticks' },
    spacingTicks: { label: 'Between two landings', min: 0, max: 40, step: 1, unit: 'ticks' },
    reach: { label: 'Reach of a spot, both ways', min: 1_000, max: 50_000, step: 500 },
    eruptionPercent: { label: "Eruption: % of champion's damage", ...PERCENT, max: 1_000 },
    springPercent: { label: 'Sacred Springs: healing a second (%)', min: 0, max: 100, step: 1 },
    springTicks: {
      label: 'Sacred Springs: flow for',
      min: 20,
      max: 1_200,
      step: 20,
      unit: 'ticks',
    },
    stampedePercent: { label: "Stampede: % of champion's damage", ...PERCENT, max: 1_000 },
    stampedePush: { label: 'Stampede: push back', min: 0, max: 50_000, step: 500 },
    lightningPercent: { label: "Sky's Wrath: % of champion's damage", ...PERCENT, max: 1_000 },
    lightningTargets: { label: "Sky's Wrath: enemies hit by a spot", min: 1, max: 10, step: 1 },
  }),
  ...group('Wild cards', 'wildCards.', {
    earlyWisdomPercent: { label: 'Early Wisdom: learn faster (%)', ...PERCENT },
    sixthSoulGatherers: { label: 'Sixth Soul: more gatherers', min: 0, max: 3, step: 1 },
    reforges: { label: 'Reforge: lodges to change', min: 0, max: 10, step: 1 },
  }),
  ...group('Ritual circle', 'ritual.', {
    chapter: CHAPTER,
    stoneTicks: { label: 'A stone wakes after', min: 20, max: 1_200, step: 20, unit: 'ticks' },
    ...Object.fromEntries(
      ['1 dancer', '2 dancers', '3 dancers'].map((many, i) => [
        `danceTicks.${i}`,
        { label: `Dance with ${many}`, min: 20, max: 1_200, step: 20, unit: 'ticks' } as const,
      ]),
    ),
    glowTicks: { label: 'Glows before it arrives', min: 0, max: 600, step: 20, unit: 'ticks' },
    waitTicks: { label: 'Waits for an enemy', min: 0, max: 1_200, step: 20, unit: 'ticks' },
    behind: { label: 'Arrives behind the front line by', ...DISTANCE },
    giantPercent: { ...GIANT, label: 'How much cold and healing does to giants (%)' },
  }),
  ...SUMMON_TYPES.flatMap((type) =>
    group(SUMMON_NAMES[type], `ritual.summons.${type}.`, {
      price: { label: 'Price of each element', ...COST },
      stones: { label: 'Stones', min: 0, max: 6, step: 1 },
      health: { label: 'Health', min: 100, max: 20_000, step: 100 },
      attack: { label: 'Damage', min: 0, max: 1_000, step: 5 },
      attackInterval: ATTACK_INTERVAL,
      range: { label: 'Range', ...RANGE },
      // Some never walk.
      speed: { label: 'Speed', ...SPEED, min: 0 },
      targets: TARGETS,
    }),
  ),
  ...group(SUMMON_NAMES.frostSpirit, 'ritual.', {
    frostReach: { label: 'Freezes this far behind their foremost unit', ...DISTANCE },
    frostTicks: { label: 'Freezes for', min: 20, max: 400, step: 20, unit: 'ticks' },
  }),
  ...group(SUMMON_NAMES.sandWorm, 'ritual.', {
    burstReach: { ...REACH, label: 'Bursts out: reach, both ways' },
    burstDamage: { label: 'Bursts out: damage', min: 0, max: 1_000, step: 5 },
    burstPush: { label: 'Bursts out: throws back by', ...DISTANCE },
    wormTicks: { label: 'Stays for', min: 20, max: 1_200, step: 20, unit: 'ticks' },
  }),
  ...group(SUMMON_NAMES.groveGiant, 'ritual.', {
    groveReach: { ...REACH, label: 'Heals: reach, both ways' },
    grovePercent: { label: 'Heals: % of full health a second', min: 0, max: 20, step: 1 },
  }),
  ...group('Ascensions', 'ascensions.', {
    clashTicks: { label: 'Time to clash', min: 0, max: 200, step: 5, unit: 'ticks' },
    choiceTicks: { label: 'Time to choose', min: 20, max: 600, step: 5, unit: 'ticks' },
    revealTicks: { label: 'Time to show choices', min: 5, max: 100, step: 5, unit: 'ticks' },
    formOrder: {
      label: 'Order of the Devotions (0 is random)',
      min: 0,
      max: 6,
      step: 1,
      needsRestart: true,
    },
    'times.0': { label: 'First', min: 20, max: 1_200, ...ASCENSION_TIME },
    'times.1': { label: 'Second', min: 1_220, max: 6_000, ...ASCENSION_TIME },
    'times.2': { label: 'Third', min: 6_020, max: 12_000, ...ASCENSION_TIME },
  }),
  ...group('Match', '', {
    sandbox: { label: 'Sandbox (1 is on)', min: 0, max: 1, step: 1 },
    matchTicks: { label: 'Length', min: 600, max: 36_000, step: 100, unit: 'ticks' },
    countdownTicks: {
      label: 'Countdown before the start',
      min: 0,
      max: 400,
      step: 10,
      unit: 'ticks',
      needsRestart: true,
    },
    baseHealth: { label: 'Base health', min: 100, max: 50_000, step: 100, needsRestart: true },
    startingAmount: {
      label: 'Start with this much of each',
      min: 0,
      max: 1_000,
      step: 5,
      needsRestart: true,
    },
    startingGatherers: { label: 'First gatherers', min: 0, max: 3, step: 1, needsRestart: true },
  }),
];

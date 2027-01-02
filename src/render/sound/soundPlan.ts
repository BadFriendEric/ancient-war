import {
  BUDS,
  type ChampionForm,
  type DeepReadonly,
  type ElementType,
  type FruitId,
  isGiant,
  isLodge,
  LANE_LENGTH,
  type OrderName,
  type PlayerId,
  type PlayerView,
  type Rules,
  seedOf,
  type SummonType,
  TICK_MS,
} from '../../sim';
import { type BudMemory, type BudMoment, budMoments, rememberBuds } from '../budMoments';
import { blowsOf } from '../effects/blows';
import { FALLEN, harmOf } from '../effects/castleHarm';
import { Cheers } from '../effects/cheer';
import { battleMoments, type Moment, type Snapshot, snapshot } from '../effects/moments';
import {
  type GreatMemory,
  type GreatMoment,
  greatMoments,
  rememberGreat,
} from '../greatBudMoments';
import { PLOTS } from '../map';
import { mendsIn, type Patients, patientsIn } from '../mends';
import { lodgePlan } from '../formPlan';
import { offering } from '../offering';
import { type Payoff, type PayoffMemory, payoffs, rememberPayoffs } from '../payoffs';
import { giftCues } from './giftCues';
import type { SoundName } from './sounds';

/** A sound to play now. Its size in `sounds.ts` says how loud it is compared with others. */
export interface Cue {
  sound: SoundName;
  /** What the enemy does is quieter. */
  theirs: boolean;
  /** From 0 at your castle to 1 at the enemy's. */
  at: number;
}

const ORDER_SOUNDS: Record<OrderName, SoundName> = {
  eruption: 'eruption',
  sacredSprings: 'sacredSprings',
  stampede: 'stampede',
  skysWrath: 'skysWrath',
};
const SUMMON_SOUNDS: Record<SummonType, SoundName> = {
  frostSpirit: 'frostSpiritComes',
  sandWorm: 'sandWormComes',
  groveGiant: 'groveGiantComes',
};
const FORM_SOUNDS: Record<ChampionForm, SoundName> = {
  tideShaman: 'tideShamanComes',
  magmaGolem: 'magmaGolemComes',
  mammothRider: 'mammothRiderComes',
  thunderbird: 'thunderbirdComes',
};
const PAYOFF_SOUNDS: Record<Exclude<Payoff['kind'], 'summon' | 'formed'>, SoundName> = {
  relic: 'relicTaken',
  transform: 'championTransforms',
  wave: 'greatWave',
  breaks: 'golemBreaks',
  charge: 'mammothCharges',
  dive: 'thunderbirdDives',
  hatch: 'beastHatches',
  breath: 'beastBreath',
  land: 'landing',
  wake: 'giantWakes',
  blow: 'giantBlow',
  storm: 'storm',
  strike: 'lightning',
};
const FRUIT_SOUNDS: Record<FruitId, SoundName> = {
  burningDrums: 'burningDrums',
  highTide: 'highTide',
  wallOfAncestors: 'wallRises',
};
const GREAT_SOUNDS = {
  strikes: 'lightning',
  rises: 'tideReturns',
  towers: 'landing',
  echoes: 'echoes',
} as const satisfies Partial<Record<GreatMoment['kind'], SoundName>>;
const TICKS = {
  fire: 'fireTick',
  water: 'waterTick',
  earth: 'earthTick',
  air: 'airTick',
} as const satisfies Record<ElementType, SoundName>;
const COUNTERS = {
  fire: 'fireCounter',
  water: 'waterCounter',
  earth: 'earthCounter',
  air: 'airCounter',
} as const satisfies Record<ElementType, SoundName>;

const INFUSED = {
  fire: 'infusedFire',
  water: 'infusedWater',
  earth: 'infusedEarth',
  air: 'infusedAir',
} as const satisfies Record<ElementType, SoundName>;

/** Where your village is heard. */
const VILLAGE = 0.3;

/** What has to be remembered of your village to notice what the next tick changes. */
interface Village {
  gatherers: ReadonlyMap<number, { place: string; planting: boolean; seed: boolean }>;
  buildings: readonly ({ type: string; level: number; infusion: ElementType | null } | null)[];
  /** The elements whose basket is full. */
  baskets: readonly ElementType[];
  allFull: boolean;
  /** At which step of a form something can be bought, or `null` if nothing can. */
  calls: number | null;
  awake: boolean;
}

interface Memory {
  sides: readonly [Snapshot, Snapshot];
  payoffs: PayoffMemory;
  patients: Patients;
  buds: BudMemory;
  great: GreatMemory;
  village: Village;
  countdown: number;
  phase: string | null;
  choice: string | null;
  harm: readonly [number, number];
  /** Whether you dance, and whose circle glows. */
  dances: boolean;
  glows: readonly [boolean, boolean];
}

function rememberVillage(view: PlayerView, rules: DeepReadonly<Rules>): Village {
  const { own } = view;
  const saved = offering(view, rules);
  const { awake, canBuy, step } = lodgePlan(view, rules);
  return {
    gatherers: new Map(
      own.gatherers.map((gatherer) => {
        const { id, at, fortifying, planting, dancing } = gatherer;
        // Who leaves the circle goes back by themselves, so nothing is heard.
        const usual = fortifying === null ? String(at) : `plot ${fortifying.slot}`;
        const place = dancing === null ? usual : 'circle';
        const seed = seedOf(gatherer, own, rules) !== null;
        return [id, { place, planting: planting !== null, seed }];
      }),
    ),
    buildings: own.buildings.map(
      (one) =>
        one && { type: one.type, level: isLodge(one) ? one.level : 1, infusion: one.infusion },
    ),
    baskets: saved?.baskets.filter(({ share }) => share >= 1).map(({ element }) => element) ?? [],
    allFull: saved?.full === true,
    calls: canBuy ? step : null,
    awake,
  };
}

function remember(view: PlayerView, rules: DeepReadonly<Rules>): Memory {
  return {
    sides: snapshot(view),
    payoffs: rememberPayoffs(view),
    patients: patientsIn(view),
    buds: rememberBuds(view),
    great: rememberGreat(view),
    village: rememberVillage(view, rules),
    countdown: view.countdown,
    phase: view.choice?.phase ?? null,
    choice: view.choice?.own?.kind ?? null,
    dances: view.own.ritual.rite !== null,
    glows: [view.own.ritual.rite?.comesIn != null, view.enemy.ritual.coming !== null],
    harm: [
      harmOf(view.own.baseHealth / rules.baseHealth),
      harmOf(view.enemy.baseHealth / rules.baseHealth),
    ],
  };
}

/** From 0 at your castle to 1 at the enemy's, for progress from the castle of a player. */
const across = (player: PlayerId, progress: number): number =>
  player === 0 ? progress / LANE_LENGTH : 1 - progress / LANE_LENGTH;

/**
 * Decides which sound plays when, from what you can see. It listens to the same moments as the
 * effects. Nothing here knows how a sound is made, or whether it can be heard.
 */
export class SoundPlan {
  #memory: Memory | null = null;
  readonly #cheers = new Cheers();
  /** The last step at which your champion's lodge roared because you could buy something. */
  #called = -1;
  #cheering: readonly [boolean, boolean] = [false, false];
  /** What happened in the battle on the last tick, for the drums. */
  moments: readonly Moment[] = [];

  /** Call after every tick. */
  record(view: PlayerView, rules: DeepReadonly<Rules>): Cue[] {
    const before = this.#memory;
    const now = remember(view, rules);
    this.#memory = now;
    this.moments = [];
    if (before === null) return [];
    return [
      ...matchCues(before, now, view),
      ...this.#battle(before, now, view, rules),
      ...villageCues(before.village, now.village),
      ...this.#lodgeCues(before.village, now.village),
      ...budMoments(before.buds, view, rules).flatMap(openCues),
      ...greatMoments(before.great, view).map(greatCue),
    ];
  }

  /** It roars when it wakes up, and once at each step when you can first buy something. */
  #lodgeCues(before: Village, now: Village): Cue[] {
    const isNew = now.calls !== null && now.calls > this.#called;
    if (now.calls !== null && isNew) this.#called = now.calls;
    const wakes = now.awake && !before.awake;
    return isNew || wakes ? [{ sound: 'lodgeRoars', theirs: false, at: 0.1 }] : [];
  }

  #battle(before: Memory, now: Memory, view: PlayerView, rules: DeepReadonly<Rules>): Cue[] {
    const moments = battleMoments(before.sides, now.sides, rules);
    this.moments = moments;
    const large: Cue[] = [];
    for (const moment of moments) {
      if (moment.kind !== 'use') continue;
      const { player, ability, progress } = moment;
      const at = across(player, progress);
      large.push({ sound: ORDER_SOUNDS[ability], theirs: player === 1, at });
    }
    for (const payoff of payoffs(before.payoffs, view)) {
      // A strike names whom it hits, and all others who did it.
      const by = payoff.kind === 'strike' ? 1 - payoff.player : payoff.player;
      const at =
        'at' in payoff ? across(payoff.player, payoff.at) : payoff.player === 0 ? 0.25 : 0.75;
      const sound =
        payoff.kind === 'summon'
          ? SUMMON_SOUNDS[payoff.summon]
          : payoff.kind === 'formed'
            ? FORM_SOUNDS[payoff.form]
            : PAYOFF_SOUNDS[payoff.kind];
      // Both players have to know about a new form, so it is as loud for both.
      const isForBoth = payoff.kind === 'transform' || payoff.kind === 'formed';
      large.push({ sound, theirs: by === 1 && !isForBoth, at });
    }
    const healed = mendsIn(before.patients, view, rules).map(({ player, healer }): Cue => {
      const progress = now.sides[player].units.find(({ id }) => id === healer)?.progress ?? 0;
      return { sound: 'heal', theirs: player === 1, at: across(player, progress) };
    });
    const storms = moments.flatMap((moment): Cue[] => {
      if (moment.kind !== 'attack' || moment.type !== 'stormcaller') return [];
      const { player, id } = moment;
      const progress = now.sides[player].units.find((unit) => unit.id === id)?.progress ?? 0;
      return [{ sound: 'stormcaller', theirs: player === 1, at: across(player, progress) }];
    });
    return [
      ...large,
      ...storms,
      ...hitCues(before.sides, now.sides, moments, large.length > 0, rules),
      ...fallCues(before.sides, moments),
      ...healed,
      ...giftCues(before.sides, now.sides, rules),
      ...this.#cheerCues(before.sides, now.sides, moments),
    ];
  }

  #cheerCues(before: Memory['sides'], now: Memory['sides'], moments: readonly Moment[]): Cue[] {
    const isNew = before[0].clock !== now[0].clock;
    if (!isNew) return [];
    this.#cheers.update(TICK_MS);
    this.#cheers.record(now, before, moments);
    const cheers = (player: PlayerId) =>
      now[player].units.find(({ id }) => this.#cheers.poseOf(player, id, false) !== null);
    const [you, they] = [cheers(0), cheers(1)];
    const [did, theyDid] = this.#cheering;
    this.#cheering = [you !== undefined, they !== undefined];
    return [
      ...(you && !did
        ? [{ sound: 'cheer' as const, theirs: false, at: across(0, you.progress) }]
        : []),
      ...(they && !theyDid
        ? [{ sound: 'cheer' as const, theirs: true, at: across(1, they.progress) }]
        : []),
    ];
  }
}

/** What your tree opens. */
function openCues(moment: BudMoment): Cue[] {
  if (moment.kind !== 'opens') return [];
  const { bud } = moment;
  const sound =
    bud === 'stormcaller' ? 'stormSeed' : BUDS[bud].size === 'great' ? 'greatBudOpens' : 'budOpens';
  return [{ sound, theirs: false, at: VILLAGE }];
}

/** What great buds and fruit do. */
function greatCue(moment: GreatMoment): Cue {
  if (moment.kind === 'ripens') return { sound: 'fruitRipe', theirs: false, at: VILLAGE };
  const { player } = moment;
  const theirs = player === 1;
  const home = theirs ? 0.9 : 0.1;
  if (moment.kind === 'uses') return { sound: FRUIT_SOUNDS[moment.bud], theirs, at: home };
  if (moment.kind === 'hurries') return { sound: 'bloodlust', theirs, at: home };
  const at =
    moment.kind === 'strikes'
      ? across(player === 0 ? 1 : 0, moment.struck[0] ?? 0)
      : across(player, moment.at);
  return { sound: GREAT_SOUNDS[moment.kind], theirs, at };
}

/** The beginning, each Ascension, and what breaks off the castles. */
function matchCues(before: Memory, now: Memory, view: PlayerView): Cue[] {
  const cues: Cue[] = [];
  const add = (sound: SoundName, theirs = false, at = 0.5) => cues.push({ sound, theirs, at });
  if (before.countdown > 0 && now.countdown === 0) add('matchStart');
  if (before.phase !== now.phase) {
    if (now.phase === 'clash') add('clash');
    if (now.phase === 'reveal') add('powersShown');
  }
  if (now.choice !== null && now.choice !== before.choice && now.phase === 'choosing') {
    add('powerChosen');
  }
  if (now.dances && !before.dances) add('danceBegins', false, 0.7);
  // A warning, so the enemy's is as loud as yours.
  if (now.glows[0] && !before.glows[0]) add('circleGlows', false, 0.7);
  if (now.glows[1] && !before.glows[1]) add('circleGlows', false, 0.85);
  const fell = view.result?.reason === 'base';
  if (fell) add('castleFalls', false, view.result.winner === 0 ? 0.95 : 0.05);
  for (const player of [0, 1] as const) {
    const isWorse = now.harm[player] > before.harm[player] && now.harm[player] < FALLEN;
    // What breaks at your castle always matters to you.
    if (isWorse && !fell) add('castleBreaks', false, player === 0 ? 0.05 : 0.95);
  }
  return cues;
}

/** One sound for each way of being hit. An ordinary hit has the voice of whoever struck. */
function hitCues(
  before: Memory['sides'],
  now: Memory['sides'],
  moments: readonly Moment[],
  /** Something large already explains every huge hit. */
  isExplained: boolean,
  rules: DeepReadonly<Rules>,
): Cue[] {
  const strikers = new Map<string, ElementType>();
  for (const moment of moments) {
    if (moment.kind !== 'attack' || isGiant(moment.type)) continue;
    const { element } = rules.units[moment.type];
    const other = moment.player === 0 ? 1 : 0;
    for (const id of moment.targets) strikers.set(`${other}-${id}`, element);
  }
  return blowsOf(before, now, moments, rules).flatMap((blow): Cue[] => {
    const { player, id, size, tone } = blow;
    const theirs = player === 0;
    const progress = before[player].units.find((unit) => unit.id === id)?.progress ?? 0;
    const at = across(player, progress);
    const cue = (sound: SoundName): Cue[] => [{ sound, theirs, at }];
    if (id === null) return cue('castleHit');
    if (size === 'huge') return isExplained ? [] : cue('hugeHit');
    if (tone === 'gold') return cue('championHit');
    if (tone !== 'plain') return cue(COUNTERS[tone]);
    const element = strikers.get(`${player}-${id}`);
    return element === undefined ? [] : cue(TICKS[element]);
  });
}

function fallCues(before: Memory['sides'], moments: readonly Moment[]): Cue[] {
  return moments.flatMap((moment): Cue[] => {
    if (moment.kind !== 'death') return [];
    const { player, id, type } = moment;
    const progress = before[player].units.find((unit) => unit.id === id)?.progress ?? 0;
    const at = across(player, progress);
    if (type === 'champion') return [{ sound: 'championFalls', theirs: false, at }];
    if (type === 'beast') return [{ sound: 'beastFalls', theirs: false, at }];
    // Who you defeat is yours to hear.
    return [{ sound: 'unitFalls', theirs: player === 0, at }];
  });
}

function villageCues(before: Village, now: Village): Cue[] {
  const cues: Cue[] = [];
  const add = (sound: SoundName, at = VILLAGE) => cues.push({ sound, theirs: false, at });
  for (const [id, gatherer] of now.gatherers) {
    const was = before.gatherers.get(id);
    if (was === undefined) {
      add('gathererCalled');
      continue;
    }
    if (gatherer.planting && !was.planting) add('planted');
    else if (gatherer.place !== was.place && was.place !== 'circle') add('gathererSent');
    if (gatherer.seed && !was.seed) add('seedReady');
  }
  now.buildings.forEach((building, slot) => {
    const was = before.buildings[slot] ?? null;
    const at = (PLOTS[slot]?.x ?? 640) / 1_280;
    if (building === null) {
      if (was !== null) add('sold', at);
    } else if (was?.type !== building.type) add('built', at);
    else if (building.infusion !== null && was.infusion === null) {
      add(INFUSED[building.infusion], at);
    } else if (building.level > was.level) add('levelled', at);
  });
  if (now.allFull && !before.allFull) add('basketsFull');
  else if (now.baskets.some((element) => !before.baskets.includes(element))) add('basketFull');
  return cues;
}

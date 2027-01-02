import {
  BASIC_TYPES,
  canApply,
  CHAMPION_FORMS,
  type DeepReadonly,
  ELEMENTS,
  type ElementType,
  type FruitId,
  infusionsFor,
  isGiant,
  isLodge,
  losesTo,
  type PlayerView,
  type Rules,
  waiting,
} from '../../sim';
import { plantable } from '../budInfo';
import type { PlaceId } from '../map';
import { BUILDING_NAMES, ELEMENT_NAMES } from '../names';

/** Where the light is: a place, a fruit of your tree, a gatherer or an enemy unit by its ID, whoever waves beside the baskets, or your castle. */
export type Light =
  | { place: PlaceId }
  | { fruit: FruitId }
  | { gatherer: number }
  | { enemy: number }
  | { guest: true }
  | { castle: true }
  | null;

/** A word or more, or the symbol of an element. At most 12 words together. */
export type Words = readonly (string | { symbol: ElementType })[];

export interface Hint {
  words: Words;
  light: Light;
}

interface Lesson {
  /** The hint, as long as this is the moment for it. */
  when: (view: PlayerView, rules: DeepReadonly<Rules>) => Hint | null;
  /** How often you have done what it asks for. It goes as soon as this grows. */
  deeds: (view: PlayerView) => number;
  /** Whether nobody needs it after having done it once, even if it was never shown. */
  isOnce: boolean;
  /** In milliseconds of play. Then it goes by itself. */
  lasts: number;
}

const lodges = ({ own }: PlayerView) =>
  own.buildings.flatMap((one) => (one !== null && isLodge(one) ? [one] : []));
const infused = ({ own }: PlayerView) =>
  own.buildings.filter((one) => one !== null && one.infusion !== null).length;
/** Buildings and levels. */
const built = (view: PlayerView) =>
  view.own.buildings.filter((one) => one !== null).length +
  lodges(view).reduce((sum, { level }) => sum + level - 1, 0);

/** Below the road beside your castle, where the hint above the road hides nothing of it. */
const FIRST_PLOT = 5;

/** In the order in which they matter. Adding a hint only needs another line here. */
const LESSONS = {
  ascension: {
    when: ({ choice }) =>
      choice?.phase === 'choosing'
        ? { words: ['The match waits. Choose one power'], light: null }
        : null,
    deeds: ({ own, choice }) => own.champion.powers.length + (choice?.own ? 1 : 0),
    isOnce: true,
    lasts: Infinity,
  },
  castle: {
    when: ({ own }, rules) =>
      own.baseHealth < rules.baseHealth
        ? {
            words: ['Your castle is under attack. Build what beats them'],
            light: { castle: true },
          }
        : null,
    deeds: built,
    isOnce: false,
    lasts: 12_000,
  },
  gatherer: {
    when: ({ own }) => {
      const [idle] = waiting(own.gatherers);
      if (idle === undefined) return null;
      const words = ['Tap your gatherer, then a place to work'];
      return { words, light: { gatherer: idle.id } };
    },
    deeds: ({ own }) => own.gatherers.filter(({ at }) => at !== null).length,
    isOnce: true,
    lasts: Infinity,
  },
  seed: {
    when: (view, rules) =>
      view.own.gatherers.some((one) => plantable(one, view, rules) !== null)
        ? {
            words: ['A seed is ready. Tap the tree, then a bud that glows'],
            light: { place: 'tree' },
          }
        : null,
    deeds: ({ own }) =>
      own.tree.grown.length + own.gatherers.filter(({ planting }) => planting !== null).length,
    isOnce: true,
    lasts: 30_000,
  },
  fruit: {
    when: (view, rules) => {
      const ripe = view.own.tree.fruit.find(({ bud }) =>
        canApply(view, { type: 'useFruit', bud }, rules),
      );
      if (ripe === undefined) return null;
      const words = ['A fruit is ripe. Tap it on the tree to use it'];
      return { words, light: { fruit: ripe.bud } };
    },
    // Also if the tree used it by itself.
    deeds: ({ own }) => Object.values(own.tree.atWork).filter((left) => left > 0).length,
    isOnce: true,
    lasts: 20_000,
  },
  lodge: {
    when: (view, rules) => {
      const slot = FIRST_PLOT;
      const canBuild = BASIC_TYPES.some((building) =>
        canApply(view, { type: 'build', building, slot }, rules),
      );
      if (!canBuild) return null;
      const words = ['Tap an empty plot to build a lodge. It sends units'];
      return { words, light: { place: slot } };
    },
    deeds: built,
    isOnce: true,
    lasts: Infinity,
  },
  relic: {
    when: (view, rules) => {
      const isNext = CHAMPION_FORMS.some((form) =>
        canApply(view, { type: 'takeForm', form }, rules),
      );
      if (!isNext || built(view) === 0) return null;
      const words = ['You can make your champion stronger. Tap its lodge'];
      return { words, light: { place: 'champion' } };
    },
    deeds: ({ own: { champion } }) => (champion.form === null ? 0 : 1),
    isOnce: true,
    lasts: 15_000,
  },
  counter: {
    when: (view, rules) => {
      const enemy = view.enemy.units.find(({ type }) => !isGiant(type));
      if (enemy === undefined || isGiant(enemy.type)) return null;
      const { element } = rules.units[enemy.type];
      const better = losesTo(element);
      const answer = BASIC_TYPES.find((type) => rules.units[type].element === better);
      if (answer === undefined) return null;
      const has = lodges(view).some(({ type }) => rules.units[type].element === better);
      const advice = has ? 'You have the right lodge' : `Build a ${BUILDING_NAMES[answer]} lodge`;
      return {
        words: [
          { symbol: better },
          `${ELEMENT_NAMES[better]} beats`,
          { symbol: element },
          `${ELEMENT_NAMES[element]}. ${advice}`,
        ],
        light: { enemy: enemy.id },
      };
    },
    deeds: built,
    isOnce: false,
    lasts: 12_000,
  },
  baskets: {
    when: (view, rules) =>
      canApply(view, { type: 'buyGatherer', to: ELEMENTS[0] }, rules)
        ? {
            words: ['Your baskets are full. Tap who waves, then a place to work'],
            light: { guest: true },
          }
        : null,
    deeds: ({ own }) => own.gatherersBought,
    isOnce: true,
    lasts: 20_000,
  },
  infuse: {
    when: (view, rules) => {
      // The last ones are below the road, where the hint hides nothing of them.
      const slot = view.own.buildings.findLastIndex(
        (one, slot) =>
          one !== null &&
          isLodge(one) &&
          infusionsFor(one.type, rules).some((infusion) =>
            canApply(view, { type: 'levelUp', slot, infusion }, rules),
          ),
      );
      if (slot === -1) return null;
      const words = ['Tap a lodge to infuse it with a second element'];
      return { words, light: { place: slot } };
    },
    deeds: infused,
    isOnce: true,
    lasts: 20_000,
  },
} satisfies Record<string, Lesson>;

export type HintId = keyof typeof LESSONS;
export const HINT_IDS = Object.keys(LESSONS) as HintId[];

/** These don't wait for the hint before them to go. */
const URGENT: readonly HintId[] = ['ascension', 'castle'];
/** Between two hints, in milliseconds. */
const REST = 1_500;

/** Decides which hint shows now: never more than one, and each only until it was of use. */
export class HintPlan {
  /** Those that can still come. */
  readonly #left = new Set<HintId>(HINT_IDS);
  #shown: { id: HintId; hint: Hint; age: number; deeds: number } | null = null;
  #rest = 0;

  /** The ID of the one that shows now, for tests. */
  get shown(): HintId | null {
    return this.#shown?.id ?? null;
  }

  /** Call every frame. `elapsed` is play time in milliseconds. */
  update(view: PlayerView, rules: DeepReadonly<Rules>, elapsed: number): Hint | null {
    this.#rest = Math.max(0, this.#rest - elapsed);
    const shown = this.#shown;
    if (shown !== null) {
      const { when, deeds, lasts }: Lesson = LESSONS[shown.id];
      shown.age += elapsed;
      const isDone = deeds(view) > shown.deeds || shown.age >= lasts;
      if (isDone) this.#left.delete(shown.id);
      const hint = isDone ? null : when(view, rules);
      // Those that come back later, such as after an Ascension, keep what was done before.
      if (hint === null) {
        this.#shown = null;
        this.#rest = REST;
      } else shown.hint = hint;
    }
    for (const id of this.#left) {
      const { deeds, isOnce }: Lesson = LESSONS[id];
      if (isOnce && id !== this.#shown?.id && deeds(view) > 0) this.#left.delete(id);
    }
    const next = this.#next(view, rules);
    if (next !== null) this.#shown = { ...next, age: 0, deeds: LESSONS[next.id].deeds(view) };
    return this.#shown?.hint ?? null;
  }

  /** What takes the place of the hint that shows now, if anything does. */
  #next(view: PlayerView, rules: DeepReadonly<Rules>): { id: HintId; hint: Hint } | null {
    if (view.result !== null) return null;
    const isBusy = this.#shown !== null || this.#rest > 0;
    for (const id of HINT_IDS) {
      if (id === this.#shown?.id) return null;
      if (!this.#left.has(id) || (isBusy && !URGENT.includes(id))) continue;
      // During an Ascension, everything else waits.
      if (view.choice !== null && id !== 'ascension') continue;
      const hint = LESSONS[id].when(view, rules);
      if (hint !== null) return { id, hint };
    }
    return null;
  }
}

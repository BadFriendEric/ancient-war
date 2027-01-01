import {
  type DeepReadonly,
  eachElement,
  ELEMENTS,
  type Gatherer,
  gatherPercent,
  isLodge,
  isRingFull,
  nextSeed,
  openBuds,
  type PlayerView,
  ringOf,
  type Rules,
  seedOf,
  skillPercent,
  TICK_RATE,
  workersAt,
} from '../sim';
import { seedName, seedStatus } from './budInfo';
import { HUT_INFO } from './hutInfo';
import type { Info } from './InfoCorner';
import { BUILDING_NAMES, ELEMENT_NAMES, gathererName } from './names';

/** Everything about a selected gatherer: what it brings in, and what its ring will become. */
export function gathererInfo(
  gatherer: DeepReadonly<Gatherer>,
  { own }: PlayerView,
  rules: DeepReadonly<Rules>,
): Info {
  const { at, experience } = gatherer;
  const works = at !== null && workersAt([gatherer], at).length > 0;
  const perSecond = (gatherPercent(gatherer, rules) * TICK_RATE) / (100 * rules.gatherInterval);
  const full = rules.gatherers.learnedAt * 100;
  return {
    title: gathererName(gatherer.id),
    gains: works ? [{ element: at, text: `+${Number(perSecond.toFixed(1))}` }] : [],
    note: works ? 'a second' : '',
    ring: {
      parts: eachElement((element) => experience[element] / full),
      text: `${Math.floor(ringOf(gatherer) / 100)}/${rules.gatherers.learnedAt}`,
    },
    lines: [...placeLines(gatherer, own, works), ...seedLines(gatherer, own, rules, works)].slice(
      0,
      3,
    ),
  };
}

/** Which seed it carries or learns, and how fast that makes it. */
function seedLines(
  gatherer: DeepReadonly<Gatherer>,
  own: PlayerView['own'],
  rules: DeepReadonly<Rules>,
  works: boolean,
): string[] {
  if (gatherer.planting !== null) return [];
  const seed = seedOf(gatherer, own, rules);
  if (seed !== null) return [`Carries ${seedName(seed)}`, seedStatus(own)];
  const percent = skillPercent(gatherer, rules);
  const speed =
    percent > 0
      ? `Gathers ${percent}% faster now`
      : `Gathers ${rules.gatherers.skilledPercent}% faster at ${rules.gatherers.skilledAt}`;
  if (isRingFull(gatherer, rules)) {
    const all = ELEMENTS.every((element) => openBuds(own, element).length === 0);
    return all ? ['Every bud is open', speed] : ['All its buds are open:', 'try another element'];
  }
  const next = works ? nextSeed(gatherer, own, rules) : null;
  if (next === null) return [speed];
  if (next.element === null) return ['No bud left for its seed', speed];
  const seconds = Math.ceil(next.ticks / TICK_RATE);
  return [`${ELEMENT_NAMES[next.element]} seed in ${seconds} seconds`, speed];
}

/** Where it is, if not at work. */
function placeLines(
  { at, planting, fortifying }: DeepReadonly<Gatherer>,
  { buildings }: PlayerView['own'],
  works: boolean,
): string[] {
  if (works) return [];
  if (fortifying !== null) {
    const building = buildings[fortifying.slot] ?? null;
    const name =
      building === null
        ? 'a building'
        : isLodge(building)
          ? `${BUILDING_NAMES[building.type]} lodge`
          : HUT_INFO[building.type].name;
    return [fortifying.arrived ? 'Helps in this building:' : 'On the way to help:', name];
  }
  if (planting !== null) return ['Brings its seed', 'to the Spirit Tree'];
  return at === null
    ? ['Waits for you', 'to choose an element']
    : [`Walks to ${ELEMENT_NAMES[at]}`];
}

import {
  type DeepReadonly,
  ELEMENTS,
  type ElementType,
  experienceIn,
  type Gatherer,
  gatherPercent,
  isLodge,
  learningShare,
  type PlayerView,
  type Rules,
  TICK_RATE,
  workersAt,
} from '../sim';
import { HUT_INFO } from './hutInfo';
import type { Info } from './InfoCorner';
import { BUILDING_NAMES, ELEMENT_NAMES, gathererName } from './names';

/** Everything about a selected gatherer: what it brings in, what it knows, and what that is for. */
export function gathererInfo(
  gatherer: DeepReadonly<Gatherer>,
  { own }: PlayerView,
  rules: DeepReadonly<Rules>,
): Info {
  const { at } = gatherer;
  const works = at !== null && workersAt([gatherer], at).length > 0;
  const gains = ELEMENTS.flatMap((element) => {
    const percent = works ? gatherPercent(gatherer, rules, element) : 0;
    const perSecond = (percent * TICK_RATE) / (100 * rules.gatherInterval);
    return percent === 0 ? [] : [{ element, text: `+${Number(perSecond.toFixed(1))}` }];
  });
  return {
    title: gathererName(gatherer.id),
    gains,
    note: gains.length > 0 ? 'a second' : '',
    bars: ELEMENTS.map((element) => ({
      element,
      text: String(Math.min(rules.gatherers.learnedAt, experienceIn(gatherer, element))),
      share: learningShare(gatherer, element, rules),
    })),
    lines: works ? skillLines(gatherer, at, rules) : awayLines(gatherer, own),
  };
}

/** What it gets for learning more where it works. */
function skillLines(
  gatherer: DeepReadonly<Gatherer>,
  at: ElementType,
  { gatherers }: DeepReadonly<Rules>,
): string[] {
  const { skilledAt, skilledPercent, learnedAt, learnedPercent } = gatherers;
  const name = ELEMENT_NAMES[at];
  if (gatherer.learned.includes(at))
    return [`Learned all about ${name}:`, `${learnedPercent}% faster`];
  const next = `${learnedPercent}% faster at ${learnedAt}`;
  return experienceIn(gatherer, at) >= skilledAt
    ? [`Learns ${name}, now ${skilledPercent}% faster`, `and ${next}`]
    : [`Learns ${name}: ${skilledPercent}% faster`, `at ${skilledAt}, and ${next}`];
}

function awayLines(
  { at, evolving, fortifying }: DeepReadonly<Gatherer>,
  { buildings }: PlayerView['own'],
): string[] {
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
  if (evolving !== null) return ['Evolves, and gathers', 'nothing meanwhile'];
  return at === null
    ? ['Waits for you', 'to choose an element']
    : [`Walks to ${ELEMENT_NAMES[at]}`];
}

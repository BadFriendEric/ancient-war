import {
  type BuildingType,
  circleOpensAt,
  type DeepReadonly,
  HUT_TYPES,
  formsOpenAt,
  isHutType,
  opensAt,
  type PlayerView,
  type Rules,
  TICK_RATE,
  UNIT_TYPES,
} from '../sim';
import { formatClock } from './format';
import { HUT_INFO } from './hutInfo';
import { BUILDING_NAMES } from './names';

export const nameOf = (type: BuildingType): string =>
  isHutType(type) ? HUT_INFO[type].name : BUILDING_NAMES[type];

/** How long the news after an Ascension stays. */
const NEWS_TICKS = 7 * TICK_RATE;

/** How long until this can be built, such as "2:05", or `null` if it can be already. */
export function opensIn(
  type: BuildingType,
  { clock }: Pick<PlayerView, 'clock'>,
  rules: DeepReadonly<Rules>,
): string | null {
  const left = opensAt(type, rules) - clock;
  return left > 0 ? formatClock(left) : null;
}

/** Whether this opened during the match, so that some players may not have seen it yet. */
export function isNews(
  type: BuildingType,
  view: Pick<PlayerView, 'clock'>,
  rules: DeepReadonly<Rules>,
): boolean {
  return opensAt(type, rules) > 0 && opensIn(type, view, rules) === null;
}

/** What has just opened, in one line each for lodges and other buildings. Empty most of the time. */
export function chapterNews(
  {
    clock,
    choice,
    own,
  }: Pick<PlayerView, 'clock' | 'choice'> & {
    own: { champion: Pick<PlayerView['own']['champion'], 'form'> };
  },
  rules: DeepReadonly<Rules>,
): string[] {
  if (choice !== null) return [];
  const opened = [...UNIT_TYPES, ...HUT_TYPES].filter((type) => {
    const at = opensAt(type, rules);
    return at > 0 && clock >= at && clock < at + NEWS_TICKS;
  });
  const line = (words: string, types: readonly BuildingType[]) =>
    types.length === 0 ? [] : [`${words}: ${types.map(nameOf).join(', ')}`];
  const opens = circleOpensAt(rules);
  const isOpen = opens > 0 && clock >= opens && clock < opens + NEWS_TICKS;
  const forms = formsOpenAt(rules);
  // Nobody has to be told who has already found it.
  const hasForms =
    own.champion.form === null && forms > 0 && clock >= forms && clock < forms + NEWS_TICKS;
  return [
    ...(hasForms
      ? ['New: save up for your champion’s relic', 'Tap its lodge, at the lower left']
      : []),
    ...(isOpen ? ['Your ritual circle is awake, across the river'] : []),
    ...line(
      'New lodges',
      opened.filter((type) => !isHutType(type)),
    ),
    ...line('New buildings', opened.filter(isHutType)),
  ];
}

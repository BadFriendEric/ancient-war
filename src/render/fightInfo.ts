import {
  BEATS,
  type CombatantType,
  type DeepReadonly,
  ELEMENTS,
  type ElementType,
  isDevoted,
  isGiant,
  LANE_LENGTH,
  LINES,
  type PlayerId,
  type PlayerView,
  roleOf,
  type Rules,
  TICK_RATE,
  unitStats,
} from '../sim';
import { ownersOf } from './budMoments';
import type { Info } from './InfoCorner';
import { GIFT_NAMES } from './infusionInfo';
import { BUILDING_NAMES, ELEMENT_NAMES, UNIT_PLURALS } from './names';
import { SUMMON_NAMES } from './summonInfo';

type Unit = PlayerView['own']['units'][number];

/** Where a building is named after many, one of them still needs a name. */
const ONE: Partial<Record<CombatantType, string>> = {
  ashHound: 'Ash Hound',
  hawkRider: 'Hawk Rider',
  champion: 'Champion',
  beast: 'Beast',
  ...SUMMON_NAMES,
};
const MANY: Partial<Record<CombatantType, string>> = {
  champion: 'Champions',
  beast: 'Beasts',
  frostSpirit: 'Frost Spirits',
  sandWorm: 'Sand Worms',
  groveGiant: 'Grove Giants',
};

/** Everything about a group on the road that the picture alone doesn't say, or null without one. */
export function fightInfo(
  player: PlayerId,
  ids: readonly number[],
  view: PlayerView,
  rules: DeepReadonly<Rules>,
): Info | null {
  const side = player === 0 ? view.own : view.enemy;
  const units = side.units.filter(({ id }) => ids.includes(id));
  const [first] = units;
  if (first === undefined) return null;
  const { type } = first;
  const element = isGiant(type) ? null : rules.units[type].element;
  const owner = { ...ownersOf(view)[player], champion: side.champion };
  const full = units.reduce((sum, unit) => sum + unitStats(unit, owner, rules).health, 0);
  const left = units.reduce((sum, unit) => sum + unit.health, 0);
  return {
    title: titleOf(player, type, units.length),
    gains: element === null ? [] : [{ element, text: '' }],
    note: isGiant(type) ? '' : levels(units),
    ring: {
      parts: [{ element, share: Math.min(1, left / Math.max(1, full)) }],
      text: `${left}/${full}`,
    },
    lines: [
      matchups(element, element !== null && isDevoted(side.champion, 'unbowed', element)),
      place(type, unitStats(first, owner, rules).range, rules),
      strikes(first, unitStats(first, owner, rules)),
    ],
  };
}

function titleOf(player: PlayerId, type: CombatantType, count: number): string {
  const one = ONE[type] ?? (isGiant(type) ? '' : BUILDING_NAMES[type]);
  const many = MANY[type] ?? (isGiant(type) ? '' : UNIT_PLURALS[type]);
  if (count === 1) return `${player === 0 ? 'Your' : 'Enemy'} ${one}`;
  return player === 0 ? `Your ${count} ${many}` : `${count} enemy ${many}`;
}

function levels(units: readonly Unit[]): string {
  const all = units.map(({ level }) => level);
  const [least, most] = [Math.min(...all), Math.max(...all)];
  return least === most ? `level ${least}` : `levels ${least} to ${most}`;
}

function matchups(element: ElementType | null, isUnbowed: boolean): string {
  if (element === null) return 'Every element is equal against it';
  const worst = ELEMENTS.find((other) => BEATS[other] === element);
  const strong = `Strong against ${ELEMENT_NAMES[BEATS[element]]}`;
  return isUnbowed || worst === undefined ? strong : `${strong}, weak to ${ELEMENT_NAMES[worst]}`;
}

/** Where it fights, and how far its reach goes. */
function place(type: CombatantType, range: number, rules: DeepReadonly<Rules>): string {
  const far = `${Math.round((100 * range) / LANE_LENGTH)}% of the road`;
  if (roleOf(type) === 'healer') return `Back line: heals up to ${far} away`;
  if (roleOf(type) === 'breaker') return 'Walks past everyone to the castle';
  if (!isGiant(type) && rules.units[type].swoop !== null) return 'Flies over the front line';
  if (type === 'sandWorm') return 'Stays where it came out of the ground';
  const line = LINES[type];
  if (line === 'middle') return `Middle line: strikes over ${far}`;
  if (line === 'back') return `Back line: strikes over ${far}`;
  return 'Front line: fights up close';
}

function strikes(
  { type, infusion }: Unit,
  { attack, attackInterval }: { attack: number; attackInterval: number },
): string {
  const seconds = Number((attackInterval / TICK_RATE).toFixed(1));
  const does = roleOf(type) === 'healer' ? 'Heals' : 'Hits for';
  const hits = `${does} ${attack} every ${seconds} s`;
  return infusion === null ? hits : `${hits}, with ${GIFT_NAMES[infusion]}`;
}

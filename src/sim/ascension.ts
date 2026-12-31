import { championStats, findChampion, unitStats } from './combat';
import {
  type Form,
  FORMS,
  type Offer,
  type Power,
  POWER_KINDS,
  WILD_CARDS,
  type WildCard,
} from './data/ascensions';
import { ELEMENTS, type Elements, type ElementType } from './data/elements';
import type { Rules } from './data/rules';
import { keepShare } from './gatherers';
import { nextInt, type RngState } from './rng';
import type { Choice, DeepReadonly, PlayerState, SimState } from './state';

type ReadonlyRules = DeepReadonly<Rules>;

/** The elements that gatherers have brought in most. More than one if they are equal. */
export function leadingElements(gathered: DeepReadonly<Elements>): ElementType[] {
  const most = Math.max(...ELEMENTS.map((element) => gathered[element]));
  return ELEMENTS.filter((element) => gathered[element] === most);
}

/** The forms of a Devotion in the order in which this match offers them. */
export function drawForms(rng: RngState, rules: ReadonlyRules): Form[] {
  const roll = nextInt(rng, 6);
  const order = rules.ascensions.formOrder === 0 ? roll : rules.ascensions.formOrder - 1;
  const [a, b, c] = FORMS;
  const first = [a, b, c][Math.floor(order / 2)] ?? a;
  const others = FORMS.filter((form) => form !== first);
  return [first, ...(order % 2 === 0 ? others : others.reverse())];
}

/** What a player can choose from. `roll` decides between elements that are equal. */
function createOffer(
  { gathered, orders }: DeepReadonly<PlayerState>,
  form: Form,
  card: WildCard,
  roll: number,
): Offer {
  const leaders = leadingElements(gathered);
  const element = leaders[roll % leaders.length] ?? ELEMENTS[0];
  // Whoever has the order of their element already is offered that of the next one.
  const others = ELEMENTS.filter((other) => other !== element);
  others.sort((a, b) => gathered[b] - gathered[a]);
  const isNew = (one: ElementType) => orders.every((order) => order.element !== one);
  return {
    devotion: { kind: 'devotion', form, element },
    order: { kind: 'order', element: [element, ...others].find(isNew) ?? element },
    wildCard: { kind: 'wildCard', card },
  };
}

/** How long a phase takes in full. */
export function phaseTicks(phase: Choice['phase'], rules: ReadonlyRules): number {
  const { clashTicks, choiceTicks, revealTicks } = rules.ascensions;
  return { clash: clashTicks, choosing: choiceTicks, reveal: revealTicks }[phase];
}

/** Stops the match if it is time for an Ascension. */
export function startAscension(state: SimState, rules: ReadonlyRules): void {
  const ascension = rules.ascensions.times.indexOf(state.clock);
  if (ascension === -1) return;
  const phase = phaseTicks('clash', rules) > 0 ? 'clash' : 'choosing';
  const { draw, players } = state;
  const form = draw.forms[ascension] ?? FORMS[0];
  const card = WILD_CARDS[ascension] ?? WILD_CARDS[0];
  if (card === undefined) return;
  // Can be shared evenly between one to four elements. The same roll for both, to be fair.
  const roll = nextInt(draw.rng, 12);
  const offer = (player: PlayerState) => createOffer(player, form, card, roll);
  state.choice = {
    ascension,
    phase,
    ticksLeft: phaseTicks(phase, rules),
    offered: [offer(players[0]), offer(players[1])],
    picks: [null, null],
  };
}

/**
 * One tick of the pause: the clash, choosing, the reveal, and then both champions ascend. No phase
 * ends early, so its length never tells whether the enemy has chosen.
 */
export function advanceChoice(state: SimState, rules: ReadonlyRules): void {
  const { choice, players } = state;
  if (choice === null) return;
  choice.ticksLeft -= 1;
  if (choice.ticksLeft > 0) return;

  switch (choice.phase) {
    case 'clash':
      choice.phase = 'choosing';
      break;
    case 'choosing': {
      for (const player of [0, 1] as const) {
        choice.picks[player] ??=
          POWER_KINDS[nextInt(players[player].rng, POWER_KINDS.length)] ?? null;
      }
      choice.phase = 'reveal';
      break;
    }
    case 'reveal':
      for (const player of [0, 1] as const) {
        const pick = choice.picks[player];
        if (pick !== null) ascend(players[player], choice, choice.offered[player][pick], rules);
      }
      state.choice = null;
      return;
  }
  choice.ticksLeft = phaseTicks(choice.phase, rules);
}

/** The champion grows, and the player gets what they chose. */
function ascend(
  player: PlayerState,
  { ascension }: DeepReadonly<Choice>,
  power: Power,
  rules: ReadonlyRules,
): void {
  const { champion, units } = player;
  const fullHealth = () => units.map((unit) => unitStats(unit, player, rules).health);
  const before = fullHealth();
  const championBefore = championStats(champion, rules).health;
  // The first one is when it arrives.
  if (ascension > 0) champion.growth += 1;
  champion.powers.push(power);
  if (power.kind === 'order') {
    player.orders.push({ element: power.element, ticksUntilReady: 0 });
  }
  if (power.kind === 'wildCard' && power.card === 'sixthSoul') {
    player.freeGatherers += rules.wildCards.sixthSoulGatherers;
  }
  // On the road, it gains the added health at once. Units keep the same share of theirs.
  const onRoad = findChampion(units);
  const after = fullHealth();
  units.forEach((unit, i) => {
    if (unit !== onRoad) unit.health = keepShare(unit.health, before[i] ?? 1, after[i] ?? 1);
  });
  if (onRoad) onRoad.health += championStats(champion, rules).health - championBefore;
}

import { championStats, findChampion } from './combat';
import { type Ascension, ASCENSIONS, type Power, type WildCard } from './data/ascensions';
import { add, eachElement } from './data/elements';
import type { Rules } from './data/rules';
import { nextInt } from './rng';
import type { Choice, DeepReadonly, PlayerState, SimState } from './state';

type ReadonlyRules = DeepReadonly<Rules>;

/** What both players can choose from. The number counts Ascensions from 0. */
export function offeredPowers(ascension: number): Readonly<Ascension> {
  const offered = ASCENSIONS[ascension];
  if (offered === undefined) throw new Error(`There is no Ascension ${ascension}`);
  return offered;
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
  state.choice = { ascension, phase, ticksLeft: phaseTicks(phase, rules), picks: [null, null] };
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
      const offered = Object.values(offeredPowers(choice.ascension)) as Power[];
      for (const player of [0, 1] as const) {
        choice.picks[player] ??= offered[nextInt(players[player].rng, offered.length)] ?? null;
      }
      choice.phase = 'reveal';
      break;
    }
    case 'reveal':
      for (const player of [0, 1] as const) {
        ascend(players[player], choice.ascension, choice.picks[player], rules);
      }
      state.choice = null;
      return;
  }
  choice.ticksLeft = phaseTicks(choice.phase, rules);
}

/** The champion grows, and the player gets what they chose. */
function ascend(
  player: PlayerState,
  ascension: number,
  power: Power | null,
  rules: ReadonlyRules,
): void {
  const { champion, units } = player;
  const { active, passive, wildCard } = offeredPowers(ascension);
  const before = championStats(champion, rules).health;
  // The first one is when it arrives.
  if (ascension > 0) champion.growth += 1;
  if (power === active)
    champion.abilities.push({ type: active, ticksUntilReady: 0, lastUsed: null });
  if (power === passive) champion.passives.push(passive);
  if (power === wildCard) useWildCard(player, wildCard, rules);
  // On the road, it gains the added health at once.
  const onRoad = findChampion(units);
  if (onRoad) onRoad.health += championStats(champion, rules).health - before;
}

/** To swap a wild card, change its name and numbers in `data/ascensions.ts` and its effect here. */
function useWildCard(player: PlayerState, wildCard: WildCard, rules: ReadonlyRules): void {
  const { harvest, greatHarvest, mendPercent } = rules.wildCards;
  switch (wildCard) {
    case 'harvest':
      add(
        player.resources,
        eachElement(() => harvest),
      );
      break;
    case 'greatHarvest':
      add(
        player.resources,
        eachElement(() => greatHarvest),
      );
      break;
    case 'mend': {
      const healed = player.baseHealth + Math.floor((rules.baseHealth * mendPercent) / 100);
      player.baseHealth = Math.min(rules.baseHealth, healed);
      break;
    }
  }
}

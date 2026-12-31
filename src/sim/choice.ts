import { ABILITIES, type Ability } from './data/abilities';
import type { Rules } from './data/rules';
import { nextInt } from './rng';
import type { Champion, DeepReadonly, SimState } from './state';

/** The abilities a champion does not have yet. */
export function offeredAbilities({ abilities }: DeepReadonly<Champion>): Ability[] {
  return ABILITIES.filter((ability) => abilities.every(({ type }) => type !== ability));
}

/** Stops the match for a choice if a milestone was just reached. */
export function startChoice(state: SimState, rules: DeepReadonly<Rules>): void {
  const { milestones, choiceTicks } = rules.abilities;
  if (!milestones.includes(state.clock)) return;
  if (state.players.some(({ champion }) => offeredAbilities(champion).length === 0)) return;
  state.choice = { phase: 'choosing', ticksLeft: choiceTicks, picks: [null, null] };
}

/** One tick of the pause: choosing, then the reveal, then the abilities are handed out. */
export function advanceChoice(state: SimState, rules: DeepReadonly<Rules>): void {
  const { choice, players } = state;
  if (choice === null) return;
  choice.ticksLeft -= 1;

  if (choice.phase === 'choosing') {
    if (choice.ticksLeft > 0 && choice.picks.includes(null)) return;
    for (const player of [0, 1] as const) {
      const { champion, rng } = players[player];
      const offered = offeredAbilities(champion);
      choice.picks[player] ??= offered[nextInt(rng, offered.length)] ?? null;
    }
    choice.phase = 'reveal';
    choice.ticksLeft = rules.abilities.revealTicks;
  } else if (choice.ticksLeft <= 0) {
    for (const player of [0, 1] as const) {
      const type = choice.picks[player];
      if (type === null) continue;
      players[player].champion.abilities.push({ type, ticksUntilReady: 0, lastUsed: null });
    }
    state.choice = null;
  }
}

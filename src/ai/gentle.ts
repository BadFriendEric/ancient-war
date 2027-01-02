import { type Command, TICK_RATE } from '../sim';
import { createOpponent, type Opponent, type Preferences } from './opponents';

/** How often it looks at the match. The usual opponent does so every second. */
const LOOKS_EVERY = 3 * TICK_RATE;
/** At least this long between two things it pays for. */
const BUYS_EVERY = 18 * TICK_RATE;
/** It calls at most this many gatherers, and none before this moment. */
const MOST_GATHERERS = 2;
const CALLS_AFTER = 90 * TICK_RATE;

const PURCHASES: ReadonlySet<Command['type']> = new Set([
  'build',
  'levelUp',
  'swap',
  'buyGatherer',
  'infuse',
]);

/**
 * The usual opponent, for someone who is still learning. The same rules apply to it, with no bonus
 * and no penalty: it only decides more slowly, buys later and calls fewer gatherers.
 */
export function createGentleOpponent(seed: number, preferences: Preferences = {}): Opponent {
  // Nobody helps in its buildings, and its lodges come before its gatherers. It calls no creatures, and
  // its champion stays as it is: both are a lot to answer for someone who is still learning.
  const usual = createOpponent('adapter', seed, {
    growsFirst: false,
    fortifies: false,
    form: null,
    summon: null,
    ...preferences,
  });
  let lastPurchase = -BUYS_EVERY;
  return (view, rules) => {
    if (view.choice !== null || view.countdown > 0) return usual(view, rules);
    if (view.clock % LOOKS_EVERY !== 0) return null;
    const command = usual(view, rules);
    if (command === null || !PURCHASES.has(command.type)) return command;
    if (view.clock - lastPurchase < BUYS_EVERY) return null;
    if (command.type === 'buyGatherer' && view.own.freeGatherers === 0) {
      if (view.clock < CALLS_AFTER || view.own.gatherersBought >= MOST_GATHERERS) return null;
    }
    lastPurchase = view.clock;
    return command;
  };
}

import type { PlayerId } from './commands';
import { isLodge } from './buildings';
import type { Offer, Power } from './data/ascensions';
import { eggStage, HUTS, type HutType } from './data/huts';
import type {
  Champion,
  Choice,
  DeepReadonly,
  Economy,
  MatchResult,
  SimState,
  Spot,
  Unit,
} from './state';

/**
 * Everything one player is allowed to know. The screen and the AI use this, never the full
 * state, so nobody sees the enemy's elements, gatherers, upgrades or buildings.
 */
export type PlayerView = DeepReadonly<{
  player: PlayerId;
  tick: number;
  /** Match time, which stops during a choice. */
  clock: number;
  /** Ticks until match time begins. */
  countdown: number;
  choice:
    | (Omit<Choice, 'picks' | 'offered'> & {
        /** Only yours. The enemy's tells which element is theirs. */
        offered: Offer;
        own: Power | null;
        /** Only known from the reveal on. */
        enemy: Power | null;
      })
    | null;
  result: MatchResult | null;
  own: Economy & { baseHealth: number; units: Unit[]; spots: Spot[] };
  enemy: {
    baseHealth: number;
    units: Unit[];
    /** A hint of what they are pursuing: what each evolved gatherer had learned. */
    evolutions: Economy['evolutions'];
    /** No secret, because every Ascension shows what both players chose. */
    champion: Pick<Champion, 'growth' | 'powers'>;
    spots: Spot[];
    /** Only those with `seen` in `HUTS`. The slot is counted as for their owner. */
    huts: SeenHut[];
  };
}>;

/** What everyone sees of a hut. Nothing about its price, timer or helper. */
export interface SeenHut {
  type: HutType;
  slot: number;
  /** How far an egg has cracked, from `eggStage`. 0 for everything else. */
  stage: number;
}

function seenHuts(buildings: DeepReadonly<Economy['buildings']>): SeenHut[] {
  return buildings.flatMap((building, slot) => {
    if (building === null || isLodge(building)) return [];
    const { type, ticksUntilDone } = building;
    const stage = type === 'beastNest' ? eggStage(ticksUntilDone) : 0;
    return HUTS[type].seen ? [{ type, slot, stage }] : [];
  });
}

/** A live view: it changes with the state, so copy anything you need to keep. */
export function viewFor(state: DeepReadonly<SimState>, player: PlayerId): PlayerView {
  const own = state.players[player];
  const opponent = player === 0 ? 1 : 0;
  const enemy = state.players[opponent];
  const { choice } = state;
  const pickOf = (one: PlayerId) => {
    const pick = choice?.picks[one] ?? null;
    return choice && pick && choice.offered[one][pick];
  };
  return {
    player,
    tick: state.tick,
    clock: state.clock,
    countdown: state.countdown,
    choice: choice && {
      ascension: choice.ascension,
      phase: choice.phase,
      ticksLeft: choice.ticksLeft,
      offered: choice.offered[player],
      own: pickOf(player),
      enemy: choice.phase === 'reveal' ? pickOf(opponent) : null,
    },
    result: state.result,
    own: {
      resources: own.resources,
      gatherers: own.gatherers,
      gatherersBought: own.gatherersBought,
      freeGatherers: own.freeGatherers,
      gathered: own.gathered,
      upgrades: own.upgrades,
      evolutions: own.evolutions,
      buildings: own.buildings,
      reforged: own.reforged,
      orders: own.orders,
      placing: own.placing,
      spots: own.spots,
      champion: own.champion,
      baseHealth: own.baseHealth,
      units: own.units,
    },
    enemy: {
      baseHealth: enemy.baseHealth,
      units: enemy.units,
      evolutions: enemy.evolutions,
      champion: {
        growth: enemy.champion.growth,
        powers: enemy.champion.powers,
      },
      spots: enemy.spots,
      huts: seenHuts(enemy.buildings),
    },
  };
}

import type { PlayerId } from './commands';
import { isLodge } from './buildings';
import type { Offer, Power } from './data/ascensions';
import { eachElement, type Elements, type ElementType } from './data/elements';
import { HUTS, type HutType } from './data/huts';
import type {
  Champion,
  Choice,
  DeepReadonly,
  Economy,
  Embers,
  Lodge,
  MatchResult,
  Ritual,
  PlayerState,
  SimState,
  Spot,
  Tree,
  Unit,
} from './state';
import type { SummonType } from './data/units';
import { BUD_IDS, type BudId, BUDS } from './data/tree';
import { budsOn, hasBud, isFollower } from './tree';

/**
 * Everything one player is allowed to know. The screen and the AI use this, never the full
 * state, so nobody sees the enemy's elements, gatherers, buds or buildings.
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
  own: Economy & Pick<PlayerState, 'baseHealth' | 'baseEmbers' | 'units' | 'spots' | 'burning'>;
  enemy: {
    baseHealth: number;
    /** What burns on their castle. */
    baseEmbers: Embers | null;
    units: Unit[];
    /** A hint of what they are pursuing: how many buds are open on each bough, but not which. */
    boughs: Elements;
    /** Those with `seen` in `BUDS`, while they have units on the road that show them. */
    budsAtWork: BudId[];
    /** What their fruit does now, as in `Tree`. Everyone sees that. */
    atWork: Tree['atWork'];
    wallAt: number;
    /** Whom of your units their Thunder struck last. */
    lightning: Tree['lightning'];
    /** No secret, because every Ascension shows what both players chose. */
    champion: Pick<Champion, 'growth' | 'powers' | 'form'>;
    /** Ground that their Magma Golem set on fire. */
    burning: PlayerState['burning'];
    spots: Spot[];
    ritual: SeenRitual;
    /** Only those with `seen` in `HUTS`, or all with Eagle's Eye. Slots as their owner counts. */
    huts: SeenHut[];
    /** Empty without Eagle's Eye. */
    lodges: SeenLodge[];
  };
}>;

/** What everyone sees of a circle. Which creature comes only shows once the circle glows. */
export interface SeenRitual {
  stones: number;
  dancing: boolean;
  coming: { summon: SummonType; comesIn: number } | null;
}

function seenRitual({ stones, rite }: DeepReadonly<Ritual>): SeenRitual {
  const comesIn = rite?.comesIn ?? null;
  const coming = rite === null || comesIn === null ? null : { summon: rite.summon, comesIn };
  return { stones, dancing: rite !== null && coming === null, coming };
}

/** What everyone sees of a hut. Nothing about its price, timer or helper. */
export interface SeenHut {
  type: HutType;
  slot: number;
  /** These four as in `Hut`. */
  infusion: ElementType | null;
  stage: number;
  struck: number[];
  rained: number[];
  /** Whether Long Arms makes it reach further. */
  longArms: boolean;
}

function budsAtWork({ tree, units }: DeepReadonly<PlayerState>): BudId[] {
  if (!units.some(isFollower)) return [];
  return BUD_IDS.filter((id) => BUDS[id].seen && hasBud({ tree }, id));
}

/** What Eagle's Eye shows of a lodge. */
export type SeenLodge = Pick<Lodge, 'type' | 'level' | 'infusion'> & { slot: number };

function seenHuts(owner: DeepReadonly<Economy>, all: boolean): SeenHut[] {
  return owner.buildings.flatMap((building, slot) => {
    if (building === null || isLodge(building)) return [];
    const { type, infusion, stage, struck, rained } = building;
    const longArms = HUTS[type].reach !== null && hasBud(owner, 'longArms');
    if (!all && !HUTS[type].seen) return [];
    const marks = { struck: [...struck], rained: [...rained] };
    return [{ type, slot, infusion, stage, ...marks, longArms }];
  });
}

function seenLodges({ buildings }: DeepReadonly<Economy>): SeenLodge[] {
  return buildings.flatMap((building, slot) => {
    if (building === null || !isLodge(building)) return [];
    const { type, level, infusion } = building;
    return [{ type, level, infusion, slot }];
  });
}

/** A live view: it changes with the state, so copy anything you need to keep. */
export function viewFor(state: DeepReadonly<SimState>, player: PlayerId): PlayerView {
  const own = state.players[player];
  const opponent = player === 0 ? 1 : 0;
  const enemy = state.players[opponent];
  const { choice } = state;
  const seesAll = hasBud(own, 'eaglesEye');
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
      tree: own.tree,
      buildings: own.buildings,
      reforged: own.reforged,
      orders: own.orders,
      placing: own.placing,
      spots: own.spots,
      ritual: own.ritual,
      champion: own.champion,
      baseHealth: own.baseHealth,
      baseEmbers: own.baseEmbers,
      units: own.units,
      burning: own.burning,
    },
    enemy: {
      baseHealth: enemy.baseHealth,
      baseEmbers: enemy.baseEmbers,
      units: enemy.units,
      boughs: eachElement((element) => budsOn(enemy, element)),
      budsAtWork: budsAtWork(enemy),
      atWork: enemy.tree.atWork,
      wallAt: enemy.tree.wallAt,
      lightning: enemy.tree.lightning,
      champion: {
        growth: enemy.champion.growth,
        powers: enemy.champion.powers,
        form: enemy.champion.form,
      },
      burning: enemy.burning,
      spots: enemy.spots,
      ritual: seenRitual(enemy.ritual),
      huts: seenHuts(enemy, seesAll),
      lodges: seesAll ? seenLodges(enemy) : [],
    },
  };
}

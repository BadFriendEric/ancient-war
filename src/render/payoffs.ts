import {
  type ChampionForm,
  CLOUD,
  type ElementType,
  type HutType,
  isGiant,
  isLodge,
  isSummon,
  type PlayerId,
  type PlayerView,
  type SummonType,
} from '../sim';
import { EMERGES } from './championShape';

/** Something that built up goes off, and both players should stop and look. */
export type Payoff =
  /** An egg opens. The beast begins at the castle, and `slot` is where its nest stands. */
  | { kind: 'hatch'; player: PlayerId; slot: number | null; size: number }
  /** A beast at this distance from its castle breathes fire. */
  | { kind: 'breath'; player: PlayerId; at: number }
  /** Someone thrown by a Sky Sling comes down. */
  | { kind: 'land'; player: PlayerId; at: number; heavy: boolean }
  /** A giant stands up beside the road. */
  | { kind: 'wake'; player: PlayerId; slot: number }
  /** One of its blows lands. */
  | { kind: 'blow'; player: PlayerId; slot: number }
  /** A cloud leaves its village and begins to cross the valley. */
  | { kind: 'storm'; player: PlayerId; slot: number; infusion: ElementType | null }
  /** Someone answers a dance, and arrives at this distance from their owner's castle. */
  | { kind: 'summon'; player: PlayerId; summon: SummonType; at: number }
  /** A champion takes up its relic. `id` is `null`, and `at` is 0, while it is away. */
  | { kind: 'relic'; player: PlayerId; form: ChampionForm; id: number | null; at: number }
  /** It begins to change, and gathers its power. */
  | { kind: 'transform'; player: PlayerId; form: ChampionForm; id: number | null; at: number }
  /** It stands there in its new form. If it is away, that is how it returns. */
  | { kind: 'formed'; player: PlayerId; form: ChampionForm; id: number | null; at: number }
  /** A great wave runs along the road, from this distance from its castle. */
  | { kind: 'wave'; player: PlayerId; at: number }
  /** A mammoth runs from one place to another. Both are seen from its castle. */
  | { kind: 'charge'; player: PlayerId; at: number; to: number }
  /** A Thunderbird strikes at this distance from its castle. */
  | { kind: 'dive'; player: PlayerId; id: number; at: number }
  /** A Magma Golem falls, and small ones stand up from its stones. */
  | { kind: 'breaks'; player: PlayerId; at: number }
  /** Its lightning hits a unit of this player, at this distance from their castle. */
  | { kind: 'strike'; player: PlayerId; at: number; isGiant: boolean };

/** What has to be remembered of a tick to notice what happened in the next one. */
export interface PayoffMemory {
  /** Everyone in the air, by player and ID. */
  flying: ReadonlySet<string>;
  /** How long each beast still waits for its fire, by player and ID. */
  beasts: ReadonlyMap<string, number>;
  /** What could be seen of each hut, by player, slot and type. */
  stages: ReadonlyMap<string, number>;
  /** Where everyone was, by player and ID. */
  units: ReadonlyMap<string, { at: number; isGiant: boolean }>;
  /** How far each champion is on its way to a form, and how long it waits for its power. */
  champions: readonly [Champion, Champion];
  /** Whom the latest storm of each hut has struck, by player, slot and type. */
  struck: ReadonlyMap<string, ReadonlySet<number>>;
}

interface Champion {
  step: number;
  untilPower: number;
}

interface Seen {
  player: PlayerId;
  type: HutType;
  slot: number;
  infusion: ElementType | null;
  stage: number;
  struck: readonly number[];
}

function hutsOf({ own, enemy }: PlayerView): Seen[] {
  const yours = own.buildings.flatMap((building, slot): Seen[] =>
    building === null || isLodge(building) ? [] : [{ ...building, player: 0, slot }],
  );
  return [...yours, ...enemy.huts.map((hut) => ({ player: 1 as const, ...hut }))];
}

const keyOf = ({ player, slot, type }: Seen): string => `${player}-${slot}-${type}`;

function unitsOf({ own, enemy }: PlayerView) {
  const sides: [PlayerId, PlayerView['own']['units']][] = [
    [0, own.units],
    [1, enemy.units],
  ];
  return sides.flatMap(([player, units]) =>
    units.map((unit) => ({ player, key: `${player}-${unit.id}`, unit })),
  );
}

function beastsOf(view: PlayerView) {
  return unitsOf(view).flatMap(({ player, key, unit: { progress, beast } }) =>
    beast === null ? [] : [{ player, key, progress, beast }],
  );
}

const championIn = ({ units }: PlayerView['own'] | PlayerView['enemy']) =>
  units.find(({ type }) => type === 'champion');

/** Nothing, a relic, gathering its power, and its new form. */
const STEPS = [null, 'relic', 'transform', 'formed'] as const;

function championOf(side: PlayerView['own'] | PlayerView['enemy']): Champion {
  const { form } = side.champion;
  const unit = championIn(side);
  const isGathering = (unit?.transforming ?? 0) > EMERGES;
  const step = form === null ? 0 : !form.transformed ? 1 : isGathering ? 2 : 3;
  return { step, untilPower: unit?.ticksUntilPower ?? 0 };
}

function powerOf(
  form: ChampionForm,
  player: PlayerId,
  { id, progress, powerAt }: PlayerView['own']['units'][number],
): Payoff[] {
  if (form === 'tideShaman') return [{ kind: 'wave', player, at: progress }];
  if (form === 'mammothRider') return [{ kind: 'charge', player, at: powerAt, to: progress }];
  return form === 'thunderbird' ? [{ kind: 'dive', player, id, at: powerAt }] : [];
}

/** What a champion does besides fighting. */
function formPayoffs(before: PayoffMemory, view: PlayerView): Payoff[] {
  return ([0, 1] as const).flatMap((player): Payoff[] => {
    const side = player === 0 ? view.own : view.enemy;
    const was = before.champions[player];
    const now = championOf(side);
    const unit = championIn(side);
    const { form } = side.champion;
    const at = unit?.progress ?? 0;
    const kind = now.step > was.step ? STEPS[now.step] : null;
    const golem = side.units.find(
      ({ id, type }) => type === 'smallGolem' && !before.units.has(`${player}-${id}`),
    );
    return [
      ...(kind && form ? [{ kind, player, form: form.type, id: unit?.id ?? null, at }] : []),
      ...(was.step === 3 && now.untilPower > was.untilPower && unit && form
        ? powerOf(form.type, player, unit)
        : []),
      ...(golem ? [{ kind: 'breaks' as const, player, at: golem.progress }] : []),
    ];
  });
}

export function rememberPayoffs(view: PlayerView): PayoffMemory {
  return {
    flying: new Set(unitsOf(view).flatMap(({ key, unit }) => (unit.landsIn === null ? [] : [key]))),
    beasts: new Map(beastsOf(view).map(({ key, beast }) => [key, beast.ticksUntilBreath])),
    stages: new Map(hutsOf(view).map((hut) => [keyOf(hut), hut.stage])),
    units: new Map(
      unitsOf(view).map(({ key, unit: { progress, type } }) => [
        key,
        { at: progress, isGiant: isGiant(type) },
      ]),
    ),
    champions: [championOf(view.own), championOf(view.enemy)],
    struck: new Map(hutsOf(view).map((hut) => [keyOf(hut), new Set(hut.struck)])),
  };
}

/** What went off since the tick before. */
export function payoffs(before: PayoffMemory, view: PlayerView): Payoff[] {
  /** Nests whose egg is a new one. */
  const opened = hutsOf(view).filter(
    (hut) => hut.type === 'beastNest' && hut.stage < (before.stages.get(keyOf(hut)) ?? 0),
  );
  const giants = hutsOf(view).flatMap((hut): Payoff[] => {
    const { type, player, slot, stage } = hut;
    if (type !== 'sleepingGiant' || stage <= (before.stages.get(keyOf(hut)) ?? 0)) return [];
    return [{ kind: stage === 1 ? 'wake' : 'blow', player, slot }];
  });
  const storms = hutsOf(view).flatMap((hut): Payoff[] => {
    const { type, player, slot, infusion, stage } = hut;
    if (type !== 'thunderhead' || stage !== CLOUD.crossing) return [];
    const begins = before.stages.get(keyOf(hut)) !== CLOUD.crossing;
    return begins ? [{ kind: 'storm', player, slot, infusion }] : [];
  });
  const strikes = hutsOf(view).flatMap((hut): Payoff[] => {
    const known = before.struck.get(keyOf(hut));
    const player = hut.player === 0 ? 1 : 0;
    return hut.struck.flatMap((id): Payoff[] => {
      // Whoever fell is no longer in view, so this is where they were.
      const unit = before.units.get(`${player}-${id}`);
      return known?.has(id) === true || !unit ? [] : [{ kind: 'strike', player, ...unit }];
    });
  });
  const beasts = beastsOf(view).flatMap(({ player, key, progress, beast }): Payoff[] => {
    const waited = before.beasts.get(key);
    if (waited === undefined) {
      const nest = opened.findIndex((egg) => egg.player === player);
      const [egg] = nest === -1 ? [] : opened.splice(nest, 1);
      return [{ kind: 'hatch', player, slot: egg?.slot ?? null, size: beast.size }];
    }
    return beast.ticksUntilBreath > waited ? [{ kind: 'breath', player, at: progress }] : [];
  });
  const landed = unitsOf(view).flatMap(({ player, key, unit }): Payoff[] =>
    unit.landsIn === null && before.flying.has(key)
      ? [{ kind: 'land', player, at: unit.progress, heavy: unit.type === 'armored' }]
      : [],
  );
  const called = unitsOf(view).flatMap(({ player, key, unit: { type, progress } }): Payoff[] =>
    isSummon(type) && !before.units.has(key)
      ? [{ kind: 'summon', player, summon: type, at: progress }]
      : [],
  );
  return [
    ...formPayoffs(before, view),
    ...called,
    ...giants,
    ...storms,
    ...strikes,
    ...landed,
    ...beasts,
  ];
}

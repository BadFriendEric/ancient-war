import {
  type DeepReadonly,
  type ElementType,
  experienceIn,
  GIFTS,
  isGiant,
  isLodge,
  losesTo,
  type PlayerView,
  type Power,
  type Rules,
} from '../sim';

/** `flash` is for a single moment. `soft` is for what works all the time while units fight. */
export type Glow = 'flash' | 'soft';

/** `at` is where its name can stand: above a building, or above one of your units. */
export interface PowerMoment {
  glow: Glow;
  at?: { slot: number } | { progress: number };
}

/** What has to be remembered of a tick to notice what the next one changes. */
export interface PowerMemory {
  clock: number;
  /** How often each lodge has sent out units. */
  sent: (number | null)[];
  units: Map<number, { health: number; attacks: number }>;
  /** How many steps of learning all gatherers have taken. */
  steps: number;
  gatherers: number;
  reforged: number;
}

export function remember({ clock, own }: PlayerView, rules: DeepReadonly<Rules>): PowerMemory {
  return {
    clock,
    sent: own.buildings.map((one) => (one !== null && isLodge(one) ? one.sent : null)),
    units: new Map(own.units.map(({ id, health, attacks }) => [id, { health, attacks }])),
    steps: own.gatherers.reduce((sum, { learned, ...gatherer }) => {
      const skilled = Object.keys(gatherer.experience).filter(
        (element) =>
          experienceIn({ learned, ...gatherer }, element as ElementType) >=
          rules.gatherers.skilledAt,
      ).length;
      return sum + skilled + learned.length;
    }, 0),
    gatherers: own.gatherers.length,
    reforged: own.reforged,
  };
}

/** Which of your powers did something on this tick, in the order you chose them. */
export function powerGlows(
  before: PowerMemory,
  view: PlayerView,
  rules: DeepReadonly<Rules>,
): (PowerMoment | null)[] {
  const now = remember(view, rules);
  return view.own.champion.powers.map((power) => glowOf(power, before, now, view, rules));
}

function glowOf(
  power: DeepReadonly<Power>,
  before: PowerMemory,
  now: PowerMemory,
  { own, enemy, clock }: PlayerView,
  rules: DeepReadonly<Rules>,
): PowerMoment | null {
  if (power.kind === 'wildCard') {
    const worked = {
      earlyWisdom: now.steps > before.steps,
      sixthSoul: now.gatherers > before.gatherers && now.gatherers > rules.gatherers.most,
      reforge: now.reforged > before.reforged,
    }[power.card];
    return worked ? { glow: 'flash' } : null;
  }
  const { element } = power;
  if (power.kind === 'order') {
    const landed = own.spots.filter((spot) => spot.element === element && spot.landsAt <= clock);
    if (landed.length === 0) return null;
    return { glow: landed.some(({ landsAt }) => landsAt > before.clock) ? 'flash' : 'soft' };
  }
  if (power.form === 'twinBirth') {
    const { twinEvery } = rules.devotions;
    const slot = own.buildings.findIndex((one, i) => {
      if (one === null || !isLodge(one) || rules.units[one.type].element !== element) return false;
      const sent = before.sent[i];
      return sent !== null && sent !== undefined && one.sent > sent && one.sent % twinEvery === 0;
    });
    return slot === -1 ? null : { glow: 'flash', at: { slot } };
  }

  const some = (changed: (was: { health: number; attacks: number }, is: Fighter) => boolean) =>
    own.units.find((unit) => {
      const was = before.units.get(unit.id);
      if (was === undefined || isGiant(unit.type)) return false;
      return rules.units[unit.type].element === element && changed(was, unit);
    });
  const hurt = () => some((was, is) => is.health < was.health);
  const fights = () => some((was, is) => is.attacks > was.attacks);
  if (power.form === 'unbowed') {
    const rival = losesTo(element);
    const meets = enemy.units.some(
      ({ type }) => !isGiant(type) && rules.units[type].element === rival,
    );
    return meets ? softAt(hurt()) : null;
  }
  const gift = GIFTS[element];
  const works =
    gift === 'stoneSkin'
      ? hurt()
      : gift === 'wellspring'
        ? some((was, is) => is.health > was.health)
        : fights();
  return softAt(works);
}

const softAt = (unit: Fighter | undefined): PowerMoment | null =>
  unit === undefined ? null : { glow: 'soft', at: { progress: unit.progress } };

type Fighter = PlayerView['own']['units'][number];

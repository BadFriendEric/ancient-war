import type { ChampionForm, ChampionStrength, CombatantType, DeepReadonly, Rules } from '../sim';

/** What a usual champion holds once its owner has bought a relic. */
export const RELICS = {
  tideShaman: 'tideStaff',
  magmaGolem: 'burningFists',
  mammothRider: 'greatLance',
  thunderbird: 'lightningSpears',
} as const satisfies Record<ChampionForm, string>;
export type Relic = (typeof RELICS)[ChampionForm];

/**
 * Everything on the road that has pictures of its own. `awakened` is the usual champion after the last
 * Ascension. In styles that haven't drawn it, it looks like before.
 */
export type Shape = CombatantType | Relic | ChampionForm | 'awakened';

/**
 * For this many of its last ticks, a transformation shows the new form. Before that, you see the
 * champion with its relic, which roars and glows.
 */
export const EMERGES = 16;

/** Whether a champion has grown at every Ascension, so that it stays as it is for the rest of the match. */
export const hasAwakened = (
  { growth }: DeepReadonly<Pick<ChampionStrength, 'growth'>>,
  { ascensions: { times } }: DeepReadonly<Pick<Rules, 'ascensions'>>,
): boolean =>
  // The first one doesn't make it grow.
  times.length > 1 && growth >= times.length - 1;

/** What someone looks like in the army of a player with this champion. */
export function shapeFor(
  { type, transforming = 0 }: { readonly type: CombatantType; readonly transforming?: number },
  champion: DeepReadonly<ChampionStrength>,
  rules: DeepReadonly<Pick<Rules, 'ascensions'>>,
): Shape {
  const { form } = champion;
  if (type !== 'champion') return type;
  if (!form) return hasAwakened(champion, rules) ? 'awakened' : type;
  return form.transformed && transforming <= EMERGES ? form.type : RELICS[form.type];
}

/** How far it has gathered its power, from 0 to 1, or `null` if it isn't about to change. */
export function gathering(transforming: number, whole: number, alpha: number): number | null {
  if (transforming <= EMERGES || whole <= EMERGES) return null;
  return Math.min(1, Math.max(0, (whole - transforming + alpha) / (whole - EMERGES)));
}

/** How far the new form has risen, from 0 to 1, or `null` if it stands there already. */
export function emerging(transforming: number, alpha: number): number | null {
  if (transforming === 0 || transforming > EMERGES) return null;
  return Math.min(0.999, Math.max(0, (EMERGES - transforming + alpha) / EMERGES));
}

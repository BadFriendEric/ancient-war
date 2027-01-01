import { type DeepReadonly, giftsOf, LANE_LENGTH, type Rules, TICK_RATE } from '../../sim';
import type { Snapshot } from '../effects/moments';
import { infusionNumbers } from '../infusionNumbers';
import type { SoundName } from './sounds';
import type { Cue } from './soundPlan';

/** Stone that breaks off is heard from this share of all of it. Less is too small to notice. */
const ENOUGH = 0.5;

/** What gifts do during a fight: someone ablaze, a Gust, and stone that closes and breaks off. */
export function giftCues(
  before: readonly [Snapshot, Snapshot],
  now: readonly [Snapshot, Snapshot],
  rules: DeepReadonly<Rules>,
): Cue[] {
  const { embers, rootedPercent, rootedMost } = infusionNumbers(rules);
  const covered = Math.ceil(rootedMost / Math.max(1, rootedPercent)) * TICK_RATE;
  return ([0, 1] as const).flatMap((player) => {
    const known = new Map(before[player].units.map((unit) => [unit.id, unit]));
    return now[player].units.flatMap((unit): Cue[] => {
      const was = known.get(unit.id);
      if (was === undefined) return [];
      const share = unit.progress / LANE_LENGTH;
      const at = player === 0 ? share : 1 - share;
      const cue = (sound: SoundName, by: number): Cue => ({ sound, theirs: by === 1, at });
      const cues: Cue[] = [];
      const isAblaze = (count = 0) => count >= embers.length;
      // Whoever set it on fire did this.
      if (isAblaze(unit.embers?.count) && !isAblaze(was.embers?.count)) {
        cues.push(cue('blaze', 1 - player));
      }
      if (unit.gust > was.gust) cues.push(cue('gustStarts', player));
      const closes = was.stood < covered && unit.stood >= covered;
      const breaks = was.stood >= covered * ENOUGH && unit.stood === 0;
      if ((closes || breaks) && giftsOf(was, before[player].strength, rules).includes('rooted')) {
        cues.push(cue(closes ? 'stoneCloses' : 'stoneBreaks', player));
      }
      return cues;
    });
  });
}

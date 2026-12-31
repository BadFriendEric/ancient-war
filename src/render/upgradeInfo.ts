import type { DeepReadonly, Rules, UpgradeId } from '../sim';

export const UPGRADE_NAMES: Record<UpgradeId, string> = {
  gathering: 'Gathering',
  damage: 'Damage',
  learning: 'Teaching',
  healing: 'Healing',
  building: 'Building',
  health: 'Health',
  walking: 'Walking',
  marching: 'Marching',
};

/** What an upgrade does, in two short lines. */
export function upgradeEffect(id: UpgradeId, { evolving }: DeepReadonly<Rules>): [string, string] {
  const percent = evolving.percent[id];
  switch (id) {
    case 'gathering':
      return ['This one', `Fire +${percent}%`];
    case 'damage':
      return ['Your units', `hit +${percent}%`];
    case 'learning':
      return ['Others', `learn +${percent}%`];
    case 'healing':
      return ['Units heal', `${percent}% a sec.`];
    case 'building':
      return ['Costs', `${percent}% less`];
    case 'health':
      return ['Your units', `+${percent}%`];
    case 'walking':
      return ['Gatherers', percent === 100 ? 'at once' : `+${percent}% fast`];
    case 'marching':
      return ['Your units', `+${percent}% fast`];
  }
}

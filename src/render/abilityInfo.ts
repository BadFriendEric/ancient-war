import type { GameObjects, Scene } from 'phaser';
import {
  type Ability,
  type DeepReadonly,
  ELEMENTS,
  heavyStrikeDamage,
  type PlayerView,
  rallyPercent,
  type Rules,
} from '../sim';

interface AbilityInfo {
  name: string;
  color: number;
  /** What it does, without numbers. */
  summary: string;
  pro: string;
  con: string;
  /** Shown when it is ready but would do nothing. */
  unusable: string;
}

export const ABILITY_INFO: Record<Ability, AbilityInfo> = {
  heavyStrike: {
    name: 'Heavy Strike',
    color: 0xf08a3c,
    summary: 'Hits every enemy nearby',
    pro: 'Grows with Fighter levels',
    con: 'Needs enemies close by',
    unusable: 'No enemy near',
  },
  rally: {
    name: 'Rally',
    color: 0x5fc46b,
    summary: 'Heals units nearby',
    pro: 'Grows with Commander levels',
    con: 'Does not heal your champion',
    unusable: 'No one to heal',
  },
  warChest: {
    name: 'War Chest',
    color: 0xf0c04a,
    summary: 'Gives elements at once',
    pro: 'Works without your champion',
    con: 'No help in the fight right now',
    unusable: '',
  },
};

/** What the ability does at your champion's current levels, in a few words. */
export function abilityEffect(
  ability: Ability,
  own: PlayerView['own'],
  rules: DeepReadonly<Rules>,
): string {
  switch (ability) {
    case 'heavyStrike':
      return `${heavyStrikeDamage(own, rules)} damage`;
    case 'rally':
      return `Heals ${rallyPercent(own, rules)}%`;
    case 'warChest': {
      const { warChest } = rules.abilities;
      const amount = warChest.fire;
      if (ELEMENTS.every((element) => warChest[element] === amount)) {
        return `+${amount} of each element`;
      }
      return `+${ELEMENTS.reduce((sum, element) => sum + warChest[element], 0)} elements`;
    }
  }
}

export function addAbilityIcon(scene: Scene, ability: Ability): GameObjects.Shape {
  const { color } = ABILITY_INFO[ability];
  switch (ability) {
    case 'heavyStrike':
      return scene.add.star(0, 0, 8, 14, 34, color);
    case 'rally':
      // A cross.
      return scene.add.polygon(
        0,
        0,
        [
          20, 0, 40, 0, 40, 20, 60, 20, 60, 40, 40, 40, 40, 60, 20, 60, 20, 40, 0, 40, 0, 20, 20,
          20,
        ],
        color,
      );
    case 'warChest':
      return scene.add.rectangle(0, 0, 66, 46, color).setStrokeStyle(6, 0x8a6a1c);
  }
}

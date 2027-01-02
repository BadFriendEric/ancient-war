import type { Scene } from 'phaser';
import type { DeepReadonly, PlayerView, Rules } from '../../sim';
import { isCalm } from '../effects/calm';
import type { Selection } from '../placeOptions';
import { DrumPlan } from './drumPlan';
import { sounds } from './SoundEngine';
import { SOUNDS } from './sounds';
import { SoundPlan } from './soundPlan';

/** What a scene says when a player taps something that isn't possible now. */
export const NOT_POSSIBLE = 'not-possible';
/** How loud the largest sounds are in the calm version. */
const CALM = 0.6;

/** Lets you hear one match. */
export class MatchSounds {
  readonly #plan = new SoundPlan();
  readonly #drums = new DrumPlan();
  #selected = '';

  constructor(scene: Scene) {
    const refuse = () => {
      sounds.tap('notPossible');
    };
    scene.events.on(NOT_POSSIBLE, refuse);
    scene.events.once('shutdown', () => scene.events.off(NOT_POSSIBLE, refuse));
  }

  /** Call after every tick. */
  recordTick(view: PlayerView, rules: DeepReadonly<Rules>): void {
    for (const cue of this.#plan.record(view, rules)) {
      const isSoft = isCalm() && SOUNDS[cue.sound].size === 'large';
      sounds.play(cue, isSoft ? CALM : 1);
    }
    this.#drums.record(view, this.#plan.moments);
  }

  /** Call every frame. */
  update(selected: Selection, isPaused: boolean): void {
    const now = nameOf(selected);
    // What the game selects by itself is heard too, because it asks you to do something.
    if (now !== this.#selected && now !== '') {
      const isSomeone = selected?.kind === 'gatherer' || selected?.kind === 'guest';
      sounds.tap(isSomeone ? 'gathererChosen' : 'placeChosen');
    }
    this.#selected = now;
    sounds.update(isPaused, this.#drums.tension);
  }

  /** `hasWon` is `null` if nobody has. */
  result(hasWon: boolean | null): void {
    sounds.tap(hasWon === true ? 'victory' : 'defeat');
  }
}

function nameOf(selected: Selection): string {
  if (selected === null) return '';
  switch (selected.kind) {
    case 'place':
      return `place ${selected.place}`;
    case 'summon':
      return `summon ${selected.summon}`;
    case 'tree':
      return `tree ${selected.bud ?? ''}`;
    case 'power':
      return `power ${selected.index}`;
    case 'gatherer':
      return `gatherer ${selected.id}`;
    default:
      return selected.kind;
  }
}

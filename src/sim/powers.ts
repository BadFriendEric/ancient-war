import type { Form, Power, WildCard } from './data/ascensions';
import type { ElementType } from './data/elements';
import type { DeepReadonly } from './state';

/** Whoever has chosen powers. Everyone may know them. */
type Chosen = DeepReadonly<{ powers: Power[] }>;

/** Whether all units of this element have this lasting gift. */
export function isDevoted({ powers }: Chosen, form: Form, element: ElementType): boolean {
  return powers.some(
    (power) => power.kind === 'devotion' && power.form === form && power.element === element,
  );
}

export function hasWildCard({ powers }: Chosen, card: WildCard): boolean {
  return powers.some((power) => power.kind === 'wildCard' && power.card === card);
}

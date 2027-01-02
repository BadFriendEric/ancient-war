import {
  canApply,
  CHAMPION_FORMS,
  type ChampionForm,
  championStats,
  type Command,
  createRng,
  type DeepReadonly,
  type Elements,
  type ElementType,
  FORM_ELEMENTS,
  formCost,
  formsOpenAt,
  nextInt,
  type PlayerView,
  type Rules,
  TICK_RATE,
} from '../sim';

/** Any number, so that these rolls are unlike the others. */
const FORM_SEED = 0x510e527f;
/** It waits for up to so long after relics open, so that not every match is the same. */
const LATEST = 60;
/** It first builds so many buildings. */
const BUILT_FIRST = 5;
/** Below this share of its health, the champion is worth saving with a transformation. */
const WEAK = 0.45;
/** Without that, it doesn't wait longer than this, in ticks of match time after relics opened. */
const PATIENCE = 100 * TICK_RATE;

export interface FormPlan {
  form: ChampionForm;
  /** How long after relics open it begins to want one, in ticks. */
  after: number;
}

/** The form that suits its element, or else any. */
export function formPlan(seed: number, style: ElementType | null): FormPlan {
  const rng = createRng(seed ^ FORM_SEED);
  const any = CHAMPION_FORMS[nextInt(rng, CHAMPION_FORMS.length)] ?? 'magmaGolem';
  const own = CHAMPION_FORMS.find((form) => FORM_ELEMENTS[form] === style);
  return { form: own ?? any, after: nextInt(rng, LATEST + 1) * TICK_RATE };
}

/** Buys the next step towards its form. `cost` is what it should save for if it can't pay yet. */
export function nextForm(
  view: PlayerView,
  { form, after }: FormPlan,
  rules: DeepReadonly<Rules>,
): { command: Command; cost: Elements | null } | null {
  const { own, clock } = view;
  const { champion } = own;
  const since = clock - formsOpenAt(rules);
  if (since < after || champion.form?.transformed === true) return null;
  if (own.buildings.filter((building) => building !== null).length < BUILT_FIRST) return null;
  const command: Command = { type: 'takeForm', form: champion.form?.type ?? form };
  const cost = formCost(command.form, champion, rules);
  if (!canApply(view, command, rules)) {
    // Everything else comes first while there is room to build.
    return own.buildings.includes(null) ? null : { command, cost };
  }
  if (champion.form === null) return { command, cost: null };
  // Full health is worth most when it is about to fall.
  const onRoad = own.units.find(({ type }) => type === 'champion');
  const { health } = championStats(champion, rules);
  const isWeak = onRoad !== undefined && onRoad.health < health * WEAK;
  return isWeak || since > PATIENCE ? { command, cost: null } : null;
}

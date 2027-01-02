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
/** How many buildings it wants before the relic, and before the transformation. */
const BUILT_FIRST = { relic: 2, form: 4 };
/** Below this share of its health, the champion is worth saving with a transformation. */
const WEAK = 0.45;
/** Without that, it transforms at this time at the latest, in ticks after relics opened. */
const PATIENCE = 200 * TICK_RATE;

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
  const first = champion.form === null ? BUILT_FIRST.relic : BUILT_FIRST.form;
  if (own.buildings.filter((building) => building !== null).length < first) return null;
  const command: Command = { type: 'takeForm', form: champion.form?.type ?? form };
  const cost = formCost(command.form, champion, rules);
  if (!canApply(view, command, rules)) return { command, cost };
  if (champion.form === null) return { command, cost: null };
  // Full health is worth most when it is about to fall.
  const onRoad = own.units.find(({ type }) => type === 'champion');
  const { health } = championStats(champion, rules);
  const isWeak = onRoad !== undefined && onRoad.health < health * WEAK;
  return isWeak || since > PATIENCE ? { command, cost: null } : null;
}

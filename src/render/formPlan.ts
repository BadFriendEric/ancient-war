import {
  CHAMPION_FORMS,
  type ChampionForm,
  canApply,
  championStats,
  type Command,
  type DeepReadonly,
  ELEMENTS,
  type ElementType,
  FORM_ELEMENTS,
  formCost,
  formsOpenAt,
  isNextForm,
  LANE_LENGTH,
  leadingElements,
  type PlayerView,
  type Rules,
  shapeOf,
  TICK_RATE,
} from '../sim';
import { formatClock } from './format';
import type { Point } from './map';
import { ELEMENT_NAMES } from './names';

export const FORM_NAMES: Record<ChampionForm, string> = {
  magmaGolem: 'Magma Golem',
  tideShaman: 'Tide Shaman',
  mammothRider: 'Mammoth Rider',
  thunderbird: 'Thunderbird',
};
export const RELIC_NAMES: Record<ChampionForm, string> = {
  magmaGolem: 'Burning Fists',
  tideShaman: 'Tide Staff',
  mammothRider: 'Great Lance',
  thunderbird: 'Lightning Spears',
};

/** One of the two steps of a form. */
export interface FormPart {
  form: ChampionForm;
  part: 'relic' | 'form';
}

export interface Banner {
  form: ChampionForm;
  element: ElementType;
  /** How much of its next step you have saved, from 0 to 1. */
  share: number;
}

/** What the champion's lodge shows without a tap. */
export interface LodgePlan {
  /** Whether relics can be bought, so its eyes are open. */
  awake: boolean;
  /** One for everything you could save for. None once your champion has its form. */
  banners: Banner[];
  /** How many steps you have bought. */
  step: number;
  /** Whether you can buy something now. */
  canBuy: boolean;
  /** What stands above the lodge: what comes next, and how close you are. `null` once it is done. */
  goal: { words: string; element: ElementType; have: number; need: number } | null;
  /** What your champion has become, which changes the lodge. */
  shape: ChampionForm | null;
}

const awakeAt = ({ clock }: Pick<PlayerView, 'clock'>, rules: DeepReadonly<Rules>): boolean =>
  clock >= formsOpenAt(rules);

function shareOf({ own }: PlayerView, form: ChampionForm, rules: DeepReadonly<Rules>): number {
  const element = FORM_ELEMENTS[form];
  const need = formCost(form, own.champion, rules)[element];
  return need === 0 ? 1 : Math.min(1, own.resources[element] / need);
}

export function lodgePlan(view: PlayerView, rules: DeepReadonly<Rules>): LodgePlan {
  const { champion } = view.own;
  const awake = awakeAt(view, rules);
  const banners = CHAMPION_FORMS.filter((form) => isNextForm(champion, form)).map((form) => ({
    form,
    element: FORM_ELEMENTS[form],
    share: shareOf(view, form, rules),
  }));
  // The one you are closest to, which changes only as you save.
  const [closest] = [...banners].sort((a, b) => b.share - a.share);
  const words = champion.form === null ? 'Relic' : 'Form';
  return {
    awake,
    banners,
    step: champion.form === null ? 0 : champion.form.transformed ? 2 : 1,
    canBuy: awake && banners.some(({ share }) => share === 1),
    goal: closest
      ? {
          words,
          element: closest.element,
          have: Math.floor(view.own.resources[closest.element]),
          need: formCost(closest.form, champion, rules)[closest.element],
        }
      : null,
    shape: shapeOf(champion),
  };
}

/** Right of the lodge. Your powers, what you have saved and the fight stay free. */
export const FORM_PANEL = { left: 222, right: 984, top: 338, bottom: 610 } as const;
/** Below it, left of your powers: what explains a step, with the button that buys it. */
export const FORM_TEXT = { left: 8, right: 738, top: 614, bottom: 716 } as const;
/** Below the tiles: the element of the champion, and what your gatherers brought in. */
export const CHAMPION_FACTS = { left: 236, y: 591, amounts: 590, apart: 98 } as const;
export const FORM_TILE = { width: 182, height: 108 };
/** The relic is below, and what grows out of it above. */
const TILES = { first: 97, apart: 189, form: 62, relic: 180 };

export type TileState =
  /** You have it. */
  | 'owned'
  /** You can buy it now. */
  | 'ready'
  /** You save for it. */
  | 'saving'
  /** It needs its relic, or more time. */
  | 'later'
  /** Your champion has chosen another form. */
  | 'gone';

export interface FormTile extends FormPart, Point {
  element: ElementType;
  name: string;
  state: TileState;
  share: number;
}

const nameOf = ({ form, part }: FormPart): string =>
  part === 'relic' ? RELIC_NAMES[form] : FORM_NAMES[form];

function stateOf(
  { form, part }: FormPart,
  view: PlayerView,
  rules: DeepReadonly<Rules>,
): TileState {
  const { champion } = view.own;
  const taken = champion.form;
  if (taken && taken.type !== form) return 'gone';
  if (taken && (part === 'relic' || taken.transformed)) return 'owned';
  if (!awakeAt(view, rules) || (part === 'form' && !taken)) return 'later';
  return shareOf(view, form, rules) === 1 ? 'ready' : 'saving';
}

/** Everything a champion can become, one column for each form. */
export function formTiles(view: PlayerView, rules: DeepReadonly<Rules>): FormTile[] {
  return CHAMPION_FORMS.flatMap((form, i) =>
    (['form', 'relic'] as const).map((part): FormTile => {
      const state = stateOf({ form, part }, view, rules);
      const isNext = state === 'ready' || state === 'saving';
      return {
        form,
        part,
        x: FORM_PANEL.left + TILES.first + i * TILES.apart,
        y: FORM_PANEL.top + TILES[part],
        element: FORM_ELEMENTS[form],
        name: nameOf({ form, part }),
        state,
        share: state === 'owned' ? 1 : isNext ? shareOf(view, form, rules) : 0,
      };
    }),
  );
}

/** Which tile a tap on the panel means. */
export function tappedForm({ x, y }: Point, tiles: readonly FormTile[]): FormPart | null {
  const { width, height } = FORM_TILE;
  const tile = tiles.find(
    (one) => Math.abs(one.x - x) <= width / 2 + 4 && Math.abs(one.y - y) <= height / 2 + 4,
  );
  return tile ? { form: tile.form, part: tile.part } : null;
}

export interface FormText {
  title: string;
  /** What it costs, or why it can't be bought. */
  note: string;
  lines: string[];
  /** The button, also while you still save for it. */
  buy: {
    command: Command;
    possible: boolean;
    element: ElementType;
    have: number;
    need: number;
    words: string;
  } | null;
}

/** What you read about first: the next step of your form, or what you can pay for. */
export function firstPart(view: PlayerView, rules: DeepReadonly<Rules>): FormPart | null {
  const tiles = formTiles(view, rules);
  const ready = tiles.filter(({ state }) => state === 'ready');
  const mine = tiles.find(({ state }) => state === 'owned');
  const [next] =
    ready.length === 1 ? ready : tiles.filter(({ state }) => state === 'saving' && mine);
  const one = next ?? mine;
  return one ? { form: one.form, part: one.part } : null;
}

export function formText(
  read: FormPart | null,
  view: PlayerView,
  rules: DeepReadonly<Rules>,
): FormText {
  const opensIn = formsOpenAt(rules) - view.clock;
  if (read === null) {
    return {
      title: 'Your champion’s forms',
      note: opensIn > 0 ? `Open in ${formatClock(opensIn)}` : 'Tap one to read about it',
      lines: [
        'First a relic, then a new form. Choose one: it stays for the whole match.',
        `Your champion now: ${championFacts(view, rules).strength}.`,
      ],
      buy: null,
    };
  }
  const { form, part } = read;
  const state = stateOf(read, view, rules);
  const element = FORM_ELEMENTS[form];
  const { relicPrice, formPrice } = rules.forms;
  const price = part === 'relic' ? relicPrice : formPrice;
  const isNext = state === 'ready' || state === 'saving';
  const need = isNext ? formCost(form, view.own.champion, rules)[element] : price;
  const command: Command = { type: 'takeForm', form };
  const waits = opensIn > 0 && part === 'relic' ? `, opens in ${formatClock(opensIn)}` : '';
  const notes: Record<TileState, string> = {
    owned: part === 'relic' ? 'In your champion’s hands' : 'Your champion’s form',
    ready: part === 'relic' ? 'Works at once' : 'Takes 2 s, then full health',
    saving: part === 'relic' ? 'Works at once' : 'Takes 2 s, then full health',
    later:
      part === 'relic'
        ? `${price} ${ELEMENT_NAMES[element]}${waits}`
        : `Needs the ${RELIC_NAMES[form]}`,
    gone: 'You chose another form',
  };
  const seconds = Math.round((10 * rules.forms.transformTicks) / TICK_RATE) / 10;
  return {
    title: nameOf(read),
    note: notes[state].replace('2 s', `${seconds} s`),
    lines: (part === 'relic' ? relicLines : formLines)(form, rules),
    buy: isNext
      ? {
          command,
          possible: canApply(view, command, rules),
          element,
          have: Math.floor(view.own.resources[element]),
          need,
          words: part === 'relic' ? 'Take it' : 'Transform',
        }
      : null,
  };
}

const share = (distance: number): string => `${Math.round((100 * distance) / LANE_LENGTH)}%`;

function relicLines(form: ChampionForm, { forms }: DeepReadonly<Rules>): string[] {
  if (form === 'magmaGolem') return ['Each hit also leaves an ember that keeps burning.'];
  if (form === 'mammothRider') {
    return [`Each hit strikes up to ${forms.mammothRider.lanceTargets} enemies at once.`];
  }
  if (form === 'thunderbird') {
    return [
      `Fights from behind your front line, and strikes over ${share(forms.thunderbird.spearRange)} of the road.`,
    ];
  }
  const { staffPercent } = forms.tideShaman;
  const much = staffPercent === 100 ? 'as much' : `${staffPercent}%`;
  return [
    `Each hit also heals the most wounded friend nearby, by ${much} ${staffPercent === 100 ? 'as it hurts' : 'of its damage'}.`,
  ];
}

function formLines(form: ChampionForm, { forms }: DeepReadonly<Rules>): string[] {
  const more = (percent: number) => `${percent >= 100 ? '+' : ''}${percent - 100}% health`;
  if (form === 'tideShaman') {
    const { healthPercent, waveTicks, wavePush } = forms.tideShaman;
    return [
      `Fights from the back line. ${more(healthPercent)}.`,
      `Every ${Math.round(waveTicks / TICK_RATE)}\u00a0s, a wave carries your army forward and enemies back by ${share(wavePush)}.`,
    ];
  }
  if (form === 'mammothRider') {
    const { healthPercent, chargeTicks, riders } = forms.mammothRider;
    return [
      `${more(healthPercent)}. Every ${Math.round(chargeTicks / TICK_RATE)}\u00a0s, it charges, throws enemies back, and takes ${riders} friends along.`,
    ];
  }
  if (form === 'thunderbird') {
    const { healthPercent, diveTicks } = forms.thunderbird;
    return [
      `Front lines can’t reach it. Dives at their back line every ${Math.round(diveTicks / TICK_RATE)}\u00a0s. ${more(healthPercent)}.`,
    ];
  }
  const { attackPercent, pieces } = forms.magmaGolem;
  return [
    `Slow${attackPercent < 100 ? ', with weaker blows' : ''}. The ground burns where it stands.`,
    `When it falls, it breaks into ${pieces} small golems that fight on.`,
  ];
}

/** How strong your champion is, and what your gatherers brought in. */
export interface ChampionFacts {
  element: string;
  strength: string;
  gathered: { element: ElementType; amount: number; share: number }[];
}

export function championFacts(
  { own: { champion, gathered } }: PlayerView,
  rules: DeepReadonly<Rules>,
): ChampionFacts {
  const { health, attack } = championStats(champion, rules);
  const leaders = leadingElements(gathered);
  const names = leaders.map((element) => ELEMENT_NAMES[element]).join(' or ');
  const most = Math.max(1, ...ELEMENTS.map((element) => gathered[element]));
  return {
    element: leaders.length > 2 || names === '' ? 'No element yet' : `Your element: ${names}`,
    strength: `${health} health, ${attack} damage`,
    gathered: ELEMENTS.map((element) => ({
      element,
      amount: Math.floor(gathered[element] / 100),
      share: gathered[element] / most,
    })),
  };
}

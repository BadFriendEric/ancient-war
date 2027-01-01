import type { GameObjects, Scene } from 'phaser';
import {
  canApply,
  type Command,
  type DeepReadonly,
  type ElementType,
  isHealing,
  type PlayerView,
  type Power,
  powerId,
  type Rules,
  TICK_RATE,
} from '../sim';
import { PALETTES } from './drawings/drawFigure';
import { isCalm } from './effects/calm';
import { colorOf } from './effects/clash/Brush';
import { formatClock, formatSeconds } from './format';
import { placePosition, type Point, POWER_ROW, roadPosition } from './map';
import { POWER_NAMES, powerElement } from './powerInfo';
import { type PowerMemory, type PowerMoment, powerGlows, remember } from './powerMoments';
import { addPowerSymbol, setPowerSymbol } from './powerSymbol';
import type { RisingText } from './RisingText';
import { COLORS, outlinedTextStyle, textStyle } from './style';
import { TapOrHold } from './TapOrHold';

/** The purple of wild cards, which have no element. */
const WILD = 0xb98cff;
/** Above the dusk of a Command, below pop-ups. */
const DEPTH = 0.25;
const GLOW_MS = 1100;
/** A name appears where its power works, but at most this often, or nobody would read it. */
const NAME_EVERY = 20 * TICK_RATE;
/** From a plot or the feet of a unit up to the name. */
const NAME_UP = { slot: 40, unit: 100 };
/** How bright what always works can get, so that it stays calm. */
const SOFT = 0.5;
const SIZE = { order: 0.95, lasting: 1.15, grows: 0.3 };
/** Beside the symbol of a Command stands whether it is ready. */
const SYMBOL = { order: -58, lasting: 0, y: -17 };
const STATUS_X = 24;

interface Slot {
  container: GameObjects.Container;
  light: GameObjects.Rectangle;
  back: GameObjects.Rectangle;
  symbol: GameObjects.Image;
  name: GameObjects.Text;
  status: GameObjects.Text;
  glow: number;
  flashes: boolean;
  /** Match time until which its name doesn't appear again. */
  quietUntil: number;
}

/**
 * All your powers, for the rest of the match, and the time until the next Ascension. Commands are
 * buttons. Tapping any other power explains it, and so does holding a Command.
 */
export class PowerRow {
  readonly #slots: Slot[];
  readonly #next: GameObjects.Text;
  readonly #touch: TapOrHold;
  readonly #rising: RisingText;
  #view: PlayerView | null = null;
  #usable: boolean[] = [];
  #memory: PowerMemory | null = null;

  constructor(
    scene: Scene,
    rising: RisingText,
    give: (command: Command) => void,
    explain: (index: number) => void,
  ) {
    this.#rising = rising;
    this.#next = scene.add
      .text(POWER_ROW.right, POWER_ROW.y - 26, '', outlinedTextStyle(24))
      .setOrigin(1, 0.5);
    this.#touch = new TapOrHold(
      scene,
      (index) => {
        const power = this.#view?.own.champion.powers[index];
        if (power?.kind === 'order' && this.#usable[index] === true) {
          give({ type: 'giveOrder', element: power.element });
        } else if (power !== undefined) explain(index);
      },
      explain,
    );
    this.#slots = Array.from({ length: POWER_ROW.most }, (_, index) => {
      const box = () =>
        scene.add.rectangle(0, 0, POWER_ROW.width, POWER_ROW.height, COLORS.button).setRounded(16);
      const light = box();
      const back = box().setInteractive({ useHandCursor: true });
      const symbol = addPowerSymbol(scene);
      const name = scene.add.text(0, 30, '', textStyle(24)).setOrigin(0.5);
      const status = scene.add.text(STATUS_X, SYMBOL.y, '', textStyle(24)).setOrigin(0.5);
      this.#touch.watch(back, index);
      const container = scene.add
        .container(0, 0, [light, back, symbol, name, status])
        .setDepth(DEPTH);
      return {
        container,
        light,
        back,
        symbol,
        name,
        status,
        glow: 0,
        flashes: false,
        quietUntil: 0,
      };
    });
  }

  /** Call after every tick, to notice which powers did something. */
  recordTick(view: PlayerView, rules: DeepReadonly<Rules>): void {
    const { powers } = view.own.champion;
    if (powers.length === 0) return;
    if (this.#memory !== null) {
      powerGlows(this.#memory, view, rules).forEach((moment, i) => {
        this.#light(i, moment);
        this.#name(i, moment, view);
      });
    }
    this.#memory = remember(view, rules);
  }

  /** So that you learn the symbol by playing. */
  #name(index: number, moment: PowerMoment | null, { own, clock }: PlayerView): void {
    const slot = this.#slots[index];
    const power = own.champion.powers[index];
    if (!slot || !power || moment?.at === undefined || clock < slot.quietUntil) return;
    slot.quietUntil = clock + NAME_EVERY;
    const name = `${POWER_NAMES[powerId(power)]}!`;
    this.#rising.show(name, placeOf(moment.at), COLORS.highlightText, 'word');
  }

  #light(index: number, moment: PowerMoment | null): void {
    const slot = this.#slots[index];
    if (slot === undefined || moment === null) return;
    if (moment.glow === 'flash') {
      slot.glow = 1;
      slot.flashes = true;
    } else if (slot.glow < SOFT) {
      slot.glow = SOFT;
      slot.flashes = false;
    }
  }

  /** `chosen` is the power explained now, and `elapsed` play time in milliseconds. */
  update(
    view: PlayerView,
    rules: DeepReadonly<Rules>,
    playing: boolean,
    chosen: number | null,
    elapsed: number,
  ): void {
    this.#view = view;
    this.#touch.update();
    const next = rules.ascensions.times.find((time) => time > view.clock);
    this.#next.setText(
      next === undefined ? '' : `Next Ascension in ${formatClock(next - view.clock)}`,
    );
    const { powers } = view.own.champion;
    this.#slots.forEach((slot, index) => {
      const power = powers[index];
      slot.container.setVisible(power !== undefined);
      if (power === undefined) return;
      const { right, y, width, height, gap } = POWER_ROW;
      slot.container.setPosition(right - width / 2 - index * (width + gap), y + height / 2);
      slot.glow = Math.max(0, slot.glow - elapsed / GLOW_MS);
      this.#usable[index] = this.#show(slot, power, view, rules, playing, chosen === index);
    });
  }

  /** Returns whether it is a Command that can be used now. */
  #show(
    { light, back, symbol, name, status: label, glow, flashes }: Slot,
    power: DeepReadonly<Power>,
    view: PlayerView,
    rules: DeepReadonly<Rules>,
    playing: boolean,
    chosen: boolean,
  ): boolean {
    const element = powerElement(power);
    const border = element === null ? WILD : colorOf(PALETTES[element].glow[1]);
    const status = power.kind === 'order' ? orderStatus(power.element, view, rules, playing) : null;
    const grown = flashes && !isCalm() ? 1 + SIZE.grows * glow : 1;
    setPowerSymbol(symbol, power, (status === null ? SIZE.lasting : SIZE.order) * grown);
    symbol
      .setPosition(status === null ? SYMBOL.lasting : SYMBOL.order, SYMBOL.y)
      .setAlpha(status === null || status.bright ? 1 : 0.6);
    name.setText(POWER_NAMES[powerId(power)]);
    label.setText(status?.text ?? '');
    back
      .setFillStyle(status?.color ?? COLORS.shade, status === null ? 0.8 : 1)
      .setStrokeStyle(
        chosen ? 6 : 4,
        chosen ? 0xffffff : border,
        status?.bright === false ? 0.5 : 1,
      );
    light
      .setSize(POWER_ROW.width + 16, POWER_ROW.height + 16)
      .setRounded(22)
      .setFillStyle(border)
      .setAlpha(glow * 0.9);
    return status?.usable === true;
  }
}

function placeOf(at: NonNullable<PowerMoment['at']>): Point {
  if ('slot' in at) {
    const { x, y } = placePosition(at.slot);
    return { x, y: y - NAME_UP.slot };
  }
  const { x, y } = roadPosition(0, at.progress);
  return { x, y: y - NAME_UP.unit };
}

interface Status {
  text: string;
  color: number;
  bright: boolean;
  usable: boolean;
}

function orderStatus(
  element: ElementType,
  view: PlayerView,
  rules: DeepReadonly<Rules>,
  playing: boolean,
): Status {
  const { placing, orders } = view.own;
  if (placing?.element === element) {
    const text = `${placing.spotsLeft} left`;
    return { text, color: COLORS.placing, bright: true, usable: false };
  }
  if (playing && canApply(view, { type: 'giveOrder', element }, rules)) {
    return { text: 'Tap to use', color: COLORS.ready, bright: true, usable: true };
  }
  const waits = orders.find((order) => order.element === element)?.ticksUntilReady ?? 0;
  const text =
    waits > 0
      ? formatSeconds(waits)
      : placing !== null
        ? 'Wait'
        : isHealing(element)
          ? 'No units'
          : 'No enemy';
  return { text, color: COLORS.button, bright: false, usable: false };
}

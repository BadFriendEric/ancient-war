import { type GameObjects, Input, type Scene } from 'phaser';
import {
  type ChampionStrength,
  type Command,
  type DeepReadonly,
  type PlayerId,
  type PlayerView,
  type Power,
  POWER_KINDS,
  powerId,
  type PowerKind,
  type Rules,
} from '../sim';
import { choicesRisen, phaseProgress } from './ascensionTiming';
import { isCalm } from './effects/calm';
import { addIcon, setIcon } from './landArt';
import {
  addPowerIcon,
  KIND_NAMES,
  POWER_NAMES,
  powerColor,
  powerEffect,
  powerElement,
} from './powerInfo';
import { COLORS, PLAYER_COLORS, textStyle } from './style';

const PANEL_TOP = 412;
const CARD = { y: 472, width: 390, height: 244, gap: 20 };
const BAR = { y: 463, width: 1210 };
/** So that a tap meant for a normal button does not choose a card. */
const TAP_DELAY_MS = 400;
/** Above everything that can be tapped, such as the calm switch. */
const BLOCKER_DEPTH = 1.2;
const CHOSEN = { fill: 0x51431f, border: 10 };
const HEADING_COLOR = '#b8bfcc';
/** Large, so that you see at once whom a card helps. */
const SYMBOL_SCALE = 2.4;

type ChoiceView = NonNullable<PlayerView['choice']>;

interface Card {
  container: GameObjects.Container;
  background: GameObjects.Rectangle;
  /** What kind of power it is, or who chose it. */
  heading: GameObjects.Text;
  /** The element that the power belongs to. */
  element: GameObjects.Image;
  /** A simple picture of what it does. */
  picture: GameObjects.Shape | null;
  name: GameObjects.Text;
  effect: GameObjects.Text;
  /** What the picture shows now. */
  shown: string;
}

/**
 * The lower half of an Ascension: the choices rise at the end of the clash, can be changed until
 * time runs out, and then show what both players chose. Also stops all taps during the clash.
 */
export class AscensionChoice {
  readonly #scene: Scene;
  readonly #screen: GameObjects.Container;
  /** Stops every tap during the clash. */
  readonly #blocker: GameObjects.Rectangle;
  /** What rises from below. */
  readonly #panel: GameObjects.Container;
  readonly #title: GameObjects.Text;
  readonly #timer: GameObjects.Rectangle;
  readonly #cards: Card[];
  /** When the choices began to appear. */
  #openedAt: number | null = null;

  constructor(scene: Scene, send: (command: Command) => void) {
    this.#scene = scene;
    // Unseen, because the scene behind it has its own light. Keeps taps from the buttons underneath.
    const shade = scene.add.rectangle(640, 360, 1280, 720, COLORS.shade, 0).setInteractive();
    this.#title = scene.add.text(640, 436, '', textStyle(34)).setOrigin(0.5);
    this.#timer = scene.add.rectangle(640, BAR.y, BAR.width, 8, COLORS.highlight);
    this.#cards = POWER_KINDS.map((kind) => this.#createCard(kind, send));
    this.#panel = scene.add.container(0, 0, [
      scene.add.rectangle(0, PANEL_TOP, 1280, 720 - PANEL_TOP, COLORS.shade).setOrigin(0),
      this.#title,
      this.#timer,
      ...this.#cards.map(({ container }) => container),
    ]);
    this.#screen = scene.add.container(0, 0, [shade, this.#panel]).setDepth(1).setVisible(false);
    this.#blocker = scene.add
      .rectangle(640, 360, 1280, 720, COLORS.shade, 0)
      .setInteractive()
      .setDepth(BLOCKER_DEPTH)
      .setVisible(false);
  }

  update(view: PlayerView, rules: DeepReadonly<Rules>, alpha: number): void {
    const { choice } = view;
    this.#screen.setVisible(choice !== null);
    this.#blocker.setVisible(choice?.phase === 'clash');
    const risen = choice === null ? 0 : choicesRisen(choice, rules, alpha);
    this.#panel.setVisible(risen > 0);
    if (choice === null || risen === 0) {
      this.#openedAt = null;
      return;
    }
    this.#openedAt ??= this.#scene.time.now;
    // Fast at first, then slower. The calm version fades in without moving.
    const below = isCalm() ? 0 : (1 - risen) * (1 - risen) * (720 - PANEL_TOP);
    this.#panel.setY(below).setAlpha(isCalm() ? risen : 1);
    if (choice.phase === 'reveal') this.#showReveal(choice, view.enemy.champion, rules);
    else {
      this.#showChoosing(choice, view, rules);
      const left = choice.phase === 'clash' ? 1 : 1 - phaseProgress(choice, rules, alpha);
      this.#timer.setVisible(true).setScale(left, 1);
    }
  }

  #showChoosing(
    { ascension, offered, own }: ChoiceView,
    view: PlayerView,
    rules: DeepReadonly<Rules>,
  ): void {
    const news = ascension === 0 ? 'Your champion arrives' : 'Both champions grow stronger';
    this.#title.setText(
      own === null
        ? `${news}. Choose one:`
        : `You chose ${POWER_NAMES[powerId(own)]}. You can still change it.`,
    );
    this.#layOut(POWER_KINDS.length);
    // It grows before you can use anything.
    const champion = grown(view.own.champion, ascension);
    POWER_KINDS.forEach((kind, index) => {
      const card = this.#cards[index];
      if (card === undefined) return;
      const power = offered[kind];
      this.#showPower(card, power, champion, rules);
      const chosen = own?.kind === kind;
      card.heading
        .setText(chosen ? '\u2713 Your choice' : KIND_NAMES[kind])
        .setColor(chosen ? COLORS.highlightText : HEADING_COLOR);
      card.background
        .setFillStyle(chosen ? CHOSEN.fill : COLORS.button)
        .setStrokeStyle(chosen ? CHOSEN.border : 4, powerColor(power));
      // Still easy to read, because you can change your mind.
      card.container.setAlpha(own === null || chosen ? 1 : 0.65);
    });
  }

  /** Both choices side by side. */
  #showReveal(
    { ascension, own, enemy }: ChoiceView,
    champion: DeepReadonly<ChampionStrength>,
    rules: DeepReadonly<Rules>,
  ): void {
    this.#title.setText('Both have chosen');
    this.#timer.setVisible(false);
    this.#layOut(2);
    const show = (card: Card | undefined, power: Power | null, player: PlayerId): void => {
      if (card === undefined || power === null) return;
      this.#showPower(card, power, grown(champion, ascension), rules);
      card.heading.setText(player === 0 ? 'You' : 'Enemy').setColor(HEADING_COLOR);
      card.background.setFillStyle(COLORS.button).setStrokeStyle(8, PLAYER_COLORS[player]);
      card.container.setAlpha(1);
    };
    show(this.#cards[0], own, 0);
    show(this.#cards[1], enemy, 1);
  }

  /** Centres this many cards and hides the rest. */
  #layOut(count: number): void {
    const step = CARD.width + CARD.gap;
    this.#cards.forEach(({ container }, index) => {
      container.setVisible(index < count).setX(640 + (index - (count - 1) / 2) * step);
    });
  }

  #showPower(
    card: Card,
    power: Power,
    champion: DeepReadonly<ChampionStrength>,
    rules: DeepReadonly<Rules>,
  ): void {
    const element = powerElement(power);
    const id = powerId(power);
    const shown = `${id} ${element ?? ''}`;
    if (card.shown !== shown) {
      card.shown = shown;
      card.picture?.destroy();
      card.picture = addPowerIcon(this.#scene, power).setPosition(element === null ? 0 : 52, 80);
      card.container.add(card.picture);
      if (element !== null) setIcon(card.element, element);
      card.element.setVisible(element !== null);
    }
    card.name.setText(POWER_NAMES[id]);
    card.effect.setText(powerEffect(power, champion, rules));
  }

  /** Positions are relative to the top centre of the card. */
  #createCard(kind: PowerKind, send: (command: Command) => void): Card {
    const scene = this.#scene;
    const text = (y: number, size: number, color?: string) =>
      scene.add
        .text(0, y, '', {
          ...textStyle(size, color),
          align: 'center',
          wordWrap: { width: CARD.width - 24 },
        })
        .setOrigin(0.5, 0);
    const background = scene.add
      .rectangle(0, CARD.height / 2, CARD.width - 8, CARD.height - 8, COLORS.button)
      .setInteractive({ useHandCursor: true });
    const element = addIcon(scene, 'fire').setPosition(-52, 80);
    const card: Card = {
      container: scene.add.container(0, CARD.y),
      background,
      heading: text(10, 24, HEADING_COLOR),
      element: element.setScale(element.scale * SYMBOL_SCALE),
      picture: null,
      name: text(120, 34, COLORS.highlightText),
      effect: text(166, 26),
      shown: '',
    };
    const { container, heading, name, effect } = card;
    container.add([background, heading, element, name, effect]);
    background.on(Input.Events.GAMEOBJECT_POINTER_DOWN, () => {
      if (this.#openedAt === null || scene.time.now - this.#openedAt < TAP_DELAY_MS) return;
      send({ type: 'choosePower', kind });
    });
    return card;
  }
}

/** The champion after this Ascension. It arrives at the first one, and grows at all others. */
function grown(
  { growth, powers }: DeepReadonly<ChampionStrength>,
  ascension: number,
): DeepReadonly<ChampionStrength> {
  return { growth: ascension === 0 ? growth : growth + 1, powers };
}

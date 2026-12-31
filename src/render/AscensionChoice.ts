import { type GameObjects, Input, type Scene } from 'phaser';
import {
  type ChampionStrength,
  type Command,
  type DeepReadonly,
  type PlayerId,
  type PlayerView,
  type Power,
  POWER_KINDS,
  type Rules,
} from '../sim';
import { addPowerIcon, KIND_NAMES, POWER_INFO, powerEffect } from './powerInfo';
import { COLORS, PLAYER_COLORS, textStyle } from './style';

const PANEL_TOP = 412;
const CARD = { y: 472, width: 390, height: 244, gap: 20 };
const BAR = { y: 463, width: 1210 };
/** So that a tap meant for a normal button does not choose a card. */
const TAP_DELAY_MS = 400;

type ChoiceView = NonNullable<PlayerView['choice']>;

interface Card {
  container: GameObjects.Container;
  background: GameObjects.Rectangle;
  /** What kind of power it is, or who chose it. */
  heading: GameObjects.Text;
  icon: GameObjects.Shape | null;
  name: GameObjects.Text;
  effect: GameObjects.Text;
  summary: GameObjects.Text;
  pro: GameObjects.Text;
  con: GameObjects.Text;
  power: Power | null;
}

/** Covers the lower half during an Ascension, while both players choose a power. */
export class AscensionChoice {
  readonly #scene: Scene;
  readonly #screen: GameObjects.Container;
  readonly #title: GameObjects.Text;
  readonly #timer: GameObjects.Rectangle;
  readonly #cards: Card[];
  #openedAt: number | null = null;

  constructor(scene: Scene, send: (command: Command) => void) {
    this.#scene = scene;
    // Unseen, because the scene behind it has its own light. Keeps taps from the buttons underneath.
    const shade = scene.add.rectangle(640, 360, 1280, 720, COLORS.shade, 0).setInteractive();
    this.#title = scene.add.text(640, 436, '', textStyle(34)).setOrigin(0.5);
    this.#timer = scene.add.rectangle(640, BAR.y, BAR.width, 8, COLORS.highlight);
    this.#cards = POWER_KINDS.map(() => this.#createCard(send));
    this.#screen = scene.add
      .container(0, 0, [
        shade,
        scene.add.rectangle(0, PANEL_TOP, 1280, 720 - PANEL_TOP, COLORS.shade).setOrigin(0),
        this.#title,
        this.#timer,
        ...this.#cards.map(({ container }) => container),
      ])
      .setDepth(1)
      .setVisible(false);
  }

  update(view: PlayerView, rules: DeepReadonly<Rules>): void {
    const { choice } = view;
    this.#screen.setVisible(choice !== null);
    if (choice === null) {
      this.#openedAt = null;
      return;
    }
    this.#openedAt ??= this.#scene.time.now;
    if (choice.phase === 'choosing') this.#showChoosing(choice, view, rules);
    else this.#showReveal(choice, view.enemy.champion, rules);
  }

  #showChoosing(
    { ascension, offered, own, ticksLeft }: ChoiceView,
    view: PlayerView,
    rules: DeepReadonly<Rules>,
  ): void {
    const news = ascension === 0 ? 'Your champion arrives' : 'Both champions grow stronger';
    this.#title.setText(own === null ? `${news}. Choose one:` : 'Waiting for the enemy');
    this.#timer.setVisible(true).setScale(ticksLeft / rules.ascensions.choiceTicks, 1);
    this.#layOut(POWER_KINDS.length);
    // It grows before you can use anything.
    const champion = grown(view.own.champion, ascension);
    POWER_KINDS.forEach((kind, index) => {
      const card = this.#cards[index];
      if (card === undefined) return;
      const power = offered[kind];
      this.#showPower(card, power, champion, rules);
      const { pro, con, color } = POWER_INFO[power];
      card.heading.setText(KIND_NAMES[kind]);
      card.pro.setText(`+ ${pro}`);
      card.con.setText(`\u2212 ${con}`);
      card.background.setStrokeStyle(own === power ? 8 : 4, color);
      card.container.setAlpha(own === null || own === power ? 1 : 0.35);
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
      card.heading.setText(player === 0 ? 'You' : 'Enemy');
      card.pro.setText('');
      card.con.setText('');
      card.background.setStrokeStyle(8, PLAYER_COLORS[player]);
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
    if (card.power !== power) {
      card.icon?.destroy();
      card.icon = addPowerIcon(this.#scene, power).setPosition(-158, 34).setScale(0.75);
      card.container.add(card.icon);
      card.power = power;
    }
    card.name.setText(POWER_INFO[power].name);
    card.effect.setText(powerEffect(power, champion, rules));
    card.summary.setText(POWER_INFO[power].summary);
  }

  /** Positions are relative to the top centre of the card. */
  #createCard(send: (command: Command) => void): Card {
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
    const card: Card = {
      container: scene.add.container(0, CARD.y),
      background,
      heading: text(8, 24, '#b8bfcc'),
      icon: null,
      name: text(34, 34),
      effect: text(80, 26, COLORS.highlightText),
      summary: text(116, 24),
      pro: text(160, 24, '#8fe39a'),
      con: text(194, 24, '#ff9c8a'),
      power: null,
    };
    const { container, heading, name, effect, summary, pro, con } = card;
    container.add([background, heading, name, effect, summary, pro, con]);
    background.on(Input.Events.GAMEOBJECT_POINTER_DOWN, () => {
      if (this.#openedAt === null || scene.time.now - this.#openedAt < TAP_DELAY_MS) return;
      if (card.power !== null) send({ type: 'choosePower', power: card.power });
    });
    return card;
  }
}

/** The champion after this Ascension. It arrives at the first one, and grows at all others. */
function grown(
  { growth, passives }: DeepReadonly<ChampionStrength>,
  ascension: number,
): DeepReadonly<ChampionStrength> {
  return { growth: ascension === 0 ? growth : growth + 1, passives };
}

import { type GameObjects, Input, type Scene } from 'phaser';
import {
  ABILITIES,
  type Ability,
  type Command,
  type DeepReadonly,
  type PlayerId,
  type PlayerView,
  type Rules,
} from '../sim';
import { ABILITY_INFO, abilityEffect, addAbilityIcon } from './abilityInfo';
import { COLORS, PLAYER_COLORS, textStyle } from './style';

const PANEL_TOP = 412;
const CARD = { y: 474, width: 390, height: 238, gap: 20 };
const BAR = { y: 463, width: 1210 };
/** So that a tap meant for a normal button does not choose a card. */
const TAP_DELAY_MS = 400;

type ChoiceView = NonNullable<PlayerView['choice']>;

interface Card {
  container: GameObjects.Container;
  background: GameObjects.Rectangle;
  owner: GameObjects.Text;
  icons: Record<Ability, GameObjects.Shape>;
  name: GameObjects.Text;
  effect: GameObjects.Text;
  summary: GameObjects.Text;
  pro: GameObjects.Text;
  con: GameObjects.Text;
  ability: Ability | null;
}

/** Stops the game while both players choose an ability, then shows both choices. */
export class AbilityChoice {
  readonly #scene: Scene;
  readonly #screen: GameObjects.Container;
  readonly #title: GameObjects.Text;
  readonly #timer: GameObjects.Rectangle;
  readonly #cards: Card[];
  #openedAt: number | null = null;

  constructor(scene: Scene, send: (command: Command) => void) {
    this.#scene = scene;
    // Interactive, so that taps do not reach the buttons underneath.
    const shade = scene.add.rectangle(640, 360, 1280, 720, COLORS.shade, 0.35).setInteractive();
    this.#title = scene.add.text(640, 436, '', textStyle(34)).setOrigin(0.5);
    this.#timer = scene.add.rectangle(640, BAR.y, BAR.width, 8, COLORS.highlight);
    this.#cards = ABILITIES.map(() => this.#createCard(send));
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
    else this.#showReveal(choice);
  }

  #showChoosing(
    { offered, own, ticksLeft }: ChoiceView,
    view: PlayerView,
    rules: DeepReadonly<Rules>,
  ): void {
    this.#title.setText(own === null ? 'Choose an ability' : 'Waiting for the enemy');
    this.#timer.setVisible(true).setScale(ticksLeft / rules.abilities.choiceTicks, 1);
    this.#layOut(offered.length);
    offered.forEach((ability, index) => {
      const card = this.#cards[index];
      if (card === undefined) return;
      this.#showAbility(card, ability);
      const { pro, con } = ABILITY_INFO[ability];
      card.owner.setText('');
      card.effect.setText(abilityEffect(ability, view.own, rules));
      card.pro.setText(`+ ${pro}`);
      card.con.setText(`\u2212 ${con}`);
      card.background.setStrokeStyle(own === ability ? 8 : 4, ABILITY_INFO[ability].color);
      card.container.setAlpha(own === null || own === ability ? 1 : 0.35);
    });
  }

  /** Both choices side by side. */
  #showReveal({ own, enemy }: ChoiceView): void {
    this.#title.setText('Abilities chosen');
    this.#timer.setVisible(false);
    this.#layOut(2);
    const show = (card: Card | undefined, ability: Ability | null, player: PlayerId): void => {
      if (card === undefined || ability === null) return;
      this.#showAbility(card, ability);
      card.owner.setText(player === 0 ? 'You' : 'Enemy');
      card.effect.setText('');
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

  #showAbility(card: Card, ability: Ability): void {
    card.ability = ability;
    for (const type of ABILITIES) card.icons[type].setVisible(type === ability);
    card.name.setText(ABILITY_INFO[ability].name);
    card.summary.setText(ABILITY_INFO[ability].summary);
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
    const icon = (ability: Ability) =>
      addAbilityIcon(scene, ability).setPosition(-152, 40).setScale(0.75);
    const icons = {
      heavyStrike: icon('heavyStrike'),
      rally: icon('rally'),
      warChest: icon('warChest'),
    };
    const card: Card = {
      container: scene.add.container(0, CARD.y),
      background,
      owner: text(158, 34, COLORS.highlightText),
      icons,
      name: text(12, 34),
      effect: text(58, 28, COLORS.highlightText),
      summary: text(98, 24),
      pro: text(148, 24, '#8fe39a'),
      con: text(184, 24, '#ff9c8a'),
      ability: null,
    };
    const { container, owner, name, effect, summary, pro, con } = card;
    container.add([background, ...Object.values(icons), owner, name, effect, summary, pro, con]);
    background.on(Input.Events.GAMEOBJECT_POINTER_DOWN, () => {
      if (this.#openedAt === null || scene.time.now - this.#openedAt < TAP_DELAY_MS) return;
      if (card.ability !== null) send({ type: 'chooseAbility', ability: card.ability });
    });
    return card;
  }
}

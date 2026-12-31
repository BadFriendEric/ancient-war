import { type GameObjects, Input, type Scene, Textures } from 'phaser';
import {
  type ChampionStrength,
  type Command,
  type DeepReadonly,
  type PlayerView,
  type Power,
  POWER_KINDS,
  powerId,
  type PowerKind,
  type Rules,
} from '../sim';
import { choicesRisen, phaseProgress } from './ascensionTiming';
import { shine } from './drawings/pieces';
import { drawRelic, RELIC, type RelicCard } from './drawings/relics';
import { isCalm } from './effects/calm';
import { POWER_NAMES, relicCard } from './powerInfo';
import { COLORS, PLAYER_COLORS, textStyle } from './style';

const PANEL_TOP = 412;
const PANEL_COLOR = 0x100b18;
const CARDS = { y: PANEL_TOP + 55, step: 410 };
/** At the reveal, each card is below the champion of its player, this far from the middle. */
const BELOW_CHAMPION = 300;
const BAR = { y: PANEL_TOP + 44, width: 1210, height: 6 };
/** So that a tap meant for a normal button does not choose a card. */
const TAP_DELAY_MS = 400;
/** Above everything that can be tapped, such as the calm switch. */
const BLOCKER_DEPTH = 1.2;
/** Room around a card for its horns and the name of its kind. */
const ROOM = { side: 8, up: 32, down: 4 };
/** The moment that a card shows while it holds still. */
const STILL = 0.6;
/** Each card is drawn again this often, never two in one frame. */
const REDRAW_MS = 80;
/** If drawing a card takes longer than this, the device is too slow for cards that move. */
const SLOW_MS = 9;
/** The longer titles are smaller, to keep clear of the horns of a drum. */
const TITLE = { short: 28, long: 24 };
const GLOW = { key: 'relic-glow', size: 600 };

type ChoiceView = NonNullable<PlayerView['choice']>;

interface Card {
  container: GameObjects.Container;
  /** Behind the card that you chose. */
  glow: GameObjects.Image;
  texture: Textures.CanvasTexture | null;
  /** What is drawn on it now, and when that was. */
  shown: string;
  drawnAt: number;
}

interface Drawing {
  card: Card;
  relic: RelicCard;
  /** Which moment of its picture. */
  seconds: number;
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
  /** Above each card at the reveal. */
  readonly #owners: readonly GameObjects.Text[];
  readonly #timer: GameObjects.Rectangle;
  readonly #cards: Card[];
  /** When the choices began to appear. */
  #openedAt: number | null = null;
  /** How long it takes to draw a card, on average. */
  #cost = 0;

  constructor(scene: Scene, send: (command: Command) => void) {
    this.#scene = scene;
    createGlow(scene);
    // Unseen, because the scene behind it has its own light. Keeps taps from the buttons underneath.
    const shade = scene.add.rectangle(640, 360, 1280, 720, COLORS.shade, 0).setInteractive();
    const bold = (x: number, size: number) =>
      scene.add
        .text(x, PANEL_TOP + 22, '', { ...textStyle(size, '#f5ecdd'), fontStyle: 'bold' })
        .setOrigin(0.5);
    this.#title = bold(640, TITLE.short);
    this.#owners = [-1, 1].map((side, player) =>
      bold(640 + side * BELOW_CHAMPION, 28)
        .setText(player === 0 ? 'You' : 'Enemy')
        .setStroke(`#${(PLAYER_COLORS[player] ?? 0).toString(16).padStart(6, '0')}`, 8),
    );
    this.#timer = scene.add.rectangle(640, BAR.y, BAR.width, BAR.height, COLORS.highlight);
    this.#cards = POWER_KINDS.map((kind) => this.#createCard(kind, send));
    this.#panel = scene.add.container(0, 0, [
      scene.add.rectangle(0, PANEL_TOP, 1280, 720 - PANEL_TOP, PANEL_COLOR).setOrigin(0),
      scene.add.rectangle(0, PANEL_TOP, 1280, 3, 0x3a2a4a).setOrigin(0),
      this.#title,
      ...this.#owners,
      this.#timer,
      ...this.#cards.map(({ glow }) => glow),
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
      if (choice === null) this.#openedAt = null;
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
    this.#title.setFontSize(own === null ? TITLE.short : TITLE.long);
    this.#title.setText(
      own === null ? 'Choose one' : `\u2713 ${POWER_NAMES[powerId(own)]}. You can still change it`,
    );
    for (const owner of this.#owners) owner.setVisible(false);
    // It grows before you can use anything.
    const champion = grown(view.own.champion, ascension);
    const last = POWER_KINDS.length - 1;
    const cards = POWER_KINDS.map((kind, i) => ({
      power: offered[kind],
      x: 640 + (i - last / 2) * CARDS.step,
      chosen: own === null ? null : own.kind === kind,
    }));
    this.#showCards(cards, champion, rules);
  }

  /** What each player chose, below their champion. */
  #showReveal(
    { ascension, own, enemy }: ChoiceView,
    champion: DeepReadonly<ChampionStrength>,
    rules: DeepReadonly<Rules>,
  ): void {
    this.#title.setFontSize(TITLE.long).setText('Both have chosen');
    this.#timer.setVisible(false);
    for (const owner of this.#owners) owner.setVisible(true);
    const cards = [own, enemy].flatMap((power, player) =>
      power === null
        ? []
        : [{ power, x: 640 + (player === 0 ? -1 : 1) * BELOW_CHAMPION, chosen: null }],
    );
    this.#showCards(cards, grown(champion, ascension), rules);
  }

  #showCards(
    cards: readonly { power: DeepReadonly<Power>; x: number; chosen: boolean | null }[],
    champion: DeepReadonly<ChampionStrength>,
    rules: DeepReadonly<Rules>,
  ): void {
    const { now } = this.#scene.time;
    const still = isCalm() || this.#cost > SLOW_MS;
    const moving: Drawing[] = [];
    this.#cards.forEach((card, i) => {
      const shown = cards[i];
      card.container.setVisible(shown !== undefined);
      card.glow.setVisible(shown?.chosen === true);
      if (shown === undefined) return;
      const { power, x, chosen } = shown;
      // The chosen one comes forward. The others stay easy to read, because you can change your mind.
      const y = CARDS.y - (chosen === true ? 4 : 0);
      card.container.setPosition(x, y).setAlpha(chosen === false ? 0.6 : 1);
      card.glow.setPosition(x, y + RELIC.height / 2);
      const relic = relicCard(power, champion, rules);
      const content = JSON.stringify(relic);
      const seconds = still ? STILL : now / 1000 + i * 0.4;
      if (card.shown !== content) {
        card.shown = content;
        this.#draw(card, relic, seconds);
      } else if (!still && now - card.drawnAt > REDRAW_MS) moving.push({ card, relic, seconds });
    });
    // Only the one that has waited the longest.
    const [next] = moving.sort((a, b) => a.card.drawnAt - b.card.drawnAt);
    if (next !== undefined) this.#redraw(next);
  }

  #redraw({ card, relic, seconds }: Drawing): void {
    const start = performance.now();
    this.#draw(card, relic, seconds);
    this.#cost += (performance.now() - start - this.#cost) * 0.1;
  }

  #draw(card: Card, relic: RelicCard, seconds: number): void {
    card.drawnAt = this.#scene.time.now;
    if (card.texture === null) return;
    const g = card.texture.getContext();
    card.texture.clear();
    g.save();
    g.translate(ROOM.side, ROOM.up);
    drawRelic(g, relic, seconds);
    g.restore();
    card.texture.refresh();
  }

  /** Positions are relative to the top centre of the card. */
  #createCard(kind: PowerKind, send: (command: Command) => void): Card {
    const scene = this.#scene;
    const { width, height } = RELIC;
    const key = `relic-${kind}`;
    // It stays when a match starts again.
    const texture = scene.textures.exists(key)
      ? scene.textures.get(key)
      : scene.textures.createCanvas(key, width + ROOM.side * 2, height + ROOM.up + ROOM.down);
    const area = scene.add
      .zone(0, height / 2, width, height)
      .setInteractive({ useHandCursor: true })
      .on(Input.Events.GAMEOBJECT_POINTER_DOWN, () => {
        if (this.#openedAt === null || scene.time.now - this.#openedAt < TAP_DELAY_MS) return;
        send({ type: 'choosePower', kind });
      });
    const picture = scene.add.image(-width / 2 - ROOM.side, -ROOM.up, key).setOrigin(0);
    return {
      container: scene.add.container(0, CARDS.y, [picture, area]),
      glow: scene.add.image(0, 0, GLOW.key).setAlpha(0.75),
      texture: texture instanceof Textures.CanvasTexture ? texture : null,
      shown: '',
      drawnAt: 0,
    };
  }
}

function createGlow({ textures }: Scene): void {
  if (textures.exists(GLOW.key)) return;
  const texture = textures.createCanvas(GLOW.key, GLOW.size, GLOW.size);
  if (texture === null) return;
  const middle = GLOW.size / 2;
  shine(texture.getContext(), middle, middle, middle, '#ffd76a', 1);
  texture.refresh();
}

/** The champion after this Ascension. It arrives at the first one, and grows at all others. */
function grown(
  { growth, powers }: DeepReadonly<ChampionStrength>,
  ascension: number,
): DeepReadonly<ChampionStrength> {
  return { growth: ascension === 0 ? growth : growth + 1, powers };
}

import { type GameObjects, type Scene, Textures } from 'phaser';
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
import { drawnStyle } from './fileArt';
import { drawRelic, RELIC, type RelicCard } from './drawings/relics';
import { isCalm } from './effects/calm';
import { POWER_NAMES, powerDetails, powerNow, relicCard } from './powerInfo';
import { prepareRelic, showRelic } from './relicArt';
import { COLORS, PLAYER_COLORS, textStyle } from './style';
import { TapOrHold } from './TapOrHold';
import { wrapText } from './wrapText';

const PANEL_TOP = 412;
const PANEL_COLOR = 0x100b18;
const CARDS = { y: PANEL_TOP + 55, step: 410 };
/** At the reveal, each card is below the champion of its player, this far from the middle. */
const BELOW_CHAMPION = 300;
const BAR = { y: PANEL_TOP + 44, width: 1210, height: 6 };
/** What a card does in detail, above it while you hold it, so that no finger covers it. */
const DETAILS = { width: 640, height: 150, letters: 52 };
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
/** Small enough to keep clear of the horns of a drum. */
const TITLE_SIZE = 24;
/** Texture pixels per game pixel. Those that are drawn again and again have to be quick. */
const sharpness = () => (drawnStyle()?.relics === undefined ? 1 : 1.5);
const GLOW = { key: 'relic-glow', size: 600 };

type ChoiceView = NonNullable<PlayerView['choice']>;

interface Card {
  container: GameObjects.Container;
  /** What reacts to taps. */
  area: GameObjects.Zone;
  /** Behind the card that you chose. */
  glow: GameObjects.Image;
  /** The moving picture behind it, in styles that paint those ahead. */
  moving: GameObjects.Image;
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
  readonly #details: { box: GameObjects.Container; name: GameObjects.Text; text: GameObjects.Text };
  readonly #touch: TapOrHold;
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
    this.#title = bold(640, TITLE_SIZE);
    this.#owners = [-1, 1].map((side, player) =>
      bold(640 + side * BELOW_CHAMPION, 28)
        .setText(player === 0 ? 'You' : 'Enemy')
        .setStroke(`#${(PLAYER_COLORS[player] ?? 0).toString(16).padStart(6, '0')}`, 8),
    );
    this.#timer = scene.add.rectangle(640, BAR.y, BAR.width, BAR.height, COLORS.highlight);
    this.#cards = POWER_KINDS.map((kind) => this.#createCard(kind));
    this.#touch = new TapOrHold(
      scene,
      (index) => {
        const kind = POWER_KINDS[index];
        if (this.#openedAt === null || scene.time.now - this.#openedAt < TAP_DELAY_MS) return;
        if (kind !== undefined) send({ type: 'choosePower', kind });
      },
      () => undefined,
    );
    this.#cards.forEach(({ area }, i) => {
      this.#touch.watch(area, i);
    });
    const name = scene.add.text(0, 30, '', textStyle(28, COLORS.highlightText)).setOrigin(0.5);
    const text = scene.add.text(0, 54, '', { ...textStyle(24), align: 'center' }).setOrigin(0.5, 0);
    const { width, height } = DETAILS;
    const box = scene.add.container(0, PANEL_TOP - height - 8, [
      scene.add
        .rectangle(0, 0, width, height, COLORS.shade, 0.96)
        .setOrigin(0.5, 0)
        .setRounded(16)
        .setStrokeStyle(3, COLORS.highlight),
      name,
      text,
    ]);
    this.#details = { box: box.setVisible(false), name, text };
    this.#panel = scene.add.container(0, 0, [
      scene.add.rectangle(0, PANEL_TOP, 1280, 720 - PANEL_TOP, PANEL_COLOR).setOrigin(0),
      scene.add.rectangle(0, PANEL_TOP, 1280, 3, 0x3a2a4a).setOrigin(0),
      this.#title,
      ...this.#owners,
      this.#timer,
      ...this.#cards.map(({ glow }) => glow),
      ...this.#cards.map(({ container }) => container),
    ]);
    this.#screen = scene.add
      .container(0, 0, [shade, this.#panel, box])
      .setDepth(1)
      .setVisible(false);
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
    if (choice !== null)
      for (const kind of POWER_KINDS) prepareRelic(this.#scene, choice.offered[kind]);
    const risen = choice === null ? 0 : choicesRisen(choice, rules, alpha);
    this.#panel.setVisible(risen > 0);
    this.#showDetails(choice, view, rules);
    if (choice === null || risen === 0) {
      if (choice === null) this.#openedAt = null;
      return;
    }
    this.#openedAt ??= this.#scene.time.now;
    // Fast at first, then slower. The calm version fades in without moving.
    const below = isCalm() ? 0 : (1 - risen) * (1 - risen) * (720 - PANEL_TOP);
    this.#panel.setY(below).setAlpha(isCalm() ? risen : 1);
    if (choice.phase === 'reveal') this.#showReveal(choice, rules);
    else {
      this.#showChoosing(choice, view, rules);
      const left = choice.phase === 'clash' ? 1 : 1 - phaseProgress(choice, rules, alpha);
      this.#timer.setVisible(true).setScale(left, 1);
    }
  }

  #showDetails(choice: ChoiceView | null, { own }: PlayerView, rules: DeepReadonly<Rules>): void {
    const held = this.#touch.update();
    const kind = held === null ? undefined : POWER_KINDS[held];
    const { box, name, text } = this.#details;
    const isShown = choice !== null && choice.phase !== 'reveal' && kind !== undefined;
    box.setVisible(isShown);
    if (!isShown) {
      if (choice?.phase !== 'choosing') this.#touch.cancel();
      return;
    }
    const power = choice.offered[kind];
    const details = powerDetails(power, grown(own.champion, choice.ascension), rules);
    const x = this.#cards[held ?? 0]?.container.x ?? 640;
    const most = 640 - DETAILS.width / 2 - 12;
    box.setX(640 + Math.max(-most, Math.min(most, x - 640)));
    name.setText(POWER_NAMES[powerId(power)]);
    text.setText(wrapText(details, DETAILS.letters));
  }

  #showChoosing({ offered, own }: ChoiceView, view: PlayerView, rules: DeepReadonly<Rules>): void {
    this.#title.setText(
      own === null
        ? 'Choose one, or hold it for details'
        : `\u2713 ${POWER_NAMES[powerId(own)]}. You can still change it`,
    );
    for (const owner of this.#owners) owner.setVisible(false);
    const last = POWER_KINDS.length - 1;
    const cards = POWER_KINDS.map((kind, i) => ({
      power: offered[kind],
      x: 640 + (i - last / 2) * CARDS.step,
      chosen: own === null ? null : own.kind === kind,
      now: powerNow(offered[kind], view, rules),
    }));
    this.#showCards(cards, rules);
  }

  /** What each player chose, below their champion. */
  #showReveal({ own, enemy }: ChoiceView, rules: DeepReadonly<Rules>): void {
    this.#title.setText('Both have chosen');
    this.#timer.setVisible(false);
    for (const owner of this.#owners) owner.setVisible(true);
    const cards = [own, enemy].flatMap((power, player) =>
      power === null
        ? []
        : [{ power, x: 640 + (player === 0 ? -1 : 1) * BELOW_CHAMPION, chosen: null, now: '' }],
    );
    this.#showCards(cards, rules);
  }

  #showCards(
    cards: readonly {
      power: DeepReadonly<Power>;
      x: number;
      chosen: boolean | null;
      now: string;
    }[],
    rules: DeepReadonly<Rules>,
  ): void {
    const { now } = this.#scene.time;
    const calm = isCalm();
    // Pictures that were painted ahead cost nothing, so their card is only drawn once.
    const isPainted = drawnStyle()?.relics !== undefined;
    const still = isPainted || calm || this.#cost > SLOW_MS;
    const moving: Drawing[] = [];
    this.#cards.forEach((card, i) => {
      const shown = cards[i];
      card.container.setVisible(shown !== undefined);
      card.glow.setVisible(shown?.chosen === true);
      if (shown === undefined) return;
      const { power, x, chosen, now: means } = shown;
      // The chosen one comes forward. The others stay easy to read, because you can change your mind.
      const y = CARDS.y - (chosen === true ? 4 : 0);
      card.container.setPosition(x, y).setAlpha(chosen === false ? 0.6 : 1);
      card.glow.setPosition(x, y + RELIC.height / 2);
      const relic = relicCard(power, rules, means);
      const content = JSON.stringify(relic);
      showRelic(card.moving, power, calm ? STILL : now / 1000 + i * 0.4);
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
    g.scale(sharpness(), sharpness());
    g.translate(ROOM.side, ROOM.up);
    const relics = drawnStyle()?.relics;
    if (relics === undefined) drawRelic(g, relic, seconds);
    else relics.paintFrame(g, relic);
    g.restore();
    card.texture.refresh();
  }

  /** Positions are relative to the top centre of the card. */
  #createCard(kind: PowerKind): Card {
    const scene = this.#scene;
    const { width, height } = RELIC;
    const key = `relic-${kind}`;
    // It stays when a match starts again.
    const texture = scene.textures.exists(key)
      ? scene.textures.get(key)
      : scene.textures.createCanvas(
          key,
          (width + ROOM.side * 2) * sharpness(),
          (height + ROOM.up + ROOM.down) * sharpness(),
        );
    const area = scene.add
      .zone(0, height / 2, width, height)
      .setInteractive({ useHandCursor: true });
    const picture = scene.add
      .image(-width / 2 - ROOM.side, -ROOM.up, key)
      .setOrigin(0)
      .setScale(1 / sharpness());
    const moving = scene.add.image(-width / 2, 0, '__DEFAULT').setVisible(false);
    return {
      container: scene.add.container(0, CARDS.y, [moving, picture, area]),
      area,
      glow: scene.add.image(0, 0, GLOW.key).setAlpha(0.75),
      moving,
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

import { type GameObjects, type Scene, TintModes } from 'phaser';
import type {
  ChampionStrength,
  CombatantType,
  DeepReadonly,
  ElementType,
  PlayerId,
  PlayerView,
  Rules,
} from '../../sim';
import { bakePieces, frameAround, frameKey, type Piece } from '../bake';
import { GIFT_EFFECTS, MOST_EMBERS, STONE_STEPS } from '../drawings/fine/giftEffects';
import { CASTLES, type Point } from '../map';
import { isCalm } from './calm';
import type { Effects } from './Effects';
import { type Marks, marksOf } from './giftMarks';

const TEXTURE = 'gift-effects';
/** Texture pixels per game pixel. */
const SHARPNESS = 1.4;
/** What lies behind someone and what lies in front, between them and the next one on the road. */
const LAYERS = {
  ground: -0.000_006,
  back: -0.000_004,
  skin: 0.000_001,
  stone: 0.000_002,
  front: 0.000_003,
  fire: 0.000_004,
};
const STONE = { color: 0x9e9c94, alpha: 0.66 };
/** From the feet up to the top of the head, in game pixels, for the stone that climbs up. */
const TALL: Record<CombatantType, number> = {
  melee: 92,
  ranged: 92,
  armored: 96,
  antiArmor: 100,
  stormcaller: 100,
  ashHound: 62,
  spiritHealer: 96,
  hawkRider: 110,
  ramBearer: 88,
  champion: 130,
  beast: 130,
};
/** How much wider than an ordinary unit everything around them is. */
const WIDE: Partial<Record<CombatantType, number>> = {
  armored: 1.2,
  ashHound: 1.25,
  hawkRider: 1.35,
  ramBearer: 1.7,
  champion: 1.6,
  beast: 2,
};
/** Fire and wind get wider than this, but not taller. */
const TALLEST = 1.2;
/** Rounds each second: fire, wind, and sparks that circle someone. */
const SPEED = { fire: 1, wind: 2, circle: 0.5 };
const CIRCLE = { wide: 34, high: 10, up: 62 };
/** A borrowed gift fades during its last second. */
const FADES = 1;
/** New flames and stones are larger for a moment. */
const POP = { ms: 180, by: 0.3 };
/** In front of the gate of a castle, and how large its flames are. */
const GATE = { down: 24, size: 1.75, depth: 0.000_02 };

const PIECES: Piece[] = GIFT_EFFECTS.flatMap(
  ({ name, count, reach: [left, up, right, down], paint }) =>
    Array.from({ length: count }, (_, i) => ({
      name: frameKey(name, i),
      extent: { left, up, right, down },
      scale: SHARPNESS,
      paint: (g: CanvasRenderingContext2D) => {
        paint(g, i / count);
      },
    })),
);
/** How many pictures each effect has, and where its feet are in them. */
const PLACES = new Map(
  GIFT_EFFECTS.map(({ name, count, reach: [left, up, right, down] }) => {
    const { x, y, width, height } = frameAround({ left, up, right, down }, SHARPNESS);
    return [name, { count, origin: { x: x / width, y: y / height } }];
  }),
);

/** All of it is small, so it is drawn once, for the whole session. */
export function createGiftArt(scene: Scene): void {
  bakePieces(scene, TEXTURE, PIECES);
}

/** Someone as they are drawn in this frame. */
export interface Shown {
  player: PlayerId;
  unit: DeepReadonly<PlayerView['own']['units'][number]>;
  picture: GameObjects.Image;
  /** How much larger than others of its kind it is. */
  size: number;
  /** Where its feet are, with everything that moves it. */
  feet: Point;
  /** Whether the picture wears its gift. */
  worn: boolean;
}

/** What is remembered about someone between two frames. */
interface Past {
  embers: number;
  stone: number;
  /** Since each of them last grew, in milliseconds of play. */
  burns: number;
  grows: number;
  feet: Point;
}

/**
 * Shows what gifts do in a fight, around whoever it happens to. Fire stands on the ground in front,
 * stone grows up the body, and wind circles it, so that they can't be mixed up, even on a phone.
 * Every frame, call `begin`, then `show` for everyone who is drawn, and then `end`.
 */
export class GiftView {
  readonly #scene: Scene;
  readonly #effects: Effects;
  readonly #pictures: GameObjects.Image[] = [];
  readonly #skins: GameObjects.Image[] = [];
  #used = 0;
  #skinned = 0;
  #elapsed = 0;
  /** In seconds of play. */
  #time = 0;
  #before = new Map<string, Past>();
  #now = new Map<string, Past>();

  constructor(scene: Scene, effects: Effects) {
    createGiftArt(scene);
    this.#scene = scene;
    this.#effects = effects;
  }

  /** `elapsed` is play time since the last frame, in milliseconds. */
  begin(elapsed: number): void {
    this.#used = 0;
    this.#skinned = 0;
    this.#elapsed = elapsed;
    // Everything moves slowly in the calm version.
    this.#time += (elapsed / 1000) * (isCalm() ? 0.35 : 1);
    this.#before = this.#now;
    this.#now = new Map();
  }

  end(): void {
    for (const picture of this.#pictures.slice(this.#used)) picture.setVisible(false);
    for (const skin of this.#skins.slice(this.#skinned)) skin.setVisible(false);
  }

  /** `strength` is that of its owner. */
  show(shown: Shown, strength: DeepReadonly<ChampionStrength>, rules: DeepReadonly<Rules>): void {
    const { player, unit, picture, size, feet, worn } = shown;
    const marks = marksOf(unit, worn, strength, rules);
    const past = this.#remember(`${player}-${unit.id}`, marks, feet);
    const wide = (WIDE[unit.type] ?? 1) * size;
    const tall = Math.min(wide, TALLEST * size);
    // Neighbours flicker at different moments.
    const time = this.#time + unit.id * 0.37;
    const at = { ...feet, depth: picture.depth };
    if (marks.slowed) this.#add('mud', at, LAYERS.ground, wide, wide, 0);
    if (marks.gust) this.#wind('gustBack', at, LAYERS.back, wide, tall, time);
    this.#circle(marks.more, at, wide, size, time);
    if (marks.stone > 0) this.#stone(shown, marks.stone, at, wide * popped(past.grows));
    if (marks.gust) this.#wind('gustFront', at, LAYERS.front, wide, tall, time);
    if (marks.embers > 0) this.#burn(marks.embers, at, wide, tall, time, popped(past.burns));
  }

  /** Castles burn in front of their gates. */
  showCastles({ own, enemy }: PlayerView): void {
    [own.baseEmbers, enemy.baseEmbers].forEach((embers, player) => {
      const castle = CASTLES[player];
      if (embers === null || castle === undefined) return;
      const at = { x: castle.x, y: castle.y + GATE.down, depth: GATE.depth };
      const count = Math.min(embers.count, MOST_EMBERS);
      // Nothing behind it: the castle has no room there.
      this.#add(`embers${count}`, at, 0, GATE.size, GATE.size, this.#time * SPEED.fire);
    });
  }

  #remember(key: string, { embers, stone }: Marks, feet: Point): Past {
    const old = this.#before.get(key);
    const since = (grew: boolean, age: number) => (grew ? 0 : age + this.#elapsed);
    const past = {
      embers,
      stone,
      feet,
      burns: since(embers > (old?.embers ?? 0), old?.burns ?? Infinity),
      grows: since(stone > (old?.stone ?? 0), old?.grows ?? Infinity),
    };
    this.#now.set(key, past);
    if (old !== undefined && old.stone > 0 && stone === 0) this.#break(old.feet, old.stone);
    return past;
  }

  /** Whoever walks or is thrown back leaves the stone behind in pieces. */
  #break({ x, y }: Point, stone: number): void {
    const count = isCalm() ? 2 : 3 + stone * 2;
    for (let i = 0; i < count; i++) {
      const side = i % 2 === 0 ? 1 : -1;
      this.#effects.pieces.add({
        picture: 'earth-shard',
        x: x + side * (10 + Math.random() * 16),
        y: y - 8 - Math.random() * stone * 18,
        vx: side * (50 + Math.random() * 110),
        vy: -70 - Math.random() * 90,
        gravity: 560,
        life: 380 + Math.random() * 200,
        from: 1.5,
        to: 0.8,
        aims: true,
      });
    }
  }

  #burn(count: number, at: Spot, wide: number, tall: number, time: number, pop: number): void {
    const shown = Math.min(count, MOST_EMBERS);
    const turn = time * SPEED.fire;
    if (shown === MOST_EMBERS) this.#add('embersBack', at, LAYERS.back, wide, tall * pop, turn);
    this.#add(`embers${shown}`, at, LAYERS.fire, wide, tall * pop, turn);
  }

  #wind(name: string, at: Spot, layer: number, wide: number, tall: number, time: number): void {
    this.#add(name, at, layer, wide, tall, time * SPEED.wind).setAlpha(isCalm() ? 0.75 : 1);
  }

  /** The body turns to stone from its feet up, and stones rise around it. */
  #stone({ unit, picture, size }: Shown, step: number, at: Spot, wide: number): void {
    const { texture, frame, flipX, originX, originY, scaleX, scaleY } = picture;
    const skin = (this.#skins[this.#skinned] ??= this.#scene.add.image(0, 0, texture.key));
    this.#skinned += 1;
    const share = STONE_STEPS[step - 1] ?? 0;
    const feet = originY * frame.height;
    const top = Math.max(0, feet - (TALL[unit.type] * size * share) / Math.abs(scaleY));
    skin
      .setTexture(texture.key, frame.name)
      .setFlipX(flipX)
      .setOrigin(originX, originY)
      .setScale(scaleX, scaleY)
      .setAngle(picture.angle)
      .setPosition(picture.x, picture.y)
      .setDepth(at.depth + LAYERS.skin)
      .setTint(STONE.color)
      .setTintMode(TintModes.FILL)
      .setAlpha(STONE.alpha * picture.alpha)
      .setCrop(0, top, frame.width, frame.height - top)
      .setVisible(true);
    this.#add(`stone${step}`, at, LAYERS.stone, wide, Math.min(wide, TALLEST * size), 0);
  }

  /** A second gift circles someone as two sparks of its element, and a borrowed one as a single spark. */
  #circle(more: Marks['more'], at: Spot, wide: number, size: number, time: number): void {
    const sparks = more.flatMap(({ element, left }) => {
      const alpha = left === null ? 1 : Math.min(1, left / FADES);
      const one: { element: ElementType; alpha: number } = { element, alpha };
      return left === null ? [one, one] : [one];
    });
    sparks.forEach(({ element, alpha }, i) => {
      const turn = (time * SPEED.circle + i / sparks.length) * Math.PI * 2;
      const spot = {
        x: at.x + Math.cos(turn) * CIRCLE.wide * wide,
        y: at.y - CIRCLE.up * size + Math.sin(turn) * CIRCLE.high * wide,
        depth: at.depth,
      };
      const layer = Math.sin(turn) > 0 ? LAYERS.front : LAYERS.back;
      this.#add(`wisp-${element}`, spot, layer, size, size, time).setAlpha(alpha);
    });
  }

  #add(
    name: string,
    { x, y, depth }: Spot,
    layer: number,
    wide: number,
    tall: number,
    turn: number,
  ): GameObjects.Image {
    const { count = 1, origin = { x: 0.5, y: 1 } } = PLACES.get(name) ?? {};
    const picture = (this.#pictures[this.#used] ??= this.#scene.add.image(0, 0, TEXTURE));
    this.#used += 1;
    return picture
      .setFrame(frameKey(name, Math.floor((turn % 1) * count)))
      .setOrigin(origin.x, origin.y)
      .setPosition(x, y)
      .setScale(wide / SHARPNESS, tall / SHARPNESS)
      .setDepth(depth + layer)
      .setAlpha(1)
      .setVisible(true);
  }
}

type Spot = Point & { depth: number };

const popped = (age: number): number =>
  age < POP.ms && !isCalm() ? 1 + POP.by * (1 - age / POP.ms) : 1;

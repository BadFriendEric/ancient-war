import type { GameObjects, Scene } from 'phaser';
import {
  canApply,
  type Command,
  type DeepReadonly,
  type FruitId,
  isFollower,
  isLodge,
  LANE_LENGTH,
  type PlayerId,
  type PlayerView,
  type Rules,
  TICK_RATE,
} from '../sim';
import { BUD_NAMES, colorsOf } from './budInfo';
import { drawFlames, drawStones } from './budShapes';
import type { Spots } from './effects/BattleEffects';
import { isCalm } from './effects/calm';
import {
  drawAncestor,
  drawBeat,
  drawBlood,
  drawBubble,
  drawDrum,
  drawDust,
  drawEcho,
  drawFlood,
  drawFountain,
  drawThunder,
} from './greatBudShapes';
import { type GreatMemory, type GreatMoment, greatMoments, rememberGreat } from './greatBudMoments';
import {
  CASTLES,
  CLIFF_TEXT,
  PLATEAU,
  PLOTS,
  type Point,
  ROAD_WIDTH,
  roadPosition,
  roadSection,
  TREE,
} from './map';
import type { RisingText } from './RisingText';
import { outlinedTextStyle } from './style';
import { TREE_SCALE } from './treePicture';
import { fruitPlace } from './treePlan';

/** In the village, behind the units, in front of them, and above everyone. */
const DEPTH = { village: 0.0031, behind: 0.0151, front: 0.061, sky: 0.237 };
const MS = {
  blood: 750,
  burst: 420,
  rises: 900,
  towers: 800,
  strikes: 520,
  echoes: 1_000,
  /** How long the stones of the wall take to rise and to sink. */
  wall: 380,
  flood: 450,
};
/** Several who fall on the same tick hurry a lodge one after the other, up to this many. */
const COMETS = { most: 3, apart: 110 };
/** Beats of the drums in a second. */
const BEATS = 2.6;
/** From the middle of a plot, and of the enemy's castle. */
const DRUM = { x: 42, y: 34, size: 0.8 };
/** At the back of the plateau, beside their tree, where units stand in front of it. */
const ENEMY_DRUM = { x: 1010, y: PLATEAU.back - 4, size: 0.8 };
/**
 * The stones of the wall, from one side of the road to the other. At an angle, so that every face
 * can be seen.
 */
const STONES = [
  { across: -38, ahead: 30 },
  { across: 2, ahead: 0 },
  { across: 42, ahead: -30 },
];
const STONE_SIZE = 1.25;
/** What was used, above your tree, or in front of their castle. */
const NAME = { ms: 2_400, own: { x: TREE.x, y: CLIFF_TEXT }, enemy: { x: 1040, y: CLIFF_TEXT } };
const EDGE = { fire: '#8a2408', water: '#0f4a78', earth: '#37541a', air: '#22605a' } as const;

interface Show {
  kind: 'blood' | 'burst' | 'rises' | 'towers' | 'strikes' | 'echoes';
  at: Point;
  to: Point;
  /** Negative while it still waits. */
  age: number;
  seed: number;
}

/** How long something that lasts has gone on, and how long it still does, in milliseconds. */
interface Lasting {
  age: number;
  left: number;
}

/**
 * Everything that the great buds and the fruit of the Spirit Tree do outside the tree, for both
 * players. `BudView` does the same for the small buds.
 */
export class GreatBudView {
  readonly #rising: RisingText;
  readonly #village: GameObjects.Graphics;
  readonly #behind: GameObjects.Graphics;
  readonly #front: GameObjects.Graphics;
  readonly #sky: GameObjects.Graphics;
  readonly #names: readonly [GameObjects.Text, GameObjects.Text];
  readonly #nameAges: [number, number] = [NAME.ms, NAME.ms];
  #memory: GreatMemory | null = null;
  #shows: Show[] = [];
  readonly #lasting = new Map<string, Lasting>();
  #seconds = 0;
  #seed = 0;

  constructor(scene: Scene, rising: RisingText) {
    this.#rising = rising;
    const layer = (depth: number) => scene.add.graphics({ lineJoin: 'round' }).setDepth(depth);
    this.#village = layer(DEPTH.village);
    this.#behind = layer(DEPTH.behind);
    this.#front = layer(DEPTH.front);
    this.#sky = layer(DEPTH.sky);
    const name = ({ x, y }: Point, size: number, color: string) =>
      scene.add
        .text(x, y, '', { ...outlinedTextStyle(size, color), fontStyle: 'bold' })
        .setOrigin(0.5)
        .setDepth(DEPTH.sky)
        .setVisible(false);
    this.#names = [name(NAME.own, 60, '#fff3d0'), name(NAME.enemy, 42, '#ffb0a0')];
  }

  /** What tapping a ripe fruit does. Says what it waits for if it would do nothing now. */
  tapFruit(bud: FruitId, view: PlayerView, rules: DeepReadonly<Rules>): Command | null {
    const command = { type: 'useFruit', bud } as const;
    if (canApply(view, command, rules)) return command;
    const words = bud === 'burningDrums' ? 'Needs a lodge' : 'Waits for enemies nearby';
    this.#rising.show(words, aboveFruit(bud), '#fff3d0', 'word');
    return null;
  }

  /** Call after every tick. */
  recordTick(view: PlayerView, rules: DeepReadonly<Rules>): void {
    const memory = this.#memory;
    this.#memory = rememberGreat(view);
    if (memory === null) return;
    for (const moment of greatMoments(memory, view)) this.#begin(moment, view, rules);
  }

  #begin(moment: GreatMoment, view: PlayerView, rules: DeepReadonly<Rules>): void {
    if (moment.kind === 'ripens') {
      const { bud } = moment;
      this.#rising.show(`${BUD_NAMES[bud]} is ripe!`, aboveFruit(bud), '#fff3d0', 'word');
      return;
    }
    const { player } = moment;
    const other = player === 0 ? 1 : 0;
    if (moment.kind === 'uses') {
      const { bud } = moment;
      this.#names[player].setText(`${BUD_NAMES[bud]}!`).setStroke(EDGE[colorsOf(bud)], 14);
      this.#nameAges[player] = 0;
    } else if (moment.kind === 'hurries') {
      const { fallen } = moment;
      const lodges = lodgesOf(player, view);
      const gained = (fallen.length * rules.tree.bloodlustTicks) / TICK_RATE;
      fallen.slice(0, COMETS.most).forEach((at, i) => {
        const { x, y } = roadPosition(other, at);
        lodges.forEach((to, k) => {
          this.#show('blood', { x, y: y - 20 }, to, i * COMETS.apart + k * 30);
        });
      });
      if (player !== 0) return;
      for (const { x, y } of lodges) {
        this.#rising.show(`-${Number(gained.toFixed(1))} s`, { x, y: y - 24 }, '#ff9c8a', 'number');
      }
    } else if (moment.kind === 'strikes') {
      for (const struck of moment.struck) {
        const at = roadPosition(other, struck);
        this.#show('strikes', at, at, 0);
      }
    } else {
      const at = roadPosition(player, moment.at);
      // The echo follows once the spot itself was seen.
      this.#show(moment.kind, at, at, moment.kind === 'echoes' ? 260 : 0);
    }
  }

  #show(kind: Show['kind'], at: Point, to: Point, delay: number): void {
    this.#seed = (this.#seed + 1) % 1000;
    this.#shows.push({ kind, at, to, age: -delay, seed: this.#seed });
  }

  /** `elapsed` is play time since the last frame, in milliseconds. */
  update(view: PlayerView, spots: Spots, elapsed: number): void {
    this.#seconds += elapsed / 1000;
    for (const g of [this.#village, this.#behind, this.#front, this.#sky]) g.clear();
    for (const player of [0, 1] as const) {
      const { units } = player === 0 ? view.own : view.enemy;
      const { atWork, wallAt } = player === 0 ? view.own.tree : view.enemy;
      const time = (bud: FruitId) => this.#last(`${player}-${bud}`, atWork[bud], elapsed);

      const drums = time('burningDrums');
      if (drums !== null) this.#drawDrums(player, view);
      const flood = time('highTide');
      if (flood !== null) this.#drawFlood(player, units, spots, flood);
      const wall = time('wallOfAncestors');
      if (wall !== null) this.#drawWall(player, wallAt, wall);
      this.#drawGiants(player, units, spots);
      this.#showName(player, elapsed);
    }
    this.#play(elapsed);
  }

  /** How long this already lasts. Null while it doesn't. */
  #last(key: string, ticksLeft: number, elapsed: number): Lasting | null {
    if (ticksLeft <= 0) {
      this.#lasting.delete(key);
      return null;
    }
    const lasting = this.#lasting.get(key) ?? { age: 0, left: 0 };
    lasting.age += elapsed;
    lasting.left = (ticksLeft / TICK_RATE) * 1000;
    this.#lasting.set(key, lasting);
    return lasting;
  }

  /** Every lodge burns and beats. The enemy's are hidden, so their castle does. */
  #drawDrums(player: PlayerId, view: PlayerView): void {
    const calm = isCalm();
    const beat = calm ? 0.5 : (this.#seconds * BEATS) % 1;
    const places =
      player === 0
        ? lodgesOf(0, view).map(({ x, y }) => ({ x, y: y + DRUM.y, drum: DRUM.x, size: DRUM.size }))
        : [{ x: ENEMY_DRUM.x, y: ENEMY_DRUM.y, drum: 0, size: ENEMY_DRUM.size }];
    for (const { x, y, drum, size } of places) {
      drawFlames(this.#village, { x, y }, 1, calm ? 0 : this.#seconds + x, 1.3);
      drawBeat(this.#village, { x, y }, 95, beat);
      drawDrum(player === 0 ? this.#sky : this.#behind, { x: x + drum, y }, size, beat);
    }
  }

  /** The road behind the foremost unit is under water, and nobody in it can fall. */
  #drawFlood(
    player: PlayerId,
    units: PlayerView['own']['units'],
    spots: Spots,
    { age, left }: Lasting,
  ): void {
    const wet = units.filter(isFollower);
    if (wet.length === 0) return;
    const time = isCalm() ? 0 : this.#seconds;
    const strength = Math.min(1, age / MS.flood, left / MS.flood);
    const places = wet.map(({ progress }) => progress);
    const from = Math.max(0, Math.min(...places) - 4_000);
    const to = Math.min(LANE_LENGTH, Math.max(...places) + 3_000);
    drawFlood(this.#front, roadSection(player, from, to), time, strength);
    for (const unit of wet) {
      const spot = spots[player].get(unit.id);
      if (unit.health <= 1 && spot?.shown) drawBubble(this.#front, spot, time + unit.id);
    }
  }

  /** Standing stones break through the road, and sink again. */
  #drawWall(player: PlayerId, at: number, { age, left }: Lasting): void {
    const calm = isCalm();
    const facing = player === 0 ? 1 : -1;
    const bright = calm ? 1 : 0.75 + 0.25 * Math.sin(this.#seconds * 5);
    STONES.forEach(({ across, ahead }, i) => {
      const up = Math.min(1, (age - i * 50) / MS.wall, left / MS.wall);
      const { x, y } = roadPosition(player, at, across);
      const shakes = up < 1 && !calm ? Math.sin(this.#seconds * 70 + i) * 2 : 0;
      const foot = { x: x + shakes + facing * ahead, y: y + 10 };
      drawAncestor(this.#front, foot, STONE_SIZE, Math.max(0, up), i, facing, bright);
    });
    const middle = roadPosition(player, at);
    drawDust(this.#front, { x: middle.x, y: middle.y + ROAD_WIDTH / 2 }, 120, age / 900);
  }

  /** Rocks circle around everyone who is a giant. */
  #drawGiants(player: PlayerId, units: PlayerView['own']['units'], spots: Spots): void {
    const time = isCalm() ? 0 : this.#seconds;
    for (const { id, mountain } of units) {
      const spot = spots[player].get(id);
      if (!mountain || spot?.shown !== true) continue;
      const around = { x: spot.x, y: spot.y - 14 };
      drawStones(this.#behind, this.#front, around, time * 0.7 + id, 0.35, 1.9);
    }
  }

  #showName(player: PlayerId, elapsed: number): void {
    const age = (this.#nameAges[player] += elapsed);
    const t = Math.min(1, age / NAME.ms);
    this.#names[player]
      .setVisible(t < 1)
      .setAlpha(Math.min(1, t * 12, (1 - t) * 4))
      .setScale(1 + (isCalm() ? 0 : 0.6 * Math.max(0, 1 - t * 10)));
  }

  #play(elapsed: number): void {
    const calm = isCalm();
    const arrived: Show[] = [];
    this.#shows = this.#shows.filter((show) => {
      show.age += elapsed;
      if (show.age < MS[show.kind]) return true;
      if (show.kind === 'blood') arrived.push(show);
      return false;
    });
    for (const { to } of arrived) this.#show('burst', to, to, 0);
    for (const { kind, at, to, age, seed } of this.#shows) {
      if (age < 0) continue;
      const t = age / MS[kind];
      if (kind === 'blood') drawBlood(this.#sky, at, to, t * t * (3 - 2 * t));
      else if (kind === 'strikes') drawThunder(this.#sky, at, seed, t, calm);
      else if (kind === 'rises') drawFountain(this.#front, { x: at.x, y: at.y + 14 }, t, !calm);
      else if (kind === 'echoes') drawEcho(this.#front, at, t);
      else if (kind === 'towers') drawDust(this.#front, { x: at.x, y: at.y + 18 }, 110, t);
      else {
        this.#sky.lineStyle(12 * (1 - t) + 2, 0xff4a3a, 1 - t);
        this.#sky.strokeCircle(at.x, at.y, 18 + 44 * t);
      }
    }
  }
}

/** Your lodges. The enemy's are hidden, so everything that reaches them goes to the castle. */
function lodgesOf(player: PlayerId, { own }: PlayerView): readonly Point[] {
  if (player === 1) return [CASTLES[1]];
  return own.buildings.flatMap((building, slot) => {
    const plot = PLOTS[slot];
    return building !== null && isLodge(building) && plot !== undefined ? [plot] : [];
  });
}

/** Where the middle of a fruit hangs, on the screen. */
export function fruitSpot(bud: FruitId): Point {
  const [x, y] = fruitPlace(colorsOf(bud));
  return { x: TREE.x + x * TREE_SCALE, y: TREE.y + y * TREE_SCALE };
}

function aboveFruit(bud: FruitId): Point {
  const { x, y } = fruitSpot(bud);
  return { x, y: y - 46 };
}

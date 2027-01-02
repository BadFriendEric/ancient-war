import type { GameObjects, Scene } from 'phaser';
import {
  type BudId,
  BUDS,
  type DeepReadonly,
  type Growth,
  hasBud,
  hutReach,
  isCalmBlooded,
  isCarried,
  isFollower,
  isLodge,
  LANE_LENGTH,
  nextSeed,
  PLOT_PLACES,
  type PlayerId,
  type PlayerView,
  type Rules,
  unitStats,
} from '../sim';
import { BUD_NAMES, colorsOf } from './budInfo';
import {
  type BudMemory,
  type BudMoment,
  budMoments,
  heatOf,
  ownersOf,
  rememberBuds,
  type Side,
} from './budMoments';
import {
  drawArm,
  drawEagle,
  drawEmberFlight,
  drawEmbers,
  drawFlames,
  drawStone,
  drawStones,
  drawWhirl,
  drawWind,
  luck,
} from './budShapes';
import { addEagle, showEagle } from './eagleArt';
import type { Spots } from './effects/BattleEffects';
import { isCalm } from './effects/calm';
import { type Infused, Totems } from './effects/Totems';
import { ElementMark } from './ElementMark';
import type { Standing } from './gathererTaps';
import { hutFoot } from './HutView';
import { addLandArt, type LandPicture, lodgeLook, prepareLodge } from './landArt';
import {
  CASTLES,
  ENEMY_TREE,
  type Point,
  ROAD_WIDTH,
  roadPosition,
  roadSection,
  SITES,
  TREE,
} from './map';
import { ELEMENT_NAMES } from './names';
import type { RisingText } from './RisingText';
import { COLORS, outlinedTextStyle } from './style';
import { TREE_SCALE } from './treePicture';
import { PLANTING, seedPlace } from './treePlan';

/** Arms on the land, streams in the village, then behind the units, in front, and in the sky. */
const DEPTH = { land: 0.0002, village: 0.003, behind: 0.015, front: 0.06, sky: 0.236 };
/** Above the heads of your units and their number, and below everyone for the enemy. */
const LABEL = { 0: -138, 1: 112 } as const;
const MS = { spoils: 900, heal: 850, gust: 700, hit: 320, arms: 1_300, wave: 900, reveal: 1_100 };
/** Several who fall together pay one after the other, so that each can be seen. */
const APART_MS = 90;
const EAGLE = { flies: 2_400, high: 150, size: 1.5, later: 0.85, round: 15 };
const ENEMY_LODGE = 0.62;
/** In front of its lodge, and behind its mark. */
const TOTEM_DEPTH = 0.00045;
/** From this heat on, a crowd is large enough to say how much stronger it is. */
const CROWD = 0.3;
const NAME = {
  x: TREE.x,
  y: 318,
  ms: 2_200,
  edge: { fire: '#8a2408', water: '#0f4a78', earth: '#37541a', air: '#22605a' },
};

interface Show {
  kind: 'spoils' | 'heal' | 'gust' | 'reveal' | 'burst';
  player: PlayerId;
  from: Point;
  to: Point;
  /** Negative while it still waits. */
  age: number;
  ms: number;
}

/** What one side healed on a tick, and the places of everyone added up. */
interface Healed {
  amount: number;
  sum: number;
  count: number;
}

interface EnemyLodge {
  picture: LandPicture;
  art: GameObjects.Sprite;
  mark: ElementMark;
}

/**
 * Everything that buds of the Spirit Tree do outside the tree. To add one, give it a part in
 * `update`, or a moment in `budMoments.ts`. Both players see what happens on the road.
 */
export class BudView {
  readonly #scene: Scene;
  readonly #rising: RisingText;
  /** The bud that just opened, above the tree, where it hides none of your units. */
  readonly #name: GameObjects.Text;
  #nameAge = NAME.ms;
  readonly #land: GameObjects.Graphics;
  readonly #village: GameObjects.Graphics;
  readonly #behind: GameObjects.Graphics;
  readonly #front: GameObjects.Graphics;
  readonly #sky: GameObjects.Graphics;
  /** The eagle, in styles that have a picture of it. */
  readonly #bird: GameObjects.Image | null;
  readonly #labels: readonly [GameObjects.Text, GameObjects.Text];
  readonly #lodges = new Map<number, EnemyLodge>();
  readonly #totems: Totems;
  #memory: BudMemory | null = null;
  #shows: Show[] = [];
  /** Buds whose light still climbs up the tree, with the play time that is left. */
  #opening: { bud: Growth; ms: number }[] = [];
  /** Waves that run over your army once a bud for it opens. */
  #waves: { bud: BudId; age: number }[] = [];
  /** Since each unit was hit, by player and ID. */
  readonly #hits = new Map<string, number>();
  /** Since each hut got its arms, by player, slot and type. */
  readonly #arms = new Map<string, number>();
  /** Who already left its castle, by player and ID. */
  #known = new Set<string>();
  /** Since the eagle took off, or `null` without one. */
  #eagle: number | null = null;
  #seconds = 0;

  constructor(scene: Scene, rising: RisingText) {
    this.#scene = scene;
    this.#rising = rising;
    this.#totems = new Totems(scene);
    const layer = (depth: number) => scene.add.graphics({ lineJoin: 'round' }).setDepth(depth);
    this.#land = layer(DEPTH.land);
    this.#village = layer(DEPTH.village);
    this.#behind = layer(DEPTH.behind);
    this.#front = layer(DEPTH.front);
    this.#sky = layer(DEPTH.sky);
    this.#bird = addEagle(scene)?.setDepth(DEPTH.sky).setVisible(false) ?? null;
    const label = () =>
      scene.add.text(0, 0, '', outlinedTextStyle(24, '#ffb04a')).setOrigin(0.5).setDepth(DEPTH.sky);
    this.#labels = [label(), label()];
    this.#name = scene.add
      .text(NAME.x, NAME.y, '', { ...outlinedTextStyle(60, '#fff3d0'), fontStyle: 'bold' })
      .setOrigin(0.5)
      .setDepth(DEPTH.sky)
      .setVisible(false);
  }

  /** Call after every tick. */
  recordTick(view: PlayerView, rules: DeepReadonly<Rules>): void {
    const memory = this.#memory;
    this.#memory = rememberBuds(view);
    if (memory !== null) this.#begin(budMoments(memory, view, rules));

    const known = new Set<string>();
    for (const [player, side] of ownersOf(view).entries()) {
      for (const unit of side.units) {
        const key = `${player}-${unit.id}`;
        known.add(key);
        if (this.#known.has(key) || !isCarried(unit, side)) continue;
        const at = roadPosition(player === 0 ? 0 : 1, unit.progress);
        this.#show('gust', player === 0 ? 0 : 1, at, at, MS.gust);
      }
    }
    this.#known = known;
  }

  #begin(moments: readonly BudMoment[]): void {
    let fallen = 0;
    const healed: [Healed, Healed] = [
      { amount: 0, sum: 0, count: 0 },
      { amount: 0, sum: 0, count: 0 },
    ];
    for (const moment of moments) {
      if (moment.kind === 'opens') {
        // The rule works at once, but everyone watches the light that climbs up the tree.
        this.#opening.push({ bud: moment.bud, ms: PLANTING.climbs * 1000 });
      } else if (moment.kind === 'enemyGrows') {
        const at = { x: ENEMY_TREE.x, y: ENEMY_TREE.y - 60 };
        const words = `Their ${ELEMENT_NAMES[moment.element]} bough grows`;
        this.#rising.show(words, at, '#ff9c8a', 'word');
      } else if (moment.kind === 'spoils') {
        const { player, at } = moment;
        const { x, y } = roadPosition(player === 0 ? 1 : 0, at);
        const to = player === 0 ? SITES[BUDS.spoils.element] : CASTLES[1];
        this.#show('spoils', player, { x, y: y - 26 }, to, MS.spoils, fallen * APART_MS);
        fallen += 1;
      } else if (moment.kind === 'heals') {
        const { player, at, amount } = moment;
        const { x, y } = roadPosition(player, at);
        this.#show('heal', player, { x, y }, { x, y }, MS.heal);
        const sum = healed[player];
        sum.amount += amount;
        sum.sum += at;
        sum.count += 1;
      } else this.#hits.set(`${moment.player}-${moment.id}`, 0);
    }
    for (const [player, { amount, sum, count }] of healed.entries()) {
      if (count === 0) continue;
      const { x, y } = roadPosition(player === 0 ? 0 : 1, sum / count);
      this.#rising.show(`+${amount}`, { x, y: y - 84 }, '#8fd8ff', 'number');
    }
  }

  #show(kind: Show['kind'], player: PlayerId, from: Point, to: Point, ms: number, delay = 0): void {
    this.#shows.push({ kind, player, from, to, age: -delay, ms });
  }

  /**
   * `spots` is where units stand, and `standing` where your gatherers do. `elapsed` is play time
   * since the last frame, in milliseconds.
   */
  update(
    view: PlayerView,
    rules: DeepReadonly<Rules>,
    spots: Spots,
    standing: readonly Standing[],
    elapsed: number,
  ): void {
    this.#seconds += elapsed / 1000;
    for (const g of [this.#land, this.#village, this.#behind, this.#front, this.#sky]) g.clear();
    for (const [key, age] of this.#hits) {
      if (age + elapsed >= MS.hit) this.#hits.delete(key);
      else this.#hits.set(key, age + elapsed);
    }
    this.#open(view, elapsed);

    for (const [player, side] of ownersOf(view).entries()) {
      this.#drawUnits(player === 0 ? 0 : 1, side, rules, spots);
    }
    this.#drawWaves(view, spots, elapsed);
    this.#drawArms(view, rules, elapsed);
    if (hasBud(view.own, 'flowingWisdom')) this.#drawStreams(view, rules, standing);
    this.#drawLodges(view, rules, elapsed);
    this.#play(rules, elapsed);
    this.#drawEagle(elapsed);

    this.#nameAge += elapsed;
    const t = Math.min(1, this.#nameAge / NAME.ms);
    this.#name
      .setVisible(t < 1)
      .setAlpha(Math.min(1, t * 12, (1 - t) * 4))
      .setScale(1 + (isCalm() ? 0 : 0.6 * Math.max(0, 1 - t * 10)));
  }

  #open(view: PlayerView, elapsed: number): void {
    this.#opening = this.#opening.filter((one) => {
      one.ms -= elapsed;
      if (one.ms > 0) return true;
      const { bud } = one;
      this.#name.setText(`${BUD_NAMES[bud]}!`).setStroke(NAME.edge[colorsOf(bud)], 14);
      this.#nameAge = 0;
      if (bud !== 'stormcaller' && BUDS[bud].twig === 'army') this.#waves.push({ bud, age: 0 });
      return false;
    });
    const sees =
      hasBud(view.own, 'eaglesEye') && !this.#opening.some(({ bud }) => bud === 'eaglesEye');
    if (!sees || this.#eagle !== null) return;
    this.#eagle = 0;
    const { lodges, huts } = view.enemy;
    [...lodges, ...huts].forEach(({ slot }, i) => {
      const at = hutFoot(1, slot);
      this.#show('reveal', 0, at, at, MS.reveal, EAGLE.flies * 0.75 + i * 140);
    });
  }

  /** What shows on everyone your lodges, or the enemy's, sent out. */
  #drawUnits(player: PlayerId, side: Side, rules: DeepReadonly<Rules>, spots: Spots): void {
    const time = isCalm() ? 0 : this.#seconds;
    const facing = player === 0 ? 1 : -1;
    let hottest = { heat: 0, x: 0, y: 0 };
    for (const unit of side.units) {
      const spot = spots[player].get(unit.id);
      if (spot === undefined || !isFollower(unit)) continue;
      const heat = heatOf(unit, side, rules);
      if (heat > hottest.heat) hottest = { heat, x: spot.x, y: spot.y };
      if (!spot.shown || unit.landsIn !== null) continue;
      const wide = spot.wide ? 1.4 : 1;
      // Not everyone moves in step.
      const own = time + unit.id * 0.37;
      if (heat > 0) {
        drawFlames(this.#behind, spot, heat, own, wide);
        if (!isCalm()) drawEmbers(this.#front, spot, heat, own);
      }
      if (hasBud(side, 'thickHides')) {
        const hit = this.#hits.get(`${player}-${unit.id}`);
        const shaken = hit === undefined ? 0 : 1 - hit / MS.hit;
        drawStones(this.#behind, this.#front, spot, own, isCalm() ? 0 : shaken, wide);
        if (shaken > 0 && !isCalm()) this.#drawChips(spot, 1 - shaken);
      }
      if (isCarried(unit, side)) drawWind(this.#front, spot, facing, own, !isCalm());
      else if (isCalmBlooded(unit, side) && unit.health < unitStats(unit, side, rules).health) {
        drawWhirl(this.#behind, spot, own, wide);
      }
    }
    const label = this.#labels[player].setVisible(hottest.heat >= CROWD);
    if (hottest.heat < CROWD) return;
    const percent = Math.round(hottest.heat * rules.tree.frenzyMostPercent);
    label
      .setText(`${hottest.heat >= 1 ? 'FRENZY!' : 'Frenzy'} +${percent}%`)
      .setPosition(hottest.x, hottest.y + LABEL[player])
      .setScale(1 + 0.5 * hottest.heat);
  }

  /** Splinters fly off the hide of someone who was hit. */
  #drawChips({ x, y }: Point, t: number): void {
    for (let i = 0; i < 4; i++) {
      const angle = -Math.PI * (0.15 + 0.7 * luck(i + x));
      const far = 20 + 46 * t;
      const at = { x: x + Math.cos(angle) * far, y: y - 30 + Math.sin(angle) * far + 50 * t * t };
      drawStone(this.#front, at, 4, i);
    }
  }

  /** From your castle to your foremost unit, everyone gets the new bud. */
  #drawWaves({ own }: PlayerView, spots: Spots, elapsed: number): void {
    this.#waves = this.#waves.filter((wave) => (wave.age += elapsed) < 2 * MS.wave);
    for (const { bud, age } of this.#waves) {
      const color = COLORS[BUDS[bud].element];
      for (const unit of own.units) {
        const spot = spots[0].get(unit.id);
        const t = (age - (unit.progress / LANE_LENGTH) * MS.wave) / MS.wave;
        if (!spot?.shown || !isFollower(unit) || t <= 0 || t >= 1) continue;
        this.#front.lineStyle(12 * (1 - t) + 2, color, 1 - t);
        this.#front.strokeEllipse(spot.x, spot.y, 40 + 130 * t, 16 + 52 * t);
        // A pillar of light that thins out.
        const wide = 44 * (1 - t);
        this.#behind.fillStyle(color, 0.6 * (1 - t));
        this.#behind.fillRect(spot.x - wide / 2, spot.y - 130, wide, 130);
      }
    }
  }

  /** Roots grow out of each defence, along the road and as far as it reaches now. */
  #drawArms({ own, enemy }: PlayerView, rules: DeepReadonly<Rules>, elapsed: number): void {
    const long = hasBud(own, 'longArms');
    const yours = own.buildings.flatMap((building, slot) =>
      building === null || isLodge(building) || !long
        ? []
        : [{ player: 0 as const, type: building.type, slot }],
    );
    const theirs = enemy.huts
      .filter(({ longArms }) => longArms)
      .map(({ type, slot }) => ({ player: 1 as const, type, slot }));
    const keys = new Set<string>();
    for (const { player, type, slot } of [...yours, ...theirs]) {
      const reach = hutReach(type, true, rules);
      const usual = hutReach(type, false, rules);
      if (reach === null || usual === null) continue;
      const key = `${player}-${slot}-${type}`;
      keys.add(key);
      const waits = player === 0 && this.#opening.some(({ bud }) => bud === 'longArms');
      const age = (this.#arms.get(key) ?? 0) + (waits ? 0 : elapsed);
      this.#arms.set(key, age);
      const grown = isCalm() ? 1 : Math.min(1, age / MS.arms);
      if (age > 0) this.#drawArm(player, slot, usual, reach, grown * (2 - grown));
    }
    for (const key of this.#arms.keys()) if (!keys.has(key)) this.#arms.delete(key);
  }

  #drawArm(player: PlayerId, slot: number, usual: number, reach: number, grown: number): void {
    const at = PLOT_PLACES[slot] ?? 0;
    const foot = hutFoot(player, slot);
    const side = foot.y < roadPosition(player, at).y ? -1 : 1;
    const edge = side * (ROAD_WIDTH / 2 + 10);
    for (const way of [-1, 1]) {
      const end = Math.min(LANE_LENGTH, Math.max(0, at + way * reach * grown));
      const near = Math.min(LANE_LENGTH, Math.max(0, at + way * usual));
      const steps = 14;
      const along = Array.from({ length: steps }, (_, i) =>
        roadPosition(player, at + ((end - at) * (i + 1)) / steps, edge + Math.sin(i * 1.3) * 3),
      );
      drawArm(this.#land, [foot, ...along], isCalm() ? 0 : this.#seconds + slot);
      if (Math.abs(end - at) <= Math.abs(near - at)) continue;
      // What it reaches now and didn't before.
      const more = way > 0 ? roadSection(player, near, end) : roadSection(player, end, near);
      this.#land.lineStyle(ROAD_WIDTH - 10, COLORS[BUDS.longArms.element], 0.22).beginPath();
      more.forEach(({ x, y }, i) => (i === 0 ? this.#land.moveTo(x, y) : this.#land.lineTo(x, y)));
      this.#land.strokePath();
    }
  }

  /** Water runs from the roots of the tree to everyone who learns. */
  #drawStreams(
    { own }: PlayerView,
    rules: DeepReadonly<Rules>,
    standing: readonly Standing[],
  ): void {
    const g = this.#village;
    const [x, y] = seedPlace(BUDS.flowingWisdom.element);
    const from = { x: TREE.x + x * TREE_SCALE, y: TREE.y + y * TREE_SCALE };
    for (const { id, site, ...to } of standing) {
      const gatherer = own.gatherers.find((one) => one.id === id);
      if (site === null || gatherer === undefined) continue;
      // Not to those whose work teaches nothing now.
      if ((nextSeed(gatherer, own, rules)?.seed ?? null) === null) continue;
      const along = (t: number): Point => ({
        x: from.x + (to.x - from.x) * t,
        y: from.y + (to.y - from.y) * t + Math.sin(t * Math.PI) * 34 + Math.sin(t * 9 + id) * 5,
      });
      for (const [width, color, alpha] of [
        [15, 0x1d6fa8, 0.7],
        [9, COLORS.water, 0.9],
        [3, 0xdff4ff, 0.9],
      ] as const) {
        g.lineStyle(width, color, alpha).beginPath();
        for (let i = 0; i <= 20; i++) {
          const point = along(i / 20);
          if (i === 0) g.moveTo(point.x, point.y);
          else g.lineTo(point.x, point.y);
        }
        g.strokePath();
      }
      const time = isCalm() ? 0 : this.#seconds * 0.8 + id * 0.3;
      for (let i = 0; i < 4; i++) {
        const drop = along((time + i / 4) % 1);
        g.fillStyle(0xffffff, 1).fillCircle(drop.x, drop.y, 6);
        g.fillStyle(0x8fd8ff, 1).fillCircle(drop.x, drop.y, 4);
      }
      const ring = (time * 1.5) % 1;
      g.lineStyle(5 * (1 - ring) + 1, 0x8fd8ff, 1 - ring);
      g.strokeEllipse(to.x, to.y, 50 + 50 * ring, 20 + 20 * ring);
    }
  }

  /** What Eagle's Eye shows. `HutView` draws all other buildings. */
  #drawLodges({ enemy }: PlayerView, rules: DeepReadonly<Rules>, elapsed: number): void {
    // They appear once the eagle arrives.
    const arrived = this.#eagle !== null && this.#eagle >= EAGLE.flies * 0.75;
    const seen = arrived ? enemy.lodges : [];
    for (const [slot, { art, mark }] of this.#lodges) {
      if (seen.some((lodge) => lodge.slot === slot)) continue;
      art.destroy();
      mark.hide();
      this.#lodges.delete(slot);
    }
    for (const { type, level, infusion, slot } of seen) {
      prepareLodge(this.#scene, type, level);
      const picture = lodgeLook(type, level);
      const at = hutFoot(1, slot);
      const known = this.#lodges.get(slot);
      const mark = known?.mark ?? new ElementMark(this.#scene, 0.0006);
      if (known?.picture !== picture) {
        known?.art.destroy();
        const art = addLandArt(this.#scene, picture).setPosition(at.x, at.y).setDepth(0.0004);
        art.setScale(art.scale * ENEMY_LODGE);
        this.#lodges.set(slot, { picture, art, mark });
      }
      // On the other side than the flag of its infusion.
      mark.show({ x: at.x + 30, y: at.y - 40 }, rules.units[type].element, infusion);
    }
    const infused = seen.flatMap(({ infusion: element, slot }): Infused[] =>
      element === null ? [] : [{ player: 1, element, foot: hutFoot(1, slot), size: ENEMY_LODGE }],
    );
    this.#totems.update(infused, TOTEM_DEPTH, elapsed);
  }

  #play(rules: DeepReadonly<Rules>, elapsed: number): void {
    const arrived: Show[] = [];
    this.#shows = this.#shows.filter((show) => {
      show.age += elapsed;
      if (show.age < show.ms) return true;
      if (show.kind === 'spoils') arrived.push(show);
      return false;
    });
    for (const { player, to } of arrived) {
      this.#show('burst', player, to, to, 450);
      if (player === 0) {
        const text = `+${rules.tree.spoilsAmount} ${ELEMENT_NAMES[BUDS.spoils.element]}`;
        this.#rising.show(text, { x: to.x, y: to.y - 60 }, '#ffb04a', 'number');
      }
    }
    for (const { kind, player, from, to, age, ms } of this.#shows) {
      if (age < 0) continue;
      const t = age / ms;
      const { x, y } = from;
      if (kind === 'spoils') drawEmberFlight(this.#sky, from, to, t * t * (3 - 2 * t));
      else if (kind === 'burst') {
        this.#sky.lineStyle(12 * (1 - t) + 1, 0xffb04a, 1 - t).strokeCircle(x, y, 14 + 50 * t);
      } else if (kind === 'heal') this.#drawHeal({ x, y }, t);
      else if (kind === 'gust') this.#drawGust({ x, y }, player === 0 ? 1 : -1, t);
      else {
        this.#sky.lineStyle(9 * (1 - t) + 2, COLORS.highlight, 1 - t);
        this.#sky.strokeEllipse(x, y - 14, 150 - 70 * t, 100 - 50 * t);
      }
    }
  }

  #drawHeal({ x, y }: Point, t: number): void {
    this.#front.lineStyle(7 * (1 - t) + 1, 0x8fd8ff, 1 - t);
    this.#front.strokeEllipse(x, y + 14, 50 + 60 * t, 20 + 24 * t);
    if (isCalm()) return;
    for (let i = 0; i < 5; i++) {
      const up = t * (50 + 40 * luck(i));
      const at = { x: x + (i - 2) * 13, y: y - up };
      this.#front.fillStyle(0xffffff, 1 - t).fillCircle(at.x, at.y, 6);
      this.#front.fillStyle(COLORS.water, 1 - t).fillCircle(at.x, at.y, 4.5);
      this.#front.fillTriangle(at.x - 4, at.y - 2, at.x + 4, at.y - 2, at.x, at.y - 13);
    }
  }

  /** The wind throws someone out of the castle. */
  #drawGust({ x, y }: Point, facing: number, t: number): void {
    const g = this.#front;
    g.lineStyle(10 * (1 - t) + 1, 0xdff5ee, 1 - t).strokeEllipse(x, y, 50 + 120 * t, 60 + 50 * t);
    if (isCalm()) return;
    for (let i = 0; i < 5; i++) {
      const top = y - 50 + i * 20;
      const from = x + facing * (160 * t - 40 + luck(i) * 40);
      g.lineStyle(6, 0xffffff, 1 - t).lineBetween(from, top, from + facing * 70 * (1 - t), top);
    }
  }

  /** Flies from your tree to their castle, and circles above their buildings from then on. */
  #drawEagle(elapsed: number): void {
    if (this.#eagle === null) return;
    this.#eagle += elapsed;
    const calm = isCalm();
    const share = calm ? 1 : Math.min(1, this.#eagle / EAGLE.flies);
    const circle = (seconds: number): Point => {
      const angle = Math.PI + (seconds / EAGLE.round) * 2 * Math.PI;
      return { x: 950 + Math.cos(angle) * 170, y: 330 + Math.sin(angle) * 55 };
    };
    const where = (age: number): Point => {
      const t = Math.min(1, age / EAGLE.flies);
      const goal = circle(Math.max(0, age - EAGLE.flies) / 1000);
      if (t >= 1) return goal;
      const ease = t * t * (3 - 2 * t);
      return {
        x: TREE.x + (goal.x - TREE.x) * ease,
        y: TREE.y - 120 + (goal.y - TREE.y + 120) * ease,
      };
    };
    const now = calm ? circle(0) : where(this.#eagle);
    const next = calm ? { x: now.x + 1, y: now.y } : where(this.#eagle + 50);
    const size = EAGLE.size + (EAGLE.later - EAGLE.size) * Math.max(0, share * 3 - 2);
    const flap = calm ? 1 : share < 1 ? Math.sin(this.#eagle / 90) : Math.sin(this.#eagle / 420);
    // Its shadow on the ground shows how high it is.
    this.#front.fillStyle(0x000000, 0.22).fillEllipse(now.x, now.y, 90 * size, 30 * size);
    const turn = Math.atan2(next.y - now.y, next.x - now.x);
    const at = { x: now.x, y: now.y - EAGLE.high };
    if (this.#bird === null) drawEagle(this.#sky, at, size, turn, flap);
    else
      showEagle(this.#bird.setVisible(true).setPosition(at.x, at.y).setRotation(turn), size, flap);
  }
}

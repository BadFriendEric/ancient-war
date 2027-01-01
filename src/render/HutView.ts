import type { GameObjects, Scene } from 'phaser';
import {
  buildingStats,
  type DeepReadonly,
  ELEMENTS,
  type Elements,
  type ElementType,
  foesNear,
  friendsNear,
  type HutType,
  isFortified,
  isHeld,
  isLodge,
  LANE_LENGTH,
  neighboursOf,
  PLOT_PLACES,
  type PlayerId,
  type PlayerView,
  type Rules,
  TICK_MS,
  TICK_RATE,
} from '../sim';
import { arrivalOf } from './arrivals';
import { isCalm } from './effects/calm';
import { HUT_ART } from './hutArt';
import { HUT_WORK } from './hutWork';
import { ACTS, BOLT_MS, hutMove, WAKE_MS, windUpTicks } from './hutMoves';
import { HutPictures } from './HutPictures';
import { addIcon } from './landArt';
import { LandMarks } from './LandMarks';
import { placePosition, type Point, ROAD_WIDTH, roadPosition } from './map';
import type { RisingText } from './RisingText';
import { COLORS, outlinedTextStyle, PLAYER_COLORS } from './style';

/** From the middle of a plot to the foot of its hut. */
const FOOT = 32;
/** The enemy's own plots would overlap yours, so theirs stand small at the edge of the road. */
const ENEMY = { size: 0.7, off: ROAD_WIDTH / 2 + 26 };
/** The enemy's closest to the middle are drawn this far from their castle, or they would stand in the river. */
const BANK = 41_000;
/** From the foot of a hut up to where what it does comes from. */
const TOP = { standIn: 52, picture: 80 };
/** By stage: two cracks, and then as a Beast, a Great Beast, and just before the Ancient One. */
const EGG_SIZES = [0.8, 0.87, 0.94, 1.04, 1.18, 1.28];
/** How large a giant is once it stands up, by player. The enemy's is small while it sleeps. */
const AWAKE_SIZE = [1.4, 1.75] as const;
/** How much of the way to the road yours steps forward then, from above it and from below. */
const STEPS = { above: 0.62, below: 0.2 };
const PULSE_MS = 700;
/** From the feet of a unit up to where a number about it rises. */
const NUMBER_UP = 84;
const WORK_COLORS: Partial<Record<HutType, string>> = {
  watchfire: '#ffb27a',
  healingPool: '#9dffb0',
  sleepingGiant: '#ffe0a0',
};
/** Units that walked further than this are where a sling throws the others. */
const SLING_FROM = 5_000;
/** Above the land and its road, and below the units. */
const MARK_DEPTH = 0.00005;
const HUT_DEPTH = 0.0004;
/** Above the units. */
const SHOW_DEPTH = 0.25;

/** What a plot or a tab of the menu means for the land. */
export interface Preview {
  slot: number;
  kind: 'defence' | 'village';
  reach: number;
  element: ElementType | null;
}

interface Standing {
  player: PlayerId;
  type: HutType;
  slot: number;
  /** As in `SeenHut`, also for your own. */
  stage: number;
}

/** Something short that a hut does, moving from one point to another. */
interface Show {
  kind: 'flame' | 'heal' | 'beat' | 'burst' | 'slam';
  from: Point;
  to: Point;
  age: number;
  ms: number;
}

/** What the screen remembers about a hut, because the view only says how it is now. */
interface Life {
  type: HutType;
  /** Its stage on the last tick, and milliseconds of play since that changed. */
  stage: number;
  stageAge: number;
  /** Milliseconds of play since it began to act, or `null` if it never did. */
  acting: number | null;
  /** What it had done, and where it was about to work, both on the last tick. Only for your own. */
  done: number;
  aim: Point | null;
}

/**
 * Huts: how they look, how far they reach and what they do. Styles without pictures of them show
 * the stand-ins in `hutArt.ts`.
 */
export class HutView {
  readonly #scene: Scene;
  readonly #marks: LandMarks;
  readonly #pictures: HutPictures;
  readonly #rising: RisingText;
  readonly #huts: GameObjects.Graphics;
  readonly #shows: GameObjects.Graphics;
  readonly #hint: GameObjects.Text;
  #playing: Show[] = [];
  #floating: { objects: (GameObjects.Text | GameObjects.Image)[]; age: number }[] = [];
  /** By player and slot. */
  readonly #lives = new Map<string, Life>();
  /** Ticks until each of your buildings is done, on the last tick. */
  #timers: (number | null)[] = [];
  /** Units that were known on the last tick, to notice who came out of a pool or from the sky. */
  #known = new Set<string>();
  /** Your elements on the last tick, to notice what a market traded. */
  #resources: Elements | null = null;

  constructor(scene: Scene, rising: RisingText) {
    this.#scene = scene;
    this.#rising = rising;
    this.#marks = new LandMarks(scene, MARK_DEPTH);
    this.#pictures = new HutPictures(scene);
    this.#huts = scene.add.graphics({ lineJoin: 'round' }).setDepth(HUT_DEPTH);
    this.#shows = scene.add.graphics({ lineJoin: 'round' }).setDepth(SHOW_DEPTH);
    this.#hint = scene.add
      .text(0, 0, '', outlinedTextStyle(24, COLORS.highlightText))
      .setOrigin(0.5)
      .setDepth(SHOW_DEPTH);
  }

  /** Call after every tick, to notice what huts did. */
  recordTick(view: PlayerView, rules: DeepReadonly<Rules>): void {
    const huts = standing(view);
    for (const hut of huts) this.#recordHut(hut, view, rules);
    this.#recordNewUnits(huts, view);
    this.#recordWork(view, rules);
    this.#known = new Set(unitsOf(view).map(({ key }) => key));
    this.#timers = view.own.buildings.map((building) => building?.ticksUntilDone ?? null);
    this.#resources = { ...view.own.resources };
    // Huts that were sold.
    const keys = new Set(huts.map(keyOf));
    for (const key of this.#lives.keys()) if (!keys.has(key)) this.#lives.delete(key);
  }

  #recordHut(hut: Standing, view: PlayerView, rules: DeepReadonly<Rules>): void {
    const { player, type, slot, stage } = hut;
    const life = this.#lifeOf(hut);
    const [own, foes] = player === 0 ? [view.own, view.enemy] : [view.enemy, view.own];
    const isRunning = view.choice === null && view.countdown === 0;
    /** Whether damage lands in this many ticks. */
    const landsIn = (ticks: number) => isRunning && (view.clock + ticks) % TICK_RATE === 0;
    const near = () =>
      foesNear(type, slot, own.units, foes.units, rules).map(({ progress }) =>
        roadPosition(player === 0 ? 1 : 0, progress),
      );

    if (type === 'watchfire') {
      if (landsIn(windUpTicks(type, BOLT_MS)) && near().length > 0) life.acting = 0;
      if (landsIn(Math.round(BOLT_MS / TICK_MS))) {
        const [to] = near();
        if (to) this.#show('flame', this.#topOf(hut), { x: to.x, y: to.y - 24 }, BOLT_MS);
      }
    }
    if (type === 'healingPool' && landsIn(0)) {
      const friends = friendsNear(type, slot, own.units, rules);
      if (friends.length > 0) life.acting = 0;
      for (const { progress } of friends) {
        const { x, y } = roadPosition(player, progress);
        this.#show('heal', { x, y: y - 20 }, { x, y: y - 74 }, 800);
      }
    }
    if (type === 'sleepingGiant' && stage > Math.max(1, life.stage)) {
      for (const { x, y } of near()) {
        this.#show('slam', { x, y: y + 8 }, { x, y: y + 8 }, 600);
      }
    }
    if (type === 'beastNest' && stage < life.stage) {
      life.acting = 0;
      if (!this.#pictures.isReady(type, player)) {
        const from = this.#topOf(hut);
        this.#show('burst', from, from, 900);
      }
    }
    if (stage !== life.stage) {
      life.stage = stage;
      life.stageAge = 0;
    }
    if (player === 0) this.#recordTimer(hut, life, view, rules);
  }

  /** Shows how much your huts did on this tick, as one number for all that do the same there. */
  #recordWork(view: PlayerView, rules: DeepReadonly<Rules>): void {
    const sums = new Map<string, { type: HutType; amount: number; at: Point }>();
    view.own.buildings.forEach((building, slot) => {
      if (building === null || isLodge(building)) return;
      const { type, done } = building;
      const hut: Standing = { player: 0, type, slot, stage: building.stage };
      const life = this.#lifeOf(hut);
      const amount = done - life.done;
      life.done = done;
      if (amount > 0) {
        const at = life.aim ?? this.#topOf(hut);
        const key = `${type} ${at.x} ${at.y}`;
        sums.set(key, { type, amount: amount + (sums.get(key)?.amount ?? 0), at });
      }
      // Whoever falls on the next tick is gone by then, so remember where they are.
      if ((view.clock + 1) % TICK_RATE === 0) life.aim = workplace(type, slot, view, rules);
    });
    for (const { type, amount, at } of sums.values()) {
      const text = HUT_WORK[type]?.rises?.(amount);
      const color = WORK_COLORS[type];
      if (text) {
        this.#rising.show(text, at, color ?? COLORS.highlightText, color ? 'number' : 'word');
      }
    }
  }

  /** What only the owner of a hut can know. */
  #recordTimer(hut: Standing, life: Life, view: PlayerView, rules: DeepReadonly<Rules>): void {
    const { type, slot } = hut;
    const lodges = neighboursOf(slot).filter((other) => {
      const building = view.own.buildings[other] ?? null;
      return building !== null && isLodge(building);
    });
    const left = view.own.buildings[slot]?.ticksUntilDone ?? 0;
    const before = this.#timers[slot] ?? null;
    // The timer only jumps up when the hut acts, or when its helper leaves.
    const acted = before !== null && before <= 1 && left > before + 1;
    if (type === 'warDrums' && lodges.length > 0) {
      if (this.#isAboutTo(slot, view, windUpTicks(type))) life.acting = 0;
      if (acted) {
        land(life);
        for (const other of lodges) {
          this.#show('beat', this.#topOf(hut), placePosition(other), 500);
        }
      }
    }
    if (type === 'windMarket' && acted) {
      life.acting = 0;
      this.#showTrade(hut, view.own.resources, rules);
    }
    if (type === 'skySling') {
      const isFar = view.own.units.some(({ progress }) => progress > SLING_FROM);
      const ticks = windUpTicks(type);
      if (isFar && lodges.some((other) => this.#isAboutTo(other, view, ticks))) life.acting = 0;
    }
  }

  /** Whether the timer of one of your buildings just reached this many ticks. */
  #isAboutTo(slot: number, { own }: PlayerView, ticks: number): boolean {
    const before = this.#timers[slot] ?? null;
    const left = own.buildings[slot]?.ticksUntilDone ?? 0;
    return before !== null && before > ticks && left <= ticks;
  }

  #recordNewUnits(huts: readonly Standing[], view: PlayerView): void {
    for (const { key, player, unit } of unitsOf(view)) {
      if (this.#known.has(key)) continue;
      const kind = arrivalOf(unit);
      const own = huts.filter((hut) => hut.player === player);
      if (kind === 'climb') {
        const away = ({ slot }: Standing) => Math.abs((PLOT_PLACES[slot] ?? 0) - unit.progress);
        const pools = own.filter(({ type }) => type === 'mirrorPool');
        const [pool] = pools.sort((a, b) => away(a) - away(b));
        if (pool) this.#lifeOf(pool).acting = 0;
      }
      if (kind === 'fall') {
        // War Drums can call someone at any time, and then there was no time to wind up.
        for (const hut of own) if (hut.type === 'skySling') land(this.#lifeOf(hut));
      }
    }
  }

  #lifeOf(hut: Standing): Life {
    const key = keyOf(hut);
    const known = this.#lives.get(key);
    if (known?.type === hut.type) return known;
    const life: Life = {
      type: hut.type,
      stage: hut.stage,
      stageAge: Infinity,
      acting: null,
      done: 0,
      aim: null,
    };
    this.#lives.set(key, life);
    return life;
  }

  /** Where what a hut does comes from. The pictures are taller than the stand-ins. */
  #topOf(hut: Standing): Point {
    const { x, y } = footOf(hut);
    const up = this.#pictures.isReady(hut.type, hut.player) ? TOP.picture : TOP.standIn;
    return { x, y: y - up * sizeOf(hut) };
  }

  #show(kind: Show['kind'], from: Point, to: Point, ms: number): void {
    this.#playing.push({ kind, from, to, age: 0, ms });
  }

  /** What went into the market, and what came out. */
  #showTrade(hut: Standing, now: DeepReadonly<Elements>, rules: DeepReadonly<Rules>): void {
    const before = this.#resources;
    if (before === null) return;
    const byChange = [...ELEMENTS].sort((a, b) => now[a] - before[a] - (now[b] - before[b]));
    const [from = 'fire', , , to = 'fire'] = byChange;
    const { gives, gets } = rules.huts.windMarket;
    // No higher, or it would float up behind the bar at the top of the screen.
    const foot = footOf(hut);
    const [x, y] = [foot.x, foot.y - TOP.standIn];
    const parts = [
      { element: from, text: `\u2212${gives}`, dx: -62 },
      { element: to, text: `+${gets}`, dx: 14 },
    ].flatMap(({ element, text, dx }) => [
      addIcon(this.#scene, element).setPosition(x + dx, y),
      this.#scene.add.text(x + dx + 16, y, text, outlinedTextStyle(24)).setOrigin(0, 0.5),
    ]);
    for (const part of parts) part.setDepth(SHOW_DEPTH);
    this.#floating.push({ objects: parts, age: 0 });
  }

  /** `elapsed` is play time since the last frame, in milliseconds. */
  update(
    view: PlayerView,
    rules: DeepReadonly<Rules>,
    preview: Preview | null,
    elapsed: number,
  ): void {
    this.#huts.clear();
    this.#marks.begin();
    this.#pictures.begin();
    for (const hut of standing(view)) {
      const { player, type, slot } = hut;
      const { units } = player === 0 ? view.own : view.enemy;
      const { reach, element } = rules.huts[type];
      if (reach !== null) {
        const strength = isHeld(slot, units) ? 0.9 : 0.35;
        this.#marks.reach({ player, at: PLOT_PLACES[slot] ?? 0, reach, element, strength });
      }
      this.#drawHut(hut, view, rules, elapsed);
    }
    this.#showPreview(preview, view);
    this.#marks.end();
    this.#play(elapsed);
    this.#pictures.end();
  }

  #drawHut(hut: Standing, view: PlayerView, rules: DeepReadonly<Rules>, elapsed: number): void {
    const { player, type, slot, stage } = hut;
    const life = this.#lifeOf(hut);
    life.stageAge += elapsed;
    if (life.acting !== null) life.acting += elapsed;
    const { stageAge, acting } = life;
    const ready = player === 0 ? readiness(view, slot, rules) : readyAgain(type, acting, rules);
    const risen = type === 'sleepingGiant' ? risenShare(stage, stageAge) : 0;
    const size = sizeOf(hut) * (1 + (AWAKE_SIZE[player] - 1) * risen);
    const foot = stepForward(hut, risen);
    const calm = isCalm();
    if (this.#pictures.isReady(type, player)) {
      const seconds = view.clock / TICK_RATE;
      const blowMs = rules.huts.sleepingGiant.blowInterval * TICK_MS;
      const moment = { type, blowMs, stage, stageAge, ready: ready >= 1, acting, seconds, calm };
      this.#pictures.show(type, player, foot, size, hutMove(moment), HUT_DEPTH);
      return;
    }
    this.#drawGround(player, foot, size);
    const since = acting === null ? -1 : acting - (ACTS[type]?.windUp ?? 0);
    const pulse = since < 0 ? 0 : Math.max(0, 1 - since / PULSE_MS);
    const time = calm ? 0 : this.#scene.time.now / 1000;
    HUT_ART[type](this.#huts, { ...foot, size, time, ready, pulse, stage });
  }

  /** Whose it is, by shape as well as colour. */
  #drawGround(player: PlayerId, { x, y }: Point, size: number): void {
    this.#huts.fillStyle(COLORS.shade, 0.45).fillEllipse(x, y, 104 * size, 36 * size);
    this.#huts.lineStyle(4, PLAYER_COLORS[player]);
    if (player === 0) this.#huts.strokeEllipse(x, y, 104 * size, 36 * size);
    else this.#huts.strokeRect(x - 40 * size, y - 14 * size, 80 * size, 28 * size);
  }

  #showPreview(preview: Preview | null, view: PlayerView): void {
    this.#hint.setVisible(false);
    if (preview === null) return;
    const { slot, kind, reach, element } = preview;
    if (kind === 'village') {
      this.#marks.neighbours(slot, element);
      return;
    }
    const at = PLOT_PLACES[slot] ?? 0;
    this.#marks.reach({ player: 0, at, reach, element, strength: 1 });
    if (2 * at <= LANE_LENGTH) return;
    const { x, y } = roadPosition(0, at);
    const text = isHeld(slot, view.own.units)
      ? 'Works while your army is ahead'
      : 'Only works once your army is ahead';
    this.#hint.setVisible(true).setText(text).setPosition(x, y);
  }

  #play(elapsed: number): void {
    const g = this.#shows.clear();
    this.#playing = this.#playing.filter((show) => (show.age += elapsed) < show.ms);
    for (const { kind, from, to, age, ms } of this.#playing) {
      const t = age / ms;
      const [x, y] = [from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t];
      if (kind === 'flame') {
        const turn = Math.atan2(to.y - from.y, to.x - from.x);
        if (this.#pictures.bolt({ x, y }, turn, age / 1000, 1, SHOW_DEPTH)) continue;
        const arc = Math.sin(t * Math.PI) * 34;
        g.fillStyle(COLORS.fire).fillCircle(x, y - arc, 13);
        g.fillStyle(0xffe28a).fillCircle(x, y - arc, 7);
      } else if (kind === 'heal') {
        g.fillStyle(0x9dffb0, 1 - t)
          .fillRect(x - 10, y - 3, 20, 6)
          .fillRect(x - 3, y - 10, 6, 20);
      } else if (kind === 'slam') {
        g.lineStyle(9 * (1 - t) + 2, 0xe6cfa0, 1 - t).strokeEllipse(x, y, 150 * t, 58 * t);
      } else if (kind === 'burst') {
        // Pieces of the shell fly off, and a ring of fire spreads.
        g.lineStyle(10 * (1 - t), COLORS.fire, 1 - t).strokeEllipse(x, y + 20, 240 * t, 130 * t);
        for (let i = 0; i < 10; i++) {
          const angle = (i / 10) * Math.PI * 2;
          const [px, py] = [
            x + Math.cos(angle) * 110 * t,
            y + Math.sin(angle) * 80 * t + 90 * t * t,
          ];
          g.fillStyle(i % 2 === 0 ? 0x8c4630 : 0xffe28a, 1 - t * t);
          g.fillTriangle(px - 8, py + 6, px + 9, py + 4, px, py - 9);
        }
      } else {
        g.lineStyle(7, COLORS.highlight, 1 - t * 0.5).strokeEllipse(x, y, 60, 60);
        g.lineStyle(4, 0xffffff, 1 - t).strokeEllipse(from.x, from.y, 60 + 120 * t, 40 + 80 * t);
      }
    }
    this.#floating = this.#floating.filter((one) => {
      one.age += elapsed;
      const share = one.age / 1600;
      for (const object of one.objects) {
        if (share >= 1) object.destroy();
        else object.setAlpha(1 - share * share).setY(object.y - elapsed * 0.02);
      }
      return share < 1;
    });
  }
}

/** A hut did what it winds up for. If nobody saw that coming, it skips the first part. */
function land(life: Life): void {
  const { ms = 0, windUp = 0 } = ACTS[life.type] ?? {};
  if (life.acting === null || life.acting >= ms) life.acting = windUp;
}

/** Above those it works on, or `null` for huts whose work shows above themselves. */
function workplace(
  type: HutType,
  slot: number,
  { own, enemy }: PlayerView,
  rules: DeepReadonly<Rules>,
): Point | null {
  const above = (player: PlayerId, progress: number): Point => {
    const { x, y } = roadPosition(player, progress);
    return { x, y: y - NUMBER_UP };
  };
  if (type === 'watchfire') {
    const [target] = foesNear(type, slot, own.units, enemy.units, rules);
    return target ? above(1, target.progress) : null;
  }
  if (type !== 'healingPool') return null;
  const friends = friendsNear(type, slot, own.units, rules);
  if (friends.length === 0) return null;
  return above(0, friends.reduce((sum, { progress }) => sum + progress, 0) / friends.length);
}

/** Every hut on screen. Of the enemy's, only what the view shows. */
function standing({ own, enemy }: PlayerView): Standing[] {
  const yours = own.buildings.flatMap((building, slot) =>
    building === null || isLodge(building)
      ? []
      : [{ player: 0, type: building.type, slot, stage: building.stage } as const],
  );
  return [...yours, ...enemy.huts.map((hut) => ({ player: 1, ...hut }) as const)];
}

/** How far a giant has stood up, from 0 to 1. */
function risenShare(stage: number, stageAge: number): number {
  const t = Math.min(1, stageAge / WAKE_MS);
  return stage === 0 ? 1 - t : stage === 1 ? t : 1;
}

/** Your giant stands up beside the road, where its head isn't hidden by the top of the screen. */
function stepForward(hut: Standing, risen: number): Point {
  const { x, y } = footOf(hut);
  if (hut.player === 1) return { x, y };
  const road = roadPosition(0, PLOT_PLACES[hut.slot] ?? 0).y;
  return { x, y: y + (road - y) * risen * (road > y ? STEPS.above : STEPS.below) };
}

function footOf({ player, slot }: Pick<Standing, 'player' | 'slot'>): Point {
  if (player === 0) {
    const { x, y } = placePosition(slot);
    return { x, y: y + FOOT };
  }
  const isUpper = placePosition(slot).y < roadPosition(0, PLOT_PLACES[slot] ?? 0).y;
  const place = PLOT_PLACES[slot] ?? 0;
  const { x, y } = roadPosition(1, 2 * place < LANE_LENGTH ? Math.min(place, BANK) : place);
  return { x, y: y + (isUpper ? -ENEMY.off + 14 : ENEMY.off + 14) };
}

/** The foot of a hut, for what comes out of it. */
export function hutFoot(player: PlayerId, slot: number): Point {
  return footOf({ player, slot });
}

/** The enemy's are smaller, and a nest grows with its egg, which warns both players. */
function sizeOf({ player, type, stage }: Standing): number {
  const grown = type === 'beastNest' ? (EGG_SIZES[stage] ?? 1) : 1;
  return (player === 0 ? 1 : ENEMY.size) * grown;
}

const keyOf = ({ player, slot }: Standing): string => `${player}-${slot}`;

function unitsOf({ own, enemy }: PlayerView) {
  return ([own, enemy] as const).flatMap(({ units }, player) =>
    units.map((unit) => ({ key: `${player}-${unit.id}`, player, unit })),
  );
}

/** Nobody sees the enemy's timers, but everyone sees when a pool made a copy. */
function readyAgain(type: HutType, acting: number | null, rules: DeepReadonly<Rules>): number {
  const { interval } = rules.huts[type];
  return acting === null || interval === null ? 1 : Math.min(1, acting / (interval * TICK_MS));
}

function readiness({ own }: PlayerView, slot: number, rules: DeepReadonly<Rules>): number {
  const building = own.buildings[slot];
  if (!building) return 0;
  const { interval } = buildingStats(building.type, own, rules, isFortified(own, slot));
  return interval === 0 ? 1 : 1 - building.ticksUntilDone / interval;
}

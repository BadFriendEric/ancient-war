import type { GameObjects, Scene } from 'phaser';
import {
  buildingStats,
  type DeepReadonly,
  ELEMENTS,
  type Elements,
  type ElementType,
  foesNear,
  friendsNear,
  hutStage,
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
  TICK_RATE,
} from '../sim';
import { arrivalOf } from './arrivals';
import { isCalm } from './effects/calm';
import { colorFor, HUT_ART } from './hutArt';
import { addIcon } from './landArt';
import { placePosition, type Point, ROAD_WIDTH, roadPosition, roadSection } from './map';
import { COLORS, outlinedTextStyle, PLAYER_COLORS } from './style';

/** From the middle of a plot to the foot of its hut. */
const FOOT = 32;
/** The enemy's own plots would overlap yours, so theirs stand small at the edge of the road. */
const ENEMY = { size: 0.7, off: ROAD_WIDTH / 2 + 26 };
const PULSE_MS = 700;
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
  kind: 'flame' | 'heal' | 'beat' | 'burst' | 'fist';
  from: Point;
  to: Point;
  age: number;
  ms: number;
}

/** Stand-ins for huts: how they look, how far they reach and what they do. */
export class HutView {
  readonly #scene: Scene;
  readonly #marks: GameObjects.Graphics;
  readonly #huts: GameObjects.Graphics;
  readonly #shows: GameObjects.Graphics;
  readonly #hint: GameObjects.Text;
  #playing: Show[] = [];
  #floating: { objects: (GameObjects.Text | GameObjects.Image)[]; age: number }[] = [];
  /** By player and slot: the timer on the last tick, and time since the hut last acted. */
  readonly #timers = new Map<string, { left: number; since: number }>();
  /** Your units that were known on the last tick, to notice when a sling throws one. */
  #known = new Set<number>();
  /** How far each egg had cracked on the last tick. */
  #stages = new Map<string, number>();
  /** Whom each fire aimed at on the last tick, before they may have fallen. */
  #aims = new Map<string, Point>();
  /** Your elements on the last tick, to notice what a market traded. */
  #resources: Elements | null = null;

  constructor(scene: Scene) {
    this.#scene = scene;
    this.#marks = scene.add.graphics({ lineJoin: 'round' }).setDepth(MARK_DEPTH);
    this.#huts = scene.add.graphics({ lineJoin: 'round' }).setDepth(HUT_DEPTH);
    this.#shows = scene.add.graphics({ lineJoin: 'round' }).setDepth(SHOW_DEPTH);
    this.#hint = scene.add
      .text(0, 0, '', outlinedTextStyle(24, COLORS.highlightText))
      .setOrigin(0.5)
      .setDepth(SHOW_DEPTH);
  }

  /** Call after every tick, to notice what huts did. */
  recordTick(view: PlayerView, rules: DeepReadonly<Rules>): void {
    const isSecond = view.clock % TICK_RATE === 0 && view.choice === null && view.countdown === 0;
    const aims = new Map<string, Point>();
    const stages = new Map<string, number>();
    for (const hut of standing(view)) {
      const key = `${hut.player}-${hut.slot}`;
      const [own, foes] = hut.player === 0 ? [view.own, view.enemy] : [view.enemy, view.own];
      const from = topOf(hut);
      if (hut.type === 'watchfire') {
        const [target] = foesNear(hut.type, hut.slot, own.units, foes.units, rules);
        if (target) aims.set(key, roadPosition(hut.player === 0 ? 1 : 0, target.progress));
        const to = this.#aims.get(key);
        if (isSecond && to) this.#show('flame', from, { x: to.x, y: to.y - 24 }, 220);
      }
      if (hut.type === 'healingPool' && isSecond) {
        for (const { progress } of friendsNear(hut.type, hut.slot, own.units, rules)) {
          const { x, y } = roadPosition(hut.player, progress);
          this.#show('heal', { x, y: y - 20 }, { x, y: y - 74 }, 800);
        }
      }
      if (hut.type === 'sleepingGiant' && isSecond && hut.stage > 0) {
        for (const { progress } of foesNear(hut.type, hut.slot, own.units, foes.units, rules)) {
          const { x, y } = roadPosition(hut.player === 0 ? 1 : 0, progress);
          this.#show('fist', { x, y: y - 120 }, { x, y: y + 8 }, 420);
        }
      }
      if (hut.type === 'skySling') {
        const isNew = ({ id, copy, progress }: (typeof own.units)[number]) =>
          !this.#known.has(id) && arrivalOf({ copy, progress }) === 'fall';
        // Every sling beside a lodge joins in, because nobody can tell which one it was.
        if (own.units.some(isNew)) this.#throw(key);
      }
      if (hut.player === 0) this.#recordTimer(key, hut, view, rules);
      stages.set(key, hut.stage);
      if (hut.type === 'beastNest' && hut.stage < (this.#stages.get(key) ?? 0)) {
        this.#show('burst', from, from, 900);
      }
    }
    this.#aims = aims;
    this.#known = new Set(view.own.units.map(({ id }) => id));
    this.#stages = stages;
    this.#resources = { ...view.own.resources };
    // A new match, or a hut that was sold.
    for (const key of this.#timers.keys()) {
      if (!standing(view).some(({ player, slot }) => `${player}-${slot}` === key)) {
        this.#timers.delete(key);
      }
    }
  }

  #recordTimer(key: string, hut: Standing, view: PlayerView, rules: DeepReadonly<Rules>): void {
    const left = view.own.buildings[hut.slot]?.ticksUntilDone ?? 0;
    const before = this.#timers.get(key);
    // The timer only jumps up when the hut acts, or when its helper leaves.
    const acted = before !== undefined && before.left <= 1 && left > before.left + 1;
    this.#timers.set(key, { left, since: acted ? 0 : (before?.since ?? PULSE_MS) });
    if (!acted) return;
    if (hut.type === 'warDrums') {
      for (const slot of neighboursOf(hut.slot)) {
        const lodge = view.own.buildings[slot] ?? null;
        if (lodge !== null && isLodge(lodge)) {
          this.#show('beat', topOf(hut), placePosition(slot), 500);
        }
      }
    }
    if (hut.type === 'windMarket') this.#showTrade(hut, view.own.resources, rules);
  }

  #throw(key: string): void {
    this.#timers.set(key, { left: 0, since: 0 });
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
    const { x, y } = topOf(hut);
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
    this.#marks.clear();
    this.#huts.clear();
    const time = isCalm() ? 0 : this.#scene.time.now / 1000;
    for (const hut of standing(view)) {
      const own = hut.player === 0 ? view.own : view.enemy;
      const { reach, element } = rules.huts[hut.type];
      if (reach !== null) {
        const held = isHeld(hut.slot, own.units);
        this.#markReach(hut.player, hut.slot, reach, colorFor(element), held ? 0.75 : 0.25);
      }
      const { x, y } = footOf(hut);
      const size = hut.player === 0 ? 1 : ENEMY.size;
      this.#drawGround(hut.player, { x, y }, size);
      const timer = this.#timers.get(`${hut.player}-${hut.slot}`);
      if (timer) timer.since += elapsed;
      const pulse = Math.max(0, 1 - (timer?.since ?? PULSE_MS) / PULSE_MS);
      const ready = hut.player === 0 ? readiness(view, hut.slot, rules) : 1;
      HUT_ART[hut.type](this.#huts, { x, y, size, time, ready, pulse, stage: hut.stage });
    }
    this.#showPreview(preview, view);
    this.#play(elapsed);
  }

  /** Whose it is, by shape as well as colour. */
  #drawGround(player: PlayerId, { x, y }: Point, size: number): void {
    this.#huts.fillStyle(COLORS.shade, 0.45).fillEllipse(x, y, 104 * size, 36 * size);
    this.#huts.lineStyle(4, PLAYER_COLORS[player]);
    if (player === 0) this.#huts.strokeEllipse(x, y, 104 * size, 36 * size);
    else this.#huts.strokeRect(x - 40 * size, y - 14 * size, 80 * size, 28 * size);
  }

  /** Lines along both sides of the road, and one across at each end. */
  #markReach(player: PlayerId, slot: number, reach: number, color: number, alpha: number): void {
    const at = PLOT_PLACES[slot] ?? 0;
    const [from, to] = [Math.max(0, at - reach), Math.min(LANE_LENGTH, at + reach)];
    const g = this.#marks;
    const line = (points: readonly Point[], width: number, strength: number) => {
      g.lineStyle(width, color, strength).beginPath();
      points.forEach(({ x, y }, i) => (i === 0 ? g.moveTo(x, y) : g.lineTo(x, y)));
      g.strokePath();
    };
    line(roadSection(player, from, to), ROAD_WIDTH, alpha * 0.25);
    // The enemy's marks lie further out, so that both can be seen in the same place.
    const off = ROAD_WIDTH / 2 + (player === 0 ? 3 : 10);
    for (const side of [-off, off]) {
      const steps = Array.from({ length: 21 }, (_, i) => {
        // Smooth for you and jagged for the enemy, like every other sign on the land.
        const tooth = player === 0 || i % 2 === 0 ? 0 : 9 * Math.sign(side);
        return roadPosition(player, from + ((to - from) * i) / 20, side + tooth);
      });
      line(steps, 5, alpha);
    }
    for (const end of [from, to]) {
      line([roadPosition(player, end, -off), roadPosition(player, end, off)], 5, alpha);
    }
  }

  #showPreview(preview: Preview | null, view: PlayerView): void {
    this.#hint.setVisible(false);
    if (preview === null) return;
    const { slot, kind, reach, element } = preview;
    const color = element === null ? COLORS.highlight : colorFor(element);
    if (kind === 'defence') {
      this.#markReach(0, slot, reach, color, 1);
      if (2 * (PLOT_PLACES[slot] ?? 0) <= LANE_LENGTH) return;
      const { x, y } = roadPosition(0, PLOT_PLACES[slot] ?? 0);
      const text = isHeld(slot, view.own.units)
        ? 'Works while your army is ahead'
        : 'Only works once your army is ahead';
      this.#hint.setVisible(true).setText(text).setPosition(x, y);
      return;
    }
    const from = placePosition(slot);
    for (const other of neighboursOf(slot)) {
      const { x, y } = placePosition(other);
      const inward = x > from.x ? -58 : 58;
      this.#marks.lineStyle(8, color, 0.9).lineBetween(from.x - inward, y, x + inward, y);
      this.#marks.lineStyle(6, color).strokeRoundedRect(x - 58, y - 64, 116, 128, 12);
      this.#marks.fillStyle(color, 0.25).fillRoundedRect(x - 58, y - 64, 116, 128, 12);
    }
  }

  #play(elapsed: number): void {
    const g = this.#shows.clear();
    this.#playing = this.#playing.filter((show) => (show.age += elapsed) < show.ms);
    for (const { kind, from, to, age, ms } of this.#playing) {
      const t = age / ms;
      const [x, y] = [from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t];
      if (kind === 'flame') {
        const arc = Math.sin(t * Math.PI) * 34;
        g.fillStyle(COLORS.fire).fillCircle(x, y - arc, 13);
        g.fillStyle(0xffe28a).fillCircle(x, y - arc, 7);
      } else if (kind === 'heal') {
        g.fillStyle(0x9dffb0, 1 - t)
          .fillRect(x - 10, y - 3, 20, 6)
          .fillRect(x - 3, y - 10, 6, 20);
      } else if (kind === 'fist') {
        // A fist of stone comes down, and the ground shakes in a ring.
        const fall = Math.min(1, t * 2.5);
        const fade = 1 - Math.max(0, t - 0.4) / 0.6;
        const top = from.y + (to.y - from.y) * fall * fall;
        g.fillStyle(0x6d6a5c, fade).fillRoundedRect(x - 20, top - 40, 40, 36, 10);
        g.fillStyle(COLORS.earth, fade).fillRect(x - 20, top - 22, 40, 5);
        if (fall === 1) {
          g.lineStyle(5, 0xe6cfa0, fade).strokeEllipse(x, to.y, 130 * t, 50 * t);
        }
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

/** Every hut on screen. Of the enemy's, only what the view shows. */
function standing({ own, enemy }: PlayerView): Standing[] {
  const yours = own.buildings.flatMap((building, slot) =>
    building === null || isLodge(building)
      ? []
      : [{ player: 0, type: building.type, slot, stage: hutStage(building) } as const],
  );
  return [...yours, ...enemy.huts.map((hut) => ({ player: 1, ...hut }) as const)];
}

function footOf({ player, slot }: Standing): Point {
  if (player === 0) {
    const { x, y } = placePosition(slot);
    return { x, y: y + FOOT };
  }
  const isUpper = placePosition(slot).y < roadPosition(0, PLOT_PLACES[slot] ?? 0).y;
  const { x, y } = roadPosition(1, PLOT_PLACES[slot] ?? 0);
  return { x, y: y + (isUpper ? -ENEMY.off + 14 : ENEMY.off + 14) };
}

/** Where what it does comes from. */
function topOf(hut: Standing): Point {
  const { x, y } = footOf(hut);
  return { x, y: y - 52 * (hut.player === 0 ? 1 : ENEMY.size) };
}

function readiness({ own }: PlayerView, slot: number, rules: DeepReadonly<Rules>): number {
  const building = own.buildings[slot];
  if (!building) return 0;
  const { interval } = buildingStats(building.type, own, rules, isFortified(own, slot));
  return interval === 0 ? 1 : 1 - building.ticksUntilDone / interval;
}

import { type GameObjects, Input, Math as PhaserMath, Scene } from 'phaser';
import { type BuildOrder, commandsAt, randomBuildOrder } from '../demo/buildOrders';
import {
  createRng,
  DEFAULT_RULES,
  type DeepReadonly,
  LANE_LENGTH,
  type PlayerId,
  SimRunner,
  type SimState,
  TICK_RATE,
  UNIT_TYPES,
} from '../sim';
import { addUnitShape, PLAYER_COLORS, UNIT_NAMES } from './unitShapes';

const LANE_LEFT = 170;
const LANE_RIGHT = 1110;
const LANE_Y = 350;
const LANE_HEIGHT = 200;
const CENTER_X = (LANE_LEFT + LANE_RIGHT) / 2;
const HEALTH_WIDTH = 400;
const TEXT_STYLE = { fontFamily: 'system-ui, sans-serif', fontSize: '30px', color: '#e8e3d8' };

const PLAYERS = [0, 1] as const;
const PLAYER_NAMES = ['Blue', 'Red'] as const;

interface UnitView {
  shape: GameObjects.Shape;
  previousX: number;
  currentX: number;
}

/** A demo match between two random build orders. There are no player controls yet. */
export class BattleScene extends Scene {
  private runner!: SimRunner;
  private orders!: readonly [BuildOrder, BuildOrder];
  private units!: Map<string, UnitView>;
  private healthBars!: GameObjects.Rectangle[];
  private healthTexts!: GameObjects.Text[];
  private buildingCounts!: [number, number];
  private clock!: GameObjects.Text;
  private finished!: boolean;

  constructor() {
    super('Battle');
  }

  init(): void {
    // Only picks which match to show. The match itself uses the simulation's seeded RNG.
    const seed = Math.floor(Math.random() * 0x1_0000_0000);
    const rng = createRng(seed);
    this.orders = [randomBuildOrder(rng), randomBuildOrder(rng)];
    this.runner = new SimRunner(seed);
    this.units = new Map();
    this.healthBars = [];
    this.healthTexts = [];
    this.buildingCounts = [0, 0];
    this.finished = false;
  }

  create(): void {
    this.add.rectangle(CENTER_X, LANE_Y, LANE_RIGHT - LANE_LEFT, LANE_HEIGHT, 0x272d3a);
    for (const player of PLAYERS) this.createSide(player);
    this.clock = this.add
      .text(CENTER_X, 60, '', { ...TEXT_STYLE, fontSize: '48px' })
      .setOrigin(0.5);
    this.createLegend();
    this.sendBuilds();
  }

  override update(_time: number, delta: number): void {
    this.runner.advance(delta, (state) => {
      this.trackUnits(state);
      this.sendBuilds();
    });

    const { state, alpha } = this.runner;
    // Once the match is over there is no next tick to move towards, so show the final positions.
    const blend = state.result === null ? alpha : 1;
    for (const { shape, previousX, currentX } of this.units.values()) {
      shape.x = PhaserMath.Linear(previousX, currentX, blend);
    }
    this.drawStatus(state);
    if (state.result !== null && !this.finished) this.showResult(state.result);
  }

  private createSide(player: PlayerId): void {
    const color = PLAYER_COLORS[player];
    const edgeX = player === 0 ? 40 : 1240;
    const originX = player;

    this.add.rectangle(player === 0 ? 105 : 1175, LANE_Y, 130, LANE_HEIGHT + 40, color);
    this.add.text(edgeX, 28, PLAYER_NAMES[player], TEXT_STYLE).setOrigin(originX, 0);
    this.add.rectangle(edgeX, 90, HEALTH_WIDTH, 28, 0x3a4256).setOrigin(originX, 0.5);
    this.healthBars.push(
      this.add.rectangle(edgeX, 90, HEALTH_WIDTH, 28, color).setOrigin(originX, 0.5),
    );
    this.healthTexts.push(
      this.add
        .text(player === 0 ? edgeX + HEALTH_WIDTH : edgeX - HEALTH_WIDTH, 28, '', TEXT_STYLE)
        .setOrigin(1 - originX, 0),
    );
    this.add.text(edgeX, 498, 'Buildings', TEXT_STYLE).setOrigin(originX, 0);
  }

  private createLegend(): void {
    UNIT_TYPES.forEach((type, index) => {
      const x = 200 + index * 250;
      addUnitShape(this, type, 0xb8bfcc).setPosition(x, 660);
      this.add.text(x + 30, 660, UNIT_NAMES[type], TEXT_STYLE).setOrigin(0, 0.5);
    });
  }

  /** Queues the builds due on the next tick, and shows them. */
  private sendBuilds(): void {
    for (const { player, command } of commandsAt(this.runner.state.tick, this.orders)) {
      this.runner.send(player, command);
      const offset = 60 + this.buildingCounts[player] * 50;
      addUnitShape(this, command.unit, PLAYER_COLORS[player], player).setPosition(
        player === 0 ? offset : 1280 - offset,
        570,
      );
      this.buildingCounts[player] += 1;
    }
  }

  /** Adds, moves and removes shapes to match the units in the state. */
  private trackUnits(state: DeepReadonly<SimState>): void {
    const alive = new Set<string>();
    for (const player of PLAYERS) {
      for (const unit of state.players[player].units) {
        const key = `${player}:${unit.id}`;
        alive.add(key);
        const along = unit.progress / LANE_LENGTH;
        const x = PhaserMath.Linear(LANE_LEFT, LANE_RIGHT, player === 0 ? along : 1 - along);
        const view = this.units.get(key);
        if (view) {
          view.previousX = view.currentX;
          view.currentX = x;
        } else {
          // The simulation has one lane. Rows only keep overlapping units readable.
          const y = LANE_Y - 72 + (unit.id % 5) * 36;
          const shape = addUnitShape(this, unit.type, PLAYER_COLORS[player], player);
          this.units.set(key, { shape: shape.setPosition(x, y), previousX: x, currentX: x });
        }
      }
    }
    for (const [key, { shape }] of this.units) {
      if (alive.has(key)) continue;
      shape.destroy();
      this.units.delete(key);
    }
  }

  private drawStatus(state: DeepReadonly<SimState>): void {
    for (const player of PLAYERS) {
      const { baseHealth } = state.players[player];
      this.healthBars[player]?.setScale(baseHealth / DEFAULT_RULES.baseHealth, 1);
      this.healthTexts[player]?.setText(String(baseHealth));
    }
    const secondsLeft = Math.ceil((DEFAULT_RULES.matchTicks - state.tick) / TICK_RATE);
    const seconds = String(secondsLeft % 60).padStart(2, '0');
    this.clock.setText(`${Math.floor(secondsLeft / 60)}:${seconds}`);
  }

  private showResult({ winner, reason }: NonNullable<SimState['result']>): void {
    this.finished = true;
    const title = winner === null ? 'Draw' : `${PLAYER_NAMES[winner]} wins`;
    const detail = reason === 'base' ? 'Base destroyed' : 'Time ran out';
    this.add.rectangle(CENTER_X, LANE_Y, 620, 220, 0x14161c, 0.92);
    this.add.text(CENTER_X, LANE_Y - 50, title, { ...TEXT_STYLE, fontSize: '64px' }).setOrigin(0.5);
    this.add
      .text(CENTER_X, LANE_Y + 45, `${detail}. Tap for a new battle`, TEXT_STYLE)
      .setOrigin(0.5);
    this.input.once(Input.Events.POINTER_DOWN, () => {
      this.scene.restart();
    });
  }
}

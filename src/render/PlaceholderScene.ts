import { type GameObjects, Input, Math as PhaserMath, Scene } from 'phaser';
import { LANE_LENGTH, SimRunner } from '../sim';

const LANE_LEFT = 160;
const LANE_RIGHT = 1120;
const LANE_Y = 400;
const FONT = 'system-ui, sans-serif';

/** PLACEHOLDER: shows that input, commands, simulation and rendering are connected. */
export class PlaceholderScene extends Scene {
  private runner!: SimRunner;
  private marker!: GameObjects.Arc;
  private status!: GameObjects.Text;
  private previousPosition = 0;
  private currentPosition = 0;

  constructor() {
    super('Placeholder');
  }

  init(): void {
    this.runner = new SimRunner(1);
    this.previousPosition = this.runner.state.marker.position;
    this.currentPosition = this.previousPosition;
  }

  create(): void {
    const centerX = (LANE_LEFT + LANE_RIGHT) / 2;

    this.add
      .text(centerX, 130, 'Ancient War', { fontFamily: FONT, fontSize: '72px', color: '#f2e8d5' })
      .setOrigin(0.5);
    this.status = this.add
      .text(centerX, 230, '', { fontFamily: FONT, fontSize: '30px', color: '#aab2c5' })
      .setOrigin(0.5);

    this.add.rectangle(centerX, LANE_Y, LANE_RIGHT - LANE_LEFT, 12, 0x3a4256);
    this.add.rectangle(LANE_LEFT, LANE_Y, 80, 140, 0x3f7fd0);
    this.add.rectangle(LANE_RIGHT, LANE_Y, 80, 140, 0xc9503f);
    this.marker = this.add.circle(LANE_LEFT, LANE_Y, 20, 0xf0c04a);

    this.add
      .text(centerX, 590, 'Tap or click to send a test command', {
        fontFamily: FONT,
        fontSize: '30px',
        color: '#aab2c5',
      })
      .setOrigin(0.5);

    this.input.on(Input.Events.POINTER_DOWN, () => {
      this.runner.send(0, { type: 'ping' });
    });
  }

  override update(_time: number, delta: number): void {
    this.runner.advance(delta, (state) => {
      this.previousPosition = this.currentPosition;
      this.currentPosition = state.marker.position;
    });

    const position = PhaserMath.Linear(
      this.previousPosition,
      this.currentPosition,
      this.runner.alpha,
    );
    this.marker.x = PhaserMath.Linear(LANE_LEFT, LANE_RIGHT, position / LANE_LENGTH);

    const { tick, pings } = this.runner.state;
    this.status.setText(`Tick ${tick}   Pings ${pings[0]}`);
  }
}

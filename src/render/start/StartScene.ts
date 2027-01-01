import { Scene } from 'phaser';
import { createOpponent, type Opponent, type Preferences } from '../../ai/opponents';
import { isLodge, type PlayerView, SimRunner, TICK_RATE, viewFor } from '../../sim';
import { isCalm, setCalm } from '../effects/calm';
import { Castles } from '../effects/Castles';
import { FlashLimiter } from '../effects/FlashLimiter';
import { LandView } from '../LandView';
import { RoadView } from '../RoadView';
import { changeSettings, settings } from '../settings';
import { COLORS, textStyle } from '../style';
import { addTerrain } from '../Terrain';
import { bakeWaiting } from '../sheets';
import { prepareUnitArt } from '../unitArt';
import { sounds } from '../sound/SoundEngine';
import { Button, switchLook } from './button';
import { addTitle } from './title';

/** What the match is told when you begin it here. */
export interface StartChoice {
  gentle: boolean;
  hints: boolean;
}

/** In front of the valley. */
const DEPTH = 2;
const BAKING_MS = 8;
/** The battle behind the buttons is already on its way. */
const BEGINS_AT = 75 * TICK_RATE;
/** Huts would need their own pictures, which only a match has. */
const SIMPLE: Preferences = { huts: false, special: null };

const MIDDLE = 1_030;
const WIDE = 470;
const HALF = { x: 120, width: 230 };
const ROWS = { play: 352, opponent: 466, upper: 562, lower: 658 };
const HEIGHT = 88;

/** The first thing you see: the valley with a battle in it, and everything to choose before one. */
export class StartScene extends Scene {
  private runner!: SimRunner;
  private players!: readonly [Opponent, Opponent];
  private land!: LandView;
  private road!: RoadView;
  private castles!: Castles;

  constructor() {
    super('Start');
  }

  init(): void {
    const seed = Math.floor(Math.random() * 0x1_0000_0000);
    this.runner = new SimRunner(seed);
    this.players = [
      createOpponent('adapter', seed, SIMPLE),
      createOpponent('adapter', seed + 1, SIMPLE),
    ];
    while (this.runner.state.clock < BEGINS_AT) this.runner.stepOnce(this.play);
  }

  create(): void {
    addTerrain(this).setDepth(-1);
    const flashes = new FlashLimiter();
    this.land = new LandView(this, flashes, () => undefined);
    this.road = new RoadView(this, flashes);
    this.road.effects.numbers.visible = false;
    this.castles = new Castles(this, this.land.castles, this.road.effects.parts);

    const layer = this.add.container(0, 0).setDepth(DEPTH);
    // Nobody taps the land behind it. Darker where the words and buttons are.
    const back = this.add.rectangle(640, 360, 1280, 720, COLORS.shade, 0.16).setInteractive();
    const shade = this.add.graphics();
    shade.fillGradientStyle(COLORS.shade, COLORS.shade, COLORS.shade, COLORS.shade, 0.9, 0.9, 0, 0);
    shade.fillRect(0, 0, 1280, 250);
    shade.fillStyle(COLORS.shade, 0.6);
    shade.fillRoundedRect(MIDDLE - WIDE / 2 - 14, ROWS.play - 68, WIDE + 28, 434, 28);
    layer.add([
      back,
      shade,
      addTitle(this).setPosition(640, 82),
      this.add.rectangle(640, 170, 640, 50, COLORS.shade, 0.72).setRounded(25),
      this.add
        .text(640, 169, 'Destroy the enemy castle before yours falls', textStyle(30))
        .setOrigin(0.5),
    ]);

    const button = (x: number, y: number, width: number, height: number, onTap: () => void) => {
      const one = new Button(this, { x, y, width, height }, () => {
        onTap();
        show();
      });
      layer.add(one.container);
      return one;
    };
    const half = (side: -1 | 1, y: number, onTap: () => void) =>
      button(MIDDLE + side * HALF.x, y, HALF.width, HEIGHT, onTap);

    const play = button(MIDDLE, ROWS.play, WIDE, 108, () => {
      const { opponent, hints } = settings();
      const choice: StartChoice = { gentle: opponent === 'gentle', hints };
      this.scene.start('Match', choice);
    });
    const gentle = half(-1, ROWS.opponent, () => {
      changeSettings({ opponent: 'gentle' });
    });
    const usual = half(1, ROWS.opponent, () => {
      changeSettings({ opponent: 'usual' });
    });
    const sound = half(-1, ROWS.upper, () => {
      changeSettings({ sound: !settings().sound });
    });
    const drums = half(1, ROWS.upper, () => {
      changeSettings({ drums: !settings().drums });
    });
    const hints = half(-1, ROWS.lower, () => {
      changeSettings({ hints: !settings().hints });
    });
    const effects = half(1, ROWS.lower, () => {
      setCalm(!isCalm());
    });
    const show = () => {
      const now = settings();
      play.show({ text: 'Play', size: 60, kind: 'main' });
      const isGentle = now.opponent === 'gentle';
      gentle.show({ text: 'Gentle\nopponent', kind: isGentle ? 'chosen' : 'other' });
      usual.show({ text: 'Usual\nopponent', kind: isGentle ? 'other' : 'chosen' });
      sound.show(switchLook('Sound', now.sound));
      // Without any sound, there are no drums either.
      drums.show(switchLook('Drums', now.sound && now.drums));
      hints.show(switchLook('Hints', now.hints));
      effects.show({ text: isCalm() ? 'Effects calm' : 'Effects full', kind: 'on' });
    };
    show();
  }

  override update(_time: number, delta: number): void {
    bakeWaiting(this, BAKING_MS);
    sounds.update(false, 0);
    const { runner } = this;
    runner.advance(delta, this.afterTick);
    // An Ascension would cover everything, so the battle goes on at once.
    while (runner.state.choice !== null) runner.stepOnce(this.afterTick);
    const view = this.view();
    if (view.result !== null) {
      this.scene.restart();
      return;
    }
    const { rules, alpha } = runner;
    this.road.draw(view, rules, alpha, delta);
    this.land.update(view, rules, null, null, [], delta, alpha);
    this.castles.update(view, rules, delta, 0);
  }

  private view(): PlayerView {
    return viewFor(this.runner.state, 0);
  }

  private readonly play = (): void => {
    for (const player of [0, 1] as const) {
      const view = viewFor(this.runner.state, player);
      // Their pictures are ready before they march.
      for (const building of view.own.buildings) {
        if (building === null || !isLodge(building)) continue;
        const { type, level, infusion } = building;
        prepareUnitArt(this, type, level, { infusion });
      }
      const command = this.players[player](view, this.runner.rules);
      if (command !== null) this.runner.send(player, command);
    }
  };

  private readonly afterTick = (): void => {
    const view = this.view();
    this.road.recordTick(view, this.runner.rules);
    this.play();
  };
}

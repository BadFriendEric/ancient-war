import type { Scene } from 'phaser';
import type { Shape } from '../championShape';
import { isCalm } from './calm';
import type { Effects } from './Effects';
import { turnToAsh } from './falls/ashHound';
import { crash } from './falls/beast';
import type { Body, Fall, Way } from './falls/body';
import { flyHome } from './falls/champion';
import { runOff } from './falls/copy';
import { burnOut } from './falls/emberDancer';
import { crashDown } from './falls/hawkRider';
import { breakApart, digIn, melt, wither } from './falls/summons';
import { turnToStone } from './falls/mossRam';
import { sinkAway } from './falls/spiritHealer';
import { crumble } from './falls/stoneBearer';
import { collapse } from './falls/stormcaller';
import { splash } from './falls/tideSpear';
import { blowAway } from './falls/windSlinger';

/** More than this many at once are simpler: without pieces, sparks and cracks. */
const MOST_DETAILED = 6;

/** How each unit falls, whoever defeated it. An infusion changes nothing. */
const WAYS: Record<Shape, Way> = {
  melee: burnOut,
  armored: crumble,
  antiArmor: splash,
  ranged: blowAway,
  stormcaller: collapse,
  ashHound: turnToAsh,
  spiritHealer: sinkAway,
  hawkRider: crashDown,
  ramBearer: turnToStone,
  champion: flyHome,
  awakened: flyHome,
  beast: crash,
  frostSpirit: melt,
  sandWorm: digIn,
  groveGiant: wither,
  tideStaff: flyHome,
  burningFists: flyHome,
  tideShaman: melt,
  magmaGolem: breakApart,
  smallGolem: breakApart,
  greatLance: flyHome,
  lightningSpears: flyHome,
  mammothRider: turnToStone,
  thunderbird: crashDown,
};

export class Falls {
  readonly #scene: Scene;
  readonly #effects: Effects;
  #falls: { body: Body; fall: Fall; age: number }[] = [];

  constructor(scene: Scene, effects: Effects) {
    this.#scene = scene;
    this.#effects = effects;
  }

  add(type: Shape, copy: boolean, body: Body): void {
    const detailed = this.#falls.length < MOST_DETAILED;
    const tools = { scene: this.#scene, effects: this.#effects, calm: isCalm(), detailed };
    const fall = (copy ? runOff : WAYS[type])(body, tools);
    fall.draw(0);
    this.#falls.push({ body, fall, age: 0 });
  }

  /** `elapsed` is play time in milliseconds. */
  update(elapsed: number): void {
    this.#falls = this.#falls.filter((one) => {
      one.age += elapsed;
      if (one.age < one.fall.ms) {
        one.fall.draw(one.age);
        return true;
      }
      one.fall.end?.();
      one.body.picture.destroy();
      return false;
    });
  }
}

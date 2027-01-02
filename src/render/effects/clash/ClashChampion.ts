import type { GameObjects, Scene } from 'phaser';
import type { PlayerId } from '../../../sim';
import type { Limb } from '../../drawings/draw';
import { FOUR, TRIBES } from '../../drawings/drawFigure';
import { RESTING } from '../../drawings/clash';
import { clashDrawings } from '../../fileArt';
import { angleOf, type Pose, solve } from './champion';
import { colorOf } from './Brush';
import { addLight, addPart } from './clashArt';
import { FlatCape, FlatSpirit } from './FlatSpirit';
import { PaintedCape, PaintedSpirit } from './PaintedSpirit';

const HEAD = 1.26;

/** What moves all the time, in flat shapes or in pictures. */
export interface Spirit {
  /** Behind the antlers, in the mouth and in the socket. */
  readonly behind: GameObjects.GameObject;
  readonly breath: GameObjects.GameObject;
  readonly eyes: GameObjects.GameObject;
  update: (pose: Pose, time: number, wind: number) => void;
}
export interface Cape {
  readonly object: GameObjects.Graphics | GameObjects.Container;
  update: (time: number, wind: number) => void;
}

interface LimbParts {
  upper: GameObjects.Image;
  light: GameObjects.Image;
  lower: GameObjects.Image;
  end: GameObjects.Image;
  resting: Limb;
}

/** A champion up close, put together from prepared parts so that it can move in any way. */
export class ClashChampion {
  readonly container: GameObjects.Container;
  readonly #cape: Cape;
  readonly #body: GameObjects.Container;
  readonly #strips: GameObjects.Image[];
  readonly #head: GameObjects.Container;
  readonly #spirit: Spirit;
  readonly #aura: GameObjects.Image;
  readonly #antlerLight: GameObjects.Image;
  readonly #tipNames: readonly (typeof FOUR)[number][];
  readonly #tips: GameObjects.Image[];
  /** The one behind first. */
  readonly #manes: readonly GameObjects.Image[];
  readonly #throat: GameObjects.Image;
  readonly #jaw: GameObjects.Image;
  readonly #staff: GameObjects.Container;
  readonly #orbit = clashDrawings().orbit;
  readonly #orbs: GameObjects.Image[];
  /** The far arm holds the staff from above, or is behind the body. */
  readonly #farArms: readonly { holds: boolean; group: GameObjects.Container; arm: LimbParts }[];
  readonly #farShoulder: GameObjects.Image;
  readonly #nearShoulder: GameObjects.Image;
  readonly #nearArm: LimbParts;
  readonly #legs: readonly { side: 'near' | 'far'; leg: LimbParts }[];

  constructor(scene: Scene, player: PlayerId) {
    const { jaw, antlers: crown, tips, isPainted } = clashDrawings();
    const part = (name: string) => addPart(scene, player, name);
    const group = (children: GameObjects.GameObject[]) =>
      scene.make.container({}, false).add(children);
    const arm = (side: 'near' | 'far', hand = `${side}-hand`): LimbParts => ({
      upper: part(`${side}-upper`),
      light: part(`${side}-upper-light`),
      lower: part(`${side}-fore`),
      end: part(hand),
      resting: RESTING[`${side}Arm`],
    });
    const leg = (side: 'near' | 'far'): LimbParts => ({
      upper: part(`${side}-thigh`),
      light: part(`${side}-thigh-light`),
      lower: part(`${side}-shin`),
      end: part('foot'),
      resting: RESTING[`${side}Leg`],
    });

    this.#cape = isPainted ? new PaintedCape(scene, player) : new FlatCape(scene);
    this.#spirit = isPainted ? new PaintedSpirit(scene, player) : new FlatSpirit(scene, player);
    this.#strips = FOUR.map((_, i) => part(`strip${i}`).setX(-19 + i * 12.5));
    this.#body = group([part('body'), ...this.#strips, part('mantle')]);

    this.#aura = addLight(scene, 'glow')
      .setPosition(-20, -34)
      .setScale(150 / 64)
      .setTint(colorOf(TRIBES[player][1]));
    this.#tips = tips.map(([name, x, y]) => addLight(scene, name).setPosition(x, y));
    this.#tipNames = tips.map(([name]) => name);
    this.#antlerLight = part('antlers-light');
    this.#manes = (isPainted ? ['mane0', 'mane1', 'mane2'] : ['mane']).map(part);
    this.#throat = part('throat');
    this.#jaw = part('jaw').setPosition(...jaw);
    const antlers = group([part('antlers'), this.#antlerLight, ...this.#tips])
      .setPosition(crown.x, crown.y)
      .setScale(crown.scale);
    this.#head = group([
      this.#aura,
      this.#spirit.behind,
      antlers,
      ...this.#manes,
      this.#throat,
      this.#spirit.breath,
      this.#jaw,
      part('skull'),
      this.#spirit.eyes,
      part('brow'),
    ]).setScale(HEAD);

    this.#orbs = FOUR.map((name) => addLight(scene, name));
    this.#staff = group([part('staff'), ...this.#orbs]);

    const list = ({ upper, light, lower, end }: LimbParts) => [upper, light, lower, end];
    this.#farArms = [false, true].map((holds) => {
      const parts = arm('far', isPainted && !holds ? 'far-claw' : undefined);
      return { holds, arm: parts, group: group(list(parts)) };
    });
    this.#farShoulder = part('far-shoulder');
    this.#nearShoulder = part('near-shoulder');
    this.#nearArm = arm('near');
    this.#legs = [
      { side: 'far', leg: leg('far') },
      { side: 'near', leg: leg('near') },
    ];
    const { upper, light, lower, end } = this.#nearArm;
    this.container = group([
      this.#cape.object,
      this.#farShoulder,
      ...this.#farArms.filter(({ holds }) => !holds).map(({ group: behind }) => behind),
      ...this.#legs.flatMap(({ leg: parts }) => list(parts)),
      this.#body,
      this.#head,
      this.#staff,
      ...this.#farArms.filter(({ holds }) => holds).map(({ group: before }) => before),
      upper,
      light,
      lower,
      this.#nearShoulder,
      end,
    ]);
  }

  /** Its hips are at 0,0 of the container. */
  pose(pose: Pose, time: number, wind: number): void {
    const rig = solve(pose);
    const { power, roar, flare, lean, staff } = pose;

    this.#cape.update(time, wind);
    this.#cape.object.setRotation(lean);
    this.#body.setRotation(lean);
    this.#strips.forEach((strip, i) => {
      strip.setRotation(-Math.sin(time * 2.4 + i) * 0.08);
    });

    for (const { holds, group, arm } of this.#farArms) {
      group.setVisible(holds === pose.both);
      place(arm, rig.farArm, power);
      arm.end.setRotation(pose.both ? staff : 0.6);
    }
    this.#farShoulder.setPosition(...rig.farArm.from).setVisible(!pose.both);
    for (const { side, leg } of this.#legs) place(leg, rig[`${side}Leg`], power);
    place(this.#nearArm, rig.nearArm, power);
    this.#nearArm.end.setRotation(staff);
    this.#nearShoulder.setPosition(...rig.nearArm.from);

    const [c, s] = [Math.cos(staff), Math.sin(staff)];
    const [hx, hy] = rig.nearArm.end;
    this.#staff.setPosition(hx + c * pose.grip, hy + s * pose.grip).setRotation(staff);
    this.#orbs.forEach((orb, i) => {
      const a = time * 3 + (i / 4) * Math.PI * 2;
      orb.setPosition(this.#orbit + Math.cos(a) * 15, Math.sin(a) * 17).setScale(0.7 / 2.5);
      this.#stir(orb, i, time);
    });

    this.#head.setPosition(...rig.head).setRotation(lean * 0.4 + pose.head);
    this.#spirit.update(pose, time, wind);
    this.#aura.setAlpha(0.45 * power);
    this.#antlerLight.setAlpha(power);
    this.#tips.forEach((tip, i) => {
      tip.setScale((0.8 + (0.4 + flare * 0.6) * 0.3) / 2.5);
      this.#stir(tip, FOUR.indexOf(this.#tipNames[i] ?? 'fire'), time);
    });
    this.#manes.forEach((mane, i) => {
      mane.setRotation(Math.sin(time * 3 - i * 0.7) * 0.03 - wind * 0.05 * i);
    });
    // The mouth is drawn wide open, from 30 above its middle.
    this.#throat.setScale(this.#throat.scaleX, this.#throat.scaleX * (0.63 + roar * 0.37));
    this.#throat.setY(-30 + 30 * (0.63 + roar * 0.37));
    this.#jaw.setRotation(roar * 0.5);
  }

  /** Elements never hold still: wind turns and fire flickers. */
  #stir(image: GameObjects.Image, element: number, time: number): void {
    const name = FOUR[element];
    if (name === 'air') image.setRotation(-time * 6);
    else if (name === 'fire') image.scaleY *= 1 + Math.sin(time * 13) * 0.12;
  }
}

/** Turns both halves of an arm or leg to where they should be. */
function place(parts: LimbParts, { from, joint, end }: Limb, power: number): void {
  const { upper, light, lower, resting } = parts;
  const turn = angleOf(from, joint) - angleOf(resting.from, resting.joint);
  upper.setPosition(...from).setRotation(turn);
  light
    .setPosition(...from)
    .setRotation(turn)
    .setAlpha(power);
  lower
    .setPosition(...joint)
    .setRotation(angleOf(joint, end) - angleOf(resting.joint, resting.end));
  parts.end.setPosition(...end);
}

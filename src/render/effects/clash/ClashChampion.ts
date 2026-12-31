import type { GameObjects, Scene } from 'phaser';
import type { PlayerId } from '../../../sim';
import { type Limb, mix, type Point } from '../../drawings/draw';
import { FOUR, PALETTES, TRIBES } from '../../drawings/drawFigure';
import { FUR, JAW, RESTING, STAFF } from '../../drawings/clash';
import { angleOf, type Pose, solve } from './champion';
import { Brush, colorOf } from './Brush';
import { addLight, addPart } from './clashArt';
import { drawBlaze, drawBreath, drawCrown, drawEye } from './spirit';

const TORSO = 78;
const HEAD = 1.26;
/** Antlers are a little larger than the rest of the head. */
const ANTLERS = { x: -2, y: 4, scale: 1.1 };
/** Elements at the tips of the antlers, on the left and right. */
const TIPS = [
  ['earth', -76, -128],
  ['fire', -50, -153],
  ['air', 58, -154],
  ['water', 84, -128],
] as const;

const hex = (color: readonly number[]) =>
  `#${color.map((part) => Math.round(part).toString(16).padStart(2, '0')).join('')}`;
/** One long strip of the cape for each element. */
const CAPE = FOUR.map((name) => {
  const color = mix(PALETTES[name].glow[2], FUR.deep, 0.25);
  return { color: hex(color), dark: hex(mix(color, '#241a4e', 0.52)) };
});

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
  readonly #player: PlayerId;
  readonly #cape: Brush;
  readonly #body: GameObjects.Container;
  readonly #strips: GameObjects.Image[];
  readonly #head: GameObjects.Container;
  readonly #behind: Brush;
  readonly #aura: GameObjects.Image;
  readonly #antlerLight: GameObjects.Image;
  readonly #tips: GameObjects.Image[];
  readonly #mane: GameObjects.Image;
  readonly #throat: GameObjects.Image;
  readonly #jaw: GameObjects.Image;
  readonly #breath: Brush;
  readonly #eyes: Brush;
  readonly #staff: GameObjects.Container;
  readonly #orbs: GameObjects.Image[];
  /** The far arm holds the staff from above, or is behind the body. */
  readonly #farArms: readonly { holds: boolean; group: GameObjects.Container; arm: LimbParts }[];
  readonly #farShoulder: GameObjects.Image;
  readonly #nearShoulder: GameObjects.Image;
  readonly #nearArm: LimbParts;
  readonly #legs: readonly { side: 'near' | 'far'; leg: LimbParts }[];

  constructor(scene: Scene, player: PlayerId) {
    this.#player = player;
    const part = (name: string) => addPart(scene, player, name);
    const group = (children: GameObjects.GameObject[]) =>
      scene.make.container({}, false).add(children);
    const brush = () => new Brush(scene.make.graphics({}, false));
    const arm = (side: 'near' | 'far'): LimbParts => ({
      upper: part(`${side}-upper`),
      light: part(`${side}-upper-light`),
      lower: part(`${side}-fore`),
      end: part(`${side}-hand`),
      resting: RESTING[`${side}Arm`],
    });
    const leg = (side: 'near' | 'far'): LimbParts => ({
      upper: part(`${side}-thigh`),
      light: part(`${side}-thigh-light`),
      lower: part(`${side}-shin`),
      end: part('foot'),
      resting: RESTING[`${side}Leg`],
    });

    this.#cape = brush();
    this.#strips = FOUR.map((_, i) => part(`strip${i}`).setX(-19 + i * 12.5));
    this.#body = group([part('body'), ...this.#strips, part('mantle')]);

    this.#behind = brush();
    this.#aura = addLight(scene, 'glow')
      .setPosition(-20, -34)
      .setScale(150 / 64)
      .setTint(colorOf(TRIBES[player][1]));
    this.#tips = TIPS.map(([name, x, y]) => addLight(scene, name).setPosition(x, y));
    this.#antlerLight = part('antlers-light');
    this.#mane = part('mane');
    this.#throat = part('throat');
    this.#jaw = part('jaw').setPosition(...JAW);
    this.#breath = brush();
    this.#eyes = brush();
    const antlers = group([part('antlers'), this.#antlerLight, ...this.#tips])
      .setPosition(ANTLERS.x, ANTLERS.y)
      .setScale(ANTLERS.scale);
    this.#head = group([
      this.#aura,
      this.#behind.graphics,
      antlers,
      this.#mane,
      this.#throat,
      this.#breath.graphics,
      this.#jaw,
      part('skull'),
      this.#eyes.graphics,
      part('brow'),
    ]).setScale(HEAD);

    this.#orbs = FOUR.map((name) => addLight(scene, name));
    this.#staff = group([part('staff'), ...this.#orbs]);

    const list = ({ upper, light, lower, end }: LimbParts) => [upper, light, lower, end];
    this.#farArms = [false, true].map((holds) => {
      const parts = arm('far');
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
      this.#cape.graphics,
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

    this.#drawCape(time, wind);
    this.#cape.graphics.setRotation(lean);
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
      orb.setPosition(STAFF + 40 + Math.cos(a) * 15, Math.sin(a) * 17).setScale(0.7 / 2.5);
      this.#stir(orb, i, time);
    });

    this.#head.setPosition(...rig.head).setRotation(lean * 0.4 + pose.head);
    this.#behind.clear();
    drawCrown(this.#behind, this.#player, power, time);
    drawBlaze(this.#behind, this.#player, power, time, wind);
    this.#aura.setAlpha(0.45 * power);
    this.#antlerLight.setAlpha(power);
    this.#tips.forEach((tip, i) => {
      tip.setScale((0.8 + (0.4 + flare * 0.6) * 0.3) / 2.5);
      this.#stir(tip, FOUR.indexOf(TIPS[i]?.[0] ?? 'fire'), time);
    });
    this.#mane.setRotation(Math.sin(time * 3) * 0.03);
    // The mouth is drawn wide open, from 30 above its middle.
    this.#throat.setScale(this.#throat.scaleX, this.#throat.scaleX * (0.63 + roar * 0.37));
    this.#throat.setY(-30 + 30 * (0.63 + roar * 0.37));
    this.#breath.clear();
    drawBreath(this.#breath, this.#player, roar, time);
    this.#jaw.setRotation(roar * 0.5);
    this.#eyes.clear();
    drawEye(this.#eyes, this.#player, pose, time);
  }

  /** Elements never hold still: wind turns and fire flickers. */
  #stir(image: GameObjects.Image, element: number, time: number): void {
    const name = FOUR[element];
    if (name === 'air') image.setRotation(-time * 6);
    else if (name === 'fire') image.scaleY *= 1 + Math.sin(time * 13) * 0.12;
  }

  #drawCape(time: number, wind: number): void {
    this.#cape.clear();
    CAPE.forEach(({ color, dark }, i) => {
      const s = (k: number) => Math.sin(time * 3 + i + k) * 5;
      const x = -34 + i * 15;
      const path: Point[] = [
        [x, -TORSO + 4],
        [x - 26 - wind * 26 + s(0), -34 - wind * 14],
        [x - 36 - wind * 70 + s(1), 24 - wind * 34],
        [x - 48 - wind * 112 + s(2) * 2, 78 - wind * 56 + (i % 2) * 12],
      ];
      this.#cape.ribbon(path, [22, 28, 28, 2], dark);
      // The lit part leaves a dark edge on the left.
      this.#cape.ribbon(
        path.map(([px, py]): Point => [px + 2.4, py - 1.5]),
        [17, 22, 22, 1],
        color,
      );
    });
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

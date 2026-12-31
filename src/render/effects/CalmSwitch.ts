import { Input, type Scene } from 'phaser';
import { COLORS, textStyle } from '../style';
import { isCalm, setCalm } from './calm';

/** Lets the player choose fewer, softer effects. Below the clock, away from the battle. */
const PLACE = { x: 1208, y: 116, width: 120, height: 88 };

export function addCalmSwitch(scene: Scene): void {
  const { x, y, width, height } = PLACE;
  scene.add
    .rectangle(x, y, width, height - 20, COLORS.shade, 0.6)
    .setRounded(22)
    .setDepth(1.1);
  const label = scene.add
    .text(x, y, '', { ...textStyle(24), align: 'center' })
    .setOrigin(0.5)
    .setLineSpacing(-4)
    .setDepth(1.1);
  const show = () => label.setText(isCalm() ? 'Effects\ncalm' : 'Effects\nfull');
  show();
  scene.add
    .zone(x, y, width, height)
    .setDepth(1.1)
    .setInteractive()
    .on(Input.Events.GAMEOBJECT_POINTER_DOWN, () => {
      setCalm(!isCalm());
      show();
    });
}

import type { GameObjects, Scene } from 'phaser';
import { ELEMENTS } from '../sim';
import { PLACES } from './map';
import { COLORS } from './style';

const OUTLINE = 0x2a1c14;
const HIDE = 0x8a5a36;
const HIDE_LIT = 0xb07a48;
const BONE = 0xe8dcc0;
const DOOR = 0xffc24a;

/** A stand-in for the great lodge: a round hide roof under a crown of tusks, one per element. */
export function addGreatLodge(scene: Scene): GameObjects.Graphics {
  const { x, y } = PLACES.lodge;
  const g = scene.add.graphics({ x, y });
  g.fillStyle(0x000000, 0.2).fillEllipse(0, 30, 112, 22);

  // Tusks behind the roof, leaning outwards, each with the light of an element.
  ELEMENTS.forEach((element, i) => {
    const side = i - (ELEMENTS.length - 1) / 2;
    const [foot, tip] = [side * 18, side * 31];
    const top = -52 + Math.abs(side) * 9;
    g.lineStyle(11, OUTLINE).lineBetween(foot, 0, tip, top);
    g.lineStyle(6, BONE).lineBetween(foot, 0, tip, top);
    g.fillStyle(OUTLINE).fillCircle(tip, top, 9);
    g.fillStyle(COLORS[element]).fillCircle(tip, top, 6);
  });

  const dome = (width: number, height: number) => {
    g.beginPath();
    g.moveTo(-width, 28);
    for (let step = 0; step <= 24; step++) {
      const angle = Math.PI * (1 - step / 24);
      g.lineTo(Math.cos(angle) * width, 28 - Math.sin(angle) * height);
    }
    g.closePath().fillPath();
  };
  g.fillStyle(OUTLINE);
  dome(54, 58);
  g.fillStyle(HIDE);
  dome(50, 54);
  g.fillStyle(HIDE_LIT);
  dome(34, 52);
  g.fillStyle(HIDE);
  dome(24, 50);

  g.fillStyle(OUTLINE).fillRoundedRect(-17, -9, 34, 38, { tl: 17, tr: 17, bl: 0, br: 0 });
  g.fillStyle(DOOR).fillRoundedRect(-12, -4, 24, 33, { tl: 12, tr: 12, bl: 0, br: 0 });
  return g;
}

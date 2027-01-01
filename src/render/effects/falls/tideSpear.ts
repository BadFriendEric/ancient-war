import { EFFECTS, SHARPNESS } from '../effectArt';
import { between, type Body, type Fall, mixed, once, random, type Tools } from './body';

const BURSTS = 130;
/** The spear flies up, lands on its tip, quivers, and fades. */
const SPEAR = { lands: 520, still: 900, gone: 1_150, high: 92 };

/** Tide Spear: bursts into a splash. Its spear sticks in the road for a moment. */
export function splash(
  { picture, feet, away, level }: Body,
  { scene, effects, calm, detailed }: Tools,
): Fall {
  const { scaleX, scaleY } = picture;
  const size = 0.85 + level * 0.15;
  const spear = detailed
    ? scene.add
        .image(feet.x, feet.y, EFFECTS, 'spear')
        .setOrigin(0.5, 0.93)
        .setScale(size / SHARPNESS)
        .setDepth(picture.depth + 0.000005)
        .setVisible(false)
    : null;
  const to = { x: feet.x + away * 20 * size, y: feet.y + 4 };
  const burst = once(() => {
    effects.bloom('water', { x: feet.x, y: feet.y + 3 }, 1.5 * size, 0, true);
    puddle(effects, feet, 0.9 * size, 800);
    if (!detailed) return;
    effects.bloom('water', { x: feet.x - 22 * size, y: feet.y }, 0.95 * size, 50);
    effects.bloom('water', { x: feet.x + 22 * size, y: feet.y }, 0.95 * size, 80);
    const chest = { x: feet.x, y: feet.y - 44 * size };
    effects.burst(chest, [{ element: 'water', share: 1 }], 18, 1.15);
  });
  const stick = once(() => {
    spear?.setFrame('spear-stuck');
    if (!calm) effects.cloud(to, 'dust', 2);
  });
  return {
    ms: detailed ? SPEAR.gone : 420,
    draw: (age) => {
      // Swells up like a drop, and then there is only water.
      const swell = between(age, 0, BURSTS);
      const gone = between(age, BURSTS, BURSTS + (calm ? 300 : 90));
      picture.setAlpha(1 - gone).setTint(mixedBlue(swell));
      if (!calm)
        picture.setScale(scaleX * (1 + 0.16 * swell), scaleY * (1 - 0.1 * swell - gone * 0.5));
      if (age >= BURSTS) burst();
      if (spear === null || age < BURSTS) return;
      spear.setVisible(true).setAlpha(1 - between(age, SPEAR.still, SPEAR.gone));
      const flown = calm ? 1 : between(age, BURSTS, SPEAR.lands);
      const up = Math.sin(flown * Math.PI) * SPEAR.high * size;
      if (flown === 1) stick();
      // Turns once in the air, and quivers after it has landed.
      const quiver = calm ? 0 : 1 - between(age, SPEAR.lands, SPEAR.still);
      const angle =
        flown < 1
          ? away * 360 * (flown - 1)
          : Math.sin((age - SPEAR.lands) / 17) * 11 * quiver * quiver;
      spear
        .setPosition(feet.x + (to.x - feet.x) * flown, to.y - up - (1 - flown) * 40 * size)
        .setAngle(angle + away * 7);
    },
    end: () => spear?.destroy(),
  };
}

const mixedBlue = (t: number) => mixed(0xffffff, 0x6fc4ff, t);

/** Water that is left on the road, and dries up. */
export function puddle(
  effects: Tools['effects'],
  { x, y }: Body['feet'],
  size: number,
  life: number,
): void {
  effects.pieces.add({
    picture: 'puddle',
    x,
    y: y + 3,
    life,
    from: size * 0.5,
    to: size * 1.15,
    angle: random(-3, 3),
    alpha: 0.9,
    fadesAfter: 0.55,
    ground: true,
  });
}

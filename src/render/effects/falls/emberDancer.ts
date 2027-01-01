import { TintModes } from 'phaser';
import { type Body, clamp, type Fall, mixed, random, type Tools } from './body';

/** Ember Dancer: spins one last time, flares up, and is gone. Glowing ash drifts down. */
export function burnOut(
  { picture, feet, away, level }: Body,
  { effects, calm, detailed }: Tools,
): Fall {
  const { scaleX, scaleY } = picture;
  const spin = 330;
  const ms = 540;
  const size = 0.85 + level * 0.15;
  const ash = (count: number) => {
    for (let i = 0; i < count; i++) {
      effects.pieces.add({
        picture: 'ash',
        x: feet.x + random(-34, 34) * size,
        y: feet.y - random(45, 120) * size,
        vx: random(-16, 16),
        vy: random(8, 34),
        gravity: 14,
        life: random(900, 1_700),
        delay: random(0, 200),
        from: random(0.9, 1.5),
        to: 0.5,
        angle: random(0, 360),
        spin: random(-130, 130),
        fadesAfter: 0.55,
      });
    }
  };
  let flared = false;
  let ringed = false;
  return {
    ms,
    draw: (age) => {
      const turn = clamp(age / spin);
      const gone = clamp((age - spin) / (ms - spin));
      if (!ringed && detailed) {
        ringed = true;
        effects.ring({ x: feet.x, y: feet.y - 30 }, 'fire', 0.95 * size, 0.3, 40, 340);
      }
      if (!flared && age >= spin) {
        flared = true;
        effects.bloom('fire', { x: picture.x, y: feet.y + 2 }, 1.45 * size, 0, true);
        if (detailed) {
          effects.bloom('fire', { x: picture.x - 20 * size, y: feet.y }, 0.8 * size, 50);
          effects.bloom('fire', { x: picture.x + 20 * size, y: feet.y }, 0.8 * size, 80);
        }
        ash(calm ? 4 : detailed ? 14 : 4);
      }
      if (calm) {
        picture.setAlpha(1 - gone).setTint(mixed(0xffffff, 0xffa040, turn));
        return;
      }
      // Faster and faster, twice around.
      const round = Math.cos(turn * turn * Math.PI * 4);
      const lift = turn * turn * 24 + gone * 26;
      picture
        .setPosition(feet.x + away * 14 * turn, feet.y - lift)
        .setScale(scaleX * round * (1 - 0.8 * gone), scaleY * (1 + 0.1 * turn + 0.5 * gone))
        .setAlpha(1 - gone * gone);
      if (age < spin) picture.setTint(mixed(0xffffff, 0xff9a3c, turn));
      else picture.setTintMode(TintModes.FILL).setTint(mixed(0xffd76a, 0xff6a1f, gone));
    },
  };
}

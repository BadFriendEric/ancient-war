import { between, type Body, eased, type Fall, once, random, type Tools } from './body';
import { puddle } from './tideSpear';

const MELTS = 480;

/** A copy from a Mirror Pool, whatever it is a copy of: loses its shape and runs off as water. */
export function runOff({ picture, feet, level }: Body, { effects, calm, detailed }: Tools): Fall {
  const { scaleX, scaleY } = picture;
  const size = 0.85 + level * 0.15;
  const melt = once(() => {
    puddle(effects, feet, 1.25 * size, 1_100);
    if (!detailed) return;
    for (let i = 0; i < (calm ? 3 : 12); i++) {
      // Drops run down its sides and out over the road.
      const side = i % 2 === 0 ? 1 : -1;
      effects.pieces.add({
        picture: 'water-shard',
        x: feet.x + side * random(6, 26) * size,
        y: feet.y - random(20, 80) * size,
        vx: side * random(15, 60),
        vy: random(-20, 40),
        gravity: 420,
        life: random(260, 460),
        delay: random(0, 260),
        from: random(1.1, 1.6),
        to: 0.7,
        aims: true,
      });
    }
  });
  return {
    ms: MELTS,
    draw: (age) => {
      const t = between(age, 0, MELTS);
      melt();
      if (calm) {
        picture.setAlpha(1 - t);
        return;
      }
      const sunk = eased(t);
      const wobble = Math.sin(t * 20) * 0.07 * (1 - t);
      picture
        .setScale(scaleX * (1 + 0.75 * sunk * sunk - wobble), scaleY * (1 - 0.93 * sunk + wobble))
        .setAlpha(1 - between(t, 0.75, 1));
    },
  };
}

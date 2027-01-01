import { SHAKE } from '../../screenShake';
import { between, type Body, type Fall, mixed, once, random, type Tools } from './body';

const FALLING = 1_000;
/** When it hits the ground, as a share of its fall. */
export const IMPACT = 0.66;
const GONE = { from: 1_250, ms: 450 };
const QUAKE = { ms: 320, strength: 0.014 };

/** Beast: rears up, falls slowly and heavily, and the ground shakes. */
export function crash(
  { picture, feet, away, falling }: Body,
  { scene, effects, calm }: Tools,
): Fall {
  const { scaleX, scaleY } = picture;
  const drawn = falling(0);
  const quake = once(() => {
    if (!calm) scene.cameras.main.shake(QUAKE.ms, QUAKE.strength * SHAKE, true);
    for (const k of [-1.6, -0.5, 0.6, 1.7]) {
      effects.cloud({ x: feet.x + k * 44, y: feet.y + 4 }, 'dust', calm ? 1 : 5);
    }
    effects.ring({ x: feet.x - away * 20, y: feet.y }, 'earth', 2, 0.3, 0, 480);
    // Stones jump out from under it.
    for (let i = 0; i < (calm ? 0 : 14); i++) {
      const across = random(-1, 1);
      effects.pieces.add({
        picture: 'earth-shard',
        x: feet.x + across * 80,
        y: feet.y + random(-4, 8),
        vx: across * 170,
        vy: random(-330, -150),
        gravity: 900,
        life: random(420, 680),
        from: random(0.8, 1.6),
        to: 0.8,
        angle: random(0, 360),
        spin: random(-500, 500),
        fadesAfter: 0.8,
      });
    }
  });
  return {
    ms: GONE.from + GONE.ms,
    draw: (age) => {
      const t = between(age, 0, FALLING);
      if (drawn) falling(Math.min(0.999, t));
      else if (!calm) {
        // Back onto its hind legs, and then all the way over.
        const up = Math.sin(between(t, 0, IMPACT) * Math.PI);
        const over = between(t, IMPACT * 0.6, IMPACT);
        picture.setAngle(away * (20 * up + 78 * over * over));
      }
      if (t >= IMPACT) quake();
      // The heavy body gives way once when it hits the ground.
      const give = calm ? 0 : Math.sin(between(t, IMPACT, IMPACT + 0.2) * Math.PI) * 0.07;
      const gone = between(age, GONE.from, GONE.from + GONE.ms);
      picture
        .setScale(scaleX * (1 + give), scaleY * (1 - give))
        .setTint(mixed(0xffffff, 0x9c8c92, between(t, IMPACT, 1)))
        .setAlpha(1 - gone);
      if (gone > 0) picture.setY(feet.y + gone * 10);
    },
  };
}

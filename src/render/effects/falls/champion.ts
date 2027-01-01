import { TintModes } from 'phaser';
import { EFFECTS, SHARPNESS } from '../effectArt';
import { between, type Body, clamp, eased, type Fall, mixed, once, type Tools } from './body';

const KNEES = 420;
const RISES = 620;
const GONE = { from: 760, ms: 420 };
/** How fast the light flies, in pixels per millisecond, and how long it takes at least and at most. */
const LIGHT = { speed: 0.9, least: 450, most: 900, up: 92, arc: 70, every: 26 };
const COLORS = [0x7fd2ff, 0xff7a55] as const;

/** Champion: falls to its knees. Its spirit flies home as a light, because it will return. */
export function flyHome(
  { picture, player, feet, away, home, falling }: Body,
  { scene, effects, calm }: Tools,
): Fall {
  const from = { x: feet.x, y: feet.y - LIGHT.up };
  const to = { x: home.x, y: home.y - 20 };
  const far = Math.hypot(to.x - from.x, to.y - from.y);
  const flight = Math.min(LIGHT.most, Math.max(LIGHT.least, far / LIGHT.speed));
  const light = scene.add
    .image(from.x, from.y, EFFECTS, `soul${String(player)}`)
    .setDepth(0.16)
    .setVisible(false);
  const drawn = falling(0);
  let trail = 0;
  const thud = once(() => {
    effects.cloud(feet, 'dust', 5);
  });
  const arrive = once(() => {
    effects.ring({ x: to.x, y: to.y + 20 }, player === 0 ? 'water' : 'fire', 1.1, 0.4);
  });
  return {
    ms: RISES + flight + 160,
    draw: (age) => {
      const down = between(age, 0, KNEES);
      if (drawn) falling(Math.min(0.999, down));
      else if (!calm) picture.setAngle(away * 24 * down * down).setY(feet.y + 8 * down);
      if (down === 1) thud();
      // The body becomes light too, and thins out.
      const gone = between(age, GONE.from, GONE.from + GONE.ms);
      picture.setAlpha(gone > 0 ? 0.6 * (1 - gone) : 1);
      if (gone > 0) picture.setTintMode(TintModes.FILL).setTint(COLORS[player]);
      else picture.setTint(mixed(0xffffff, 0x9a90a8, down));

      if (age < KNEES) return;
      const risen = between(age, KNEES, RISES);
      // Hangs over the champion for a moment, and then goes faster and faster.
      const flown = clamp((age - RISES) / flight);
      const way = flown * flown * (1.6 - 0.6 * flown);
      const size =
        (0.3 + 0.7 * eased(risen)) * (1 - between(age, RISES + flight, RISES + flight + 160));
      light
        .setVisible(true)
        .setScale((size * (calm ? 0.8 : 1 + 0.08 * Math.sin(age / 40))) / SHARPNESS)
        .setPosition(
          from.x + (to.x - from.x) * way,
          from.y + (to.y - from.y) * way - Math.sin(way * Math.PI) * LIGHT.arc + 26 * (1 - risen),
        );
      if (flown === 1) arrive();
      if (calm || flown === 0 || flown === 1 || age - trail < LIGHT.every) return;
      trail = age;
      effects.pieces.add({
        picture: `soul${String(player)}`,
        x: light.x,
        y: light.y,
        life: 380,
        from: 0.62,
        to: 0.05,
        alpha: 0.75,
        fadesAfter: 0.3,
      });
    },
    end: () => {
      light.destroy();
    },
  };
}

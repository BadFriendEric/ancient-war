import { between, type Body, type Fall, once, random, type Tools } from './body';

const SCATTERS = 400;
const HIGH = 92;

/** Wind Slinger: whirled up into the air, where it scatters like leaves. */
export function blowAway(
  { picture, feet, away, level }: Body,
  { effects, calm, detailed }: Tools,
): Fall {
  const { scaleX, scaleY } = picture;
  const size = 0.85 + level * 0.15;
  // In front of the wind that carries it.
  picture.setDepth(0.151);
  const whirl = once(() => {
    effects.bloom('air', { x: feet.x, y: feet.y + 3 }, 1.15 * size, 0, true);
    if (!detailed) return;
    effects.bloom('air', { x: feet.x + away * 6, y: feet.y - 26 }, 1.2 * size, 130);
    effects.bloom('air', { x: feet.x + away * 12, y: feet.y - 54 }, 1.1 * size, 260);
  });
  const scatter = once(() => {
    const count = calm ? 4 : detailed ? 15 : 4;
    const high = calm ? 50 : HIGH + 34;
    for (let i = 0; i < count; i++) {
      // Out in all directions, and then they drift down.
      const angle = (i / count) * Math.PI * 2 + random(-0.3, 0.3);
      const speed = calm ? 15 : random(40, 125);
      effects.pieces.add({
        picture: i % 3 === 2 ? 'leaf' : 'feather',
        x: feet.x + away * 16 + Math.cos(angle) * 10,
        y: feet.y - high * size + Math.sin(angle) * 14,
        vx: Math.cos(angle) * speed + away * 18,
        vy: Math.sin(angle) * speed * 0.6 - 24,
        gravity: 95,
        life: random(750, 1_350),
        from: random(0.95, 1.5) * size,
        to: 0.7,
        angle: random(0, 360),
        spin: random(-300, 300),
        fadesAfter: 0.6,
      });
    }
    if (detailed) effects.ring({ x: feet.x + away * 16, y: feet.y - high * size }, 'air', 0.9, 1);
  });
  return {
    ms: 480,
    draw: (age) => {
      const up = between(age, 0, SCATTERS);
      const gone = between(age, SCATTERS - 60, 480);
      if (!calm) whirl();
      if (age >= SCATTERS - 40) scatter();
      picture.setAlpha(1 - gone);
      if (calm) return;
      // Faster and faster, and a little smaller each time around.
      const round = Math.cos(up * up * Math.PI * 6);
      const left = 1 - 0.15 * up - 0.5 * gone;
      picture
        .setPosition(
          feet.x + away * (16 * up + Math.sin(up * 9) * 8),
          feet.y - up * up * HIGH * size,
        )
        .setScale(scaleX * round * left, scaleY * left)
        .setAngle(away * 20 * up);
    },
  };
}

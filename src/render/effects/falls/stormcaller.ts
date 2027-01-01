import { between, type Body, type Fall, mixed, once, random, type Tools } from './body';

const COLLAPSED = 330;
/** From its feet up to the point it is drawn into. */
const POINT = 74;
const SKY = 170;

/** Stormcaller: its cloud collapses into itself, with one last bolt into the ground. */
export function collapse({ picture, feet }: Body, { effects, calm, detailed }: Tools): Fall {
  const { scaleX, scaleY } = picture;
  const point = { x: feet.x, y: feet.y - POINT };
  const draw = once(() => {
    if (!detailed || calm) return;
    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * Math.PI * 2;
      const far = random(70, 120);
      const life = random(190, COLLAPSED - 40);
      const from = { x: point.x + Math.cos(angle) * far, y: point.y + Math.sin(angle) * far * 0.7 };
      effects.pieces.add({
        picture: i % 2 === 0 ? 'fire-streak' : 'air-streak',
        ...from,
        vx: ((point.x - from.x) * 1_000) / life,
        vy: ((point.y - from.y) * 1_000) / life,
        life,
        delay: COLLAPSED - 30 - life,
        from: 1.2,
        to: 0.5,
        aims: true,
        fadesAfter: 0.95,
      });
    }
  });
  const strike = once(() => {
    effects.bolt({ x: point.x + random(-24, 24), y: point.y - SKY }, point);
    effects.bolt(point, feet);
    effects.ring(feet, 'fire', 1.1, 0.36);
    effects.pieces.add({
      picture: 'shadow',
      ...feet,
      life: 900,
      from: 1.1,
      to: 1.2,
      alpha: 0.5,
      fadesAfter: 0.4,
      ground: true,
    });
    if (!detailed) return;
    effects.cloud(feet, 'smoke', 4);
    effects.burst({ x: feet.x, y: feet.y - 8 }, SPARKS, 14, 1);
  });
  return {
    ms: 600,
    draw: (age) => {
      draw();
      const t = between(age, 0, COLLAPSED);
      const left = calm ? 1 : 1 - t * t * t * 0.96;
      if (age >= COLLAPSED) strike();
      picture
        .setPosition(feet.x, point.y + POINT * left)
        // Trembles while it gives way.
        .setAngle(calm ? 0 : Math.sin(age / 14) * 5 * t)
        .setScale(scaleX * left, scaleY * left)
        .setTint(mixed(0xffffff, 0x5a4470, t))
        .setAlpha(calm ? 1 - t : age < COLLAPSED ? 1 : 0);
    },
  };
}

const SPARKS = [
  { element: 'fire', share: 0.5 },
  { element: 'air', share: 0.5 },
] as const;

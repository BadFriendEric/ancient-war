import { SHAKE } from '../../screenShake';
import { type Body, between, type Fall, once, random, type Tools } from './body';
import { crumble } from './stoneBearer';

const FALLING = 1_900;
const IMPACT = 0.46;

/** Moss Ram: its knees give way. Then it is a rock on the road, and flowers open on it. */
export function turnToStone(body: Body, tools: Tools): Fall {
  const { feet, falling } = body;
  if (!falling(0)) return crumble(body, tools);
  const { scene, effects, calm, detailed } = tools;
  const thud = once(() => {
    for (const k of [-1, 0, 1]) {
      effects.cloud({ x: feet.x + k * 36, y: feet.y + 3 }, 'dust', calm ? 1 : 4);
    }
    effects.ring(feet, 'earth', 1.7, 0.3, 0, 440);
    if (calm) return;
    scene.cameras.main.shake(200, 0.006 * SHAKE, true);
    for (let i = 0; i < (detailed ? 9 : 3); i++) {
      const across = random(-1, 1);
      effects.pieces.add({
        picture: 'rubble',
        x: feet.x + across * 46,
        y: feet.y + random(-3, 6),
        vx: across * 130,
        vy: random(-230, -110),
        gravity: 850,
        life: random(360, 560),
        from: random(0.6, 1.2),
        to: 0.6,
        angle: random(0, 360),
        spin: random(-400, 400),
        fadesAfter: 0.8,
      });
    }
  });
  return {
    ms: FALLING,
    draw: (age) => {
      const t = between(age, 0, FALLING);
      falling(Math.min(0.999, t));
      if (t >= IMPACT) thud();
    },
  };
}

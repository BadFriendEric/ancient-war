import { type Body, between, type Fall, once, random, type Tools } from './body';
import { blowAway } from './windSlinger';

const FALLING = 1_150;
const IMPACT = 0.58;

/** Hawk Rider: one last beat of the wings, a crash, and a cloud of feathers that sinks slowly. */
export function crashDown(body: Body, tools: Tools): Fall {
  const { feet, falling } = body;
  if (!falling(0)) return blowAway(body, tools);
  const { effects, calm, detailed } = tools;
  const feathers = (count: number, high: number, force: number) => {
    for (let i = 0; i < count; i++) {
      effects.pieces.add({
        picture: 'feather',
        x: feet.x + random(-60, 60),
        y: feet.y - high + random(-20, 20),
        vx: random(-1, 1) * force,
        vy: random(-1, 0.1) * force,
        gravity: 85,
        life: random(900, 1_600),
        delay: random(0, 120),
        from: random(0.65, 1.1),
        to: 0.6,
        angle: random(0, 360),
        spin: random(-220, 220),
        fadesAfter: 0.65,
      });
    }
  };
  const struck = once(() => {
    feathers(calm ? 2 : detailed ? 5 : 2, 64, 70);
  });
  const crash = once(() => {
    effects.cloud(feet, 'dust', calm ? 1 : 6);
    if (detailed) effects.ring({ x: feet.x, y: feet.y }, 'air', 1.3, 0.34);
    feathers(calm ? 3 : detailed ? 10 : 3, 18, 120);
  });
  return {
    ms: FALLING,
    draw: (age) => {
      const t = between(age, 0, FALLING);
      falling(Math.min(0.999, t));
      if (t >= 0.14) struck();
      if (t >= IMPACT) crash();
    },
  };
}

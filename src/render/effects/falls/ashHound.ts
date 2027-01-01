import { type Body, between, type Fall, once, random, type Tools } from './body';
import { burnOut } from './emberDancer';

const FALLING = 1_000;
/** When its body hits the ground and turns to ash, as a share of its fall. */
const IMPACT = 0.46;

/** Ash Hound: howls, drops, and the wind takes its ash. Its skull is the last thing to go. */
export function turnToAsh(body: Body, tools: Tools): Fall {
  const { feet, away, falling } = body;
  if (!falling(0)) return burnOut(body, tools);
  const { effects, calm, detailed } = tools;
  const scatter = once(() => {
    effects.cloud(feet, 'smoke', calm ? 1 : 3);
    const count = calm ? 4 : detailed ? 16 : 5;
    for (let i = 0; i < count; i++) {
      effects.pieces.add({
        picture: 'ash',
        x: feet.x + random(-38, 30),
        y: feet.y - random(4, 26),
        vx: away * random(20, 90),
        vy: random(-70, -18),
        gravity: 30,
        life: random(700, 1_400),
        delay: random(0, 380),
        from: random(0.45, 0.95),
        to: 0.3,
        angle: random(0, 360),
        spin: random(-160, 160),
        fadesAfter: 0.5,
      });
    }
  });
  return {
    ms: FALLING,
    draw: (age) => {
      const t = between(age, 0, FALLING);
      falling(Math.min(0.999, t));
      if (t >= IMPACT) scatter();
    },
  };
}

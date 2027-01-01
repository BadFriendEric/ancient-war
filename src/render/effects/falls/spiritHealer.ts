import { type Body, between, type Fall, once, type Tools } from './body';
import { puddle, splash } from './tideSpear';

const FALLING = 1_900;

/** Spirit Healer: sinks into its own spring. Its last drop falls, and a water lily opens there. */
export function sinkAway(body: Body, tools: Tools): Fall {
  const { feet, falling } = body;
  if (!falling(0)) return splash(body, tools);
  const { effects } = tools;
  const sink = once(() => {
    puddle(effects, feet, 1.1, 1_300);
    effects.ring({ x: feet.x, y: feet.y + 2 }, 'water', 1, 0.3);
  });
  return {
    ms: FALLING,
    draw: (age) => {
      const t = between(age, 0, FALLING);
      falling(Math.min(0.999, t));
      if (t >= 0.36) sink();
    },
  };
}

import type { ElementType } from '../../../sim';
import { between, type Body, type Fall, mixed, once, random, type Tools } from './body';

const MS = 900;
const FADE = { from: 620, ms: 280 };

/** Melts, digs itself in or sinks back into the ground. Its pictures show how. */
const sink =
  (color: number, element: ElementType, pieces: 'rubble' | null) =>
  ({ picture, feet, falling }: Body, { effects, calm, detailed }: Tools): Fall => {
    const { scaleX, scaleY } = picture;
    const drawn = falling(0);
    const begin = once(() => {
      effects.ring({ x: feet.x, y: feet.y }, element, 1.6, 0.3, 0, 460);
      if (calm || !detailed || pieces === null) return;
      for (let i = 0; i < 12; i++) {
        effects.pieces.add({
          picture: pieces,
          x: feet.x + random(-50, 50),
          y: feet.y,
          vx: random(-150, 150),
          vy: random(-320, -140),
          gravity: 900,
          life: random(400, 640),
          from: random(0.8, 1.5),
          to: 0.7,
          angle: random(0, 360),
          spin: random(-400, 400),
          fadesAfter: 0.7,
        });
      }
    });
    return {
      ms: MS,
      draw: (age) => {
        begin();
        const t = between(age, 0, FADE.from);
        if (drawn) falling(Math.min(0.999, t));
        else picture.setScale(scaleX, scaleY * (1 - t * 0.9)).setTint(mixed(0xffffff, color, t));
        picture.setAlpha(1 - between(age, FADE.from, FADE.from + FADE.ms));
      },
    };
  };

export const melt = sink(0x9fe0f8, 'water', null);
export const digIn = sink(0xeab05c, 'earth', 'rubble');
export const breakApart = sink(0xff9a2a, 'fire', 'rubble');
export const wither = sink(0x86b548, 'earth', 'rubble');

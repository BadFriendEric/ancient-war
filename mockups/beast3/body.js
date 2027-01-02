// Shapes that several styles share: feet that bend at the ball, and hands that close around a shaft.
import { plus, turned } from './rig.js';
import { form } from './paint.js';

/** A foot in the world. The toes stay flat on the ground while the heel lifts. */
export function footForm({ end, roll }, b, { thick = 1, toe = 1, grow = 0 } = {}) {
  const f = b.foot;
  const h = b.ankle;
  const put = ([x, y]) => plus(end, turned([x, y], roll));
  const ball = [f * 0.62, h];
  const bend = roll > 0 ? -roll * 0.85 : 0;
  const tip = ([x, y]) => put(plus(ball, turned([x - ball[0], y - ball[1]], bend)));
  const g = grow;
  return {
    shape: form([
      put([-f * 0.3 * thick - g, -h * 0.75 - g]), put([-f * 0.42 - g, h * 0.45]), put([-f * 0.3 - g * 0.5, h + g]), put([f * 0.16, h * 0.9 + g]), put([ball[0], h + g]),
      tip([f * (0.62 + 0.42 * toe), h + g]), tip([f * (0.62 + 0.52 * toe) + g, h * 0.62]), tip([f * 0.66, h * 0.02 - g]), put([f * 0.3 * thick + g, -h * 0.75 - g]),
    ]),
    put, tip,
  };
}

/** Fingers around a shaft that runs along x: one shape for each, and the back of the hand. */
export function fistForms(r, shaft = 4) {
  const fingers = [-0.78, -0.26, 0.26, 0.78].map((k, i) => {
    const [x, w, low] = [k * r, r * 0.29, shaft + r * (i === 0 ? 0.42 : i === 3 ? 0.4 : 0.55)];
    return form([[x - w, -r * 0.62], [x + w, -r * 0.66], [x + w * 1.05, low * 0.4], [x + w * 0.8, low], [x - w * 0.8, low], [x - w * 1.05, low * 0.4]]);
  });
  return { fingers, palm: form([[-r * 1.02, -r * 0.5], [-r * 0.5, -r * 1.02], [r * 0.5, -r * 1.02], [r * 1.02, -r * 0.5], [r * 0.95, r * 0.4], [-r * 0.95, r * 0.4]]) };
}

/** Points on a body that leans, for a build whose head has this size. */
export const chestAt = (j, x, y) => plus(j.chest, turned([x, y], j.lean));
export const hipAt = (j, x, y) => plus(j.hip, turned([x, y], j.hipLean));
export const headAt = (size) => (j, x, y) => plus(j.neck, turned([x * size, y * size], j.head));
export const spearAt = (j, x, y) => plus(j.spear.at, turned([x, y], j.spear.turn));

/** How far the crest lags behind the head, in the space of the head. */
export function lagOf(f, name, rest, size) {
  const line = f.line(name);
  const aim = plus(line[0], turned([f.chains.find((c) => c.name === name).chain.long, 0], rest + f.joints.head));
  const [x, y] = turned([line.at(-1)[0] - aim[0], line.at(-1)[1] - aim[1]], -f.joints.head);
  return [x / size, y / size];
}

/** 0 while the eyes are closed. */
export const blinkOf = (f) => { const beat = f.time % 4.3; return beat < 0.16 ? Math.abs(1 - beat / 0.08) : 1; };
/** How far into the blow it is: null before and after. */
export const blowOf = (f, long = 0.25) => { const p = (f.phase - 0.452) / long; return f.action === 'attack' && p > 0 && p < 1 ? p : null; };

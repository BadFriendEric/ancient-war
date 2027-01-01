// How far each drawing reaches from its feet, in its own units: left, up, right, down. Measured by
// mockups/beast3/extents.html. Measure again after changing a drawing, or parts of it can be cut off.
export const EXTENTS: Partial<Record<string, readonly [left: number, up: number, right: number, down: number]>> = {
  'ember-dancer/1': [163, 329, 247, 15],
  'stone-bearer/1': [197, 355, 277, 25],
  'tide-spear/1': [179, 355, 353, 23],
  'wind-slinger/1': [169, 267, 257, 7],
};

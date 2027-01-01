// How far each drawing reaches from its feet, in its own units: left, up, right, down. Measured by
// mockups/beast3/extents.html. Measure again after changing a drawing, or parts of it can be cut off.
export const EXTENTS: Partial<Record<string, readonly [left: number, up: number, right: number, down: number]>> = {
  'castle-enemy/1': [249, 359, 249, 69],
  'castle/1': [249, 359, 249, 69],
  'ember-dancer-lodge/1': [163, 231, 163, 57],
  'ember-dancer/1': [163, 329, 247, 15],
  'stone-bearer-lodge/1': [163, 263, 163, 57],
  'stone-bearer/1': [197, 355, 277, 25],
  'tide-spear-lodge/1': [167, 265, 167, 57],
  'tide-spear/1': [179, 355, 353, 23],
  'wind-slinger-lodge/1': [173, 227, 163, 57],
  'wind-slinger/1': [169, 267, 257, 7],
};

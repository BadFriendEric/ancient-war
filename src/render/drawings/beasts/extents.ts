// How far everything reaches from 0,0 in any of its movements, in the units of its drawing. Measured, not guessed: after changing
// a drawing, open mockups/beasts/measure.html and copy what it says.

type Reach = readonly [left: number, up: number, right: number, down: number];

/** By folder and level. */
export const EXTENTS: Readonly<Record<string, Reach>> = {
  'ember-dancer/1': [196, 323, 266, 11],
  'ember-dancer/2': [221, 358, 293, 11],
  'ember-dancer/3': [268, 401, 326, 36],
  'wind-slinger/1': [138, 256, 181, 13],
  'wind-slinger/2': [191, 311, 191, 13],
  'wind-slinger/3': [298, 393, 206, 73],
  'stone-bearer/1': [158, 291, 221, 18],
  'stone-bearer/2': [166, 348, 233, 18],
  'stone-bearer/3': [241, 466, 261, 61],
  'tide-spear/1': [133, 306, 168, 8],
  'tide-spear/2': [138, 356, 186, 13],
  'tide-spear/3': [156, 396, 211, 48],
  'champion/1': [283, 478, 341, 13],
  'champion-enemy/1': [313, 481, 386, 18],
  'champion-awake/1': [296, 536, 338, 121],
  'champion-awake-enemy/1': [348, 543, 401, 128],
};

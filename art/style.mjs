// The mosaic style. ART.md explains the choices.

export const INK = '#33291f';
export const OUTLINE = 2;

export const COMMON = {
  skin: '#d9a679',
  metal: '#c9ccc5',
  wood: '#7a5536',
  gold: '#dba93a',
  dark: '#4a3c33',
};

/** Blue is always lighter than red, so the sides also differ without colour. */
export const TEAMS = {
  blue: { cloth: '#7fbad4', shade: '#4a8dac', emblem: '#f4ead2' },
  red: { cloth: '#8c2f24', shade: '#621c17', emblem: '#ecc98e' },
};

/** Larger, calmer stones than in the mockup: small ones turn to noise on a phone. */
export const TILES = { size: 7, cells: 9, contrast: 0.36, grout: 0.34 };

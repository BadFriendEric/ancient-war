import type { Types } from 'phaser';

export const COLORS = {
  panel: 0x272d3a,
  button: 0x37415a,
  /** The ground under the units. Light, because their outlines are dark. */
  road: 0xd8c39a,
  track: 0x3a4256,
  shade: 0x14161c,
  /** The part of a health bar that was just lost. */
  lost: 0xfff3d6,
  neutral: 0xb8bfcc,
  /** What a gatherer learned for a bough that is finished. */
  grey: 0x7d7f88,
  /** The Command whose spots you place now. */
  placing: 0x51431f,
  /** A button worth noticing. */
  ready: 0x7a5a1a,
  highlight: 0xf0c04a,
  highlightText: '#f0c04a',
  fire: 0xff7a2f,
  water: 0x4fb4f0,
  earth: 0x8fbf4a,
  air: 0xdff5ee,
} as const;

/** By player: blue on the left, red on the right. */
export const PLAYER_COLORS = [0x6fa9c4, 0xb5483a] as const;

/** For text on top of the land. */
export function outlinedTextStyle(size?: number, color?: string): Types.GameObjects.Text.TextStyle {
  return { ...textStyle(size, color), stroke: '#14161c', strokeThickness: 5, align: 'center' };
}

/** Phones show the game at about half size, so nothing should be smaller than 24. */
export function textStyle(size = 26, color = '#e8e3d8'): Types.GameObjects.Text.TextStyle {
  return { fontFamily: 'system-ui, sans-serif', fontSize: `${size}px`, color };
}

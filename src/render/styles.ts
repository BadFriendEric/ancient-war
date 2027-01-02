import type { DrawnStyle } from './fileArt';
import { FINE } from './drawings/fine/set';
import type { PaintedName } from './pictures';

/** Every style that the build paints ahead. All others are drawn while the game runs. */
export const PAINTED_STYLES: Readonly<Record<PaintedName, DrawnStyle>> = {
  'beast-cloaks-2': FINE,
};

/** Without a style of their own, art sets and version 1 borrow some pictures from Beast Cloaks 2. */
export function paintedName(style: DrawnStyle | null): PaintedName | null {
  const names = Object.keys(PAINTED_STYLES) as PaintedName[];
  return names.find((name) => PAINTED_STYLES[name] === (style ?? FINE)) ?? null;
}

import type { Folder } from './artSets';
import { FINE } from './drawings/fine/set';
import { type FileSheet, fileSheet, sheetIn } from './fileArt';

const sheets = new Map<Folder, FileSheet>();

/**
 * For what only Beast Cloaks 2 draws: the Spirit Tree and the small signs of life. Every other style
 * borrows them, unless an art set replaces them.
 */
export function villageSheet(folder: Folder): FileSheet {
  const known = sheets.get(folder);
  if (known !== undefined) return known;
  const sheet = fileSheet([folder]) ?? sheetIn(FINE, folder);
  if (sheet === null) throw new Error(`Nobody draws ${folder}`);
  sheets.set(folder, sheet);
  return sheet;
}

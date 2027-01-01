import type { GameObjects, Scene } from 'phaser';
import type { PlayerId } from '../../../sim';
import { addPiece, type Piece, piecesIn, RANKS, type Recipe } from '../../bake';
import { championPieces, ELEMENT_PIECES, PLACE_PIECES } from '../../drawings/clash';
import { bakeLater } from '../../sheets';

const PLACE = 'clash-place';
export const LIGHTS = 'clash-lights';
const championKey = (player: PlayerId) => `clash-champion-${player}`;
const PLAYERS = [0, 1] as const;

const pieces = new Map<string, Piece>();
function known(key: string, list: readonly Piece[]): readonly Piece[] {
  for (const piece of list) pieces.set(`${key} ${piece.name}`, piece);
  return list;
}

export const clashSheets = (): Recipe[] => [
  piecesIn(PLACE, known(PLACE, PLACE_PIECES)),
  piecesIn(LIGHTS, known(LIGHTS, ELEMENT_PIECES)),
  ...PLAYERS.map((player) =>
    piecesIn(championKey(player), known(championKey(player), championPieces(player))),
  ),
];

/** Gets everything the clash needs, after what is on screen from the start. */
export function createClashArt(scene: Scene): void {
  for (const sheet of clashSheets()) bakeLater(scene, sheet, RANKS.later);
}

/** False if the drawings could not be made. The choices then have to do without the scene. */
export const hasClashArt = ({ textures }: Scene): boolean =>
  [PLACE, LIGHTS, championKey(0), championKey(1)].every((key) => textures.exists(key));

function add(scene: Scene, key: string, name: string): GameObjects.Image {
  const piece = pieces.get(`${key} ${name}`);
  if (piece === undefined) throw new Error(`The clash has no drawing "${name}".`);
  return addPiece(scene, key, piece);
}
export const addPlace = (scene: Scene, name: string) => add(scene, PLACE, name);
export const addLight = (scene: Scene, name: string) => add(scene, LIGHTS, name);
export const addPart = (scene: Scene, player: PlayerId, name: string) =>
  add(scene, championKey(player), name);

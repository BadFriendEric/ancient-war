import type { GameObjects, Scene } from 'phaser';
import type { PlayerId } from '../../../sim';
import { addPiece, frameAround, type Piece, piecesIn, type Recipe } from '../../bake';
import { clashDrawings } from '../../fileArt';
import { bakeLater, reserve } from '../../sheets';

const PLACE = 'clash-place';
export const LIGHTS = 'clash-lights';
const championKey = (player: PlayerId) => `clash-champion-${player}`;
const PLAYERS = [0, 1] as const;

const pieces = new Map<string, Piece>();
function known(key: string, list: readonly Piece[]): readonly Piece[] {
  for (const piece of list) pieces.set(`${key} ${piece.name}`, piece);
  return list;
}

export function clashSheets(): Recipe[] {
  const { place, lights, champion } = clashDrawings();
  return [
    piecesIn(PLACE, known(PLACE, place)),
    piecesIn(LIGHTS, known(LIGHTS, lights)),
    ...PLAYERS.map((player) =>
      piecesIn(championKey(player), known(championKey(player), champion(player))),
    ),
  ];
}

/** Everything for the clash takes much memory, so it stays empty until `prepareClash`. */
export function createClashArt(scene: Scene): void {
  for (const sheet of clashSheets()) reserve(scene, sheet);
}

/** Gets everything for the clash. Call it some seconds before. */
export function prepareClash(scene: Scene): void {
  for (const sheet of clashSheets()) bakeLater(scene, sheet);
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
/** Where 0,0 of a light is in its picture, and how many texture pixels one unit has. */
export function lightPlace(name: string): { x: number; y: number; scale: number } | null {
  const piece = pieces.get(`${LIGHTS} ${name}`);
  if (piece === undefined) return null;
  const { x, y, width, height } = frameAround(piece.extent, piece.scale);
  return { x: x / width, y: y / height, scale: piece.scale };
}
export const addPart = (scene: Scene, player: PlayerId, name: string) =>
  add(scene, championKey(player), name);

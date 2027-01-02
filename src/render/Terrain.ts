import type { GameObjects, Scene } from 'phaser';
import { LANE_LENGTH } from '../sim';
import { type Land, paintLand } from './drawings/land';
import { paintVillage } from './drawings/fine/village';
import type { Recipe } from './bake';
import { drawnStyle, landFile } from './fileArt';
import {
  CASTLES,
  ENEMY_TREE,
  MEADOW,
  PLACES,
  PLATEAU,
  PLOTS,
  type Point,
  RIVER,
  ROAD,
  ROAD_WIDTH,
  roadAngle,
  roadPosition,
} from './map';
import { bake } from './sheets';

const TEXTURE = 'terrain';
const SIZE = { width: 1280, height: 720 };
/** Texture pixels per game pixel, for a style that brings its own land. */
const LAND_SHARPNESS = 1.5;

/** The land, road and river. Painted into one image, because it never changes. */
export function addTerrain(scene: Scene): GameObjects.Image {
  const file = landFile();
  if (file === null) bake(scene, terrainSheet());
  else if (!scene.textures.exists(TEXTURE)) scene.textures.addImage(TEXTURE, file);
  const key = file === null ? terrainSheet().key : TEXTURE;
  return scene.add
    .image(0, 0, key, file === null ? TEXTURE : undefined)
    .setOrigin(0)
    .setDisplaySize(SIZE.width, SIZE.height);
}

/** A sheet with a single picture that covers everything. */
export function terrainSheet(): Recipe {
  const style = drawnStyle();
  const scale = style === null ? 1 : LAND_SHARPNESS;
  const frame = { width: SIZE.width * scale, height: SIZE.height * scale, x: 0, y: 0 };
  const paint = (g: CanvasRenderingContext2D) => {
    (style?.paintLand ?? paintLand)(g, landShape());
    (style?.paintVillage ?? paintVillage)(g);
  };
  return {
    key: style === null ? 'terrain-1' : 'style-terrain',
    shots: () => [{ name: TEXTURE, frame, scale, paint, isFull: true }],
  };
}

/** Where everything on the land is, for whoever paints it. */
export function landShape(): Land {
  return {
    ...SIZE,
    road: [CASTLES[0], ...ROAD.filter((_, i) => i % 4 === 0), CASTLES[1]],
    roadWidth: ROAD_WIDTH,
    river: RIVER,
    bridge: { at: roadPosition(0, LANE_LENGTH / 2), angle: roadAngle(0.5) },
    paths: PLOTS.map((plot) => [plot, nearest(ROAD, plot)] as const),
    trees: forest([...Object.values(PLACES), ...AROUND_CIRCLE, ...PLOTS, ...CASTLES, ENEMY_TREE]),
    meadow: MEADOW,
    plateau: PLATEAU,
  };
}

function nearest(points: readonly Point[], { x, y }: Point): Point {
  const distance = (point: Point) => Math.hypot(point.x - x, point.y - y);
  return points.reduce((best, point) => (distance(point) < distance(best) ? point : best));
}

/** Your village is open. Trees only stand behind it, and on the other side of the river. */
const FOREST = { left: 800, above: 210 };

/** Trees in the same places every time, away from the road, river, buildings and village. */
/** The circle is wider than other places, and its dancers need to be seen. */
const AROUND_CIRCLE: readonly Point[] = [-70, 70].map((x) => ({
  x: PLACES.circle.x + x,
  y: PLACES.circle.y,
}));

function forest(buildings: readonly Point[]): Point[] {
  let seed = 7;
  const random = () => (seed = (seed * 16_807) % 2_147_483_647) / 2_147_483_647;
  const paths = [...ROAD, ...RIVER].filter((_, i) => i % 5 === 0);
  /** Nothing grows on the road or at the foot of the cliff, where the plots are. */
  const isOpen = (y: number) => y > PLATEAU.back + 4 && y < PLATEAU.foot + 20;
  const trees: Point[] = [];
  for (let i = 0; i < 420 && trees.length < 90; i++) {
    const [x, y] = [random() * 1280, 100 + random() * 610];
    const clear =
      (x > FOREST.left || y < FOREST.above) &&
      !isOpen(y) &&
      paths.every((point) => Math.hypot(point.x - x, point.y - y + 14) > 70) &&
      buildings.every((point) => Math.abs(point.x - x) > 78 || Math.abs(point.y - y) > 92) &&
      trees.every((tree) => Math.hypot(tree.x - x, tree.y - y) > 26);
    if (clear) trees.push({ x, y });
  }
  return trees.sort((a, b) => a.y - b.y);
}

import type { GameObjects, Scene } from 'phaser';
import { LANE_LENGTH } from '../sim';
import { type Land, paintLand } from './drawings/land';
import { paintVillage } from './drawings/fine/village';
import { drawnStyle, landFile } from './fileArt';
import {
  CASTLES,
  ENEMY_TREE,
  MEADOW,
  PLACES,
  PLOTS,
  type Point,
  RIVER,
  ROAD,
  ROAD_WIDTH,
  roadAngle,
  roadPosition,
} from './map';

const TEXTURE = 'terrain';
const SIZE = { width: 1280, height: 720 };
/** Texture pixels per game pixel, for a style that brings its own land. */
const LAND_SHARPNESS = 1.5;

/** The land, road and river. Painted into one image, because it never changes. */
export function addTerrain(scene: Scene): GameObjects.Image {
  if (!scene.textures.exists(TEXTURE)) paint(scene);
  return scene.add.image(0, 0, TEXTURE).setOrigin(0).setDisplaySize(SIZE.width, SIZE.height);
}

function paint(scene: Scene): void {
  const file = landFile();
  if (file !== null) {
    scene.textures.addImage(TEXTURE, file);
    return;
  }
  const style = drawnStyle();
  const sharpness = style === null ? 1 : LAND_SHARPNESS;
  const texture = scene.textures.createCanvas(
    TEXTURE,
    SIZE.width * sharpness,
    SIZE.height * sharpness,
  );
  if (texture === null) return;
  const g = texture.getContext();
  g.scale(sharpness, sharpness);
  (style?.paintLand ?? paintLand)(g, landShape());
  (style?.paintVillage ?? paintVillage)(g);
  texture.refresh();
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
    trees: forest([...Object.values(PLACES), ...PLOTS, ...CASTLES, ENEMY_TREE]),
    meadow: MEADOW,
  };
}

function nearest(points: readonly Point[], { x, y }: Point): Point {
  const distance = (point: Point) => Math.hypot(point.x - x, point.y - y);
  return points.reduce((best, point) => (distance(point) < distance(best) ? point : best));
}

/** Your village is open. Trees only stand behind it, and on the other side of the river. */
const FOREST = { left: 800, above: 210 };

/** Trees in the same places every time, away from the road, river, buildings and village. */
function forest(buildings: readonly Point[]): Point[] {
  let seed = 7;
  const random = () => (seed = (seed * 16_807) % 2_147_483_647) / 2_147_483_647;
  const paths = [...ROAD, ...RIVER].filter((_, i) => i % 5 === 0);
  const trees: Point[] = [];
  for (let i = 0; i < 420 && trees.length < 90; i++) {
    const [x, y] = [random() * 1280, 100 + random() * 610];
    const clear =
      (x > FOREST.left || y < FOREST.above) &&
      paths.every((point) => Math.hypot(point.x - x, point.y - y + 14) > 70) &&
      buildings.every((point) => Math.abs(point.x - x) > 78 || Math.abs(point.y - y) > 92) &&
      trees.every((tree) => Math.hypot(tree.x - x, tree.y - y) > 26);
    if (clear) trees.push({ x, y });
  }
  return trees.sort((a, b) => a.y - b.y);
}

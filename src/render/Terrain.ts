import type { GameObjects, Scene } from 'phaser';
import { LANE_LENGTH } from '../sim';
import {
  CASTLES,
  PLACES,
  PLOTS,
  type Point,
  RIVER,
  ROAD,
  ROAD_WIDTH,
  roadAngle,
  roadPosition,
} from './map';
import { drawBridge, drawTree, strokeLine } from './scenery';
import { COLORS } from './style';

const TEXTURE = 'terrain';
/** Enemy land starts to look darker from here. */
const DARK_X = 900;

/** The land, road and river. Painted into one image, because it never changes. */
export function addTerrain(scene: Scene): GameObjects.Image {
  if (!scene.textures.exists(TEXTURE)) paint(scene);
  return scene.add.image(0, 0, TEXTURE).setOrigin(0);
}

function paint(scene: Scene): void {
  const g = scene.make.graphics({ lineJoin: 'round' }, false);
  g.fillLinearGradient(0, 0, 1280, 0, [
    { color: 0x4c6b3a, offset: 0.62 },
    { color: 0x33442f, offset: 0.8 },
  ]).fillRect(0, 0, 1280, 720);

  strokeLine(g, RIVER, 52, 0x3c6f8c);
  strokeLine(g, RIVER, 38, 0x5593b3);

  // The gathering grounds are a meadow of their own, away from the war grounds.
  g.fillStyle(0x7f9a55, 0.45).fillRoundedRect(14, 520, 726, 190, 46);

  const sites = [...Object.values(PLACES), ...PLOTS];
  for (const site of PLOTS) strokeLine(g, [site, nearest(ROAD, site)], 18, 0x7a6548, 0.75);
  const road = [CASTLES[0], ...ROAD.filter((_, i) => i % 10 === 0), CASTLES[1]];
  strokeLine(g, road, ROAD_WIDTH + 10, 0x5c4a33);
  strokeLine(g, road, ROAD_WIDTH, COLORS.road);
  drawBridge(g, roadPosition(0, LANE_LENGTH / 2), roadAngle(0.5));

  for (const tree of forest([...sites, ...CASTLES])) {
    drawTree(g, tree, tree.x > DARK_X ? 0x26362a : 0x36562f);
  }
  g.generateTexture(TEXTURE, 1280, 720);
  g.destroy();
}

function nearest(points: readonly Point[], { x, y }: Point): Point {
  const distance = (point: Point) => Math.hypot(point.x - x, point.y - y);
  return points.reduce((best, point) => (distance(point) < distance(best) ? point : best));
}

/** Trees in the same places every time, away from the road, river, buildings and meadow. */
function forest(buildings: readonly Point[]): Point[] {
  let seed = 7;
  const random = () => (seed = (seed * 16_807) % 2_147_483_647) / 2_147_483_647;
  const paths = [...ROAD, ...RIVER].filter((_, i) => i % 5 === 0);
  const trees: Point[] = [];
  for (let i = 0; i < 420 && trees.length < 90; i++) {
    const [x, y] = [random() * 1280, 100 + random() * 610];
    const clear =
      (x > 760 || y < 510) &&
      paths.every((point) => Math.hypot(point.x - x, point.y - y + 14) > 70) &&
      buildings.every((point) => Math.abs(point.x - x) > 78 || Math.abs(point.y - y) > 92) &&
      trees.every((tree) => Math.hypot(tree.x - x, tree.y - y) > 26);
    if (clear) trees.push({ x, y });
  }
  return trees.sort((a, b) => a.y - b.y);
}

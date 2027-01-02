// The land, painted once.
import type { Point as MapPoint } from '../map';
import { blob, css, disc, LAND_LOOK, mix, Pen, type Point, poly, tube } from './draw';
import { BONE, WOOD } from './drawFigure';

/** Change these to try another time of day. */
const COLORS = {
  ground: ['#86b257', '#4a7a45'],
  meadow: '#a9c868',
  enemyLand: '#1b1238',
  road: '#dcb981',
  roadEdge: '#7d5a3a',
  path: '#b8935f',
  water: ['#2470b4', '#3f9fdc', '#a8ecff'],
  bank: '#5f6b48',
  leaf: ['#285a3b', '#4f8f45'],
} as const;

export interface Land {
  width: number;
  height: number;
  road: readonly MapPoint[];
  roadWidth: number;
  river: readonly MapPoint[];
  bridge: { at: MapPoint; angle: number };
  /** From each plot to the road. */
  paths: readonly (readonly [MapPoint, MapPoint])[];
  trees: readonly MapPoint[];
  meadow: { x: number; y: number; width: number; height: number };
  /** The road lies on it. Where it begins at the back, where it ends, and the foot of its cliff. */
  plateau: { back: number; edge: number; foot: number };
}

export function paintLand(g: CanvasRenderingContext2D, land: Land): void {
  const { width, height } = land;
  const pen = new Pen(g, LAND_LOOK);
  let seed = 31;
  const random = (low: number, high: number) => {
    seed = (seed * 16_807) % 2_147_483_647;
    return low + ((high - low) * seed) / 2_147_483_647;
  };
  const stain = (x: number, y: number, w: number, color: string, alpha: number) => {
    g.fillStyle = css(color, alpha);
    g.fill(disc(x, y, w, w * 0.3));
  };
  const along = (points: readonly MapPoint[], size: number, color: string) => {
    g.beginPath();
    for (const { x, y } of points) g.lineTo(x, y);
    g.lineWidth = size;
    g.strokeStyle = color;
    g.stroke();
  };

  const ground = g.createRadialGradient(560, 330, 60, 600, 360, 820);
  ground.addColorStop(0, COLORS.ground[0]);
  ground.addColorStop(1, COLORS.ground[1]);
  g.fillStyle = ground;
  g.fillRect(0, 0, width, height);
  for (let i = 0; i < 320; i++) stain(random(0, width), random(0, height), random(10, 64), i % 2 === 0 ? COLORS.leaf[1] : '#a6c96a', random(0.05, 0.17));

  // The gathering grounds: a brighter meadow with flowers.
  const { x: mx, y: my, width: mw, height: mh } = land.meadow;
  const meadow = blob([[mx, my + mh * 0.5], [mx + 40, my + 12], [mx + mw * 0.3, my], [mx + mw * 0.7, my + 6], [mx + mw - 36, my + 14], [mx + mw, my + mh * 0.55], [mx + mw - 40, my + mh - 8], [mx + mw * 0.5, my + mh], [mx + 40, my + mh - 8]], 6);
  pen.fill(meadow, mix(COLORS.meadow, COLORS.ground[1], 0.15));
  for (let i = 0; i < 90; i++) {
    const [x, y] = [random(mx + 30, mx + mw - 30), random(my + 14, my + mh - 14)];
    if (i % 3 > 0) stain(x, y, random(8, 34), i % 2 === 0 ? '#c4dc80' : COLORS.leaf[1], 0.16);
    else pen.fill(disc(x, y, 2.4), ['#fff3c4', '#ffb35c', '#bfe9ff'][i % 9 === 0 ? 0 : i % 9 === 3 ? 1 : 2] ?? '#ffffff', { glow: true });
  }

  // The river, with stones on its banks.
  along(land.river, 66, COLORS.bank);
  along(land.river, 54, COLORS.water[0]);
  along(land.river, 38, COLORS.water[1]);
  land.river.forEach(({ x, y }, i) => {
    if (i % 7 === 0) {
      const at = x + random(-17, 17);
      pen.stroke([[at - 7, y - 5], [at, y], [at + 7, y - 4]], mix(COLORS.water[1], COLORS.water[2], random(0.3, 0.9)), random(1.5, 3));
    }
    if (i % 13 === 0) {
      const [side, r] = [i % 2 === 0 ? -1 : 1, random(6, 11)];
      const at = x + side * random(29, 35);
      pen.fill(blob([[at - r, y + 4], [at - r * 0.5, y - r * 0.8], [at + r * 0.6, y - r * 0.7], [at + r, y + 4]]), '#a39d92');
    }
  });

  // Paths and the road, worn into the grass.
  for (const [from, to] of land.paths) {
    const bend: Point = [(from.x + to.x) / 2 + 7, (from.y + to.y) / 2];
    pen.fill(tube([[from.x, from.y + 14], bend, [to.x, to.y]], [24, 20, 26]), COLORS.path);
  }
  along(land.road, land.roadWidth + 12, COLORS.roadEdge);
  along(land.road, land.roadWidth + 2, COLORS.road);
  along(land.road, land.roadWidth * 0.45, css(mix(COLORS.road, '#ffffff', 0.35), 0.35));
  land.road.forEach(({ x, y }, i) => {
    const across = random(-0.44, 0.44) * land.roadWidth;
    if (i % 5 === 0) stain(x + random(-9, 9), y + across, random(3, 13), COLORS.roadEdge, random(0.08, 0.24));
    if (i % 46 === 0) {
      const edge = y + (i % 92 === 0 ? -1 : 1) * (land.roadWidth / 2 + 5);
      const r = random(5, 9);
      pen.fill(blob([[x - r, edge + 4], [x - r * 0.5, edge - r * 0.8], [x + r * 0.6, edge - r * 0.7], [x + r, edge + 4]]), '#b5a98f');
    }
  });

  pen.at([land.bridge.at.x, land.bridge.at.y], land.bridge.angle, () => {
    const half = land.roadWidth / 2 + 6;
    for (let i = 0; i < 9; i++) {
      const [x, off] = [-52 + i * 12, (i % 2) * 3];
      pen.fill(poly([[x, -half - off], [x + 11, -half], [x + 11, half + off], [x, half]]), i % 2 === 0 ? '#a8703f' : '#8f5a34');
    }
    // Rails made from the ribs of a beast.
    for (const y of [-half - 1, half + 1]) {
      pen.fill(tube([[-66, y + 4], [0, y - 5], [66, y + 4]], [9, 8, 9]), BONE);
      for (const x of [-58, 58]) pen.fill(tube([[x, y + 9], [x * 1.05, y - 10], [x * 0.92, y - 28]], [11, 9, 2]), BONE);
    }
  });

  // Enemy land is gloomier.
  const gloom = g.createLinearGradient(820, 0, width, 0);
  gloom.addColorStop(0, css(COLORS.enemyLand, 0));
  gloom.addColorStop(0.45, css(COLORS.enemyLand, 0.2));
  gloom.addColorStop(1, css(COLORS.enemyLand, 0.42));
  for (const { x, y } of land.trees) {
    stain(x + 3, y + 10, 21, '#0c0a22', 0.32);
    const size = random(0.52, 0.72);
    const tip = random(-5, 5);
    pen.at([x, y + 10], 0, () => {
      pen.fill(poly([[-5, 4], [5, 4], [4, -30], [-4, -30]]), WOOD);
      ([[29, -12, -58], [22, -36, -82], [14, -62, -106]] as const).forEach(([w, base, top], i) => {
        pen.fill(poly([[-w, base], [-w * 0.35, base - 9], [tip, top], [w * 0.35, base - 9], [w, base], [0, base + 8]]), COLORS.leaf[(i % 2) as 0 | 1]);
      });
    }, size);
  }
  for (let i = 0; i < 26; i++) {
    const [x, y] = [random(20, width - 20), random(80, height - 10)];
    g.strokeStyle = css(COLORS.leaf[0], 0.5);
    g.lineWidth = 2;
    for (const lean of [-5, 0, 5]) {
      if (land.road.some((p) => Math.hypot(p.x - x, p.y - y) < 56)) break;
      g.beginPath();
      g.moveTo(x + lean * 0.4, y);
      g.lineTo(x + lean, y - 9);
      g.stroke();
    }
  }
  g.fillStyle = gloom;
  g.fillRect(0, 0, width, height);
  const vignette = g.createRadialGradient(width / 2, height / 2, 420, width / 2, height / 2, 800);
  vignette.addColorStop(0, 'rgba(16, 10, 40, 0)');
  vignette.addColorStop(1, 'rgba(16, 10, 40, 0.38)');
  g.fillStyle = vignette;
  g.fillRect(0, 0, width, height);
}

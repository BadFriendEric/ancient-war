// The land in version 2 of Beast Cloaks, painted once. Calmer than everyone who walks on it.
import type { Point as MapPoint } from '../../map';
import type { Land } from '../land';
import { blob, BONE, Brush, type Color, css, disc, luck, mix, type Point, poly, TAU, tube } from './brush';
import { tree } from './lodges';
import { boulder } from './parts';

const COLORS = {
  light: '#9cc566', grass: '#82b057', dark: '#47794a', deep: '#2c5740',
  meadow: ['#bcd873', '#93bd5c'],
  road: '#e0bf88', roadLight: '#efd6a4', rut: '#b88f60', edge: '#8a6640',
  path: ['#c9a570', '#a58152'],
  water: ['#1d5f9f', '#2f86c8', '#58b4e6', '#c4f2ff'],
  bank: '#7a8457', sand: '#cdb98a',
  gloom: '#1b1238',
} as const;

export function paintFineLand(g: CanvasRenderingContext2D, land: Land): void {
  const { width, height, road, river, roadWidth } = land;
  const brush = new Brush(g);
  let seed = 31;
  const random = (low: number, high: number) => {
    seed = (seed * 16_807) % 2_147_483_647;
    return low + ((high - low) * seed) / 2_147_483_647;
  };
  const near = (points: readonly MapPoint[], x: number, y: number) => points.reduce((best, p) => Math.min(best, Math.hypot(p.x - x, p.y - y)), Infinity);
  const along = (points: readonly MapPoint[], size: number, color: string, off: (i: number) => number = () => 0) => {
    g.beginPath();
    points.forEach(({ x, y }, i) => {
      const [a, b] = [points[Math.max(0, i - 1)] ?? { x, y }, points[Math.min(points.length - 1, i + 1)] ?? { x, y }];
      const far = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const d = off(i);
      g.lineTo(x - ((b.y - a.y) / far) * d, y + ((b.x - a.x) / far) * d);
    });
    g.lineWidth = size;
    g.strokeStyle = color;
    g.stroke();
  };
  /** A soft patch without an edge. */
  const patch = (x: number, y: number, r: number, color: Color, alpha: number, tall = 0.5) => { brush.at([x, y], 0, () => { brush.halo(0, 0, r, alpha, color); }, [1, tall]); };
  /** Blades of grass that lean a little to one side. */
  const tuft = (x: number, y: number, s: number, color: Color, alpha = 1) => {
    brush.faint(alpha, () => { for (const [dx, lean, h] of [[-4, -5, 8], [-1, -1, 12], [2, 3, 10], [5, 7, 7]] as const) brush.light(poly([[x + (dx - 1.4) * s, y], [x + (dx + lean * 0.6) * s, y - h * s], [x + (dx + 1.4) * s, y]]), color); });
  };
  const flower = (x: number, y: number, r: number, color: string) => {
    brush.stroke([[x, y + r * 2.6], [x, y]], '#4c8048', r * 0.45);
    for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + x; brush.light(disc(x + Math.cos(a) * r * 0.9, y + Math.sin(a) * r * 0.75, r * 0.62), color); }
    brush.light(disc(x, y, r * 0.5), '#ffdf7a');
  };
  const FLOWERS = ['#fff6da', '#ffb9a0', '#cfe9ff', '#ffd98a'];

  // Grass, with broad patches of light and shade.
  const ground = g.createRadialGradient(560, 330, 60, 600, 360, 840);
  ground.addColorStop(0, '#8fbd5e');
  ground.addColorStop(0.55, '#74a552');
  ground.addColorStop(1, COLORS.dark);
  g.fillStyle = ground;
  g.fillRect(0, 0, width, height);
  for (let i = 0; i < 90; i++) patch(random(0, width), random(0, height), random(60, 170), i % 2 ? COLORS.light : COLORS.deep, random(0.1, 0.24));
  // Hides of moss with a clear edge, like the cloaks.
  for (let i = 0; i < 46; i++) {
    const [x, y, r] = [random(0, width), random(60, height), random(18, 58)];
    const edge = Array.from({ length: 9 }, (_, k): Point => { const a = (k / 9) * TAU; const d = r * (0.75 + luck(i * 9 + k) * 0.5); return [x + Math.cos(a) * d, y + Math.sin(a) * d * 0.4]; });
    brush.faint(0.2, () => { brush.light(blob(edge, 6), i % 2 ? '#b2d873' : '#3f7a48'); });
  }

  // The gathering grounds: a brighter meadow.
  const { x: mx, y: my, width: mw, height: mh } = land.meadow;
  const meadow = (o: number) => blob([[mx - o, my + mh * 0.5], [mx + 40, my + 12 - o], [mx + mw * 0.3, my - o], [mx + mw * 0.7, my + 6 - o], [mx + mw - 36, my + 14 - o], [mx + mw + o, my + mh * 0.55], [mx + mw - 40, my + mh - 8 + o], [mx + mw * 0.5, my + mh + o], [mx + 40, my + mh - 8 + o]], 6);
  brush.faint(0.35, () => { brush.light(meadow(7), COLORS.dark); });
  brush.fill(meadow(0), COLORS.meadow[0], {
    to: COLORS.meadow[1], axis: [0, my, 0, my + mh], glow: true,
    inside: () => {
      for (let i = 0; i < 34; i++) patch(random(mx, mx + mw), random(my, my + mh), random(30, 100), i % 2 ? '#d9ec97' : '#6f9f4e', 0.3);
    },
  });
  for (let i = 0; i < 120; i++) {
    const [x, y] = [random(mx + 26, mx + mw - 26), random(my + 16, my + mh - 14)];
    if (i % 3 > 0) tuft(x, y, random(0.55, 0.85), i % 2 ? '#7aa84e' : '#d3e98c', 0.55);
    else flower(x, y, random(1.9, 2.9), FLOWERS[i % 4] ?? '#ffffff');
  }
  for (let i = 0; i < 74; i++) {
    // Longer grass where the meadow ends.
    const a = (i / 74) * TAU;
    const [x, y] = [mx + mw / 2 + Math.cos(a) * mw * 0.485, my + mh / 2 + Math.sin(a) * mh * 0.485];
    tuft(x, y + 4, random(0.7, 1.1), i % 2 ? '#5f9148' : '#86b555', 0.85);
  }

  // The river, between sand and stones.
  along(river, 74, css(COLORS.deep, 0.35), (i) => Math.sin(i * 0.21) * 2);
  along(river, 68, COLORS.bank, (i) => Math.sin(i * 0.17) * 2);
  along(river, 60, COLORS.sand, (i) => Math.sin(i * 0.23 + 1) * 1.6);
  along(river, 53, COLORS.water[0]);
  along(river, 44, COLORS.water[1], (i) => Math.sin(i * 0.19) * 2);
  along(river, 20, css(mix(COLORS.water[1], COLORS.water[2], 0.6)), (i) => Math.sin(i * 0.12) * 7);
  // The edge of the water catches light on one side.
  along(river, 2.4, css(COLORS.water[3], 0.75), () => 25);
  along(river, 1.6, css(COLORS.water[3], 0.4), () => -25);
  river.forEach(({ x, y }, i) => {
    if (i % 6 === 0) {
      const at = x + random(-17, 17);
      const w = random(5, 10);
      brush.faint(random(0.45, 0.95), () => { brush.light(blob([[at - w, y - 3], [at, y + 1.4], [at + w, y - 3], [at, y - 0.8]], 6), COLORS.water[3]); });
    }
    if (i % 11 === 0) {
      const side = i % 2 === 0 ? -1 : 1;
      const at = x + side * random(29, 36);
      boulder(brush, [at, y + 4], random(5, 11), { moss: i % 3 === 0, dark: 0.05, tint: '#d8cfb8' });
      if (i % 3 === 1) for (const dx of [-5, 0, 6]) { brush.stroke([[at + dx, y], [at + dx * 1.5, y - 20 - dx]], '#4f8a48', 2.4); brush.fill(tube([[at + dx * 1.4, y - 17 - dx], [at + dx * 1.6, y - 26 - dx]], [4.4, 4]), '#9a623c', { size: 0.2 }); }
    }
  });

  // Paths from each plot, worn into the grass.
  for (const [from, to] of land.paths) {
    const way: Point[] = [[from.x, from.y + 14], [(from.x + to.x) / 2 + 7, (from.y + to.y) / 2], [to.x, to.y]];
    brush.faint(0.5, () => { brush.light(tube(way, [34, 28, 36]), COLORS.edge); });
    brush.light(tube(way, [27, 21, 29]), COLORS.path[0], COLORS.path[1], [0, from.y, 0, to.y]);
    brush.faint(0.5, () => { brush.light(tube(way, [11, 8, 12]), '#e2c792'); });
  }

  // The road: a dark edge, sand, two ruts from heavy feet, and stones beside it.
  const uneven = (k: number) => (i: number) => Math.sin(i * 0.33 + k) * 1.8 + Math.sin(i * 0.11 + k * 2) * 1.6;
  along(road, roadWidth + 20, css('#3f5f38', 0.4), uneven(0));
  along(road, roadWidth + 12, COLORS.edge, uneven(1));
  along(road, roadWidth + 3, COLORS.road, uneven(2));
  along(road, roadWidth * 0.68, css(COLORS.roadLight, 0.55), uneven(3));
  for (const off of [-16, 16]) { along(road, 11, css(COLORS.rut, 0.34), (i) => off + Math.sin(i * 0.2 + off) * 2.6); along(road, 4, css(COLORS.edge, 0.2), (i) => off + 3 + Math.sin(i * 0.2 + off) * 2.6); }
  road.forEach(({ x, y }, i) => {
    const across = random(-0.42, 0.42) * roadWidth;
    if (i % 5 === 0) patch(x + random(-9, 9), y + across, random(8, 26), i % 2 ? COLORS.edge : '#fff0c8', random(0.12, 0.3), 0.36);
    if (i % 13 === 0) { const r = random(1.6, 3.4); brush.light(disc(x + 1, y + across + 1.2, r, r * 0.7), '#8d6c48'); brush.light(disc(x, y + across, r, r * 0.66), '#d6c4a0'); }
    for (const side of [-1, 1]) if (i % 9 === (side > 0 ? 0 : 4)) tuft(x + random(-6, 6), y + side * (roadWidth / 2 + 7) + 4, random(0.7, 1.05), i % 2 ? '#5b9148' : '#82b455');
    if (i % 41 === 0) boulder(brush, [x, y + (i % 82 === 0 ? -1 : 1) * (roadWidth / 2 + 7)], random(6, 11), { moss: i % 3 === 0, tint: '#e0d4b8' });
  });

  // The bridge: lashed planks between the ribs of a beast.
  brush.at([land.bridge.at.x, land.bridge.at.y], land.bridge.angle, () => {
    const half = roadWidth / 2 + 6;
    brush.faint(0.45, () => { brush.light(poly([[-52, -half + 8], [60, -half + 8], [60, half + 14], [-52, half + 14]]), '#0c2244'); });
    for (let i = 0; i < 10; i++) {
      const [x, off] = [-57 + i * 11.6, luck(i) * 5];
      const color = ['#b67d4a', '#9c6539', '#a8703f'][i % 3] ?? '#a8703f';
      brush.fill(poly([[x, -half - off], [x + 10.6, -half - off + 1.5], [x + 10.6, half + luck(i + 4) * 5], [x, half + luck(i + 4) * 5 - 1]]), color, {
        to: mix(color, '#4a2d28', 0.3), axis: [0, -half, 0, half], size: 0.35,
        inside: () => { brush.stroke([[x + 3.4, -half + 12], [x + 4.2, 0], [x + 3, half - 14]], '#5a3628', 1.3, 0.5); for (const y of [-half + 8, half - 8]) brush.light(disc(x + 5.3, y, 1.7), '#4a2d28'); },
      });
    }
    brush.faint(0.3, () => { brush.light(blob([[-60, -20], [0, -24], [62, -20], [62, 20], [0, 24], [-60, 20]], 8), '#f2d9a4'); });
    for (const y of [-half - 1, half + 1]) {
      brush.horn([[-68, y + 4], [0, y - 6], [68, y + 4]], [10, 9, 10], { rings: 0 });
      for (const x of [-26, 26]) brush.fill(tube([[x - 1, y - 9], [x + 1, y + 4]], [6, 6]), '#a87048', { size: 0.3 });
      for (const x of [-60, 60]) brush.horn([[x, y + 10], [x * 1.05, y - 10], [x * 0.9, y - 31]], [13, 10, 2], { rings: 1, color: BONE });
    }
  });

  // Tall grass and flowers in the open.
  for (let i = 0; i < 210; i++) {
    const [x, y] = [random(10, width - 10), random(70, height - 6)];
    if (near(road, x, y) < roadWidth / 2 + 14 || near(river, x, y) < 42 || (x < mx + mw && y > my)) continue;
    if (i % 8 === 0 && x < 900) flower(x, y, random(1.8, 2.7), FLOWERS[i % 3] ?? '#ffffff');
    else tuft(x, y, random(0.6, 1.15), i % 2 ? '#4f8748' : '#9dca66', 0.6);
  }

  // Woods, and now and then a stone or a round bush. Further away they are darker.
  land.trees.forEach(({ x, y }, i) => {
    patch(x + 4, y + 10, 32, '#0c1a22', 0.75, 0.36);
    const size = random(1.35, 1.85);
    if (i % 9 === 4) { boulder(brush, [x, y + 8], random(13, 18), { dark: 0.06 }); tuft(x + 15, y + 13, 0.9, '#5b9148'); return; }
    if (i % 7 === 2) {
      const k = size * 9;
      for (const [dx, dy, r, c] of [[-0.8, 0.1, 0.8, '#2f6a44'], [0.9, 0.15, 0.75, '#2f6a44'], [0, -0.5, 1.05, '#478a4c']] as const) brush.fill(disc(x + dx * k, y + 2 + dy * k, r * k, r * k * 0.86), c, { to: mix(c, '#163a34', 0.45), axis: [0, y - k, 0, y + k], size: 0.5 });
      for (const [dx, dy] of [[-0.5, -0.7], [0.4, -0.3], [-0.9, 0.1], [0.9, 0.2]] as const) brush.light(disc(x + dx * k, y + 2 + dy * k, 1.9), i % 2 ? '#ff9a7a' : '#ffe49a');
      return;
    }
    tree(brush, [x, y + 9], size, 0.04 + 0.2 * Math.max(0, (x - 760) / 520));
  });

  // Enemy land is gloomier, and the edges are calm.
  const gloom = g.createLinearGradient(800, 0, width, 0);
  gloom.addColorStop(0, css(COLORS.gloom, 0));
  gloom.addColorStop(0.45, css(COLORS.gloom, 0.2));
  gloom.addColorStop(1, css(COLORS.gloom, 0.44));
  g.fillStyle = gloom;
  g.fillRect(0, 0, width, height);
  const vignette = g.createRadialGradient(width / 2, height / 2, 420, width / 2, height / 2, 800);
  vignette.addColorStop(0, 'rgba(16, 10, 40, 0)');
  vignette.addColorStop(1, 'rgba(16, 10, 40, 0.38)');
  g.fillStyle = vignette;
  g.fillRect(0, 0, width, height);
}

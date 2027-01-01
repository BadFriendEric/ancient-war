/* global process */
// Writes where the road, river and buildings are into a file for land.py, straight from the game's map.
// node art/sprites/map.mjs <file.json>
import { writeFileSync } from 'node:fs';
import { createServer } from 'vite';

const server = await createServer({
  configFile: false,
  logLevel: 'error',
  server: { middlewareMode: true, ws: false },
  optimizeDeps: { noDiscovery: true },
});
const map = await server.ssrLoadModule('/src/render/map.ts');
const village = await server.ssrLoadModule('/src/render/villagePlan.ts');
await server.close();
const flat = (points) =>
  points.map(({ x, y }) => [Math.round(x * 10) / 10, Math.round(y * 10) / 10]);
writeFileSync(
  process.argv[2],
  JSON.stringify({
    road: flat(map.ROAD.filter((_, i) => i % 4 === 0)),
    roadWidth: map.ROAD_WIDTH,
    river: flat(map.RIVER),
    bridge: { at: flat([map.ROAD[500]])[0], angle: map.roadAngle(0.5) },
    plots: flat(map.PLOTS),
    places: flat(Object.values(map.PLACES)),
    castles: flat(map.CASTLES),
    meadow: map.MEADOW,
    trees: flat([map.TREE, map.ENEMY_TREE]),
    ways: village.WAYS,
    furniture: [...village.FURNITURE].sort((a, b) => a.y - b.y),
  }),
);

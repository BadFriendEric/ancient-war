// Checks the areas that react to taps in both versions: node taps.mjs A
/* global console, process */
import { runnerImport } from 'vite';
import { fileURLToPath, URL } from 'node:url';
globalThis.location = { search: '?v=' + process.argv[2] };
const load = async (f) =>
  (
    await runnerImport(
      fileURLToPath(new URL('../../dist/plateau/src/render/' + f, import.meta.url)),
      { configFile: false, logLevel: 'error' },
    )
  ).module;
const m = await load('map.ts');
const { CIRCLE } = await load('mock.ts');
const box = (name, x, y, w, h) => ({
  name,
  l: x - w / 2,
  r: x + w / 2,
  t: y - h / 2,
  b: y + h / 2,
});
const ids = ['champion', 'tree', 'earth', 'water', 'fire', 'air', 0, 1, 2, 3, 4, 5, 6, 7];
const all = ids.map((id) => {
  const { x, y } = m.placePosition(id);
  const { width, height } = m.areaOf(id);
  return box(String(id), x, y, width, height);
});
all.push(box('circle', CIRCLE.x, CIRCLE.y - 12, 220, 124));
for (let i = 0; i < 3; i++)
  all.push(box('power' + i, m.POWER_ROW.right - 84 - i * 178, m.POWER_ROW.y + 49, 168, 98));
const { INFO_CORNER: c } = m;
const info = { l: c.x, r: c.x + c.width, t: c.y, b: c.y + c.height };
const cross = (a, b) => [
  Math.min(a.r, b.r) - Math.max(a.l, b.l),
  Math.min(a.b, b.b) - Math.max(a.t, b.t),
];
console.log(
  process.argv[2],
  'smallest',
  Math.min(...all.flatMap((a) => [a.r - a.l, a.b - a.t])),
  'outside',
  all
    .filter((a) => a.l < 0 || a.r > 1280 || a.b > 720)
    .map((a) => a.name)
    .join(),
);
all.forEach((a, i) =>
  all.slice(i + 1).forEach((b) => {
    const [w, h] = cross(a, b);
    if (w > 0 && h > 0) console.log('  overlap', a.name, b.name, w, h);
  }),
);
console.log(
  '  info panel covers',
  all
    .filter((a) => {
      const [w, h] = cross(a, info);
      return w > 0 && h > 0;
    })
    .map((a) => {
      const [w, h] = cross(a, info);
      return a.name + ' ' + Math.round(((w * h) / ((a.r - a.l) * (a.b - a.t))) * 100) + '%';
    })
    .join(', '),
);

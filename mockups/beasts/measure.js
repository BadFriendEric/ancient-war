/* global document, location, URLSearchParams, OffscreenCanvas, performance */
// Measures how far every drawing of Inked Beasts reaches, for src/render/drawings/beasts/extents.ts.
import { BEASTS, BEASTS_OWN } from '../../src/render/drawings/beasts/set.ts';

const [S, W, H, X, Y] = [0.4, 560, 400, 280, 330];
const g = new OffscreenCanvas(W, H).getContext('2d', { willReadFrequently: true });
const only = new URLSearchParams(location.search).get('only')?.split(',');
const rows = [];
for (const id of BEASTS_OWN) {
  const [folder, level] = id.split('/');
  if (only && !only.includes(folder)) continue;
  const art = BEASTS.artOf(folder, Number(level));
  let [l, u, r, d] = [W, H, 0, 0];
  let count = 0;
  const from = performance.now();
  for (const { count: n, paint } of art.movements)
    for (let i = 0; i < n; i++) {
      count++;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, W, H);
      g.setTransform(S, 0, 0, S, X, Y);
      g.save();
      paint(g, i / n);
      g.restore();
      const { data } = g.getImageData(0, 0, W, H);
      // Faint light may be cut off where nobody sees it.
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++)
          if (data[(y * W + x) * 4 + 3] > 9) {
            if (x < l) l = x;
            if (x > r) r = x;
            if (y < u) u = y;
            if (y > d) d = y;
          }
    }
  const reach = [X - l, Y - u, r + 1 - X, d + 1 - Y].map((v) => Math.ceil(Math.max(0, v) / S) + 3);
  const k = art.scale * art.sharpness;
  const megabytes = ((reach[0] + reach[2]) * k * (reach[1] + reach[3]) * k * 4 * count) / 1e6;
  const isCut = l === 0 || u === 0 || r === W - 1 || d === H - 1;
  rows.push(
    `  '${id}': [${reach.join(', ')}],${isCut ? ' // CUT OFF' : ''} // ${count} pictures, ${megabytes.toFixed(0)} MB, ${Math.round(performance.now() - from)} ms`,
  );
}
document.getElementById('out').textContent = `${rows.join('\n')}\nDONE`;

/* global document, location, URLSearchParams, OffscreenCanvas, performance */
// Measures how far every drawing reaches, for src/render/drawings/fine/extents.ts.
import { FOLDERS } from '../../src/render/artSets.ts';
import { fineArt } from '../../src/render/drawings/fine/set.ts';
const S = 0.4, W = 480, H = 480, X = 240, Y = 330;
const c = new OffscreenCanvas(W, H); const g = c.getContext('2d', { willReadFrequently: true });
const [n, of] = (new URLSearchParams(location.search).get('part') ?? '0/1').split('/').map(Number);
const all = Object.entries(FOLDERS).flatMap(([f, { levels }]) => levels.map((l) => [f, l])).filter((_, i) => i % of === n);
const rows = [];
for (const [folder, level] of all) {
  const art = fineArt(folder, level); if (!art) { rows.push(`MISSING ${folder}`); continue; }
  let [l, u, r, d] = [W, H, 0, 0]; const t = performance.now(); let count = 0;
  for (const m of art.movements) for (let i = 0; i < m.count; i++) {
    count++;
    if (folder === 'great-lodge' && i % 3) continue;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.setTransform(S, 0, 0, S, X, Y); g.globalAlpha = 1; g.save(); m.paint(g, i / m.count); g.restore();
    const a = g.getImageData(0, 0, W, H).data;
    // Faint light may be cut off where nobody sees it.
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (a[(y * W + x) * 4 + 3] > 9) { if (x < l) l = x; if (x > r) r = x; if (y < u) u = y; if (y > d) d = y; }
  }
  const e = [X - l, Y - u, r + 1 - X, d + 1 - Y].map((v) => Math.ceil(Math.max(0, v) / S) + 3);
  const k = art.scale * art.sharpness;
  const mb = (e[0] + e[2]) * k * (e[1] + e[3]) * k * 4 * count / 1e6;
  rows.push(`  '${folder}/${level}': [${e.join(', ')}], // ${l === 0 || u === 0 || r === W - 1 || d === H - 1 ? 'EDGE ' : ''}${count} ${mb.toFixed(1)}MB ${Math.round(performance.now() - t)}ms`);
}
document.getElementById('out').textContent = rows.join('\n') + '\nDONE';

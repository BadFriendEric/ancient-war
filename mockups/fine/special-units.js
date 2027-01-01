/* global document, location, URLSearchParams */
// A contact sheet of pictures as the game uses them: special-units.html?who=hawk-rider,hawk-rider-enemy&n=8&s=0.5
import { fineArt } from '../../src/render/drawings/fine/set.ts';
const query = new URLSearchParams(location.search);
const [n, s] = [Number(query.get('n') ?? 8), Number(query.get('s') ?? 0.5)];
const only = query.get('move')?.split(',');
const rows = (query.get('who') ?? 'ash-hound').split(',').flatMap((folder) => {
  const art = fineArt(folder, 1);
  return art === null ? [] : art.movements.filter(({ name }) => !only || only.includes(name)).map((move) => ({ move, art }));
});
const wide = Number(query.get('w') ?? 480) * s, high = Number(query.get('h') ?? 400) * s;
const c = document.getElementById('sheet');
c.width = wide * n;
c.height = high * rows.length;
const g = c.getContext('2d');
g.fillStyle = '#84b357';
g.fillRect(0, 0, c.width, c.height);
rows.forEach(({ move }, row) => {
  for (let i = 0; i < n; i++) {
    g.save();
    g.beginPath(); g.rect(i * wide, row * high, wide, high); g.clip();
    g.translate((i + 0.47) * wide, (row + 1) * high - 34 * s);
    g.scale(s, s);
    move.paint(g, Math.floor((i / n) * move.count) / move.count);
    g.restore();
  }
});
document.title = 'READY';

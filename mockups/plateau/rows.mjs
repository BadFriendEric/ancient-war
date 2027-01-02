// Row changes on the plateau: node rows.mjs 1 30
/* global console, process */
import { runnerImport } from 'vite';
import { fileURLToPath, URL } from 'node:url';
const load = async (f) =>
  (
    await runnerImport(fileURLToPath(new URL(f, import.meta.url)), {
      configFile: false,
      logLevel: 'error',
    })
  ).module;
globalThis.location = { search: '?v=A&loyal=' + (process.argv[4] ?? 20) };
const [{ rows }, { deepPlaces, forgetRows }] = [
  await load('rowsMatch.js'),
  await load('../../dist/plateau/src/render/mock.ts'),
];
let [changes, life, away, today] = [0, 0, [], []];
const [a, b] = process.argv.slice(2).map(Number);
for (let s = a; s <= b; s++) {
  forgetRows();
  const r = rows(s * 7, deepPlaces);
  changes += r.changes;
  life += r.life;
  away.push(...r.away);
  today.push(...r.awayToday);
}
const q = (l, p) => Math.round([...l].sort((x, y) => x - y)[Math.floor((l.length - 1) * p)]);
console.log(
  process.argv[4] ?? '',
  'seconds between row changes of one unit',
  (life / changes).toFixed(1),
  'drawn behind its place, px: p50',
  q(away, 0.5),
  'p90',
  q(away, 0.9),
  'p99',
  q(away, 0.99),
  'today',
  [0.5, 0.9, 0.99].map((p) => q(today, p)).join(' '),
);

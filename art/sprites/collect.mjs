/* global console, process */
// Moves finished pictures to where they belong, and writes the lists for the preview page.
// node art/sprites/collect.mjs <rendered folder of the set> [<folder with all styles>]
import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';

const [from, styles] = process.argv.slice(2);
const to = 'art/sets/moonlit-ink';
const ORDER = [
  'ember-dancer',
  'wind-slinger',
  'stone-bearer',
  'tide-spear',
  'stormcaller',
  'champion',
  'champion-enemy',
  'fire-gatherer',
  'water-gatherer',
  'earth-gatherer',
  'air-gatherer',
];
const place = (name) =>
  ORDER.includes(name)
    ? ORDER.indexOf(name)
    : ORDER.includes(name.replace(/-lodge$/, ''))
      ? 20 + ORDER.indexOf(name.replace(/-lodge$/, ''))
      : 40;
const list = {};
let [count, bytes, largest] = [0, 0, 0];
for (const folder of readdirSync(from).sort((a, b) => place(a) - place(b) || (a < b ? -1 : 1))) {
  if (folder === 'sheets') continue;
  cpSync(join(from, folder), join(to, folder), { recursive: true });
  for (const level of readdirSync(join(from, folder))) {
    const sheet = JSON.parse(readFileSync(join(from, 'sheets', `${folder}-${level}.json`), 'utf8'));
    delete sheet.columns;
    for (const [movement, info] of Object.entries(sheet.movements)) {
      delete info.from;
      const files = readdirSync(join(from, folder, level, movement));
      count += files.length;
      bytes += files.reduce(
        (sum, file) => sum + statSync(join(from, folder, level, movement, file)).size,
        0,
      );
    }
    largest = Math.max(largest, ...sheet.size);
    list[`${folder}/${level}`] = sheet;
  }
}
if (existsSync(join(to, 'land.webp'))) bytes += statSync(join(to, 'land.webp')).size;
writeFileSync('mockups/artset/set.json', `${JSON.stringify(list, null, 1)}\n`);
console.log(
  `${count} pictures, ${(bytes / 1e6).toFixed(1)} MB, the largest side is ${largest} pixels`,
);
if (styles) {
  mkdirSync('mockups/artset/styles', { recursive: true });
  for (const style of readdirSync(styles))
    for (const level of [1, 2, 3])
      for (const type of ['webp', 'json'])
        cpSync(
          join(styles, style, 'sheets', `ember-dancer-${level}.${type}`),
          join('mockups/artset/styles', `${style}-${level}.${type}`),
        );
}

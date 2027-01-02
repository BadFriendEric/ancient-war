// Makes the pictures in dist/plateau-shots small enough to keep, for the page: node webp.mjs
/* global URL, Buffer, console, process */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chrome } from './cdp.mjs';

const at = (path) => fileURLToPath(new URL(path, import.meta.url));
const from = at('../../dist/plateau-shots/');
const SCENES = /^(today|deep|A|B)-(3-50|234-484|267-476|148-452)(-\w+)?-large\.png$/;
const browser = await chrome();
const page = await browser.open();
let sum = 0;
for (const name of readdirSync(from).filter((one) => SCENES.test(one))) {
  const png = readFileSync(from + name).toString('base64');
  const made = await page.ev(`(async () => {
    const image = await createImageBitmap(await (await fetch('data:image/png;base64,${png}')).blob());
    const canvas = Object.assign(document.createElement('canvas'), { width: 1920, height: 1080 });
    canvas.getContext('2d').drawImage(image, 0, 0);
    return canvas.toDataURL('image/webp', 0.62).split(',')[1];
  })()`);
  const picture = Buffer.from(made, 'base64');
  sum += picture.length;
  writeFileSync(at(`pictures/${name.replace('-large.png', '.webp')}`), picture);
}
console.log(`${(sum / 1e6).toFixed(1)} MB`);
await browser.close();
process.exit();

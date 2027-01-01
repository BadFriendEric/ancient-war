// Runs in a browser without a window, which `plugin.mjs` starts during the build. Several of these pages share the work.
import { everySheet } from '../src/render/allSheets';
import { paintSheet, type Recipe, shotsOf } from '../src/render/bake';
import { useDrawnStyle } from '../src/render/fileArt';
import { WIDEST } from '../src/render/packing';
import { numbersOf, type PaintedName } from '../src/render/pictures';
import { PAINTED_STYLES } from '../src/render/styles';

/** From 0 to 1. Below this, thin lines begin to blur. */
const QUALITY = 0.9;

const address = new URLSearchParams(location.search);
const [part, parts] = [Number(address.get('part')), Number(address.get('parts'))];

async function send(key: string, places: unknown, picture: Blob | null): Promise<void> {
  // Both in one: the text first, and its length in the address.
  const text = JSON.stringify(places);
  const answer = await fetch(`done?key=${encodeURIComponent(key)}&text=${text.length}`, {
    method: 'POST',
    body: new Blob(picture === null ? [text] : [text, picture]),
  });
  if (!answer.ok) throw new Error(`${key} could not be saved.`);
}

async function paint(recipe: Recipe) {
  const steps = paintSheet(recipe);
  let step = steps.next();
  while (step.done !== true) step = steps.next();
  const made = step.value;
  if (made === null) throw new Error(`There is no memory left for ${recipe.key}.`);
  const { canvas, places } = made;
  if (Math.max(canvas.width, canvas.height) > WIDEST) {
    throw new Error(`${recipe.key} is ${canvas.width} x ${canvas.height}, too large for phones.`);
  }
  const picture = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, 'image/webp', QUALITY);
  });
  if (picture?.type !== 'image/webp') throw new Error('This browser cannot save webp.');
  return { numbers: numbersOf(places), picture };
}

try {
  useDrawnStyle(PAINTED_STYLES[address.get('style') as PaintedName]);
  const { whole, still, files } = everySheet();
  if (part === 0) {
    // One page for everything that is needed at once.
    const starts = [
      ...whole.map((recipe) => ({ key: recipe.key, shots: shotsOf(recipe) })),
      ...still.map((recipe) => ({ key: recipe.key, shots: shotsOf(recipe).slice(0, 1) })),
    ];
    const { numbers, picture } = await paint({
      key: 'start',
      shots: () => starts.flatMap(({ shots }) => shots),
    });
    let from = 0;
    const places = starts.map(({ key, shots }) => {
      const own = numbers.slice(from, from + shots.length * 6);
      from += own.length;
      return [key, own];
    });
    await send('start', Object.fromEntries(places), picture);
  }
  for (const [i, recipe] of files.entries()) {
    if (i % parts !== part) continue;
    const { numbers, picture } = await paint(recipe);
    await send(recipe.key, numbers, picture);
  }
  await send('', null, null);
} catch (error) {
  await fetch('failed', {
    method: 'POST',
    body: String(error instanceof Error ? error.stack : error),
  });
}

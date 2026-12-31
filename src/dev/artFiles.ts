import { type ArtSet, readSet, setNames, type UnitPictures } from '../render/artSets';

// Vite finds the files by itself, so a new folder is enough to add a set.
const PICTURES = import.meta.glob<string>('../../art/sets/**/*.{webp,png}', {
  eager: true,
  query: '?url',
  import: 'default',
});
const INFOS = import.meta.glob('../../art/sets/**/unit.json', { eager: true, import: 'default' });

export const SET_NAMES = setNames([...Object.keys(PICTURES), ...Object.keys(INFOS)]);

/** Every set with its mistakes, for the tests. */
export const checkSets = () =>
  SET_NAMES.map((name) => ({ name, ...readSet(name, PICTURES, INFOS) }));

/** Loads all pictures of a set. A unit that can't be loaded is left out, and will be drawn. */
export async function loadArtSet(
  name: string,
): Promise<{ units: ArtSet<HTMLImageElement>; problems: string[] }> {
  const { units, problems } = readSet(name, PICTURES, INFOS);
  if (!SET_NAMES.includes(name)) problems.push(`There is no set named "${name}"`);
  const loaded: ArtSet<HTMLImageElement> = new Map();
  await Promise.all(
    [...units].map(async ([unit, { pictures, ...info }]) => {
      try {
        const [idle, walk, attack] = await Promise.all(
          [pictures.idle, pictures.walk, pictures.attack].map((urls) =>
            Promise.all(urls.map(load)),
          ),
        );
        if (idle === undefined || walk === undefined || attack === undefined) return;
        checkSizes([...idle, ...walk, ...attack]);
        const ready: UnitPictures<HTMLImageElement> = { ...info, pictures: { idle, walk, attack } };
        loaded.set(unit, ready);
      } catch (error) {
        problems.push(`${name}/${unit}: ${error instanceof Error ? error.message : String(error)}`);
      }
    }),
  );
  return { units: loaded, problems };
}

async function load(url: string): Promise<HTMLImageElement> {
  const image = new Image();
  image.src = url;
  await image.decode();
  return image;
}

/** They share one place for the feet, so they must have the same size. */
function checkSizes([first, ...others]: readonly HTMLImageElement[]): void {
  const odd = others.find(({ width, height }) => width !== first?.width || height !== first.height);
  if (odd === undefined || first === undefined) return;
  throw new Error(
    `all pictures must be ${first.width} x ${first.height}, but one is ${odd.width} x ${odd.height}`,
  );
}

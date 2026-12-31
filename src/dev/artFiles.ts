import { type Art, type ArtSet, readSet, setNames } from '../render/artSets';

// Vite finds the files by itself, so a new folder is enough to add a set.
const PICTURES = import.meta.glob<string>('../../art/sets/**/*.{webp,png}', {
  eager: true,
  query: '?url',
  import: 'default',
});
const INFOS = import.meta.glob('../../art/sets/**/info.json', { eager: true, import: 'default' });

export const SET_NAMES = setNames([...Object.keys(PICTURES), ...Object.keys(INFOS)]);

/** Every set with its mistakes, for the tests. */
export const checkSets = () =>
  SET_NAMES.map((name) => ({ name, ...readSet(name, PICTURES, INFOS) }));

/** Loads all pictures of a set. Whatever can't be loaded is left out, and will be drawn. */
export async function loadArtSet(
  name: string,
): Promise<{ set: ArtSet<HTMLImageElement>; problems: string[] }> {
  const { set, problems } = readSet(name, PICTURES, INFOS);
  if (!SET_NAMES.includes(name)) problems.push(`There is no set named "${name}"`);
  const arts = new Map<string, Art<HTMLImageElement>>();
  const attempt = async (what: string, action: () => Promise<void>) => {
    try {
      await action();
    } catch (error) {
      problems.push(`${name}/${what}: ${error instanceof Error ? error.message : String(error)}`);
    }
  };
  let land: HTMLImageElement | null = null;
  await Promise.all([
    attempt('land', async () => {
      if (set.land !== null) land = await load(set.land);
    }),
    ...[...set.arts].map(([id, { pictures, ...info }]) =>
      attempt(id, async () => {
        const loaded = await Promise.all(
          Object.entries(pictures).map(
            async ([movement, urls]) => [movement, await Promise.all(urls.map(load))] as const,
          ),
        );
        checkSizes(loaded.flatMap(([, images]) => images));
        arts.set(id, { ...info, pictures: Object.fromEntries(loaded) });
      }),
    ),
  ]);
  return { set: { arts, land }, problems };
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

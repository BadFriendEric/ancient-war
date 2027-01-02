// The server for the mockups. `start.mjs` uses it.
import { mergeConfig } from 'vite';
import { fileURLToPath, URL } from 'node:url';
const here = (path) => fileURLToPath(new URL(path, import.meta.url));
const { default: base } = await import('../../vite.config.ts');
// Plays the copy of the game in dist/plateau. The cache is its own, so that other dev servers keep theirs.
export default mergeConfig(base, {
  root: here('../../dist/plateau'),
  cacheDir: here('../../dist/plateau-cache'),
  server: { port: 5388, strictPort: true, fs: { strict: false } },
});

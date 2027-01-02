import { defineConfig } from 'vitest/config';
import { paintedPictures } from './paint/plugin.mjs';

export default defineConfig({
  // GitHub Pages serves the site from /<repository name>/.
  base: '/ancient-war/',
  // The names from src/render/styles.ts. Painting another style ahead only needs its name here and there.
  plugins: [paintedPictures(['beast-cloaks-2'])],
  build: {
    // Phaser alone is well over the 500 kB default warning limit.
    chunkSizeWarningLimit: 2000,
  },
  test: {
    environment: 'node',
    // Some tests play many whole matches, which takes longer on slow computers.
    testTimeout: 60_000,
    include: ['tests/**/*.test.ts'],
  },
});

import { defineConfig } from 'vitest/config';

export default defineConfig({
  // GitHub Pages serves the site from /<repository name>/.
  base: '/ancient-war/',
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

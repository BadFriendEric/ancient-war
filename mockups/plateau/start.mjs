// Starts the mockups at http://localhost:5388: node mockups/plateau/start.mjs
// Copies the game into dist/plateau, which git ignores, changes that copy with game.patch, and plays it. Nothing in src
// changes. With --keep, a copy that is already there stays as it is.
/* global URL, console, process */
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const root = fileURLToPath(new URL('../../', import.meta.url));
const copy = `${root}dist/plateau`;
if (!process.argv.includes('--keep') || !existsSync(copy)) {
  rmSync(copy, { recursive: true, force: true });
  mkdirSync(copy, { recursive: true });
  cpSync(`${root}src`, `${copy}/src`, { recursive: true });
  cpSync(`${root}index.html`, `${copy}/index.html`);
  cpSync(`${root}tsconfig.json`, `${copy}/tsconfig.json`);
  const patch = `${root}mockups/plateau/game.patch`;
  execFileSync('git', ['apply', '--directory=dist/plateau', patch], { cwd: root });
}
const server = await createServer({ configFile: `${root}mockups/plateau/vite.config.mjs` });
await server.listen();
console.log('http://localhost:5388/ancient-war/?v=A&moment=267@476');

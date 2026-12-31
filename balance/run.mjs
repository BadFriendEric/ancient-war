// Usage: npm run balance [-- <matches>]
import console from 'node:console';
import process from 'node:process';
import { fileURLToPath, URL } from 'node:url';
import { runnerImport } from 'vite';

const matches = Number(process.argv[2] ?? 500);
if (!Number.isInteger(matches) || matches < 1) {
  console.error('The number of matches must be a whole number of at least 1.');
  process.exit(1);
}

// runnerImport is marked experimental in Vite. It lets Node load our TypeScript directly.
const { module } = await runnerImport(fileURLToPath(new URL('report.ts', import.meta.url)), {
  configFile: false,
  logLevel: 'error',
});
console.log(module.createReport(matches));

// Usage: npm run balance [-- <matches>]
// Works on several parts of the report at the same time, each in a process of its own.
import { fork } from 'node:child_process';
import console from 'node:console';
import { availableParallelism } from 'node:os';
import process from 'node:process';
import { fileURLToPath, URL } from 'node:url';
import { runnerImport } from 'vite';

const matches = Number(process.argv[2] ?? 500);
if (!Number.isInteger(matches) || matches < 1) {
  console.error('The number of matches must be a whole number of at least 1.');
  process.exit(1);
}
const part = process.argv[3];

// runnerImport is marked experimental in Vite. It lets Node load our TypeScript directly.
const { module } = await runnerImport(fileURLToPath(new URL('report.ts', import.meta.url)), {
  configFile: false,
  logLevel: 'error',
});

if (part !== undefined) {
  process.send(module.createPart(part, matches));
  process.disconnect();
} else {
  const names = Object.keys(module.PARTS);
  const texts = names.map(() => '');
  let next = 0;
  const work = async () => {
    while (next < names.length) {
      const index = next++;
      texts[index] = await runPart(names[index]);
    }
  };
  // Leaves half of the computer free for everything else.
  const workers = Math.max(1, Math.floor(availableParallelism() / 2));
  await Promise.all(Array.from({ length: workers }, work));
  console.log(texts.join('\n\n'));
}

function runPart(name) {
  return new Promise((resolve, reject) => {
    let text;
    const child = fork(fileURLToPath(import.meta.url), [String(matches), name]);
    child.on('message', (message) => {
      text = message;
    });
    child.on('exit', () => {
      if (text === undefined) reject(new Error(`The part "${name}" of the report failed.`));
      else resolve(text);
    });
  });
}

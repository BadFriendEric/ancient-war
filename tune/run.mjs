// Usage: npm run tune -- <file.json>
// Writes the values exported by testing mode into src/sim/data.
import console from 'node:console';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import process from 'node:process';
import { fileURLToPath, URL } from 'node:url';
import prettier from 'prettier';
import { runnerImport } from 'vite';

const pathTo = (path) => fileURLToPath(new URL(path, import.meta.url));
const load = async (path) => {
  // runnerImport is marked experimental in Vite. It lets Node load our TypeScript directly.
  const { module } = await runnerImport(pathTo(path), { configFile: false, logLevel: 'error' });
  return module;
};
const stop = (message) => {
  console.error(message);
  process.exit(1);
};

const file = process.argv[2];
if (file === undefined) stop('Usage: npm run tune -- <file.json>');

const { applyToSources, parseTuning, mismatches } = await load('apply.ts');
const names = readdirSync(pathTo('../src/sim/data'));
const before = Object.fromEntries(
  names.map((name) => [name, readFileSync(pathTo(`../src/sim/data/${name}`), 'utf8')]),
);
const write = (sources) => {
  for (const [name, text] of Object.entries(sources)) {
    if (text !== before[name]) writeFileSync(pathTo(`../src/sim/data/${name}`), text);
  }
};

let tuning;
let after;
try {
  tuning = parseTuning(readFileSync(file, 'utf8'));
  after = applyToSources(before, tuning);
  for (const [name, text] of Object.entries(after)) {
    if (text === before[name]) continue;
    const path = pathTo(`../src/sim/data/${name}`);
    const options = await prettier.resolveConfig(path, { editorconfig: true });
    after[name] = await prettier.format(text, { ...options, filepath: path });
  }
} catch (error) {
  stop(`Nothing was changed.\n${error.message}`);
}

write(after);
let wrong;
try {
  const { DEFAULT_RULES } = await load('../src/sim/index.ts');
  wrong = mismatches(DEFAULT_RULES, tuning);
} catch (error) {
  wrong = [error.message];
}
if (wrong.length > 0) {
  for (const [name, text] of Object.entries(before)) {
    if (after[name] !== text) writeFileSync(pathTo(`../src/sim/data/${name}`), text);
  }
  stop(
    `The new files did not load with the right values, so they were put back:\n${wrong.join('\n')}`,
  );
}

const changed = names.filter((name) => after[name] !== before[name]);
console.log(
  changed.length === 0
    ? 'The data files already have these values.'
    : `Changed ${changed.map((name) => `src/sim/data/${name}`).join(', ')}.\nNext: npm test, and npm run balance to see what it does to the balance.`,
);

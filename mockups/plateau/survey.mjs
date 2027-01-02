// Counts units in automated matches: node survey.mjs 1 100 writes dist/survey-1.json
/* global process */
import { runnerImport } from 'vite';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath, URL } from 'node:url';
const { module } = await runnerImport(fileURLToPath(new URL('surveyMatch.js', import.meta.url)), {
  configFile: false,
  logLevel: 'error',
});
const [from, to] = process.argv.slice(2).map(Number);
const all = [];
for (let seed = from; seed <= to; seed++) all.push(...module.survey(seed));
mkdirSync('dist', { recursive: true });
writeFileSync(`dist/survey-${from}.json`, JSON.stringify(all));

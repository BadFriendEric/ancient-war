// Paints every sheet of pictures while the game is built, so that no player has to wait for it. A browser without a
// window draws them with the code of the game, so they look exactly as if the game had drawn them itself.
import { Buffer } from 'node:buffer';
import { spawn } from 'node:child_process';
import console from 'node:console';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { availableParallelism, tmpdir } from 'node:os';
import { join } from 'node:path';
import process from 'node:process';
import { setTimeout } from 'node:timers';
import { fileURLToPath, URL, URLSearchParams } from 'node:url';
import { createServer } from 'vite';

const NAME = 'virtual:pictures';
const ROOT = fileURLToPath(new URL('..', import.meta.url));
/** Painting again takes about a minute, so the last result is kept until a drawing changes. */
const CACHE = join(ROOT, 'node_modules', '.cache', 'ancient-war-pictures');
/** Where browsers usually are. `CHROME_PATH` can name another place. */
const BROWSERS = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
];
/** Nothing should take nearly as long. */
const LIMIT_MS = 8 * 60_000;

/** `styles` are the names in `src/render/styles.ts`. */
export function paintedPictures(styles) {
  let isBuild = false;
  return {
    name: 'painted-pictures',
    configResolved({ command, mode }) {
      isBuild = command === 'build' && mode !== 'test';
    },
    resolveId: (id) => (id.startsWith(NAME) ? `\0${id}` : undefined),
    async load(id) {
      if (!id.startsWith(`\0${NAME}`)) return undefined;
      const style = id.slice(NAME.length + 2);
      if (style === '') {
        // Without pictures, the game draws everything itself.
        const list = isBuild
          ? styles.map((one) => `'${one}': () => import('${NAME}/${one}')`).join(', ')
          : '';
        return `export default { ${list} };`;
      }
      const { start, sheets } = await paint(style);
      const save = (picture) => {
        const hash = createHash('sha256').update(picture).digest('hex').slice(0, 16);
        const fileName = `pictures/${hash}.webp`;
        this.emitFile({ type: 'asset', fileName, source: picture });
        return fileName;
      };
      const made = {
        start: { file: save(start.picture), places: start.places },
        sheets: Object.fromEntries(
          Object.entries(sheets).map(([key, { picture, places }]) => [
            key,
            { file: save(picture), places },
          ]),
        ),
      };
      return `export default JSON.parse(${JSON.stringify(JSON.stringify(made))});`;
    },
  };
}

/** Everything in a style, painted now or remembered from before. */
async function paint(style) {
  const painter = await startServer();
  try {
    const folder = join(CACHE, `${style}-${await painter.fingerprint()}`);
    const list = join(folder, 'list.json');
    if (!existsSync(list)) {
      const from = Date.now();
      const made = await painter.paint(style);
      // Only the latest one of each style, because each takes about 180 MB.
      await mkdir(CACHE, { recursive: true });
      const old = (await readdir(CACHE)).filter((name) => name.slice(0, -17) === style);
      await Promise.all(old.map((name) => rm(join(CACHE, name), { recursive: true, force: true })));
      await mkdir(folder, { recursive: true });
      const entries = [...made].sort(([one], [other]) => (one < other ? -1 : 1));
      await Promise.all(
        entries.map(([, { picture }], i) => writeFile(join(folder, `${i}.webp`), picture)),
      );
      // Last, so that a build that was stopped leaves nothing half done.
      await writeFile(list, JSON.stringify(entries.map(([key, { places }]) => [key, places])));
      const seconds = Math.round((Date.now() - from) / 1000);
      console.log(`Painted ${entries.length} sheets of ${style} in ${seconds} s`);
    }
    const names = JSON.parse(await readFile(list, 'utf8'));
    const sheets = Object.fromEntries(
      await Promise.all(
        names.map(async ([key, places], i) => [
          key,
          { places, picture: await readFile(join(folder, `${i}.webp`)) },
        ]),
      ),
    );
    const { start, ...others } = sheets;
    return { start, sheets: others };
  } finally {
    await painter.close();
  }
}

/** Serves the page that paints, and collects what it sends back. */
async function startServer() {
  let receive = () => undefined;
  const server = await createServer({
    root: ROOT,
    configFile: false,
    logLevel: 'error',
    // Away from the dev server, which may be running at the same time.
    cacheDir: join(ROOT, 'node_modules', '.vite-paint'),
    server: { port: 0, host: '127.0.0.1', hmr: false, watch: null },
    optimizeDeps: { include: ['phaser'] },
    plugins: [
      paintedPictures([]),
      {
        name: 'collect-pictures',
        configureServer({ middlewares }) {
          middlewares.use((request, response, next) => {
            if (request.method !== 'POST') {
              next();
              return;
            }
            const chunks = [];
            request.on('data', (chunk) => chunks.push(chunk));
            request.on('end', () => {
              receive(new URL(request.url, 'http://localhost'), Buffer.concat(chunks));
              response.end();
            });
          });
        },
      },
    ],
  });
  await server.listen();
  const { port } = server.httpServer.address();

  return {
    /** Changes whenever any code changes that the page uses. */
    async fingerprint() {
      const { client } = server.environments;
      const files = new Set();
      const visit = async (url) => {
        await client.transformRequest(url);
        const found = await client.moduleGraph.getModuleByUrl(url);
        if (!found?.file || files.has(found.file)) return;
        files.add(found.file);
        for (const { url: next, file } of found.importedModules) {
          if (file && !file.includes('node_modules')) await visit(next);
        }
      };
      await visit('/paint/page.ts');
      const hash = createHash('sha256');
      for (const file of [...files].filter((one) => existsSync(one)).sort()) {
        // Windows may have changed the ends of lines.
        hash.update((await readFile(file, 'utf8')).replaceAll('\r\n', '\n'));
      }
      return hash.digest('hex').slice(0, 16);
    },

    async paint(style) {
      const parts = Math.min(8, Math.max(2, availableParallelism() - 1));
      const made = new Map();
      const browsers = [];
      try {
        await new Promise((resolve, reject) => {
          let done = 0;
          receive = ({ pathname, searchParams }, body) => {
            if (pathname.endsWith('/failed')) {
              reject(new Error(`The pictures could not be painted. ${body.toString()}`));
              return;
            }
            const key = searchParams.get('key');
            const length = Number(searchParams.get('text'));
            if (key === '') {
              done += 1;
              if (done === parts) resolve();
              return;
            }
            made.set(key, {
              places: JSON.parse(body.subarray(0, length).toString()),
              picture: body.subarray(length),
            });
          };
          setTimeout(() => reject(new Error('Painting took too long.')), LIMIT_MS).unref();
          for (let part = 0; part < parts; part++) {
            const query = new URLSearchParams({ style, part, parts });
            browsers.push(openPage(`http://127.0.0.1:${port}/paint/index.html?${query}`, reject));
          }
        });
      } finally {
        await Promise.all(browsers.map(async (browser) => (await browser).close()));
      }
      return made;
    },

    close: () => server.close(),
  };
}

/** Opens a page in a browser of its own, without a window or sound. */
async function openPage(url, onError) {
  const path = BROWSERS.find((one) => one && existsSync(one));
  if (path === undefined) {
    throw new Error(
      'Building needs Chrome or Edge to paint the pictures. Install one, or set CHROME_PATH.',
    );
  }
  const profile = await mkdtemp(join(tmpdir(), 'ancient-war-paint-'));
  const browser = spawn(path, [
    '--headless=new',
    '--mute-audio',
    '--no-first-run',
    '--disable-extensions',
    // Everybody should get the same pictures, whatever graphics card painted them.
    '--disable-gpu',
    `--user-data-dir=${profile}`,
    // It only opens our own page, and the computers of GitHub don't always allow a sandbox.
    ...(process.env.CI ? ['--no-sandbox'] : []),
    url,
  ]);
  const ended = new Promise((resolve) => browser.once('exit', resolve));
  browser.once('error', onError);
  browser.once('exit', () => onError(new Error('The browser that paints has stopped.')));
  return {
    async close() {
      browser.kill();
      await ended;
      // The browser may need a moment to let go of its files.
      await rm(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
    },
  };
}

/* global console, process, setTimeout, Buffer */
// Takes pictures of a moment and measures it: node shoot.mjs "A:95@526,B:95@526" [select]
// `select` runs in the page before the picture, such as tree, power, gatherer or plot2.
import { chrome } from './cdp.mjs';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath, URL } from 'node:url';
const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const OUT = here('../../dist/plateau-shots/');
mkdirSync(OUT, { recursive: true });
const page = readFileSync(here('page.js'), 'utf8');
const jobs = process.argv[2].split(',').map((one) => /^(\w+):(\d+)@(\d+)(.*)$/.exec(one).slice(1));
const select = process.argv[3] ?? '';
const extra = process.argv[4] ?? '';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const choose = {
  tree: `__match.selected = { kind: 'tree', bud: null, gatherer: null }`,
  power: `__match.selected = { kind: 'power', index: 0 }`,
  gatherer: `__match.selected = { kind: 'gatherer', id: __match.runner.state.players[0].gatherers[0].id }`,
};
await Promise.all(
  jobs.map(async ([v, seed, t, more], i) => {
    await sleep(i * 500);
    const c = await chrome(),
      p = await c.open();
    const name = `${OUT}${v}-${seed}-${t}${more.replace(/\W/g, '')}${select ? '-' + select : ''}`;
    const t0 = Date.now();
    const view = (width, height, deviceScaleFactor) =>
      p.send('Emulation.setDeviceMetricsOverride', {
        width,
        height,
        deviceScaleFactor,
        mobile: false,
      });
    const shot = async (n) => {
      await sleep(350);
      const { data } = await p.send('Page.captureScreenshot');
      if (n) writeFileSync(`${name}-${n}.png`, Buffer.from(data, 'base64'));
      return data;
    };
    const until = async (e, ms) => {
      const a = Date.now();
      while (!(await p.ev(e).catch(() => false))) {
        if (Date.now() - a > ms) throw new Error('waited for ' + e);
        await sleep(100);
      }
    };
    const idle = async () => {
      await sleep(700);
      await until('__painted()', 50000);
    };
    try {
      await view(1280, 720, 1);
      await p.send('Page.navigate', {
        url: `http://localhost:5388/ancient-war/?measure&v=${v}${extra}${more}`,
      });
      await until(
        '!!window.__match?.runner && __match.phase === "playing" && !!window.__road',
        60000,
      );
      await p.ev(page + ';0');
      await p.ev('document.querySelector(".testing-tab").style.display="none"');
      await p.ev(`__play(${seed}); 0`);
      await until(`__match.info.seed === ${seed} && __match.phase === "playing"`, 10000);
      await p.ev(`__ff(${Math.max(20, t * 20 - 260)})`);
      await p.ev('__rules(); 0');
      await idle();
      await p.ev(`__stopAt = ${t * 20 - 30}; __match.speed = 4; __match.paused = false`);
      await until(`__clock() >= ${t * 20 - 30}`, 30000);
      await p.ev('__match.speed = 1');
      await idle();
      await p.ev(`__stopAt = ${t * 20}; __match.paused = false`);
      await until(`__clock() >= ${t * 20} || __match.runner.state.result !== null`, 40000);
      await idle();
      if (select) {
        await p.ev(
          (choose[select] ??
            `__match.selected = { kind: 'place', place: ${Number(select.slice(4))} }`) + '; 0',
        );
        await idle();
        await sleep(400);
        await shot('pc');
      } else {
        await p.ev('__match.scene.pause(); 0');
        const a = await shot('pc');
        const m = await p.ev('__measure()');
        await p.ev('__bare(true)');
        const b = await shot('');
        const covered = await p.ev(`__covered("${a}","${b}")`);
        await p.ev('__bare(false)');
        // One instant is mostly luck, so five more follow, two seconds apart.
        const all = [m.units.map((u) => u.seen)];
        for (let n = 1; n <= (process.argv[5] === 'once' ? 0 : 5); n++) {
          await p.ev(
            `__match.scene.resume(); __stopAt = ${t * 20 + n * 40}; __match.paused = false`,
          );
          await until(
            `__clock() >= ${t * 20 + n * 40} || __match.runner.state.choice || __match.runner.state.result`,
            15000,
          );
          await sleep(150);
          await p.ev('__match.scene.pause(); 0');
          all.push((await p.ev('__measure()')).units.map((u) => u.seen));
        }
        const pool = all.flat().sort((x, y) => x - y);
        console.log(
          name.split(/[\\/]/).pop(),
          'POOLED',
          all.length,
          'instants,',
          pool.length,
          'units, median',
          pool[Math.floor((pool.length - 1) / 2)],
          'below quarter',
          (pool.filter((x) => x < 0.25).length / pool.length).toFixed(2),
        );
        writeFileSync(`${name}.json`, JSON.stringify({ ...m, covered, all }));
        const s = m.units.map((u) => u.seen).sort((x, y) => x - y);
        console.log(
          name.split('/').pop(),
          m.n.join('v'),
          'median seen',
          s[Math.floor((s.length - 1) / 2)],
          'below quarter',
          s.filter((x) => x < 0.25).length,
          'effects',
          covered.toFixed(2),
          'heights',
          Math.min(...m.units.map((u) => u.h)),
          Math.max(...m.units.map((u) => u.h)),
        );
      }
      await view(1920, 1080, 1);
      await p.ev('window.dispatchEvent(new Event("resize"))');
      await sleep(200);
      await shot('large');
      console.log(
        name.split(/[\\/]/).pop(),
        Math.round((Date.now() - t0) / 1000) + ' s',
        p.logs.slice(0, 3).join(' | '),
      );
    } catch (e) {
      console.log(name, 'FAILED', e.message, p.logs.slice(0, 4));
      await shot('fail').catch(() => {});
    } finally {
      await c.close();
    }
  }),
);
process.exit();

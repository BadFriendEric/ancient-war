// A browser without a window and without sound, controlled by scripts.
/* global setTimeout, fetch, WebSocket, URL */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
export async function chrome() {
  const dir = mkdtempSync(join(tmpdir(), 'sight-chrome-'));
  const p = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', [
    '--headless=new',
    '--mute-audio',
    '--remote-debugging-port=0',
    `--user-data-dir=${dir}`,
    '--no-first-run',
    '--window-size=1280,720',
    'about:blank',
  ]);
  const url = await new Promise((r) => {
    let s = '';
    p.stderr.on('data', (d) => {
      s += d;
      const m = /listening on (ws:\S+)/.exec(s);
      if (m) r(m[1]);
    });
  });
  const port = new URL(url).port;
  return {
    close: async () => {
      p.kill();
      await new Promise((r) => setTimeout(r, 500));
      try {
        rmSync(dir, { recursive: true, force: true });
      } catch {
        /* still in use */
      }
    },
    open: async () => {
      const t = await (
        await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })
      ).json();
      const ws = new WebSocket(t.webSocketDebuggerUrl);
      await new Promise((r) => (ws.onopen = r));
      let id = 0;
      const wait = new Map(),
        logs = [];
      ws.onmessage = ({ data }) => {
        const m = JSON.parse(data);
        if (m.id) {
          const [ok, no] = wait.get(m.id);
          wait.delete(m.id);
          if (m.error) no(new Error(JSON.stringify(m.error)));
          else ok(m.result);
        } else if (m.method === 'Runtime.exceptionThrown')
          logs.push(
            'EXC ' +
              (m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text),
          );
      };
      const send = (method, params = {}) =>
        new Promise((ok, no) => {
          wait.set(++id, [ok, no]);
          ws.send(JSON.stringify({ id, method, params }));
        });
      await send('Runtime.enable');
      await send('Page.enable');
      const ev = async (expression) => {
        const r = await send('Runtime.evaluate', {
          expression,
          awaitPromise: true,
          returnByValue: true,
        });
        if (r.exceptionDetails)
          throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
        return r.result.value;
      };
      return { send, ev, logs };
    },
  };
}

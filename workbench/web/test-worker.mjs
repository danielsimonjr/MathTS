import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import { Worker } from 'node:worker_threads';
import { build } from 'esbuild';

const base = 'https://example.test/MathTS/Workbench/';

/** Run a bundled browser entry with isolated globals and only local test assets. */
export async function loadWorker(t, name, plugins, { define, assets = {} } = {}) {
  const { outputFiles } = await build({
    entryPoints: [fileURLToPath(new URL('./' + name + '.mts', import.meta.url))],
    bundle: true,
    platform: 'browser',
    format: 'iife',
    target: 'es2022',
    minify: true,
    write: false,
    plugins,
    define: {
      Worker: 'undefined',
      'import.meta.url': JSON.stringify(base + name + '.js'),
      ...define,
    },
  });
  const worker = new Worker(
    `
    const { parentPort, workerData } = require('node:worker_threads');
    globalThis.self = globalThis;
    globalThis.process = globalThis.Buffer = undefined;
    globalThis.postMessage = (...args) => parentPort.postMessage(...args);
    globalThis.fetch = async url => {
      const bytes = workerData.get(url);
      if (!bytes) throw new Error('Unexpected URL: ' + url);
      return {
        ok: true,
        arrayBuffer: () => Uint8Array.from(bytes).buffer,
        json: () => JSON.parse(new TextDecoder().decode(bytes)),
      };
    };
    ${outputFiles[0].text}
    parentPort.on('message', data => self.onmessage({data}));
    `,
    {
      eval: true,
      workerData: new Map(Object.entries(assets).map(([file, bytes]) => [base + file, bytes])),
    }
  );
  t.after(() => worker.terminate());
  return worker;
}

/** Issue one request at a time using the browser bridge's message envelope. */
export function workerRequest(worker) {
  let nextId = 0;
  return async (input) => {
    const id = ++nextId;
    worker.postMessage({ id, input });
    const [reply] = await once(worker, 'message');
    if (reply.id !== id) throw new Error('Unexpected worker response ID.');
    if ('error' in reply) throw new Error(reply.error);
    return reply.value;
  };
}

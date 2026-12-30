import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { build } from 'esbuild';

const { outputFiles } = await build({
  entryPoints: [fileURLToPath(new URL('./runtime.mts', import.meta.url))],
  platform: 'browser',
  bundle: true,
  format: 'iife',
  globalName: 'api',
  write: false,
});

// Keep the runtime isolated from Node globals. The harness drives postMessage
// and timeouts explicitly, including events arriving after a failed request.
function harness(t) {
  const workers = [];
  const timers = new Set();
  class Worker {
    messages = [];
    terminated = false;
    constructor(url, options) {
      this.url = url.href;
      assert.equal(options.type, 'module');
      workers.push(this);
    }
    postMessage(message) {
      this.messages.push(message);
    }
    answer(value, index = 0) {
      this.onmessage({ data: { id: this.messages[index].id, value } });
    }
    terminate() {
      this.terminated = true;
    }
  }
  const runtime = runInNewContext(outputFiles[0].text + '\napi.createBrowserRuntime()', {
    Worker,
    URL,
    document: { baseURI: 'https://example.org/MathTS/Workbench/' },
    setTimeout(fn) {
      timers.add(fn);
      return fn;
    },
    clearTimeout(fn) {
      timers.delete(fn);
    },
  });
  t.after(() => {
    runtime.dispose();
    assert.equal(timers.size, 0);
    assert.ok(workers.every((worker) => worker.terminated));
  });
  return { runtime, workers, timers };
}

test('cancel only the selected run, ignore late replies and restart with a fresh worker', async (t) => {
  const { runtime, workers } = harness(t);
  assert.equal(workers.length, 0);
  const first = runtime.run({ id: 'a', token: 'one' });
  const second = runtime.run({ id: 'b', token: 'two' });
  assert.equal(workers[0].url, 'https://example.org/MathTS/Workbench/engine.js');
  assert.equal(workers[0].messages[0].input.request.sessionKey, 'file:one');
  await assert.rejects(runtime.run({ id: 'a' }), /duplicate run ID/);
  await assert.rejects(runtime.run({ id: 'c' }), /Wait for a running/);
  await runtime.cancel('a');
  await assert.rejects(first, /Run cancelled/);
  assert.equal(workers[0].terminated, true);
  assert.equal(workers[1].terminated, false);
  const restarted = runtime.run({ id: 'a', sessionKey: 'one' });
  assert.equal(workers[2].messages[0].input.request.sessionKey, 'draft:one');
  workers[0].answer({ cells: ['stale'] });
  workers[1].answer({ cells: ['second'] });
  workers[2].answer({ cells: ['new'] });
  assert.deepEqual((await second).cells, ['second']);
  assert.deepEqual((await restarted).cells, ['new']);
});

test('a timeout or worker error rejects pending work and cannot poison the next request', async (t) => {
  const { runtime, workers, timers } = harness(t);
  const hung = runtime.run({ id: 'hung' });
  timers.values().next().value();
  await assert.rejects(hung, /timed out/);
  assert.ok(workers[0].terminated);
  const broken = runtime.preview('sqrt(9)');
  workers[1].onmessageerror();
  await assert.rejects(broken, /worker stopped/);
  assert.ok(workers[1].terminated);
  const config = runtime.configureBackend('wasm');
  workers[2].answer({ requested: 'wasm', active: 'js', fallbackReason: 'Unavailable' });
  assert.equal((await config).active, 'js');
  assert.equal((await runtime.backendDiagnostics()).requested, 'wasm');
  const job = runtime.run({ id: 'next', token: 'session' });
  assert.equal(workers[2].messages[1].input.request.backend, 'wasm');
  workers[2].answer({ cells: [] }, 1);
  await job;
  runtime.releaseSession('session');
  assert.equal(workers[2].messages[2].input.kind, 'release');
  assert.equal(workers[2].messages[2].input.key, 'file:session');
  workers[2].answer(undefined, 2);
});

test('multiple conversions share a separate worker and resolve by request ID', async (t) => {
  const { runtime, workers } = harness(t);
  const speed = runtime.convert(12, 'm/s', 'km/h');
  const size = runtime.convert(1, 'KiB', 'B');
  assert.equal(workers.length, 1);
  assert.match(workers[0].url, /\/converter\.js$/);
  workers[0].answer(1024, 1);
  workers[0].answer(43.2);
  assert.equal(await speed, 43.2);
  assert.equal(await size, 1024);
  await assert.rejects(runtime.renderGraph([], {}, 'png'), /use SVG/);
});

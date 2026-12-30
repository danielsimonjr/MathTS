import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { loadWorker, workerRequest } from './test-worker.mjs';
import { build } from 'esbuild';
import { extractWorkbook, packWorkbook } from '@danielsimonjr/mathts-workbook';
import { browserFilesPlugin } from './files-build.mjs';

const text = (s) => new TextEncoder().encode(s);
const source = text(
  '# Keep this note\nversion: "1.0"\ncells:\n  - id: n\n    code: "6 * 7"\n  - id: ok\n    test: "1 == 1"\n    output: true\n'
);
const version = JSON.parse(
  await readFile(new URL('../../workbook/package.json', import.meta.url), 'utf8')
).version;

test('local browser file worker', { timeout: 90_000 }, async (t) => {
  const send = workerRequest(
    await loadWorker(t, 'files', [browserFilesPlugin()], {
      define: { __PKG_VERSION__: JSON.stringify(version) },
    })
  );
  const mdz = { format: 'mdz', bytes: packWorkbook(source) };
  const yaml = { format: 'mtsw', bytes: source };
  const open = (input) => send({ kind: 'open', input });
  const save = (format, workbook, original, cellChanges) =>
    send({ kind: 'save', format, workbook, original, cellChanges });
  const book = await open(mdz);

  await t.test(
    'unchanged files stay byte-identical and edits retain original comments in both directions',
    async () => {
      assert.deepEqual(await open(yaml), book);
      assert.deepEqual(await save('mdz', book, mdz), new Uint8Array(mdz.bytes));
      assert.deepEqual(await save('mtsw', book, yaml), source);
      const edited = structuredClone(book);
      edited.cells[0].content = '7 * 8';
      const bytes = await save('mdz', edited, mdz);
      const updated = new TextDecoder().decode(source).replace('6 * 7', '7 * 8');
      assert.equal(extractWorkbook(bytes).toString(), updated);
      assert.deepEqual(await save('mtsw', edited, { format: 'mdz', bytes }), text(updated));
      assert.deepEqual(await open({ format: 'mdz', bytes: await save('mdz', edited) }), edited);
      assert.deepEqual(await open({ format: 'mtsw', bytes: await save('mtsw', edited) }), edited);
      assert.equal(edited.cells[0].output, undefined);
    }
  );

  await t.test(
    'MDZ integrity, file limits, YAML safety and version checks fail closed',
    async () => {
      await assert.rejects(open({ format: 'mdz', bytes: source }), /MDZ/);
      await assert.rejects(open({ format: 'mtsw', bytes: mdz.bytes }), /archive/);
      await assert.rejects(open({ format: 'mdz', bytes: mdz.bytes.subarray(0, -4) }), /MDZ/);
      const damaged = Uint8Array.from(mdz.bytes);
      damaged[51] ^= 1;
      await assert.rejects(open({ format: 'mdz', bytes: damaged }));
      await assert.rejects(
        open({ format: 'mtsw', bytes: new Uint8Array(4 * 1024 * 1024 + 1) }),
        /4 MiB/
      );
      for (const [content, error] of [
        ['version: "3.0"\ncells: []', /Unsupported/],
        ['metadata: {__proto__: a}\ncells: []', /Disallowed/],
        ['cells: []\ncells: []', /Duplicate/],
        ['cells: [{id: a, code: "1", depends_on: [a]}]', /cycle/i],
      ])
        await assert.rejects(open({ format: 'mtsw', bytes: text(content) }), error);
      const v2 = await open({ format: 'mtsw', bytes: text('version: "2.0"\ncells: []') });
      await assert.rejects(save('mdz', v2), /version 1/);
      assert.equal((await open({ format: 'mtsw', bytes: await save('mtsw', v2) })).version, '2.0');
    }
  );

  await t.test(
    'overruns and unused compressed input are rejected before decoding YAML',
    async () => {
      const compressed = Buffer.from(mdz.bytes);
      assert.equal(compressed.readUInt16LE(8), 8);
      const directory = compressed.readUInt32LE(compressed.length - 6);
      const packed = compressed.readUInt32LE(18);
      const end = 30 + compressed.readUInt16LE(26) + packed;
      // Keep both header sets consistent while inserting junk just after the raw stream.
      const trailing = Buffer.concat([
        compressed.subarray(0, end),
        Buffer.from([0]),
        compressed.subarray(end),
      ]);
      trailing.writeUInt32LE(packed + 1, 18);
      trailing.writeUInt32LE(directory + 1, trailing.length - 6);
      trailing.writeUInt32LE(packed + 1, directory + 1 + 20);
      let record = directory + 1;
      for (let i = 1; i < 3; i++) {
        record += 46 + trailing.readUInt16LE(record + 28);
        trailing.writeUInt32LE(trailing.readUInt32LE(record + 42) + 1, record + 42);
      }
      await assert.rejects(open({ format: 'mdz', bytes: trailing }), /trailing compressed/);
      compressed.writeUInt32LE(8, 22);
      compressed.writeUInt32LE(8, directory + 24);
      await assert.rejects(open({ format: 'mdz', bytes: compressed }), /exceeds its declared/);
      const many = text('# ' + 'a'.repeat(200_000) + '\n' + new TextDecoder().decode(source));
      assert.deepEqual(await open({ format: 'mdz', bytes: packWorkbook(many) }), book);
    }
  );

  await t.test('explicit renames carry row annotations to the right destination', async () => {
    const original = {
      format: 'mtsw',
      bytes: text('cells:\n  - id: old\n    code: "6 * 7" # preserve this\n'),
    };
    const workbook = await open(original);
    workbook.cells[0].id = 'renamed';
    const bytes = await save('mtsw', workbook, original, [{ from: 'old', to: 'renamed' }]);
    assert.match(new TextDecoder().decode(bytes), /id: renamed[\s\S]*# preserve this/);
    await assert.rejects(
      save('mtsw', workbook, original, [{ from: 'missing', to: 'renamed' }]),
      /Ambiguous/
    );
  });

  await t.test(
    'structured import validates dependencies and preserves input expressions',
    async () => {
      const bytes = text(
        JSON.stringify({
          cells: [
            { id: 'n', type: 'code', content: 'unknownFunction()' },
            { id: 'r', type: 'code', content: 'n/2', depends_on: ['n'] },
          ],
        })
      );
      const result = await send({ kind: 'import', bytes });
      assert.deepEqual(result.cells[1].dependsOn, ['n']);
      assert.equal(result.cells[0].output, undefined);
      assert.equal(result.cells[0].content, 'unknownFunction()');
      await assert.rejects(
        send({
          kind: 'import',
          bytes: text('cells: [{id: n, type: code, content: "1", dependsOn: [missing]}]'),
        }),
        /unknown/
      );
    }
  );

  await t.test(
    'reports render cached values without running expressions or trusting archived assertions',
    async () => {
      const workbook = structuredClone(book);
      workbook.cells.push(
        { id: 'formula', type: 'equation', content: 'sqrt(x^2)' },
        { id: 'note', type: 'markdown', content: '<script>example</script>' }
      );
      const render = (format) => send({ kind: 'export', format, workbook, archive: true });
      const html = await render('html');
      assert.match(html, /<math/);
      assert.doesNotMatch(html, /<script>|cell-test pass/);
      assert.match(html, /Stored values may be stale/);
      const report = JSON.parse(await render('json'));
      assert.equal(report.staticArchive, true);
      assert.equal(report.cells[0].status, 'not-run');
      assert.equal(report.cells[1].status, 'not-run');
      assert.ok(JSON.parse(await render('ipynb')).cells.length >= 4);
      assert.match(await render('tex'), /documentclass/);
      assert.doesNotMatch(await render('tex-fragment'), /documentclass/);
      assert.match(await render('dot'), /digraph/);
      assert.match(await render('mermaid'), /graph TD/);
      assert.match(await render('lean'), /theorem cert0/);
    }
  );
});

const host = await build({
  entryPoints: [fileURLToPath(new URL('./documents.mts', import.meta.url))],
  bundle: true,
  platform: 'browser',
  format: 'iife',
  globalName: 'files',
  write: false,
});

function hostHarness(picker = {}) {
  const downloads = [];
  const workbook = { version: '1.0', metadata: {}, cells: [] };
  class Worker {
    constructor(url) {
      assert.equal(url.pathname, '/MathTS/Workbench/files.js');
    }
    postMessage({ id, input }) {
      assert.equal(input.original?.handle, undefined);
      assert.equal(input.input?.handle, undefined);
      const value = input.kind === 'save' ? text('saved bytes') : workbook;
      this.onmessage({ data: { id, value } });
    }
  }
  const window = { ...picker };
  window.top = window;
  const document = {
    baseURI: 'https://example.test/MathTS/Workbench/',
    body: { append() {} },
    createElement(name) {
      assert.equal(name, 'a');
      return {
        click() {
          downloads.push(this.download);
        },
        remove() {},
      };
    },
  };
  const files = runInNewContext(host.outputFiles[0].text + '\nfiles.createBrowserDocuments()', {
    window,
    document,
    Worker,
    crypto,
    URL,
    Blob,
    DOMException,
    setTimeout(callback, ms) {
      if (ms === 60_000) callback();
    },
    clearTimeout() {},
  });
  return { files, downloads, workbook };
}

test('file handles stay local, detect conflicts and revoke document trust on close', async () => {
  let disk = text('original content');
  let aborted = 0;
  let committed = 0;
  const handle = {
    name: 'Sample.MDZ',
    async getFile() {
      return new File([disk], this.name);
    },
    async isSameEntry(other) {
      return other === this;
    },
    async createWritable() {
      let next;
      return {
        async write(bytes) {
          next = bytes;
        },
        async close() {
          disk = next;
          committed++;
        },
        async abort() {
          aborted++;
        },
      };
    },
  };
  const { files } = hostHarness({ showOpenFilePicker: async () => [handle] });
  const opened = await files.open();
  assert.equal(files.isArchive(opened.token), true);
  await assert.rejects(files.open(), /already open/);
  const saved = await files.save({ ...opened, saveAs: false });
  assert.equal(saved.downloaded, false);
  assert.equal(committed, 1);
  assert.deepEqual(disk, text('saved bytes'));
  disk = text('other bytes');
  await assert.rejects(
    files.save({ ...opened, token: saved.token, saveAs: false }),
    /changed outside/
  );
  assert.equal(aborted, 1);
  assert.deepEqual(disk, text('other bytes'));
  await files.release(saved.token);
  assert.throws(() => files.isArchive(saved.token), /no longer open/);
});

test('cancelled pickers never trigger a download and fallback copies report their status', async () => {
  const cancelled = async () => {
    throw new DOMException('Cancelled', 'AbortError');
  };
  const native = hostHarness({ showOpenFilePicker: cancelled, showSaveFilePicker: cancelled });
  const request = { workbook: native.workbook, name: 'New', saveAs: false };
  assert.equal(await native.files.save(request), null);
  assert.equal(await native.files.open(), null);
  assert.equal(native.downloads.length, 0);
  const { files, downloads } = hostHarness();
  const first = await files.save(request);
  assert.equal(first.downloaded, true);
  assert.equal(files.isArchive(first.token), true);
  const second = await files.save({ ...request, token: first.token, saveAs: true, format: 'mtsw' });
  assert.equal(files.isArchive(second.token), false);
  assert.throws(() => files.isArchive(first.token), /no longer open/);
  assert.deepEqual(downloads, ['New.mdz', 'New.mtsw']);
});

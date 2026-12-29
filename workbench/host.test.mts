import assert from 'node:assert/strict';
import { linkSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test, { type TestContext } from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  extractWorkbook,
  packWorkbook,
  serializeWorkbook,
  type Workbook,
} from '@danielsimonjr/mathts-workbook';
import { DesktopHost, suggestedName } from './host.mjs';
import { DocumentWorker } from './documents.mjs';
import { Sheet } from './model.mjs';

function series(): Workbook {
  return {
    version: '1.0',
    metadata: { title: 'Series' },
    runtime: { engine: 'mathts', execution: 'reactive' },
    cells: [
      { id: 'n', type: 'code', content: '10' },
      { id: 'total', type: 'code', content: 'n*(n+1)/2', dependsOn: ['n'] },
      { id: 'check', type: 'test', content: 'total == 55', dependsOn: ['total'] },
    ],
  };
}

function setup(t: TestContext, timeout?: number) {
  const dir = mkdtempSync(join(tmpdir(), 'workbench-test-'));
  const dialog = {
    path: undefined as string | undefined,
    confirmNormalize: undefined as ((name: string) => Promise<boolean>) | undefined,
    confirmRun: undefined as ((name: string) => boolean) | undefined,
    async open() {
      return this.path;
    },
    async save(_name: string, _extension: string) {
      return this.path;
    },
  };
  const host = new DesktopHost(dialog, timeout);
  t.after(() => {
    host.dispose();
    rmSync(dir, { recursive: true, force: true });
  });
  return { host, dir, dialog };
}

test('a rejected second preview leaves the active worker cancellable on dispose', async (t) => {
  const { host } = setup(t);
  const active = host.preview('1 + 1');
  await assert.rejects(host.preview('2 + 2'), /current equation preview/);
  host.dispose();
  await assert.rejects(active, /preview cancelled/);
});

test('file processing yields to the host, bounds concurrent work and closes cleanly', async (t) => {
  const { host, dir, dialog } = setup(t);
  const path = (dialog.path = join(dir, 'series.mdz'));
  writeFileSync(path, packWorkbook(Buffer.from(serializeWorkbook(series()))));
  let yielded = false;
  setImmediate(() => {
    yielded = true;
  });
  const opened = await host.open();
  assert.ok(opened);
  assert.ok(yielded, 'a host event must be able to run while opening');
  assert.deepEqual(Object.keys(opened).sort(), ['name', 'token', 'workbook']);
  opened.workbook.metadata.title = 'Background write';
  const saving = host.save({ ...opened, saveAs: false });
  await assert.rejects(host.save({ ...opened, saveAs: false }), /current file operation/);
  assert.ok(await saving);
  assert.equal((await host.open())?.workbook.metadata.title, 'Background write');
  host.dispose();
  assert.equal(await host.open(), null);
});

test('a timed-out document worker never writes a partial result', async (t) => {
  const worker = new DocumentWorker(1);
  t.after(() => worker.close());
  await assert.rejects(worker.request({ kind: 'prepare', workbook: series() }), /timed out/);
  worker.close();
  await assert.rejects(worker.request({ kind: 'prepare', workbook: series() }), /closing/);
});

test('releasing a token while a save is being prepared keeps the disk copy intact', async (t) => {
  const { host, dir, dialog } = setup(t);
  const file = (dialog.path = join(dir, 'cancel.mtsw'));
  const source = serializeWorkbook(series());
  writeFileSync(file, source);
  const opened = await host.open();
  assert.ok(opened);
  opened.workbook.metadata.title = 'Cancelled change';
  const saving = host.save({ ...opened, saveAs: false });
  await host.release(opened.token);
  await assert.rejects(saving, /changed while saving/);
  assert.equal(readFileSync(file, 'utf8'), source);
});

test('cancelled dialogs and invalid dirty updates leave the document alone', async (t) => {
  const { host } = setup(t);
  assert.equal(await host.open(), null);
  assert.equal(await host.save({ workbook: series(), name: 'test', saveAs: true }), null);
  assert.equal(await host.exportHtml(series()), false);
  host.dirty(1);
  host.dirty(-1);
  assert.equal(host.hasChanges, true);
  host.dirty(0);
  assert.equal(host.hasChanges, false);
});

test('the lightspeed example opens and a version 1 empty workbook can round-trip', async (t) => {
  const { host, dir, dialog } = setup(t);
  const manifest = import.meta.resolve('@danielsimonjr/mathts-workbook/package.json');
  dialog.path = fileURLToPath(new URL('../examples/lightspeed.mtsw', manifest));
  const example = await host.open();
  assert.ok(example);
  assert.equal(example.name, 'lightspeed.mtsw');
  assert.ok(example.workbook.cells.some((c) => c.id === 'cMaxwell' && c.output === undefined));
  dialog.path = join(dir, 'empty.mtsw');
  writeFileSync(dialog.path, 'version: 1.0\ncells: []\n');
  const empty = await host.open();
  assert.ok(empty);
  assert.deepEqual(empty.workbook.cells, []);
  dialog.path = join(dir, 'copy.mtsw');
  assert.ok(await host.save({ ...empty, saveAs: true }));
  assert.deepEqual((await host.open())?.workbook.cells, []);
});

test('first save uses the live MDZ default, preserves explicit formats and supports YAML rollback', async (t) => {
  const { host, dir, dialog } = setup(t);
  const previous = process.env.MATHTS_WORKBOOK_DEFAULT_FORMAT;
  t.after(() => {
    if (previous === undefined) delete process.env.MATHTS_WORKBOOK_DEFAULT_FORMAT;
    else process.env.MATHTS_WORKBOOK_DEFAULT_FORMAT = previous;
  });
  delete process.env.MATHTS_WORKBOOK_DEFAULT_FORMAT;
  dialog.save = async (name, extension) => join(dir, name + '.' + extension);
  const workbook = series();
  const first = await host.save({ name: 'Study', workbook, saveAs: false });
  assert.ok(first);
  assert.equal(first.name, 'Study.mdz');
  const archive = join(dir, first.name);
  assert.equal(extractWorkbook(readFileSync(archive)).toString(), serializeWorkbook(workbook));
  await assert.rejects(
    host.run({ id: 'requires-consent', workbook, token: first.token }),
    /cancelled/
  );

  process.env.MATHTS_WORKBOOK_DEFAULT_FORMAT = 'mtsw';
  const legacy = await host.save({ name: 'Rollback', workbook, saveAs: true });
  assert.ok(legacy);
  assert.equal(legacy.name, 'Rollback.mtsw');
  assert.equal(readFileSync(join(dir, legacy.name), 'utf8'), serializeWorkbook(workbook));
  assert.equal(
    (await host.save({ name: 'Explicit.MDZ', workbook, saveAs: false }))?.name,
    'Explicit.mdz'
  );
  workbook.metadata.title = 'Revised';
  assert.equal((await host.save({ ...first, workbook, saveAs: false }))?.name, first.name);
  assert.match(extractWorkbook(readFileSync(archive)).toString(), /Revised/);

  process.env.MATHTS_WORKBOOK_DEFAULT_FORMAT = 'mdz';
  assert.equal((await host.save({ ...legacy, workbook, saveAs: false }))?.name, legacy.name);
  assert.match(readFileSync(join(dir, legacy.name), 'utf8'), /Revised/);
  assert.equal(
    (await host.save({ name: 'Named.mtsw', workbook, saveAs: false }))?.name,
    'Named.mtsw'
  );
  dialog.save = async () => join(dir, 'Typed.mtsw');
  assert.equal(
    (await host.save({ name: 'Untitled', workbook, saveAs: false }))?.name,
    'Typed.mtsw'
  );
  await assert.rejects(
    host.save({ name: 'Explicit', workbook, saveAs: true, format: 'mdz' }),
    /Expected a .mdz file/
  );

  process.env.MATHTS_WORKBOOK_DEFAULT_FORMAT = 'unsupported';
  dialog.save = async (name, extension) => join(dir, name + '.' + extension);
  await assert.rejects(
    host.save({ name: 'Untitled', workbook, saveAs: false }),
    /MATHTS_WORKBOOK_DEFAULT_FORMAT/
  );
  assert.equal(
    (await host.save({ name: 'Choice', workbook, saveAs: true, format: 'mtsw' }))?.name,
    'Choice.mtsw'
  );
  assert.equal((await host.save({ ...first, workbook, saveAs: false }))?.name, first.name);
  const upgraded = { ...workbook, version: '2.0' };
  assert.equal(
    (await host.save({ name: 'Upgrade', workbook: upgraded, saveAs: false }))?.name,
    'Upgrade.mtsw'
  );
  await assert.rejects(
    host.save({ name: 'Upgrade', workbook: upgraded, saveAs: true, format: 'mdz' }),
    /MDZ supports version 1.0/
  );
});

test('structured imports have no invented suffix and keep explicit legacy names', async (t) => {
  const { host, dir, dialog } = setup(t);
  dialog.path = join(dir, 'Imported.json');
  writeFileSync(dialog.path, JSON.stringify(series()));
  const imported = await host.importStructured();
  assert.equal(imported?.name, 'Imported');
  dialog.path = join(dir, 'Original.mtsw');
  writeFileSync(dialog.path, serializeWorkbook(series()));
  assert.equal((await host.importStructured())?.name, 'Original.mtsw');
});

test('editing noncanonical YAML requires consent once and checks disk changes after the dialog', async (t) => {
  const { host, dir, dialog } = setup(t);
  const file = (dialog.path = join(dir, 'notes.mtsw'));
  const original = '# important notes\nextension: custom\n' + serializeWorkbook(series());
  writeFileSync(file, original);
  const opened = await host.open();
  assert.ok(opened);
  const request = { ...opened, saveAs: false };
  assert.ok(await host.save(request));
  assert.equal(readFileSync(file, 'utf8'), original);
  request.workbook.metadata.title = 'Edited';
  assert.equal(await host.save(request), null);
  let prompts = 0;
  dialog.confirmNormalize = async (name) => {
    assert.equal(name, 'notes.mtsw');
    prompts++;
    return prompts > 1;
  };
  await assert.rejects(host.save({ ...request, saveAs: true }), /new destination/);
  assert.equal(prompts, 0);
  assert.equal(await host.save(request), null);
  assert.equal(readFileSync(file, 'utf8'), original);
  assert.ok(await host.save(request));
  assert.ok(await host.save(request));
  assert.equal(prompts, 2);
  assert.equal(readFileSync(file, 'utf8'), serializeWorkbook(opened.workbook));

  writeFileSync(file, original);
  const changed = await host.open();
  assert.ok(changed);
  changed.workbook.metadata.title = 'Edited while another writer saves';
  dialog.confirmNormalize = async () => {
    writeFileSync(file, 'external edit');
    return true;
  };
  await assert.rejects(host.save({ ...changed, saveAs: false }), /changed on disk/);
  assert.equal(readFileSync(file, 'utf8'), 'external edit');
});

test('open and save preserve unevaluated content, stored outputs and path ownership', async (t) => {
  const { host, dir, dialog } = setup(t);
  const file = (dialog.path = join(dir, 'series.mtsw'));
  const workbook = series();
  workbook.cells[0].content = 'unknownFunction()';
  workbook.cells[0].output = [1, 2];
  writeFileSync(file, serializeWorkbook(workbook));
  const opened = await host.open();
  assert.ok(opened);
  assert.equal(opened.name, 'series.mtsw');
  assert.ok(!JSON.stringify(opened).includes(dir));
  assert.deepEqual(opened.workbook.cells[0].output, [1, 2]);
  assert.equal(opened.workbook.cells[0].error, undefined);

  const request = { ...opened, saveAs: false };
  request.workbook.metadata.title = 'Renamed';
  await host.save(request);
  assert.equal(readFileSync(file, 'utf8'), serializeWorkbook(request.workbook));
  await assert.rejects(host.save({ ...request, token: file }), /no longer open/);
  await assert.rejects(host.save({ ...request, token: undefined }), /another tab/);
  writeFileSync(file, 'external edits');
  await assert.rejects(host.save(request), /changed on disk/);
  dialog.path = join(dir, 'copy.mtsw');
  const saved = await host.save({ ...request, saveAs: true });
  assert.ok(saved);
  assert.notEqual(saved.token, opened.token);
  await assert.rejects(host.save(request), /no longer open/);
  assert.equal(readFileSync(file, 'utf8'), 'external edits');
  assert.equal(readFileSync(dialog.path, 'utf8'), serializeWorkbook(request.workbook));
  await host.release(saved.token);
  await assert.rejects(host.save({ ...request, ...saved }), /no longer open/);
});

test('validation runs on both files and snapshots before writing or running them', async (t) => {
  const { host, dir, dialog } = setup(t);
  dialog.path = join(dir, 'invalid.mtsw');
  writeFileSync(dialog.path, 'invalid');
  await assert.rejects(host.open());
  writeFileSync(dialog.path, 'project: {calibration: [1, 2, 3]}');
  await assert.rejects(host.open(), /no cells/);
  writeFileSync(dialog.path, 'cells: [private-value\n');
  await assert.rejects(host.open(), {
    message: 'Invalid workbook YAML at line 2. Check the document syntax.',
  });
  writeFileSync(dialog.path, 'version: "3.0"\ncells: []');
  await assert.rejects(host.open(), /Unsupported workbook version/);
  writeFileSync(dialog.path, 'invalid');
  const workbook = series();
  workbook.cells[0].dependsOn = ['total'];
  await assert.rejects(host.save({ workbook, name: 'invalid', saveAs: true }), /cycle/);
  await assert.rejects(host.run({ id: 'cycle', workbook }), /cycle/);
  assert.equal(readFileSync(dialog.path, 'utf8'), 'invalid');
  writeFileSync(dialog.path, Buffer.alloc(4 * 1024 * 1024 + 1));
  await assert.rejects(host.open(), /4 MiB/);
  await assert.rejects(
    host.run({ id: 'missing', workbook: series(), only: 'other' }),
    /No such cell/
  );
});

test('saving an oversized UTF-8 snapshot never replaces a readable workbook', async (t) => {
  const { host, dir, dialog } = setup(t);
  const path = (dialog.path = join(dir, 'original.mtsw'));
  const source = serializeWorkbook(series());
  writeFileSync(path, source);
  const opened = await host.open();
  assert.ok(opened);
  opened.workbook.cells[0].content = 'π'.repeat(2 * 1024 * 1024);
  await assert.rejects(host.save({ ...opened, saveAs: false }), /4 MiB/);
  assert.equal(readFileSync(path, 'utf8'), source);
});

test('MDZ source stays inert until consent, with byte-preserving saves and authenticated handles', async (t) => {
  const { host, dir, dialog } = setup(t);
  const file = (dialog.path = join(dir, 'example.mdz'));
  const workbook = series();
  workbook.cells[0].output = 999;
  const source = Buffer.from('# lab notebook\ncustom: keep\n' + serializeWorkbook(workbook));
  const archive = packWorkbook(source);
  writeFileSync(file, archive);
  const opened = await host.open();
  assert.ok(opened);
  assert.equal(opened.workbook.cells[0].output, 999);
  const request = { ...opened, saveAs: false };
  assert.ok(await host.save(request));
  assert.deepEqual(readFileSync(file), archive);
  await assert.rejects(host.run({ ...opened, id: 'denied' }), /cancelled/);
  let prompts = 0;
  dialog.confirmRun = (name) => {
    assert.equal(name, 'example.mdz');
    return ++prompts === 1;
  };
  const report = await host.run({ ...opened, id: 'accepted', only: 'total' });
  assert.equal(report.cells.at(-1)?.value, 55);
  await assert.rejects(host.run({ ...opened, id: 'denied-again' }), /cancelled/);
  assert.equal(prompts, 2);
  opened.workbook.metadata.title = 'Revised';
  assert.ok(await host.save(request));
  const updated = extractWorkbook(readFileSync(file));
  assert.match(updated.toString(), /# lab notebook/);
  assert.match(updated.toString(), /custom: keep/);
  assert.equal((await host.open())?.workbook.metadata.title, 'Revised');

  dialog.path = join(dir, 'source.mtsw');
  const saved = await host.save({ ...request, saveAs: true, format: 'mtsw' });
  assert.ok(saved);
  assert.deepEqual(readFileSync(dialog.path), updated);
  await assert.rejects(host.run({ ...opened, id: 'stale' }), /no longer open/);
  const rerun = await host.run({ ...opened, id: 'yaml', token: saved.token });
  assert.ok(rerun.ok);
  assert.equal(prompts, 2);
});

test('Save and Save As replay a tab rename on the annotated host source', async (t) => {
  const { host, dir, dialog } = setup(t);
  const file = (dialog.path = join(dir, 'named.mdz'));
  const source =
    'cells:\n  - id: a # lab note\n    code: "2"\n    language: mathts\n    format: scientific\n';
  const original = packWorkbook(Buffer.from(source));
  writeFileSync(file, original);
  const opened = await host.open();
  assert.ok(opened);
  const sheet = new Sheet(opened.workbook, opened.name, opened.token);
  const rename = (from: string, id: string) =>
    sheet.configure(from, { id, type: 'code', dependsOn: [] });
  rename('a', 'b');
  sheet.undo();
  assert.deepEqual(sheet.cellChanges, []);
  sheet.redo();
  sheet.start('run');
  sheet.finish('run', {
    ok: true,
    cells: [{ id: 'b', type: 'code', status: 'success', value: 2 }],
  });
  const workbook = sheet.snapshot();
  const request = { ...opened, workbook, saveAs: false };
  await assert.rejects(host.save(request), /Ambiguous cell replacement/);
  await assert.rejects(
    host.save({ ...request, cellChanges: [{ from: 'missing', to: 'b' }] }),
    /Invalid cell changes/
  );
  assert.deepEqual(readFileSync(file), original);
  const pending = host.save({ ...request, cellChanges: sheet.cellChanges });
  rename('b', 'c');
  const saved = await pending;
  assert.ok(saved);
  sheet.saved(saved.token, saved.name, workbook);
  assert.ok(sheet.dirty);
  assert.deepEqual(sheet.cellChanges, [{ from: 'b', to: 'c' }]);
  const first = extractWorkbook(readFileSync(file)).toString();
  assert.match(first, /id: b # lab note/);
  assert.match(first, /output: 2/);
  dialog.path = join(dir, 'copy.mdz');
  const copy = sheet.snapshot();
  const second = await host.save({
    ...saved,
    workbook: copy,
    cellChanges: sheet.cellChanges,
    saveAs: true,
  });
  assert.ok(second);
  sheet.saved(second.token, second.name, copy);
  assert.equal(sheet.dirty, false);
  assert.deepEqual(sheet.cellChanges, []);
  const text = extractWorkbook(readFileSync(dialog.path)).toString();
  assert.match(text, /id: c # lab note/);
  assert.match(text, /language: mathts/);
  assert.match(text, /format: scientific/);
  assert.equal(extractWorkbook(readFileSync(file)).toString(), first);
  sheet.undo();
  assert.deepEqual(sheet.cellChanges, [{ from: 'c', to: 'b' }]);
});

test('a new row reusing the old ID cannot inherit a hidden note', async (t) => {
  const { host, dir, dialog } = setup(t);
  const file = (dialog.path = join(dir, 'replace.mdz'));
  const original = packWorkbook(Buffer.from('cells:\n  - id: cell1 # private\n    code: "1"\n'));
  writeFileSync(file, original);
  const opened = await host.open();
  assert.ok(opened);
  const sheet = new Sheet(opened.workbook, opened.name, opened.token);
  sheet.remove('cell1');
  sheet.edit(sheet.add('code'), '1');
  assert.ok(sheet.dirty);
  assert.deepEqual(sheet.cellChanges, [{ from: null, to: 'cell1' }]);
  await assert.rejects(
    host.save({
      ...opened,
      workbook: sheet.snapshot(),
      cellChanges: sheet.cellChanges,
      saveAs: false,
    }),
    /Ambiguous cell replacement/
  );
  assert.deepEqual(readFileSync(file), original);
});

test('save as MDZ refuses existing paths, corruption and conflicting edits', async (t) => {
  const { host, dir, dialog } = setup(t);
  const file = (dialog.path = join(dir, 'new.mdz'));
  const request = { workbook: series(), name: 'Copy', saveAs: true, format: 'mdz' as const };
  const saved = await host.save(request);
  assert.ok(saved);
  const archive = readFileSync(file);
  assert.equal(extractWorkbook(archive).toString(), serializeWorkbook(request.workbook));
  request.workbook.metadata.title = 'Save As must not overwrite this document';
  await assert.rejects(host.save({ ...request, token: saved.token }), /new destination/);
  assert.deepEqual(readFileSync(file), archive);
  writeFileSync(file, 'broken');
  await assert.rejects(host.open());
  await assert.rejects(
    host.save({ ...request, token: saved.token, saveAs: false }),
    /changed on disk/
  );
  await assert.rejects(host.save(request), /already open/);
  await host.release(saved.token);
  await assert.rejects(host.save(request), /new destination/);
  assert.equal(readFileSync(file, 'utf8'), 'broken');
});

test('worker runs only the requested closure and distinguishes false tests from errors', async (t) => {
  const { host } = setup(t);
  const workbook = series();
  const selected = await host.run({ id: 'first', workbook, only: 'total' });
  assert.equal(selected.ok, true);
  assert.deepEqual(
    selected.cells.map((c) => c.id),
    ['n', 'total']
  );
  assert.equal(selected.cells[1].output, '55');
  assert.equal(selected.cells[1].value, 55);
  workbook.cells[0].content = '11';
  const rerun = await host.run({ id: 'second', workbook });
  assert.equal(rerun.ok, false);
  assert.equal(rerun.cells[1].value, 66);
  assert.equal(rerun.cells[2].status, 'fail');
  workbook.cells = [
    { type: 'code', id: 'independent', content: 'total + 1' },
    { type: 'code', id: 'distance', content: '2 m to cm' },
  ];
  const fresh = await host.run({ id: 'third', workbook });
  assert.equal(fresh.cells[0].status, 'error');
  assert.match(fresh.cells[1].output ?? '', /200 cm/);
  assert.equal(fresh.cells[1].value, undefined);
});

test('stop, duplicate IDs and timeouts settle the correct run', async (t) => {
  const { host } = setup(t, 5);
  const request = { id: 'one', workbook: series() };
  const cancelled = assert.rejects(host.run(request), /cancelled/);
  await assert.rejects(host.run(request), /duplicate run/);
  await host.cancel('one');
  await cancelled;
  await assert.rejects(host.run(request), /timed out/);
});

test('the unit bridge respects case, compatible dimensions and finite inputs', async (t) => {
  const { host } = setup(t);
  assert.equal(await host.convert(1, 'KiB', 'B'), 1024);
  assert.equal(await host.convert(1, 'kB', 'B'), 1000);
  await assert.rejects(host.convert(1, 'KB', 'B'), /compatible/);
  await assert.rejects(host.convert(1, 'km', 'B'), /compatible/);
  await assert.rejects(host.convert(Infinity, 'km', 'm'), /finite/);
});

test('HTML export uses cached values, escapes text and never evaluates source', async (t) => {
  const { host, dir, dialog } = setup(t);
  let requestedName = '';
  dialog.save = async (name) => {
    requestedName = name;
    return join(dir, 'report with spaces.html');
  };
  const workbook = series();
  workbook.cells = [
    { id: 'intro', type: 'markdown', content: '<script>bad()</script>' },
    { id: 'num', type: 'code', content: '123 * 456', output: 'cached result' },
  ];
  assert.equal(await host.exportHtml(workbook), true);
  assert.equal(requestedName, 'Series.html');
  const html = readFileSync(join(dir, 'report with spaces.html'), 'utf8');
  assert.match(html, /cached result/);
  assert.doesNotMatch(html, /56088|<script>bad/);
});

test('MDZ HTML export retains the static warning and neutral test state', async (t) => {
  const { host, dir, dialog } = setup(t);
  const workbook = series();
  workbook.cells[0].content = 'unknownFunction()';
  workbook.cells[0].output = 17;
  workbook.cells[2].output = true;
  dialog.path = join(dir, 'untrusted.mdz');
  writeFileSync(dialog.path, packWorkbook(Buffer.from(serializeWorkbook(workbook))));
  const opened = await host.open();
  assert.ok(opened);
  dialog.path = join(dir, 'untrusted.html');
  assert.ok(await host.exportHtml(opened.workbook, opened.token));
  const html = readFileSync(dialog.path, 'utf8');
  assert.match(html, /Stored values may be stale/);
  assert.match(html, /cell-test nrun/);
  assert.doesNotMatch(html, /cell-test pass/);
  await host.release(opened.token);
  await assert.rejects(host.exportHtml(opened.workbook, opened.token), /no longer open/);
});

test('suggestedName sanitizes unsafe, empty, trailing-dot and Windows reserved names', () => {
  assert.equal(suggestedName('Speed of Light'), 'Speed of Light');
  assert.equal(suggestedName('  '), 'Workbook');
  assert.equal(suggestedName('...'), 'Workbook');
  assert.equal(suggestedName('CON'), 'Workbook');
  assert.equal(suggestedName('nul.mtsw'), 'Workbook');
  assert.equal(suggestedName('com1'), 'Workbook');
  assert.equal(suggestedName('../dir/report:v1... '), 'report_v1');
});

test('path conflict detection normalizes paths and respects Windows case-insensitivity', async (t) => {
  const { host, dir, dialog } = setup(t);
  const file = join(dir, 'CaseCheck.mtsw');
  writeFileSync(file, serializeWorkbook(series()));
  dialog.path = file;
  const opened = await host.open();
  assert.ok(opened);

  // Save As from an untitled tab targeting the same path via a non-canonical relative segment.
  dialog.path = join(dir, '.', process.platform === 'win32' ? 'casecheck.mtsw' : 'CaseCheck.mtsw');
  await assert.rejects(
    host.save({ workbook: series(), name: 'Other', saveAs: true }),
    /already open in another tab/
  );
});

test('disposing during validation cancels the save before a dialog opens', async (t) => {
  const { host, dialog } = setup(t);
  dialog.save = async () => assert.fail('the save dialog must stay closed');
  const saving = host.save({ workbook: series(), name: 'Closing', saveAs: true });
  host.dispose();
  assert.equal(await saving, null);
});

test('dispose blocks post-dispose writes, cancels pending saves, and rejects malformed payloads', async (t) => {
  const { host, dir, dialog } = setup(t);
  await assert.rejects(host.save(null as never), /Invalid save request/);
  await assert.rejects(host.run(null as never), /Invalid run request/);

  const target = join(dir, 'after-close.mtsw');
  let opened!: () => void;
  const showing = new Promise<void>((resolve) => {
    opened = resolve;
  });
  let releaseDialog!: (path: string) => void;
  dialog.save = () =>
    new Promise<string>((resolve) => {
      releaseDialog = resolve;
      opened();
    });
  const pendingSave = host.save({ workbook: series(), name: 'Closing', saveAs: true });
  await showing;
  host.dispose();
  releaseDialog(target);
  assert.equal(await pendingSave, null);
  assert.equal(await host.open(), null);
  assert.equal(await host.exportHtml(series()), false);
  await assert.rejects(host.run({ id: 'after', workbook: series() }), /closing/i);
  await assert.rejects(host.preview('1 + 1'), /closing/i);
});

test('v3.0 host supports v2.0 workbooks, multi-format export, structured import, graph rendering, 3D scene export, and backends', async (t) => {
  const { host, dir, dialog } = setup(t);

  // 1. Open and execute a v2.0 workbook with a tensor cell
  const v2Path = join(dir, 'v2.mtsw');
  writeFileSync(
    v2Path,
    [
      'version: "2.0"',
      'metadata:',
      '  title: "Tensor Demo"',
      'cells:',
      '  - id: A',
      '    data: "[[1, 2], [3, 4]]"',
      '  - id: tr',
      '    tensor: "t := A_{ii}"',
      '    depends_on: [A]',
      '',
    ].join('\n')
  );
  dialog.path = v2Path;
  const openedV2 = await host.open();
  assert.ok(openedV2);
  assert.equal(openedV2.workbook.version, '2.0');
  await assert.rejects(
    host.save({ ...openedV2, saveAs: true, format: 'mdz' }),
    /MDZ supports version 1\.0/
  );
  const v2Run = await host.run({
    id: 'v2-run',
    workbook: openedV2.workbook,
    incremental: true,
    sessionKey: 'v2-session',
  });
  assert.equal(v2Run.ok, true);
  assert.equal(v2Run.cells.find((c) => c.id === 'tr')?.value, 5);

  // 2. Multi-format exports (tex, dot, ipynb, json)
  dialog.path = join(dir, 'out.tex');
  assert.equal(await host.exportFormat(series(), 'tex'), true);
  assert.match(readFileSync(dialog.path, 'utf8'), /\\documentclass/);

  dialog.path = join(dir, 'out.dot');
  assert.equal(await host.exportFormat(series(), 'dot'), true);
  assert.match(readFileSync(dialog.path, 'utf8'), /digraph deps/);

  dialog.path = join(dir, 'out.ipynb');
  assert.equal(await host.exportFormat(series(), 'ipynb'), true);
  assert.equal(JSON.parse(readFileSync(dialog.path, 'utf8')).nbformat, 4);

  // 3. Structured JSON import
  const jsonPath = join(dir, 'structured.json');
  writeFileSync(
    jsonPath,
    JSON.stringify({
      version: '1.0',
      metadata: { title: 'Imported' },
      cells: [{ id: 'x', type: 'code', content: '6 * 7' }],
    })
  );
  dialog.path = jsonPath;
  const imported = await host.importStructured();
  assert.ok(imported);
  assert.equal(imported.workbook.metadata.title, 'Imported');
  assert.equal(imported.workbook.cells[0]?.id, 'x');

  // 4. Live dependency graph rendering via SciEngJS
  const graph = await host.renderGraph(series().cells);
  assert.equal(graph.mime, 'image/svg+xml');
  assert.equal(graph.nodeCount, 3);
  assert.match(graph.data, /<svg/);

  // 5. 3D scene export (.gltf, .glb, .usda, .svg)
  const spec = {
    kind: 'surface' as const,
    x: [-1, 0, 1],
    y: [-1, 0, 1],
    z: [
      [0, 1, 0],
      [1, 2, 1],
      [0, 1, 0],
    ],
  };
  const source = join(dir, 'original.mtsw');
  const yaml = serializeWorkbook(series());
  writeFileSync(source, yaml);
  for (const fmt of ['gltf', 'glb', 'usda', 'svg'] as const) {
    dialog.path = join(dir, `surface.${fmt}`);
    linkSync(source, dialog.path);
    assert.equal(await host.exportScene(spec, fmt, 'Surface'), true);
    assert.equal(readFileSync(source, 'utf8'), yaml);
    assert.ok(readFileSync(dialog.path).length > 32);
  }
  dialog.path = join(dir, 'archive.svg');
  const archive = packWorkbook(Buffer.from(yaml));
  writeFileSync(dialog.path, archive);
  await assert.rejects(host.exportScene(spec, 'svg'), /ZIP archive/);
  await assert.rejects(host.exportFormat(series(), 'graph-svg'), /ZIP archive/);
  assert.deepEqual(readFileSync(dialog.path), Buffer.from(archive));

  // 6. Backend controls and diagnostics
  const diag = await host.configureBackend('js');
  assert.equal(diag.active, 'js');
  assert.equal(diag.precision, 'f64');
  assert.equal((await host.backendDiagnostics()).active, 'js');
});

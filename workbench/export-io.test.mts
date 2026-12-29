import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test, { type TestContext } from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { packWorkbook, serializeWorkbook, type Workbook } from '@danielsimonjr/mathts-workbook';
import {
  EXPORT_FORMATS,
  exportWorkbookInMemory,
  exportWorkbookToFormat,
  importStructuredWorkbook,
  isExportFormat,
  type ExportFormat,
} from './export-io.mjs';

const execFileAsync = promisify(execFile);

function makeTempDir(t: TestContext): string {
  const dir = mkdtempSync(join(tmpdir(), 'workbench-export-io-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

function richWorkbook(): Workbook {
  return {
    version: '1.0',
    metadata: {
      title: 'Orbital Study',
      author: 'Test Author',
      description: 'Multi-format export test workbook',
      tags: ['physics', 'export'],
    },
    runtime: { engine: 'mathts', execution: 'reactive' },
    cells: [
      { id: 'intro', type: 'markdown', content: '# Study\nUnsafe <script>alert(1)</script> text.' },
      { id: 'eq1', type: 'equation', content: 'E = m * c^2' },
      { id: 'n', type: 'code', content: '10', output: 10 },
      { id: 'total', type: 'code', content: 'n * (n + 1) / 2', dependsOn: ['n'], output: 55 },
      { id: 'xs', type: 'data', content: '[1, 2, 3]', output: [1, 2, 3] },
      { id: 'ys', type: 'data', content: '[2, 4, 6]', output: [2, 4, 6] },
      {
        id: 'plot1',
        type: 'visualization',
        content:
          'type: line\ntitle: "Linear"\nx: { label: "x", data: xs }\ny: { label: "y", data: ys }',
        dependsOn: ['xs', 'ys'],
      },
      { id: 'check', type: 'test', content: 'total == 55', dependsOn: ['total'], output: true },
    ],
  };
}

function simpleWorkbook(): Workbook {
  return {
    version: '1.0',
    metadata: { title: 'Simple' },
    runtime: { engine: 'mathts', execution: 'reactive' },
    cells: [
      { id: 'a', type: 'code', content: '6', output: 6 },
      { id: 'b', type: 'code', content: 'a * 7', dependsOn: ['a'], output: 42 },
      { id: 'ok', type: 'test', content: 'b == 42', dependsOn: ['b'], output: true },
    ],
  };
}

async function runWorkbookCliExport(
  dir: string,
  workbook: Workbook,
  sourceFormat: 'mtsw' | 'mdz',
  format: string,
  extraArgs: string[] = []
): Promise<string> {
  const sourcePath = join(dir, `cli-source-${Math.random().toString(36).slice(2)}.${sourceFormat}`);
  const outPath = join(dir, `cli-out-${Math.random().toString(36).slice(2)}.${format}`);
  const yaml = serializeWorkbook(workbook);
  if (sourceFormat === 'mdz') {
    writeFileSync(sourcePath, packWorkbook(Buffer.from(yaml, 'utf8')));
  } else {
    writeFileSync(sourcePath, yaml, 'utf8');
  }
  const manifest = import.meta.resolve('@danielsimonjr/mathts-workbook/package.json');
  const cli = fileURLToPath(new URL('dist/cli.js', manifest));
  await execFileAsync(
    process.execPath,
    [cli, 'export', sourcePath, '--format', format, ...extraArgs, '-o', outPath],
    {
      env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' },
      windowsHide: true,
      timeout: 30_000,
    }
  );
  return readFileSync(outPath, 'utf8');
}

test('EXPORT_FORMATS registry defines all §10.4 formats with complete metadata', () => {
  const expected: ExportFormat[] = [
    'html',
    'tex',
    'tex-fragment',
    'pdf',
    'ipynb',
    'json',
    'lean',
    'dot',
    'mermaid',
  ];
  assert.deepEqual(Object.keys(EXPORT_FORMATS).sort(), [...expected].sort());
  for (const fmt of expected) {
    assert.equal(isExportFormat(fmt), true);
    const info = EXPORT_FORMATS[fmt];
    assert.ok(info.label.length > 0);
    assert.ok(info.extension.length > 0 && !info.extension.startsWith('.'));
    assert.ok(info.mimeType.includes('/'));
    assert.ok(info.filterName.length > 0);
    assert.equal(typeof info.supportsStatic, 'boolean');
    assert.equal(typeof info.requiresRun, 'boolean');
    assert.ok(info.description.length > 0);
  }
  assert.equal(isExportFormat('unknown'), false);
  assert.equal(isExportFormat('__proto__'), false);
});

test('fast in-process dot and mermaid exports work in memory and to disk', async (t) => {
  const dir = makeTempDir(t);
  const wb = simpleWorkbook();

  const dotMem = exportWorkbookInMemory(wb, 'dot');
  assert.match(dotMem, /^digraph deps \{/);
  assert.match(dotMem, /a -> b;/);
  assert.match(dotMem, /b -> ok;/);

  const mmdMem = exportWorkbookInMemory(wb, 'mermaid');
  assert.match(mmdMem, /^graph TD/);
  assert.match(mmdMem, /a --> b/);
  assert.match(mmdMem, /b --> ok/);

  const dotPath = join(dir, 'graph.dot');
  const mmdPath = join(dir, 'graph.mmd');
  const dotRes = await exportWorkbookToFormat({ workbook: wb, format: 'dot', outputPath: dotPath });
  const mmdRes = await exportWorkbookToFormat({
    workbook: wb,
    format: 'mermaid',
    outputPath: mmdPath,
  });

  assert.equal(dotRes.mode, 'in-process');
  assert.equal(mmdRes.mode, 'in-process');
  assert.equal(readFileSync(dotPath, 'utf8'), dotMem);
  assert.equal(readFileSync(mmdPath, 'utf8'), mmdMem);
});

test('in-process tex and tex-fragment match mtsw CLI byte-for-byte for both MTSW and MDZ', async (t) => {
  const dir = makeTempDir(t);
  const wb = richWorkbook();

  for (const sourceFormat of ['mtsw', 'mdz'] as const) {
    // Standalone TeX parity
    const cliTex = await runWorkbookCliExport(dir, wb, sourceFormat, 'tex', ['--no-run']);
    const inMemTex = exportWorkbookInMemory(wb, 'tex', { sourceFormat });
    assert.equal(inMemTex, cliTex, `tex parity mismatch for ${sourceFormat}`);

    const texFile = join(dir, `out-${sourceFormat}.tex`);
    const texRes = await exportWorkbookToFormat({
      workbook: wb,
      format: 'tex',
      outputPath: texFile,
      sourceFormat,
    });
    assert.equal(texRes.mode, 'in-process');
    assert.equal(readFileSync(texFile, 'utf8'), cliTex);

    // Fragment TeX parity
    const cliFrag = await runWorkbookCliExport(dir, wb, sourceFormat, 'tex', [
      '--fragment',
      '--no-run',
    ]);
    const inMemFrag = exportWorkbookInMemory(wb, 'tex-fragment', { sourceFormat });
    assert.equal(inMemFrag, cliFrag, `tex-fragment parity mismatch for ${sourceFormat}`);
    assert.doesNotMatch(inMemFrag, /\\documentclass/);

    const fragFile = join(dir, `frag-${sourceFormat}.tex`);
    const fragRes = await exportWorkbookToFormat({
      workbook: wb,
      format: 'tex-fragment',
      outputPath: fragFile,
      sourceFormat,
    });
    assert.equal(fragRes.mode, 'in-process');
    assert.equal(readFileSync(fragFile, 'utf8'), cliFrag);

    if (sourceFormat === 'mdz') {
      assert.match(inMemTex, /Static MDZ preview/);
      assert.match(inMemTex, /\[NOT RUN\]/);
      assert.doesNotMatch(inMemTex, /\[PASS\]/);
    } else {
      assert.doesNotMatch(inMemTex, /Static MDZ preview/);
      assert.match(inMemTex, /\[PASS\]/);
    }
  }
});

test('in-process TeX handles unresolved chart references identically to mtsw CLI', async (t) => {
  const dir = makeTempDir(t);
  const wb = richWorkbook();
  // Strip cached outputs from data cells so chart data does not resolve statically.
  wb.cells = wb.cells.map((c) =>
    c.id === 'xs' || c.id === 'ys' ? { ...c, output: undefined } : c
  );

  for (const sourceFormat of ['mtsw', 'mdz'] as const) {
    const cliTex = await runWorkbookCliExport(dir, wb, sourceFormat, 'tex', ['--no-run']);
    const inMemTex = exportWorkbookInMemory(wb, 'tex', { sourceFormat });
    assert.equal(inMemTex, cliTex, `unresolved chart parity mismatch for ${sourceFormat}`);
  }
});

test('HTML and ipynb exports produce valid static outputs and honor MDZ invariants', async (t) => {
  const dir = makeTempDir(t);
  const wb = richWorkbook();
  // Ensure unevaluated code is NOT executed in default static mode.
  wb.cells.find((c) => c.id === 'n')!.content = 'unknownFunc()';

  const htmlPath = join(dir, 'report.html');
  const htmlRes = await exportWorkbookToFormat({
    workbook: wb,
    format: 'html',
    outputPath: htmlPath,
  });
  assert.equal(htmlRes.mode, 'in-process');
  assert.ok(htmlRes.bytes > 0);
  const html = readFileSync(htmlPath, 'utf8');
  assert.match(html, /<!doctype html>/i);
  assert.match(html, /Orbital Study/);
  assert.doesNotMatch(html, /<script>alert/);
  assert.match(html, /cell-test pass/);

  const mdzHtmlPath = join(dir, 'report-mdz.html');
  const mdzHtmlRes = await exportWorkbookToFormat({
    workbook: wb,
    format: 'html',
    outputPath: mdzHtmlPath,
    sourceFormat: 'mdz',
  });
  assert.equal(mdzHtmlRes.mode, 'in-process');
  const mdzHtml = readFileSync(mdzHtmlPath, 'utf8');
  assert.match(mdzHtml, /Stored values may be stale/);
  assert.match(mdzHtml, /cell-test nrun/);
  assert.doesNotMatch(mdzHtml, /cell-test pass/);

  const ipynbPath = join(dir, 'notebook.ipynb');
  const ipynbRes = await exportWorkbookToFormat({
    workbook: wb,
    format: 'ipynb',
    outputPath: ipynbPath,
  });
  assert.equal(ipynbRes.mode, 'in-process');
  const nb = JSON.parse(readFileSync(ipynbPath, 'utf8')) as {
    nbformat: number;
    cells: Array<{ cell_type: string; outputs?: unknown[] }>;
  };
  assert.equal(nb.nbformat, 4);
  assert.ok(nb.cells.length === wb.cells.length);
  assert.equal(nb.cells[0].cell_type, 'markdown');

  const mdzIpynbPath = join(dir, 'notebook-mdz.ipynb');
  await exportWorkbookToFormat({
    workbook: wb,
    format: 'ipynb',
    outputPath: mdzIpynbPath,
    sourceFormat: 'mdz',
  });
  const mdzNb = JSON.parse(readFileSync(mdzIpynbPath, 'utf8')) as {
    cells: Array<{ cell_type: string; source: string[]; outputs?: unknown[] }>;
  };
  assert.match(mdzNb.cells[0].source.join(''), /Static MDZ preview/);
  // Test cell in static MDZ ipynb must have no execute_result attesting pass.
  const testCell = mdzNb.cells.at(-1)!;
  assert.deepEqual(testCell.outputs, []);
});

test('JSON export runs fast in-process statically, runs live with runBeforeExport, and enforces MDZ trust', async (t) => {
  const dir = makeTempDir(t);
  const wb = simpleWorkbook();
  // Modify stored output so we can distinguish static cached vs live executed values.
  wb.cells[1].output = 999;

  // Static MTSW JSON (fast in-process)
  const staticPath = join(dir, 'static.json');
  const staticRes = await exportWorkbookToFormat({
    workbook: wb,
    format: 'json',
    outputPath: staticPath,
  });
  assert.equal(staticRes.mode, 'in-process');
  const staticReport = JSON.parse(readFileSync(staticPath, 'utf8')) as {
    ok: boolean;
    cells: Array<{ id: string; status: string; output?: string }>;
  };
  assert.equal(staticReport.ok, true);
  assert.equal(staticReport.cells.find((c) => c.id === 'b')?.output, '999');
  assert.equal(staticReport.cells.find((c) => c.id === 'ok')?.status, 'pass');

  // Static MDZ JSON (fast in-process; neutral test state + warning)
  const staticMdzJson = exportWorkbookInMemory(wb, 'json', { sourceFormat: 'mdz' });
  const staticMdzReport = JSON.parse(staticMdzJson) as {
    ok: boolean;
    staticArchive?: boolean;
    warning?: string;
    cells: Array<{ id: string; status: string; output?: string }>;
  };
  assert.equal(staticMdzReport.ok, false);
  assert.equal(staticMdzReport.staticArchive, true);
  assert.match(staticMdzReport.warning ?? '', /Static MDZ preview/);
  const mdzTest = staticMdzReport.cells.find((c) => c.id === 'ok')!;
  assert.equal(mdzTest.status, 'not-run');
  assert.equal(mdzTest.output, undefined);

  // Live MTSW JSON via CLI subprocess
  const livePath = join(dir, 'live.json');
  const liveRes = await exportWorkbookToFormat({
    workbook: wb,
    format: 'json',
    outputPath: livePath,
    runBeforeExport: true,
  });
  assert.equal(liveRes.mode, 'subprocess');
  const liveReport = JSON.parse(readFileSync(livePath, 'utf8')) as {
    ok: boolean;
    cells: Array<{ id: string; status: string; output?: string }>;
  };
  assert.equal(liveReport.ok, true);
  assert.equal(liveReport.cells.find((c) => c.id === 'b')?.output, '42');
  assert.equal(liveReport.cells.find((c) => c.id === 'ok')?.status, 'pass');

  // MDZ with runBeforeExport: true WITHOUT trustMdz MUST be rejected
  for (const fmt of ['html', 'tex', 'json', 'ipynb', 'pdf'] as const) {
    await assert.rejects(
      exportWorkbookToFormat({
        workbook: wb,
        format: fmt,
        outputPath: join(dir, `blocked.${EXPORT_FORMATS[fmt].extension}`),
        sourceFormat: 'mdz',
        runBeforeExport: true,
      }),
      /trustMdz/
    );
  }

  // MDZ with BOTH runBeforeExport: true AND trustMdz: true succeeds and computes live value
  const trustedPath = join(dir, 'trusted-mdz.json');
  const trustedRes = await exportWorkbookToFormat({
    workbook: wb,
    format: 'json',
    outputPath: trustedPath,
    sourceFormat: 'mdz',
    runBeforeExport: true,
    trustMdz: true,
  });
  assert.equal(trustedRes.mode, 'subprocess');
  const trustedReport = JSON.parse(readFileSync(trustedPath, 'utf8')) as {
    ok: boolean;
    cells: Array<{ id: string; output?: string }>;
  };
  assert.equal(trustedReport.ok, true);
  assert.equal(trustedReport.cells.find((c) => c.id === 'b')?.output, '42');
});

test('Lean export succeeds if optional peer is installed or fails gracefully with sanitized error', async (t) => {
  const dir = makeTempDir(t);
  const leanWb: Workbook = {
    version: '1.0',
    metadata: { title: 'Identity' },
    runtime: { engine: 'mathts', execution: 'reactive' },
    cells: [{ id: 'comm', type: 'equation', content: 'x + y = y + x' }],
  };
  const leanPath = join(dir, 'identity.lean');
  try {
    const res = await exportWorkbookToFormat({
      workbook: leanWb,
      format: 'lean',
      outputPath: leanPath,
    });
    assert.equal(res.mode, 'subprocess');
    assert.ok(res.bytes > 0);
    const content = readFileSync(leanPath, 'utf8');
    assert.ok(content.trim().length > 0);
  } catch (error) {
    assert.ok(error instanceof Error);
    assert.match(error.message, /mathts-lean|Lean/i);
    assert.ok(!error.message.includes(dir), 'temp dir must not leak in Lean error');
    assert.ok(!error.message.includes('mathts-export-'), 'staging dir must not leak in Lean error');
  }
});

test('PDF export invokes LaTeX pipeline cleanly or fails gracefully with sanitized error', async (t) => {
  const dir = makeTempDir(t);
  const wb = simpleWorkbook();
  const pdfPath = join(dir, 'report.pdf');
  try {
    const res = await exportWorkbookToFormat({
      workbook: wb,
      format: 'pdf',
      outputPath: pdfPath,
      timeoutMs: 15_000,
    });
    assert.equal(res.mode, 'subprocess');
    const bytes = readFileSync(pdfPath);
    assert.equal(bytes.subarray(0, 5).toString('ascii'), '%PDF-');
  } catch (error) {
    assert.ok(error instanceof Error);
    assert.match(error.message, /PDF|LaTeX|pdflatex|tectonic|xelatex|lualatex|timed out/i);
    assert.ok(!error.message.includes(dir), 'temp dir must not leak in PDF error');
    assert.ok(!error.message.includes('mathts-export-'), 'staging dir must not leak in PDF error');
  }
});

test('importStructuredWorkbook handles JSON, structured YAML, and standard .mtsw YAML', () => {
  // 1. Structured JSON (mtsw import shape)
  const jsonDoc = JSON.stringify({
    version: '1.0',
    metadata: { title: 'JSON Import', author: 'Alice' },
    runtime: { engine: 'mathts', execution: 'sequential', timeout: 5000 },
    cells: [
      { id: 'x', type: 'code', content: '2 + 3' },
      { id: 'y', type: 'code', content: 'x * 4', dependsOn: ['x'] },
      { id: 'note', type: 'markdown', content: '# Notes' },
      { id: 'eq', type: 'equation', content: 'y = 4 * x' },
      { id: 'verify', type: 'test', content: 'y == 20', dependsOn: ['y'] },
    ],
  });
  const fromJson = importStructuredWorkbook(jsonDoc);
  assert.equal(fromJson.metadata.title, 'JSON Import');
  assert.equal(fromJson.runtime.execution, 'sequential');
  assert.equal(fromJson.runtime.timeout, 5000);
  assert.deepEqual(
    fromJson.cells.map((c) => c.id),
    ['x', 'y', 'note', 'eq', 'verify']
  );
  assert.deepEqual(fromJson.cells[1].dependsOn, ['x']);

  // 2. Structured YAML (mtsw import shape with multiline content & depends_on alias)
  const yamlDoc = [
    '---',
    'version: "1.0"',
    'metadata:',
    '  title: YAML Structured',
    'cells:',
    '  - id: base',
    '    type: code',
    '    content: |',
    '      10 + 5',
    '  - id: doubled',
    '    type: code',
    '    content: base * 2',
    '    depends_on:',
    '      - base',
  ].join('\n');
  const fromStructuredYaml = importStructuredWorkbook(yamlDoc);
  assert.equal(fromStructuredYaml.metadata.title, 'YAML Structured');
  assert.equal(fromStructuredYaml.cells.length, 2);
  assert.equal(fromStructuredYaml.cells[0].content.trim(), '10 + 5');
  assert.deepEqual(fromStructuredYaml.cells[1].dependsOn, ['base']);

  // 3. Standard .mtsw YAML round-trip
  const canonical = serializeWorkbook(simpleWorkbook());
  const fromMtsw = importStructuredWorkbook(canonical);
  assert.deepEqual(fromMtsw, simpleWorkbook());
});

test('structured imports reject truncation and duplicate keys before normalization', () => {
  for (const source of [
    'cells: [\n',
    'cells: []\n---\ncells: []\n',
    '{"cells":[{"id":"base","type":"code","content":"1"}],"cells":[]}',
    '{"cells":[{"id":"base","type":"code","content":"1","content":"2"}]}',
  ]) {
    assert.throws(() => importStructuredWorkbook(source), /^Error: Parse error: [^\n]+$/);
  }
});

test('importStructuredWorkbook rejects cycles, prototype pollution, bad ids, reserved types, and oversized input', () => {
  // Oversized (> 4 MiB)
  assert.throws(
    () => importStructuredWorkbook('{"cells":[]}' + ' '.repeat(4 * 1024 * 1024 + 1)),
    /4 MiB/
  );

  // Empty
  assert.throws(() => importStructuredWorkbook('   '), /Empty/);

  // Prototype pollution in JSON (__proto__, constructor, prototype)
  assert.throws(
    () => importStructuredWorkbook('{"cells":[],"metadata":{"__proto__":{"polluted":true}}}'),
    /prototype pollution/
  );
  assert.throws(
    () =>
      importStructuredWorkbook(
        '{"cells":[],"metadata":{"constructor":{"prototype":{"polluted":true}}}}'
      ),
    /prototype pollution/
  );

  // Prototype pollution in structured YAML
  assert.throws(
    () =>
      importStructuredWorkbook(
        'metadata:\n  __proto__:\n    polluted: true\ncells:\n  - id: a\n    type: code\n    content: "1"\n'
      ),
    /prototype pollution/
  );

  // Dependency cycle in JSON
  assert.throws(
    () =>
      importStructuredWorkbook(
        JSON.stringify({
          cells: [
            { id: 'a', type: 'code', content: 'b + 1', dependsOn: ['b'] },
            { id: 'b', type: 'code', content: 'a + 1', dependsOn: ['a'] },
          ],
        })
      ),
    /cycle/i
  );

  // Dependency cycle in standard .mtsw YAML
  assert.throws(
    () =>
      importStructuredWorkbook(
        'version: "1.0"\ncells:\n  - id: a\n    code: b + 1\n    depends_on: [b]\n  - id: b\n    code: a + 1\n    depends_on: [a]\n'
      ),
    /cycle/i
  );

  // Invalid identifier
  assert.throws(
    () =>
      importStructuredWorkbook(
        JSON.stringify({ cells: [{ id: '123bad', type: 'code', content: '1' }] })
      ),
    /identifier/i
  );

  // Duplicate id
  assert.throws(
    () =>
      importStructuredWorkbook(
        JSON.stringify({
          cells: [
            { id: 'dup', type: 'code', content: '1' },
            { id: 'dup', type: 'code', content: '2' },
          ],
        })
      ),
    /Duplicate/i
  );

  // Reserved type
  assert.throws(
    () =>
      importStructuredWorkbook(
        JSON.stringify({ cells: [{ id: 't1', type: 'tensor', content: 'R' }] })
      ),
    /reserved/i
  );

  // Unknown type
  assert.throws(
    () =>
      importStructuredWorkbook(
        JSON.stringify({ cells: [{ id: 'x1', type: 'bogus', content: '1' }] })
      ),
    /unsupported cell type/i
  );

  // Missing dependency reference
  assert.throws(
    () =>
      importStructuredWorkbook(
        JSON.stringify({
          cells: [{ id: 'a', type: 'code', content: 'missing + 1', dependsOn: ['missing'] }],
        })
      ),
    /unknown cell/i
  );

  // Unsupported version
  assert.throws(
    () => importStructuredWorkbook(JSON.stringify({ version: '3.0', cells: [] })),
    /Unsupported workbook version/
  );
});

test('AbortSignal cancellation, path guards, writeSnapshot hook, and error sanitization work properly', async (t) => {
  const dir = makeTempDir(t);
  const wb = simpleWorkbook();

  // Pre-aborted signal fails immediately for both in-process and subprocess formats
  const aborted = new AbortController();
  aborted.abort();
  await assert.rejects(
    exportWorkbookToFormat({
      workbook: wb,
      format: 'dot',
      outputPath: join(dir, 'cancelled.dot'),
      signal: aborted.signal,
    }),
    /Export cancelled/
  );
  await assert.rejects(
    exportWorkbookToFormat({
      workbook: wb,
      format: 'html',
      outputPath: join(dir, 'cancelled.html'),
      signal: aborted.signal,
    }),
    /Export cancelled/
  );

  // Mid-flight cancellation on subprocess export
  const controller = new AbortController();
  const pending = exportWorkbookToFormat({
    workbook: wb,
    format: 'html',
    outputPath: join(dir, 'inflight.html'),
    runBeforeExport: true,
    signal: controller.signal,
  });
  controller.abort();
  await assert.rejects(pending, /Export cancelled/);

  // Wrong extension rejected
  await assert.rejects(
    exportWorkbookToFormat({
      workbook: wb,
      format: 'tex',
      outputPath: join(dir, 'wrong.html'),
    }),
    /Expected a \.tex file/
  );

  // Directory target rejected
  const dirTarget = join(dir, 'subdir.html');
  mkdirSync(dirTarget);
  await assert.rejects(
    exportWorkbookToFormat({
      workbook: wb,
      format: 'html',
      outputPath: dirTarget,
    }),
    /regular file/
  );

  // Refuses to overwrite a ZIP archive with text export
  const disguisedZip = join(dir, 'archive.tex');
  writeFileSync(disguisedZip, packWorkbook(Buffer.from(serializeWorkbook(wb), 'utf8')));
  await assert.rejects(
    exportWorkbookToFormat({
      workbook: wb,
      format: 'tex',
      outputPath: disguisedZip,
    }),
    /ZIP archive/
  );

  // Custom writeSnapshot hook receives validated workbook and temp snapshot path on subprocess runs
  let snapshotCalledWith = '';
  const htmlPath = join(dir, 'hook.html');
  await exportWorkbookToFormat({
    workbook: wb,
    format: 'html',
    outputPath: htmlPath,
    runBeforeExport: true,
    async writeSnapshot(path, snapshot) {
      snapshotCalledWith = path;
      writeFileSync(path, serializeWorkbook(snapshot), 'utf8');
    },
  });
  assert.ok(snapshotCalledWith.endsWith('snapshot.mtsw'));
  assert.match(readFileSync(htmlPath, 'utf8'), /Simple/);

  // Error sanitization strips temp/OS paths when writeSnapshot fails with an OS path
  await assert.rejects(
    exportWorkbookToFormat({
      workbook: wb,
      format: 'html',
      outputPath: join(dir, 'fail.html'),
      runBeforeExport: true,
      async writeSnapshot(path) {
        throw new Error(`Simulated failure at ${path} and ${dir}`);
      },
    }),
    (err: unknown) => {
      assert.ok(err instanceof Error);
      assert.ok(!err.message.includes(dir), `leaked dir: ${err.message}`);
      assert.ok(!err.message.includes('mathts-export-'), `leaked tmp: ${err.message}`);
      return true;
    }
  );
});

test('latency benchmark: in-process dot/mermaid/tex/json dramatically outperform CLI subprocess', async (t) => {
  const dir = makeTempDir(t);
  const wb = richWorkbook();

  // Warm-up one call each
  await exportWorkbookToFormat({
    workbook: wb,
    format: 'tex',
    outputPath: join(dir, 'warm.tex'),
  });
  await exportWorkbookToFormat({
    workbook: wb,
    format: 'html',
    outputPath: join(dir, 'warm.html'),
  });

  const dotRes = await exportWorkbookToFormat({
    workbook: wb,
    format: 'dot',
    outputPath: join(dir, 'bench.dot'),
  });
  const mmdRes = await exportWorkbookToFormat({
    workbook: wb,
    format: 'mermaid',
    outputPath: join(dir, 'bench.mmd'),
  });
  const texRes = await exportWorkbookToFormat({
    workbook: wb,
    format: 'tex',
    outputPath: join(dir, 'bench.tex'),
  });
  const jsonRes = await exportWorkbookToFormat({
    workbook: wb,
    format: 'json',
    outputPath: join(dir, 'bench.json'),
  });

  const cliStart = performance.now();
  await runWorkbookCliExport(dir, wb, 'mtsw', 'tex', ['--no-run']);
  const cliTexMs = performance.now() - cliStart;

  assert.equal(dotRes.mode, 'in-process');
  assert.equal(mmdRes.mode, 'in-process');
  assert.equal(texRes.mode, 'in-process');
  assert.equal(jsonRes.mode, 'in-process');

  // In-process TeX must be substantially faster than spawning the CLI subprocess.
  assert.ok(
    texRes.durationMs < cliTexMs,
    `Expected in-process TeX (${texRes.durationMs.toFixed(2)} ms) < CLI TeX (${cliTexMs.toFixed(2)} ms)`
  );

  // Report measured timings to test output for visibility.
  t.diagnostic(
    `Timings (ms): dot=${dotRes.durationMs.toFixed(2)}, mermaid=${mmdRes.durationMs.toFixed(2)}, ` +
      `tex(in-process)=${texRes.durationMs.toFixed(2)}, json(in-process)=${jsonRes.durationMs.toFixed(2)}, ` +
      `tex(CLI subprocess)=${cliTexMs.toFixed(2)} (${(cliTexMs / Math.max(texRes.durationMs, 0.01)).toFixed(1)}x speedup)`
  );
});

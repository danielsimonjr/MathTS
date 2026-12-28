import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { dispatch } from '../../src/cli.js';
import { readDocument } from '../../src/execution/document-file.js';
import { WorkbookExecutor } from '../../src/execution/executor.js';
import { extractWorkbook, packWorkbook } from '../../src/document/mdz.js';
import { parseWorkbook } from '../../src/document/parser.js';

const source = Buffer.from(
  '\uFEFF# Preserved\r\nversion: "1.0"\r\nmetadata: {title: Study, lab: optics}\r\ncells:\r\n' +
    '  - {id: n, code: "2", output: 99}\r\n' +
    '  - {id: result, code: "n + 1", depends_on: [n], output: 100}\r\n' +
    '  - {id: check, test: "result == 3", depends_on: [result], output: true}\r\n'
);
let dir: string;
let archive: string;
let yaml: string;
const cells = () => parseWorkbook(readDocument(archive).content).workbook!.cells;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'mdz-authoring-'));
  archive = join(dir, 'study.mdz');
  yaml = join(dir, 'study.mtsw');
  writeFileSync(archive, packWorkbook(source));
  writeFileSync(yaml, source);
});
afterEach(() => {
  vi.restoreAllMocks();
  rmSync(dir, { recursive: true, force: true });
});

describe('MDZ command-line authoring', () => {
  it('exposes formats, preview and consent in help and capabilities', async () => {
    const help = (await dispatch(['--help'])).stdout;
    for (const flag of ['--trust', '--preview', '--redact']) expect(help).toContain(flag);
    const { data } = JSON.parse((await dispatch(['capabilities', '--json'])).stdout);
    expect(data.formats).toEqual({
      supported: ['mtsw', 'mdz'],
      default: 'mtsw',
      requiresTrust: ['mdz'],
    });
    expect(data.features).toMatchObject({ mdzRead: true, mdzWrite: true, mdzTransfer: true });
  });

  it('creates native archives only on opt-in and rejects conflicts without overwrites', async () => {
    for (const template of ['basic', 'empty', 'chart']) {
      const path = join(dir, template + '.mdz');
      const result = await dispatch(['new', '-o', path, '-t', template, '--json']);
      expect(result.exitCode).toBe(0);
      expect(JSON.parse(result.stdout).data).toEqual({ path, format: 'mdz' });
      expect(readDocument(path).format).toBe('mdz');
      if (template === 'basic') expect(readDocument(path).content).toContain('basic.mdz --trust');
      expect((await dispatch(['validate', path])).exitCode).toBe(0);
    }
    const path = join(dir, 'opt-in');
    expect((await dispatch(['new', '--format', 'mdz', '-o', path])).exitCode).toBe(0);
    expect(readDocument(path + '.mdz').format).toBe('mdz');
    const before = readFileSync(archive);
    for (const args of [
      ['new', '-o', archive],
      ['new', '--format', 'mtsw', '-o', archive, '--force'],
      ['new', '--format', 'mdz', '--format', 'mtsw', '-o', archive, '--force'],
      ['new', '--format', 'zip', '-o', path],
      ['new', '../bad.mdz'],
    ])
      expect((await dispatch(args)).exitCode).toBe(1);
    expect(readFileSync(archive)).toEqual(before);
    expect(existsSync(path + '.mtsw')).toBe(false);
  });

  it('inspects and renders without execution, including no attestation of cached tests', async () => {
    const run = vi.spyOn(WorkbookExecutor.prototype, 'runReport');
    const before = readFileSync(archive);
    const details = JSON.parse((await dispatch(['describe', archive, '--json'])).stdout).data;
    expect(details.format).toBe('mdz');
    expect(details.documentId).toBeTruthy();
    expect(details.sha256).toBe(createHash('sha256').update(before).digest('hex'));
    expect(details.sourceSha256).toBe(createHash('sha256').update(source).digest('hex'));
    const preview = await dispatch(['describe', archive, '--preview']);
    expect(preview.stdout).toContain('n + 1');
    expect(preview.stdout).not.toContain('output: 99');
    expect(
      JSON.parse((await dispatch(['describe', archive, '--preview', '--json'])).stdout).data.preview
    ).toBe(preview.stdout);
    expect((await dispatch(['describe', yaml, '--preview'])).exitCode).toBe(1);
    for (const verb of ['validate', 'graph', 'meta']) {
      const args = verb === 'meta' ? ['meta', 'get'] : [verb];
      expect((await dispatch([...args, archive])).stdout).toBe(
        (await dispatch([...args, yaml])).stdout.replace(yaml, archive)
      );
    }
    for (const format of ['html', 'tex', 'ipynb']) {
      const rendered = await dispatch(['export', archive, '--format', format]);
      expect(rendered.exitCode).toBe(0);
      expect(rendered.stdout).toContain('Stored values may be stale');
      expect(rendered.stdout).not.toMatch(/cell-test pass|\[PASS\]/);
    }
    for (const args of [
      ['run', archive, '--write'],
      ['run', archive, '--cell', '--trust'],
      ['run', archive, '--trust', '--timeout'],
      ['run', archive, '--trust', '--cell'],
      ['run', archive, '--trust', '--expect-hash=wrong'],
      ['run', archive, '--trust', '--cell', 'n', '--cell', 'result'],
      ['prove', archive],
      ['export', archive, '--run'],
      ['export', archive, '--format', 'json'],
      ['export', archive, '--run', '--trust', '--no-run'],
      ['export', archive, '--run', '-o', '--trust'],
    ])
      expect((await dispatch(args)).exitCode).toBe(1);
    expect(run).not.toHaveBeenCalled();
    expect(readFileSync(archive)).toEqual(before);
  });

  it('never substitutes a cached chart series for a failed calculation during a fresh export', async () => {
    writeFileSync(
      archive,
      packWorkbook(
        Buffer.from(
          [
            'cells:',
            '  - {id: xs, code: identifierMissing, output: [1, 2, 3]}',
            '  - {id: ys, data: [1, 4, 9], output: [1, 4, 9]}',
            '  - id: chart',
            '    visualization: {type: line, x: {data: xs}, y: {data: ys}}',
            '    depends_on: [xs, ys]',
          ].join('\n')
        )
      )
    );
    const preview = await dispatch(['export', archive]);
    expect(preview.exitCode).toBe(0);
    expect(preview.stdout).toContain('Stored values may be stale');
    expect(preview.stdout).toContain('<svg');
    const fresh = await dispatch(['export', archive, '--run', '--trust']);
    expect(fresh.exitCode).toBe(0);
    expect(fresh.stdout).toContain('chart data did not resolve: xs');
    expect(fresh.stdout).not.toContain('<svg');
  });

  it('uses the complete archive hash and invalidates stale downstream outputs on partial runs', async () => {
    const { sha256, sourceSha256, documentId } = readDocument(archive);
    const args = ['run', '--trust', archive, '--write', '--json'];
    const denied = await dispatch([...args, '--expect-hash', sourceSha256]);
    expect(JSON.parse(denied.stdout).problems[0]).toMatch(/mismatch/);
    expect(readDocument(archive).sha256).toBe(sha256);
    const result = await dispatch([
      'run',
      '--expect-hash',
      sha256,
      archive,
      '--trust',
      '-c',
      'result',
      '--write',
      '--json',
    ]);
    expect(result.exitCode).toBe(0);
    expect(cells().map((cell) => cell.output)).toEqual([2, 3, undefined]);
    expect(readDocument(archive).documentId).toBe(documentId);
    expect((await dispatch(args)).exitCode).toBe(0);
    expect(cells().map((cell) => cell.output)).toEqual([2, 3, true]);
    const current = readFileSync(archive);
    expect((await dispatch([...args, '-c', 'result'])).exitCode).toBe(0);
    expect(readFileSync(archive)).toEqual(current);
    expect((await dispatch(['strip', archive, '-w'])).exitCode).toBe(0);
    expect(cells().every((cell) => cell.output === undefined)).toBe(true);
  });

  it('executes only with consent and produces the same reviewed run reports as YAML', async () => {
    const run = await dispatch(['run', archive, '--trust', '--json']);
    const legacy = await dispatch(['run', yaml, '--json']);
    expect(run.stdout).toBe(legacy.stdout);
    const json = await dispatch(['export', archive, '--format', 'json', '--run', '--trust']);
    expect(json.stdout).toBe((await dispatch(['export', yaml, '--format', 'json'])).stdout);
    expect((await dispatch(['run', archive])).stderr).toContain('--trust');
  });

  it('edits metadata and cells, preserving source annotations, preview and document identity', async () => {
    const initial = readDocument(archive);
    const edit = ['cell', 'edit', archive, 'n', '--content', '5'];
    expect((await dispatch([...edit, '--dry-run'])).exitCode).toBe(0);
    expect(readDocument(archive).sha256).toBe(initial.sha256);
    expect((await dispatch(edit)).exitCode).toBe(0);
    expect(cells().every((cell) => cell.output === undefined)).toBe(true);
    const code = join(dir, 'snippet.txt');
    writeFileSync(code, 'sqrt(16)');
    for (const args of [
      ['meta', 'set', archive, '--title', 'Updated'],
      ['cell', 'add', archive, '--id', 'extra', '--type', 'code', '--content-file', code],
      ['cell', 'move', archive, 'extra', '--before', 'n'],
      ['cell', 'rename', archive, 'extra', 'squareRoot'],
    ])
      expect((await dispatch(args)).exitCode).toBe(0);
    const updated = readDocument(archive);
    expect(updated.documentId).toBe(initial.documentId);
    expect(updated.preview).toContain('squareRoot');
    expect(updated.content).toContain('# Preserved');
    expect(updated.content).toContain('lab: optics');
    expect(updated.content).toContain('Updated');
    expect(cells()[0]).toMatchObject({ id: 'squareRoot', content: 'sqrt(16)' });
    expect(
      (await dispatch(['cell', 'edit', archive, 'n', '--content-file', archive])).exitCode
    ).toBe(1);
    expect((await dispatch(['cell', 'rm', archive, 'squareRoot'])).exitCode).toBe(0);
    expect(cells().map((cell) => cell.id)).toEqual(['n', 'result', 'check']);
  });

  it('supports structured input and exact source recovery to a new path', async () => {
    const recovered = join(dir, 'recovered.mtsw');
    expect((await dispatch(['import', archive, '-o', recovered])).exitCode).toBe(0);
    expect(readFileSync(recovered)).toEqual(source);
    const json = join(dir, 'cells.json');
    writeFileSync(json, JSON.stringify({ cells: [{ type: 'code', id: 'x', content: '2+3' }] }));
    const created = join(dir, 'imported.mdz');
    expect((await dispatch(['import', json, '-o', created])).exitCode).toBe(0);
    expect(extractWorkbook(readFileSync(created)).toString()).toContain('2+3');
    expect((await dispatch(['import', json, '-o', archive])).exitCode).toBe(1);
    expect(extractWorkbook(readFileSync(archive))).toEqual(source);
  });

  it('protects disguised archive inputs and destinations before execution', async () => {
    const run = vi.spyOn(WorkbookExecutor.prototype, 'runReport');
    const wrong = join(dir, 'pretend.mtsw');
    const bytes = readFileSync(archive);
    writeFileSync(wrong, bytes);
    for (const args of [
      ['run', wrong, '--trust', '--write'],
      ['export', yaml, '-o', wrong],
      ['export', yaml, '--format', 'pdf', '-o', wrong],
      ['new', '--force', '-o', wrong],
      ['import', yaml, '-o', wrong],
    ])
      expect((await dispatch(args)).exitCode).toBe(1);
    expect(readFileSync(wrong)).toEqual(bytes);
    writeFileSync(archive, source);
    expect((await dispatch(['run', archive, '--trust', '--write'])).exitCode).toBe(1);
    expect(readFileSync(archive)).toEqual(source);
    expect(run).not.toHaveBeenCalled();
  });
});

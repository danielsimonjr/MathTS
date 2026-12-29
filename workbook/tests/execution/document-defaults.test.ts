import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  capabilitiesInfo,
  createDocument,
  handleRequest,
  parseWorkbook,
  readDocument,
  saveDocument,
  Session,
} from '../../src/index.js';
import { dispatch } from '../../src/cli.js';

const setting = 'MATHTS_WORKBOOK_DEFAULT_FORMAT';
const yaml = '# keep me\r\nversion: "1.0"\r\ncells: [{id: n, code: "2+3"}]\r\n';
const model = () => parseWorkbook(yaml).workbook!;
let previous: string | undefined;
let dir: string;
const path = (name: string) => join(dir, name);

beforeEach(() => {
  previous = process.env[setting];
  delete process.env[setting];
  dir = mkdtempSync(join(tmpdir(), 'mtsw-defaults-'));
});

afterEach(() => {
  if (previous === undefined) delete process.env[setting];
  else process.env[setting] = previous;
  rmSync(dir, { recursive: true, force: true });
});

describe('workbook creation defaults', () => {
  it('reports the built-in default without a Node process or environment', () => {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'process')!;
    const defaults = [];
    try {
      for (const value of [undefined, {}]) {
        Object.defineProperty(globalThis, 'process', { value, configurable: true });
        defaults.push(capabilitiesInfo().formats.default);
      }
    } finally {
      Object.defineProperty(globalThis, 'process', descriptor);
    }
    expect(defaults).toEqual(['mdz', 'mdz']);
  });

  it('advertises the live v1 choice across the API, CLI and persistent RPC', async () => {
    const session = new Session();
    for (const format of ['mdz', 'mtsw', 'mdz']) {
      expect(capabilitiesInfo().formats.default).toBe(format);
      const cli = await dispatch(['capabilities', '--json']);
      expect(JSON.parse(cli.stdout).data.formats.default).toBe(format);
      const rpc = await handleRequest(session, { method: 'capabilities' });
      expect(rpc.response.result).toMatchObject({ formats: { default: format } });
      process.env[setting] = format === 'mdz' ? 'mtsw' : 'mdz';
    }
  });

  it('keeps the original source, reports the effective path and never overwrites an inferred sibling', () => {
    const input = path('draft');
    const created = createDocument(input, yaml);
    expect(created.path).toBe(input + '.mdz');
    expect(created.format).toBe('mdz');
    expect(created.source).toEqual(Buffer.from(yaml));
    expect(existsSync(input)).toBe(false);
    const other = saveDocument(path('other'), model());
    expect(other.path).toBe(path('other.mdz'));
    expect(other.format).toBe('mdz');
    expect(() => createDocument(input, 'cells: []', true)).toThrow(/exists/);
    expect(() => saveDocument(input, model(), created)).toThrow(/exists/);
    expect(readFileSync(created.path)).toEqual(created.bytes);
  });

  it('keeps existing extensionless paths through edits, rollback and deleted-file conflicts', () => {
    const bare = path('legacy');
    writeFileSync(bare, yaml);
    expect(() => createDocument(bare, yaml)).toThrow(/exists/);
    const session = new Session();
    session.open(bare);
    session.editCell('n', { content: '7' });
    expect(session.save()).toBe(bare);
    expect(readDocument(bare).content).toContain('7');
    expect(existsSync(bare + '.mdz')).toBe(false);
    rmSync(bare);
    expect(() => session.save()).toThrow(/changed on disk/);
    expect(readdirSync(dir)).toEqual([]);
  });

  it('keeps literal text extensions and v2 destinations, refusing explicit v2 archives', () => {
    for (const name of ['study.mtsw', 'study.yaml', 'study.yml', 'study.txt']) {
      const created = createDocument(path(name), yaml);
      expect(created.path).toBe(path(name));
      expect(created.format).toBe('mtsw');
    }
    const source = yaml.replace('1.0', '2.0');
    const created = createDocument(path('tensor'), source);
    expect(created.path).toBe(path('tensor'));
    expect(created.format).toBe('mtsw');
    expect(saveDocument(path('copy'), { ...model(), version: '2.0' }).format).toBe('mtsw');
    expect(() => createDocument(path('bad.mdz'), source)).toThrow(/version/i);
    expect(existsSync(path('bad.mdz'))).toBe(false);
  });

  it('tracks resolved session and RPC paths and keeps MDZ consent and recovery after rollback', async () => {
    const session = new Session();
    const original = createDocument(path('old.mtsw'), yaml);
    session.open(original.path);
    const rpc = await handleRequest(session, { method: 'save', params: { path: path('copy') } });
    expect(rpc.response.result).toMatchObject({ path: path('copy.mdz'), format: 'mdz' });
    expect(session.path).toBe(path('copy.mdz'));
    process.env[setting] = 'mtsw';
    expect(session.save()).toBe(path('copy.mdz'));
    expect(readDocument(session.path!).source).toEqual(original.source);
    await expect(session.run()).rejects.toThrow(/trust/i);
    expect(session.save(path('recovered'))).toBe(path('recovered'));
    expect(session.format).toBe('mtsw');
    expect(readFileSync(path('recovered'))).toEqual(original.source);
    expect(readFileSync(original.path)).toEqual(original.bytes);
  });

  it('rolls back bare names while keeping explicit formats and refusing contradictory requests', async () => {
    process.env[setting] = 'mtsw';
    expect(createDocument(path('plain'), yaml).path).toBe(path('plain'));
    const built = await dispatch(['new', '-o', path('book'), '--json']);
    expect(JSON.parse(built.stdout).data).toEqual({ path: path('book.mtsw'), format: 'mtsw' });
    expect((await dispatch(['new', '-o', path('other'), '-f', 'mdz'])).exitCode).toBe(0);
    expect(readDocument(path('other.mdz')).format).toBe('mdz');
    process.env[setting] = 'mdz';
    for (const template of ['basic', 'chart', 'empty']) {
      const bare = path(template);
      expect((await dispatch(['new', '-o', bare, '-t', template])).exitCode).toBe(0);
      expect(readDocument(bare + '.mdz').format).toBe('mdz');
      expect((await dispatch(['new', '-o', bare, '--format', 'mtsw'])).exitCode).toBe(0);
      expect(readDocument(bare + '.mtsw').format).toBe('mtsw');
    }
    const target = path('basic.mtsw');
    const before = readFileSync(target);
    expect((await dispatch(['new', '-o', target, '--force', '-f', 'mdz'])).exitCode).toBe(1);
    expect(readFileSync(target)).toEqual(before);
  });

  it('keeps import stdout as text and applies the creation policy only to new outputs', async () => {
    const input = path('cells.json');
    const target = path('draft');
    writeFileSync(input, '{"cells":[{"id":"a","type":"code","content":"3"}]}');
    const cmd = ['import', input];
    expect((await dispatch(cmd)).stdout).toContain('cells:');
    const imported = await dispatch([...cmd, '-o', target, '--json']);
    expect(JSON.parse(imported.stdout).data.path).toBe(target + '.mdz');
    expect(readDocument(target + '.mdz').format).toBe('mdz');
    expect((await dispatch([...cmd, '-o', target, '-f', 'mtsw'])).exitCode).toBe(0);
    expect(readDocument(target + '.mtsw').format).toBe('mtsw');
    for (const args of [
      ['--format', 'mdz'],
      ['-o', path('bad.mtsw'), '--format', 'mdz'],
      ['-o', path('bad'), '-f', 'mtsw', '-f', 'mdz'],
      ['-o', path('bad'), '-o', path('bad.mtsw')],
    ]) {
      expect((await dispatch([...cmd, ...args])).exitCode).toBe(1);
    }
    expect(readdirSync(dir).some((name) => name.startsWith('bad'))).toBe(false);
    writeFileSync(input, '{"version":1,"cells":[]}');
    expect((await dispatch([...cmd, '-o', path('numeric')])).exitCode).toBe(0);
    expect(parseWorkbook(readDocument(path('numeric.mdz')).content).workbook?.version).toBe('1.0');
    writeFileSync(input, '{"version":2,"cells":[]}');
    expect((await dispatch([...cmd, '-o', target])).exitCode).toBe(0);
    expect(readDocument(target).format).toBe('mtsw');
    expect(parseWorkbook(readDocument(target).content).workbook?.version).toBe('2');
    expect((await dispatch([...cmd, '-o', path('bad.mdz')])).exitCode).toBe(1);
    expect(existsSync(path('bad.mdz'))).toBe(false);
  });

  it('honors the named format when -o relocates a scaffold and rejects conflicts before writing', async () => {
    const cmd = ['new', 'source.mtsw', '-o'];
    expect((await dispatch([...cmd, path('copy')])).exitCode).toBe(0);
    expect(readDocument(path('copy.mtsw')).format).toBe('mtsw');
    expect((await dispatch([...cmd, path('bad.mdz')])).exitCode).toBe(1);
    expect((await dispatch([...cmd, path('bad'), '-f', 'mdz'])).exitCode).toBe(1);
    expect(readdirSync(dir)).toEqual(['copy.mtsw']);
  });

  it('quotes the template command for filenames with spaces, Unicode and shell punctuation', async () => {
    const quoted = process.platform === 'win32' ? "O''Brien" : "O'\\''Brien";
    for (const [name, command] of [
      ['Study β.mdz', "mtsw run 'Study β.mdz' --trust"],
      ["O'Brien; $x & 50%.yml", "mtsw run '" + quoted + "; $x & 50%.yml'"],
      ['--trust.mdz', 'mtsw run ./--trust.mdz --trust'],
    ]) {
      const file = path(name);
      expect((await dispatch(['new', '-o', file])).exitCode).toBe(0);
      const { content } = readDocument(file);
      expect(content).toContain(command);
      expect(content).not.toContain(dir);
      expect(content.includes(' --trust')).toBe(name.endsWith('.mdz'));
    }
    expect((await dispatch(['new', '-o', path('a\nb')])).exitCode).toBe(1);
  });

  it('uses --force on YAML aliases only for verified workbooks', async () => {
    for (const name of ['config.yml', 'config.YAML']) {
      const file = path(name);
      const cmd = ['new', '-o', file, '--force', '--empty'];
      writeFileSync(file, 'unrelated: data\n');
      expect((await dispatch(cmd)).exitCode).toBe(1);
      expect(readFileSync(file, 'utf8')).toBe('unrelated: data\n');
      writeFileSync(file, yaml);
      expect((await dispatch(cmd)).exitCode).toBe(0);
      expect(readDocument(file).content).toContain('cells: []');
    }
  });

  it('uses force only for the selected target and verifies existing archives before replacing them', async () => {
    const bare = path('study');
    const legacy = createDocument(bare + '.mtsw', yaml);
    const archive = createDocument(bare + '.mdz', yaml);
    const cmd = ['new', '-o', bare, '--empty'];
    expect((await dispatch(cmd)).exitCode).toBe(1);
    expect(readFileSync(archive.path)).toEqual(archive.bytes);
    expect((await dispatch([...cmd, '--force'])).exitCode).toBe(0);
    const replacement = readDocument(archive.path);
    expect(replacement.content).toContain('cells: []');
    expect(readFileSync(legacy.path)).toEqual(legacy.bytes);
    process.env[setting] = 'mtsw';
    expect((await dispatch([...cmd, '--force'])).exitCode).toBe(0);
    expect(readDocument(legacy.path).content).toContain('cells: []');
    expect(readFileSync(archive.path)).toEqual(replacement.bytes);
    writeFileSync(archive.path, yaml);
    for (const name of ['study.mdz', 'study.mdz. ', '.mdz']) {
      expect((await dispatch(['new', '-o', path(name), '--force'])).exitCode, name).toBe(1);
    }
    expect(readFileSync(archive.path, 'utf8')).toBe(yaml);
    expect(readdirSync(dir).sort()).toEqual(['study.mdz', 'study.mtsw']);
  });

  it('rejects invalid defaults while keeping explicit paths, v2 and in-place edits available', async () => {
    process.env[setting] = 'other';
    expect(() => createDocument(path('draft'), yaml)).toThrow(setting);
    expect(() => saveDocument(path('draft'), model())).toThrow(setting);
    for (const args of [['new', '-o', path('draft')], ['capabilities']]) {
      const result = await dispatch([...args, '--json']);
      expect(result.exitCode).toBe(1);
      expect(JSON.parse(result.stdout).problems[0]).toContain(setting);
    }
    expect(readdirSync(dir)).toEqual([]);
    expect(createDocument(path('legacy'), yaml.replace('1.0', '2.0')).format).toBe('mtsw');
    const archive = createDocument(path('study.MDZ'), yaml);
    expect(saveDocument(archive.path, model(), archive).bytes).toEqual(archive.bytes);
    expect((await dispatch(['new', '-o', path('other'), '-f', 'mtsw'])).exitCode).toBe(0);
  });
});

import {
  chmodSync,
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { parseWorkbook, serializeWorkbook } from '../../src/document/parser.js';
import { createDocument, readDocument, saveDocument } from '../../src/execution/document-file.js';
import { writeFileAtomic } from '../../src/execution/fs-atomic.js';
import { Session } from '../../src/execution/session.js';
import { dispatch } from '../../src/cli.js';

const source =
  '\uFEFF# retain me\r\ncustom: value\r\ncells:\r\n  - {id: x, code: "1", depends_on: []}\r\n';
let dir: string;
let path: string;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'mtsw-save-'));
  path = join(dir, 'notes.mtsw');
});
afterEach(() => rmSync(dir, { force: true, recursive: true }));

describe('saving existing workbooks', () => {
  it.each(['cells: [\n', 'cells: []\ncells: []\n'])(
    'refuses to open, import or replace broken YAML: %s',
    async (invalid) => {
      const good = createDocument(join(dir, 'good.mtsw'), source);
      const session = new Session();
      session.open(good.path);
      writeFileSync(path, invalid);
      expect(() => readDocument(path)).toThrow(/sequence|unique/i);
      expect(() => session.open(path)).toThrow(/sequence|unique/i);
      expect(session.path).toBe(good.path);
      expect(session.workbook?.cells[0].id).toBe('x');
      const target = join(dir, 'recovery.mdz');
      for (const args of [
        ['validate', path],
        ['run', path, '--write'],
        ['new', '--force', '-o', path],
        ['import', path, '-o', target],
      ]) {
        const result = await dispatch([...args, '--json']);
        expect(result.exitCode).toBe(1);
        expect(JSON.parse(result.stdout).problems.join(' ')).toMatch(/sequence|unique/i);
      }
      expect(existsSync(target)).toBe(false);
      expect(readFileSync(path, 'utf8')).toBe(invalid);
    }
  );

  it('names the sibling lock and requires confirming writer inactivity before removal', () => {
    const original = createDocument(path, source);
    const model = parseWorkbook(original.content).workbook!;
    const lock = path + '.mtsw.lock';
    writeFileSync(lock, 'busy');
    expect(() => saveDocument(path, model, original)).toThrow(
      `remove the sibling file "${basename(lock)}" only after confirming no writer is active`
    );
    expect(readFileSync(lock, 'utf8')).toBe('busy');
    expect(readFileSync(path)).toEqual(original.bytes);
  });

  it('preserves annotations through the Workbench validation round trip but saves actual edits', () => {
    const original = createDocument(path, source);
    const model = parseWorkbook(original.content).workbook!;
    expect(model.cells[0]!.dependsOn).toEqual([]);
    const validated = parseWorkbook(serializeWorkbook(model)).workbook!;
    expect(validated.cells[0]!.dependsOn).toBeUndefined();
    const saved = saveDocument(path, validated, original);
    expect(saved.sha256).toBe(original.sha256);
    expect(readFileSync(path)).toEqual(Buffer.from(source));
    validated.cells[0]!.content = '2';
    saveDocument(path, validated, saved);
    expect(parseWorkbook(readDocument(path).content).workbook!.cells[0]!.content).toBe('2');
  });

  it('hash-checks in-place saves through equivalent paths, including Windows case variants', () => {
    createDocument(path, source);
    const session = new Session();
    session.open(path);
    const alias = process.platform === 'win32' ? join(dir, 'NOTES.MTSW') : dir + '/./notes.mtsw';
    session.editCell('x', { content: '2' });
    session.save(alias);
    expect(parseWorkbook(readDocument(path).content).workbook!.cells[0]!.content).toBe('2');
    session.editCell('x', { content: '3' });
    writeFileSync(path, source);
    expect(() => session.save(path)).toThrow(/changed on disk/);
    expect(session.dirty).toBe(true);
    expect(readFileSync(path)).toEqual(Buffer.from(source));
  });

  it('keeps case-distinct files separate on case-sensitive filesystems', () => {
    const original = createDocument(path, source);
    const other = join(dir, 'NOTES.MTSW');
    if (process.platform === 'win32' || existsSync(other)) return;
    const session = new Session();
    session.open(path);
    session.editCell('x', { content: '42' });
    session.save(other);
    expect(readFileSync(path)).toEqual(original.bytes);
    expect(parseWorkbook(readDocument(other).content).workbook!.cells[0]!.content).toBe('42');
    expect(() => session.save(path)).toThrow(/already exists/);
  });

  it('preserves POSIX access modes on shared workbooks and HTML exports', () => {
    if (process.platform === 'win32') return;
    const original = createDocument(path, source);
    expect(statSync(path).mode & 0o077).toBe(0);
    chmodSync(path, 0o640);
    const model = parseWorkbook(original.content).workbook!;
    model.cells[0]!.content = '42';
    saveDocument(path, model, original);
    expect(statSync(path).mode & 0o777).toBe(0o640);
    const html = join(dir, 'preview.html');
    writeFileSync(html, 'old');
    chmodSync(html, 0o664);
    writeFileAtomic(html, 'new');
    expect(readFileSync(html, 'utf8')).toBe('new');
    expect(statSync(html).mode & 0o777).toBe(0o664);
  });
});

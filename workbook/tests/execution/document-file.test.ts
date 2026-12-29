import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { createHash } from 'node:crypto';
import {
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  createDocument,
  readDocument,
  saveDocument,
  type ParseResult,
  parseWorkbook,
  editCell,
  extractWorkbook,
  setMetadata,
} from '../../src/index.js';
import { readWorkbookZip, writeWorkbookZip } from '../../src/document/mdz-zip.js';
import { writeBytesAtomic, writeFileAtomic } from '../../src/execution/fs-atomic.js';
import { dispatch } from '../../src/cli.js';

const sample =
  '\uFEFF# private note\r\nversion: "1.0"\r\ncustom: hidden\r\nmetadata: {title: Original, author: Anon}\r\ncells:\r\n  - {id: n, code: "2", label: secret, output: 2}\r\n  - {id: m, code: "n+1", depends_on: [n], error: private}\r\n';
let dir: string;
let archive: string;
let yaml: string;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'mathts-doc-'));
  archive = join(dir, 'study.MDZ');
  yaml = join(dir, 'study.mtsw');
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

describe('native workbook file API', () => {
  it('preserves all original bytes across no-op saves, conversion, and recovery', () => {
    const input = createDocument(yaml, sample);
    const model = parseWorkbook(input.content).workbook!;
    expect(saveDocument(yaml, model, input).bytes).toEqual(Buffer.from(sample));
    const packed = saveDocument(archive, model, input);
    expect(packed.source).toEqual(input.bytes);
    expect(packed.format).toBe('mdz');
    expect(packed.sha256).toBe(createHash('sha256').update(packed.bytes).digest('hex'));
    expect(packed.sourceSha256).toBe(input.sha256);
    expect(packed.sha256).not.toBe(input.sha256);
    expect(packed.preview).toContain('n+1');
    expect(packed.preview).not.toContain('private note');
    const reopened = readDocument(archive);
    expect(saveDocument(archive, model, reopened).bytes).toEqual(packed.bytes);
    expect(saveDocument(join(dir, 'copy.mtsw'), model, reopened).bytes).toEqual(input.bytes);
    expect(() => saveDocument(yaml, model, reopened)).toThrow(/already exists/);
    expect(() => saveDocument(archive, model, packed, { createOnly: true })).toThrow(
      /already exists/
    );
    expect(readFileSync(yaml)).toEqual(input.bytes);
  });

  it('keeps the verified baseline private when a consumer edits the parsed MDZ snapshot', () => {
    createDocument(archive, sample);
    const input = readDocument(archive);
    const parsed: ParseResult = Reflect.get(input, Symbol.for('mathts.workbook.parsedResult'));
    const model = parsed.workbook!;
    model.cells[0].content = '24';
    const saved = saveDocument(archive, model, input);
    expect(saved.sha256).not.toBe(input.sha256);
    const reopened = extractWorkbook(readFileSync(archive)).toString('utf8');
    expect(parseWorkbook(reopened).workbook?.cells[0].content).toBe('24');
    expect(reopened).toContain('# private note');
  });

  it('refuses detached YAML text before using or populating the shared source cache', () => {
    const input = createDocument(yaml, sample);
    const model = parseWorkbook(input.content).workbook!;
    const changed = setMetadata(model, { title: 'Changed' });
    const detached = { ...input, content: input.content.replace('Original', 'Changed') };
    expect(() => saveDocument(yaml, changed, detached)).toThrow(/snapshot/);
    expect(readFileSync(yaml)).toEqual(input.bytes);
    expect(saveDocument(yaml, model, input).bytes).toEqual(input.bytes);
  });

  it('regenerates a verified preview while retaining ID, creation time and custom source fields', () => {
    const input = createDocument(archive, sample);
    const next = setMetadata(
      editCell(parseWorkbook(input.content).workbook!, 'n', { content: '4711' }),
      { title: 'Updated' }
    );
    const updated = saveDocument(archive, next, input);
    const before = JSON.parse(readWorkbookZip(input.bytes).manifest.toString());
    const after = JSON.parse(readWorkbookZip(updated.bytes).manifest.toString());
    expect(updated.documentId).toBe(input.documentId);
    expect(after.document.created).toBe(before.document.created);
    expect(after.document.title).toBe('Updated');
    expect(updated.preview).toContain('4711');
    expect(updated.content).toContain('custom: hidden');
    expect(updated.content).toContain('# private note');
    expect(updated.content).not.toMatch(/output:|error:/);
    expect(extractWorkbook(readFileSync(archive))).toEqual(updated.source);
    const cleared = saveDocument(archive, setMetadata(next, { title: '' }), updated);
    expect(JSON.parse(readWorkbookZip(cleared.bytes).manifest.toString()).document.title).toBe(
      'MathTS workbook'
    );
  });

  it('does not replace external changes, tampered snapshots, locks or an edited destination', () => {
    const input = createDocument(archive, sample);
    const next = parseWorkbook(input.content).workbook!;
    const lock = archive + '.mtsw.lock';
    writeFileSync(lock, 'busy');
    expect(() => saveDocument(archive, next, input)).toThrow(/locked/);
    expect(readFileSync(lock, 'utf8')).toBe('busy');
    rmSync(lock);
    const other = createDocument(archive, 'cells: []', true);
    expect(() => saveDocument(archive, next, input)).toThrow(/changed on disk/);
    expect(saveDocument(join(dir, 'recovery.mdz'), next, input).bytes).toEqual(input.bytes);
    input.source[0] ^= 1;
    expect(() => saveDocument(archive, next, input)).toThrow(/snapshot/);
    expect(readFileSync(archive)).toEqual(other.bytes);
    expect(readdirSync(dir).filter((n) => n.endsWith('.lock') || n.endsWith('.tmp'))).toEqual([]);
  });

  it('rejects mislabeled, corrupt and future documents without changing any data', () => {
    const input = createDocument(archive, sample);
    writeFileSync(yaml, input.bytes);
    expect(() => readDocument(yaml)).toThrow(/ZIP/);
    expect(() => writeFileAtomic(yaml, 'lost')).toThrow(/ZIP/);
    expect(() => createDocument(yaml, sample, true)).toThrow(/ZIP/);
    expect(readFileSync(yaml)).toEqual(input.bytes);
    writeFileSync(archive, sample);
    expect(() => readDocument(archive)).toThrow(/MDZ/);
    expect(() => createDocument(archive, sample, true)).toThrow(/MDZ/);
    expect(readFileSync(archive, 'utf8')).toBe(sample);
    expect(() => createDocument(archive + '. ', sample)).toThrow(/Ambiguous/);
    writeFileSync(yaml, 'version: "2.0"\ncells: []');
    expect(readDocument(yaml).content).toContain('2.0');
    writeFileSync(yaml, 'version: "3.0"\ncells: []');
    expect(() => readDocument(yaml)).toThrow(/version/);
    writeFileSync(yaml, Buffer.from([0xff, 0xfe, 0xff]));
    expect(() => readDocument(yaml)).toThrow();
  });

  it('refuses signed, unrecognized and contradictory packages even on explicit replacement', () => {
    const input = createDocument(archive, sample);
    const { source, preview, manifest } = readWorkbookZip(input.bytes);
    const data = JSON.parse(manifest.toString());
    for (const altered of [
      { ...data, signatures: [{ signer: 'original' }] },
      { ...data, document: { ...data.document, profile: 'urn:other' } },
      { ...data, assets: { ...data.assets, images: [{ path: 'extra' }] } },
    ]) {
      const invalid = writeWorkbookZip(Buffer.from(JSON.stringify(altered)), preview, source);
      writeFileSync(archive, invalid);
      expect(() => readDocument(archive)).toThrow(/profile/);
      expect(() => createDocument(archive, sample, true)).toThrow(/profile/);
      expect(readFileSync(archive)).toEqual(invalid);
    }
  });

  it('preserves the original on a failed binary rename or a replaced symlink', () => {
    const input = createDocument(archive, sample);
    expect(() =>
      writeBytesAtomic(archive, Buffer.from('bad'), {
        rename: () => {
          throw new Error('test interruption');
        },
      })
    ).toThrow(/interruption/);
    expect(readFileSync(archive)).toEqual(input.bytes);
    expect(readdirSync(dir)).toEqual(['study.MDZ']);
    if (process.platform !== 'win32') {
      const copy = join(dir, 'copy.mdz');
      writeFileSync(copy, input.bytes);
      rmSync(archive);
      symlinkSync(copy, archive);
      expect(() => saveDocument(archive, parseWorkbook(input.content).workbook!, input)).toThrow(
        /changed on disk/
      );
      expect(readFileSync(copy)).toEqual(input.bytes);
    }
  });

  it('keeps exact numeric data while removing nested annotations from a redacted copy', async () => {
    const values = ['0x100000000000001', '11807655313039573751', '1.9999999999999999'];
    const original = createDocument(
      yaml,
      [
        'runtime: {timeout: 1.0000000000000001, custom: private}',
        'cells:',
        '  - id: dataTable',
        '    data: &private',
        '      # private note',
        `      samples: [${values.join(', ')}] # private comment`,
        '    output: private',
        '',
      ].join('\n')
    );
    const out = await dispatch(['pack', yaml, '--redact', '-o', archive]);
    expect(out.exitCode).toBe(0);
    const clean = readDocument(archive);
    expect(clean.content).not.toContain('private');
    expect(clean.content).toContain('timeout: 1.0000000000000001');
    expect(clean.content).toContain(`samples: [ ${values.join(', ')} ]`);
    expect(parseWorkbook(clean.content).workbook!.cells[0].content).toBe(
      parseWorkbook(original.content).workbook!.cells[0].content
    );
  });

  it('shares a deliberate copy without comments, extra fields, metadata, or cached values', async () => {
    createDocument(yaml, sample);
    const out = await dispatch(['pack', yaml, '--redact', '-o', archive, '--json']);
    expect(out.exitCode).toBe(0);
    const clean = readDocument(archive);
    expect(JSON.parse(out.stdout).data).toMatchObject({
      redacted: true,
      sourceSha256: clean.sourceSha256,
    });
    expect(clean.content).not.toMatch(/private|Original|secret|hidden|Anon|output:|error:/);
    expect(clean.content).toContain('n+1');
    expect(parseWorkbook(clean.content).workbook!.cells[1].dependsOn).toEqual(['n']);
    expect(readFileSync(yaml)).toEqual(Buffer.from(sample));
    expect(
      (await dispatch(['extract', archive, '--redact', '-o', join(dir, 'copy.mtsw')])).exitCode
    ).toBe(1);
  });
});

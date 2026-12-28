import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { createExecutor, extractWorkbook, packWorkbook, parseWorkbook } from '../src/index.js';
import { TEMPLATES } from '../src/cli/templates.js';
import { readWorkbookZip, writeWorkbookZip } from '../src/document/mdz-zip.js';

const sample = readFileSync(new URL('./mdz-fixtures/mathts-workbook.mdz', import.meta.url));
const original = readFileSync(new URL('./mdz-fixtures/distribution.mtsw', import.meta.url));
const { manifest, preview, source } = readWorkbookZip(sample);
const hash = (input: Buffer) => 'sha256:' + createHash('sha256').update(input).digest('hex');

describe('MDZ MathTS workbook v1', () => {
  it('reads the MDZ repository fixture and reproduces its frozen preview with escaped delimiters', () => {
    expect(extractWorkbook(sample)).toEqual(original);
    const regenerated = readWorkbookZip(packWorkbook(original));
    expect(regenerated.preview).toEqual(preview);
    expect(preview.toString()).toContain('frozen="true"');
    expect(preview.toString()).not.toContain('::include[');
    expect(preview.toString()).not.toContain('[1, 4, 9]');
    expect(JSON.parse(regenerated.manifest.toString()).document.content_id).toBe(hash(preview));
  });

  for (const name of ['basic-workbook', 'lightspeed']) {
    it(
      'preserves the graph and execution report of the reviewed ' + name + ' example',
      async () => {
        const input = readFileSync(new URL('../../examples/' + name + '.mtsw', import.meta.url));
        const recovered = extractWorkbook(packWorkbook(input));
        expect(recovered).toEqual(input);
        const before = parseWorkbook(input.toString()).workbook!;
        const after = parseWorkbook(recovered.toString()).workbook!;
        expect(after).toEqual(before);
        const expected = await createExecutor(before).runReport();
        expect(expected.ok).toBe(true);
        expect(await createExecutor(after).runReport()).toEqual(expected);
      }
    );
  }
  it('preserves every scaffold, including the empty workbook', () => {
    for (const t of Object.values(TEMPLATES)) {
      const bytes = Buffer.from(t.content.replaceAll('<NAME>', 'Test'));
      expect(extractWorkbook(packWorkbook(bytes))).toEqual(bytes);
    }
  });
  it('preserves bytes beyond the normalized workbook model and never includes output in the preview', () => {
    const input = Buffer.from(
      [
        '\uFEFF# Keep this comment',
        'metadata: {title: "Δ", future: 1}',
        'x-extra: preserve',
        'runtime: {engine: mathts, execution: manual, timeout: 50, future: true}',
        'cells:',
        '  - {id: _a, code: "", language: mathts, format: raw, output: null}',
        '  - {id: eq, equation: "x + 0 = x", leanWitness: {x: "1"}}',
        '  - {id: t, test: "bad()", depends_on: [_a], output: false, error: secret}',
        '  - {id: d, data: [1, 2], output: [1, 2]}',
        '',
      ].join('\r\n')
    );
    const packed = packWorkbook(input);
    expect(readWorkbookZip(packed).preview.toString()).not.toMatch(/secret|leanWitness|cell-_a/);
    expect(extractWorkbook(packed)).toEqual(input);
  });
  it('escapes disallowed MDZ content characters only in the preview', () => {
    const input = Buffer.from(
      'cells: [{id: x, code: "a\\0b\\t\\x1b\\x7f\\r\\nΔ🧮"}, {id: y, markdown: "a\\0b"}]'
    );
    const archive = packWorkbook(input);
    const files = readWorkbookZip(archive);
    const text = files.preview.toString();
    expect(text).toContain('a\\u0000b\\u0009\\u001b\\u007f\nΔ🧮');
    expect(text).toContain('```text\na\\u0000b\n```');
    expect(extractWorkbook(archive)).toEqual(input);

    // A matching digest does not permit a forbidden character in the projection.
    const invalid = Buffer.from(text.replaceAll('\\u0000', '\0'));
    const updated = Buffer.from(
      files.manifest.toString().replace(hash(files.preview), hash(invalid))
    );
    expect(() => extractWorkbook(writeWorkbookZip(updated, invalid, input))).toThrow(
      /preview disagrees/
    );
  });
  it('declares the preview language and accepts v1 distributions without it', () => {
    const generated = readWorkbookZip(packWorkbook(original));
    const doc = JSON.parse(generated.manifest.toString());
    expect(doc.document.language).toBe('en');
    const read = () =>
      extractWorkbook(writeWorkbookZip(Buffer.from(JSON.stringify(doc)), preview, original));
    for (const language of ['en-GB', 'zh-Hant', undefined]) {
      doc.document.language = language;
      expect(read()).toEqual(original);
    }
    for (const language of ['invalid', '', 'en_US', 'en\n', null, 42]) {
      doc.document.language = language;
      expect(read).toThrow(/language/);
    }
  });
  it('uses the source-v1 YAML serialization for a negative zero scalar', () => {
    const input = Buffer.from('cells: [{ id: n, data: -0 }]');
    const archive = packWorkbook(input);
    expect(readWorkbookZip(archive).preview.toString()).toContain('```yaml\n-0\n```');
    expect(extractWorkbook(archive)).toEqual(input);
  });
  it('checks the workbook after both digests pass', () => {
    const different = Buffer.from('# independently edited\n');
    const edited = Buffer.from(manifest.toString().replace(hash(preview), hash(different)));
    expect(() => extractWorkbook(writeWorkbookZip(edited, different, source))).toThrow(
      /preview disagrees/
    );
    const cycle = Buffer.from('cells: [{id: x, code: 1, depends_on: [x]}]');
    const changed = JSON.parse(manifest.toString());
    Object.assign(changed.assets.data[0], { size_bytes: cycle.length, content_hash: hash(cycle) });
    expect(() =>
      extractWorkbook(writeWorkbookZip(Buffer.from(JSON.stringify(changed)), preview, cycle))
    ).toThrow(/cycle/);
  });
  it('refuses tampered bytes, unknown fields, duplicate JSON keys, unsafe permissions and conflicting bindings', () => {
    const m = manifest.toString();
    const corrupt = Buffer.from(source);
    corrupt[0] ^= 1;
    expect(() => extractWorkbook(writeWorkbookZip(manifest, preview, corrupt))).toThrow(/digest/);
    for (const [key, value] of [
      ['"allow_kernels": false', '"allow_kernels": true'],
      ['"allow_scripts": false', '"allow_scripts": true'],
      ['"allow_scripts": false', '"allow_scripts": true,"allow_\\u0073cripts": false'],
      ['"extensions": {', '"extra":true,"extensions": {'],
      ['/mathts-workbook/v1', '/mathts-workbook/v2'],
      ['"source": "assets/data/workbook.mtsw"', '"source": "other"'],
      ['"application/yaml"', '"application/json"'],
      ['"source-v1"', '"future"'],
      ['"mdz_version": "2.0.0"', '"mdz_version": "2.1.0"'],
      ['"id": "', '"id": "bad'],
      ['"created": "', '"created": "invalid'],
      ['"title": "', '"title": "","title": "'],
    ]) {
      const altered = m.replace(key, value);
      expect(altered).not.toBe(m);
      expect(() =>
        extractWorkbook(writeWorkbookZip(Buffer.from(altered), preview, source))
      ).toThrow();
    }
    const doc = JSON.parse(m);
    doc.assets.images = [];
    const repack = () =>
      extractWorkbook(writeWorkbookZip(Buffer.from(JSON.stringify(doc)), preview, source));
    expect(repack()).toEqual(source);
    doc.assets.data.push(doc.assets.data[0]);
    expect(repack).toThrow();
  });
  it('rejects malformed or unsupported YAML, invalid charts and invalid graphs', () => {
    for (const invalid of [
      'version: "9"\ncells: []',
      'cells: []\n---\nversion: "2.0"\ncells: []',
      'cells: []\n---\ninvalid: [',
      'cells: []\nmetadata: {1: first, "1": second}',
      'cells: [{id: a, code: 1}, {id: b, code: 2, depends_on: [[a]]}]',
      'cells: [{id: z, visualization: {type: [line], x: {data: [1]}, y: {data: [2]}}}]',
      'cells:\n  - id: c\n    visualization: |\n      x: {data: [1]}\n      y: {data: [2]}\n      ---\n      other: 1',
      'mtsw_version: "2.0.0"\ncells: []',
      'version: "1.0"',
      'cells: [',
      'cells: []\ncells: []',
      'cells: [{id: a, tensor: 1}]',
      'cells: [{id: a, export: 1}]',
      'cells: [{id: a, code: 1, depends_on: [b]}]',
      'cells: [{id: a, data: 1}, {id: a, data: 2}]',
      'cells: [{id: z, visualization: {x: {data: missing}, y: {data: [1]}}}]',
      'cells: [{id: z, visualization: "["}]',
      'cells: []\nmetadata: {prototype: 1}',
      'a: &x []\ncells: *x',
      'cells: []\nnested: ' + '['.repeat(80) + '1' + ']'.repeat(80),
    ])
      expect(() => packWorkbook(Buffer.from(invalid))).toThrow();
    expect(() => packWorkbook(Buffer.from([0xff]))).toThrow();
    for (const name of ['schwarzschild_example', 'schwarzschild-geodesics']) {
      const bytes = readFileSync(
        new URL('../../docs/Architecture/Workbook/' + name + '.mtsw', import.meta.url)
      );
      expect(() => packWorkbook(bytes)).toThrow();
    }
  });
});

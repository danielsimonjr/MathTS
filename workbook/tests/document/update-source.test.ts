import { describe, expect, it } from 'vitest';
import {
  addCell,
  editCell,
  moveCell,
  removeCell,
  renameCell,
  setMetadata,
} from '../../src/document/edit.js';
import {
  extractWorkbook,
  packWorkbook,
  readSource,
  readSourceDocument,
  readYamlDocument,
} from '../../src/document/mdz.js';
import { stripOutputs } from '../../src/document/parser.js';
import { updateSource, updateSourceDetailed } from '../../src/document/update-source.js';

const example = Buffer.from(
  '\ufeff' +
    [
      '# Internal notes — α',
      'version: "1.0"',
      'custom: {owner: Ada, flags: [yes, no]}',
      'metadata: {title: Numbers, extra: 2}',
      'runtime: {engine: mathts, execution: manual, vendor: "01"}',
      'cells:',
      '  - id: n # stable variable',
      '    code: "2" # exact',
      '    language: mathts',
      '    format: scientific',
      '    proof: {language: lean, theorem: twice}',
      '    output: -0',
      '  - id: answer',
      '    code: n + n',
      '    depends_on: [n]',
      '    error: stale',
      '  - id: points',
      '    data: [2, 4, 6]',
    ].join('\r\n')
);

describe('MDZ source updates', () => {
  it('takes the verified tree once on the first edit and reparses for subsequent edits', () => {
    const { workbook, document } = readSourceDocument(example);
    let reads = 0;
    const prior = {
      workbook,
      takeDocument: () => (++reads === 1 ? document : undefined),
    };
    expect(updateSourceDetailed(example, workbook, prior).unchanged).toBe(true);
    expect(reads).toBe(0);

    const first = setMetadata(workbook, { title: 'One' });
    expect(readSource(updateSourceDetailed(example, first, prior).source)).toStrictEqual(first);
    expect(reads).toBe(1);
    const second = editCell(workbook, 'n', { content: '33' });
    expect(readSource(updateSourceDetailed(example, second, prior).source)).toStrictEqual(second);
    expect(reads).toBe(2);
  });

  it('keeps unchanged source byte-for-byte, even with an explicit empty list or undefined cache', () => {
    const next = readSource(example);
    next.cells[0].dependsOn = [];
    next.cells[0].error = undefined;
    expect(updateSource(example, next)).toEqual(example);
    const empty = Buffer.from('# blank\ncells: []\n');
    expect(updateSource(empty, readSource(empty))).toEqual(empty);
  });

  it('preserves comments, BOM, CRLF, unknown fields and structured data across metadata and content edits', () => {
    const original = Buffer.from(example);
    const next = setMetadata(editCell(readSource(example), 'n', { content: '3' }), { title: 'τ' });
    next.runtime.timeout = 1200;
    const saved = updateSource(example, next);
    expect(example).toEqual(original);
    expect(extractWorkbook(packWorkbook(saved))).toEqual(saved);
    expect(readSource(saved)).toStrictEqual(next);
    const text = saved.toString('utf8');
    expect(text.startsWith('\ufeff# Internal notes — α\r\n')).toBe(true);
    expect(text.replaceAll('\r\n', '')).not.toContain('\n');
    expect(text).toContain('# exact');
    expect(text).toContain('# stable variable');
    expect(readYamlDocument(text).toJS()).toMatchObject({
      custom: { owner: 'Ada', flags: ['yes', 'no'] },
      runtime: { vendor: '01' },
      metadata: { title: 'τ', extra: 2 },
      cells: [
        { id: 'n', language: 'mathts', format: 'scientific', proof: { theorem: 'twice' } },
        { id: 'answer' },
        { id: 'points', data: [2, 4, 6] },
      ],
    });
  });

  it('moves source-only fields with a renamed row and updates dependency references', () => {
    const renamed = renameCell(readSource(example), 'n', 'k');
    const next = moveCell(renamed, 'k', { after: 'answer' });
    const saved = updateSource(example, next);
    expect(readSource(saved)).toStrictEqual(next);
    const raw = readYamlDocument(saved.toString()).toJS();
    expect(raw.cells[0]).toMatchObject({ id: 'answer', code: 'k + k', depends_on: ['k'] });
    expect(raw.cells[1]).toMatchObject({ id: 'k', language: 'mathts', format: 'scientific' });
    expect(Object.is(raw.cells[1].output, -0)).toBe(true);
  });

  it('keeps explicit rename history across moves, repeated renames and an intermediate save', () => {
    const first = renameCell(readSource(example), 'n', 'k');
    const saved = updateSource(example, first);
    const moved = moveCell(first, 'k', { after: 'answer' });
    const second = renameCell(moved, 'k', 'newName');
    for (const source of [example, saved]) {
      const edited = updateSource(source, second);
      expect(readSource(edited)).toStrictEqual(second);
      expect(edited.toString()).toContain('id: newName # stable variable');
      expect(readYamlDocument(edited.toString()).toJS().cells[1]).toMatchObject({
        id: 'newName',
        language: 'mathts',
        format: 'scientific',
      });
    }
  });

  it('does not infer a rename from a cloned snapshot, even with matching dependency edits', () => {
    const renamed = renameCell(readSource(example), 'n', 'k');
    expect(() => updateSource(example, structuredClone(renamed))).toThrow(
      /Ambiguous cell replacement/
    );
  });

  it('rejects renaming a surviving cell onto an annotated deleted row', () => {
    const source = Buffer.from(
      'cells:\n  - id: a # first\n    code: "1"\n  - id: b # second\n    code: "2"\n'
    );
    const removed = removeCell(readSource(source), 'a').workbook;
    const renamed = renameCell(removed, 'b', 'a');
    expect(() => updateSource(source, renamed)).toThrow(/Ambiguous cell replacement/);

    const deleted = updateSource(source, removed);
    const saved = updateSource(deleted, renamed);
    expect(saved.toString()).toContain('id: a # second');
    expect(saved.toString()).not.toContain('# first');
    expect(updateSource(saved, renamed)).toEqual(saved);
    const later = renameCell(renamed, 'a', 'c');
    const again = updateSource(saved, later);
    expect(again.toString()).toContain('id: c # second');
    expect(updateSource(again, later)).toEqual(again);
  });

  it('rejects swapped row identities before the identical-model shortcut', () => {
    const source = Buffer.from(
      'cells:\n  - id: a # first\n    code: "1"\n  - id: b # second\n    code: "1"\n'
    );
    const moved = renameCell(readSource(source), 'a', 'tmp');
    const swapped = renameCell(renameCell(moved, 'b', 'a'), 'tmp', 'b');
    expect(() => updateSource(source, swapped)).toThrow(/Ambiguous cell replacement/);
    const ordered = moveCell(swapped, 'a', { before: 'b' });
    expect(ordered).toStrictEqual(readSource(source));
    expect(() => updateSource(source, ordered)).toThrow(/Ambiguous cell replacement/);
    expect(updateSource(source, renameCell(moved, 'tmp', 'a'))).toEqual(source);
  });

  it('adds, changes type and deletes cells while preserving typed caches', () => {
    const empty = Buffer.from('cells: []');
    const added = addCell(readSource(empty), { id: 'a', type: 'code', content: '5' });
    added.cells[0].output = { values: [false, 0, '012', 'true', null] };
    const first = updateSource(empty, added);
    expect(readSource(first)).toStrictEqual(added);
    const changed = editCell(added, 'a', { type: 'test', content: '5 == 5' });
    changed.cells[0].output = false;
    const second = updateSource(first, changed);
    expect(readSource(second)).toStrictEqual(changed);
    const last = updateSource(second, removeCell(changed, 'a').workbook);
    expect(readSource(last)).toStrictEqual(readSource(empty));
  });

  it('clears only cached output and errors on strip', () => {
    const saved = updateSource(example, stripOutputs(readSource(example)));
    expect(saved.toString()).not.toMatch(/\b(?:output|error):/);
    expect(saved.toString()).toContain('language: mathts');
    expect(saved.toString()).toContain('theorem: twice');
  });

  it('allows replacing ordinary rows with no hidden annotations', () => {
    const source = Buffer.from('cells: [{id: a, code: 1}, {id: b, code: 2}]');
    const next = readSource(Buffer.from('cells: [{id: c, test: true}]'));
    expect(readSource(updateSource(source, next))).toStrictEqual(next);
  });

  it.each([' # private note', '\n    language: mathts', '\n    format: scientific'])(
    'refuses to attach an old annotation to an identical replacement (%s)',
    (annotation) => {
      const source = Buffer.from('cells:\n  - id: a\n    code: "2"' + annotation + '\n');
      const removed = removeCell(readSource(source), 'a');
      const replacement = addCell(removed.workbook, { id: 'b', type: 'code', content: '2' });
      expect(() => updateSource(source, replacement)).toThrow(/Ambiguous cell replacement/);
    }
  );

  it('does not transfer annotations when a replacement briefly reuses the deleted id', () => {
    const source = Buffer.from('cells:\n  - id: a # private\n    code: "2"\n');
    const removed = removeCell(readSource(source), 'a');
    const added = addCell(removed.workbook, { id: 'fresh', type: 'code', content: '2' });
    const reused = renameCell(added, 'fresh', 'a');
    expect(() => updateSource(source, reused)).toThrow(/Ambiguous cell replacement/);
    expect(() => updateSource(source, renameCell(reused, 'a', 'b'))).toThrow(
      /Ambiguous cell replacement/
    );
  });

  it.each([' # private note', '\n    language: mathts', '\n    format: scientific'])(
    'refuses to reuse an annotated id, even if the new cell has identical content (%s)',
    (annotation) => {
      const source = Buffer.from('cells:\n  - id: a\n    code: "2"' + annotation + '\n');
      const removed = removeCell(readSource(source), 'a');
      for (const content of ['2', '3']) {
        const added = addCell(removed.workbook, { id: 'a', type: 'code', content });
        expect(() => updateSource(source, added)).toThrow(/Ambiguous cell replacement/);
        expect(() => updateSource(source, stripOutputs(added))).toThrow(
          /Ambiguous cell replacement/
        );
      }
      const deleted = updateSource(source, removed.workbook);
      const added = addCell(removed.workbook, { id: 'a', type: 'code', content: '3' });
      const saved = updateSource(deleted, added);
      expect(readSource(saved)).toStrictEqual(added);
      expect(saved.toString()).not.toMatch(/private note|language:|format:/);
      expect(updateSource(saved, added)).toEqual(saved);
    }
  );

  it('refuses changes that would lose custom fields', () => {
    const next = readSource(example);
    next.metadata = { title: 'Revised' };
    expect(() => updateSource(example, next)).toThrow(/drop custom metadata/);
    const missing = readSource(example);
    delete missing.cells[0].metadata;
    expect(() => updateSource(example, missing)).toThrow(/drop custom metadata/);
  });

  it('preserves exact unedited numeric tokens across metadata and output edits', () => {
    const values = [
      '11807655313039573751',
      '-11807655313039573751',
      '0x100000000000001',
      '0o1000000000000000001',
      '1.9999999999999999',
      '-0.12345678901234567890',
      '+0.0001000',
      '-1.234567890123456789E-45',
      '-0',
    ];
    const source = Buffer.from(
      'custom:\n' +
        values.map((value, index) => `  field${index}: ${value}\n`).join('') +
        'cells:\n  - id: n\n    code: 2\n    output: 0xFF\n'
    );
    const next = setMetadata(readSource(source), { title: 'Numbers' });
    next.cells[0].output = -3.5;
    const saved = updateSource(source, next);
    expect(readSource(saved)).toStrictEqual(next);
    values.forEach((value, index) => {
      expect(saved.toString()).toContain(`  field${index}: ${value}\n`);
    });
    expect(saved.toString()).toContain('output: -3.5');
    expect(extractWorkbook(packWorkbook(saved))).toEqual(saved);
  });

  it('rejects uncertain ownership, malformed metadata, unsupported fields and unsafe source', () => {
    const renamed = renameCell(renameCell(readSource(example), 'n', 'x'), 'answer', 'y');
    expect(() => updateSource(example, renamed)).toThrow(/rename separately/);
    const invalid = Buffer.from('metadata: protected\ncells: []');
    expect(() => updateSource(invalid, setMetadata(readSource(invalid), { title: 'x' }))).toThrow(
      /non-mapping/
    );
    const next = readSource(example);
    next.cells[0].metadata = { ...next.cells[0].metadata, language: 'other' };
    expect(() => updateSource(example, next)).toThrow(/without changing/);
    const alias = Buffer.from('cells: []\nextra: &x [1]\nother: *x');
    expect(() => updateSource(alias, next)).toThrow();
    const polluted = readSource(example);
    polluted.cells[1].output = JSON.parse('{"__proto__":"bad"}');
    expect(() => updateSource(example, polluted)).toThrow(/pollution/);
  });
});

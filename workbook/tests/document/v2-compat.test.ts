import { describe, expect, it } from 'vitest';
import { updateWorkbookCst } from '../../src/document/cst-update.js';
import { addCell, editCell, removeCell, renameCell } from '../../src/document/edit.js';
import { extractWorkbook, packWorkbook, readSource } from '../../src/document/mdz.js';
import {
  parseWorkbook,
  serializeWorkbook,
  validateWorkbookObject,
} from '../../src/document/parser.js';
import { updateSource } from '../../src/document/update-source.js';
import { createExecutor } from '../../src/execution/executor.js';

describe('v2 dependency renames', () => {
  it('preserves indexed contractions, comments, unrelated symbols and cached inputs', async () => {
    const source = `version: "2.0"
cells:
  - { id: A, tensor: "values: [[1, 2], [3, 4]]", output: [[1, 2], [3, 4]] }
  - { id: A_j, code: "2" }
  - id: tr
    depends_on: [A, A_j]
    tensor: "trace := A_{ii} + A_ii + A_j # A stays in comments"
    output: 12
`;
    const original = parseWorkbook(source).workbook!;
    const renamed = renameCell(original, 'A', 'M');
    expect(renamed.cells[2].content).toBe('trace := M_{ii} + M_ii + A_j # A stays in comments');
    expect(renamed.cells[2].dependsOn).toEqual(['M', 'A_j']);
    expect(renamed.cells[2].output).toBeUndefined();
    expect(renamed.cells[0].output).toEqual([
      [1, 2],
      [3, 4],
    ]);
    expect(original.cells[2].output).toBe(12);
    const saved = parseWorkbook(updateWorkbookCst(source, renamed)).workbook!;
    const executor = createExecutor(saved);
    await executor.runAll();
    expect(executor.getOutput('tr')).toBe(12);
  });

  it('distinguishes a dependency from index labels, coordinates and literal paths', async () => {
    const source = `version: "2.0"
cells:
  - { id: i, code: "2" }
  - { id: A, tensor: "values: [[1, 2], [3, 4]]" }
  - id: scaled
    depends_on: [i, A]
    tensor:
      coordinates: [i]
      expression: "value := i * A_{i,i}"
  - id: artifact
    depends_on: [i]
    export: {source: i, format: json, target: "i/i.json", options: {label: i}}
  - { id: lib, depends_on: [i], import: "./i.mtsw" }
`;
    const renamed = renameCell(parseWorkbook(source).workbook!, 'i', 'factor');
    expect(renamed.cells[2].content).toContain('factor * A_{i,i}');
    expect(renamed.cells[2].content).toContain('coordinates:\n  - i');
    expect(renamed.cells[4].content).toBe('./i.mtsw');
    const executor = createExecutor(renamed);
    await executor.runAll();
    expect(executor.getOutput('scaled')).toBe(10);
    expect(executor.getOutput('artifact')).toMatchObject({
      sourceCell: 'factor',
      target: 'i/i.json',
      options: { label: 'i' },
    });
  });

  it('uses braces if a compact subscript would resolve to another dependency', async () => {
    const wb = parseWorkbook(`version: "2.0"
cells:
  - { id: A, tensor: "values: [[5]]" }
  - { id: B_ii, code: "2" }
  - { id: tr, depends_on: [A, B_ii], tensor: "tr := A_ii + B_ii" }
`).workbook!;
    const renamed = renameCell(wb, 'A', 'B');
    expect(renamed.cells[2].content).toBe('tr := B_{ii} + B_ii');
    const executor = createExecutor(renamed);
    await executor.runAll();
    expect(executor.getOutput('tr')).toBe(7);
  });
});

describe('v1 annotations and v2 structure', () => {
  it('keeps existing v1 custom fields intact through validation, MDZ editing and text serialization', () => {
    const source = Buffer.from(
      'metadata: {bibliography: manual}\nruntime: {backend: local, parallel: yes, coordinates: none}\ncells:\n  - id: a\n    code: "2"\n    import: note\n    display: legacy # private\n'
    );
    const workbook = readSource(extractWorkbook(packWorkbook(source)));
    expect(workbook.cells[0].metadata).toEqual({ import: 'note', display: 'legacy' });
    expect(workbook.cells[0].display).toBeUndefined();
    expect(workbook.metadata).toEqual({ bibliography: 'manual' });
    expect(validateWorkbookObject(workbook).workbook).toStrictEqual(workbook);
    expect(parseWorkbook(serializeWorkbook(workbook)).workbook).toStrictEqual(workbook);
    const edited = editCell(workbook, 'a', { content: '3' });
    const saved = updateSource(source, edited);
    expect(saved.toString()).toContain('backend: local');
    expect(saved.toString()).toContain('display: legacy # private');
    expect(readSource(extractWorkbook(packWorkbook(saved)))).toStrictEqual(edited);
    expect(parseWorkbook('version: "2.0"\n' + source).errors).toEqual(
      expect.arrayContaining([
        expect.stringContaining('multiple type keys'),
        expect.stringContaining('display must be a mapping'),
        expect.stringContaining('bibliography'),
        expect.stringContaining('backend'),
      ])
    );
  });

  it.each(['import', 'export', 'tensor'] as const)('allows %s edits only in v2', (type) => {
    const legacy = readSource(Buffer.from('cells: [{id: a, code: "2"}]'));
    const current = { ...legacy, version: '2.0' };
    const spec = { id: 'b', type, content: 'value' };
    expect(() => addCell(legacy, spec)).toThrow(/Unsupported cell type/);
    expect(() => editCell(legacy, 'a', { type })).toThrow(/Unsupported cell type/);
    expect(addCell(current, spec).cells[1]).toEqual(spec);
    expect(editCell(current, 'a', { type }).cells[0].type).toBe(type);
  });

  it('keeps the MDZ version fixed while text can upgrade and edit v2 display fields', () => {
    const source = 'version: "1.0"\ncells: [{id: x, code: "1"}]\n';
    const next = readSource(Buffer.from(source));
    next.version = '2.0';
    next.cells[0].display = { precision: 3 };
    expect(() => updateSource(Buffer.from(source), next)).toThrow(/Cannot change workbook version/);
    const upgraded = updateWorkbookCst(source, next);
    expect(parseWorkbook(upgraded).workbook).toStrictEqual(next);
    expect(() => packWorkbook(Buffer.from(upgraded))).toThrow(/Unsupported workbook version/);
    next.cells[0].display.precision = 6;
    expect(parseWorkbook(updateWorkbookCst(upgraded, next)).workbook).toStrictEqual(next);
  });
});

describe.each(['1.0', '2.0'])('text row ownership, version %s', (version) => {
  const source =
    'version: "' +
    version +
    '"\ncells:\n  - id: a # first\n    code: "1"\n    language: mathts\n  - id: b # second\n    code: "1"\n';
  const workbook = parseWorkbook(source).workbook!;
  it('moves annotations on explicit rename and preserves subsequent saves', () => {
    const renamed = renameCell(workbook, 'a', 'c');
    const saved = updateWorkbookCst(source, renamed);
    expect(saved).toContain('id: c # first');
    expect(saved).toContain('language: mathts');
    expect(updateWorkbookCst(saved, renamed)).toBe(saved);
    expect(() => updateWorkbookCst(source, structuredClone(renamed))).toThrow(
      /Ambiguous cell replacement/
    );
  });
  it('refuses same-id replacements, reuse by another cell and swaps', () => {
    const removed = removeCell(workbook, 'a').workbook;
    const replaced = addCell(removed, { id: 'a', type: 'code', content: '1' }, { at: 0 });
    const reused = renameCell(removed, 'b', 'a');
    const swapped = renameCell(renameCell(renameCell(workbook, 'a', 'tmp'), 'b', 'a'), 'tmp', 'b');
    for (const next of [replaced, reused, swapped]) {
      expect(() => updateWorkbookCst(source, next)).toThrow(/Ambiguous cell replacement/);
    }
  });
});

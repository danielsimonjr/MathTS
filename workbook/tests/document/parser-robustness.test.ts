import { describe, it, expect } from 'vitest';
import {
  importWorkbook,
  parseWorkbook,
  stripOutputs,
  detectCellType,
} from '../../src/document/parser.js';
import { validateChartSpecs } from '../../src/document/charts.js';
import { dataCellHandler } from '../../src/execution/cell-registry.js';
import type { Workbook } from '../../src/types.js';

/**
 * Robustness / error-path coverage for the workbook parser.
 *
 * Exercise syntax failures, defensive input checks and edge cases of the
 * cell-type detection and output-stripping helpers.
 */
describe('parseWorkbook - error handling', () => {
  it.each([
    'cells: [\n',
    'cells: [{id: x, code: "1"}',
    'cells: []\ncells: []',
    'cells: [{id: x, code: "1", code: "2"}]',
    'metadata: {title: a, title: b}\ncells: []',
    'cells: []\n---\ncells: []',
    'cells: [*missing]',
  ])('rejects malformed source without returning a partial document: %s', (input) => {
    const result = parseWorkbook(input);
    expect(result.success).toBe(false);
    expect(result.workbook).toBeUndefined();
    expect(result.errors?.[0]).toMatch(/^Parse error:/);
    const imported = importWorkbook(input);
    expect(imported.success).toBe(false);
    expect(imported.errors?.[0]).toMatch(/^Invalid JSON\/YAML:/);
  });

  it('keeps valid BOM, CRLF, Unicode, comments, aliases and empty workbooks readable', () => {
    const input =
      '\uFEFF# note\r\nmetadata: {title: &title "α"}\r\ncells: [{id: a, markdown: *title}]\r\n';
    expect(parseWorkbook(input).workbook?.cells[0].content).toBe('α');
    expect(parseWorkbook('cells: []').success).toBe(true);
  });

  it('rejects malformed embedded YAML instead of using recovered data or chart values', () => {
    const parseData = (content: string) =>
      dataCellHandler.parse!(content, { id: 'xs', type: 'data', content });
    expect(() => parseData('[1, 2')).toThrow(/sequence/i);
    expect(() => parseData('{a: 1, a: 2}')).toThrow(/unique/i);
    expect(parseData('[1, 2]')).toEqual([1, 2]);
    const chart = parseWorkbook(
      'cells: [{id: plot, visualization: "type: line\\ntype: bar"}]'
    ).workbook!;
    expect(validateChartSpecs(chart)[0]).toMatch(/invalid chart spec.*unique/i);
  });

  it('should catch and report errors when content is null', () => {
    // `null.trim()` throws a TypeError, which must be caught and surfaced as a
    // structured parse failure rather than propagating.
    const result = Reflect.apply(parseWorkbook, undefined, [null]);
    expect(result.success).toBe(false);
    expect(result.errors).toBeDefined();
    expect(result.errors!.length).toBeGreaterThan(0);
    expect(result.errors![0]).toContain('Parse error:');
  });

  it('should catch and report errors when content is undefined', () => {
    const result = Reflect.apply(parseWorkbook, undefined, [undefined]);
    expect(result.success).toBe(false);
    expect(result.errors).toBeDefined();
    expect(result.errors![0]).toContain('Parse error:');
  });

  it('should not return a workbook when parsing fails', () => {
    const result = Reflect.apply(parseWorkbook, undefined, [null]);
    expect(result.workbook).toBeUndefined();
  });

  it('should surface a non-Error thrown value via String() coercion', () => {
    // Force a thrown primitive by passing an object whose trim() throws a string.
    const hostile = {
      trim() {
        throw new Error('boom');
      },
    };
    const result = Reflect.apply(parseWorkbook, undefined, [hostile]);
    expect(result.success).toBe(false);
    expect(result.errors![0]).toContain('boom');
  });
});

describe('detectCellType - precedence', () => {
  it('should pick markdown first when multiple type keys are present', () => {
    // typeKeys order places markdown before code, so markdown wins.
    expect(detectCellType({ code: 'x = 1', markdown: '# T' })).toBe('markdown');
  });

  it('should pick code over data when both present (code precedes data)', () => {
    expect(detectCellType({ data: {}, code: 'y = 2' })).toBe('code');
  });

  it('should respect tensor precedence over equation', () => {
    expect(detectCellType({ equation: 'E=mc^2', tensor: [1] })).toBe('tensor');
  });
});

describe('stripOutputs - immutability', () => {
  it('should not mutate the original workbook', () => {
    const workbook: Workbook = {
      version: '1.0',
      metadata: { title: 'Orig' },
      runtime: { engine: 'mathts', execution: 'reactive' },
      cells: [{ id: 'a', type: 'code', content: 'x = 1', output: 99, error: 'oops' }],
    };
    const stripped = stripOutputs(workbook);
    // Original retains its output/error; stripped copy is cleared.
    expect(workbook.cells[0].output).toBe(99);
    expect(workbook.cells[0].error).toBe('oops');
    expect(stripped.cells[0].output).toBeUndefined();
    expect(stripped.cells[0].error).toBeUndefined();
    expect(stripped).not.toBe(workbook);
    expect(stripped.cells[0]).not.toBe(workbook.cells[0]);
  });

  it('should handle a workbook with no cells', () => {
    const workbook: Workbook = {
      version: '1.0',
      metadata: {},
      runtime: { engine: 'mathts', execution: 'manual' },
      cells: [],
    };
    const stripped = stripOutputs(workbook);
    expect(stripped.cells).toEqual([]);
  });
});
